import "server-only";
import type { PublicSiteData } from "./site-data";

/** Dados estruturados (schema.org) com apenas informações reais cadastradas. */
export function businessJsonLd(data: PublicSiteData): string {
  const appUrl = process.env.APP_URL ?? "http://localhost:3000";
  const prices = data.packages.map((p) => p.priceCents);
  const sameAs = [data.content.social.instagram, data.content.social.tiktok, data.content.social.facebook].filter(Boolean);
  const json: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "HealthAndBeautyBusiness",
    "@id": `${appUrl}/#negocio`,
    name: "Makeup by Lívia",
    description: data.content.seo.description,
    url: appUrl,
    image: `${appUrl}/images/og-makeup-by-livia.jpg`,
    logo: `${appUrl}/brand/logo-makeup-by-livia.jpg`,
    founder: { "@type": "Person", name: "Lívia Logerfo", jobTitle: "Maquiadora" },
    ...(prices.length ? { priceRange: `R$ ${Math.min(...prices) / 100}–R$ ${Math.max(...prices) / 100}` } : {}),
    ...(data.business.whatsappNumber ? { telephone: `+${data.business.whatsappNumber}` } : {}),
    ...(data.content.contact.email ? { email: data.content.contact.email } : {}),
    ...(data.content.contact.city ? { areaServed: data.content.contact.city } : {}),
    ...(sameAs.length ? { sameAs } : {}),
    makesOffer: data.packages.map((p) => ({
      "@type": "Offer",
      price: (p.priceCents / 100).toFixed(2),
      priceCurrency: "BRL",
      itemOffered: { "@type": "Service", name: p.name, description: p.description },
    })),
  };
  // Escapa "<" para impedir fechamento prematuro da tag <script>
  return JSON.stringify(json).replace(/</g, "\\u003c");
}
