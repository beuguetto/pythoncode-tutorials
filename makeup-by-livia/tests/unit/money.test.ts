import { describe, expect, it } from "vitest";
import { centsToInput, formatBRL, parseBRLToCents, percentOf } from "@/lib/money";

describe("parseBRLToCents", () => {
  it.each([
    ["110", 11000],
    ["110,00", 11000],
    ["90,5", 9050],
    ["R$ 1.234,56", 123456],
    ["1.234", 123400],
    ["90.50", 9050],
    ["0,01", 1],
    ["-15,30", -1530],
  ])("%s → %d centavos", (input, expected) => {
    expect(parseBRLToCents(input)).toBe(expected);
  });

  it.each(["", "abc", "1,234,5", "12,345", "R$"])("rejeita %j", (input) => {
    expect(parseBRLToCents(input)).toBeNull();
  });

  it("não sofre erro de ponto flutuante", () => {
    expect(parseBRLToCents("0,29")).toBe(29);
    expect(parseBRLToCents("1,15")).toBe(115);
  });
});

describe("formatação", () => {
  it("formata em reais", () => {
    expect(formatBRL(7000)).toBe("R$ 70,00");
    expect(formatBRL(123456)).toBe("R$ 1.234,56");
  });
  it("converte para edição", () => {
    expect(centsToInput(9050)).toBe("90,50");
    expect(centsToInput(5)).toBe("0,05");
    expect(centsToInput(null)).toBe("");
  });
  it("calcula percentual arredondando ao centavo", () => {
    expect(percentOf(11000, 30)).toBe(3300);
    expect(percentOf(999, 50)).toBe(500);
  });
});
