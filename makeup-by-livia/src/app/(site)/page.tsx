import type { Metadata } from "next";
import { getPublicSiteData } from "@/server/public/site-data";
import { SiteHeader } from "@/components/site/site-header";
import { Hero } from "@/components/site/hero";
import { PortfolioGallery } from "@/components/site/portfolio-gallery";
import { BookingCta, Brands, Contact, Education, Faq, Packages, Pillars, SiteFooter, Story, Testimonials } from "@/components/site/sections";
import { businessJsonLd } from "@/server/public/json-ld";

export async function generateMetadata(): Promise<Metadata> {
  const { content } = await getPublicSiteData();
  return {
    title: { absolute: content.seo.title },
    description: content.seo.description,
    keywords: content.seo.keywords.split(",").map((k) => k.trim()).filter(Boolean),
    alternates: { canonical: "/" },
    openGraph: {
      type: "website",
      locale: "pt_BR",
      url: "/",
      siteName: "Makeup by Lívia",
      title: content.seo.title,
      description: content.seo.description,
      images: [{ url: "/images/og-makeup-by-livia.jpg", width: 1200, height: 630, alt: "Makeup by Lívia — Lívia Logerfo" }],
    },
    twitter: { card: "summary_large_image", title: content.seo.title, description: content.seo.description, images: ["/images/og-makeup-by-livia.jpg"] },
  };
}

export default async function HomePage() {
  const data = await getPublicSiteData();
  const { content } = data;
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: businessJsonLd(data) }} />
      <SiteHeader />
      <main id="conteudo">
        <Hero title={content.hero.title} subtitle={content.hero.subtitle} ctaLabel={content.hero.ctaLabel} />
        <Pillars pillars={content.pillars} />
        <Story story={content.story} />
        <Education items={data.certifications} />
        <Brands brands={data.brands} />
        {data.portfolio.length > 0 && (
          <section id="portfolio" aria-labelledby="portfolio-title" className="scroll-mt-20 bg-linen">
            <div className="mx-auto max-w-7xl px-5 py-24 sm:px-8 lg:py-32">
              <div className="mb-12 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <h2 id="portfolio-title" className="display text-[clamp(2.4rem,5vw,3.8rem)] text-bordo">
                  Portfólio
                </h2>
                <p className="max-w-sm text-[15px] text-muted">Maquiagens reais, de clientes reais, publicadas com autorização.</p>
              </div>
              <PortfolioGallery items={data.portfolio} />
            </div>
          </section>
        )}
        <Packages packages={data.packages} travelFeeCents={data.business.travelFeeCents} />
        <Testimonials items={data.testimonials} />
        <BookingCta enabled={data.business.bookingEnabled} cancellationPolicy={data.business.cancellationPolicy} />
        <Faq items={data.faqs} />
        <Contact contact={content.contact} social={content.social} whatsappNumber={data.business.whatsappNumber} />
      </main>
      <SiteFooter />
    </>
  );
}
