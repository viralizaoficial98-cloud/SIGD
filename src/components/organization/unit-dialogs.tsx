"use client";
import * as React from "react";
import { toast } from "sonner";
import { Building2, MoveRight, UserCheck } from "lucide-react";
import { PersonSelect } from "@/components/common/person-select";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader } from "@/components/ui/dialog";
import { Field, Input, NativeSelect, Textarea } from "@/components/ui/input";
import { getSubtreeIds, UNIT_KIND_LABEL } from "@/lib/org";
import { services } from "@/services";
import { useData } from "@/stores/data-store";
import type { OrganizationalUnit, OrgUnitKind } from "@/types";

const KINDS: OrgUnitKind[] = ["orgao", "gabinete", "administracao", "departamento", "seccao"];

/** Criação ou edição de uma unidade orgânica (alterações apenas em memória). */
export function UnitFormDialog({ open, onOpenChange, unit, defaultParentId }: { open: boolean; onOpenChange: (v: boolean) => void; unit?: OrganizationalUnit | null; defaultParentId?: string }) {
  const units = useData((s) => s.units);
  const blank = { name: "", shortName: "", code: "", kind: "departamento" as OrgUnitKind, parentId: defaultParentId ?? "", description: "", headId: "" };
  const [f, setF] = React.useState(blank);
  const [err, setErr] = React.useState<Record<string, string>>({});
  React.useEffect(() => {
    if (!open) return;
    setErr({});
    setF(unit ? { name: unit.name, shortName: unit.shortName, code: unit.code, kind: unit.kind, parentId: unit.parentId ?? "", description: unit.description, headId: unit.headId ?? "" } : { ...blank, parentId: defaultParentId ?? "" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, unit?.id]);
  const submit = () => {
    const e: Record<string, string> = {};
    if (f.name.trim().length < 4) e.name = "Indique a designação (mínimo 4 caracteres).";
    if (!/^[A-Z0-9-]{2,8}$/.test(f.code.trim())) e.code = "Código com 2 a 8 caracteres maiúsculos (ex.: RH, OPS).";
    else if (units.some((u) => u.code === f.code.trim() && u.id !== unit?.id)) e.code = "Já existe uma unidade com este código.";
    if (!unit && !f.parentId) e.parentId = "Seleccione a unidade superior.";
    setErr(e);
    if (Object.keys(e).length) return;
    if (unit) {
      services.departments.update(unit.id, { name: f.name.trim(), shortName: f.shortName.trim() || f.name.trim(), code: f.code.trim(), description: f.description.trim() });
      if ((unit.headId ?? "") !== f.headId) services.departments.setHead(unit.id, f.headId || null);
      toast.success("Unidade actualizada");
    } else {
      services.departments.create({ name: f.name.trim(), shortName: f.shortName.trim() || f.name.trim(), code: f.code.trim(), kind: f.kind, parentId: f.parentId, description: f.description.trim(), headId: f.headId || null });
      toast.success("Unidade criada", { description: "Visível de imediato no organograma (em memória)." });
    }
    onOpenChange(false);
  };
  const parents = units.filter((u) => u.active && u.kind !== "seccao");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="lg">
        <DialogHeader title={unit ? "Editar unidade orgânica" : "Nova unidade orgânica"} description="As alterações são simuladas e repostas ao recarregar a página." icon={<Building2 />} />
        <DialogBody className="grid gap-4 sm:grid-cols-2">
          <Field label="Designação" htmlFor="un-name" error={err.name} required className="sm:col-span-2"><Input id="un-name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Ex.: Departamento de Qualidade" /></Field>
          <Field label="Designação abreviada" htmlFor="un-short"><Input id="un-short" value={f.shortName} onChange={(e) => setF({ ...f, shortName: e.target.value })} placeholder="Ex.: Qualidade" /></Field>
          <Field label="Código (referências)" htmlFor="un-code" error={err.code} required><Input id="un-code" value={f.code} onChange={(e) => setF({ ...f, code: e.target.value.toUpperCase() })} placeholder="Ex.: QUA" /></Field>
          {!unit && <Field label="Tipo" htmlFor="un-kind"><NativeSelect id="un-kind" value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value as OrgUnitKind })}>{KINDS.map((k) => <option key={k} value={k}>{UNIT_KIND_LABEL[k]}</option>)}</NativeSelect></Field>}
          {!unit && <Field label="Unidade superior" htmlFor="un-parent" error={err.parentId} required><NativeSelect id="un-parent" value={f.parentId} onChange={(e) => setF({ ...f, parentId: e.target.value })}><option value="">Seleccionar…</option>{parents.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</NativeSelect></Field>}
          <Field label="Responsável" htmlFor="un-head" className="sm:col-span-2"><PersonSelect id="un-head" value={f.headId} onChange={(v) => setF({ ...f, headId: v })} placeholder="Por designar" /></Field>
          <Field label="Atribuições" htmlFor="un-desc" className="sm:col-span-2"><Textarea id="un-desc" rows={3} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
        </DialogBody>
        <DialogFooter><Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button><Button onClick={submit}>{unit ? "Guardar alterações" : "Criar unidade"}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function MoveUnitDialog({ open, onOpenChange, unit }: { open: boolean; onOpenChange: (v: boolean) => void; unit: OrganizationalUnit | null }) {
  const units = useData((s) => s.units);
  const [target, setTarget] = React.useState("");
  React.useEffect(() => { if (open) setTarget(unit?.parentId ?? ""); }, [open, unit?.parentId]);
  if (!unit) return null;
  const blocked = getSubtreeIds(units, unit.id);
  const options = units.filter((u) => u.active && u.kind !== "seccao" && !blocked.has(u.id));
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="sm">
        <DialogHeader title="Mover unidade" description={`${unit.name} e as suas subunidades passarão a depender da unidade seleccionada.`} icon={<MoveRight />} />
        <DialogBody><Field label="Nova unidade superior" htmlFor="mv-target"><NativeSelect id="mv-target" value={target} onChange={(e) => setTarget(e.target.value)}>{options.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</NativeSelect></Field></DialogBody>
        <DialogFooter><Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button><Button disabled={!target || target === unit.parentId} onClick={() => { try { services.departments.move(unit.id, target); toast.success("Unidade movida"); onOpenChange(false); } catch (e) { toast.error((e as Error).message); } }}>Mover</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function SetHeadDialog({ open, onOpenChange, unit }: { open: boolean; onOpenChange: (v: boolean) => void; unit: OrganizationalUnit | null }) {
  const [head, setHead] = React.useState("");
  React.useEffect(() => { if (open) setHead(unit?.headId ?? ""); }, [open, unit?.headId]);
  if (!unit) return null;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="sm">
        <DialogHeader title="Designar responsável" description={unit.name} icon={<UserCheck />} />
        <DialogBody><Field label="Responsável" htmlFor="hd-emp"><PersonSelect id="hd-emp" value={head} onChange={setHead} placeholder="Por designar" /></Field></DialogBody>
        <DialogFooter><Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button><Button onClick={() => { services.departments.setHead(unit.id, head || null); toast.success("Responsável actualizado"); onOpenChange(false); }}>Guardar</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
