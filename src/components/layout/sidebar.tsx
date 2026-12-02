"use client";
import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, ChevronsLeft, ChevronsRight, Sparkles } from "lucide-react";
import { BRAND } from "@/config/brand";
import { NAVIGATION, type BadgeKey, type NavItem } from "@/config/navigation";
import { BrandLogo, BrandSymbol } from "@/components/common/brand";
import { Tooltip } from "@/components/ui/menu";
import { useAccess } from "@/hooks/use-access";
import { canAccessRoute } from "@/lib/permissions";
import { cn } from "@/lib/utils/cn";
import { useSession } from "@/stores/session-store";
import { useNavBadges } from "./use-nav-badges";

function isActive(pathname: string, href: string) {
  if (href === "/dashboard") return pathname === "/dashboard";
  if (href === "/documentos") return pathname === "/documentos" || (pathname.startsWith("/documentos/") && !pathname.startsWith("/documentos/modelos") && !pathname.startsWith("/documentos/favoritos"));
  if (href === "/processos") return pathname === "/processos" || (pathname.startsWith("/processos/") && !pathname.startsWith("/processos/workflows"));
  if (href === "/aprovacoes") return pathname.startsWith("/aprovacoes") || pathname.startsWith("/despachos");
  if (href === "/reunioes") return pathname.startsWith("/reunioes") || pathname.startsWith("/actas");
  if (href === "/configuracoes") return pathname === "/configuracoes" || ["/configuracoes/departamentos", "/configuracoes/workflows", "/configuracoes/modelos"].some((p) => pathname.startsWith(p));
  return pathname === href || pathname.startsWith(href + "/");
}

export function SidebarContent({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  const ctx = useAccess();
  const badges = useNavBadges();
  const [open, setOpen] = React.useState<Record<string, boolean>>({});

  const groups = React.useMemo(
    () => NAVIGATION.map((g) => ({ ...g, items: g.items.filter((i) => canAccessRoute(ctx, i.href)) })).filter((g) => g.items.length > 0),
    [ctx],
  );

  return (
    <nav aria-label="Navegação principal" className="flex-1 overflow-y-auto overflow-x-hidden px-3 pb-4 scrollbar-none">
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
  const setTourOpen = useSession((s) => s.setTourOpen);
  return (
    <motion.aside
      animate={{ width: collapsed ? 76 : 272 }}
      transition={{ type: "spring", stiffness: 380, damping: 38 }}
      className="relative z-30 hidden h-dvh shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground lg:flex"
      data-tour="sidebar"
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(67,162,99,0.18),transparent_55%)]" aria-hidden />
      <div className={cn("relative flex h-16 shrink-0 items-center", collapsed ? "justify-center px-2" : "px-4")}>
        <Link href="/dashboard" className="flex min-w-0 items-center gap-2.5" aria-label={`${BRAND.platform} — início`}>
          {collapsed ? <BrandSymbol size={38} /> : <BrandLogo height={30} onDark />}
        </Link>
      </div>
      {!collapsed && (
        <div className="relative mx-4 mb-3 flex items-center justify-between rounded-lg border border-sidebar-border bg-sidebar-elevated/60 px-3 py-2">
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold text-white">{BRAND.platform}</p>
            <p className="truncate text-[10.5px] text-sidebar-muted">Gestão Documental e Processos</p>
          </div>
        </div>
      )}
      <SidebarContent collapsed={collapsed} />
      <div className="relative border-t border-sidebar-border p-3">
        {!collapsed && (
          <button onClick={() => setTourOpen(true)} className="mb-2 flex w-full items-center gap-2.5 rounded-lg bg-gradient-to-r from-brand-600/50 to-brand-700/30 px-3 py-2 text-left text-xs text-white ring-1 ring-brand-500/30 transition hover:from-brand-600/70">
            <Sparkles className="size-4 text-brand-200" />
            <span className="flex-1"><strong className="block font-semibold">Demonstração guiada</strong><span className="text-sidebar-muted">Conheça os módulos principais</span></span>
          </button>
        )}
        <button onClick={() => setCollapsed(!collapsed)} className={cn("flex h-8 w-full items-center gap-2 rounded-lg px-2.5 text-xs text-sidebar-muted transition hover:bg-sidebar-elevated hover:text-white", collapsed && "justify-center px-0")} aria-label={collapsed ? "Expandir barra lateral" : "Recolher barra lateral"}>
          {collapsed ? <ChevronsRight className="size-4" /> : <><ChevronsLeft className="size-4" /> Recolher menu</>}
        </button>
        {!collapsed && <p className="mt-2 px-2.5 text-[10px] text-sidebar-muted/70">Desenvolvido pela {BRAND.developer}</p>}
      </div>
    </motion.aside>
  );
}
