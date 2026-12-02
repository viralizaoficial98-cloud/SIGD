"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check, ChevronDown, FlaskConical } from "lucide-react";
import { ROLES } from "@/config/roles";
import { EmployeeAvatar } from "@/components/common/avatar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/menu";
import { useCurrentUser } from "@/hooks/use-access";
import { cn } from "@/lib/utils/cn";
import { useData } from "@/stores/data-store";
import { useSession } from "@/stores/session-store";

/** Selector de perfis — "Modo de demonstração". */
export function ProfileSwitcher({ compact }: { compact?: boolean }) {
  const current = useCurrentUser();
  const users = useData((s) => s.users);
  const employees = useData((s) => s.employees);
  const switchUser = useSession((s) => s.switchUser);
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  if (!current) return null;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button className="flex h-9 items-center gap-2 rounded-lg border border-dashed border-brand-300 bg-accent/60 px-2.5 text-left text-xs transition hover:bg-accent dark:border-brand-700" aria-label="Modo de demonstração — alternar perfil" data-tour="profile">
          <FlaskConical className="size-4 shrink-0 text-primary" />
          {!compact && (
            <span className="hidden max-w-[150px] leading-tight xl:block">
              <span className="block whitespace-nowrap text-[10px] font-semibold uppercase tracking-wider text-primary">Demonstração</span>
              <span className="block truncate font-medium text-foreground">{ROLES[current.user.roleId].shortName}</span>
            </span>
          )}
          <ChevronDown className="size-3.5 text-muted-foreground" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-[340px] p-0">
        <div className="border-b border-border px-4 py-3">
          <p className="flex items-center gap-2 text-sm font-semibold"><FlaskConical className="size-4 text-primary" /> Modo de demonstração</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Alterne entre perfis para experimentar permissões, dashboards e fluxos. Contas fictícias, sem credenciais reais.</p>
        </div>
        <ul className="max-h-[60vh] overflow-y-auto p-1.5 scrollbar-thin">
          {users.filter((u) => u.active).map((u) => {
            const e = employees.find((x) => x.id === u.employeeId);
            const active = u.id === current.user.id;
            return (
              <li key={u.id}>
                <button
                  onClick={() => {
                    setOpen(false);
                    if (active) return;
                    switchUser(u.id);
                    toast.success(`Perfil alterado: ${u.label}`, { description: e?.name });
                    router.push("/dashboard");
                  }}
                  className={cn("flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition", active ? "bg-accent" : "hover:bg-muted")}
                >
                  <EmployeeAvatar employee={e} size="sm" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-medium">{u.label}</span>
                    <span className="block truncate text-[11.5px] text-muted-foreground">{e?.name}</span>
                  </span>
                  {active && <Check className="size-4 text-primary" />}
                </button>
              </li>
            );
          })}
        </ul>
      </PopoverContent>
    </Popover>
  );
}
