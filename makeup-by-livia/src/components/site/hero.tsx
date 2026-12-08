"use client";

import Image from "next/image";
import Link from "next/link";
import { motion, MotionConfig } from "motion/react";

const silk = [0.22, 1, 0.36, 1] as const;

export function Hero({ title, subtitle, ctaLabel }: { title: string; subtitle: string; ctaLabel: string }) {
  return (
    <MotionConfig reducedMotion="user">
      <section aria-labelledby="hero-title" className="satin on-dark relative isolate overflow-hidden text-champagne">
        <div className="mx-auto grid min-h-[100svh] max-w-7xl items-center gap-12 px-5 pt-28 pb-16 sm:px-8 lg:grid-cols-12 lg:gap-8 lg:pt-24 lg:pb-20">
          <div className="lg:col-span-7">
            <motion.div initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1.1, ease: silk }}>
              <Image src="/brand/monograma-ll-rose-gold.png" alt="" width={640} height={558} priority className="h-auto w-20 sm:w-24" />
            </motion.div>

            <motion.h1
              id="hero-title"
              className="display mt-8 max-w-[11ch] text-[clamp(3.1rem,8.2vw,6.9rem)] font-light"
              initial={{ opacity: 0, y: 28 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1.1, delay: 0.25, ease: silk }}
            >
              {title}
            </motion.h1>

            <motion.p
              className="mt-6 max-w-md font-display text-[clamp(1.35rem,2.6vw,1.9rem)] leading-snug text-rose italic"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, delay: 0.55, ease: silk }}
            >
              {subtitle}
            </motion.p>

            <motion.div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.9, delay: 0.85 }}>
              <Link href="/agendar" className="inline-flex h-13 items-center rounded-full bg-rose px-8 text-[15px] font-semibold text-bordo transition-colors hover:bg-champagne">
                {ctaLabel}
              </Link>
              <Link href="#portfolio" className="text-sm text-champagne/80 underline decoration-rose/50 underline-offset-8 transition-colors hover:text-rose">
                Ver portfólio
              </Link>
            </motion.div>
          </div>

          <div className="relative mx-auto w-full max-w-[420px] lg:col-span-5 lg:max-w-none">
            {/* Arco de contorno rose gold, deslocado: eco dos espelhos do estúdio */}
            <motion.div
              aria-hidden
              className="arch absolute inset-0 translate-x-4 -translate-y-4 border border-rose/45 sm:translate-x-6 sm:-translate-y-6"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 1.4, delay: 0.9 }}
            />
            <motion.div
              className="arch relative aspect-[3/4] bg-vinho"
              initial={{ clipPath: "inset(100% 0 0 0)" }}
              animate={{ clipPath: "inset(0% 0 0 0)" }}
              transition={{ duration: 1.5, delay: 0.15, ease: silk }}
            >
              <Image
                src="/images/livia/livia-logerfo-retrato.jpg"
                alt="Retrato de Lívia Logerfo, maquiadora, com fundo bordô"
                fill
                priority
                sizes="(min-width: 1024px) 40vw, (min-width: 640px) 420px, 90vw"
                className="object-cover object-[50%_30%]"
              />
            </motion.div>
            <p className="mt-5 text-right text-xs tracking-wide text-rose/90">Lívia Logerfo, maquiadora e estudante de Psicologia</p>
          </div>
        </div>
      </section>
    </MotionConfig>
  );
}
