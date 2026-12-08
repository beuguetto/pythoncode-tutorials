import { NextResponse } from "next/server";
import { currentUser } from "@/server/auth/guard";
import { db } from "@/server/db";

export const dynamic = "force-dynamic";

/** Resumo para o painel aberto (polling): não lidas e a mais recente. */
export async function GET() {
  if (!(await currentUser())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const [unread, latest] = await Promise.all([
    db.notification.count({ where: { readAt: null } }),
    db.notification.findFirst({ where: { readAt: null }, orderBy: { createdAt: "desc" }, select: { id: true, title: true, body: true, href: true, createdAt: true } }),
  ]);
  return NextResponse.json({ unread, latest }, { headers: { "Cache-Control": "no-store" } });
}
