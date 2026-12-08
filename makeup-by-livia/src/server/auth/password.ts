import "server-only";
import { hash, verify } from "@node-rs/argon2";

// Argon2id (algorithm 2) com parâmetros recomendados pela OWASP (m=19 MiB, t=2, p=1).
const OPTIONS = { algorithm: 2, memoryCost: 19456, timeCost: 2, parallelism: 1 } as const;

export function hashPassword(password: string) {
  return hash(password, OPTIONS);
}

export async function verifyPassword(passwordHash: string, password: string) {
  try {
    return await verify(passwordHash, password);
  } catch {
    return false;
  }
}

export const PASSWORD_MIN_LENGTH = 12;

export function passwordProblems(password: string): string | null {
  if (password.length < PASSWORD_MIN_LENGTH) return `Use pelo menos ${PASSWORD_MIN_LENGTH} caracteres.`;
  if (password.length > 200) return "Use no máximo 200 caracteres.";
  if (!/[a-zA-Z]/.test(password) || !/\d/.test(password)) return "Combine letras e números.";
  return null;
}
