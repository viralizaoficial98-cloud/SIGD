"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import type { ColumnDef } from "@tanstack/react-table";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { toast } from "sonner";
import { AlertTriangle, FileDown, FileSignature, Plus, TimerOff, Wallet } from "lucide-react";
import { CONFIDENTIALITY, CONTRACT_STATUS, CONTRACT_TYPE } from "@/config/labels";
import { EmployeeAvatar } from "@/components/common/avatar";
import { StatusBadge } from "@/components/common/badges";
import { DataTable } from "@/components/common/data-table";
import { ClearFilters, FilterSelect, useUrlFilters } from "@/components/common/filters";
import { MetricCard } from "@/components/common/metric-card";
import { PageHeader } from "@/components/common/page-header";
import { PersonSelect } from "@/components/common/person-select";
import { Highlight, SearchInput } from "@/components/common/search-input";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader } from "@/components/ui/dialog";
import { Field, Input, NativeSelect } from "@/components/ui/input";
import { useAccess } from "@/hooks/use-access";
import { useLookups, useVisibleContracts } from "@/hooks/use-visible";
import { can } from "@/lib/permissions";
import { contractsExpiring } from "@/lib/metrics";
import { contractSchema } from "@/lib/validation/schemas";
import { daysBetween, formatDate, fromInputDate } from "@/lib/utils/dates";
import { downloadCsv } from "@/lib/utils/download";
import { formatCompactKz, normalize } from "@/lib/utils/format";
import { services } from "@/services";
import { useData } from "@/stores/data-store";
import type { Confidentiality, Contract, ContractType } from "@/types";

const KEYS = ["filtro", "estado", "tipo", "q"] as const;

export function ContractsView() {
  const router = useRouter();
  const ctx = useAccess();
  const all = useVisibleContracts();
  const { employee, unit } = useLookups();
  const { values: f, set, clear, active } = useUrlFilters(KEYS);
  const [newOpen, setNewOpen] = React.useState(false);
  const now = React.useMemo(() => new Date(), []);
  const expiring = React.useMemo(() => new Set(contractsExpiring(all, 30, now).map((c) => c.id)), [all, now]);

  const list = all
    .filter((c) => !f.filtro || (f.filtro === "a_vencer" ? expiring.has(c.id) : f.filtro === "expirados" ? c.status === "expirado" : f.filtro === "activos" ? c.status === "activo" : f.filtro === "em_curso" ? ["rascunho", "em_revisao", "pendente_aprovacao", "aguardar_assinatura"].includes(c.status) : true))
    .filter((c) => !f.estado || c.status === f.estado)
    .filter((c) => !f.tipo || c.type === f.tipo)
    .filter((c) => !f.q || normalize(`${c.number} ${c.entity} ${c.object}`).includes(normalize(f.q)))
    .sort((a, b) => a.endDate.localeCompare(b.endDate));

  const columns = React.useMemo<ColumnDef<Contract, unknown>[]>(() => [
    { id: "n", header: "Contrato", accessorFn: (c) => c.entity, cell: ({ row: { original: c } }) => <div className="min-w-[240px]"><p className="font-medium"><Highlight text={c.entity} query={f.q} /></p><p className="line-clamp-1 text-xs text-muted-foreground"><span className="font-mono">{c.number}</span> · {c.object}</p></div> },
    { id: "tipo", header: "Tipo", accessorFn: (c) => CONTRACT_TYPE[c.type], cell: (x) => <span className="whitespace-nowrap">{x.getValue() as string}</span> },
    { id: "dep", header: "Departamento", accessorFn: (c) => unit.get(c.unitId)?.shortName, cell: (x) => <span className="whitespace-nowrap">{x.getValue() as string}</span> },
    { id: "resp", header: "Responsável", accessorFn: (c) => employee.get(c.responsibleId)?.name, cell: ({ row: { original: c } }) => <span className="flex items-center gap-1.5 whitespace-nowrap"><EmployeeAvatar employee={employee.get(c.responsibleId)} size="xs" />{employee.get(c.responsibleId)?.name.split(" ").slice(0, 2).join(" ")}</span> },
    { id: "valor", header: "Valor", accessorFn: (c) => c.value, cell: ({ row: { original: c } }) => <span className="whitespace-nowrap tabular-nums">{c.value ? formatCompactKz(c.value) : "—"}</span> },
    { id: "vig", header: "Vigência", accessorFn: (c) => c.endDate, cell: ({ row: { original: c } }) => { const d = daysBetween(now, c.endDate); return <div className="whitespace-nowrap text-[13px]"><p>{formatDate(c.startDate)} → {formatDate(c.endDate)}</p>{c.status === "activo" && d <= 30 && d >= 0 && <p className="text-xs font-medium text-[#b45309] dark:text-warning">Termina em {d} dias</p>}{c.status === "expirado" && <p className="text-xs font-medium text-danger">Expirado há {Math.abs(d)} dias</p>}</div>; } },
    { id: "estado", header: "Estado", accessorFn: (c) => c.status, cell: ({ row: { original: c } }) => <StatusBadge kind="contract" status={c.status} /> },
  ], [f.q, unit, employee, now]);

  const totalValue = all.filter((c) => c.status === "activo").reduce((a, c) => a + c.value, 0);
  const quick = [{ k: "", l: "Todos" }, { k: "activos", l: "Activos" }, { k: "a_vencer", l: "A vencer (30 dias)" }, { k: "expirados", l: "Expirados" }, { k: "em_curso", l: "Em preparação" }];

  return (
    <div className="space-y-4">
      <PageHeader eyebrow="Gestão institucional" title="Contratos" description="Ciclo de vida contratual: registo, revisão, aprovação, assinatura simulada, renovação e alertas de vencimento."
        actions={<>
          {can(ctx, "exportar") && <Button variant="outline" onClick={() => { downloadCsv(list.map((c) => ({ Número: c.number, Entidade: c.entity, Objecto: c.object, Tipo: CONTRACT_TYPE[c.type], Início: formatDate(c.startDate), Fim: formatDate(c.endDate), Valor: c.value, Estado: CONTRACT_STATUS[c.status].label })), "contratos"); toast.success("Contratos exportados"); }}><FileDown /> Exportar</Button>}
          {can(ctx, "criar") && <Button onClick={() => setNewOpen(true)}><Plus /> Registar contrato</Button>}
        </>} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricCard label="Contratos activos" value={all.filter((c) => c.status === "activo").length} icon={<FileSignature />} href="/contratos?filtro=activos" />
        <MetricCard label="A vencer (30 dias)" value={expiring.size} icon={<AlertTriangle />} tone="warning" href="/contratos?filtro=a_vencer" />
        <MetricCard label="Expirados" value={all.filter((c) => c.status === "expirado").length} icon={<TimerOff />} tone="danger" href="/contratos?filtro=expirados" />
        <MetricCard label="Valor em vigor" value={totalValue / 1_000_000} decimals={1} suffix=" M Kz" icon={<Wallet />} hint="Valores fictícios" />
      </div>
      <div className="scrollbar-none -mx-1 flex gap-1 overflow-x-auto px-1">
        {quick.map((q) => <button key={q.k} onClick={() => set("filtro", q.k)} className={"whitespace-nowrap rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition " + (f.filtro === q.k ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground hover:text-foreground")}>{q.l}</button>)}
      </div>
      <Card className="flex flex-wrap items-center gap-2 p-3">
        <SearchInput value={f.q} onChange={(v) => set("q", v)} placeholder="Número, entidade, objecto…" className="w-full sm:w-72" />
        <FilterSelect label="Estado" value={f.estado} onChange={(v) => set("estado", v)} options={Object.entries(CONTRACT_STATUS).map(([value, s]) => ({ value, label: s.label }))} />
        <FilterSelect label="Tipo" value={f.tipo} onChange={(v) => set("tipo", v)} options={Object.entries(CONTRACT_TYPE).map(([value, label]) => ({ value, label }))} />
        <ClearFilters show={active} onClick={clear} />
      </Card>
      <Card className="overflow-hidden"><DataTable data={list} columns={columns} onRowClick={(c) => router.push(`/contratos/${c.id}`)} getRowId={(c) => c.id} rowClassName={(c) => (expiring.has(c.id) ? "bg-warning-soft/25" : undefined)} /></Card>
      <NewContractDialog open={newOpen} onOpenChange={setNewOpen} onCreated={(c) => router.push(`/contratos/${c.id}`)} />
    </div>
  );
}

type Values = z.input<typeof contractSchema>;

function NewContractDialog({ open, onOpenChange, onCreated }: { open: boolean; onOpenChange: (v: boolean) => void; onCreated: (c: Contract) => void }) {
  const ctx = useAccess()!;
  const units = useData((s) => s.units);
  const { register, handleSubmit, formState: { errors }, setValue, watch, reset } = useForm<Values>({
    resolver: zodResolver(contractSchema),
    defaultValues: { entity: "", object: "", type: "prestacao_servicos", unitId: "", startDate: "", endDate: "", value: "", responsibleId: ctx.employee.id, confidentiality: 3 },
  });
  const onSubmit = (v: Values) => {
    const c = services.contracts.register({ entity: v.entity, object: v.object, type: v.type as ContractType, unitId: v.unitId, startDate: fromInputDate(v.startDate), endDate: fromInputDate(v.endDate), value: Number(String(v.value ?? "0").replace(/\D/g, "")) || 0, responsibleId: v.responsibleId, confidentiality: Number(v.confidentiality) as Confidentiality });
    toast.success("Contrato registado em rascunho", { description: c.number });
    reset();
    onOpenChange(false);
    onCreated(c);
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="lg">
        <DialogHeader title="Registar contrato" description="Utilize apenas entidades e valores fictícios nesta demonstração." icon={<FileSignature />} />
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <DialogBody className="grid gap-4 sm:grid-cols-2">
            <Field label="Entidade" htmlFor="ct-ent" error={errors.entity?.message} required><Input id="ct-ent" {...register("entity")} placeholder="Ex.: Empresa Fictícia, Lda." /></Field>
            <Field label="Tipo" htmlFor="ct-type"><NativeSelect id="ct-type" {...register("type")}>{Object.entries(CONTRACT_TYPE).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</NativeSelect></Field>
            <Field label="Objecto" htmlFor="ct-obj" error={errors.object?.message} required className="sm:col-span-2"><Input id="ct-obj" {...register("object")} placeholder="Ex.: Prestação de serviços de vigilância" /></Field>
            <Field label="Departamento" htmlFor="ct-unit" error={errors.unitId?.message} required><NativeSelect id="ct-unit" {...register("unitId")}><option value="">Seleccionar…</option>{units.filter((u) => u.kind === "departamento").map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</NativeSelect></Field>
            <Field label="Valor (Kz)" htmlFor="ct-val"><Input id="ct-val" inputMode="numeric" {...register("value")} placeholder="0" /></Field>
            <Field label="Início" htmlFor="ct-start" error={errors.startDate?.message} required><Input id="ct-start" type="date" {...register("startDate")} /></Field>
            <Field label="Término" htmlFor="ct-end" error={errors.endDate?.message} required><Input id="ct-end" type="date" {...register("endDate")} /></Field>
            <Field label="Responsável" htmlFor="ct-resp" error={errors.responsibleId?.message} required><PersonSelect id="ct-resp" value={watch("responsibleId")} onChange={(v) => setValue("responsibleId", v, { shouldValidate: true })} /></Field>
            <Field label="Confidencialidade" htmlFor="ct-conf"><NativeSelect id="ct-conf" {...register("confidentiality")}>{([1, 2, 3, 4, 5] as const).filter((c) => c <= ctx.role.maxConfidentiality).map((c) => <option key={c} value={c}>{CONFIDENTIALITY[c].label}</option>)}</NativeSelect></Field>
          </DialogBody>
          <DialogFooter><Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button><Button type="submit"><Plus /> Registar</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

