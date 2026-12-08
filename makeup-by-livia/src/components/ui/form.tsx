"use client";

import { createContext, startTransition, useActionState, useContext, useEffect, useId, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonClass, type ButtonSize, type ButtonVariant } from "./button";

export type FormActionState =
  | { ok: true; message?: string; data?: unknown }
  | { ok: false; error: string; fieldErrors?: Record<string, string[] | undefined> }
  | null;


const FieldErrorsContext = createContext<Record<string, string[] | undefined>>({});
const PendingContext = createContext(false);

function newKey() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;
}

/**
 * Formulário ligado a uma Server Action (padrão `adminAction`).
 * - Mostra mensagem de sucesso/erro e erros por campo.
 * - `idempotent`: inclui `idempotencyKey` único, renovado após cada sucesso (impede lançamentos duplicados).
 * - `resetOnSuccess`: limpa os campos após sucesso.
 */
export function ActionForm<S extends FormActionState>({
  action,
  children,
  className,
  idempotent = false,
  resetOnSuccess = false,
  onSuccess,
  successMessage,
  ...rest
}: Omit<React.FormHTMLAttributes<HTMLFormElement>, "action"> & {
  action: (prev: S, formData: FormData) => Promise<S>;
  idempotent?: boolean;
  resetOnSuccess?: boolean;
  onSuccess?: (state: Extract<NonNullable<S>, { ok: true }>) => void;
  successMessage?: string;
}) {
  const [state, formAction, isPending] = useActionState<S, FormData>(action, null as Awaited<S>);
  const [key, setKey] = useState<string>("");
  const formRef = useRef<HTMLFormElement>(null);
  const handled = useRef<S | null>(null);

  useEffect(() => {
    setKey(newKey());
  }, []);

  useEffect(() => {
    if (!state || handled.current === state) return;
    handled.current = state;
    if (state.ok) {
      if (idempotent) setKey(newKey());
      if (resetOnSuccess) formRef.current?.reset();
      onSuccess?.(state as Extract<NonNullable<S>, { ok: true }>);
    }
  }, [state, idempotent, resetOnSuccess, onSuccess]);

  return (
    <form
      ref={formRef}
      className={className}
      noValidate
      // Envio manual: evita o reset automático do React 19, que apagaria os campos em caso de erro.
      onSubmit={(event) => {
        event.preventDefault();
        const formData = new FormData(event.currentTarget, (event.nativeEvent as SubmitEvent).submitter);
        startTransition(() => formAction(formData));
      }}
      {...rest}
    >
      {idempotent && <input type="hidden" name="idempotencyKey" value={key} />}
      <PendingContext value={isPending}>
        <FieldErrorsContext value={state && !state.ok ? (state.fieldErrors ?? {}) : {}}>{children}</FieldErrorsContext>
      </PendingContext>
      <FormMessage state={state} successMessage={successMessage} />
    </form>
  );
}

export function FormMessage({ state, successMessage }: { state: FormActionState; successMessage?: string }) {
  if (!state) return null;
  if (state.ok) {
    const text = state.message ?? successMessage;
    return text ? (
      <p role="status" data-form-message="success" className="mt-3 text-sm text-emerald-800">
        {text}
      </p>
    ) : null;
  }
  return (
    <p role="alert" data-form-message="error" className="mt-3 rounded-md border border-red-800/20 bg-red-50 px-3 py-2 text-sm text-red-900">
      {state.error}
    </p>
  );
}

export function useFieldError(name?: string) {
  const errors = useContext(FieldErrorsContext);
  return name ? errors[name.replace(/\[\]$/, "")]?.[0] : undefined;
}

const control =
  "w-full rounded-lg border border-line bg-white px-3.5 py-2.5 text-[15px] text-ink placeholder:text-muted/60 transition-colors focus:border-vinho focus:outline-none focus:ring-2 focus:ring-vinho/15 aria-[invalid=true]:border-red-700 disabled:bg-linen";

type FieldProps = { label: string; name: string; hint?: string; className?: string; required?: boolean };

function FieldShell({ label, hint, error, id, className, required, children }: { label: string; hint?: string; error?: string; id: string; className?: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-[13px] font-medium text-ink">
        {label}
        {required && <span className="text-vinho"> *</span>}
      </label>
      {children}
      {hint && !error && (
        <p id={`${id}-hint`} className="text-xs text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-xs text-red-800">
          {error}
        </p>
      )}
    </div>
  );
}

export function TextField({ label, name, hint, className, required, ...input }: FieldProps & Omit<React.InputHTMLAttributes<HTMLInputElement>, "name">) {
  const id = useId();
  const error = useFieldError(name);
  return (
    <FieldShell label={label} hint={hint} error={error} id={id} className={className} required={required}>
      <input id={id} name={name} required={required} aria-invalid={!!error} aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined} className={control} {...input} />
    </FieldShell>
  );
}

export function TextAreaField({ label, name, hint, className, required, ...input }: FieldProps & Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, "name">) {
  const id = useId();
  const error = useFieldError(name);
  return (
    <FieldShell label={label} hint={hint} error={error} id={id} className={className} required={required}>
      <textarea id={id} name={name} required={required} rows={4} aria-invalid={!!error} aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined} className={cn(control, "resize-y")} {...input} />
    </FieldShell>
  );
}

export function SelectField({
  label,
  name,
  hint,
  className,
  required,
  options,
  placeholder,
  ...select
}: FieldProps & Omit<React.SelectHTMLAttributes<HTMLSelectElement>, "name"> & { options: Array<{ value: string; label: string }>; placeholder?: string }) {
  const id = useId();
  const error = useFieldError(name);
  return (
    <FieldShell label={label} hint={hint} error={error} id={id} className={className} required={required}>
      <select id={id} name={name} required={required} aria-invalid={!!error} className={cn(control, "appearance-none bg-[length:12px] bg-[right_14px_center] bg-no-repeat pr-9")} style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 8'%3E%3Cpath d='M1 1l5 5 5-5' fill='none' stroke='%23650D20' stroke-width='1.5'/%3E%3C/svg%3E\")" }} {...select}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </FieldShell>
  );
}

export function CheckboxField({ label, name, hint, className, ...input }: Omit<FieldProps, "required"> & Omit<React.InputHTMLAttributes<HTMLInputElement>, "name" | "type">) {
  const id = useId();
  const error = useFieldError(name);
  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <label htmlFor={id} className="flex cursor-pointer items-start gap-3 text-sm text-ink">
        <input id={id} name={name} type="checkbox" aria-invalid={!!error} className="mt-0.5 size-4.5 shrink-0 accent-vinho" {...input} />
        <span>
          {label}
          {hint && <span className="block text-xs text-muted">{hint}</span>}
        </span>
      </label>
      {error && <p className="text-xs text-red-800">{error}</p>}
    </div>
  );
}

export function SubmitButton({ children, pendingLabel, variant = "primary", size = "md", className, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { pendingLabel?: string; variant?: ButtonVariant; size?: ButtonSize }) {
  const { pending: nativePending } = useFormStatus();
  const pending = useContext(PendingContext) || nativePending;
  return (
    <button type="submit" disabled={pending || props.disabled} aria-busy={pending} className={buttonClass(variant, size, className)} {...props}>
      {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
      {pending && pendingLabel ? pendingLabel : children}
    </button>
  );
}
