/**
 * Cálculo de horários disponíveis — função pura, sem acesso ao banco (testada em tests/unit).
 *
 * Definições:
 * - Serviço: [startsAt, endsAt) — precisa caber inteiro dentro de uma janela de atendimento.
 * - Bloqueio na agenda: [startsAt - deslocamento, endsAt + deslocamento + intervalo).
 *   É essa janela que não pode se sobrepor à de outros atendimentos que ocupam a agenda.
 * - Períodos bloqueados pela administradora não podem se sobrepor ao serviço nem ao deslocamento.
 */
import { addDaysISO, diffDaysISO, isValidISODate, minutesToHHMM, todayISO, weekdayOfISO, zonedToUtc } from "@/lib/tz";

export type Window = { start: Date; end: Date };

export type SlotInput = {
  date: string; // YYYY-MM-DD no fuso do negócio
  timeZone: string;
  rules: Array<{ weekday: number; startMinute: number; endMinute: number; active: boolean }>;
  durationMinutes: number;
  travelMinutes: number; // 0 para atendimento em estúdio
  bufferMinutes: number;
  slotIntervalMinutes: number;
  minAdvanceHours: number;
  maxAdvanceDays: number;
  now: Date;
  occupied: Window[]; // janelas de bloqueio de atendimentos que ocupam a agenda
  blocked: Window[]; // períodos indisponíveis
};

export type Slot = { minutes: number; label: string; startsAt: Date; endsAt: Date; blockStart: Date; blockEnd: Date };

export function overlaps(a: Window, b: Window) {
  return a.start < b.end && a.end > b.start;
}

export function blockWindow(startsAt: Date, durationMinutes: number, travelMinutes: number, bufferMinutes: number) {
  const endsAt = new Date(startsAt.getTime() + durationMinutes * 60000);
  return {
    startsAt,
    endsAt,
    blockStart: new Date(startsAt.getTime() - travelMinutes * 60000),
    blockEnd: new Date(endsAt.getTime() + (travelMinutes + bufferMinutes) * 60000),
  };
}

export function isDateBookable(date: string, timeZone: string, now: Date, maxAdvanceDays: number) {
  if (!isValidISODate(date)) return false;
  const diff = diffDaysISO(todayISO(timeZone, now), date);
  return diff >= 0 && diff <= maxAdvanceDays;
}

export function computeSlots(input: SlotInput): Slot[] {
  if (!isDateBookable(input.date, input.timeZone, input.now, input.maxAdvanceDays)) return [];
  if (input.durationMinutes <= 0 || input.slotIntervalMinutes <= 0) return [];
  const weekday = weekdayOfISO(input.date);
  const earliest = input.now.getTime() + input.minAdvanceHours * 3600000;
  const rules = input.rules.filter((r) => r.active && r.weekday === weekday).sort((a, b) => a.startMinute - b.startMinute);
  const seen = new Set<number>();
  const slots: Slot[] = [];

  for (const rule of rules) {
    for (let m = rule.startMinute; m + input.durationMinutes <= rule.endMinute; m += input.slotIntervalMinutes) {
      if (seen.has(m)) continue;
      const startsAt = zonedToUtc(input.date, m, input.timeZone);
      if (startsAt.getTime() < earliest) continue;
      const w = blockWindow(startsAt, input.durationMinutes, input.travelMinutes, input.bufferMinutes);
      const serviceWithTravel = { start: w.blockStart, end: new Date(w.endsAt.getTime() + input.travelMinutes * 60000) };
      if (input.blocked.some((b) => overlaps(serviceWithTravel, b))) continue;
      if (input.occupied.some((o) => overlaps({ start: w.blockStart, end: w.blockEnd }, o))) continue;
      seen.add(m);
      slots.push({ minutes: m, label: minutesToHHMM(m), ...w });
    }
  }
  return slots.sort((a, b) => a.minutes - b.minutes);
}

/** Próximos dias (a partir de hoje) que possuem alguma regra ativa — usado no calendário público. */
export function datesWithRules(timeZone: string, now: Date, maxAdvanceDays: number, rules: SlotInput["rules"]) {
  const weekdays = new Set(rules.filter((r) => r.active).map((r) => r.weekday));
  const start = todayISO(timeZone, now);
  const out: string[] = [];
  for (let i = 0; i <= maxAdvanceDays; i++) {
    const d = addDaysISO(start, i);
    if (weekdays.has(weekdayOfISO(d))) out.push(d);
  }
  return out;
}
