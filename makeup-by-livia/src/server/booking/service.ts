import "server-only";
import { z } from "zod";
import { db, type Tx } from "@/server/db";
import { DomainError, isOverlapViolation } from "@/server/action";
import { computeSlots, blockWindow, overlaps, type Window } from "./slots";
import { getBusinessSettings, computeDeposit, computeTravelFee } from "@/server/settings/business";
import { notify } from "@/server/notifications/notify";
import { audit } from "@/server/audit";
import { addDaysISO, dayRangeUtc, zonedToUtc, formatDateBR, formatLongDateBR, formatTimeBR, isValidISODate, utcToZoned } from "@/lib/tz";
import { normalizePhoneBR } from "@/lib/phone";
import { shortCode } from "@/lib/utils";
import { formatBRL } from "@/lib/money";
import { OCCUPYING_STATUSES, appointmentStatusLabel } from "@/lib/labels";
import type { AppointmentStatus } from "@/generated/prisma/enums";

// ───────────── Disponibilidade ─────────────

async function loadWindows(client: Tx | typeof db, from: Date, to: Date, excludeAppointmentId?: string) {
  // Consultas sequenciais: dentro de uma transação a conexão é única.
  const occupied = await client.appointment.findMany({
      where: {
        status: { in: OCCUPYING_STATUSES },
        blockStart: { lt: to },
        blockEnd: { gt: from },
        ...(excludeAppointmentId ? { NOT: { id: excludeAppointmentId } } : {}),
      },
      select: { id: true, blockStart: true, blockEnd: true },
    });
  const blocked = await client.blockedPeriod.findMany({ where: { startsAt: { lt: to }, endsAt: { gt: from } }, select: { startsAt: true, endsAt: true } });
  return {
    occupied: occupied.map((a) => ({ start: a.blockStart, end: a.blockEnd, id: a.id })),
    blocked: blocked.map((b) => ({ start: b.startsAt, end: b.endsAt })),
  };
}

export async function getAvailableSlots(packageId: string, date: string, opts: { now?: Date; excludeAppointmentId?: string; ignoreAdvance?: boolean; client?: Tx } = {}) {
  const client = opts.client ?? db;
  if (!isValidISODate(date)) return [];
  const settings = await getBusinessSettings(opts.client);
  const pkg = await client.servicePackage.findUnique({ where: { id: packageId } });
  const rules = await client.availabilityRule.findMany({ where: { active: true } });
  if (!pkg) return [];
  const range = dayRangeUtc(date, settings.timezone);
  const from = new Date(range.start.getTime() - 86400000);
  const to = new Date(range.end.getTime() + 86400000);
  const { occupied, blocked } = await loadWindows(client, from, to, opts.excludeAppointmentId);
  return computeSlots({
    date,
    timeZone: settings.timezone,
    rules,
    durationMinutes: pkg.durationMinutes,
    travelMinutes: pkg.location === "HOME" ? settings.travelMinutes : 0,
    bufferMinutes: settings.bufferMinutes,
    slotIntervalMinutes: settings.slotIntervalMinutes,
    minAdvanceHours: opts.ignoreAdvance ? 0 : settings.minAdvanceHours,
    maxAdvanceDays: opts.ignoreAdvance ? 3650 : settings.maxAdvanceDays,
    now: opts.now ?? new Date(),
    occupied,
    blocked,
  });
}

/** Serializa operações que alteram a ocupação da agenda (lock transacional do Postgres). */
async function lockSchedule(tx: Tx) {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(724001)`;
}

async function findConflicts(tx: Tx, window: Window, excludeId?: string) {
  const { occupied, blocked } = await loadWindows(tx, window.start, window.end, excludeId);
  return {
    appointments: occupied.filter((o) => overlaps(window, o)),
    blocked: blocked.filter((b) => overlaps(window, b)),
  };
}

// ───────────── Solicitação pública ─────────────

export const bookingRequestSchema = z.object({
  packageId: z.string().min(1, "Escolha um pacote."),
  date: z.string().refine(isValidISODate, "Escolha uma data."),
  minutes: z.coerce.number().int().min(0).max(1439),
  name: z.string().trim().min(2, "Informe seu nome.").max(120),
  phone: z.string().trim().refine((v) => normalizePhoneBR(v) !== null, "Informe um telefone com DDD."),
  occasion: z.string().trim().min(2, "Conte qual é a ocasião.").max(120),
  notes: z.string().trim().max(1000).optional().default(""),
  address: z.string().trim().max(300).optional().default(""),
  privacyAccepted: z.literal(true, { error: "É preciso aceitar a política de privacidade para enviar." }),
  // armadilha para robôs: precisa ficar vazio
  website: z.string().max(0).optional().default(""),
});

export type BookingRequestInput = z.infer<typeof bookingRequestSchema>;

export async function createBookingRequest(input: BookingRequestInput, now = new Date()) {
  const settings = await getBusinessSettings();
  if (!settings.bookingEnabled) throw new DomainError("O agendamento online está pausado no momento. Fale com a Lívia pelo WhatsApp.");
  const pkg = await db.servicePackage.findFirst({ where: { id: input.packageId, active: true, published: true } });
  if (!pkg) throw new DomainError("Este pacote não está disponível para agendamento.");
  if (pkg.location === "HOME" && input.address.length < 8) throw new DomainError("Informe o endereço completo para o atendimento a domicílio.");

  const phone = normalizePhoneBR(input.phone)!;

  const result = await db.$transaction(async (tx) => {
    await lockSchedule(tx);
    const slots = await getAvailableSlots(pkg.id, input.date, { now, client: tx });
    const slot = slots.find((s) => s.minutes === input.minutes);
    if (!slot) throw new DomainError("Este horário acabou de ficar indisponível. Escolha outro horário.");

    const existing = await tx.customer.findUnique({ where: { phone } });
    const customer = existing
      ? await tx.customer.update({ where: { id: existing.id }, data: { name: existing.anonymizedAt ? input.name : existing.name, anonymizedAt: null } })
      : await tx.customer.create({ data: { name: input.name, phone } });

    await tx.customerConsent.create({
      data: { customerId: customer.id, type: "DATA_PROCESSING", granted: true, source: "booking-form", evidence: "Aceite da política de privacidade no formulário de agendamento" },
    });

    const travelFeeCents = computeTravelFee(settings, pkg.location);
    const totalCents = pkg.priceCents + travelFeeCents;
    const appointment = await tx.appointment.create({
      data: {
        code: shortCode(),
        customerId: customer.id,
        packageId: pkg.id,
        status: "REQUESTED",
        source: "WEBSITE",
        startsAt: slot.startsAt,
        endsAt: slot.endsAt,
        blockStart: slot.blockStart,
        blockEnd: slot.blockEnd,
        occasion: input.occasion,
        customerNotes: input.notes || null,
        address: pkg.location === "HOME" ? input.address : null,
        packageName: pkg.name,
        priceCents: pkg.priceCents,
        travelFeeCents,
        totalCents,
        depositCents: computeDeposit(settings, totalCents),
        statusHistory: { create: { toStatus: "REQUESTED", note: "Solicitação enviada pelo site" } },
      },
    });

    await notify(
      {
        type: "NEW_BOOKING",
        title: `Nova solicitação: ${customer.name}`,
        body: `${pkg.name} — ${formatDateBR(slot.startsAt, settings.timezone)} às ${slot.label}`,
        href: `/admin/agenda/${appointment.id}`,
        dedupeKey: `booking:${appointment.id}`,
      },
      tx,
    );
    return { appointment, customer, slot };
  });

  return {
    code: result.appointment.code,
    packageName: pkg.name,
    customerName: result.customer.name,
    dateLabel: formatLongDateBR(input.date),
    timeLabel: result.slot.label,
    totalLabel: formatBRL(result.appointment.totalCents),
    address: result.appointment.address,
    occasion: result.appointment.occasion,
    notes: result.appointment.customerNotes,
    whatsappNumber: settings.whatsappNumber,
  };
}

// ───────────── Transições de status (painel) ─────────────

export const STATUS_TRANSITIONS: Record<AppointmentStatus, AppointmentStatus[]> = {
  REQUESTED: ["AWAITING_CONFIRMATION", "AWAITING_DEPOSIT", "CONFIRMED", "CANCELLED"],
  AWAITING_CONFIRMATION: ["AWAITING_DEPOSIT", "CONFIRMED", "CANCELLED"],
  AWAITING_DEPOSIT: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["IN_SERVICE", "COMPLETED", "NO_SHOW", "CANCELLED"],
  IN_SERVICE: ["COMPLETED", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: ["AWAITING_CONFIRMATION"],
  NO_SHOW: [],
};

export function canTransition(from: AppointmentStatus, to: AppointmentStatus) {
  return STATUS_TRANSITIONS[from].includes(to);
}

function describeConflict(c: Awaited<ReturnType<typeof findConflicts>>) {
  if (c.blocked.length) return "O horário cai em um período bloqueado na agenda.";
  return "Já existe um atendimento confirmado que ocupa este horário (incluindo deslocamento e intervalo).";
}

export async function changeAppointmentStatus(params: { appointmentId: string; to: AppointmentStatus; note?: string; userId: string; ip?: string }) {
  try {
    return await db.$transaction(async (tx) => {
      await lockSchedule(tx);
      const appt = await tx.appointment.findUnique({ where: { id: params.appointmentId } });
      if (!appt) throw new DomainError("Atendimento não encontrado.");
      if (appt.status === params.to) return appt;
      if (!canTransition(appt.status, params.to)) {
        throw new DomainError(`Não é possível mudar de "${appointmentStatusLabel[appt.status]}" para "${appointmentStatusLabel[params.to]}".`);
      }
      const willOccupy = OCCUPYING_STATUSES.includes(params.to) && !OCCUPYING_STATUSES.includes(appt.status);
      if (willOccupy) {
        const conflicts = await findConflicts(tx, { start: appt.blockStart, end: appt.blockEnd }, appt.id);
        if (conflicts.appointments.length || conflicts.blocked.length) throw new DomainError(describeConflict(conflicts));
      }
      const now = new Date();
      const updated = await tx.appointment.update({
        where: { id: appt.id },
        data: {
          status: params.to,
          cancelledAt: params.to === "CANCELLED" ? now : params.to === "AWAITING_CONFIRMATION" ? null : undefined,
          cancellationReason: params.to === "CANCELLED" ? (params.note ?? null) : undefined,
          completedAt: params.to === "COMPLETED" ? now : undefined,
          statusHistory: { create: { fromStatus: appt.status, toStatus: params.to, note: params.note, changedById: params.userId } },
        },
      });
      await audit({ userId: params.userId, action: "appointment.status", entityType: "Appointment", entityId: appt.id, metadata: { from: appt.status, to: params.to }, ipAddress: params.ip }, tx);
      return updated;
    });
  } catch (error) {
    if (isOverlapViolation(error)) throw new DomainError("Conflito de horário: já existe um atendimento confirmado neste período.");
    throw error;
  }
}

// ───────────── Reagendamento e agendamento manual (painel) ─────────────

export const scheduleSchema = z.object({
  date: z.string().refine(isValidISODate, "Data inválida."),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Horário inválido."),
});

async function windowFor(tx: Tx, packageId: string, date: string, time: string) {
  const settings = await getBusinessSettings(tx);
  const pkg = await tx.servicePackage.findUnique({ where: { id: packageId } });
  if (!pkg) throw new DomainError("Pacote não encontrado.");
  const [h, m] = time.split(":").map(Number);
  const startsAt = zonedToUtc(date, h * 60 + m, settings.timezone);
  const w = blockWindow(startsAt, pkg.durationMinutes, pkg.location === "HOME" ? settings.travelMinutes : 0, settings.bufferMinutes);
  return { settings, pkg, w };
}

export async function rescheduleAppointment(params: { appointmentId: string; date: string; time: string; note?: string; userId: string; ip?: string }) {
  try {
    return await db.$transaction(async (tx) => {
      await lockSchedule(tx);
      const appt = await tx.appointment.findUnique({ where: { id: params.appointmentId } });
      if (!appt) throw new DomainError("Atendimento não encontrado.");
      if (["COMPLETED", "CANCELLED", "NO_SHOW"].includes(appt.status)) throw new DomainError("Atendimentos encerrados não podem ser reagendados.");
      const { w, settings } = await windowFor(tx, appt.packageId, params.date, params.time);
      if (OCCUPYING_STATUSES.includes(appt.status)) {
        const conflicts = await findConflicts(tx, { start: w.blockStart, end: w.blockEnd }, appt.id);
        if (conflicts.appointments.length || conflicts.blocked.length) throw new DomainError(describeConflict(conflicts));
      }
      const updated = await tx.appointment.update({
        where: { id: appt.id },
        data: {
          startsAt: w.startsAt,
          endsAt: w.endsAt,
          blockStart: w.blockStart,
          blockEnd: w.blockEnd,
          statusHistory: {
            create: {
              fromStatus: appt.status,
              toStatus: appt.status,
              previousStartsAt: appt.startsAt,
              note: params.note || `Reagendado de ${formatDateBR(appt.startsAt, settings.timezone)} ${formatTimeBR(appt.startsAt, settings.timezone)}`,
              changedById: params.userId,
            },
          },
        },
      });
      await audit({ userId: params.userId, action: "appointment.reschedule", entityType: "Appointment", entityId: appt.id, metadata: { from: appt.startsAt.toISOString(), to: w.startsAt.toISOString() }, ipAddress: params.ip }, tx);
      return updated;
    });
  } catch (error) {
    if (isOverlapViolation(error)) throw new DomainError("Conflito de horário: já existe um atendimento confirmado neste período.");
    throw error;
  }
}

export type ManualAppointmentInput = {
  customerId?: string;
  customerName?: string;
  customerPhone?: string;
  packageId: string;
  date: string;
  time: string;
  status: AppointmentStatus;
  occasion?: string;
  address?: string;
  customerNotes?: string;
  internalNotes?: string;
  discountCents?: number;
  userId: string;
  ip?: string;
};

export async function createManualAppointment(input: ManualAppointmentInput) {
  if (!["REQUESTED", "AWAITING_CONFIRMATION", "AWAITING_DEPOSIT", "CONFIRMED"].includes(input.status)) throw new DomainError("Status inicial inválido.");
  try {
    return await db.$transaction(async (tx) => {
      await lockSchedule(tx);
      let customerId = input.customerId;
      if (!customerId) {
        const phone = input.customerPhone ? normalizePhoneBR(input.customerPhone) : null;
        if (!phone || !input.customerName) throw new DomainError("Selecione uma cliente ou informe nome e telefone.");
        const c = await tx.customer.upsert({ where: { phone }, update: {}, create: { name: input.customerName, phone } });
        customerId = c.id;
      }
      const { w, settings, pkg } = await windowFor(tx, input.packageId, input.date, input.time);
      if (pkg.location === "HOME" && !input.address) throw new DomainError("Informe o endereço do atendimento a domicílio.");
      if (OCCUPYING_STATUSES.includes(input.status)) {
        const conflicts = await findConflicts(tx, { start: w.blockStart, end: w.blockEnd });
        if (conflicts.appointments.length || conflicts.blocked.length) throw new DomainError(describeConflict(conflicts));
      }
      const travelFeeCents = computeTravelFee(settings, pkg.location);
      const discount = Math.min(input.discountCents ?? 0, pkg.priceCents + travelFeeCents);
      const totalCents = pkg.priceCents + travelFeeCents - discount;
      const appt = await tx.appointment.create({
        data: {
          code: shortCode(),
          customerId,
          packageId: pkg.id,
          status: input.status,
          source: "ADMIN",
          startsAt: w.startsAt,
          endsAt: w.endsAt,
          blockStart: w.blockStart,
          blockEnd: w.blockEnd,
          occasion: input.occasion || null,
          address: pkg.location === "HOME" ? input.address : null,
          customerNotes: input.customerNotes || null,
          internalNotes: input.internalNotes || null,
          packageName: pkg.name,
          priceCents: pkg.priceCents,
          travelFeeCents,
          discountCents: discount,
          totalCents,
          depositCents: computeDeposit(settings, totalCents),
          statusHistory: { create: { toStatus: input.status, note: "Agendamento manual", changedById: input.userId } },
        },
      });
      await audit({ userId: input.userId, action: "appointment.create", entityType: "Appointment", entityId: appt.id, metadata: { status: input.status }, ipAddress: input.ip }, tx);
      return appt;
    });
  } catch (error) {
    if (isOverlapViolation(error)) throw new DomainError("Conflito de horário: já existe um atendimento confirmado neste período.");
    throw error;
  }
}

/** Datas (YYYY-MM-DD) a partir de fromDate, dentro de N dias, com ao menos um horário livre. Uma única carga do banco. */
export async function bookableDates(packageId: string, fromDate: string, days: number, now = new Date()) {
  const [settings, pkg, rules] = await Promise.all([
    getBusinessSettings(),
    db.servicePackage.findUnique({ where: { id: packageId } }),
    db.availabilityRule.findMany({ where: { active: true } }),
  ]);
  if (!pkg || !isValidISODate(fromDate) || !rules.length) return [];
  const from = new Date(dayRangeUtc(fromDate, settings.timezone).start.getTime() - 86400000);
  const to = new Date(dayRangeUtc(addDaysISO(fromDate, days), settings.timezone).end.getTime() + 86400000);
  const { occupied, blocked } = await loadWindows(db, from, to);
  const out: string[] = [];
  for (let i = 0; i < days; i++) {
    const date = addDaysISO(fromDate, i);
    const slots = computeSlots({
      date,
      timeZone: settings.timezone,
      rules,
      durationMinutes: pkg.durationMinutes,
      travelMinutes: pkg.location === "HOME" ? settings.travelMinutes : 0,
      bufferMinutes: settings.bufferMinutes,
      slotIntervalMinutes: settings.slotIntervalMinutes,
      minAdvanceHours: settings.minAdvanceHours,
      maxAdvanceDays: settings.maxAdvanceDays,
      now,
      occupied,
      blocked,
    });
    if (slots.length) out.push(date);
  }
  return out;
}

export function localDateOf(date: Date, timeZone: string) {
  return utcToZoned(date, timeZone).date;
}

// ───────────── Observações internas (painel) ─────────────

export async function updateAppointmentInternalNotes(params: { appointmentId: string; internalNotes: string | null; userId: string; ip?: string }) {
  return db.$transaction(async (tx) => {
    const appt = await tx.appointment.findUnique({ where: { id: params.appointmentId }, select: { id: true } });
    if (!appt) throw new DomainError("Atendimento não encontrado.");
    const updated = await tx.appointment.update({ where: { id: appt.id }, data: { internalNotes: params.internalNotes } });
    await audit({ userId: params.userId, action: "appointment.notes", entityType: "Appointment", entityId: appt.id, ipAddress: params.ip }, tx);
    return updated;
  });
}
