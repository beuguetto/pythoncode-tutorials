/**
 * Seed idempotente. Insere apenas dados reais fornecidos pela marca:
 * configurações (com regras comerciais desativadas), os 4 pacotes oficiais, marcas utilizadas,
 * formação, portfólio, FAQ factual e conteúdo do site. Nenhuma cliente ou valor financeiro fictício.
 *
 * SEED_DEMO=true adiciona horários de atendimento de exemplo (somente desenvolvimento/testes).
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, type Prisma } from "../src/generated/prisma/client";
import { defaultContent, CONTENT_KEYS } from "../src/server/content/schema";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

const packages = [
  { slug: "signature", name: "Signature", description: "Maquiagem personalizada.", location: "STUDIO", includesHair: false, priceCents: 7000, durationMinutes: 60, sortOrder: 1 },
  { slug: "signature-beauty", name: "Signature Beauty", description: "Maquiagem + cabelo.", location: "STUDIO", includesHair: true, priceCents: 11000, durationMinutes: 120, sortOrder: 2 },
  { slug: "exclusive", name: "Exclusive", description: "Maquiagem a domicílio.", location: "HOME", includesHair: false, priceCents: 9000, durationMinutes: 60, sortOrder: 3 },
  { slug: "exclusive-beauty", name: "Exclusive Beauty", description: "Maquiagem a domicílio + cabelo.", location: "HOME", includesHair: true, priceCents: 13000, durationMinutes: 120, sortOrder: 4 },
] as const;

const brands = ["Kohl Beauty", "Make More", "Catharine Hill", "Dior", "Océane", "Rare Beauty", "Maria Margarida", "Petrize", "Bruna Tavares", "KIKO Milano"];

const portfolio = [
  { file: "portfolio-01.jpg", w: 960, h: 1280, alt: "Cliente de perfil com pele luminosa, delineado gatinho e batom terracota" },
  { file: "portfolio-02.jpg", w: 960, h: 1280, alt: "Cliente de olhos fechados com sombra cobre cintilante e gloss nude" },
  { file: "portfolio-03.jpg", w: 960, h: 1280, alt: "Cliente de cabelos cacheados com olhos dourados esfumados e boca marrom com gloss" },
  { file: "portfolio-04.jpg", w: 724, h: 1280, alt: "Cliente de olhos fechados com esfumado rosado, cílios marcados e boca malva" },
  { file: "portfolio-05.jpg", w: 734, h: 1280, alt: "Cliente olhando para a câmera com olhos esfumados em tons de marrom e boca malva" },
  { file: "portfolio-06.jpg", w: 960, h: 1280, alt: "Cliente com esfumado preto intenso e batom vinho com brilho" },
  { file: "portfolio-07.jpg", w: 960, h: 1280, alt: "Cliente com coque baixo, blush rosado, pele iluminada e gloss rosado" },
  { file: "portfolio-08.jpg", w: 1003, h: 1280, alt: "Cliente sorrindo de perfil com pele iluminada, cílios volumosos e boca rosada" },
];

const faqs = [
  {
    question: "Qual é a diferença entre os pacotes Signature e Exclusive?",
    answer: "Os pacotes Signature são realizados no estúdio. Os pacotes Exclusive são realizados a domicílio, no endereço que você informar. As versões Beauty incluem cabelo.",
  },
  {
    question: "Enviar a solicitação pelo site já garante o meu horário?",
    answer: "Não. A solicitação fica registrada e você é direcionada ao WhatsApp para falar com a Lívia. O horário só está garantido depois que ela confirmar o atendimento.",
  },
  {
    question: "Como meus dados são usados?",
    answer: "Seus dados servem apenas para organizar e realizar o atendimento. Os detalhes estão na política de privacidade.",
  },
];

async function main() {
  await db.businessSettings.upsert({ where: { id: "default" }, update: {}, create: { id: "default" } });

  for (const p of packages) {
    await db.servicePackage.upsert({ where: { slug: p.slug }, update: {}, create: { ...p } });
  }

  for (const [i, name] of brands.entries()) {
    await db.brand.upsert({ where: { name }, update: {}, create: { name, sortOrder: i + 1 } });
  }

  const certAsset = await upsertAsset("/images/certifications/vip-class-mari-vicentine.jpg", 1035, 1411, "Lívia recebendo o certificado do VIP Class das mãos de Mari Vicentine, no estúdio");
  if (!(await db.certification.findFirst({ where: { title: "VIP Class — Curso de Maquiagem Profissional" } }))) {
    await db.certification.create({
      data: { title: "VIP Class — Curso de Maquiagem Profissional", institution: "Mari Vicentine", imageId: certAsset.id, sortOrder: 1 },
    });
  }

  for (const [i, p] of portfolio.entries()) {
    const asset = await upsertAsset(`/images/portfolio/${p.file}`, p.w, p.h, p.alt);
    if (!(await db.portfolioImage.findFirst({ where: { assetId: asset.id } }))) {
      await db.portfolioImage.create({
        data: {
          assetId: asset.id,
          alt: p.alt,
          sortOrder: i + 1,
          publicationAuthorized: true,
          authorizationNote: "Fotografia enviada pela administradora para publicação no portfólio do site.",
          published: true,
        },
      });
    }
  }

  await upsertAsset("/images/livia/livia-logerfo-retrato.jpg", 1086, 1448, "Retrato de Lívia Logerfo com fundo bordô");

  const categories: Array<{ name: string; type: "INCOME" | "EXPENSE"; system?: boolean }> = [
    { name: "Atendimentos", type: "INCOME", system: true },
    { name: "Outras receitas", type: "INCOME" },
    { name: "Produtos e materiais", type: "EXPENSE", system: true },
    { name: "Transporte", type: "EXPENSE" },
    { name: "Cursos e formação", type: "EXPENSE" },
    { name: "Divulgação", type: "EXPENSE" },
    { name: "Outras despesas", type: "EXPENSE" },
  ];
  for (const c of categories) {
    await db.financialCategory.upsert({ where: { name_type: { name: c.name, type: c.type } }, update: {}, create: { name: c.name, type: c.type, system: c.system ?? false } });
  }

  if ((await db.faq.count()) === 0) {
    await db.faq.createMany({ data: faqs.map((f, i) => ({ ...f, sortOrder: i + 1 })) });
  }

  for (const key of CONTENT_KEYS) {
    const value = defaultContent[key] as Prisma.InputJsonValue;
    await db.siteContent.upsert({ where: { key }, update: {}, create: { key, draft: value, published: value, publishedAt: new Date() } });
  }

  if (process.env.SEED_DEMO === "true") {
    if (process.env.NODE_ENV === "production") throw new Error("SEED_DEMO não pode ser usado em produção.");
    if ((await db.availabilityRule.count()) === 0) {
      // Exemplo para desenvolvimento: terça a sábado, 09:00–19:00
      await db.availabilityRule.createMany({ data: [2, 3, 4, 5, 6].map((weekday) => ({ weekday, startMinute: 540, endMinute: 1140 })) });
    }
    console.log("Dados de demonstração (horários) aplicados.");
  }

  console.log("Seed concluído.");
}

async function upsertAsset(url: string, width: number, height: number, alt: string) {
  const existing = await db.mediaAsset.findFirst({ where: { url } });
  return existing ?? db.mediaAsset.create({ data: { url, mimeType: "image/jpeg", width, height, alt } });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
