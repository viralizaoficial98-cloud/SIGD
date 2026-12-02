"use client";
import * as React from "react";
import { toast } from "sonner";
import { BarChart3, Building2, CalendarRange, FileDown, FileSignature, FileText, FolderKanban, Mail, Printer, ScrollText, Timer, Users } from "lucide-react";
import { CONTRACT_STATUS, CONTRACT_TYPE, CORRESPONDENCE_STATUS, DOCUMENT_STATUS, PROCESS_STATUS } from "@/config/labels";
import { DOCUMENT_TYPES } from "@/config/document-types";
import { BRAND } from "@/config/brand";
import { GroupedBarChart } from "@/components/charts";
import { BrandLogo } from "@/components/common/brand";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input, NativeSelect } from "@/components/ui/input";
import { useAccess, useCurrentUser } from "@/hooks/use-access";
import { useVisibleContracts, useVisibleCorrespondences, useVisibleDocuments, useVisibleProcesses } from "@/hooks/use-visible";
import { complianceRate, docTreatmentDays, isDocOpen, isDocOverdue, isProcActive, isProcOverdue, workloadByDepartment } from "@/lib/metrics";
import { getDepartmentOf, getSubtreeIds } from "@/lib/org";
import { downloadCsv } from "@/lib/utils/download";
import { addDays, formatDate, formatDateTime, fromInputDate, toInputDate } from "@/lib/utils/dates";
import { formatKz } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import { printArea } from "@/lib/utils/download";
import { services } from "@/services";
import { useData } from "@/stores/data-store";

type Cell = string | number;
interface ReportOutput { columns: string[]; rows: Cell[][]; summary: { label: string; value: string }[]; chart?: { data: Record<string, unknown>[]; xKey: string; series: { key: string; name: string; colorIndex?: number }[] } }
interface ReportDef { id: string; name: string; description: string; icon: React.ReactNode; group: string }

const REPORTS: ReportDef[] = [
  { id: "docs_periodo", name: "Documentos por período", description: "Documentos criados no período, com estado e prazo.", icon: <FileText />, group: "Gestão documental" },
  { id: "docs_atrasados", name: "Documentos atrasados", description: "Documentos em aberto com prazo ultrapassado.", icon: <Timer />, group: "Gestão documental" },
  { id: "docs_tipo", name: "Documentos por tipo", description: "Distribuição por tipo documental e estado.", icon: <ScrollText />, group: "Gestão documental" },
  { id: "corresp", name: "Correspondência recebida e expedida", description: "Registo de entradas e saídas no período.", icon: <Mail />, group: "Gestão documental" },
  { id: "processos", name: "Processos por estado", description: "Processos iniciados no período e respectiva situação.", icon: <FolderKanban />, group: "Processos" },
  { id: "departamentos", name: "Desempenho por departamento", description: "Carga, atrasos e cumprimento de prazos.", icon: <Building2 />, group: "Gestão" },
  { id: "contratos", name: "Contratos e vencimentos", description: "Contratos em vigor, a vencer e expirados.", icon: <FileSignature />, group: "Gestão" },
  { id: "tempo", name: "Tempo médio de tratamento", description: "Tempo de tratamento por tipo de documento.", icon: <BarChart3 />, group: "Gestão" },
];

export default function RelatoriosPage() {
  const ctx = useAccess()!;
  const current = useCurrentUser();
  const units = useData((s) => s.units);
  const docs = useVisibleDocuments();
  const procs = useVisibleProcesses();
  const corr = useVisibleCorrespondences();
  const contracts = useVisibleContracts();
  const tasks = useData((s) => s.tasks);
  const [reportId, setReportId] = React.useState(REPORTS[0].id);
  const [from, setFrom] = React.useState(toInputDate(addDays(new Date(), -90)));
  const [to, setTo] = React.useState(toInputDate(new Date()));
  const [dep, setDep] = React.useState("");
  const report = REPORTS.find((r) => r.id === reportId)!;
  const now = new Date();
  const start = new Date(fromInputDate(from, 0));
  const end = new Date(fromInputDate(to, 23));
  const inPeriod = (d: string) => { const x = new Date(d); return x >= start && x <= end; };
  const scope = dep ? getSubtreeIds(units, dep) : null;
  const inDep = (unitId: string) => !scope || scope.has(unitId);
  const uname = (id: string) => units.find((u) => u.id === id)?.shortName ?? "—";
  const dname = (id: string) => getDepartmentOf(units, id)?.shortName ?? uname(id);

  const out: ReportOutput = React.useMemo(() => {
    const D = docs.filter((d) => inDep(d.unitId));
    switch (reportId) {
      case "docs_periodo": {
        const rows = D.filter((d) => inPeriod(d.createdAt));
        const byStatus = Object.entries(DOCUMENT_STATUS).map(([k, s]) => ({ estado: s.label, total: rows.filter((d) => d.status === k).length })).filter((x) => x.total);
        return { columns: ["Referência", "Título", "Tipo", "Unidade", "Data", "Prazo", "Estado"], rows: rows.map((d) => [d.reference, d.title, DOCUMENT_TYPES[d.typeId].name, dname(d.unitId), formatDate(d.createdAt), formatDate(d.deadline), DOCUMENT_STATUS[d.status].label]), summary: [{ label: "Total no período", value: String(rows.length) }, { label: "Em aberto", value: String(rows.filter(isDocOpen).length) }, { label: "Cumprimento de prazos", value: `${Math.round(complianceRate(rows))}%` }], chart: { data: byStatus, xKey: "estado", series: [{ key: "total", name: "Documentos" }] } };
      }
      case "docs_atrasados": {
        const rows = D.filter((d) => isDocOverdue(d, now)).sort((a, b) => (a.deadline ?? "").localeCompare(b.deadline ?? ""));
        const days = (d: string | null) => (d ? Math.floor((now.getTime() - new Date(d).getTime()) / 86400000) : 0);
        return { columns: ["Referência", "Título", "Unidade", "Prazo", "Dias de atraso", "Estado"], rows: rows.map((d) => [d.reference, d.title, dname(d.unitId), formatDate(d.deadline), days(d.deadline), DOCUMENT_STATUS[d.status].label]), summary: [{ label: "Documentos atrasados", value: String(rows.length) }, { label: "Atraso médio", value: `${rows.length ? Math.round(rows.reduce((a, d) => a + days(d.deadline), 0) / rows.length) : 0} dias` }] };
      }
      case "docs_tipo": {
        const rows = D.filter((d) => inPeriod(d.createdAt));
        const types = Object.values(DOCUMENT_TYPES).map((t) => { const r = rows.filter((d) => d.typeId === t.id); return { tipo: t.name, total: r.length, abertos: r.filter(isDocOpen).length, concluidos: r.length - r.filter(isDocOpen).length }; }).filter((x) => x.total);
        return { columns: ["Tipo", "Total", "Em aberto", "Tratados"], rows: types.map((t) => [t.tipo, t.total, t.abertos, t.concluidos]), summary: [{ label: "Tipos com movimento", value: String(types.length) }, { label: "Total", value: String(rows.length) }], chart: { data: types.slice(0, 10), xKey: "tipo", series: [{ key: "abertos", name: "Em aberto", colorIndex: 1 }, { key: "concluidos", name: "Tratados", colorIndex: 0 }] } };
      }
      case "corresp": {
        const rows = corr.filter((c) => inDep(c.unitId) && inPeriod(c.date));
        return { columns: ["Referência", "Sentido", "Remetente / destinatário", "Assunto", "Data", "Unidade", "Estado"], rows: rows.map((c) => [c.reference, c.direction === "recebida" ? "Entrada" : "Saída", c.direction === "recebida" ? c.sender : c.recipient, c.subject, formatDate(c.date), dname(c.unitId), CORRESPONDENCE_STATUS[c.status].label]), summary: [{ label: "Recebidas", value: String(rows.filter((c) => c.direction === "recebida").length) }, { label: "Expedidas", value: String(rows.filter((c) => c.direction === "expedida").length) }] };
      }
      case "processos": {
        const rows = procs.filter((p) => inDep(p.originUnitId) && inPeriod(p.createdAt));
        const byStatus = Object.entries(PROCESS_STATUS).map(([k, s]) => ({ estado: s.label, total: rows.filter((p) => p.status === k).length })).filter((x) => x.total);
        return { columns: ["Número", "Assunto", "Tipo", "Origem", "Início", "Prazo", "Estado"], rows: rows.map((p) => [p.reference, p.subject, p.type, dname(p.originUnitId), formatDate(p.createdAt), formatDate(p.deadline), PROCESS_STATUS[p.status].label]), summary: [{ label: "Processos", value: String(rows.length) }, { label: "Activos", value: String(rows.filter(isProcActive).length) }, { label: "Atrasados", value: String(rows.filter((p) => isProcOverdue(p, now)).length) }], chart: { data: byStatus, xKey: "estado", series: [{ key: "total", name: "Processos" }] } };
      }
      case "departamentos": {
        const w = workloadByDepartment(D, procs.filter((p) => inDep(p.originUnitId)), tasks.filter((t) => inDep(t.unitId)), units).filter((x) => x.documentos + x.processos + x.tarefas > 0);
        return { columns: ["Departamento", "Documentos em aberto", "Processos activos", "Tarefas pendentes", "Atrasados", "Cumprimento (%)"], rows: w.map((x) => [x.name, x.documentos, x.processos, x.tarefas, x.atrasados, x.cumprimento]), summary: [{ label: "Departamentos", value: String(w.length) }, { label: "Total atrasados", value: String(w.reduce((a, x) => a + x.atrasados, 0)) }], chart: { data: w.slice(0, 10), xKey: "name", series: [{ key: "documentos", name: "Documentos", colorIndex: 0 }, { key: "atrasados", name: "Atrasados", colorIndex: 1 }] } };
      }
      case "contratos": {
        const rows = contracts.filter((c) => inDep(c.unitId));
        return { columns: ["Número", "Entidade", "Tipo", "Início", "Fim", "Valor", "Estado"], rows: rows.map((c) => [c.number, c.entity, CONTRACT_TYPE[c.type], formatDate(c.startDate), formatDate(c.endDate), formatKz(c.value), CONTRACT_STATUS[c.status].label]), summary: [{ label: "Contratos", value: String(rows.length) }, { label: "Activos", value: String(rows.filter((c) => c.status === "activo").length) }, { label: "Valor em vigor (fictício)", value: formatKz(rows.filter((c) => c.status === "activo").reduce((a, c) => a + c.value, 0)) }] };
      }
      default: {
        const rows = D.filter((d) => inPeriod(d.createdAt));
        const t = Object.values(DOCUMENT_TYPES).map((ty) => { const ds = rows.filter((d) => d.typeId === ty.id).map(docTreatmentDays).filter((x): x is number => x !== null); return { tipo: ty.name, n: ds.length, media: ds.length ? Number((ds.reduce((a, b) => a + b, 0) / ds.length).toFixed(1)) : 0 }; }).filter((x) => x.n);
        return { columns: ["Tipo", "Documentos tratados", "Tempo médio (dias)"], rows: t.map((x) => [x.tipo, x.n, x.media]), summary: [{ label: "Tipos analisados", value: String(t.length) }], chart: { data: t, xKey: "tipo", series: [{ key: "media", name: "Tempo médio (dias)" }] } };
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reportId, docs, procs, corr, contracts, tasks, units, from, to, dep]);

  const csv = () => {
    downloadCsv(out.rows.map((r) => Object.fromEntries(out.columns.map((c, i) => [c, r[i]]))), report.name.toLowerCase().replace(/\s+/g, "-"));
    services.administration.logReport(report.name, "csv");
    toast.success("Relatório exportado (CSV)");
  };
  const print = (fmt: "pdf" | "impressao") => {
    services.administration.logReport(report.name, fmt);
    if (fmt === "pdf") toast.info("Seleccione «Guardar como PDF» na janela de impressão.");
    printArea();
  };
  const deptOptions = units.filter((u) => u.kind === "departamento" || u.kind === "administracao" || u.kind === "gabinete");
  const groups = Array.from(new Set(REPORTS.map((r) => r.group)));

  return (
    <div className="space-y-4">
      <PageHeader eyebrow="Gestão e controlo" title="Relatórios" description="Relatórios de gestão gerados a partir dos dados de demonstração acessíveis ao seu perfil." />
      <div className="grid gap-4 xl:grid-cols-[300px_minmax(0,1fr)]">
        <Card className="h-fit p-2" data-print-hide>
          {groups.map((g) => (
            <div key={g} className="mb-2">
              <p className="px-2 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{g}</p>
              {REPORTS.filter((r) => r.group === g).map((r) => (
                <button key={r.id} onClick={() => setReportId(r.id)} className={cn("flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left transition [&_svg]:size-4", r.id === reportId ? "bg-accent text-accent-foreground" : "hover:bg-muted")}>
                  <span className="mt-0.5 text-primary">{r.icon}</span>
                  <span className="min-w-0"><span className="block text-[13.5px] font-medium">{r.name}</span><span className="block text-xs text-muted-foreground">{r.description}</span></span>
                </button>
              ))}
            </div>
          ))}
        </Card>

        <div className="min-w-0 space-y-4">
          <Card className="flex flex-wrap items-end gap-3 p-3" data-print-hide>
            <Field label="De" htmlFor="rp-from"><Input id="rp-from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="w-40" /></Field>
            <Field label="Até" htmlFor="rp-to"><Input id="rp-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} className="w-40" /></Field>
            <Field label="Unidade" htmlFor="rp-dep"><NativeSelect id="rp-dep" value={dep} onChange={(e) => setDep(e.target.value)} className="w-56"><option value="">Todas as unidades</option>{deptOptions.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</NativeSelect></Field>
            <div className="ml-auto flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => print("impressao")}><Printer /> Imprimir</Button>
              <Button variant="outline" onClick={() => print("pdf")}><FileDown /> PDF</Button>
              <Button onClick={csv} disabled={!out.rows.length}><FileDown /> CSV</Button>
            </div>
          </Card>

          <Card className="p-6" data-print-root>
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
              <BrandLogo height={36} />
              <div className="text-right text-xs text-muted-foreground"><p className="font-medium text-foreground">{BRAND.company}</p><p>Emitido em {formatDateTime(now)}</p><p>Por: {current?.employee.name} ({ctx.role.shortName})</p></div>
            </div>
            <div className="mt-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-primary">Relatório de gestão</p>
              <h2 className="text-lg font-semibold">{report.name}</h2>
              <p className="flex flex-wrap items-center gap-x-3 text-[13px] text-muted-foreground"><span className="inline-flex items-center gap-1"><CalendarRange className="size-3.5" />{formatDate(start)} a {formatDate(end)}</span><span className="inline-flex items-center gap-1"><Users className="size-3.5" />{dep ? units.find((u) => u.id === dep)?.name : "Todas as unidades acessíveis"}</span></p>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {out.summary.map((s) => <div key={s.label} className="rounded-lg border border-border p-3"><p className="text-xs text-muted-foreground">{s.label}</p><p className="text-lg font-semibold tabular-nums">{s.value}</p></div>)}
            </div>
            {out.chart && out.chart.data.length > 0 && <div className="mt-4 h-[260px]"><GroupedBarChart data={out.chart.data} xKey={out.chart.xKey} series={out.chart.series} /></div>}
            <div className="mt-4 overflow-x-auto scrollbar-thin">
              <table className="w-full min-w-[640px] border-collapse text-[12.5px]">
                <thead><tr className="border-b border-border bg-muted/50">{out.columns.map((c) => <th key={c} className="px-2.5 py-2 text-left font-semibold">{c}</th>)}</tr></thead>
                <tbody>
                  {out.rows.slice(0, 200).map((r, i) => <tr key={i} className="border-b border-border/70">{r.map((v, j) => <td key={j} className={cn("px-2.5 py-1.5", typeof v === "number" && "tabular-nums")}>{v}</td>)}</tr>)}
                  {out.rows.length === 0 && <tr><td colSpan={out.columns.length} className="py-8 text-center text-muted-foreground">Sem registos para os critérios seleccionados.</td></tr>}
                </tbody>
              </table>
              {out.rows.length > 200 && <p className="mt-2 text-xs text-muted-foreground">Pré-visualização limitada a 200 linhas. A exportação CSV inclui as {out.rows.length} linhas.</p>}
            </div>
            <p className="mt-6 border-t border-border pt-3 text-[11px] text-muted-foreground">Relatório gerado pelo protótipo {BRAND.platform} com dados fictícios. Sem validade institucional. Indicadores de apoio à gestão.</p>
          </Card>
        </div>
      </div>
    </div>
  );
}
