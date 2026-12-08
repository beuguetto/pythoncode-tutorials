import "server-only";
import { db } from "@/server/db";
import type { Prisma } from "@/generated/prisma/client";
import { CONTENT_KEYS, contentSchemas, defaultContent, type ContentKey, type ContentValue, type SiteContentMap } from "./schema";

function safeParse<K extends ContentKey>(key: K, value: unknown): ContentValue<K> | null {
  const parsed = contentSchemas[key].safeParse(value);
  return parsed.success ? (parsed.data as ContentValue<K>) : null;
}

/** Conteúdo publicado (ou rascunho, no modo de pré-visualização). Cai no padrão se não houver registro. */
export async function getSiteContent(mode: "published" | "draft" = "published"): Promise<SiteContentMap> {
  const rows = await db.siteContent.findMany();
  const out = { ...defaultContent } as Record<ContentKey, unknown>;
  for (const row of rows) {
    if (!CONTENT_KEYS.includes(row.key as ContentKey)) continue;
    const key = row.key as ContentKey;
    const source = mode === "draft" ? row.draft : (row.published ?? null);
    const value = source ? safeParse(key, source) : null;
    if (value) out[key] = value;
  }
  return out as SiteContentMap;
}

export async function getContentRow(key: ContentKey) {
  const row = await db.siteContent.findUnique({ where: { key } });
  const draft = (row && safeParse(key, row.draft)) ?? defaultContent[key];
  const published = row?.published ? safeParse(key, row.published) : null;
  return { draft, published, publishedAt: row?.publishedAt ?? null, hasUnpublishedChanges: JSON.stringify(draft) !== JSON.stringify(published) };
}

export async function saveDraft<K extends ContentKey>(key: K, value: ContentValue<K>) {
  const data = contentSchemas[key].parse(value) as Prisma.InputJsonValue;
  await db.siteContent.upsert({ where: { key }, update: { draft: data }, create: { key, draft: data } });
}

export async function publish(key: ContentKey) {
  const row = await db.siteContent.findUnique({ where: { key } });
  const draft = row ? safeParse(key, row.draft) : defaultContent[key];
  if (!draft) throw new Error("Rascunho inválido.");
  const data = draft as Prisma.InputJsonValue;
  await db.siteContent.upsert({
    where: { key },
    update: { published: data, publishedAt: new Date() },
    create: { key, draft: data, published: data, publishedAt: new Date() },
  });
}
