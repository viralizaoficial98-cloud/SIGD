"use client";
import * as React from "react";
import { toast } from "sonner";
import { UserPlus, UserCog } from "lucide-react";
import { ROLES, ROLE_ORDER } from "@/config/roles";
import { EMPLOYEE_STATUS } from "@/config/labels";
import { PersonSelect } from "@/components/common/person-select";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader } from "@/components/ui/dialog";
import { Field, Input, NativeSelect } from "@/components/ui/input";
import { employeeSchema } from "@/lib/validation/schemas";
import { services } from "@/services";
import { useData } from "@/stores/data-store";
import type { Employee, EmployeeStatus, RoleId } from "@/types";

/** Registo ou edição de um funcionário fictício (apenas em memória). */
export function EmployeeDialog({ open, onOpenChange, employee, onCreated }: { open: boolean; onOpenChange: (v: boolean) => void; employee?: Employee | null; onCreated?: (e: Employee) => void }) {
  const units = useData((s) => s.units).filter((u) => u.active);
  const positions = useData((s) => s.positions);
  const blank = { name: "", position: "", unitId: "", roleId: "funcionario", supervisorId: "", email: "", status: "activo" as EmployeeStatus };
  const [f, setF] = React.useState(blank);
  const [err, setErr] = React.useState<Record<string, string>>({});
  React.useEffect(() => {
    if (!open) return;
    setErr({});
    setF(employee ? { name: employee.name, position: employee.position, unitId: employee.unitId, roleId: employee.roleId, supervisorId: employee.supervisorId ?? "", email: employee.email, status: employee.status } : blank);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, employee?.id]);

  const submit = () => {
    const r = employeeSchema.safeParse(f);
    if (!r.success) {
      const e: Record<string, string> = {};
      r.error.issues.forEach((i) => { e[String(i.path[0])] = i.message; });
      setErr(e);
      return;
    }
    if (!positions.includes(f.position.trim())) services.employees.addPosition(f.position.trim());
    if (employee) {
      services.employees.update(employee.id, { position: f.position.trim(), unitId: f.unitId, supervisorId: f.supervisorId || null, status: f.status, roleId: f.roleId as RoleId });
      toast.success("Ficha actualizada");
    } else {
      const e = services.employees.create({ name: f.name.trim(), position: f.position.trim(), unitId: f.unitId, roleId: f.roleId as RoleId, supervisorId: f.supervisorId || null, email: f.email.trim() });
      toast.success("Funcionário registado", { description: `${e.name} · ${e.number}` });
      onCreated?.(e);
    }
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="lg">
        <DialogHeader title={employee ? "Editar funcionário" : "Registar funcionário"} description="Utilize apenas dados fictícios. As alterações são repostas ao recarregar." icon={employee ? <UserCog /> : <UserPlus />} />
        <DialogBody className="grid gap-4 sm:grid-cols-2">
          <Field label="Nome completo" htmlFor="em-name" error={err.name} required className="sm:col-span-2"><Input id="em-name" value={f.name} disabled={!!employee} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Ex.: Nome Fictício Exemplo" /></Field>
          <Field label="Cargo" htmlFor="em-pos" error={err.position} required>
            <Input id="em-pos" list="em-positions" value={f.position} onChange={(e) => setF({ ...f, position: e.target.value })} />
            <datalist id="em-positions">{positions.map((p) => <option key={p} value={p} />)}</datalist>
          </Field>
          <Field label="E-mail institucional (fictício)" htmlFor="em-mail" error={err.email} required><Input id="em-mail" type="email" value={f.email} disabled={!!employee} onChange={(e) => setF({ ...f, email: e.target.value })} placeholder="nome.apelido@alfa5.local" /></Field>
          <Field label="Unidade orgânica" htmlFor="em-unit" error={err.unitId} required><NativeSelect id="em-unit" value={f.unitId} onChange={(e) => setF({ ...f, unitId: e.target.value })}><option value="">Seleccionar…</option>{units.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</NativeSelect></Field>
          <Field label="Perfil de acesso" htmlFor="em-role"><NativeSelect id="em-role" value={f.roleId} onChange={(e) => setF({ ...f, roleId: e.target.value })}>{ROLE_ORDER.map((r) => <option key={r} value={r}>{ROLES[r].name}</option>)}</NativeSelect></Field>
          <Field label="Superior hierárquico" htmlFor="em-sup"><PersonSelect id="em-sup" value={f.supervisorId} onChange={(v) => setF({ ...f, supervisorId: v })} placeholder="Nenhum" /></Field>
          {employee && <Field label="Situação" htmlFor="em-status"><NativeSelect id="em-status" value={f.status} onChange={(e) => setF({ ...f, status: e.target.value as EmployeeStatus })}>{Object.entries(EMPLOYEE_STATUS).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}</NativeSelect></Field>}
        </DialogBody>
        <DialogFooter><Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button><Button onClick={submit}>{employee ? "Guardar" : "Registar"}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
