"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { ColumnDef } from "@tanstack/react-table";
import { AlertTriangle, CheckCircle2, Clock, FileDown, Gauge, Info, Scale, TrendingUp, Users } from "lucide-react";
import { GroupedBarChart, TrendLineChart } from "@/components/charts";
import { EmployeeAvatar } from "@/components/common/avatar";
import { ChartCard } from "@/components/common/chart-card";
import { DataTable } from "@/components/common/data-table";
import { FilterSelect } from "@/components/common/filters";
import { MetricCard } from "@/components/common/metric-card";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Progress } from "@/components/ui/misc";
import { useAccess } from "@/hooks/use-access";
import { efficiencyByAdministration, employeeProductivity, monthlyDocumentSeries, workloadByDepartment, type EmployeeProductivity } from "@/lib/metrics";
import { getSubtreeIds } from "@/lib/org";
import { can, canViewPerformanceOf, scopeUnitIds } from "@/lib/permissions";
import { downloadCsv } from "@/lib/utils/download";
import { services } from "@/services";
import { useData } from "@/stores/data-store";
import type { Employee } from "@/types";

type Row = EmployeeProductivity & { e: Employee; unit: string };

export default function ProdutividadePage() {
  const router = useRouter();
  const ctx = useAccess()!;
  const documents = useData((s) => s.documents);
  const processes = useData((s) => s.processes);
  const tasks = useData((s) => s.tasks);
  const employees = useData((s) => s.employees);
  const units = useData((s) => s.units);
  const correspondences = useData((s) => s.correspondences);
  const [dep, setDep] = React.useState("");

  const scope = scopeUnitIds(ctx);
  const inScope = (unitId: string) => scope === "all" || scope.has(unitId);
  const depFilter = dep ? getSubtreeIds(units, dep) : null;
  const sDocs = documents.filter((d) => inScope(d.unitId) && (!depFilter || depFilter.has(d.unitId)));
  const sProcs = processes.filter((p) => inScope(p.originUnitId) && (!depFilter || depFilter.has(p.originUnitId)));
  const sTasks = tasks.filter((t) => inScope(t.unitId) && (!depFilter || depFilter.has(t.unitId)));

  const rows: Row[] = React.useMemo(() => employees
    .filter((e) => e.status !== "inactivo" && canViewPerformanceOf(ctx, e) && (!depFilter || depFilter.has(e.unitId)))
    .map((e) => ({ ...employeeProductivity(e, documents, processes, tasks), e, unit: units.find((u) => u.id === e.unitId)?.shortName ?? "" }))
    .filter((r) => r.assigned + r.tasksAssigned > 0), [employees, ctx, depFilter, documents, processes, tasks, units]);

  const workload = workloadByDepartment(sDocs, sProcs, sTasks, units).filter((w) => w.documentos + w.processos + w.tarefas > 0).slice(0, 12);
  const efficiency = efficiencyByAdministration(sDocs, sProcs, units).filter((x) => x.documentos > 0);
  const monthly = monthlyDocumentSeries(sDocs, correspondences, 12);
  const avg = (k: keyof EmployeeProductivity) => (rows.length ? rows.reduce((a, r) => a + Number(r[k]), 0) / rows.length : 0);
  const deptOptions = units.filter((u) => (u.kind === "departamento" || u.kind === "administracao") && inScope(u.id)).map((u) => ({ value: u.id, label: u.name }));

  const columns = React.useMemo<ColumnDef<Row, unknown>[]>(() => [
    { id: "nome", header: "Colaborador", accessorFn: (r) => r.e.name, cell: ({ row: { original: r } }) => <div className="flex items-center gap-2"><EmployeeAvatar employee={r.e} size="xs" /><div className="min-w-0"><p className="truncate text-[13px] font-medium">{r.e.name}</p><p className="truncate text-[11.5px] text-muted-foreground">{r.unit}</p></div></div> },
    { id: "atr", header: "Atribuídos", accessorKey: "assigned", cell: ({ getValue }) => <span className="tabular-nums">{String(getValue())}</span> },
    { id: "trat", header: "Tratados", accessorKey: "treated", cell: ({ getValue }) => <span className="tabular-nums">{String(getValue())}</span> },
    { id: "pend", header: "Pendentes", accessorKey: "pending", cell: ({ getValue }) => <span className="tabular-nums">{String(getValue())}</span> },
    { id: "atrasos", header: "Atrasados", accessorKey: "overdue", cell: ({ getValue }) => { const v = Number(getValue()); return <span className={v ? "font-medium tabular-nums text-danger" : "tabular-nums"}>{v}</span>; } },
    { id: "tempo", header: "Tempo médio", accessorKey: "avgDays", cell: ({ getValue }) => <span className="whitespace-nowrap tabular-nums">{String(getValue())} d</span> },
    { id: "cump", header: "Cumprimento", accessorKey: "compliance", cell: ({ getValue }) => { const v = Number(getValue()); return <div className="flex w-28 items-center gap-2"><Progress value={v} size="sm" tone={v >= 80 ? "success" : v >= 60 ? "warning" : "danger"} /><span className="w-9 text-right text-xs tabular-nums">{v}%</span></div>; } },
    { id: "tarefas", header: "Tarefas", accessorFn: (r) => r.tasksDone, cell: ({ row: { original: r } }) => <span className="tabular-nums">{r.tasksDone}/{r.tasksAssigned}</span> },
    { id: "compl", header: "Complexidade", accessorKey: "complexity", cell: ({ getValue }) => <span className="tabular-nums">{String(getValue())}</span> },
  ], []);

  const exportCsv = () => {
    downloadCsv(rows.map((r) => ({ Colaborador: r.e.name, Unidade: r.unit, Atribuídos: r.assigned, Tratados: r.treated, Pendentes: r.pending, Atrasados: r.overdue, "Tempo médio (dias)": r.avgDays, "Cumprimento (%)": r.compliance, "Tarefas concluídas": r.tasksDone, "Tarefas atribuídas": r.tasksAssigned, Devolvidos: r.returned, Complexidade: r.complexity })), "produtividade");
    services.administration.logReport("Indicadores de produtividade", "csv");
    toast.success("Indicadores exportados (CSV)");
  };

  return (
    <div className="space-y-4">
      <PageHeader eyebrow="Gestão e controlo" title="Produtividade e eficiência" description="Indicadores de apoio à gestão no âmbito hierárquico do seu perfil." actions={<>
        <FilterSelect label="Unidade" value={dep} onChange={setDep} options={deptOptions} />
        {can(ctx, "exportar") && <Button variant="outline" onClick={exportCsv}><FileDown /> Exportar</Button>}
      </>} />
      <div className="flex items-start gap-2.5 rounded-xl border border-warning/30 bg-warning-soft/40 p-3.5 text-[13px]">
        <Info className="mt-0.5 size-4 shrink-0 text-[#b45309] dark:text-warning" />
        <p><strong>Indicadores de apoio à gestão.</strong> Não constituem avaliação de desempenho definitiva. Devem ser interpretados considerando a complexidade dos assuntos, ausências justificadas, dependências de terceiros e a natureza das funções. Dados fictícios.</p>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <MetricCard label="Colaboradores analisados" value={rows.length} icon={<Users />} />
        <MetricCard label="Cumprimento médio" value={avg("compliance")} suffix="%" icon={<CheckCircle2 />} tone="success" />
        <MetricCard label="Tempo médio de tratamento" value={avg("avgDays")} decimals={1} suffix=" dias" icon={<Clock />} />
        <MetricCard label="Pendências atrasadas" value={rows.reduce((a, r) => a + r.overdue, 0)} icon={<AlertTriangle />} tone="warning" />
        <MetricCard label="Complexidade média" value={avg("complexity")} decimals={1} suffix=" / 5" icon={<Scale />} className="col-span-2 lg:col-span-1" />
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <ChartCard title="Carga de trabalho por departamento" description="Pendentes em aberto" icon={<Gauge />} height={300}>
          <GroupedBarChart data={workload} xKey="name" stacked series={[{ key: "documentos", name: "Documentos", colorIndex: 0 }, { key: "processos", name: "Processos", colorIndex: 1 }, { key: "tarefas", name: "Tarefas", colorIndex: 2 }]} />
        </ChartCard>
        <ChartCard title="Evolução mensal do cumprimento de prazos" description="Percentagem de documentos tratados dentro do prazo" icon={<TrendingUp />} height={300}>
          <TrendLineChart data={monthly} xKey="mes" domain={[0, 100]} formatter={(v) => `${v}%`} series={[{ key: "cumprimento", name: "Cumprimento (%)", colorIndex: 0 }]} />
        </ChartCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {efficiency.map((x) => (
          <Card key={x.id} className="p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{x.name}</p>
            <div className="mt-2 flex items-baseline gap-2"><span className="text-2xl font-semibold tabular-nums">{x.cumprimento}%</span><span className="text-xs text-muted-foreground">cumprimento</span></div>
            <Progress value={x.cumprimento} size="sm" className="mt-2" tone={x.cumprimento >= 80 ? "success" : "warning"} />
            <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs"><div><p className="font-semibold tabular-nums">{x.tempoMedio} d</p><p className="text-muted-foreground">Tempo médio</p></div><div><p className="font-semibold tabular-nums">{x.documentos}</p><p className="text-muted-foreground">Documentos</p></div><div><p className="font-semibold tabular-nums">{x.processos}</p><p className="text-muted-foreground">Processos</p></div></div>
          </Card>
        ))}
      </div>

      <Card className="overflow-hidden">
        <CardHeader title="Indicadores por colaborador" description="Clique numa linha para abrir a ficha. Apenas colaboradores da sua hierarquia." icon={<Users />} action={<Button variant="link" asChild><Link href="/relatorios">Relatórios</Link></Button>} />
        <DataTable data={rows} columns={columns} getRowId={(r) => r.employeeId} onRowClick={(r) => router.push(`/funcionarios/${r.employeeId}`)} initialSorting={[{ id: "atr", desc: true }]} pageSize={10} className="rounded-none border-0 shadow-none" emptyTitle="Sem dados no âmbito seleccionado" />
      </Card>
    </div>
  );
}
