/** Todos os valores monetários do sistema são inteiros em centavos. */

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export function formatBRL(cents: number): string {
  return brl.format(cents / 100).replace(/ /g, " ");
}

/**
 * Converte texto digitado em reais para centavos inteiros, sem aritmética de ponto flutuante.
 * Aceita "110", "110,00", "1.234,56", "R$ 90,5", "90.50".
 * Retorna null se o texto não for um valor válido.
 */
export function parseBRLToCents(input: string | number | null | undefined): number | null {
  if (input === null || input === undefined) return null;
  if (typeof input === "number") {
    if (!Number.isFinite(input)) return null;
    return Math.round(input * 100);
  }
  let s = input.replace(/R\$|\s/g, "").trim();
  if (!s) return null;
  const negative = s.startsWith("-");
  if (negative) s = s.slice(1);
  const lastComma = s.lastIndexOf(",");
  const lastDot = s.lastIndexOf(".");
  let intPart: string;
  let fracPart = "";
  if (lastComma > -1 && lastComma > lastDot) {
    intPart = s.slice(0, lastComma).replace(/\./g, "");
    fracPart = s.slice(lastComma + 1);
  } else if (lastDot > -1 && lastComma === -1 && s.length - lastDot - 1 <= 2 && (s.match(/\./g) ?? []).length === 1) {
    intPart = s.slice(0, lastDot);
    fracPart = s.slice(lastDot + 1);
  } else {
    intPart = s.replace(/[.,]/g, "");
  }
  if (!/^\d+$/.test(intPart || "0") || !/^\d{0,2}$/.test(fracPart)) return null;
  const cents = Number(intPart || "0") * 100 + Number((fracPart + "00").slice(0, 2));
  if (!Number.isSafeInteger(cents)) return null;
  return negative ? -cents : cents;
}

/** Formata centavos para edição em campo de texto ("110,00"). */
export function centsToInput(cents: number | null | undefined): string {
  if (cents === null || cents === undefined) return "";
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(cents);
  return `${sign}${Math.floor(abs / 100)},${String(abs % 100).padStart(2, "0")}`;
}

/** Percentual inteiro de um valor em centavos, arredondado para o centavo mais próximo. */
export function percentOf(cents: number, percent: number): number {
  return Math.round((cents * percent) / 100);
}

export function sumCents(values: Array<number | null | undefined>): number {
  return values.reduce<number>((acc, v) => acc + (v ?? 0), 0);
}
