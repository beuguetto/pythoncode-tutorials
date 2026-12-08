import Link from "next/link";
import { isPreviewing } from "@/server/content/preview";

export const dynamic = "force-dynamic";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const preview = await isPreviewing();
  return (
    <>
      {preview && (
        <div className="fixed inset-x-0 bottom-0 z-[70] flex items-center justify-center gap-4 bg-rose px-4 py-2 text-sm text-bordo">
          Pré-visualização do rascunho
          <Link href="/api/admin/preview?enable=0" className="font-semibold underline underline-offset-4">
            Sair da pré-visualização
          </Link>
        </div>
      )}
      {children}
    </>
  );
}
