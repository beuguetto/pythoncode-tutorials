"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/#sobre", label: "Sobre" },
  { href: "/#portfolio", label: "Portfólio" },
  { href: "/#pacotes", label: "Pacotes" },
  { href: "/#duvidas", label: "Dúvidas" },
  { href: "/#contato", label: "Contato" },
];

export function SiteHeader({ solid = false }: { solid?: boolean }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  const filled = solid || scrolled || open;

  return (
    <header className={cn("on-dark fixed inset-x-0 top-0 z-50 text-champagne transition-[background-color,padding] duration-500", filled ? "bg-bordo/95 py-3 backdrop-blur" : "bg-transparent py-5")}>
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:rounded-full focus:bg-champagne focus:px-4 focus:py-2 focus:text-bordo">
        Pular para o conteúdo
      </a>
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 sm:px-8">
        <Link href="/" className="flex items-center gap-3" aria-label="Makeup by Lívia — início">
          <Image src="/brand/monograma-ll-rose-gold.png" alt="" width={640} height={558} priority className="h-auto w-10 sm:w-11" />
          <span className="display hidden text-[1.35rem] sm:inline">Makeup by Lívia</span>
        </Link>

        <nav aria-label="Principal" className="hidden items-center gap-8 lg:flex">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="text-[13px] tracking-wide text-champagne/80 transition-colors hover:text-rose">
              {l.label}
            </Link>
          ))}
          <Link href="/agendar" className="rounded-full border border-rose/70 px-5 py-2 text-[13px] font-medium text-rose transition-colors hover:bg-rose hover:text-bordo">
            Agendar
          </Link>
        </nav>

        <button type="button" className="rounded-full p-2 lg:hidden" aria-expanded={open} aria-controls="menu-mobile" aria-label={open ? "Fechar menu" : "Abrir menu"} onClick={() => setOpen((v) => !v)}>
          {open ? <X className="size-6" aria-hidden /> : <Menu className="size-6" aria-hidden />}
        </button>
      </div>

      {open && (
        <nav id="menu-mobile" aria-label="Principal" className="satin fixed inset-x-0 top-[64px] bottom-0 flex flex-col px-8 pt-10 lg:hidden">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="display border-b border-champagne/10 py-4 text-[2rem]">
              {l.label}
            </Link>
          ))}
          <Link href="/agendar" onClick={() => setOpen(false)} className="mt-10 rounded-full bg-rose py-4 text-center text-[15px] font-semibold text-bordo">
            Agende sua experiência
          </Link>
        </nav>
      )}
    </header>
  );
}
