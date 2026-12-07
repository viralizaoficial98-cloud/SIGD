"use client";
import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { Bell, ChevronDown, MessageSquareText, ChevronRight, FolderOpen, LogOut, Menu, Moon, PenLine, RotateCcw, Search, Sun, UserRound } from "lucide-react";
import { ROUTE_LABELS } from "@/config/navigation";
import { ROLES } from "@/config/roles";
import { EmployeeAvatar } from "@/components/common/avatar";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/misc";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger, Tooltip } from "@/components/ui/menu";
import { useAccess, useCurrentUser } from "@/hooks/use-access";
import { can } from "@/lib/permissions";
import { useChatUi } from "@/stores/chat-store";
import { useData } from "@/stores/data-store";
import { useSession } from "@/stores/session-store";
import { ProfileSwitcher } from "./profile-switcher";
import { useNavBadges } from "./use-nav-badges";

function useEntityLabel(segment: string, parent: string): string | null {
  const data = useData();
  if (parent === "documentos") return data.documents.find((d) => d.id === segment)?.reference ?? null;
  if (parent === "processos") return data.processes.find((d) => d.id === segment)?.reference ?? null;
  if (parent === "contratos") return data.contracts.find((d) => d.id === segment)?.number ?? null;
  if (parent === "protocolo-correspondencias") return data.registries.find((d) => d.id === segment)?.protocolNumber ?? null;
  if (parent === "reunioes") return data.meetings.find((d) => d.id === segment)?.title ?? null;
  if (parent === "departamentos") return data.units.find((d) => d.id === segment)?.shortName ?? null;
  if (parent === "funcionarios") return data.employees.find((d) => d.id === segment)?.name ?? null;
  return null;
}

function Crumb({ seg, parent, href, last }: { seg: string; parent: string; href: string; last: boolean }) {
  const entity = useEntityLabel(seg, parent);
  const label = ROUTE_LABELS[seg] ?? entity ?? seg;
  return (
    <li className="flex min-w-0 items-center gap-1.5">
      <ChevronRight className="size-3.5 shrink-0 text-muted-foreground/60" aria-hidden />
      {last ? <span className="truncate font-medium text-foreground" aria-current="page">{label}</span> : <Link href={href} className="truncate text-muted-foreground hover:text-foreground">{label}</Link>}
    </li>
  );
}

export function Breadcrumbs() {
  const pathname = usePathname();
  const segs = pathname.split("/").filter(Boolean);
  return (
    <nav aria-label="Breadcrumbs" className="hidden min-w-0 md:block">
      <ol className="flex min-w-0 items-center gap-1.5 text-[13px]">
        <li><Link href="/dashboard" className="text-muted-foreground hover:text-foreground">Início</Link></li>
        {segs.map((s, i) => <Crumb key={i} seg={s} parent={segs[i - 1] ?? ""} href={"/" + segs.slice(0, i + 1).join("/")} last={i === segs.length - 1} />)}
      </ol>
    </nav>
  );
}

export function ThemeSwitcher() {
  const { resolvedTheme, setTheme } = useTheme();
  // O tema só é conhecido no navegador: evita diferenças entre o HTML do servidor e o cliente.
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);
  const dark = mounted && resolvedTheme === "dark";
  return (
    <Tooltip content={dark ? "Tema claro" : "Tema escuro"}>
      <Button variant="ghost" size="icon" onClick={() => setTheme(dark ? "light" : "dark")} aria-label={dark ? "Activar tema claro" : "Activar tema escuro"}>
        {dark ? <Sun /> : <Moon />}
      </Button>
    </Tooltip>
  );
}

/** Repõe os dados iniciais em memória (área técnica das Configurações). */
export function ResetDemoDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const reset = useData((s) => s.reset);
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Repor dados iniciais"
      description="Todos os dados serão repostos no estado inicial. As alterações efectuadas nesta sessão serão perdidas."
      confirmLabel="Repor dados"
      destructive
      icon={<RotateCcw />}
      onConfirm={() => { reset(); toast.success("Dados repostos", { description: "A informação voltou ao estado inicial." }); }}
    />
  );
}

export function Topbar() {
  const router = useRouter();
  const current = useCurrentUser();
  const ctx = useAccess();
  const badges = useNavBadges();
  const setCommandOpen = useSession((s) => s.setCommandOpen);
  const setMobileNavOpen = useSession((s) => s.setMobileNavOpen);
  const setNotificationsOpen = useSession((s) => s.setNotificationsOpen);
  const logout = useSession((s) => s.logout);
  const { resolvedTheme, setTheme } = useTheme();
  const [mac, setMac] = React.useState(false);
  const canMessage = can(ctx, "mensagens.comunicar");
  React.useEffect(() => setMac(/Mac|iPhone|iPad/.test(navigator.platform)), []);

  return (
    <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center gap-2 border-b border-border bg-card/85 px-3 backdrop-blur-md sm:px-5">
      <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setMobileNavOpen(true)} aria-label="Abrir menu">
        <Menu />
      </Button>
      <Breadcrumbs />
      <div className="flex-1" />

      <button
        onClick={() => setCommandOpen(true)}
        className="group hidden h-10 w-64 items-center gap-2 rounded-xl border border-border bg-muted/50 px-3 text-sm text-muted-foreground transition hover:border-brand-200 hover:bg-card sm:flex xl:w-80"
        aria-label="Pesquisar"
      >
        <Search className="size-4" />
        <span className="flex-1 truncate whitespace-nowrap text-left">Pesquisar documentos, processos…</span>
        <span className="flex gap-0.5"><Kbd>{mac ? "⌘" : "Ctrl"}</Kbd><Kbd>K</Kbd></span>
      </button>
      <Button variant="ghost" size="icon" className="sm:hidden" onClick={() => setCommandOpen(true)} aria-label="Pesquisar"><Search /></Button>

      <div className="flex items-center">
        {canMessage && (
          <Tooltip content="Mensagens">
            <Button variant="ghost" size="icon" className="relative" data-testid="abrir-mensagens" onClick={() => useChatUi.getState().openPanel()} aria-label={badges.messages > 0 ? `Mensagens (${badges.messages} por ler)` : "Mensagens"}>
              <MessageSquareText />
              {badges.messages > 0 && (
                <span className="absolute right-1.5 top-1.5 flex size-4 items-center justify-center rounded-full bg-primary text-[9px] font-bold text-primary-foreground ring-2 ring-card">
                  {badges.messages > 9 ? "9+" : badges.messages}
                </span>
              )}
            </Button>
          </Tooltip>
        )}
        <Tooltip content="Notificações">
          <Button variant="ghost" size="icon" className="relative" onClick={() => setNotificationsOpen(true)} aria-label={badges.notifications > 0 ? `Notificações (${badges.notifications} por ler)` : "Notificações"}>
            <Bell />
            {badges.notifications > 0 && (
              <span className="absolute right-1.5 top-1.5 flex size-4 items-center justify-center rounded-full bg-danger text-[9px] font-bold text-white ring-2 ring-card">
                {badges.notifications > 9 ? "9+" : badges.notifications}
              </span>
            )}
          </Button>
        </Tooltip>
        <span className="hidden md:inline-flex"><ThemeSwitcher /></span>
      </div>

      <ProfileSwitcher />

      {current && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex items-center gap-2 rounded-xl p-1 pr-2 transition hover:bg-muted" aria-label="Menu do utilizador" data-testid="menu-utilizador">
              <EmployeeAvatar employee={current.employee} size="sm" />
              <span className="hidden max-w-[140px] text-left leading-tight lg:block">
                <span className="block truncate text-[12.5px] font-semibold text-foreground">{current.employee.name.split(" ")[0]}</span>
                <span className="block truncate text-[11px] text-muted-foreground">{ROLES[current.user.roleId].shortName}</span>
              </span>
              <ChevronDown className="hidden size-3.5 text-muted-foreground lg:block" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-72">
            <div className="flex items-center gap-3 px-2.5 py-2">
              <EmployeeAvatar employee={current.employee} size="md" />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{current.employee.name}</p>
                <p className="truncate text-xs text-muted-foreground">{ROLES[current.user.roleId].name}</p>
              </div>
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => router.push("/meu-perfil")}><UserRound /> Meu Perfil</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => router.push("/meu-perfil?seccao=assinatura")}><PenLine /> Minha Assinatura</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => router.push("/meus-documentos")}><FolderOpen /> Meus Documentos</DropdownMenuItem>
            <DropdownMenuItem className="md:hidden" onSelect={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}><Moon /> Alternar tema</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem destructive onSelect={() => { logout(); router.push("/login"); }}><LogOut /> Terminar sessão</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </header>
  );
}
