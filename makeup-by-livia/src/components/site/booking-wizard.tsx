"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { Check, ChevronLeft, ChevronRight, Loader2, MessageCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatBRL } from "@/lib/money";
import { normalizePhoneBR } from "@/lib/phone";
import { addDaysISO, formatLongDateBR, parseISODate } from "@/lib/tz";
import { submitBookingRequest, type BookingResult } from "@/app/(site)/agendar/actions";

export type WizardPackage = { id: string; slug: string; name: string; description: string; location: "STUDIO" | "HOME"; priceCents: number };

const schema = z.object({
  packageId: z.string().min(1, "Escolha um pacote."),
  date: z.string().min(1, "Escolha uma data."),
  minutes: z.number({ error: "Escolha um horário." }).int().min(0),
  name: z.string().trim().min(2, "Informe seu nome.").max(120),
  phone: z.string().trim().refine((v) => normalizePhoneBR(v) !== null, "Informe um telefone com DDD."),
  occasion: z.string().trim().min(2, "Conte qual é a ocasião.").max(120),
  notes: z.string().trim().max(1000, "Use no máximo 1000 caracteres."),
  address: z.string().trim().max(300),
  privacyAccepted: z.boolean().refine((v) => v, "É preciso aceitar a política de privacidade para enviar."),
  website: z.string().max(0),
});
type FormValues = z.infer<typeof schema>;

const STEPS = ["Pacote", "Data e horário", "Seus dados", "Revisão"] as const;
const WEEKDAYS = ["D", "S", "T", "Q", "Q", "S", "S"];
const silk = [0.22, 1, 0.36, 1] as const;

function maskPhone(v: string) {
  const d = v.replace(/\D/g, "").slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

export function BookingWizard({ packages, initialSlug, travelFeeCents }: { packages: WizardPackage[]; initialSlug?: string; travelFeeCents: number }) {
  const initial = packages.find((p) => p.slug === initialSlug);
  const [step, setStep] = useState(initial ? 1 : 0);
  const [result, setResult] = useState<Extract<BookingResult, { ok: true }> | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const topRef = useRef<HTMLDivElement>(null);
  const firstRender = useRef(true);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const top = topRef.current?.getBoundingClientRect().top ?? 0;
    if (top < 0) topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [step]);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    mode: "onTouched",
    defaultValues: { packageId: initial?.id ?? "", date: "", minutes: undefined as unknown as number, name: "", phone: "", occasion: "", notes: "", address: "", privacyAccepted: false, website: "" },
  });
  const { register, setValue, trigger, handleSubmit, setError, control, formState } = form;
  const values = useWatch({ control });
  const pkg = packages.find((p) => p.id === values.packageId);
  const isHome = pkg?.location === "HOME";
  const total = pkg ? pkg.priceCents + (isHome ? travelFeeCents : 0) : 0;

  // ── disponibilidade ──
  const [dates, setDates] = useState<string[] | null>(null);
  const [slots, setSlots] = useState<Array<{ minutes: number; label: string }> | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    if (!values.packageId) return;
    let cancelled = false;
    setDates(null);
    setLoadError(null);
    fetch(`/api/booking/dates?package=${encodeURIComponent(values.packageId)}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error())))
      .then((d: { dates: string[] }) => !cancelled && setDates(d.dates))
      .catch(() => !cancelled && setLoadError("Não foi possível carregar a agenda. Atualize a página."));
    return () => {
      cancelled = true;
    };
  }, [values.packageId, reload]);

  useEffect(() => {
    if (!values.packageId || !values.date) return;
    let cancelled = false;
    setSlots(null);
    fetch(`/api/booking/slots?package=${encodeURIComponent(values.packageId)}&date=${values.date}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error())))
      .then((d: { slots: Array<{ minutes: number; label: string }> }) => !cancelled && setSlots(d.slots))
      .catch(() => !cancelled && setLoadError("Não foi possível carregar os horários. Tente outra data."));
    return () => {
      cancelled = true;
    };
  }, [values.packageId, values.date, reload]);

  const slotLabel = slots?.find((s) => s.minutes === values.minutes)?.label;

  async function next() {
    setServerError(null);
    const fields: Array<Array<keyof FormValues>> = [["packageId"], ["date", "minutes"], ["name", "phone", "occasion", "notes", "address"], []];
    const ok = await trigger(fields[step]);
    if (step === 2 && isHome && (values.address ?? "").trim().length < 8) {
      setError("address", { message: "Informe o endereço completo para o atendimento a domicílio." });
      return;
    }
    if (ok) setStep((s) => Math.min(s + 1, 3));
  }

  const onSubmit = handleSubmit((data) => {
    setServerError(null);
    startTransition(async () => {
      const res = await submitBookingRequest({ ...data, address: isHome ? data.address : "" });
      if (res.ok) {
        setResult(res);
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        setServerError(res.error);
        if (res.fieldErrors) for (const [k, v] of Object.entries(res.fieldErrors)) if (v?.[0]) setError(k as keyof FormValues, { message: v[0] });
        if (/horário/i.test(res.error)) {
          setValue("minutes", undefined as unknown as number);
          setStep(1);
          setReload((r) => r + 1); // nova consulta de datas e horários
        }
      }
    });
  });

  if (result) return <Success result={result} />;

  return (
    <MotionConfig reducedMotion="user">
      <div ref={topRef} className="scroll-mt-24" />
      <ol className="mb-10 flex flex-wrap gap-x-6 gap-y-2 text-[13px]" aria-label="Etapas">
        {STEPS.map((s, i) => (
          <li key={s} className={cn("flex items-center gap-2", i === step ? "text-vinho" : i < step ? "text-ink/70" : "text-muted/70")} aria-current={i === step ? "step" : undefined}>
            <span className={cn("grid size-6 place-items-center rounded-full border text-[11px]", i < step ? "border-vinho bg-vinho text-champagne" : i === step ? "border-vinho" : "border-line")}>
              {i < step ? <Check className="size-3.5" aria-hidden /> : i + 1}
            </span>
            {s}
          </li>
        ))}
      </ol>

      <form onSubmit={onSubmit} noValidate>
        <input type="text" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] h-0 w-0 opacity-0" {...register("website")} />
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={step} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.35, ease: silk }}>
            {step === 0 && (
              <fieldset>
                <legend className="display mb-6 text-[2.2rem] text-bordo">Qual experiência você procura?</legend>
                {(["STUDIO", "HOME"] as const).map((loc) => {
                  const list = packages.filter((p) => p.location === loc);
                  if (!list.length) return null;
                  return (
                    <div key={loc} className="mb-8">
                      <p className="mb-3 text-[13px] font-semibold text-rose-deep">{loc === "STUDIO" ? "No estúdio" : "A domicílio"}</p>
                      <div className="grid gap-3 sm:grid-cols-2">
                        {list.map((p) => {
                          const checked = values.packageId === p.id;
                          return (
                            <label key={p.id} className={cn("relative flex cursor-pointer flex-col rounded-2xl border bg-white px-5 py-4 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-vinho", checked ? "border-vinho" : "border-line hover:border-rose-deep/60")}>
                              <input
                                type="radio"
                                value={p.id}
                                className="sr-only"
                                {...register("packageId", {
                                  onChange: () => {
                                    setValue("date", "");
                                    setValue("minutes", undefined as unknown as number);
                                  },
                                })}
                              />
                              <span className="flex items-baseline justify-between gap-3">
                                <span className="display text-[1.7rem] text-bordo">{p.name}</span>
                                <span className="display text-[1.5rem] text-vinho">{formatBRL(p.priceCents).replace(",00", "")}</span>
                              </span>
                              <span className="mt-1 text-sm text-ink/75">{p.description}</span>
                              {checked && <Check className="absolute top-3 right-3 size-4 text-vinho" aria-hidden />}
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
                <FieldError message={formState.errors.packageId?.message} />
              </fieldset>
            )}

            {step === 1 && (
              <div>
                <h2 className="display mb-6 text-[2.2rem] text-bordo">Escolha a data e o horário</h2>
                {loadError && <p className="mb-4 text-sm text-red-800">{loadError}</p>}
                {!dates && !loadError && <Loading text="Consultando a agenda…" />}
                {dates && dates.length === 0 && (
                  <p className="rounded-2xl border border-line bg-white p-5 text-[15px] text-ink/80">
                    Não há horários abertos para este pacote no momento. Fale com a Lívia pelos contatos do site para combinar uma data.
                  </p>
                )}
                {dates && dates.length > 0 && (
                  <Calendar
                    available={dates}
                    value={values.date ?? ""}
                    onChange={(d) => {
                      setValue("date", d, { shouldValidate: true });
                      setValue("minutes", undefined as unknown as number);
                    }}
                  />
                )}
                <FieldError message={formState.errors.date?.message} />

                {values.date && (
                  <fieldset className="mt-8">
                    <legend className="mb-3 text-[15px] text-ink">
                      Horários livres em <span className="font-medium">{formatLongDateBR(values.date)}</span>
                    </legend>
                    {!slots && <Loading text="Carregando horários…" />}
                    {slots && slots.length === 0 && <p className="text-sm text-muted">Esta data acabou de ficar sem horários. Escolha outra.</p>}
                    {slots && slots.length > 0 && (
                      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                        {slots.map((s) => (
                          <label key={s.minutes} className={cn("cursor-pointer rounded-full border py-2.5 text-center text-sm transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-vinho", values.minutes === s.minutes ? "border-vinho bg-vinho text-champagne" : "border-line bg-white text-ink hover:border-vinho")}>
                            <input type="radio" name="minutes-choice" className="sr-only" checked={values.minutes === s.minutes} onChange={() => setValue("minutes", s.minutes, { shouldValidate: true })} />
                            {s.label}
                          </label>
                        ))}
                      </div>
                    )}
                    <FieldError message={formState.errors.minutes?.message} />
                  </fieldset>
                )}
              </div>
            )}

            {step === 2 && (
              <div className="flex flex-col gap-5">
                <h2 className="display mb-1 text-[2.2rem] text-bordo">Conte um pouco sobre você</h2>
                <Input label="Seu nome" autoComplete="name" error={formState.errors.name?.message} {...register("name")} />
                <Input
                  label="Telefone (WhatsApp)"
                  inputMode="tel"
                  autoComplete="tel-national"
                  placeholder="(11) 99999-9999"
                  error={formState.errors.phone?.message}
                  {...register("phone", { onChange: (e) => setValue("phone", maskPhone(e.target.value)) })}
                />
                <Input label="Ocasião do evento" placeholder="Ex.: casamento, formatura, ensaio fotográfico" error={formState.errors.occasion?.message} {...register("occasion")} />
                {isHome && <Input label="Endereço do atendimento" autoComplete="street-address" hint="Rua, número, complemento, bairro e cidade. Usado só para o atendimento." error={formState.errors.address?.message} {...register("address")} />}
                <Textarea label="Observações (opcional)" hint="Preferências, referências ou algo que eu deva saber para o seu atendimento." error={formState.errors.notes?.message} {...register("notes")} />
              </div>
            )}

            {step === 3 && pkg && (
              <div>
                <h2 className="display mb-6 text-[2.2rem] text-bordo">Revise sua solicitação</h2>
                <dl className="divide-y divide-line rounded-2xl border border-line bg-white px-5">
                  <Row label="Pacote" value={`${pkg.name} — ${pkg.description}`} />
                  <Row label="Data" value={values.date ? formatLongDateBR(values.date) : ""} />
                  <Row label="Horário" value={slotLabel ?? ""} />
                  <Row label="Nome" value={values.name ?? ""} />
                  <Row label="Telefone" value={values.phone ?? ""} />
                  <Row label="Ocasião" value={values.occasion ?? ""} />
                  {isHome && <Row label="Endereço" value={values.address ?? ""} />}
                  {values.notes && <Row label="Observações" value={values.notes} />}
                  <Row label="Valor" value={formatBRL(total)} strong />
                </dl>
                <p className="mt-5 text-sm leading-relaxed text-ink/80">
                  Ao enviar, sua solicitação fica registrada e o WhatsApp abre com uma mensagem pronta para a Lívia. <strong className="font-semibold">O horário só está garantido depois que ela confirmar.</strong>
                </p>
                <label className="mt-5 flex cursor-pointer items-start gap-3 text-sm text-ink">
                  <input type="checkbox" className="mt-0.5 size-4.5 shrink-0 accent-vinho" {...register("privacyAccepted")} />
                  <span>
                    Li e aceito a{" "}
                    <Link href="/privacidade" target="_blank" className="text-vinho underline underline-offset-4">
                      política de privacidade
                    </Link>
                    . Meus dados serão usados apenas para este atendimento.
                  </span>
                </label>
                <FieldError message={formState.errors.privacyAccepted?.message} />
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {serverError && (
          <p role="alert" className="mt-6 rounded-lg border border-red-800/20 bg-red-50 px-4 py-3 text-sm text-red-900">
            {serverError}
          </p>
        )}

        <div className="mt-10 flex items-center justify-between gap-4">
          {step > 0 ? (
            <button type="button" onClick={() => setStep((s) => s - 1)} className="inline-flex items-center gap-1 text-sm text-vinho hover:underline">
              <ChevronLeft className="size-4" aria-hidden /> Voltar
            </button>
          ) : (
            <span />
          )}
          {step < 3 ? (
            <button type="button" onClick={next} className="inline-flex h-12 items-center gap-2 rounded-full bg-vinho px-7 text-sm font-medium text-champagne transition-colors hover:bg-bordo">
              Continuar <ChevronRight className="size-4" aria-hidden />
            </button>
          ) : (
            <button type="submit" disabled={pending} aria-busy={pending} className="inline-flex h-12 items-center gap-2 rounded-full bg-vinho px-7 text-sm font-medium text-champagne transition-colors hover:bg-bordo disabled:opacity-60">
              {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
              {pending ? "Enviando…" : "Enviar solicitação"}
            </button>
          )}
        </div>
      </form>
    </MotionConfig>
  );
}

function Success({ result }: { result: Extract<BookingResult, { ok: true }> }) {
  return (
    <div role="status" aria-live="polite">
      <p className="text-sm text-rose-deep">Solicitação {result.code}</p>
      <h2 className="display mt-2 text-[2.6rem] leading-tight text-bordo">Sua solicitação foi registrada.</h2>
      <p className="mt-4 max-w-prose text-[15.5px] leading-relaxed text-ink/85">
        {result.summary.packageName}, {result.summary.dateLabel}, às {result.summary.timeLabel}. Valor: {result.summary.totalLabel}.
      </p>
      <p className="mt-4 max-w-prose rounded-2xl border border-rose-deep/30 bg-champagne px-5 py-4 text-[15px] leading-relaxed text-ink">
        Este ainda não é um agendamento confirmado. A Lívia vai verificar a agenda e confirmar o horário com você.
      </p>
      {result.whatsappUrl ? (
        <a href={result.whatsappUrl} target="_blank" rel="noopener noreferrer" className="mt-8 inline-flex h-13 items-center gap-2 rounded-full bg-vinho px-8 text-[15px] font-medium text-champagne transition-colors hover:bg-bordo">
          <MessageCircle className="size-5" aria-hidden /> Abrir o WhatsApp com a mensagem
        </a>
      ) : (
        <p className="mt-8 text-[15px] text-ink/80">A Lívia vai entrar em contato pelo telefone informado.</p>
      )}
      <p className="mt-8">
        <Link href="/" className="text-sm text-vinho underline underline-offset-4">
          Voltar ao site
        </Link>
      </p>
    </div>
  );
}

function Calendar({ available, value, onChange }: { available: string[]; value: string; onChange: (d: string) => void }) {
  const set = useMemo(() => new Set(available), [available]);
  const months = useMemo(() => {
    const keys = [...new Set(available.map((d) => d.slice(0, 7)))].sort();
    return keys;
  }, [available]);
  const [monthIdx, setMonthIdx] = useState(() => Math.max(0, months.indexOf((value || available[0]).slice(0, 7))));
  const month = months[monthIdx] ?? months[0];
  const { y, m } = parseISODate(`${month}-01`);
  const first = `${month}-01`;
  const startWeekday = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const label = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, 1)));

  return (
    <div className="rounded-2xl border border-line bg-white p-4 sm:p-6">
      <div className="mb-4 flex items-center justify-between">
        <button type="button" onClick={() => setMonthIdx((i) => i - 1)} disabled={monthIdx <= 0} className="rounded-full p-2 text-vinho disabled:opacity-30" aria-label="Mês anterior">
          <ChevronLeft className="size-5" aria-hidden />
        </button>
        <p className="display text-[1.5rem] text-bordo first-letter:uppercase" aria-live="polite">
          {label}
        </p>
        <button type="button" onClick={() => setMonthIdx((i) => i + 1)} disabled={monthIdx >= months.length - 1} className="rounded-full p-2 text-vinho disabled:opacity-30" aria-label="Próximo mês">
          <ChevronRight className="size-5" aria-hidden />
        </button>
      </div>
      <div role="grid" aria-label={`Datas disponíveis em ${label}`} className="grid grid-cols-7 gap-1 text-center">
        {WEEKDAYS.map((d, i) => (
          <span key={i} aria-hidden className="pb-2 text-[11px] text-muted">
            {d}
          </span>
        ))}
        {Array.from({ length: startWeekday }).map((_, i) => (
          <span key={`e${i}`} />
        ))}
        {Array.from({ length: daysInMonth }).map((_, i) => {
          const iso = addDaysISO(first, i);
          const ok = set.has(iso);
          const selected = value === iso;
          return (
            <button
              key={iso}
              type="button"
              disabled={!ok}
              aria-pressed={selected}
              aria-label={`${formatLongDateBR(iso)}${ok ? "" : ", indisponível"}`}
              onClick={() => onChange(iso)}
              className={cn(
                "aspect-square rounded-full text-sm transition-colors",
                selected ? "bg-vinho text-champagne" : ok ? "text-ink hover:bg-champagne" : "text-muted/40 line-through decoration-muted/30",
              )}
            >
              {i + 1}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex flex-col gap-0.5 py-3.5 sm:flex-row sm:gap-6">
      <dt className="w-32 shrink-0 text-sm text-muted">{label}</dt>
      <dd className={cn("text-[15px] break-words text-ink", strong && "display text-[1.5rem] text-vinho")}>{value}</dd>
    </div>
  );
}

function Loading({ text }: { text: string }) {
  return (
    <p className="flex items-center gap-2 text-sm text-muted" role="status">
      <Loader2 className="size-4 animate-spin" aria-hidden /> {text}
    </p>
  );
}

function FieldError({ message }: { message?: string }) {
  return message ? (
    <p className="mt-2 text-sm text-red-800" role="alert">
      {message}
    </p>
  ) : null;
}

const fieldClass =
  "w-full rounded-xl border border-line bg-white px-4 py-3 text-[15.5px] text-ink placeholder:text-muted/60 focus:border-vinho focus:outline-none focus:ring-2 focus:ring-vinho/15 aria-[invalid=true]:border-red-700";

function Input({ label, hint, error, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string; error?: string }) {
  const id = `f-${props.name}`;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-ink">
        {label}
      </label>
      <input id={id} aria-invalid={!!error} aria-describedby={error ? `${id}-e` : hint ? `${id}-h` : undefined} className={fieldClass} {...props} />
      {hint && !error && (
        <p id={`${id}-h`} className="text-xs text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-e`} className="text-sm text-red-800">
          {error}
        </p>
      )}
    </div>
  );
}

function Textarea({ label, hint, error, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; hint?: string; error?: string }) {
  const id = `f-${props.name}`;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-ink">
        {label}
      </label>
      <textarea id={id} rows={4} aria-invalid={!!error} aria-describedby={error ? `${id}-e` : hint ? `${id}-h` : undefined} className={cn(fieldClass, "resize-y")} {...props} />
      {hint && !error && (
        <p id={`${id}-h`} className="text-xs text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-e`} className="text-sm text-red-800">
          {error}
        </p>
      )}
    </div>
  );
}
