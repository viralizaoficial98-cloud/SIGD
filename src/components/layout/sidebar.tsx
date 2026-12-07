"use client";
import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, ChevronsLeft, ChevronsRight, Plus } from "lucide-react";
import { canAny } from "@/lib/permissions";
import { BRAND } from "@/config/brand";
import { type BadgeKey, type NavItem } from "@/config/navigation";
import { visibleNavigation } from "@/lib/navigation";
import { Alfa5Logo, Alfa5Symbol } from "@/components/common/brand";
import { Tooltip } from "@/components/ui/menu";
import { useAccess } from "@/hooks/use-access";
import { canAccessRoute } from "@/lib/permissions";
import { cn } from "@/lib/utils/cn";
import { useSession } from "@/stores/session-store";
import { useNavBadges } from "./use-nav-badges";

function isActive(pathname: string, href: string) {
  const under = (p: string) => pathname === p || pathname.startsWith(p + "/");
  if (href === "/dashboard") return pathname === "/dashboard" || under("/minha-area");
  if (href === "/meus-documentos") return under("/meus-documentos") || under("/documentos/favoritos");
  if (href === "/documentos") return under("/documentos") && !under("/documentos/favoritos");
  if (href === "/processos") return (under("/processos") && !under("/processos/workflows")) || under("/tarefas");
  if (href === "/aprovacoes") return under("/aprovacoes") || under("/despachos");
  if (href === "/relatorios") return under("/relatorios") || under("/produtividade");
  if (href === "/configuracoes") return under("/configuracoes") || under("/auditoria") || under("/processos/workflows");
  return under(href);
}

export function SidebarContent({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  const ctx = useAccess();
  const badges = useNavBadges();
  const [open, setOpen] = React.useState<Record<string, boolean>>({});

  const groups = React.useMemo(
    () => visibleNavigation(ctx),
    [ctx],
  );

  return (
    <nav aria-label="Navegação principal" className="flex-1 overflow-y-auto overflow-x-hidden px-3 pb-4 scrollbar-none">
      {ctx && ctx.role.id !== "pca" && canAny(ctx, "documentos.elaborar", "documentos.registar") && <NewDocumentButton collapsed={collapsed} onNavigate={onNavigate} />}
      {groups.map((g, gi) => (
        <div key={g.label} className={cn(gi > 0 && "mt-5")}>
          {collapsed ? (
            gi > 0 && <div className="mx-2 mb-3 h-px bg-sidebar-border" />
          ) : (
            <p className="mb-1.5 px-2.5 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-sidebar-muted/80">{g.label}</p>
          )}
          <ul className="space-y-0.5">
            {g.items.map((item) => (
              <SidebarItem
                key={item.href}
                item={item}
                collapsed={collapsed}
                active={isActive(pathname, item.href)}
                pathname={pathname}
                badge={item.badge ? badges[item.badge as BadgeKey] : 0}
                open={open[item.href] ?? isActive(pathname, item.href)}
                onToggle={() => setOpen((o) => ({ ...o, [item.href]: !(o[item.href] ?? isActive(pathname, item.href)) }))}
                onNavigate={onNavigate}
                canSee={(href) => canAccessRoute(ctx, href)}
              />
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function NewDocumentButton({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  const btn = (
    <Link
      href="/documentos/novo"
      onClick={onNavigate}
      data-testid="novo-documento"
      className={cn(
        "group mb-5 flex h-10 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#168B55] to-[#43A263] text-[13.5px] font-semibold text-white shadow-[0_6px_18px_-6px_rgba(22,139,85,0.7)] ring-1 ring-white/10 transition hover:brightness-110 active:scale-[0.98]",
        collapsed && "mx-auto size-10",
      )}
      aria-label="Novo Documento"
    >
      <Plus className="size-[18px] transition-transform group-hover:rotate-90" aria-hidden />
      {!collapsed && <span>Novo Documento</span>}
    </Link>
  );
  return collapsed ? <Tooltip content="Novo Documento" side="right">{btn}</Tooltip> : btn;
}

function SidebarItem({ item, collapsed, active, badge, open, onToggle, onNavigate, pathname, canSee }: { item: NavItem; collapsed: boolean; active: boolean; badge: number; open: boolean; onToggle: () => void; onNavigate?: () => void; pathname: string; canSee: (href: string) => boolean }) {
  const Icon = item.icon;
  const children = item.children?.filter((c) => canSee(c.href));
  const hasChildren = !collapsed && children && children.length > 1;
  const link = (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group relative flex h-9 items-center gap-3 rounded-lg px-2.5 text-[13.5px] font-medium transition-colors duration-150",
        active ? "bg-sidebar-active text-white" : "text-sidebar-foreground/85 hover:bg-sidebar-elevated hover:text-white",
        collapsed && "justify-center px-0",
      )}
    >
      {active && <motion.span layoutId="sidebar-active" className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-brand-300" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
      <Icon className={cn("size-[18px] shrink-0", active ? "text-brand-300" : "text-sidebar-muted group-hover:text-brand-200")} aria-hidden />
      {!collapsed && <span className={cn("flex-1 truncate", hasChildren && "mr-6")}>{item.label}</span>}
      {badge > 0 && (
        <span className={cn("grid min-w-5 place-items-center rounded-full bg-brand-400 px-1.5 text-[10.5px] font-semibold leading-5 text-brand-900", collapsed && "absolute -right-0.5 -top-0.5 min-w-4 px-1 text-[9px] leading-4")} aria-label={`${badge} pendentes`}>
          {badge > 99 ? "99+" : badge}
        </span>
      )}
    </Link>
  );
  return (
    <li>
      <div className="relative flex items-center">
        <div className="min-w-0 flex-1">{collapsed ? <Tooltip content={item.label} side="right">{link}</Tooltip> : link}</div>
        {hasChildren && (
          <button onClick={onToggle} className="absolute right-1 grid size-7 place-items-center rounded-md text-sidebar-muted hover:bg-sidebar-elevated hover:text-white" aria-expanded={open} aria-label={`${open ? "Recolher" : "Expandir"} ${item.label}`} style={{ right: badge > 0 ? 34 : 4 }}>
            <ChevronDown className={cn("size-3.5 transition-transform", open && "rotate-180")} />
          </button>
        )}
      </div>
      <AnimatePresence initial={false}>
        {hasChildren && open && (
          <motion.ul initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }} className="ml-[21px] overflow-hidden border-l border-sidebar-border pl-3">
            {children!.map((c) => {
              const act = pathname === c.href;
              return (
                <li key={c.href}>
                  <Link href={c.href} onClick={onNavigate} className={cn("my-0.5 block rounded-md px-2.5 py-1.5 text-[12.5px] transition-colors", act ? "bg-sidebar-elevated font-medium text-white" : "text-sidebar-muted hover:text-white")}>
                    {c.label}
                  </Link>
                </li>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </li>
  );
}

export function Sidebar() {
  const collapsed = useSession((s) => s.sidebarCollapsed);
  const setCollapsed = useSession((s) => s.setSidebarCollapsed);
  return (
    <motion.aside
      animate={{ width: collapsed ? 76 : 272 }}
      transition={{ type: "spring", stiffness: 380, damping: 38 }}
      className="relative z-30 hidden h-dvh shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground lg:flex"
      data-tour="sidebar"
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(67,162,99,0.18),transparent_55%)]" aria-hidden />
      <div className={cn("relative flex h-16 shrink-0 items-center", collapsed ? "justify-center px-2" : "px-4")}>
        <Link href="/dashboard" className="flex min-w-0 items-center gap-3" aria-label={`${BRAND.platform} — Visão Geral`}>
          {collapsed ? <Alfa5Symbol size={40} /> : <Alfa5Logo height={44} surface="dark" className="!p-1" />}
          {!collapsed && (
            <span className="min-w-0">
              <span className="block truncate text-[14px] font-semibold leading-tight text-white">{BRAND.companyShort}</span>
              <span className="block truncate text-[11px] text-sidebar-muted">{BRAND.platformShort}</span>
            </span>
          )}
        </Link>
      </div>
      <SidebarContent collapsed={collapsed} />
      <div className="relative border-t border-sidebar-border p-3">
        <button onClick={() => setCollapsed(!collapsed)} className={cn("flex h-8 w-full items-center gap-2 rounded-lg px-2.5 text-xs text-sidebar-muted transition hover:bg-sidebar-elevated hover:text-white", collapsed && "justify-center px-0")} aria-label={collapsed ? "Expandir barra lateral" : "Recolher barra lateral"}>
          {collapsed ? <ChevronsRight className="size-4" /> : <><ChevronsLeft className="size-4" /> Recolher menu</>}
        </button>
      </div>
    </motion.aside>
  );
}
