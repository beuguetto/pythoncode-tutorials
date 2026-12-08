import type { Metadata } from "next";
import Link from "next/link";
import { getPublicSiteData } from "@/server/public/site-data";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/sections";

export const metadata: Metadata = {
  title: "Política de privacidade",
  description: "Como a Makeup by Lívia trata os dados pessoais enviados pelo site, conforme a LGPD.",
  alternates: { canonical: "/privacidade" },
};

export default async function PrivacyPage() {
  const { content } = await getPublicSiteData();
  const privacy = content.privacy;
  return (
    <>
      <SiteHeader solid />
      <main id="conteudo" className="bg-linen">
        <article className="mx-auto max-w-3xl px-5 pt-36 pb-24 sm:px-8">
          <h1 className="display text-[clamp(2.6rem,6vw,4rem)] text-bordo">{privacy.title}</h1>
          {privacy.updatedAtLabel && <p className="mt-3 text-sm text-muted">Atualizada em {privacy.updatedAtLabel}</p>}
          <div className="mt-12 flex flex-col gap-10">
            {privacy.sections.map((s) => (
              <section key={s.heading}>
                <h2 className="display text-[1.8rem] text-vinho">{s.heading}</h2>
                {s.body.split(/\n{2,}/).map((p) => (
                  <p key={p.slice(0, 24)} className="mt-3 text-[16px] leading-[1.8] text-ink/90">
                    {p}
                  </p>
                ))}
              </section>
            ))}
          </div>
          <p className="mt-16">
            <Link href="/" className="text-sm text-vinho underline underline-offset-4">
              Voltar ao início
            </Link>
          </p>
        </article>
      </main>
      <SiteFooter />
    </>
  );
}
