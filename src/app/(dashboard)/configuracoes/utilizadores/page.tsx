"use client";
import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Info, KeyRound, Power, ShieldCheck, UserCog, Users } from "lucide-react";
import { DELEGATION_UNITS, DELEGATIONS, ROLES, ROLE_ORDER } from "@/config/roles";
import { EmployeeAvatar } from "@/components/common/avatar";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { MetricCard } from "@/components/common/metric-card";
import { PageHeader } from "@/components/common/page-header";
import { SearchInput } from "@/components/common/search-input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader } from "@/components/ui/dialog";
import { Field, NativeSelect } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/menu";
import { can } from "@/lib/permissions";
import { useAccess, useCurrentUser } from "@/hooks/use-access";
import { useLookups } from "@/hooks/use-visible";
import { formatRelative } from "@/lib/utils/dates";
import { normalize } from "@/lib/utils/format";
import { services } from "@/services";
import { useData } from "@/stores/data-store";
import type { Delegation, RoleId, User } from "@/types";

const DELEG_ORDER: Delegation[] = ["secretario_autorizado", "administracao_plataforma"];

export default function UtilizadoresPage() {
  const current = useCurrentUser();
  const ctx = useAccess();
  const managePerms = can(ctx, "permissoes.administrar");
  const manageUsers = can(ctx, "utilizadores.administrar");
  const [delegs, setDelegs] = React.useState<Delegation[]>([]);
  const users = useData((s) => s.users);
  const { employee, unit } = useLookups();
  const [q, setQ] = React.useState("");
  const [roleFor, setRoleFor] = React.useState<User | null>(null);
  const [newRole, setNewRole] = React.useState<RoleId>("funcionario");
  const [toggle, setToggle] = React.useState<User | null>(null);
  const list = users.filter((u) => !q || normalize(`${u.email} ${u.label} ${employee.get(u.employeeId)?.name ?? ""}`).includes(normalize(q)));

  return (
    <div className="space-y-4">
      <PageHeader eyebrow="Administração" title="Utilizadores" description="Contas de utilizador associadas aos funcionários." actions={<Button variant="outline" asChild><Link href="/configuracoes/permissoes"><KeyRound /> Matriz de permissões</Link></Button>} />
      <div className="flex items-start gap-2.5 rounded-xl border border-info/30 bg-info-soft/40 p-3.5 text-[13px]"><Info className="mt-0.5 size-4 shrink-0 text-info" /><p>Estas contas não têm palavras-passe nem credenciais reais. A autenticação e a gestão de identidades serão implementadas no servidor (ex.: SSO / Active Directory) numa fase posterior.</p></div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricCard label="Contas" value={users.length} icon={<Users />} />
        <MetricCard label="Activas" value={users.filter((u) => u.active).length} icon={<ShieldCheck />} tone="success" />
        <MetricCard label="Inactivas" value={users.filter((u) => !u.active).length} icon={<Power />} />
        <MetricCard label="Com delegações" value={users.filter((u) => u.delegations.length > 0).length} icon={<KeyRound />} />
      </div>
      <Card className="p-3"><SearchInput value={q} onChange={setQ} placeholder="Pesquisar conta…" className="w-full sm:w-80" /></Card>
      <Card className="divide-y divide-border">
        {list.map((u) => {
          const e = employee.get(u.employeeId);
          const me = current?.user.id === u.id;
          return (
            <div key={u.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <EmployeeAvatar employee={e} size="md" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13.5px] font-medium">{e?.name} {me && <Badge tone="brand" className="ml-1">Sessão actual</Badge>}</p>
                <p className="truncate text-xs text-muted-foreground">{u.email} · {unit.get(e?.unitId ?? "")?.shortName}</p>
              </div>
              <div className="w-60 text-xs"><p className="font-medium">{ROLES[u.roleId].name}</p>
                {u.delegations.length > 0 && <p className="mt-0.5 flex flex-wrap gap-1">{u.delegations.map((d) => <Badge key={d} tone="brand">{DELEGATIONS[d].name}</Badge>)}</p>}
                <p className="text-muted-foreground">Último acesso {formatRelative(u.lastAccess)}</p></div>
              <Badge tone={u.active ? "success" : "muted"} dot>{u.active ? "Activa" : "Inactiva"}</Badge>
              <div className="flex gap-1">
                {managePerms && <Button size="sm" variant="outline" data-testid="gerir-delegacoes" onClick={() => { setRoleFor(u); setNewRole(u.roleId); setDelegs(u.delegations); }}><UserCog /> Perfil e delegações</Button>}
                {manageUsers && <Button size="sm" variant="ghost" disabled={me} onClick={() => setToggle(u)}><Power />{u.active ? "Desactivar" : "Activar"}</Button>}
              </div>
            </div>
          );
        })}
      </Card>

      <Dialog open={!!roleFor} onOpenChange={(v) => !v && setRoleFor(null)}>
        <DialogContent size="sm">
          <DialogHeader title="Perfil e delegações" description={roleFor ? employee.get(roleFor.employeeId)?.name : ""} icon={<UserCog />} />
          <DialogBody className="space-y-3">
            <Field label="Perfil" htmlFor="us-role"><NativeSelect id="us-role" value={newRole} onChange={(e) => setNewRole(e.target.value as RoleId)}>{ROLE_ORDER.map((r) => <option key={r} value={r}>{ROLES[r].name}</option>)}</NativeSelect></Field>
            <p className="text-xs text-muted-foreground">{ROLES[newRole].description}</p>
            <fieldset className="space-y-2 rounded-lg border border-border p-3">
              <legend className="px-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Delegações técnicas</legend>
              {(() => {
                const unitId = roleFor ? employee.get(roleFor.employeeId)?.unitId ?? "" : "";
                const eligible = (DELEGATION_UNITS as readonly string[]).includes(unitId);
                if (!eligible) return <p className="text-xs text-muted-foreground">Disponíveis apenas para funcionários do Secretariado ou do Gabinete de Apoio Técnico.</p>;
                return DELEG_ORDER.map((d) => (
                  <label key={d} className="flex cursor-pointer items-start gap-2.5 text-[13px]">
                    <Checkbox checked={delegs.includes(d)} onCheckedChange={(v) => setDelegs((cur) => v ? [...cur, d] : cur.filter((x) => x !== d))} aria-label={DELEGATIONS[d].name} />
                    <span><span className="font-medium">{DELEGATIONS[d].name}</span><span className="block text-xs text-muted-foreground">{DELEGATIONS[d].description}</span></span>
                  </label>
                ));
              })()}
            </fieldset>
            <p className="rounded-md bg-muted px-2.5 py-1.5 text-xs text-muted-foreground">A alteração fica registada na auditoria.</p>
          </DialogBody>
          <DialogFooter><Button variant="outline" onClick={() => setRoleFor(null)}>Cancelar</Button><Button disabled={!roleFor || (newRole === roleFor.roleId && [...delegs].sort().join() === [...roleFor.delegations].sort().join())} onClick={() => {
            if (!roleFor) return;
            try {
              if (newRole !== roleFor.roleId) services.administration.changeUserRole(roleFor.id, newRole);
              if ([...delegs].sort().join() !== [...roleFor.delegations].sort().join()) services.administration.setUserDelegations(roleFor.id, delegs);
              toast.success("Perfil e delegações actualizados", { description: ROLES[newRole].name });
              setRoleFor(null);
            } catch (e) { toast.error((e as Error).message); }
          }}>Guardar</Button></DialogFooter>
        </DialogContent>
      </Dialog>
      <ConfirmDialog open={!!toggle} onOpenChange={(v) => !v && setToggle(null)} title={toggle?.active ? "Desactivar conta?" : "Activar conta?"} description={toggle?.active ? "A conta deixa de estar disponível em «Alternar utilizador»." : "A conta volta a ficar disponível."} confirmLabel={toggle?.active ? "Desactivar" : "Activar"} destructive={toggle?.active} onConfirm={() => { if (!toggle) return; services.administration.toggleUserActive(toggle.id); toast.success(toggle.active ? "Conta desactivada" : "Conta activada"); setToggle(null); }} />
    </div>
  );
}
