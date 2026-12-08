import Image from "next/image";
import Link from "next/link";
import { MessageCircle, AtSign, Mail, MapPin } from "lucide-react";
import type { PublicSiteData } from "@/server/public/site-data";
import { formatBRL } from "@/lib/money";
import { whatsappLink } from "@/lib/whatsapp";
import { formatPhoneBR } from "@/lib/phone";
import { formatISODateBR } from "@/lib/tz";

type C = PublicSiteData["content"];

function SectionHeading({ id, children, kicker, className, tone = "light" }: { id: string; children: React.ReactNode; kicker?: string; className?: string; tone?: "light" | "dark" }) {
  return (
    <div className={className}>
      <h2 id={id} className={`display text-[clamp(2.4rem,5vw,3.8rem)] ${tone === "dark" ? "text-champagne" : "text-bordo"}`}>
        {children}
      </h2>
      {kicker && <p className={`mt-3 max-w-xl text-[15px] leading-relaxed ${tone === "dark" ? "text-rose" : "text-muted"}`}>{kicker}</p>}
    </div>
  );
}

export function Pillars({ pillars }: { pillars: C["pillars"] }) {
  if (!pillars.items.length) return null;
  return (
    <section aria-labelledby="pilares-title" className="bg-champagne">
      <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-24">
        <h2 id="pilares-title" className="sr-only">
          Pilares da marca
        </h2>
        <ul className="grid gap-y-10 sm:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-rose/50">
          {pillars.items.map((p) => (
            <li key={p.title} className="lg:px-8 lg:first:pl-0 lg:last:pr-0">
              <p className="display text-[2.4rem] text-vinho">{p.title}</p>
              <p className="mt-3 max-w-xs text-[14.5px] leading-relaxed text-ink/80">{p.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Story({ story }: { story: C["story"] }) {
  const [lede, ...rest] = story.paragraphs;
  const closing = rest.length > 1 ? rest[rest.length - 1] : null;
  const body = closing ? rest.slice(0, -1) : rest;
  return (
    <section id="sobre" aria-labelledby="historia-title" className="scroll-mt-20 bg-linen">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 py-24 sm:px-8 lg:grid-cols-12 lg:py-32">
        <div className="lg:col-span-4">
          <h2 id="historia-title" className="display text-[clamp(2.4rem,5vw,3.8rem)] text-bordo lg:sticky lg:top-28">
            {story.heading}
          </h2>
        </div>
        <div className="lg:col-span-8 lg:pl-6">
          <p className="display max-w-[30ch] text-[clamp(1.9rem,3.4vw,2.7rem)] leading-[1.15] text-vinho">{lede}</p>
          <div className="prose-story mt-10 max-w-[62ch] text-[16.5px] leading-[1.85] text-ink/90">
            {body.map((p) => (
              <p key={p.slice(0, 32)}>{p}</p>
            ))}
          </div>
          {closing && (
            <blockquote className="mt-14 border-l border-rose-deep/50 pl-6">
              <p className="display max-w-[28ch] text-[clamp(1.6rem,2.8vw,2.2rem)] leading-snug text-bordo italic">{closing}</p>
            </blockquote>
          )}
        </div>
      </div>
    </section>
  );
}

export function Education({ items }: { items: PublicSiteData["certifications"] }) {
  if (!items.length) return null;
  const [main, ...others] = items;
  return (
    <section id="formacao" aria-labelledby="formacao-title" className="scroll-mt-20 bg-champagne">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-24 sm:px-8 lg:grid-cols-12 lg:py-28">
        {main.image && (
          <div className="mx-auto w-full max-w-[380px] lg:col-span-5 lg:max-w-none">
            <div className="arch relative aspect-[1035/1300] bg-line">
              <Image src={main.image.url} alt={main.image.alt || main.title} fill sizes="(min-width: 1024px) 34vw, 380px" className="object-cover object-top" />
            </div>
          </div>
        )}
        <div className="lg:col-span-6 lg:col-start-7">
          <SectionHeading id="formacao-title">Formação profissional</SectionHeading>
          <ul className="mt-10 flex flex-col gap-8">
            {[main, ...others].map((c) => (
              <li key={c.id} className="border-t border-rose-deep/30 pt-6">
                <p className="display text-[1.9rem] leading-tight text-vinho">{c.title}</p>
                {c.institution && <p className="mt-2 text-[15px] text-ink/80">com {c.institution}</p>}
                {c.description && <p className="mt-3 max-w-lg text-[15px] leading-relaxed text-ink/80">{c.description}</p>}
                {(c.completedAt || c.hours) && (
                  <p className="mt-2 text-sm text-muted">
                    {c.completedAt && <>Concluído em {formatISODateBR(c.completedAt)}</>}
                    {c.completedAt && c.hours ? ", " : ""}
                    {c.hours && <>{c.hours} horas</>}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

export function Brands({ brands }: { brands: PublicSiteData["brands"] }) {
  if (!brands.length) return null;
  const Item = ({ b }: { b: PublicSiteData["brands"][number] }) =>
    b.logo ? (
      <Image src={b.logo.url} alt={b.name} width={b.logo.width ?? 160} height={b.logo.height ?? 60} className="h-9 w-auto opacity-90" />
    ) : (
      <span className="display text-[clamp(1.6rem,3vw,2.3rem)] whitespace-nowrap text-champagne italic">{b.name}</span>
    );
  return (
    <section aria-labelledby="marcas-title" className="satin on-dark overflow-hidden text-champagne">
      <div className="mx-auto max-w-7xl px-5 pt-20 sm:px-8">
        <SectionHeading id="marcas-title" tone="dark" kicker="Produtos que fazem parte do meu kit de trabalho.">
          Marcas utilizadas
        </SectionHeading>
      </div>
      {/* Lista acessível; a faixa animada abaixo é decorativa */}
      <ul className="sr-only">
        {brands.map((b) => (
          <li key={b.id}>{b.name}</li>
        ))}
      </ul>
      <div aria-hidden className="group relative mt-12 pb-6 [mask-image:linear-gradient(90deg,transparent,black_10%,black_90%,transparent)]">
        <div className="flex w-max animate-[marquee_48s_linear_infinite] group-hover:[animation-play-state:paused] motion-reduce:w-auto motion-reduce:animate-none">
          {[0, 1].map((copy) => (
            <div key={copy} className={`flex items-center gap-14 pr-14 ${copy ? "motion-reduce:hidden" : "motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:gap-y-6 motion-reduce:px-5"}`}>
              {brands.map((b) => (
                <span key={b.id} className="flex items-center gap-14">
                  <Item b={b} />
                  <span className="text-rose/60">✦</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
      <p className="mx-auto max-w-7xl px-5 pb-16 text-xs text-champagne/55 sm:px-8">Marcas citadas apenas como produtos utilizados nos atendimentos, sem relação de parceria ou patrocínio.</p>
    </section>
  );
}

export function Packages({ packages, travelFeeCents }: { packages: PublicSiteData["packages"]; travelFeeCents: number }) {
  if (!packages.length) return null;
  const groups = [
    { key: "STUDIO", title: "No estúdio", text: "Você vem até o estúdio." },
    { key: "HOME", title: "A domicílio", text: "Eu vou até você, no endereço do seu preparo." },
  ] as const;
  return (
    <section id="pacotes" aria-labelledby="pacotes-title" className="scroll-mt-20 bg-champagne">
      <div className="mx-auto max-w-7xl px-5 py-24 sm:px-8 lg:py-32">
        <SectionHeading id="pacotes-title" kicker="Todos os atendimentos começam com uma conversa sobre o seu momento e o resultado que você deseja.">
          Pacotes
        </SectionHeading>
        <div className="mt-16 grid gap-16 lg:grid-cols-2 lg:gap-20">
          {groups.map((g) => {
            const list = packages.filter((p) => p.location === g.key);
            if (!list.length) return null;
            return (
              <div key={g.key}>
                <h3 className="text-[13px] font-semibold tracking-[0.08em] text-rose-deep">{g.title}</h3>
                <p className="mt-1 text-sm text-muted">{g.text}</p>
                <ul className="mt-8 flex flex-col">
                  {list.map((p) => (
                    <li key={p.id} className="border-t border-rose-deep/25 py-7 last:border-b">
                      <div className="flex items-baseline gap-4">
                        <h4 className="display text-[2.1rem] leading-none text-bordo">{p.name}</h4>
                        <span aria-hidden className="mb-1.5 flex-1 border-b border-dotted border-rose-deep/50" />
                        <p className="display text-[1.9rem] leading-none text-vinho">{formatBRL(p.priceCents).replace(",00", "")}</p>
                      </div>
                      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
                        <p className="text-[15px] text-ink/80">{p.description}</p>
                        {p.bookable && (
                          <Link href={`/agendar?pacote=${p.slug}`} className="text-sm font-medium text-vinho underline decoration-rose-deep/40 underline-offset-6 hover:decoration-vinho" aria-label={`Agendar ${p.name}`}>
                            Agendar
                          </Link>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
                {g.key === "HOME" && travelFeeCents > 0 && <p className="mt-4 text-xs text-muted">Taxa de deslocamento: {formatBRL(travelFeeCents)}.</p>}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function Testimonials({ items }: { items: PublicSiteData["testimonials"] }) {
  if (!items.length) return null;
  return (
    <section aria-labelledby="depoimentos-title" className="bg-linen">
      <div className="mx-auto max-w-7xl px-5 py-24 sm:px-8">
        <SectionHeading id="depoimentos-title">Depoimentos</SectionHeading>
        <ul className="mt-12 grid gap-12 md:grid-cols-2">
          {items.map((t) => (
            <li key={t.id}>
              <figure>
                <blockquote className="display text-[1.7rem] leading-snug text-bordo italic">“{t.content}”</blockquote>
                <figcaption className="mt-4 text-sm text-muted">
                  {t.authorName}
                  {t.occasion ? `, ${t.occasion}` : ""}
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function BookingCta({ enabled, cancellationPolicy }: { enabled: boolean; cancellationPolicy: string | null }) {
  const steps = ["Escolha o pacote", "Escolha a data e um horário livre", "Conte sobre a ocasião", "Envie e fale comigo no WhatsApp"];
  return (
    <section id="agendamento" aria-labelledby="agendamento-title" className="satin on-dark scroll-mt-20 text-champagne">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 py-24 sm:px-8 lg:grid-cols-12 lg:py-28">
        <div className="lg:col-span-5">
          <SectionHeading id="agendamento-title" tone="dark" kicker="Você solicita o horário pelo site e eu confirmo pessoalmente com você.">
            Agendamento
          </SectionHeading>
          {enabled ? (
            <Link href="/agendar" className="mt-10 inline-flex h-13 items-center rounded-full bg-rose px-8 text-[15px] font-semibold text-bordo transition-colors hover:bg-champagne">
              Agende sua experiência
            </Link>
          ) : (
            <p className="mt-8 text-sm text-rose">O agendamento online está pausado no momento. Fale comigo pelos contatos abaixo.</p>
          )}
        </div>
        <ol className="flex flex-col lg:col-span-6 lg:col-start-7">
          {steps.map((s, i) => (
            <li key={s} className="flex items-baseline gap-6 border-t border-champagne/15 py-5 last:border-b">
              <span className="display w-8 text-2xl text-rose">{i + 1}</span>
              <span className="text-[15px] text-champagne/90">{s}</span>
            </li>
          ))}
          <li className="pt-5 text-xs leading-relaxed text-champagne/60">
            A solicitação não garante o horário: o atendimento só está confirmado depois da minha resposta.
            {cancellationPolicy ? ` ${cancellationPolicy}` : ""}
          </li>
        </ol>
      </div>
    </section>
  );
}

export function Faq({ items }: { items: PublicSiteData["faqs"] }) {
  if (!items.length) return null;
  return (
    <section id="duvidas" aria-labelledby="duvidas-title" className="scroll-mt-20 bg-linen">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 py-24 sm:px-8 lg:grid-cols-12">
        <SectionHeading id="duvidas-title" className="lg:col-span-4">
          Perguntas frequentes
        </SectionHeading>
        <div className="lg:col-span-8">
          {items.map((f) => (
            <details key={f.id} className="group border-t border-rose-deep/30 last:border-b">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-6 text-left [&::-webkit-details-marker]:hidden">
                <span className="display text-[1.55rem] leading-snug text-bordo">{f.question}</span>
                <span aria-hidden className="text-2xl text-vinho transition-transform duration-300 group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="max-w-[62ch] pb-7 text-[15.5px] leading-relaxed text-ink/85">{f.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Contact({ contact, social, whatsappNumber }: { contact: C["contact"]; social: C["social"]; whatsappNumber: string | null }) {
  const items: Array<{ icon: React.ReactNode; label: string; href?: string; text: string }> = [];
  if (whatsappNumber) items.push({ icon: <MessageCircle className="size-5" aria-hidden />, label: "WhatsApp", href: whatsappLink(whatsappNumber, "Olá, Lívia! Vim pelo site."), text: formatPhoneBR(whatsappNumber) });
  if (social.instagram) items.push({ icon: <AtSign className="size-5" aria-hidden />, label: "Instagram", href: social.instagram, text: social.instagram.replace(/^https?:\/\/(www\.)?instagram\.com\//, "@").replace(/\/$/, "") });
  if (contact.email) items.push({ icon: <Mail className="size-5" aria-hidden />, label: "E-mail", href: `mailto:${contact.email}`, text: contact.email });
  if (contact.city) items.push({ icon: <MapPin className="size-5" aria-hidden />, label: "Região", text: contact.city });

  return (
    <section id="contato" aria-labelledby="contato-title" className="scroll-mt-20 bg-champagne">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 py-24 sm:px-8 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <SectionHeading id="contato-title" kicker={contact.text}>
            {contact.heading || "Contato"}
          </SectionHeading>
          {contact.serviceHours && <p className="mt-4 text-sm text-muted">{contact.serviceHours}</p>}
        </div>
        <ul className="flex flex-col lg:col-span-6 lg:col-start-7">
          {items.map((i) => (
            <li key={i.label} className="border-t border-rose-deep/30 last:border-b">
              {i.href ? (
                <a href={i.href} target={i.href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer" className="flex items-center gap-5 py-6 text-bordo transition-colors hover:text-vinho">
                  <span className="text-vinho">{i.icon}</span>
                  <span className="text-sm text-muted">{i.label}</span>
                  <span className="display ml-auto text-[1.5rem]">{i.text}</span>
                </a>
              ) : (
                <div className="flex items-center gap-5 py-6 text-bordo">
                  <span className="text-vinho">{i.icon}</span>
                  <span className="text-sm text-muted">{i.label}</span>
                  <span className="display ml-auto text-[1.5rem]">{i.text}</span>
                </div>
              )}
            </li>
          ))}
          {!items.length && (
            <li className="border-t border-rose-deep/30 py-6 text-[15px] text-ink/80">
              Use o <Link href="/agendar" className="text-vinho underline underline-offset-4">formulário de agendamento</Link> para falar comigo.
            </li>
          )}
        </ul>
      </div>
    </section>
  );
}

export function SiteFooter() {
  return (
    <footer className="on-dark bg-preto text-champagne/70">
      <div className="mx-auto flex max-w-7xl flex-col gap-10 px-5 py-14 sm:px-8 md:flex-row md:items-end md:justify-between">
        <Image src="/brand/logo-makeup-by-livia.jpg" alt="Makeup by Lívia — Lívia Logerfo" width={1254} height={1254} className="h-auto w-40 rounded-sm" />
        <div className="flex flex-col gap-3 text-sm md:items-end">
          <nav aria-label="Rodapé" className="flex flex-wrap gap-x-6 gap-y-2">
            <Link href="/agendar" className="hover:text-rose">
              Agendar
            </Link>
            <Link href="/privacidade" className="hover:text-rose">
              Política de privacidade
            </Link>
            <Link href="/admin" className="hover:text-rose" rel="nofollow">
              Área restrita
            </Link>
          </nav>
          <p className="text-xs text-champagne/50">© {new Date().getFullYear()} Makeup by Lívia. Desenvolvido por DBM Software.</p>
        </div>
      </div>
    </footer>
  );
}
