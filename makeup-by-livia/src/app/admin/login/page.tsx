import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { currentUser } from "@/server/auth/guard";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Entrar", robots: { index: false, follow: false } };

export default async function LoginPage({ searchParams }: PageProps<"/admin/login">) {
  if (await currentUser()) redirect("/admin");
  const { next } = await searchParams;
  return (
    <main className="satin on-dark grid min-h-dvh place-items-center px-5 py-12 text-champagne">
      <div className="w-full max-w-sm">
        <Image src="/brand/monograma-ll-rose-gold.jpg" alt="" width={1280} height={1118} priority className="mono-on-dark mx-auto h-auto w-28" />
        <h1 className="display mt-6 text-center text-4xl">Beauty Management</h1>
        <p className="mt-2 text-center text-sm text-rose">Área restrita da Makeup by Lívia</p>
        <div className="mt-8 rounded-2xl bg-linen p-6 text-ink shadow-[0_30px_80px_-40px_rgb(0_0_0/0.8)]">
          <LoginForm next={typeof next === "string" ? next : ""} />
        </div>
      </div>
    </main>
  );
}
