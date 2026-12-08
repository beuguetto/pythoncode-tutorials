import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/server/db";
import { getAvailableSlots } from "@/server/booking/service";
import { rateLimit } from "@/server/auth/rate-limit";
import { isValidISODate } from "@/lib/tz";

export const dynamic = "force-dynamic";

/** Horários livres de um pacote em uma data. Retorna apenas rótulos de horário. */
export async function GET(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  if (!rateLimit(`booking:slots:${ip}`, 90, 60_000).ok) return NextResponse.json({ error: "Muitas requisições." }, { status: 429 });
  const packageId = request.nextUrl.searchParams.get("package") ?? "";
  const date = request.nextUrl.searchParams.get("date") ?? "";
  if (!isValidISODate(date)) return NextResponse.json({ error: "Data inválida." }, { status: 400 });
  const pkg = await db.servicePackage.findFirst({ where: { id: packageId, active: true, published: true }, select: { id: true } });
  if (!pkg) return NextResponse.json({ error: "Pacote indisponível." }, { status: 404 });
  const slots = await getAvailableSlots(pkg.id, date);
  return NextResponse.json({ slots: slots.map((s) => ({ minutes: s.minutes, label: s.label })) }, { headers: { "Cache-Control": "no-store" } });
}
