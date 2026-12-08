"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

const POLL_MS = 60_000;

/**
 * Registra o service worker do painel e verifica novas notificações a cada minuto
 * enquanto o painel estiver aberto. Se a administradora autorizou notificações do
 * navegador, mostra um aviso do sistema para cada nova notificação.
 * (Push com o painel fechado exige Web Push/VAPID — ver ARCHITECTURE.md.)
 */
export function NotificationWatcher({ initialUnread }: { initialUnread: number }) {
  const router = useRouter();
  const lastSeenId = useRef<string | null>(null);
  const unreadRef = useRef(initialUnread);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js", { scope: "/admin" }).catch(() => undefined);
    }
  }, []);

  useEffect(() => {
    let stopped = false;
    async function tick() {
      if (document.visibilityState === "hidden" && !("Notification" in window && Notification.permission === "granted")) return;
      try {
        const res = await fetch("/api/admin/notifications/summary", { cache: "no-store" });
        if (!res.ok) return;
        const data: { unread: number; latest: { id: string; title: string; body: string; href: string | null } | null } = await res.json();
        if (stopped) return;
        const isNew = data.latest && data.latest.id !== lastSeenId.current && data.unread > unreadRef.current;
        if (isNew && data.latest && "Notification" in window && Notification.permission === "granted") {
          const reg = await navigator.serviceWorker?.getRegistration("/admin");
          const options = { body: data.latest.body, icon: "/icons/icon-192.png", tag: data.latest.id, data: { href: data.latest.href ?? "/admin/notificacoes" } };
          if (reg) await reg.showNotification(data.latest.title, options);
          else new Notification(data.latest.title, options);
        }
        if (data.latest) lastSeenId.current = data.latest.id;
        if (data.unread !== unreadRef.current) {
          unreadRef.current = data.unread;
          router.refresh();
        }
      } catch {
        /* rede indisponível: tenta no próximo ciclo */
      }
    }
    const id = window.setInterval(tick, POLL_MS);
    return () => {
      stopped = true;
      window.clearInterval(id);
    };
  }, [router]);

  return null;
}
