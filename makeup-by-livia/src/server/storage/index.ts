import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile, unlink, readFile } from "node:fs/promises";
import path from "node:path";
import sharp, { type Metadata } from "sharp";
import { S3Client, PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { db } from "@/server/db";
import { DomainError } from "@/server/action";

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_PIXELS = 40_000_000;
const ALLOWED = new Set(["jpeg", "png", "webp", "avif", "heif"]);

const LOCAL_DIR = path.resolve(process.cwd(), "storage", "uploads");

function s3() {
  return new S3Client({
    region: process.env.S3_REGION || "auto",
    endpoint: process.env.S3_ENDPOINT || undefined,
    forcePathStyle: !!process.env.S3_ENDPOINT,
    credentials: { accessKeyId: process.env.S3_ACCESS_KEY_ID ?? "", secretAccessKey: process.env.S3_SECRET_ACCESS_KEY ?? "" },
  });
}

function driver(): "local" | "s3" {
  return process.env.STORAGE_DRIVER === "s3" ? "s3" : "local";
}

/**
 * Valida e armazena uma imagem enviada pelo painel.
 * - Confere o tipo real pelo conteúdo (não confia na extensão/MIME enviados).
 * - Limita tamanho e resolução.
 * - Regrava como WebP sem metadados (remove EXIF/GPS) preservando a imagem; não recorta nem altera cores.
 */
export async function storeImage(file: File, alt = "") {
  if (!(file instanceof File) || file.size === 0) throw new DomainError("Selecione uma imagem.");
  if (file.size > MAX_UPLOAD_BYTES) throw new DomainError("A imagem deve ter no máximo 10 MB.");
  const input = Buffer.from(await file.arrayBuffer());
  let meta: Metadata;
  try {
    meta = await sharp(input, { limitInputPixels: MAX_PIXELS }).metadata();
  } catch {
    throw new DomainError("Arquivo não reconhecido como imagem.");
  }
  if (!meta.format || !ALLOWED.has(meta.format)) throw new DomainError("Formatos aceitos: JPG, PNG, WebP, AVIF ou HEIC.");

  const { data, info } = await sharp(input, { limitInputPixels: MAX_PIXELS })
    .rotate() // aplica a orientação EXIF antes de descartar metadados
    .resize({ width: 2400, height: 2400, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 88 })
    .toBuffer({ resolveWithObject: true });

  const key = `${new Date().toISOString().slice(0, 7)}/${randomUUID()}.webp`;
  let url: string;
  if (driver() === "s3") {
    const bucket = process.env.S3_BUCKET;
    const publicUrl = process.env.S3_PUBLIC_URL;
    if (!bucket || !publicUrl) throw new DomainError("Armazenamento S3 não configurado (S3_BUCKET/S3_PUBLIC_URL).");
    await s3().send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: data, ContentType: "image/webp", CacheControl: "public, max-age=31536000, immutable" }));
    url = `${publicUrl.replace(/\/$/, "")}/${key}`;
  } else {
    const target = path.join(LOCAL_DIR, key);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, data);
    url = `/media/${key}`;
  }

  return db.mediaAsset.create({
    data: { url, storageKey: key, mimeType: "image/webp", width: info.width, height: info.height, sizeBytes: info.size, alt },
  });
}

export async function deleteStoredObject(storageKey: string | null) {
  if (!storageKey) return; // arquivos estáticos em /public não são removidos
  if (driver() === "s3") {
    await s3().send(new DeleteObjectCommand({ Bucket: process.env.S3_BUCKET, Key: storageKey })).catch(() => undefined);
  } else {
    await unlink(path.join(LOCAL_DIR, storageKey)).catch(() => undefined);
  }
}

/** Lê um arquivo do armazenamento local com proteção contra path traversal. */
export async function readLocalObject(key: string): Promise<Buffer | null> {
  if (!/^[\w-]+\/[\w-]+\.webp$/.test(key)) return null;
  const target = path.resolve(LOCAL_DIR, key);
  if (!target.startsWith(LOCAL_DIR + path.sep)) return null;
  return readFile(target).catch(() => null);
}
