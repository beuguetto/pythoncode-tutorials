"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { cn } from "@/lib/utils";

export type GalleryItem = { id: string; url: string; width: number; height: number; alt: string; title: string | null; category: { slug: string; name: string } | null };

function FadeImage(props: React.ComponentProps<typeof Image>) {
  const [loaded, setLoaded] = useState(false);
  return <Image {...props} alt={props.alt} onLoad={() => setLoaded(true)} className={cn(props.className, "transition-opacity duration-700", loaded ? "opacity-100" : "opacity-0")} />;
}

export function PortfolioGallery({ items }: { items: GalleryItem[] }) {
  const categories = useMemo(() => {
    const map = new Map<string, string>();
    for (const i of items) if (i.category) map.set(i.category.slug, i.category.name);
    return [...map.entries()];
  }, [items]);
  const [filter, setFilter] = useState<string | null>(null);
  const visible = filter ? items.filter((i) => i.category?.slug === filter) : items;
  const [index, setIndex] = useState<number | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const touchX = useRef<number | null>(null);

  const close = useCallback(() => {
    setIndex(null);
    triggerRef.current?.focus();
  }, []);
  const go = useCallback((delta: number) => setIndex((i) => (i === null ? i : (i + delta + visible.length) % visible.length)), [visible.length]);

  useEffect(() => {
    if (index === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      else if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === "Tab" && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>("button");
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    dialogRef.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [index, close, go]);

  const current = index !== null ? visible[index] : null;

  return (
    <MotionConfig reducedMotion="user">
      {categories.length > 1 && (
        <div role="group" aria-label="Filtrar por categoria" className="mb-10 flex flex-wrap gap-2">
          {[[null, "Todas"] as const, ...categories].map(([slug, name]) => (
            <button
              key={slug ?? "all"}
              type="button"
              aria-pressed={filter === slug}
              onClick={() => setFilter(slug)}
              className={cn("rounded-full border px-4 py-1.5 text-[13px] transition-colors", filter === slug ? "border-vinho bg-vinho text-champagne" : "border-rose-deep/40 text-vinho hover:border-vinho")}
            >
              {name}
            </button>
          ))}
        </div>
      )}

      <ul className="columns-2 gap-3 sm:gap-5 lg:columns-3">
        {visible.map((item, i) => (
          <li key={item.id} className="mb-3 break-inside-avoid sm:mb-5">
            <button
              type="button"
              onClick={(e) => {
                triggerRef.current = e.currentTarget;
                setIndex(i);
              }}
              className={cn("group relative block w-full overflow-hidden bg-champagne", i % 5 === 0 ? "arch" : "rounded-sm")}
              aria-label={`Ampliar foto: ${item.alt}`}
            >
              <FadeImage
                src={item.url}
                alt={item.alt}
                width={item.width}
                height={item.height}
                sizes="(min-width: 1024px) 30vw, 48vw"
                className="h-auto w-full transition-transform duration-[1.2s] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
              />
            </button>
          </li>
        ))}
      </ul>

      <AnimatePresence>
        {current && (
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label={`Foto ${index! + 1} de ${visible.length}`}
            className="on-dark fixed inset-0 z-[60] flex flex-col bg-preto/96 text-champagne"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
            onTouchEnd={(e) => {
              if (touchX.current === null) return;
              const dx = e.changedTouches[0].clientX - touchX.current;
              if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
              touchX.current = null;
            }}
          >
            <div className="flex items-center justify-between px-5 py-4">
              <p className="text-sm text-champagne/70" aria-live="polite">
                {index! + 1} de {visible.length}
              </p>
              <button type="button" data-autofocus onClick={close} className="rounded-full p-2 hover:bg-champagne/10" aria-label="Fechar">
                <X className="size-6" aria-hidden />
              </button>
            </div>
            <div className="relative flex-1">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div key={current.id} className="absolute inset-0 px-4 pb-6 sm:px-20" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
                  <div className="relative h-full w-full">
                    <Image src={current.url} alt={current.alt} fill sizes="100vw" className="object-contain" />
                  </div>
                </motion.div>
              </AnimatePresence>
              {visible.length > 1 && (
                <>
                  <button type="button" onClick={() => go(-1)} className="absolute top-1/2 left-2 -translate-y-1/2 rounded-full bg-preto/50 p-3 hover:bg-champagne/10 sm:left-5" aria-label="Foto anterior">
                    <ChevronLeft className="size-6" aria-hidden />
                  </button>
                  <button type="button" onClick={() => go(1)} className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full bg-preto/50 p-3 hover:bg-champagne/10 sm:right-5" aria-label="Próxima foto">
                    <ChevronRight className="size-6" aria-hidden />
                  </button>
                </>
              )}
            </div>
            <p className="mx-auto max-w-2xl px-6 pb-6 text-center text-sm text-champagne/70">{current.title ?? current.alt}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}
