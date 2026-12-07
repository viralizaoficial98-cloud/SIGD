"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "sonner";
import { CalendarRange, Columns3, FileDown, FolderPlus, List, Workflow } from "lucide-react";
import { PROCESS_STATUS, PRIORITY } from "@/config/labels";
import { EmployeeAvatar } from "@/components/common/avatar";
import { DeadlineBadge, PriorityBadge, StatusBadge } from "@/components/common/badges";
import { DataTable } from "@/components/common/data-table";
import { ClearFilters, FilterSelect, useUrlFilters, ViewToggle } from "@/components/common/filters";
import { MetricCard } from "@/components/common/metric-card";
import { PageHeader } from "@/components/common/page-header";
import { Highlight, SearchInput } from "@/components/common/search-input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/misc";
import { useAccess } from "@/hooks/use-access";
import { useLookups, useVisibleProcesses } from "@/hooks/use-visible";
import { can } from "@/lib/permissions";
import { isProcActive, isProcOverdue, processCompliance } from "@/lib/metrics";
import { getDepartmentOf } from "@/lib/org";
import { formatDate, formatMonthShort } from "@/lib/utils/dates";
import { downloadCsv } from "@/lib/utils/download";
import { formatCompactKz, normalize } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import { useData } from "@/stores/data-store";
import type { Process, ProcessStatus } from "@/types";

const KEYS = ["filtro", "estado", "tipo", "departamento", "prioridade", "q"] as const;
type View = "tabela" | "kanban" | "cronograma";

const KANBAN: { id: string; label: string; statuses: ProcessStatus[] }[] = [
  { id: "entrada", label: "Registado / distribuído", statuses: ["registado", "distribuido", "rascunho"] },
  { id: "analise", label: "Em análise", statuses: ["em_analise"] },
  { id: "parecer", label: "A aguardar parecer", statuses: ["a_aguardar_parecer"] },
  { id: "aprovacao", label: "Aprovação / assinatura", statuses: ["a_aguardar_aprovacao", "a_aguardar_assinatura", "aprovado"] },
  { id: "devolvido", label: "Devolvido", statuses: ["devolvido"] },
  { id: "execucao", label: "Em execução", statuses: ["em_execucao"] },
  { id: "fim", label: "Concluído / arquivado", statuses: ["concluido", "arquivado", "rejeitado"] },
];

export function ProcessList() {
  const router = useRouter();
  const ctx = useAccess();
  const all = useVisibleProcesses();
  const units = useData((s) => s.units);
  const workflows = useData((s) => s.workflows);
  const { employee, unit } = useLookups();
  const { values: f, set, clear, active } = useUrlFilters(KEYS);
  const [view, setView] = React.useState<View>("tabela");
  const now = React.useMemo(() => new Date(), []);
  const dep = React.useCallback((p: Process) => getDepartmentOf(units, p.originUnitId)?.id ?? p.originUnitId, [units]);

  const list = React.useMemo(() => all
    .filter((p) => {
      if (f.filtro === "atrasados") return isProcOverdue(p, now);
      if (f.filtro === "activos") return isProcActive(p);
      if (f.filtro === "concluidos") return ["concluido", "arquivado"].includes(p.status);
      if (f.filtro === "meus") return p.currentResponsibleId === ctx?.employee.id || p.createdById === ctx?.employee.id;
      return true;
    })
    .filter((p) => !f.estado || p.status === f.estado)
    .filter((p) => !f.tipo || p.workflowId === f.tipo)
    .filter((p) => !f.departamento || dep(p) === f.departamento || p.originUnitId === f.departamento)
    .filter((p) => !f.prioridade || p.priority === f.prioridade)
    .filter((p) => !f.q || normalize(`${p.reference} ${p.subject} ${p.type}`).includes(normalize(f.q)))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [all, f, now, ctx, dep]);

  const columns = React.useMemo<ColumnDef<Process, unknown>[]>(() => [
    { id: "proc", header: "Processo", accessorFn: (p) => p.subject, cell: ({ row: { original: p } }) => <div className="min-w-[260px]"><p className="line-clamp-1 font-medium"><Highlight text={p.subject} query={f.q} /></p><p className="font-mono text-[11.5px] text-muted-foreground"><Highlight text={p.reference} query={f.q} /> · {p.type}</p></div> },
    { id: "etapa", header: "Etapa actual", accessorFn: (p) => p.currentStepIndex, cell: ({ row: { original: p } }) => { const done = p.steps.filter((s) => s.status === "concluida").length; return <div className="min-w-[170px]"><p className="line-clamp-1 text-[13px]">{p.steps[p.currentStepIndex]?.name}</p><div className="mt-1 flex items-center gap-2"><Progress value={(done / p.steps.length) * 100} size="sm" tone={isProcOverdue(p, now) ? "danger" : "brand"} /><span className="text-[11px] tabular-nums text-muted-foreground">{done}/{p.steps.length}</span></div></div>; } },
    { id: "resp", header: "Responsável", accessorFn: (p) => employee.get(p.currentResponsibleId)?.name, cell: ({ row: { original: p } }) => <span className="flex items-center gap-2 whitespace-nowrap"><EmployeeAvatar employee={employee.get(p.currentResponsibleId)} size="xs" />{employee.get(p.currentResponsibleId)?.name.split(" ").slice(0, 2).join(" ")}</span> },
    { id: "origem", header: "Origem", accessorFn: (p) => unit.get(dep(p))?.shortName, cell: (c) => <span className="whitespace-nowrap">{c.getValue() as string}</span> },
    { id: "estado", header: "Estado", accessorFn: (p) => p.status, cell: ({ row: { original: p } }) => <StatusBadge kind="process" status={p.status} /> },
    { id: "prio", header: "Prioridade", accessorFn: (p) => PRIORITY[p.priority].weight, cell: ({ row: { original: p } }) => <PriorityBadge priority={p.priority} /> },
    { id: "valor", header: "Valor", accessorFn: (p) => p.estimatedValue ?? 0, cell: ({ row: { original: p } }) => <span className="whitespace-nowrap tabular-nums text-muted-foreground">{p.estimatedValue ? formatCompactKz(p.estimatedValue) : "—"}</span> },
    { id: "prazo", header: "Prazo", accessorFn: (p) => p.deadline, cell: ({ row: { original: p } }) => <DeadlineBadge deadline={p.deadline} done={!isProcActive(p)} /> },
  ], [f.q, employee, unit, dep, now]);

  const deptOptions = Array.from(new Set(all.map(dep))).map((id) => ({ value: id, label: unit.get(id)?.shortName ?? id }));
  const quick = [{ k: "", l: "Todos" }, { k: "activos", l: "Em curso" }, { k: "atrasados", l: "Atrasados" }, { k: "meus", l: "Comigo" }, { k: "concluidos", l: "Concluídos" }];

  return (
    <div className="space-y-4">
      <PageHeader eyebrow="Processos e actividades" title="Processos" description="Tramitação electrónica com circuitos de aprovação e acompanhamento de prazos por etapa."
        actions={
          <>
            {can(ctx, "relatorios.consultar") && <Button variant="outline" onClick={() => { downloadCsv(list.map((p) => ({ Referência: p.reference, Assunto: p.subject, Tipo: p.type, Estado: PROCESS_STATUS[p.status].label, Etapa: p.steps[p.currentStepIndex]?.name, Responsável: employee.get(p.currentResponsibleId)?.name, Prazo: formatDate(p.deadline) })), "processos"); toast.success("Processos exportados"); }}><FileDown /> Exportar</Button>}
            <Button variant="outline" asChild><Link href="/processos/workflows"><Workflow /> Fluxos</Link></Button>
            {can(ctx, "processos.iniciar") && <Button asChild><Link href="/processos/novo"><FolderPlus /> Novo processo</Link></Button>}
          </>
        } />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricCard label="Em curso" value={all.filter(isProcActive).length} icon={<Workflow />} href="/processos?filtro=activos" />
        <MetricCard label="Atrasados" value={all.filter((p) => isProcOverdue(p, now)).length} tone="danger" icon={<CalendarRange />} href="/processos?filtro=atrasados" />
        <MetricCard label="Concluídos" value={all.filter((p) => p.status === "concluido" || p.status === "arquivado").length} tone="success" icon={<Columns3 />} href="/processos?filtro=concluidos" />
        <MetricCard label="Cumprimento de SLA" value={processCompliance(all, now)} suffix="%" icon={<List />} />
      </div>
      <div className="scrollbar-none -mx-1 flex gap-1 overflow-x-auto px-1">
        {quick.map((q) => <button key={q.k} onClick={() => set("filtro", q.k)} className={cn("whitespace-nowrap rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition", f.filtro === q.k ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground hover:text-foreground")}>{q.l}</button>)}
      </div>
      <Card className="flex flex-wrap items-center gap-2 p-3">
        <SearchInput value={f.q} onChange={(v) => set("q", v)} placeholder="Referência, assunto, tipo…" className="w-full md:w-72" />
        <FilterSelect label="Estado" value={f.estado} onChange={(v) => set("estado", v)} options={Object.entries(PROCESS_STATUS).map(([value, s]) => ({ value, label: s.label }))} />
        <FilterSelect label="Tipo" value={f.tipo} onChange={(v) => set("tipo", v)} options={workflows.map((w) => ({ value: w.id, label: w.processType }))} />
        <FilterSelect label="Origem" value={f.departamento} onChange={(v) => set("departamento", v)} options={deptOptions} />
        <FilterSelect label="Prioridade" value={f.prioridade} onChange={(v) => set("prioridade", v)} options={Object.entries(PRIORITY).map(([value, s]) => ({ value, label: s.label }))} />
        <ClearFilters show={active} onClick={clear} />
        <div className="ml-auto"><ViewToggle<View> value={view} onChange={setView} options={[{ value: "tabela", label: "Tabela", icon: <List /> }, { value: "kanban", label: "Kanban", icon: <Columns3 /> }, { value: "cronograma", label: "Cronograma", icon: <CalendarRange /> }]} /></div>
      </Card>

      {view === "tabela" && <Card className="overflow-hidden"><DataTable data={list} columns={columns} onRowClick={(p) => router.push(`/processos/${p.id}`)} getRowId={(p) => p.id} rowClassName={(p) => (isProcOverdue(p, now) ? "bg-danger-soft/20" : undefined)} /></Card>}

      {view === "kanban" && (
        <div className="scrollbar-thin -mx-4 flex gap-3 overflow-x-auto px-4 pb-3">
          {KANBAN.map((col) => {
            const items = list.filter((p) => col.statuses.includes(p.status));
            return (
              <div key={col.id} className="flex w-72 shrink-0 flex-col rounded-xl border border-border bg-muted/40">
                <div className="flex items-center justify-between px-3 py-2.5"><p className="text-[13px] font-semibold">{col.label}</p><span className="rounded-full bg-card px-2 text-xs tabular-nums text-muted-foreground">{items.length}</span></div>
                <div className="max-h-[620px] space-y-2 overflow-y-auto px-2 pb-2 scrollbar-thin">
                  {items.map((p) => (
                    <Link key={p.id} href={`/processos/${p.id}`} className={cn("block rounded-lg border bg-card p-3 shadow-card transition hover:-translate-y-0.5 hover:shadow-pop", isProcOverdue(p, now) ? "border-danger/40" : "border-border")}>
                      <p className="font-mono text-[11px] text-muted-foreground">{p.reference}</p>
                      <p className="mt-0.5 line-clamp-2 text-[13px] font-medium leading-snug">{p.subject}</p>
                      <p className="mt-1.5 line-clamp-1 text-xs text-muted-foreground">{p.steps[p.currentStepIndex]?.name}</p>
                      <div className="mt-2 flex items-center justify-between"><EmployeeAvatar employee={employee.get(p.currentResponsibleId)} size="xs" /><div className="flex items-center gap-1"><PriorityBadge priority={p.priority} compact /><DeadlineBadge deadline={p.deadline} done={!isProcActive(p)} /></div></div>
                    </Link>
                  ))}
                  {items.length === 0 && <p className="py-6 text-center text-xs text-muted-foreground">Sem processos</p>}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {view === "cronograma" && <ProcessGantt processes={list.slice(0, 30)} />}
    </div>
  );
}

function ProcessGantt({ processes }: { processes: Process[] }) {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth() - 2, 1);
  const end = new Date(now.getFullYear(), now.getMonth() + 2, 0);
  const span = end.getTime() - start.getTime();
  const pct = (d: Date) => Math.min(100, Math.max(0, ((d.getTime() - start.getTime()) / span) * 100));
  const months = Array.from({ length: 4 }, (_, i) => new Date(start.getFullYear(), start.getMonth() + i, 1));
  return (
    <Card className="overflow-x-auto">
      <div className="min-w-[860px]">
        <div className="grid grid-cols-[300px_1fr] border-b border-border text-xs text-muted-foreground">
          <div className="px-4 py-2 font-medium">Processo</div>
          <div className="relative grid grid-cols-4">{months.map((m) => <div key={m.toISOString()} className="border-l border-border px-2 py-2 capitalize">{formatMonthShort(m)}</div>)}</div>
        </div>
        {processes.map((p) => {
          const s = pct(new Date(p.createdAt));
          const e = pct(new Date(p.deadline));
          const late = isProcOverdue(p, now);
          const done = !isProcActive(p);
          return (
            <Link key={p.id} href={`/processos/${p.id}`} className="grid grid-cols-[300px_1fr] border-b border-border text-[13px] hover:bg-muted/40">
              <div className="truncate px-4 py-2.5"><span className="font-mono text-[11px] text-muted-foreground">{p.reference}</span><span className="block truncate">{p.subject}</span></div>
              <div className="relative">
                <div className="absolute inset-y-0 grid w-full grid-cols-4">{months.map((m) => <div key={m.toISOString()} className="border-l border-border/60" />)}</div>
                <div className="absolute inset-y-0 w-px bg-danger/70" style={{ left: `${pct(now)}%` }} />
                <div className={cn("absolute top-1/2 h-5 -translate-y-1/2 rounded-md", done ? "bg-muted-foreground/30" : late ? "bg-danger/70" : "bg-primary/80")} style={{ left: `${s}%`, width: `${Math.max(1.5, e - s)}%` }} title={`${formatDate(p.createdAt)} → ${formatDate(p.deadline)}`} />
              </div>
            </Link>
          );
        })}
        <p className="px-4 py-2 text-xs text-muted-foreground">A linha vermelha vertical indica a data de hoje. Barras vermelhas: processos com prazo ultrapassado.</p>
      </div>
    </Card>
  );
}
