"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useShallow } from "zustand/react/shallow";
import {
  Activity, AlarmClock, Archive, BarChart3, CheckSquare, Clock, FilePlus2, FileSignature, FileText, FolderKanban, FolderOpen, Gauge, Inbox, KeyRound,
  ListChecks, Mail, Send, ShieldAlert, ShieldCheck, Stamp, Timer, TrendingUp, UserCog, Users, Workflow,
} from "lucide-react";
import { ROLES } from "@/config/roles";
import { PROCESS_STATUS } from "@/config/labels";
import { useChartColors, ChartCard } from "@/components/common/chart-card";
import { FadeIn, Stagger, StaggerItem } from "@/components/common/motion";
import { MetricCard } from "@/components/common/metric-card";
import { DonutChart, GroupedBarChart, TrendAreaChart, TrendLineChart } from "@/components/charts";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useAccess } from "@/hooks/use-access";
import { useMyInbox, useMyPendingApprovals, useVisibleContracts, useVisibleCorrespondences, useVisibleDocuments, useVisibleMeetings, useVisibleProcesses, useLookups } from "@/hooks/use-visible";
import { getSubtreeIds } from "@/lib/org";
import { scopeUnitIds } from "@/lib/permissions";
import {
  complianceRate, contractsExpiring, efficiencyByAdministration, executiveKpis, isDocOpen, isDocOverdue, isProcActive, isProcOverdue,
  isTaskOverdue, monthlyDocumentSeries, weeklyActivity, workloadByDepartment, byDepartment,
} from "@/lib/metrics";
import { formatLongDate, formatRelative, greeting } from "@/lib/utils/dates";

import { cn } from "@/lib/utils/cn";
import { useData } from "@/stores/data-store";

import { ActivityFeed, AgendaCard, AlertsCard, ApprovalQueue, ContractsExpiringCard, DelayedDepartmentsCard, DocumentListCard, ProcessListCard, TaskListCard, type AlertItem } from "./widgets";
import type { Document } from "@/types";

const PRIORITY_WEIGHT = { urgente: 4, alta: 3, normal: 2, baixa: 1 } as const;
const byPriority = (a: Document, b: Document) => PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority] || (a.deadline ?? "9").localeCompare(b.deadline ?? "9");

function salutation(roleId: string, name: string) {
  if (roleId === "pca") return "Presidente";
  return name.split(" ")[0];
}

/* -------------------------------------------------------------------------- */
/* Cartão institucional de boas-vindas                                        */
/* -------------------------------------------------------------------------- */
function HeroCard({ title, summary, actions, stats }: { title: string; summary: React.ReactNode; actions: { label: string; href: string; icon: React.ReactNode }[]; stats?: { label: string; value: React.ReactNode }[] }) {
  return (
    <FadeIn>
      <section className="relative overflow-hidden rounded-2xl bg-[linear-gradient(135deg,#0B4F31_0%,#106D42_48%,#168B55_100%)] p-5 text-white shadow-pop sm:p-7 dark:bg-[linear-gradient(135deg,#0a2e1e_0%,#0d4a2e_55%,#136b43_100%)]">
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-dots opacity-[0.12]" />
        <div aria-hidden className="pointer-events-none absolute -right-16 -top-24 size-72 rounded-full bg-white/10 blur-2xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-28 right-40 size-64 rounded-full bg-[#8fd0a6]/20 blur-3xl" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-medium uppercase tracking-[0.14em] text-white/70">{formatLongDate(new Date())}</p>
            <h1 className="mt-1.5 text-2xl font-semibold tracking-tight sm:text-[30px]">{title}</h1>
            <div className="mt-2 text-[14.5px] leading-relaxed text-white/85">{summary}</div>
            <div className="mt-5 flex flex-wrap gap-2">
              {actions.map((a) => (
                <Button key={a.href} asChild size="sm" variant="secondary" className="border-white/20 bg-white/12 text-white backdrop-blur hover:bg-white/20 [&_svg]:text-white">
                  <Link href={a.href}>{a.icon}{a.label}</Link>
                </Button>
              ))}
            </div>
          </div>
          {stats && (
            <div className="grid grid-cols-3 gap-2 sm:gap-3 lg:w-[380px]">
              {stats.map((s) => (
                <div key={s.label} className="rounded-xl border border-white/15 bg-white/10 px-3 py-2.5 backdrop-blur">
                  <p className="text-xl font-semibold tabular-nums sm:text-2xl">{s.value}</p>
                  <p className="text-[11px] leading-tight text-white/75">{s.label}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </FadeIn>
  );
}

function useScopeData() {
  const ctx = useAccess();
  const docs = useVisibleDocuments();
  const processes = useVisibleProcesses();
  const contracts = useVisibleContracts();
  const correspondences = useVisibleCorrespondences();
  const meetings = useVisibleMeetings();
  const approvals = useMyPendingApprovals();
  const { units, tasks, auditLogs, employees } = useData(useShallow((s) => ({ units: s.units, tasks: s.tasks, auditLogs: s.auditLogs, employees: s.employees })));
  return { ctx: ctx!, docs, processes, contracts, correspondences, meetings, approvals, units, tasks, auditLogs, employees };
}

/* -------------------------------------------------------------------------- */
/* Dashboard executivo — PCA, Administradores, Auditor                         */
/* -------------------------------------------------------------------------- */
export function ExecutiveDashboard() {
  const { ctx, docs, processes, contracts, correspondences, meetings, approvals, units, tasks, auditLogs } = useScopeData();
  const c = useChartColors();
  const now = React.useMemo(() => new Date(), []);
  const isPca = ctx.role.id === "pca";
  const scope = React.useMemo(() => { const s = scopeUnitIds(ctx); return s === "all" ? null : s; }, [ctx]);
  const scopedUnits = React.useMemo(() => (scope ? units.filter((u) => scope.has(u.id)) : units), [scope, units]);
  const scopedTasks = React.useMemo(() => (scope ? tasks.filter((t) => scope.has(t.unitId)) : tasks), [scope, tasks]);

  const k = React.useMemo(() => executiveKpis({ documents: docs, processes, correspondences, contracts, pendingApprovals: approvals.length, now }), [docs, processes, correspondences, contracts, approvals.length, now]);
  const monthly = React.useMemo(() => monthlyDocumentSeries(docs, correspondences, 12, now), [docs, correspondences, now]);
  const perDept = React.useMemo(() => byDepartment(docs, (d) => d.unitId, units).slice(0, 8).map((x) => ({ name: x.name, documentos: x.value, id: x.id })), [docs, units]);
  const procStatus = React.useMemo(() => {
    const m = new Map<string, number>();
    processes.forEach((p) => m.set(PROCESS_STATUS[p.status].label, (m.get(PROCESS_STATUS[p.status].label) ?? 0) + 1));
    return Array.from(m, ([name, value]) => ({ name, value }));
  }, [processes]);
  const efficiency = React.useMemo(() => efficiencyByAdministration(docs, processes, units), [docs, processes, units]);
  const weekly = React.useMemo(() => weeklyActivity(docs, now), [docs, now]);
  const workload = React.useMemo(() => workloadByDepartment(docs, processes, scopedTasks, scopedUnits, now), [docs, processes, scopedTasks, scopedUnits, now]);
  const priorityDocs = React.useMemo(() => docs.filter(isDocOpen).sort(byPriority), [docs]);
  const critical = React.useMemo(() => processes.filter((p) => isProcActive(p) && (isProcOverdue(p, now) || p.priority === "urgente")).sort((a, b) => a.deadline.localeCompare(b.deadline)), [processes, now]);
  const expiring = React.useMemo(() => contractsExpiring(contracts, 30, now), [contracts, now]);
  const logs = React.useMemo(() => [...auditLogs].filter((l) => l.result === "sucesso" && l.action !== "entrada" && l.action !== "consulta" && (!scope || scope.has(l.unitId))).sort((a, b) => b.at.localeCompare(a.at)), [auditLogs, scope]);

  const alerts: AlertItem[] = [
    ...(k.overdueDocuments ? [{ id: "a1", tone: "danger" as const, title: `${k.overdueDocuments} documentos com prazo ultrapassado`, text: "Requerem tratamento imediato pelos responsáveis.", href: "/documentos?filtro=atrasados" }] : []),
    ...(critical.filter((p) => isProcOverdue(p, now)).length ? [{ id: "a2", tone: "danger" as const, title: `${critical.filter((p) => isProcOverdue(p, now)).length} processos atrasados`, text: "Etapas fora do SLA definido no fluxo.", href: "/processos?filtro=atrasados" }] : []),
    ...(expiring.length ? [{ id: "a3", tone: "warning" as const, title: `${expiring.length} contratos terminam nos próximos 30 dias`, text: expiring.slice(0, 2).map((x) => x.entity).join(", "), href: "/contratos?filtro=a_vencer" }] : []),
    ...(approvals.filter((a) => a.dueAt && new Date(a.dueAt) < now).length ? [{ id: "a4", tone: "warning" as const, title: `${approvals.filter((a) => a.dueAt && new Date(a.dueAt) < now).length} aprovações fora do prazo`, text: "Decisões pendentes na sua caixa.", href: "/aprovacoes" }] : []),
    { id: "a5", tone: "info" as const, title: "Relatório executivo mensal disponível", text: "Consolidado de produtividade por departamento.", href: "/relatorios" },
  ];

  const scopeLabel = isPca ? "toda a organização" : ctx.role.id === "admin_af" ? "a Administração e Finanças" : ctx.role.id === "admin_op" ? "a Área Operativa" : "o seu âmbito de acesso";
  const name = salutation(ctx.role.id, ctx.employee.name);
  const prevM = monthly.length > 1 ? monthly[monthly.length - 2].criados : 0;
  const cmpLast = prevM ? ((monthly[monthly.length - 1].criados - prevM) / prevM) * 100 : 0;

  return (
    <div className="space-y-5">
      <HeroCard
        title={`${greeting()}, ${name}.`}
        summary={<>Tem <strong className="text-white">{approvals.length} documentos</strong> a aguardar a sua decisão, <strong className="text-white">{k.overdueDocuments} documentos em atraso</strong> e <strong className="text-white">{k.expiringContracts} contratos</strong> a vencer nos próximos 30 dias — visão de {scopeLabel}.</>}
        actions={[
          ...(ctx.role.permissions.includes("aprovar") ? [{ label: "Rever aprovações", href: "/aprovacoes", icon: <CheckSquare /> }] : []),
          { label: "Processos críticos", href: "/processos?filtro=atrasados", icon: <FolderKanban /> },
          { label: "Relatórios", href: "/relatorios", icon: <BarChart3 /> },
        ]}
        stats={[{ label: "Cumprimento de prazos", value: `${Math.round(k.complianceRate)}%` }, { label: "Tempo médio (dias)", value: k.avgTreatmentDays.toFixed(1).replace(".", ",") }, { label: "Processos activos", value: k.activeProcesses }]}
      />

      <Stagger className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        <StaggerItem><MetricCard label="Total de documentos" value={k.totalDocuments} icon={<FileText />} href="/documentos" trend={{ value: cmpLast }} hint="vs. mês anterior" /></StaggerItem>
        <StaggerItem><MetricCard label="Documentos recebidos" value={k.received} icon={<Inbox />} href="/correspondencias/recebidas" hint="correspondência de entrada" /></StaggerItem>
        <StaggerItem><MetricCard label="Documentos expedidos" value={k.expedited} icon={<Send />} href="/correspondencias/expedidas" hint="correspondência de saída" /></StaggerItem>
        <StaggerItem><MetricCard label="Processos em curso" value={k.activeProcesses} icon={<FolderKanban />} href="/processos?filtro=activos" /></StaggerItem>
        <StaggerItem><MetricCard label="Processos concluídos" value={k.completedProcesses} icon={<ShieldCheck />} tone="success" href="/processos?filtro=concluidos" /></StaggerItem>
        <StaggerItem><MetricCard label="Pendentes de aprovação" value={k.pendingApprovals} icon={<CheckSquare />} tone="warning" href="/aprovacoes" hint="a aguardar a sua decisão" /></StaggerItem>
        <StaggerItem><MetricCard label="Documentos atrasados" value={k.overdueDocuments} icon={<AlarmClock />} tone="danger" href="/documentos?filtro=atrasados" /></StaggerItem>
        <StaggerItem><MetricCard label="Contratos a vencer" value={k.expiringContracts} icon={<FileSignature />} tone="warning" href="/contratos?filtro=a_vencer" hint="próximos 30 dias" /></StaggerItem>
        <StaggerItem><MetricCard label="Tempo médio de tratamento" value={k.avgTreatmentDays} decimals={1} suffix=" dias" icon={<Timer />} href="/produtividade" /></StaggerItem>
        <StaggerItem><MetricCard label="Taxa de cumprimento" value={k.complianceRate} decimals={0} suffix="%" icon={<Gauge />} tone="success" href="/produtividade" /></StaggerItem>
      </Stagger>

      <div className="grid gap-4 xl:grid-cols-3">
        <ChartCard className="xl:col-span-2" title="Evolução mensal de documentos" description="Criados e tratados nos últimos 12 meses" icon={<TrendingUp />} height={280}>
          <TrendAreaChart data={monthly} xKey="mes" series={[{ key: "criados", name: "Criados" }, { key: "tratados", name: "Tratados" }]} />
        </ChartCard>
        <ChartCard title="Processos por estado" description="Distribuição actual" icon={<FolderKanban />} height={280}>
          <DonutChart data={procStatus} centerLabel="processos" />
        </ChartCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        <ChartCard title="Documentos por departamento" description="Volume total por unidade de origem" icon={<BarChart3 />} height={300}>
          <GroupedBarChart data={perDept} xKey="name" layout="vertical" series={[{ key: "documentos", name: "Documentos" }]} />
        </ChartCard>
        <ChartCard title="Recebidos vs. expedidos" description="Correspondência — últimos 6 meses" icon={<Mail />} height={300}>
          <GroupedBarChart data={monthly.slice(-6)} xKey="mes" series={[{ key: "recebidos", name: "Recebidos" }, { key: "expedidos", name: "Expedidos" }]} />
        </ChartCard>
        <ChartCard title="Cumprimento de prazos" description="% de documentos tratados dentro do prazo" icon={<Gauge />} height={300} className="lg:col-span-2 xl:col-span-1">
          <TrendLineChart data={monthly} xKey="mes" domain={[0, 100]} series={[{ key: "cumprimento", name: "Cumprimento" }]} formatter={(v) => `${v}%`} />
        </ChartCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        <ChartCard title="Tempo médio de tratamento" description="Dias entre registo e conclusão" icon={<Clock />} height={260}>
          <TrendLineChart data={monthly} xKey="mes" series={[{ key: "tempoMedio", name: "Tempo médio", colorIndex: 1 }]} formatter={(v) => `${String(v).replace(".", ",")} dias`} />
        </ChartCard>
        <ChartCard title="Eficiência por administração" description="Taxa de cumprimento (%)" icon={<Activity />} height={260}>
          <GroupedBarChart data={efficiency} xKey="name" series={[{ key: "cumprimento", name: "Cumprimento" }]} formatter={(v) => `${v}%`} />
        </ChartCard>
        <ChartCard title="Actividade semanal" description="Documentos criados e movimentações" icon={<BarChart3 />} height={260} className="lg:col-span-2 xl:col-span-1">
          <GroupedBarChart data={weekly} xKey="dia" series={[{ key: "criados", name: "Criados" }, { key: "movimentos", name: "Movimentações" }]} />
        </ChartCard>
      </div>

      <ChartCard title="Carga de trabalho por departamento" description="Documentos em aberto, processos activos e tarefas pendentes" icon={<Users />} height={300}>
        <GroupedBarChart data={workload.slice(0, 10)} xKey="name" stacked series={[{ key: "documentos", name: "Documentos" }, { key: "processos", name: "Processos" }, { key: "tarefas", name: "Tarefas" }]} />
      </ChartCard>

      <div className="grid gap-4 xl:grid-cols-3">
        <ApprovalQueue approvals={approvals} className="xl:col-span-2" />
        <AlertsCard alerts={alerts} />
      </div>
      <div className="grid gap-4 xl:grid-cols-3">
        <DocumentListCard docs={priorityDocs} title="Documentos prioritários" description="Urgentes e de alta prioridade em aberto" href="/documentos?prioridade=urgente" />
        <ProcessListCard processes={critical} title="Processos críticos" description="Atrasados ou urgentes" />
        <ContractsExpiringCard contracts={expiring} />
      </div>
      <div className="grid gap-4 xl:grid-cols-3">
        <ActivityFeed logs={logs} />
        <AgendaCard meetings={meetings} />
        <DelayedDepartmentsCard rows={workload} />
      </div>
      <p className="text-center text-[11px] text-muted-foreground" style={{ color: c.axis }}>Indicadores calculados a partir de dados fictícios de demonstração. Os indicadores de desempenho são instrumentos de apoio à gestão.</p>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Dashboard de chefia / secretariado / funcionário                           */
/* -------------------------------------------------------------------------- */
export function OperationalDashboard() {
  const { ctx, docs, processes, meetings, approvals, units, tasks, correspondences } = useScopeData();
  const inbox = useMyInbox();
  const protocols = useData((s) => s.protocols);
  const now = React.useMemo(() => new Date(), []);
  const me = ctx.employee.id;
  const role = ctx.role.id;
  const isChief = role === "chefe_dep" || role === "chefe_sec";
  const isSec = role === "secretariado";
  const unitIds = React.useMemo(() => new Set(getSubtreeIds(units, ctx.employee.unitId)), [units, ctx.employee.unitId]);
  const unit = units.find((u) => u.id === ctx.employee.unitId);

  const toTreat = inbox.filter((i) => i.state === "a_tratar");
  const myTasks = tasks.filter((t) => (isChief ? unitIds.has(t.unitId) : t.assigneeId === me) && t.status !== "concluido").sort((a, b) => a.deadline.localeCompare(b.deadline));
  const areaDocs = docs.filter((d) => (isChief ? unitIds.has(d.unitId) || unitIds.has(d.sectionId ?? "") : d.responsibleId === me || d.authorId === me));
  const open = areaDocs.filter(isDocOpen);
  const overdue = areaDocs.filter((d) => isDocOverdue(d, now));
  const drafts = docs.filter((d) => d.authorId === me && d.status === "rascunho");
  const myProcs = processes.filter((p) => isProcActive(p) && (p.currentResponsibleId === me || (isChief && unitIds.has(p.originUnitId))));
  const monthly = React.useMemo(() => monthlyDocumentSeries(areaDocs, correspondences, 6, now), [areaDocs, correspondences, now]);
  const todayProtocols = protocols.filter((p) => new Date(p.registeredAt).toDateString() === now.toDateString());
  const undistributed = protocols.filter((p) => p.direction === "entrada" && !p.distributed);

  const title = `${greeting()}, ${salutation(role, ctx.employee.name)}.`;
  const summary = isSec ? (
    <>Hoje foram registados <strong className="text-white">{todayProtocols.length} protocolos</strong>; existem <strong className="text-white">{undistributed.length} entradas por distribuir</strong> e {toTreat.length} itens na sua caixa.</>
  ) : isChief ? (
    <>O {unit?.shortName ?? "seu departamento"} tem <strong className="text-white">{open.length} documentos em aberto</strong>, <strong className="text-white">{overdue.length} em atraso</strong> e {approvals.length} aprovações a aguardar a sua decisão.</>
  ) : (
    <>Tem <strong className="text-white">{toTreat.length} itens por tratar</strong> na caixa de entrada, <strong className="text-white">{myTasks.length} tarefas</strong> em aberto e {drafts.length} rascunhos por concluir.</>
  );

  const actions = isSec
    ? [{ label: "Registar entrada", href: "/protocolo/entrada", icon: <Stamp /> }, { label: "Registar saída", href: "/protocolo/saida", icon: <Send /> }, { label: "Correspondência", href: "/correspondencias", icon: <Mail /> }]
    : [{ label: "Novo documento", href: "/documentos/novo", icon: <FilePlus2 /> }, { label: "Caixa de entrada", href: "/caixa-de-entrada", icon: <Inbox /> }, { label: isChief ? "Equipa e produtividade" : "As minhas tarefas", href: isChief ? "/produtividade" : "/tarefas", icon: isChief ? <Users /> : <ListChecks /> }];

  const workload = workloadByDepartment(docs, processes, tasks, units.filter((u) => unitIds.has(u.id) || u.id === ctx.employee.unitId), now);
  const team = units.filter((u) => u.parentId === ctx.employee.unitId);
  const teamData = team.map((u) => {
    const ids = new Set(getSubtreeIds(units, u.id));
    const dd = docs.filter((d) => ids.has(d.unitId) || ids.has(d.sectionId ?? ""));
    return { name: u.shortName, abertos: dd.filter(isDocOpen).length, atrasados: dd.filter((d) => isDocOverdue(d, now)).length };
  });

  return (
    <div className="space-y-5">
      <HeroCard title={title} summary={summary} actions={actions} stats={isSec ? [{ label: "Protocolos hoje", value: todayProtocols.length }, { label: "Por distribuir", value: undistributed.length }, { label: "Total entradas", value: protocols.filter((p) => p.direction === "entrada").length }] : [{ label: "Por tratar", value: toTreat.length }, { label: "Em atraso", value: overdue.length }, { label: "Cumprimento", value: `${Math.round(complianceRate(areaDocs))}%` }]} />

      <Stagger className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <StaggerItem><MetricCard label="Caixa de entrada" value={toTreat.length} icon={<Inbox />} href="/caixa-de-entrada" hint="itens a tratar" /></StaggerItem>
        <StaggerItem><MetricCard label={isChief ? "Documentos do departamento" : "Os meus documentos"} value={areaDocs.length} icon={<FileText />} href="/documentos" /></StaggerItem>
        <StaggerItem><MetricCard label="Em atraso" value={overdue.length} icon={<AlarmClock />} tone="danger" href="/documentos?filtro=atrasados" /></StaggerItem>
        <StaggerItem><MetricCard label="Processos em curso" value={myProcs.length} icon={<FolderKanban />} href="/processos" /></StaggerItem>
        <StaggerItem><MetricCard label="Tarefas em aberto" value={myTasks.length} icon={<ListChecks />} tone={myTasks.some((t) => isTaskOverdue(t, now)) ? "warning" : "default"} href="/tarefas" /></StaggerItem>
        {ctx.role.permissions.includes("aprovar") ? (
          <StaggerItem><MetricCard label="Aprovações" value={approvals.length} icon={<CheckSquare />} tone="warning" href="/aprovacoes" /></StaggerItem>
        ) : (
          <StaggerItem><MetricCard label="Rascunhos" value={drafts.length} icon={<FilePlus2 />} href="/documentos?estado=rascunho" /></StaggerItem>
        )}
      </Stagger>

      <div className="grid gap-4 xl:grid-cols-3">
        <InboxCard className="xl:col-span-2" />
        {ctx.role.permissions.includes("aprovar") ? <ApprovalQueue approvals={approvals} limit={4} /> : <TaskListCard tasks={myTasks} title="As minhas tarefas" />}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard title={isChief ? "Actividade do departamento" : "A minha actividade"} description="Documentos criados e tratados — últimos 6 meses" icon={<TrendingUp />} height={260}>
          <TrendAreaChart data={monthly} xKey="mes" series={[{ key: "criados", name: "Criados" }, { key: "tratados", name: "Tratados" }]} />
        </ChartCard>
        {isChief && teamData.length > 0 ? (
          <ChartCard title="Situação por secção" description="Documentos em aberto e em atraso" icon={<BarChart3 />} height={260}>
            <GroupedBarChart data={teamData} xKey="name" series={[{ key: "abertos", name: "Em aberto" }, { key: "atrasados", name: "Em atraso", colorIndex: 4 }]} />
          </ChartCard>
        ) : (
          <AgendaCard meetings={meetings} title="As minhas reuniões" />
        )}
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <DocumentListCard docs={[...open].sort(byPriority)} title={isChief ? "Documentos prioritários do departamento" : "Documentos sob a minha responsabilidade"} />
        {isChief ? <TaskListCard tasks={myTasks} title="Tarefas da equipa" /> : <ProcessListCard processes={myProcs} title="Processos em que participo" />}
        {isChief ? <DelayedDepartmentsCard rows={workload} /> : <DocumentListCard docs={drafts} title="Rascunhos" description="Por concluir e submeter" href="/documentos?estado=rascunho" icon={<FilePlus2 />} showStatus={false} />}
      </div>
      {isChief && <AgendaCard meetings={meetings} />}
      {isSec && <SecretariatPanel />}
    </div>
  );
}

function InboxCard({ className }: { className?: string }) {
  const inbox = useMyInbox();
  const { document, employee, process } = useLookups();
  const correspondences = useData((s) => s.correspondences);
  const items = inbox.filter((i) => i.state !== "concluido").slice(0, 6);
  const kindLabel = { encaminhamento: "Encaminhado", aprovacao: "Aprovação", parecer: "Parecer", conhecimento: "Conhecimento", devolucao: "Devolvido" } as const;
  return (
    <Card className={className}>
      <CardHeader title="Caixa de entrada" description={`${inbox.filter((i) => !i.read).length} não lidos`} icon={<Inbox />} action={<Link href="/caixa-de-entrada" className="text-xs font-medium text-primary hover:underline">Abrir caixa</Link>} />
      <ul className="divide-y divide-border border-t border-border">
        {items.map((i) => {
          const label = i.entityType === "documento" ? document.get(i.entityId)?.title : i.entityType === "processo" ? process.get(i.entityId)?.subject : correspondences.find((c) => c.id === i.entityId)?.subject;
          const ref = i.entityType === "documento" ? document.get(i.entityId)?.reference : i.entityType === "processo" ? process.get(i.entityId)?.reference : correspondences.find((c) => c.id === i.entityId)?.reference;
          return (
            <li key={i.id}>
              <Link href={`/caixa-de-entrada?item=${i.id}`} className="flex items-center gap-3 px-5 py-3 transition hover:bg-muted/50">
                <span className={cn("size-2 shrink-0 rounded-full", i.read ? "bg-transparent" : "bg-primary")} />
                <div className="min-w-0 flex-1">
                  <p className={cn("truncate text-[13.5px]", !i.read && "font-semibold")}>{label}</p>
                  <p className="truncate text-xs text-muted-foreground">{ref} · de {employee.get(i.senderId)?.name} · {formatRelative(i.receivedAt)}</p>
                </div>
                <Badge tone={i.kind === "devolucao" ? "danger" : i.kind === "aprovacao" ? "warning" : "brand"}>{kindLabel[i.kind]}</Badge>
              </Link>
            </li>
          );
        })}
      </ul>
      {items.length === 0 && <p className="px-5 py-8 text-center text-sm text-muted-foreground">Caixa de entrada sem itens pendentes.</p>}
    </Card>
  );
}

function SecretariatPanel() {
  const protocols = useData((s) => s.protocols);
  const recent = [...protocols].sort((a, b) => b.registeredAt.localeCompare(a.registeredAt)).slice(0, 6);
  return (
    <Card>
      <CardHeader title="Últimos registos de protocolo" description="Entradas e saídas registadas" icon={<Stamp />} action={<Link href="/protocolo" className="text-xs font-medium text-primary hover:underline">Ver livro de protocolo</Link>} />
      <div className="overflow-x-auto border-t border-border">
        <table className="w-full min-w-[640px] text-left text-[13px]">
          <thead className="bg-muted/50 text-xs text-muted-foreground"><tr><th className="px-5 py-2 font-medium">Número</th><th className="px-3 py-2 font-medium">Assunto</th><th className="px-3 py-2 font-medium">Remetente / Destinatário</th><th className="px-3 py-2 font-medium">Estado</th></tr></thead>
          <tbody className="divide-y divide-border">
            {recent.map((p) => (
              <tr key={p.id} className="hover:bg-muted/40">
                <td className="px-5 py-2.5 font-mono text-xs"><Link href={`/protocolo?id=${p.id}`} className="hover:text-primary">{p.number}</Link></td>
                <td className="max-w-[280px] truncate px-3 py-2.5">{p.subject}</td>
                <td className="max-w-[220px] truncate px-3 py-2.5 text-muted-foreground">{p.direction === "entrada" ? p.sender : p.recipient}</td>
                <td className="px-3 py-2.5"><Badge tone={p.distributed || p.direction === "saida" ? "success" : "warning"} dot>{p.direction === "saida" ? "Expedido" : p.distributed ? "Distribuído" : "Por distribuir"}</Badge></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

/* -------------------------------------------------------------------------- */
/* Dashboard do Administrador de Sistema — sem conteúdo confidencial           */
/* -------------------------------------------------------------------------- */
export function SystemDashboard() {
  const { ctx, units, auditLogs, employees } = useScopeData();
  const users = useData((s) => s.users);
  const workflows = useData((s) => s.workflows);
  const router = useRouter();
  const now = new Date();
  const denied = auditLogs.filter((l) => l.action === "acesso_negado");
  const logins = auditLogs.filter((l) => l.action === "entrada");
  const last7 = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now.getTime() - (6 - i) * 86400000);
    const key = d.toDateString();
    return { dia: d.toLocaleDateString("pt-PT", { weekday: "short" }).replace(".", ""), entradas: logins.filter((l) => new Date(l.at).toDateString() === key).length, negados: denied.filter((l) => new Date(l.at).toDateString() === key).length };
  });
  const roleDist = Object.values(ROLES).map((r) => ({ name: r.shortName, value: employees.filter((e) => e.roleId === r.id).length }));
  return (
    <div className="space-y-5">
      <HeroCard
        title={`${greeting()}, ${ctx.employee.name.split(" ")[0]}.`}
        summary={<>Painel técnico de administração. Por princípio de segregação de funções, este perfil <strong className="text-white">não tem acesso automático a conteúdo confidencial</strong> — apenas a configuração, utilizadores e registos de auditoria.</>}
        actions={[{ label: "Utilizadores", href: "/configuracoes/utilizadores", icon: <UserCog /> }, { label: "Matriz de permissões", href: "/configuracoes/permissoes", icon: <KeyRound /> }, { label: "Auditoria", href: "/auditoria", icon: <ShieldAlert /> }]}
        stats={[{ label: "Utilizadores activos", value: users.filter((u) => u.active).length }, { label: "Unidades orgânicas", value: units.length }, { label: "Fluxos configurados", value: workflows.length }]}
      />
      <Stagger className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StaggerItem><MetricCard label="Contas de demonstração" value={users.length} icon={<UserCog />} href="/configuracoes/utilizadores" /></StaggerItem>
        <StaggerItem><MetricCard label="Funcionários registados" value={employees.length} icon={<Users />} href="/funcionarios" /></StaggerItem>
        <StaggerItem><MetricCard label="Acessos negados" value={denied.length} icon={<ShieldAlert />} tone="danger" href="/auditoria?accao=acesso_negado" /></StaggerItem>
        <StaggerItem><MetricCard label="Registos de auditoria" value={auditLogs.length} icon={<Archive />} href="/auditoria" /></StaggerItem>
      </Stagger>
      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard title="Sessões e acessos negados" description="Últimos 7 dias" icon={<Activity />} height={260}>
          <GroupedBarChart data={last7} xKey="dia" series={[{ key: "entradas", name: "Inícios de sessão" }, { key: "negados", name: "Acessos negados", colorIndex: 4 }]} />
        </ChartCard>
        <ChartCard title="Funcionários por perfil" description="Distribuição de perfis de acesso" icon={<KeyRound />} height={260}>
          <DonutChart data={roleDist} centerLabel="funcionários" />
        </ChartCard>
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        {[
          { icon: <UserCog />, title: "Gestão de utilizadores", text: "Activar, desactivar e alterar perfis das contas de demonstração.", href: "/configuracoes/utilizadores" },
          { icon: <Workflow />, title: "Fluxos de trabalho", text: "Editor visual dos fluxos provisórios de tramitação.", href: "/processos/workflows" },
          { icon: <FolderOpen />, title: "Estrutura orgânica", text: "Criar, mover e editar departamentos e secções.", href: "/configuracoes/departamentos" },
        ].map((x) => (
          <button key={x.href} onClick={() => router.push(x.href)} className="group flex items-start gap-3 rounded-xl border border-border bg-card p-4 text-left shadow-card transition hover:-translate-y-0.5 hover:shadow-pop">
            <span className="grid size-10 place-items-center rounded-lg bg-accent text-primary [&_svg]:size-5">{x.icon}</span>
            <span><span className="block font-medium">{x.title}</span><span className="text-[13px] text-muted-foreground">{x.text}</span></span>
          </button>
        ))}
      </div>
      <Card>
        <CardHeader title="Últimos acessos negados" description="Tentativas de acesso a áreas não autorizadas (simulado)" icon={<ShieldAlert />} />
        <ul className="divide-y divide-border border-t border-border">
          {[...denied].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 6).map((l) => (
            <li key={l.id} className="flex items-center justify-between gap-3 px-5 py-2.5 text-[13px]">
              <span className="min-w-0 truncate"><strong className="font-medium">{employees.find((e) => e.id === l.actorId)?.name}</strong> <span className="text-muted-foreground">— {l.entityLabel}</span></span>
              <span className="shrink-0 text-xs text-muted-foreground">{formatRelative(l.at)}</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

export function RoleDashboard() {
  const ctx = useAccess();
  if (!ctx) return null;
  const r = ctx.role.id;
  if (r === "admin_sistema") return <SystemDashboard />;
  if (["pca", "admin_af", "admin_op", "admin_indep", "auditor"].includes(r)) return <ExecutiveDashboard />;
  return <OperationalDashboard />;
}

