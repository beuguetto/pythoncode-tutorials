import "server-only";
import { db, type Tx } from "@/server/db";
import type { NotificationType } from "@/generated/prisma/enums";

export type NotifyInput = { type: NotificationType; title: string; body: string; href?: string; dedupeKey: string };

/** Cria a notificação uma única vez por dedupeKey (idempotente). */
export async function notify(input: NotifyInput, tx?: Tx) {
  const client = tx ?? db;
  await client.notification.createMany({ data: [input], skipDuplicates: true });
}
