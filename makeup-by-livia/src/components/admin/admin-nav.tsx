"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Bell, CalendarDays, Globe, LayoutDashboard, LogOut, Menu, Package, Settings, Users, Wallet, X, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { NAV_ITEMS } from "./nav-items";
import { logoutAction } from "@/server/auth/actions";

const ICONS: Record<string, LucideIcon> = { LayoutDashboard, CalendarDays, Users, Wallet, Package, Globe, Bell, Settings };

function isActive(pathname: string, href: string) {
  return href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`);
}

function Count({ value }: { value: number }) {
  if (!value) return null;
  return <span className="ml-auto min-w-5 rounded-full bg-rose px-1.5 text-center text-[11px] font-semibold leading-5 text-bordo">{value > 99 ? "99+" : value}</span>;
}

export function AdminSidebar({ userName, unread }: { userName: string; unread: number }) {
  const pathname = usePathname();
  return (
    <aside className="satin on-dark sticky top-0 hidden h-dvh w-64 shrink-0 flex-col text-champagne lg:flex">
      <Link href="/admin" className="flex items-center gap-3 px-6 pt-7 pb-8">
        <Image src="/brand/monograma-ll-rose-gold.jpg" alt="" width={1280} height={1118} className="mono-on-dark h-auto w-11" />
        <span className="leading-tight">
          <span className="display block text-xl">Makeup by Lívia</span>
          <span className="block text-[11px] tracking-wide text-rose">Beauty Management</span>
        </span>
      </Link>
      <nav aria-label="Painel" className="flex flex-1 flex-col gap-0.5 px-3">
        {NAV_ITEMS.map((item) => {
          const Icon = ICONS[item.icon];
          const active = isActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn("flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors", active ? "bg-champagne/12 text-champagne" : "text-champagne/70 hover:bg-champagne/6 hover:text-champagne")}
            >
              <Icon className={cn("size-[18px]", active ? "text-rose" : "")} aria-hidden />
              {item.label}
              {item.href === "/admin/notificacoes" && <Count value={unread} />}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-champagne/10 px-6 py-5 text-sm">
        <p className="truncate text-champagne/80">{userName}</p>
        <div className="mt-2 flex items-center gap-4 text-xs">
          <Link href="/" className="text-rose hover:text-champagne" target="_blank">
            Ver site
          </Link>
          <form action={logoutAction}>
            <button type="submit" className="inline-flex items-center gap-1 text-rose hover:text-champagne">
              <LogOut className="size-3.5" aria-hidden /> Sair
            </button>
          </form>
        </div>
      </div>
    </aside>
  );
}

export function AdminMobileNav({ unread }: { unread: number }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const primary = NAV_ITEMS.filter((i) => i.mobile);
  const secondary = NAV_ITEMS.filter((i) => !i.mobile);
  const moreActive = secondary.some((i) => isActive(pathname, i.href));
  return (
    <>
      <header className="satin on-dark sticky top-0 z-30 flex items-center justify-between px-4 py-3 text-champagne lg:hidden">
        <Link href="/admin" className="flex items-center gap-2.5">
          <Image src="/brand/monograma-ll-rose-gold.jpg" alt="" width={1280} height={1118} className="mono-on-dark h-auto w-8" />
          <span className="display text-lg">Makeup by Lívia</span>
        </Link>
        <Link href="/admin/notificacoes" className="relative rounded-full p-2" aria-label={`Notificações${unread ? `: ${unread} não lidas` : ""}`}>
          <Bell className="size-5" aria-hidden />
          {unread > 0 && <span className="absolute top-1 right-1 size-2.5 rounded-full bg-rose" />}
        </Link>
      </header>

      <nav aria-label="Painel" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        <ul className="grid grid-cols-5">
          {primary.map((item) => {
            const Icon = ICONS[item.icon];
            const active = isActive(pathname, item.href);
            return (
              <li key={item.href}>
                <Link href={item.href} aria-current={active ? "page" : undefined} className={cn("flex flex-col items-center gap-1 py-2.5 text-[10.5px]", active ? "text-vinho" : "text-muted")}>
                  <Icon className="size-5" aria-hidden />
                  {item.label === "Visão geral" ? "Início" : item.label}
                </Link>
              </li>
            );
          })}
          <li>
            <button type="button" onClick={() => setOpen(true)} aria-expanded={open} aria-controls="admin-more" className={cn("flex w-full flex-col items-center gap-1 py-2.5 text-[10.5px]", moreActive ? "text-vinho" : "text-muted")}>
              <Menu className="size-5" aria-hidden />
              Mais
            </button>
          </li>
        </ul>
      </nav>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Mais opções" id="admin-more">
          <button type="button" className="absolute inset-0 bg-preto/50" aria-label="Fechar" onClick={() => setOpen(false)} />
          <div className="absolute inset-x-0 bottom-0 rounded-t-3xl bg-linen p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
            <div className="mb-3 flex items-center justify-between">
              <p className="display text-2xl text-bordo">Mais</p>
              <button type="button" onClick={() => setOpen(false)} className="rounded-full p-2 text-vinho" aria-label="Fechar">
                <X className="size-5" aria-hidden />
              </button>
            </div>
            <ul className="flex flex-col gap-1">
              {secondary.map((item) => {
                const Icon = ICONS[item.icon];
                return (
                  <li key={item.href}>
                    <Link href={item.href} onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-3 text-[15px] text-ink hover:bg-champagne">
                      <Icon className="size-5 text-vinho" aria-hidden />
                      {item.label}
                      {item.href === "/admin/notificacoes" && <Count value={unread} />}
                    </Link>
                  </li>
                );
              })}
              <li>
                <Link href="/" target="_blank" onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-3 text-[15px] text-ink hover:bg-champagne">
                  <Globe className="size-5 text-vinho" aria-hidden /> Ver site
                </Link>
              </li>
              <li>
                <form action={logoutAction}>
                  <button type="submit" className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-[15px] text-ink hover:bg-champagne">
                    <LogOut className="size-5 text-vinho" aria-hidden /> Sair
                  </button>
                </form>
              </li>
            </ul>
          </div>
        </div>
      )}
    </>
  );
}
