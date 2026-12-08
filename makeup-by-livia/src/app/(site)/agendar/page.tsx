import type { Metadata } from "next";
import Image from "next/image";
import { getPublicSiteData } from "@/server/public/site-data";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/sections";
import { BookingWizard } from "@/components/site/booking-wizard";

export const metadata: Metadata = {
  title: "Agendar",
  description: "Solicite seu horário com a Lívia: escolha o pacote, a data e um horário livre. A confirmação é feita pessoalmente pelo WhatsApp.",
  alternates: { canonical: "/agendar" },
};

export default async function BookingPage({ searchParams }: PageProps<"/agendar">) {
  const { pacote } = await searchParams;
  const data = await getPublicSiteData();
  const packages = data.packages.filter((p) => p.bookable).map(({ id, slug, name, description, location, priceCents }) => ({ id, slug, name, description, location, priceCents }));

  return (
    <>
      <SiteHeader solid />
      <main id="conteudo" className="bg-linen">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 pt-28 pb-24 sm:px-8 lg:grid-cols-12 lg:gap-16 lg:pt-36">
          <aside className="satin on-dark relative hidden overflow-hidden rounded-t-full text-champagne lg:col-span-4 lg:block lg:self-start">
            <div className="flex flex-col items-center px-10 pt-24 pb-12 text-center">
              <Image src="/brand/monograma-ll-rose-gold.png" alt="" width={640} height={558} className="h-auto w-24" />
              <h1 className="display mt-8 text-[2.8rem] leading-[1.05]">Agende sua experiência</h1>
              <p className="mt-4 text-sm leading-relaxed text-rose">Você solicita o horário aqui e eu confirmo pessoalmente com você pelo WhatsApp.</p>
            </div>
          </aside>
          <div className="lg:col-span-7 lg:col-start-6">
            <h1 className="display mb-8 text-[2.6rem] text-bordo lg:hidden">Agende sua experiência</h1>
            {!data.business.bookingEnabled ? (
              <p className="rounded-2xl border border-line bg-white p-6 text-[15px] text-ink/80">O agendamento online está pausado no momento. Use os contatos do site para falar com a Lívia.</p>
            ) : packages.length === 0 ? (
              <p className="rounded-2xl border border-line bg-white p-6 text-[15px] text-ink/80">Nenhum pacote está disponível para agendamento agora.</p>
            ) : (
              <BookingWizard packages={packages} initialSlug={typeof pacote === "string" ? pacote : undefined} travelFeeCents={data.business.travelFeeCents} />
            )}
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
