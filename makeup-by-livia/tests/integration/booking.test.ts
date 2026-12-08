import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "@/server/db";
import { changeAppointmentStatus, createBookingRequest, getAvailableSlots, createManualAppointment } from "@/server/booking/service";
import { addDaysISO, todayISO, weekdayOfISO } from "@/lib/tz";

const TZ = "America/Sao_Paulo";
let pkgId: string;
let userId: string;
let date: string;

async function reset() {
  await db.$executeRawUnsafe(
    `TRUNCATE "AppointmentStatusHistory","Payment","FinancialTransaction","InventoryMovement","Appointment","CustomerConsent","PortfolioImage","Customer","Notification","AuditLog","BlockedPeriod","AvailabilityRule","ServicePackage","BusinessSettings","Session","User" CASCADE`,
  );
}

beforeAll(async () => {
  await reset();
  await db.businessSettings.create({ data: { id: "default", minAdvanceHours: 0, bufferMinutes: 0, slotIntervalMinutes: 60 } });
  const pkg = await db.servicePackage.create({ data: { slug: "t", name: "Signature", description: "Maquiagem personalizada.", location: "STUDIO", priceCents: 7000, durationMinutes: 60 } });
  pkgId = pkg.id;
  userId = (await db.user.create({ data: { email: "t@test.local", name: "T", passwordHash: "x" } })).id;
  // próxima data (a partir de amanhã) e regra para o dia da semana dela
  date = addDaysISO(todayISO(TZ), 2);
  await db.availabilityRule.create({ data: { weekday: weekdayOfISO(date), startMinute: 9 * 60, endMinute: 12 * 60 } });
});

beforeEach(async () => {
  await db.$executeRawUnsafe(`TRUNCATE "AppointmentStatusHistory","Appointment","CustomerConsent","Customer","Notification","AuditLog" CASCADE`);
});

afterAll(async () => {
  await reset();
  await db.$disconnect();
});

function request(name: string, phone: string, minutes = 9 * 60) {
  return createBookingRequest({ packageId: pkgId, date, minutes, name, phone, occasion: "Aniversário", notes: "", address: "", privacyAccepted: true, website: "" });
}

describe("agendamento e conflitos", () => {
  it("registra a solicitação com status Solicitado, consentimento e notificação", async () => {
    const r = await request("Ana", "11987650001");
    const appt = await db.appointment.findUniqueOrThrow({ where: { code: r.code }, include: { customer: { include: { consents: true } }, statusHistory: true } });
    expect(appt.status).toBe("REQUESTED");
    expect(appt.totalCents).toBe(7000);
    expect(appt.customer.consents.map((c) => c.type)).toEqual(["DATA_PROCESSING"]);
    expect(appt.statusHistory).toHaveLength(1);
    expect(await db.notification.count({ where: { type: "NEW_BOOKING" } })).toBe(1);
  });

  it("solicitações não ocupam a agenda, mas confirmar a segunda no mesmo horário é recusado", async () => {
    const a = await request("Ana", "11987650001");
    const b = await request("Bia", "11987650002");
    const [ia, ib] = await Promise.all([a, b].map((r) => db.appointment.findUniqueOrThrow({ where: { code: r.code } })));
    await changeAppointmentStatus({ appointmentId: ia.id, to: "CONFIRMED", userId });
    await expect(changeAppointmentStatus({ appointmentId: ib.id, to: "CONFIRMED", userId })).rejects.toThrow(/atendimento confirmado/);
    expect((await db.appointment.findUniqueOrThrow({ where: { id: ib.id } })).status).toBe("REQUESTED");
  });

  it("confirmações simultâneas: apenas uma vence", async () => {
    const codes = await Promise.all(["11987650011", "11987650012", "11987650013"].map((p, i) => request(`Cliente ${i}`, p)));
    const ids = await Promise.all(codes.map((c) => db.appointment.findUniqueOrThrow({ where: { code: c.code } }).then((a) => a.id)));
    const results = await Promise.allSettled(ids.map((id) => changeAppointmentStatus({ appointmentId: id, to: "CONFIRMED", userId })));
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(await db.appointment.count({ where: { status: "CONFIRMED" } })).toBe(1);
  });

  it("horário confirmado deixa de ser oferecido e uma nova solicitação nele é recusada", async () => {
    const a = await request("Ana", "11987650001");
    const appt = await db.appointment.findUniqueOrThrow({ where: { code: a.code } });
    await changeAppointmentStatus({ appointmentId: appt.id, to: "CONFIRMED", userId });
    const slots = await getAvailableSlots(pkgId, date);
    expect(slots.map((s) => s.label)).not.toContain("09:00");
    await expect(request("Bia", "11987650002")).rejects.toThrow(/indisponível/);
  });

  it("o banco recusa sobreposição mesmo se a regra da aplicação for contornada", async () => {
    const a = await createManualAppointment({ customerName: "Ana", customerPhone: "11987650001", packageId: pkgId, date, time: "10:00", status: "CONFIRMED", userId });
    await expect(
      db.appointment.create({
        data: { ...a, id: undefined, code: "LL-RAW01", status: "CONFIRMED", createdAt: undefined, updatedAt: undefined },
      }),
    ).rejects.toThrow();
    expect(await db.appointment.count({ where: { status: "CONFIRMED" } })).toBe(1);
  });

  it("transições inválidas são recusadas", async () => {
    const a = await request("Ana", "11987650001");
    const appt = await db.appointment.findUniqueOrThrow({ where: { code: a.code } });
    await expect(changeAppointmentStatus({ appointmentId: appt.id, to: "COMPLETED", userId })).rejects.toThrow(/Não é possível/);
  });

  it("período bloqueado impede confirmação", async () => {
    const a = await request("Ana", "11987650001", 11 * 60);
    const appt = await db.appointment.findUniqueOrThrow({ where: { code: a.code } });
    await db.blockedPeriod.create({ data: { startsAt: appt.startsAt, endsAt: appt.endsAt, reason: "teste" } });
    await expect(changeAppointmentStatus({ appointmentId: appt.id, to: "CONFIRMED", userId })).rejects.toThrow(/bloqueado/);
    await db.blockedPeriod.deleteMany();
  });
});
