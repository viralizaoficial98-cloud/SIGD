"use client";
import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import {
  Bell, CalendarDays, ChevronRight, CircleHelp, FilePlus2, FolderPlus, ListPlus, LogOut, Mail, Menu, Moon, MonitorPlay, Plus, RotateCcw, Search,
  Sparkles, Stamp, Sun, UserRound, Users2, Video,
} from "lucide-react";
import { ROUTE_LABELS } from "@/config/navigation";
import { ROLES } from "@/config/roles";
import { EmployeeAvatar } from "@/components/common/avatar";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/misc";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger, Tooltip } from "@/components/ui/menu";
import { useAccess, useCurrentUser } from "@/hooks/use-access";
import { can, canAccessRoute } from "@/lib/permissions";
import { cn } from "@/lib/utils/cn";
import { useData } from "@/stores/data-store";
import { useSession } from "@/stores/session-store";
import { ProfileSwitcher } from "./profile-switcher";
import { useNavBadges } from "./use-nav-badges";

function useEntityLabel(segment: string, parent: string): string | null {
  const data = useData();
  if (parent === "documentos") return data.documents.find((d) => d.id === segment)?.reference ?? null;
  if (parent === "processos") return data.processes.find((d) => d.id === segment)?.reference ?? null;
  if (parent === "contratos") return data.contracts.find((d) => d.id === segment)?.number ?? null;
  if (parent === "correspondencias") return data.correspondences.find((d) => d.id === segment)?.reference ?? null;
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
  const dark = resolvedTheme === "dark";
  return (
    <Tooltip content={dark ? "Tema claro" : "Tema escuro"}>
      <Button variant="ghost" size="icon" onClick={() => setTheme(dark ? "light" : "dark")} aria-label={dark ? "Activar tema claro" : "Activar tema escuro"}>
        {dark ? <Sun /> : <Moon />}
      </Button>
    </Tooltip>
  );
}

export function ResetDemoDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const reset = useData((s) => s.reset);
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Reiniciar demonstração"
      description="Todos os dados de demonstração serão repostos no estado inicial. As alterações efectuadas nesta sessão serão perdidas."
      confirmLabel="Reiniciar"
      destructive
      icon={<RotateCcw />}
      onConfirm={() => { reset(); toast.success("Demonstração reiniciada", { description: "Os dados foram repostos no estado inicial." }); }}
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
  const setTourOpen = useSession((s) => s.setTourOpen);
  const setAssistantOpen = useSession((s) => s.setAssistantOpen);
  const logout = useSession((s) => s.logout);
  const { resolvedTheme, setTheme } = useTheme();
  const [resetOpen, setResetOpen] = React.useState(false);
  const [mac, setMac] = React.useState(false);
  React.useEffect(() => setMac(/Mac|iPhone|iPad/.test(navigator.platform)), []);

  const create = [
    { label: "Documento", icon: FilePlus2, href: "/documentos/novo" },
    { label: "Registar correspondência", icon: Mail, href: "/protocolo/entrada" },
    { label: "Registo de saída", icon: Stamp, href: "/protocolo/saida" },
    { label: "Processo", icon: FolderPlus, href: "/processos/novo" },
    { label: "Tarefa", icon: ListPlus, href: "/tarefas?nova=1" },
    { label: "Reunião", icon: Video, href: "/reunioes?nova=1" },
  ].filter((c) => canAccessRoute(ctx, c.href.split("?")[0]) && (can(ctx, "criar") || c.href.startsWith("/tarefas")));

  return (
    <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center gap-2 border-b border-border bg-card/85 px-3 backdrop-blur-md sm:px-5">
      <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setMobileNavOpen(true)} aria-label="Abrir menu">
        <Menu />
      </Button>
      <Breadcrumbs />
      <div className="flex-1" />

      <button
        onClick={() => setCommandOpen(true)}
        className="group hidden h-9 w-64 items-center gap-2 rounded-lg border border-border bg-muted/50 px-3 text-sm text-muted-foreground transition hover:border-brand-200 hover:bg-card sm:flex xl:w-80"
        data-tour="search"
        aria-label="Pesquisa global"
      >
        <Search className="size-4" />
        <span className="flex-1 truncate whitespace-nowrap text-left">Pesquisar documentos, processos…</span>
        <span className="flex gap-0.5"><Kbd>{mac ? "⌘" : "Ctrl"}</Kbd><Kbd>K</Kbd></span>
      </button>
      <Button variant="ghost" size="icon" className="sm:hidden" onClick={() => setCommandOpen(true)} aria-label="Pesquisar"><Search /></Button>

      {create.length > 0 && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="md" className="hidden sm:inline-flex" data-tour="create"><Plus /> Criar</Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-60">
            <DropdownMenuLabel>Criar novo</DropdownMenuLabel>
            {create.map((c) => (
              <DropdownMenuItem key={c.href} onSelect={() => router.push(c.href)}><c.icon /> {c.label}</DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}

      <div className="flex items-center">
        <Tooltip content="ALFA Assistente (demonstração)">
          <Button variant="ghost" size="icon" onClick={() => setAssistantOpen(true)} aria-label="Abrir ALFA Assistente" className="text-primary"><Sparkles /></Button>
        </Tooltip>
        <Tooltip content="Notificações">
          <Button variant="ghost" size="icon" className="relative" onClick={() => setNotificationsOpen(true)} aria-label={`Notificações (${badges.notifications} por ler)`}>
            <Bell />
            {badges.notifications > 0 && (
              <span className="absolute right-1.5 top-1.5 flex size-4 items-center justify-center rounded-full bg-danger text-[9px] font-bold text-white ring-2 ring-card">
                {badges.notifications > 9 ? "9+" : badges.notifications}
              </span>
            )}
          </Button>
        </Tooltip>
        <Tooltip content="Calendário">
          <Button variant="ghost" size="icon" asChild className="hidden md:inline-flex"><Link href="/calendario" aria-label="Calendário"><CalendarDays /></Link></Button>
        </Tooltip>
        <Tooltip content="Ajuda e demonstração guiada">
          <Button variant="ghost" size="icon" onClick={() => setTourOpen(true)} aria-label="Ajuda" className="hidden md:inline-flex"><CircleHelp /></Button>
        </Tooltip>
        <span className="hidden md:inline-flex"><ThemeSwitcher /></span>
      </div>

      <ProfileSwitcher />

      {current && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex items-center gap-2 rounded-lg p-1 transition hover:bg-muted" aria-label="Menu do utilizador">
              <EmployeeAvatar employee={current.employee} size="sm" />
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
            <DropdownMenuItem onSelect={() => router.push(`/funcionarios/${current.employee.id}`)}><UserRound /> O meu perfil</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => router.push("/minha-area")}><Users2 /> Minha área de trabalho</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => setTourOpen(true)}><MonitorPlay /> Demonstração guiada</DropdownMenuItem>
            <DropdownMenuItem className="md:hidden" onSelect={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}><Moon /> Alternar tema</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => setResetOpen(true)}><RotateCcw /> Reiniciar demonstração</DropdownMenuItem>
            <DropdownMenuItem destructive onSelect={() => { logout(); router.push("/login"); }}><LogOut /> Terminar sessão</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      <ResetDemoDialog open={resetOpen} onOpenChange={setResetOpen} />
    </header>
  );
}

export function DemoRibbon({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full border border-warning/40 bg-warning-soft px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-wide text-[#92400e] dark:text-warning", className)}>
      <span className="size-1.5 animate-pulse rounded-full bg-warning" /> Ambiente de demonstração
    </span>
  );
}
