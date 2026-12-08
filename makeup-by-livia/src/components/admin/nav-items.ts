export type NavItem = { href: string; label: string; icon: string; mobile?: boolean };

/** Navegação do painel. `mobile` = aparece na barra inferior do celular (as demais ficam em "Mais"). */
export const NAV_ITEMS: NavItem[] = [
  { href: "/admin", label: "Visão geral", icon: "LayoutDashboard", mobile: true },
  { href: "/admin/agenda", label: "Agenda", icon: "CalendarDays", mobile: true },
  { href: "/admin/clientes", label: "Clientes", icon: "Users", mobile: true },
  { href: "/admin/financeiro", label: "Financeiro", icon: "Wallet", mobile: true },
  { href: "/admin/estoque", label: "Estoque", icon: "Package" },
  { href: "/admin/site", label: "Site", icon: "Globe" },
  { href: "/admin/notificacoes", label: "Notificações", icon: "Bell" },
  { href: "/admin/configuracoes", label: "Configurações", icon: "Settings" },
];
