import "server-only";
import { db, type Tx } from "@/server/db";

export async function getBusinessSettings(tx?: Tx) {
  const client = tx ?? db;
  const existing = await client.businessSettings.findUnique({ where: { id: "default" } });
  return existing ?? client.businessSettings.create({ data: { id: "default" } });
}

export type BusinessSettings = Awaited<ReturnType<typeof getBusinessSettings>>;

/** Sinal de reserva calculado a partir das configurações (0 se desativado). */
export function computeDeposit(settings: Pick<BusinessSettings, "depositEnabled" | "depositCents" | "depositPercent">, totalCents: number) {
  if (!settings.depositEnabled) return 0;
  if (settings.depositCents != null) return Math.min(settings.depositCents, totalCents);
  if (settings.depositPercent != null) return Math.round((totalCents * settings.depositPercent) / 100);
  return 0;
}

export function computeTravelFee(settings: Pick<BusinessSettings, "travelFeeEnabled" | "travelFeeCents">, location: "STUDIO" | "HOME") {
  return location === "HOME" && settings.travelFeeEnabled ? (settings.travelFeeCents ?? 0) : 0;
}
