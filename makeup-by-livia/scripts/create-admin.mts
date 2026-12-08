/**
 * Cria ou redefine a senha de uma administradora.
 * Uso: ADMIN_EMAIL=... ADMIN_PASSWORD=... ADMIN_NAME=... npm run admin:create
 * A senha nunca é gravada em arquivo; apenas o hash Argon2id vai para o banco.
 */
import "dotenv/config";
import { hash } from "@node-rs/argon2";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD ?? "";
const name = process.env.ADMIN_NAME?.trim() || "Administradora";

if (!email || !/^\S+@\S+\.\S+$/.test(email)) throw new Error("Defina ADMIN_EMAIL com um e-mail válido.");
if (password.length < 12 || !/[a-zA-Z]/.test(password) || !/\d/.test(password)) throw new Error("ADMIN_PASSWORD precisa ter 12+ caracteres, com letras e números.");

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });
const passwordHash = await hash(password, { algorithm: 2, memoryCost: 19456, timeCost: 2, parallelism: 1 });
const user = await db.user.upsert({
  where: { email },
  update: { passwordHash, passwordChangedAt: new Date(), failedLoginCount: 0, lockedUntil: null, active: true },
  create: { email, name, passwordHash, role: "OWNER" },
});
await db.auditLog.create({ data: { userId: user.id, action: "user.provision", entityType: "User", entityId: user.id } });
console.log(`Administradora pronta: ${email}`);
await db.$disconnect();
