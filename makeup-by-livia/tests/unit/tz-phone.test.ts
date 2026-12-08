import { describe, expect, it } from "vitest";
import { addDaysISO, dayRangeUtc, diffDaysISO, hhmmToMinutes, isValidISODate, todayISO, utcToZoned, weekdayOfISO, zonedToUtc } from "@/lib/tz";
import { formatPhoneBR, normalizePhoneBR } from "@/lib/phone";

const SP = "America/Sao_Paulo";

describe("fuso horário", () => {
  it("converte horário local de São Paulo para UTC (UTC−3)", () => {
    expect(zonedToUtc("2026-12-09", 13 * 60, SP).toISOString()).toBe("2026-12-09T16:00:00.000Z");
  });
  it("faz o caminho inverso", () => {
    expect(utcToZoned(new Date("2026-12-09T02:30:00Z"), SP)).toEqual({ date: "2026-12-08", minutes: 23 * 60 + 30, weekday: 2 });
  });
  it("lida com fusos com horário de verão", () => {
    // Nova York: 2026-03-08 é dia de mudança (EST→EDT)
    expect(zonedToUtc("2026-03-08", 12 * 60, "America/New_York").toISOString()).toBe("2026-03-08T16:00:00.000Z");
    expect(zonedToUtc("2026-01-15", 12 * 60, "America/New_York").toISOString()).toBe("2026-01-15T17:00:00.000Z");
  });
  it("calcula o dia local corrente", () => {
    expect(todayISO(SP, new Date("2026-12-09T02:00:00Z"))).toBe("2026-12-08");
  });
  it("intervalo de um dia local", () => {
    const r = dayRangeUtc("2026-12-09", SP);
    expect(r.start.toISOString()).toBe("2026-12-09T03:00:00.000Z");
    expect(r.end.toISOString()).toBe("2026-12-10T03:00:00.000Z");
  });
  it("aritmética de datas de calendário", () => {
    expect(addDaysISO("2026-12-31", 1)).toBe("2027-01-01");
    expect(diffDaysISO("2026-12-08", "2027-01-08")).toBe(31);
    expect(weekdayOfISO("2026-12-08")).toBe(2);
    expect(isValidISODate("2026-02-30")).toBe(false);
    expect(hhmmToMinutes("09:30")).toBe(570);
    expect(hhmmToMinutes("24:00")).toBeNull();
  });
});

describe("telefone", () => {
  it("normaliza números brasileiros", () => {
    expect(normalizePhoneBR("(11) 98765-4321")).toBe("5511987654321");
    expect(normalizePhoneBR("+55 21 3456-7890")).toBe("552134567890");
    expect(normalizePhoneBR("123")).toBeNull();
    expect(normalizePhoneBR("(05) 98765-4321")).toBeNull();
  });
  it("formata para exibição", () => {
    expect(formatPhoneBR("5511987654321")).toBe("(11) 98765-4321");
  });
});
