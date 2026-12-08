import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/server/db";
import { bookableDates } from "@/server/booking/service";
import { getBusinessSettings } from "@/server/settings/business";
import { rateLimit } from "@/server/auth/rate-limit";
import { todayISO } from "@/lib/tz";

export const dynamic = "force-dynamic";

/** Datas com horário livre para um pacote (somente datas; nenhum dado de agenda é exposto). */
export async function GET(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  if (!rateLimit(`booking:dates:${ip}`, 60, 60_000).ok) return NextResponse.json({ error: "Muitas requisições." }, { status: 429 });
  const packageId = request.nextUrl.searchParams.get("package") ?? "";
  const pkg = await db.servicePackage.findFirst({ where: { id: packageId, active: true, published: true }, select: { id: true } });
  if (!pkg) return NextResponse.json({ error: "Pacote indisponível." }, { status: 404 });
  const settings = await getBusinessSettings();
  if (!settings.bookingEnabled) return NextResponse.json({ dates: [], enabled: false });
  const from = todayISO(settings.timezone);
  const dates = await bookableDates(pkg.id, from, settings.maxAdvanceDays + 1);
  return NextResponse.json({ dates, from, maxAdvanceDays: settings.maxAdvanceDays, enabled: true }, { headers: { "Cache-Control": "no-store" } });
}
