import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { getSessionUser, type SessionUser } from "./session";

/** Sessão da requisição atual (memorizada por requisição). */
export const currentUser = cache(getSessionUser);

/** Para páginas do painel: redireciona ao login se não houver sessão válida. */
export async function requireAdmin(): Promise<SessionUser> {
  const user = await currentUser();
  if (!user) redirect("/admin/login");
  return user;
}

export class UnauthorizedError extends Error {
  constructor() {
    super("Sessão expirada. Entre novamente.");
  }
}

/** Para Server Actions e Route Handlers: lança erro em vez de redirecionar. */
export async function assertAdmin(): Promise<SessionUser> {
  const user = await currentUser();
  if (!user) throw new UnauthorizedError();
  return user;
}
