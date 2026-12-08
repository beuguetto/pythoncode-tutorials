"use client";

import { ActionForm, SubmitButton, TextField } from "@/components/ui/form";
import { loginAction } from "@/server/auth/actions";

export function LoginForm({ next }: { next: string }) {
  return (
    <ActionForm action={loginAction} className="flex flex-col gap-4">
      <input type="hidden" name="next" value={next} />
      <TextField label="E-mail" name="email" type="email" autoComplete="username" required />
      <TextField label="Senha" name="password" type="password" autoComplete="current-password" required />
      <SubmitButton className="mt-2 w-full" pendingLabel="Entrando…">
        Entrar
      </SubmitButton>
    </ActionForm>
  );
}
