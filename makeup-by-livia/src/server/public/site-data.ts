import "server-only";
import { cache } from "react";
import { db } from "@/server/db";
import { getSiteContent } from "@/server/content/service";
import { isPreviewing } from "@/server/content/preview";
import { getBusinessSettings } from "@/server/settings/business";

/**
 * Dados públicos do site. Somente campos destinados à publicação — nenhum dado de cliente.
 * Portfólio e depoimentos exigem autorização registrada além do status publicado.
 */
export const getPublicSiteData = cache(async () => {
  const preview = await isPreviewing();
  const [content, settings, packages, brands, certifications, portfolio, testimonials, faqs] = await Promise.all([
    getSiteContent(preview ? "draft" : "published"),
    getBusinessSettings(),
    db.servicePackage.findMany({ where: { published: true }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }], include: { image: true } }),
    db.brand.findMany({ where: { published: true }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }], include: { logo: true } }),
    db.certification.findMany({ where: { published: true }, orderBy: [{ sortOrder: "asc" }], include: { image: true } }),
    db.portfolioImage.findMany({
      where: { published: true, publicationAuthorized: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      include: { asset: true, category: true },
    }),
    db.testimonial.findMany({ where: { published: true, authorized: true }, orderBy: [{ sortOrder: "asc" }] }),
    db.faq.findMany({ where: { published: true }, orderBy: [{ sortOrder: "asc" }] }),
  ]);

  return {
    preview,
    content,
    business: {
      whatsappNumber: settings.whatsappNumber,
      bookingEnabled: settings.bookingEnabled,
      travelFeeCents: settings.travelFeeEnabled ? (settings.travelFeeCents ?? 0) : 0,
      cancellationPolicy: settings.cancellationPolicyEnabled ? settings.cancellationPolicyText : null,
      depositInfo: settings.depositEnabled ? { cents: settings.depositCents, percent: settings.depositPercent } : null,
    },
    packages: packages.map((p) => ({
      id: p.id,
      slug: p.slug,
      name: p.name,
      description: p.description,
      location: p.location,
      includesHair: p.includesHair,
      priceCents: p.priceCents,
      bookable: p.active,
      image: p.image ? { url: p.image.url, width: p.image.width, height: p.image.height, alt: p.image.alt } : null,
    })),
    brands: brands.map((b) => ({ id: b.id, name: b.name, logo: b.logo ? { url: b.logo.url, width: b.logo.width, height: b.logo.height } : null })),
    certifications: certifications.map((c) => ({
      id: c.id,
      title: c.title,
      institution: c.institution,
      description: c.description,
      completedAt: c.completedAt ? c.completedAt.toISOString().slice(0, 10) : null,
      hours: c.hours,
      image: c.image ? { url: c.image.url, width: c.image.width ?? 1000, height: c.image.height ?? 1300, alt: c.image.alt } : null,
    })),
    portfolio: portfolio.map((p) => ({
      id: p.id,
      url: p.asset.url,
      width: p.asset.width ?? 960,
      height: p.asset.height ?? 1280,
      alt: p.alt,
      title: p.title,
      category: p.category ? { slug: p.category.slug, name: p.category.name } : null,
    })),
    testimonials: testimonials.map((t) => ({ id: t.id, authorName: t.authorName, content: t.content, occasion: t.occasion })),
    faqs: faqs.map((f) => ({ id: f.id, question: f.question, answer: f.answer })),
  };
});

export type PublicSiteData = Awaited<ReturnType<typeof getPublicSiteData>>;
