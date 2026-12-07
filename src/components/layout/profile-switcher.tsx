"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check, ChevronDown, ChevronRight, UsersRound } from "lucide-react";
import { QUICK_ACCESS, ROLES } from "@/config/roles";
import { EmployeeAvatar } from "@/components/common/avatar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/menu";
import { useCurrentUser } from "@/hooks/use-access";
import { cn } from "@/lib/utils/cn";
import { useData } from "@/stores/data-store";
import { useSession } from "@/stores/session-store";

/** Alternar utilizador (contas fictícias pré-configuradas; sem autenticação real). */
export function ProfileSwitcher({ compact }: { compact?: boolean }) {
  const current = useCurrentUser();
  const users = useData((s) => s.users);
  const employees = useData((s) => s.employees);
  const switchUser = useSession((s) => s.switchUser);
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [showOthers, setShowOthers] = React.useState(false);
  if (!current) return null;
  const active = users.filter((u) => u.active);
  const quick = QUICK_ACCESS.flatMap((q) => { const u = active.find((x) => x.id === q.userId); return u ? [{ user: u, title: q.title }] : []; });
  const others = active.filter((u) => !QUICK_ACCESS.some((q) => q.userId === u.id)).map((u) => ({ user: u, title: u.label }));
  const othersOpen = showOthers || others.some((o) => o.user.id === current.user.id);
  const row = ({ user: u, title }: { user: (typeof users)[number]; title: string }) => {
    const e = employees.find((x) => x.id === u.employeeId);
    const isCurrent = u.id === current.user.id;
    return (
      <li key={u.id}>
        <button
          data-user={u.id}
          onClick={() => {
            setOpen(false);
            if (isCurrent) return;
            switchUser(u.id);
            toast.success(`Utilizador alterado: ${e?.name ?? u.label}`, { description: title });
            router.push("/dashboard");
          }}
          className={cn("flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition", isCurrent ? "bg-accent" : "hover:bg-muted")}
        >
          <EmployeeAvatar employee={e} size="sm" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13px] font-medium">{title}</span>
            <span className="block truncate text-[11.5px] text-muted-foreground">{e?.name}</span>
          </span>
          {isCurrent && <Check className="size-4 text-primary" />}
        </button>
      </li>
    );
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button className="flex h-10 items-center gap-2 rounded-xl border border-border bg-card px-2.5 text-left text-xs transition hover:border-brand-200 hover:bg-accent" aria-label="Alternar utilizador" data-testid="alternar-utilizador">
          <UsersRound className="size-4 shrink-0 text-primary" />
          {!compact && (
            <span className="hidden max-w-[150px] leading-tight xl:block">
              <span className="block whitespace-nowrap text-[10px] font-semibold uppercase tracking-wider text-primary">Alternar utilizador</span>
              <span className="block truncate font-medium text-foreground">{ROLES[current.user.roleId].shortName}</span>
            </span>
          )}
          <ChevronDown className="size-3.5 text-muted-foreground" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-[340px] p-0">
        <div className="border-b border-border px-4 py-3">
          <p className="flex items-center gap-2 text-sm font-semibold"><UsersRound className="size-4 text-primary" /> Alternar utilizador</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Escolha o utilizador com que pretende trabalhar. Cada perfil vê apenas a informação a que tem acesso.</p>
        </div>
        <div className="max-h-[60vh] overflow-y-auto p-1.5 scrollbar-thin">
          <ul data-testid="utilizadores-principais">{quick.map(row)}</ul>
          {others.length > 0 && (
            <>
              <button type="button" onClick={() => setShowOthers((v) => !v)} aria-expanded={othersOpen} className="mt-1 flex w-full items-center gap-1.5 rounded-lg px-2.5 py-2 text-left text-[12px] font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground">
                <ChevronRight className={cn("size-3.5 transition-transform", othersOpen && "rotate-90")} /> Outros utilizadores ({others.length})
              </button>
              {othersOpen && <ul data-testid="outros-utilizadores">{others.map(row)}</ul>}
            </>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
