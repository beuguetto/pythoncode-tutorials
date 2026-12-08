import "server-only";

/**
 * Limitador de taxa em memória (janela deslizante). Suficiente para uma única instância;
 * para múltiplas instâncias, trocar por um armazenamento compartilhado (ver ARCHITECTURE.md).
 */
const buckets = new Map<string, number[]>();

export function rateLimit(key: string, limit: number, windowMs: number): { ok: boolean; retryAfterSeconds: number } {
  const now = Date.now();
  const hits = (buckets.get(key) ?? []).filter((t) => now - t < windowMs);
  if (hits.length >= limit) {
    buckets.set(key, hits);
    return { ok: false, retryAfterSeconds: Math.ceil((windowMs - (now - hits[0])) / 1000) };
  }
  hits.push(now);
  buckets.set(key, hits);
  if (buckets.size > 10_000) {
    for (const [k, v] of buckets) if (!v.some((t) => now - t < windowMs)) buckets.delete(k);
  }
  return { ok: true, retryAfterSeconds: 0 };
}

export function resetRateLimit(key: string) {
  buckets.delete(key);
}

/** Verifica sem registrar (para contar apenas falhas, como no login). */
export function isRateLimited(key: string, limit: number, windowMs: number): { limited: boolean; retryAfterSeconds: number } {
  const now = Date.now();
  const hits = (buckets.get(key) ?? []).filter((t) => now - t < windowMs);
  buckets.set(key, hits);
  if (hits.length >= limit) return { limited: true, retryAfterSeconds: Math.ceil((windowMs - (now - hits[0])) / 1000) };
  return { limited: false, retryAfterSeconds: 0 };
}

export function recordHit(key: string) {
  const hits = buckets.get(key) ?? [];
  hits.push(Date.now());
  buckets.set(key, hits);
}
