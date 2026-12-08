import type { Metadata } from "next";
import { requireAdmin } from "@/server/auth/guard";
import { db } from "@/server/db";
import { AdminMobileNav, AdminSidebar } from "@/components/admin/admin-nav";
import { NotificationWatcher } from "@/components/admin/notification-watcher";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { default: "Painel", template: "%s · Painel Makeup by Lívia" },
  robots: { index: false, follow: false },
  manifest: "/admin.webmanifest",
  appleWebApp: { capable: true, title: "Lívia Admin", statusBarStyle: "black-translucent" },
};

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  const unread = await db.notification.count({ where: { readAt: null } });
  return (
    <div className="flex min-h-dvh bg-linen">
      <AdminSidebar userName={user.name} unread={unread} />
      <div className="flex min-w-0 flex-1 flex-col">
        <AdminMobileNav unread={unread} />
        <main id="conteudo" className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-28 sm:px-6 lg:px-10 lg:pt-10 lg:pb-12">
          {children}
        </main>
      </div>
      <NotificationWatcher initialUnread={unread} />
    </div>
  );
}
