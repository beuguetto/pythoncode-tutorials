import "server-only";
import { db, type Tx } from "@/server/db";
import type { Prisma } from "@/generated/prisma/client";

export type AuditInput = {
  userId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: Prisma.InputJsonValue;
  ipAddress?: string | null;
};

/** Registra ação administrativa. Nunca inclua senhas, tokens ou dados pessoais completos em metadata. */
export async function audit(input: AuditInput, tx?: Tx) {
  const client = tx ?? db;
  await client.auditLog.create({ data: { ...input, metadata: input.metadata ?? undefined } });
}
