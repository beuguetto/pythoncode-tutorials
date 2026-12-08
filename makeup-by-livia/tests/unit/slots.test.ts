import { describe, expect, it } from "vitest";
import { blockWindow, computeSlots, overlaps, type SlotInput } from "@/server/booking/slots";
import { zonedToUtc } from "@/lib/tz";

const SP = "America/Sao_Paulo";
// 2026-12-08 (terça) 08:00 em São Paulo
const NOW = zonedToUtc("2026-12-08", 8 * 60, SP);

function input(over: Partial<SlotInput> = {}): SlotInput {
  return {
    date: "2026-12-09", // quarta
    timeZone: SP,
    rules: [{ weekday: 3, startMinute: 9 * 60, endMinute: 13 * 60, active: true }],
    durationMinutes: 60,
    travelMinutes: 0,
    bufferMinutes: 0,
    slotIntervalMinutes: 30,
    minAdvanceHours: 0,
    maxAdvanceDays: 90,
    now: NOW,
    occupied: [],
    blocked: [],
    ...over,
  };
}
const labels = (i: SlotInput) => computeSlots(i).map((s) => s.label);

describe("computeSlots", () => {
  it("gera horários em que o serviço cabe inteiro na janela", () => {
    expect(labels(input())).toEqual(["09:00", "09:30", "10:00", "10:30", "11:00", "11:30", "12:00"]);
  });

  it("não gera horários em dias sem regra ou com regra inativa", () => {
    expect(labels(input({ date: "2026-12-10" }))).toEqual([]);
    expect(labels(input({ rules: [{ weekday: 3, startMinute: 540, endMinute: 780, active: false }] }))).toEqual([]);
  });

  it("respeita a antecedência mínima", () => {
    // agora = 08:00 do dia 08; 26h de antecedência → a partir de 10:00 do dia 09
    expect(labels(input({ minAdvanceHours: 26 }))[0]).toBe("10:00");
  });

  it("respeita o limite máximo de dias e não aceita datas passadas", () => {
    expect(labels(input({ maxAdvanceDays: 0 }))).toEqual([]);
    expect(labels(input({ date: "2026-12-07", rules: [{ weekday: 1, startMinute: 540, endMinute: 780, active: true }] }))).toEqual([]);
  });

  it("bloqueia horários que se sobrepõem a atendimento confirmado, considerando intervalo", () => {
    const start = zonedToUtc("2026-12-09", 10 * 60, SP);
    const w = blockWindow(start, 60, 0, 30); // 10:00–11:00 + 30 min de intervalo = até 11:30
    const res = labels(input({ bufferMinutes: 30, occupied: [{ start: w.blockStart, end: w.blockEnd }] }));
    // 09:00 terminaria 10:00 + 30 de intervalo = 10:30 → conflita; 08:30 não existe na janela
    expect(res).not.toContain("09:00");
    expect(res).not.toContain("10:00");
    expect(res).not.toContain("11:00");
    expect(res).toContain("11:30");
  });

  it("considera o tempo de deslocamento para atendimentos a domicílio", () => {
    const start = zonedToUtc("2026-12-09", 11 * 60, SP);
    const w = blockWindow(start, 60, 30, 0); // ocupa 10:30–12:30
    const res = labels(input({ travelMinutes: 30, occupied: [{ start: w.blockStart, end: w.blockEnd }] }));
    // 09:00 (bloqueia 08:30–10:30) cabe; 09:30 (09:00–11:00) conflita
    expect(res).toContain("09:00");
    expect(res).not.toContain("09:30");
    expect(res).not.toContain("12:00");
  });

  it("exclui períodos bloqueados pela administradora", () => {
    const blocked = [{ start: zonedToUtc("2026-12-09", 11 * 60, SP), end: zonedToUtc("2026-12-09", 13 * 60, SP) }];
    expect(labels(input({ blocked }))).toEqual(["09:00", "09:30", "10:00"]);
  });

  it("une janelas múltiplas no mesmo dia sem duplicar horários", () => {
    const rules = [
      { weekday: 3, startMinute: 540, endMinute: 660, active: true },
      { weekday: 3, startMinute: 600, endMinute: 720, active: true },
    ];
    const res = labels(input({ rules }));
    expect(new Set(res).size).toBe(res.length);
    expect(res).toEqual(["09:00", "09:30", "10:00", "10:30", "11:00"]);
  });

  it("produz instantes UTC corretos", () => {
    const [first] = computeSlots(input());
    expect(first.startsAt.toISOString()).toBe("2026-12-09T12:00:00.000Z");
    expect(first.endsAt.toISOString()).toBe("2026-12-09T13:00:00.000Z");
  });
});

describe("overlaps", () => {
  const d = (h: number) => new Date(Date.UTC(2026, 0, 1, h));
  it("intervalos encostados não se sobrepõem", () => {
    expect(overlaps({ start: d(9), end: d(10) }, { start: d(10), end: d(11) })).toBe(false);
    expect(overlaps({ start: d(9), end: d(11) }, { start: d(10), end: d(12) })).toBe(true);
  });
});
