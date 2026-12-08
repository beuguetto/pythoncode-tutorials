import "server-only";
import { z } from "zod";
import { assertAdmin, UnauthorizedError } from "@/server/auth/guard";
import type { SessionUser } from "@/server/auth/session";
import { clientIp } from "@/server/request";
import { parseBRLToCents } from "@/lib/money";

export type ActionState<T = undefined> =
  | { ok: true; message?: string; data?: T }
  | { ok: false; error: string; fieldErrors?: Record<string, string[] | undefined> }
  | null;

/** Erro de regra de negócio com mensagem pronta para a interface. */
export class DomainError extends Error {}

/**
 * Converte FormData em objeto simples. Campos repetidos ou terminados em "[]" viram arrays.
 * Arquivos são mantidos como File.
 */
export function formToObject(formData: FormData): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const key of new Set(formData.keys())) {
    if (key.startsWith("$ACTION")) continue;
    const values = formData.getAll(key);
    const clean = key.endsWith("[]") ? key.slice(0, -2) : key;
    out[clean] = key.endsWith("[]") || values.length > 1 ? values : values[0];
  }
  return out;
}

export type AdminContext = { user: SessionUser; ip: string };

/**
 * Envolve uma Server Action administrativa: exige sessão válida, valida a entrada com Zod
 * e converte erros conhecidos em mensagens. Use com useActionState(action, null).
 */
export function adminAction<S extends z.ZodType, R = undefined>(
  schema: S,
  handler: (input: z.infer<S>, ctx: AdminContext) => Promise<ActionState<R> | void>,
) {
  return async (_prev: ActionState<R>, formData: FormData): Promise<ActionState<R>> => {
    try {
      const user = await assertAdmin();
      const parsed = schema.safeParse(formToObject(formData));
      if (!parsed.success) {
        const flat = z.flattenError(parsed.error);
        return { ok: false, error: flat.formErrors[0] ?? "Revise os campos destacados.", fieldErrors: flat.fieldErrors as Record<string, string[]> };
      }
      const result = await handler(parsed.data, { user, ip: await clientIp() });
      return result ?? { ok: true };
    } catch (error) {
      return toActionError(error);
    }
  };
}

export function toActionError(error: unknown): { ok: false; error: string } {
  if (error instanceof DomainError || error instanceof UnauthorizedError) return { ok: false, error: error.message };
  // redirect()/notFound() do Next precisam ser propagados
  if (error && typeof error === "object" && "digest" in error && typeof (error as { digest: unknown }).digest === "string" && (error as { digest: string }).digest.startsWith("NEXT_")) throw error;
  if (isUniqueViolation(error)) return { ok: false, error: "Este registro já foi lançado. Atualize a página para ver o estado atual." };
  console.error("[action]", error);
  return { ok: false, error: "Não foi possível concluir a operação. Tente novamente." };
}

export function isUniqueViolation(error: unknown): boolean {
  return !!error && typeof error === "object" && "code" in error && (error as { code: string }).code === "P2002";
}

/** Violação da constraint de exclusão de horários (Postgres 23P01). */
export function isOverlapViolation(error: unknown): boolean {
  const text = String((error as Error)?.message ?? "") + JSON.stringify(error ?? {});
  return text.includes("23P01") || text.includes("Appointment_no_overlap");
}

// Helpers de validação reutilizáveis
export const zBool = z.preprocess((v) => v === "on" || v === "true" || v === true || v === "1", z.boolean());
export const zOptionalText = (max = 2000) =>
  z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? undefined : typeof v === "string" ? v.trim() : v), z.string().max(max).optional());
export const zText = (min = 1, max = 200) => z.string().trim().min(min, "Campo obrigatório.").max(max, `Use no máximo ${max} caracteres.`);
export const zId = z.string().min(1).max(64);
export const zIdempotencyKey = z.string().uuid("Formulário inválido. Recarregue a página.");

/** Valor em reais digitado pela usuária → centavos inteiros (>= 0). */
export const zMoney = z.preprocess(
  (v) => (typeof v === "string" ? (v.trim() === "" ? undefined : (parseBRLToCents(v) ?? Number.NaN)) : v),
  z.number({ error: "Informe um valor válido." }).int().min(0, "O valor não pode ser negativo.").max(100_000_000),
);
export const zOptionalMoney = z.preprocess(
  (v) => (typeof v === "string" ? (v.trim() === "" ? undefined : (parseBRLToCents(v) ?? Number.NaN)) : v),
  z.number({ error: "Informe um valor válido." }).int().min(0).max(100_000_000).optional(),
);
