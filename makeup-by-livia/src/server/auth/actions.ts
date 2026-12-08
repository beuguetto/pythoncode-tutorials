"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/server/db";
import { hashPassword, verifyPassword, passwordProblems } from "./password";
import { createSession, destroySession, destroyOtherSessions } from "./session";
import { isRateLimited, recordHit, resetRateLimit } from "./rate-limit";
import { clientIp, clientUserAgent } from "@/server/request";
import { audit } from "@/server/audit";
import { adminAction, DomainError, type ActionState } from "@/server/action";

const MAX_FAILED = 5;
const LOCK_MINUTES = 15;
// Hash fixo usado quando o e-mail não existe, para o tempo de resposta não revelar contas válidas.
let dummyHash: string | null = null;

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Informe um e-mail válido.").max(200),
  password: z.string().min(1, "Informe a senha.").max(200),
});

export async function loginAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = loginSchema.safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) return { ok: false, error: "Informe e-mail e senha." };
  const { email, password } = parsed.data;
  const ip = await clientIp();

  // Só tentativas que falham contam para o limite (por IP e por e-mail).
  const WINDOW = 15 * 60_000;
  const byIp = isRateLimited(`login:ip:${ip}`, 20, WINDOW);
  const byEmail = isRateLimited(`login:email:${email}`, 8, WINDOW);
  if (byIp.limited || byEmail.limited) {
    return { ok: false, error: `Muitas tentativas. Aguarde ${Math.ceil(Math.max(byIp.retryAfterSeconds, byEmail.retryAfterSeconds) / 60)} minuto(s).` };
  }
  const fail = () => {
    recordHit(`login:ip:${ip}`);
    recordHit(`login:email:${email}`);
  };

  const user = await db.user.findUnique({ where: { email } });
  const generic = { ok: false as const, error: "E-mail ou senha incorretos." };
  if (!user || !user.active) {
    dummyHash ??= await hashPassword("senha-inexistente-0000");
    await verifyPassword(dummyHash, password);
    fail();
    return generic;
  }
  if (user.lockedUntil && user.lockedUntil > new Date()) {
    return { ok: false, error: "Acesso temporariamente bloqueado por tentativas incorretas. Tente novamente em alguns minutos." };
  }
  const valid = await verifyPassword(user.passwordHash, password);
  if (!valid) {
    fail();
    const failed = user.failedLoginCount + 1;
    await db.user.update({
      where: { id: user.id },
      data: { failedLoginCount: failed >= MAX_FAILED ? 0 : failed, lockedUntil: failed >= MAX_FAILED ? new Date(Date.now() + LOCK_MINUTES * 60_000) : null },
    });
    await audit({ userId: user.id, action: failed >= MAX_FAILED ? "auth.locked" : "auth.login_failed", entityType: "User", entityId: user.id, ipAddress: ip });
    return generic;
  }

  await db.user.update({ where: { id: user.id }, data: { failedLoginCount: 0, lockedUntil: null } });
  await db.session.deleteMany({ where: { userId: user.id, expiresAt: { lt: new Date() } } });
  await createSession(user.id, { ip, userAgent: await clientUserAgent() });
  resetRateLimit(`login:email:${email}`);
  await audit({ userId: user.id, action: "auth.login", entityType: "User", entityId: user.id, ipAddress: ip });

  const next = String(formData.get("next") ?? "");
  redirect(next.startsWith("/admin") && !next.startsWith("//") ? next : "/admin");
}

export async function logoutAction() {
  await destroySession();
  redirect("/admin/login");
}

export const changePasswordAction = adminAction(
  z
    .object({
      currentPassword: z.string().min(1, "Informe a senha atual."),
      newPassword: z.string().max(200),
      confirmPassword: z.string(),
    })
    .refine((v) => v.newPassword === v.confirmPassword, { path: ["confirmPassword"], message: "As senhas não conferem." }),
  async (input, { user, ip }) => {
    const problem = passwordProblems(input.newPassword);
    if (problem) return { ok: false, error: problem, fieldErrors: { newPassword: [problem] } };
    const record = await db.user.findUniqueOrThrow({ where: { id: user.id } });
    if (!(await verifyPassword(record.passwordHash, input.currentPassword))) throw new DomainError("Senha atual incorreta.");
    await db.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(input.newPassword) } });
    await destroyOtherSessions(user.id);
    await audit({ userId: user.id, action: "auth.password_changed", entityType: "User", entityId: user.id, ipAddress: ip });
    return { ok: true, message: "Senha alterada. Outras sessões foram encerradas." };
  },
);
