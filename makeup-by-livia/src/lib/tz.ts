/**
 * Utilitários de fuso horário sem dependências externas.
 * Datas de calendário são strings "YYYY-MM-DD"; horários do dia são minutos desde 00:00.
 */

export const DEFAULT_TZ = "America/Sao_Paulo";

const partsCache = new Map<string, Intl.DateTimeFormat>();
function dtf(timeZone: string) {
  let f = partsCache.get(timeZone);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      weekday: "short",
    });
    partsCache.set(timeZone, f);
  }
  return f;
}

const WEEKDAYS: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

export function zonedParts(date: Date, timeZone: string) {
  const p: Record<string, string> = {};
  for (const part of dtf(timeZone).formatToParts(date)) p[part.type] = part.value;
  return {
    year: Number(p.year),
    month: Number(p.month),
    day: Number(p.day),
    hour: Number(p.hour),
    minute: Number(p.minute),
    second: Number(p.second),
    weekday: WEEKDAYS[p.weekday] ?? 0,
  };
}

/** Diferença (em minutos) entre o horário local do fuso e UTC naquele instante. Ex.: São Paulo = -180. */
export function tzOffsetMinutes(date: Date, timeZone: string): number {
  const p = zonedParts(date, timeZone);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return Math.round((asUtc - Math.floor(date.getTime() / 1000) * 1000) / 60000);
}

export function parseISODate(iso: string): { y: number; m: number; d: number } {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) throw new Error(`Data inválida: ${iso}`);
  return { y: Number(match[1]), m: Number(match[2]), d: Number(match[3]) };
}

export function isValidISODate(iso: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return false;
  const dt = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return dt.getUTCFullYear() === Number(match[1]) && dt.getUTCMonth() + 1 === Number(match[2]) && dt.getUTCDate() === Number(match[3]);
}

/** Converte data local + minutos do dia (no fuso informado) para um instante UTC. */
export function zonedToUtc(isoDate: string, minutesOfDay: number, timeZone: string): Date {
  const { y, m, d } = parseISODate(isoDate);
  const guess = Date.UTC(y, m - 1, d, 0, minutesOfDay);
  const off1 = tzOffsetMinutes(new Date(guess), timeZone);
  let ts = guess - off1 * 60000;
  const off2 = tzOffsetMinutes(new Date(ts), timeZone);
  if (off2 !== off1) ts = guess - off2 * 60000;
  return new Date(ts);
}

/** Data local ("YYYY-MM-DD") e minutos do dia de um instante, no fuso informado. */
export function utcToZoned(date: Date, timeZone: string) {
  const p = zonedParts(date, timeZone);
  return {
    date: `${p.year}-${String(p.month).padStart(2, "0")}-${String(p.day).padStart(2, "0")}`,
    minutes: p.hour * 60 + p.minute,
    weekday: p.weekday,
  };
}

export function todayISO(timeZone: string, now = new Date()): string {
  return utcToZoned(now, timeZone).date;
}

export function addDaysISO(iso: string, days: number): string {
  const { y, m, d } = parseISODate(iso);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

export function weekdayOfISO(iso: string): number {
  const { y, m, d } = parseISODate(iso);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function diffDaysISO(a: string, b: string): number {
  const pa = parseISODate(a);
  const pb = parseISODate(b);
  return Math.round((Date.UTC(pb.y, pb.m - 1, pb.d) - Date.UTC(pa.y, pa.m - 1, pa.d)) / 86400000);
}

export function minutesToHHMM(minutes: number): string {
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

export function hhmmToMinutes(value: string): number | null {
  const match = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(value.trim());
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

/** Início e fim (exclusivo) de um dia local, em UTC. */
export function dayRangeUtc(isoDate: string, timeZone: string) {
  return { start: zonedToUtc(isoDate, 0, timeZone), end: zonedToUtc(addDaysISO(isoDate, 1), 0, timeZone) };
}

export function formatDateBR(date: Date, timeZone: string, opts: Intl.DateTimeFormatOptions = { day: "2-digit", month: "2-digit", year: "numeric" }) {
  return new Intl.DateTimeFormat("pt-BR", { timeZone, ...opts }).format(date);
}

export function formatTimeBR(date: Date, timeZone: string) {
  return new Intl.DateTimeFormat("pt-BR", { timeZone, hour: "2-digit", minute: "2-digit" }).format(date);
}

export function formatLongDateBR(isoDate: string) {
  const { y, m, d } = parseISODate(isoDate);
  return new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" }).format(new Date(Date.UTC(y, m - 1, d)));
}

export function formatISODateBR(isoDate: string) {
  const { y, m, d } = parseISODate(isoDate);
  return `${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}/${y}`;
}
