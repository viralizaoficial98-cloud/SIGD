"use client";
/* Visão Geral simplificada por perfil.
   Os painéis anteriores (dashboards.tsx) mantêm-se no código, mas não são
   apresentados: esta vista mostra menos informação de cada vez. */
import * as React from "react";
import Link from "next/link";
import { useShallow } from "zustand/react/shallow";
import {
  Archive, ArrowRight, Building2, CheckCircle2, CheckSquare, FilePlus2, FileSignature, FileText, FolderKanban, Inbox, KeyRound, Lock, Mail, Search,
  Settings, ShieldAlert, Stamp, Timer, UserCog, Users,
} from "lucide-react";
import { DOCUMENT_STATUS } from "@/config/labels";
import { ROLES } from "@/config/roles";
import { ChartCard } from "@/components/common/chart-card";
import { DeadlineBadge, StatusBadge } from "@/components/common/badges";
import { EmployeeAvatar } from "@/components/common/avatar";
import { EmptyState } from "@/components/common/empty-state";
import { FadeIn, Stagger, StaggerItem } from "@/components/common/motion";
import { MetricCard } from "@/components/common/metric-card";
import { DonutChart, TrendAreaChart } from "@/components/charts";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { useAccess } from "@/hooks/use-access";
import { useLookups, useMyInbox, useMyPendingApprovals, useVisibleCorrespondences, useVisibleDocuments, useVisibleProcesses } from "@/hooks/use-visible";
import { getDepartmentOf, getSubtreeIds } from "@/lib/org";
import { canAccessRoute } from "@/lib/permissions";
import { isDocOpen, isDocOverdue, isProcActive, isProcOverdue, monthlyDocumentSeries } from "@/lib/metrics";
import { canSignNow } from "@/lib/signatures";
import { formatLongDate, greeting } from "@/lib/utils/dates";
import { cn } from "@/lib/utils/cn";
import { useData } from "@/stores/data-store";
import { ActivityFeed } from "./widgets";
import type { Document, RoleId } from "@/types";

const DAY = 86_400_000;
const MANAGERS: RoleId[] = ["pca", "admin_af", "admin_op", "admin_indep", "chefe_dep", "auditor"];
const DONE = ["aprovado", "assinado", "concluido", "arquivado"];

type Kpi = { label: string; value: number; hint: string; href: string; icon: React.ReactNode; tone?: "default" | "warning" | "danger" | "success" };
type AttentionRow = { doc: Document; reason: string; action: string; weight: number };

function Header({ name, roleId }: { name: string; roleId: RoleId }) {
  const first = roleId === "pca" ? "Presidente" : name.split(" ")[0];
  return (
    <FadeIn>
      <div className="flex flex-col gap-1">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">Visão Geral · {formatLongDate(new Date())}</p>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-[28px]" data-testid="saudacao">{greeting()}, {first}.</h1>
        <p className="text-[15px] text-muted-foreground">Acompanhe os seus documentos, processos e aprovações.</p>
      </div>
    </FadeIn>
  );
}

function QuickActions() {
  const ctx = useAccess();
  const actions = [
    { label: "Novo Documento", href: "/documentos/novo", icon: <FilePlus2 />, primary: true },
    canAccessRoute(ctx, "/protocolo/entrada") ? { label: "Registar Correspondência", href: "/protocolo/entrada", icon: <Stamp /> } : { label: "Correspondências", href: "/correspondencias", icon: <Mail /> },
    canAccessRoute(ctx, "/aprovacoes") ? { label: "Consultar Aprovações", href: "/aprovacoes", icon: <CheckSquare /> } : { label: "Caixa de Entrada", href: "/caixa-de-entrada", icon: <Inbox /> },
    { label: "Pesquisar no Arquivo", href: "/arquivo", icon: <Search /> },
  ].filter((a) => canAccessRoute(ctx, a.href));
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4" data-testid="accoes-rapidas">
      {actions.map((a) => (
        <Link key={a.href} href={a.href} className={cn("group flex items-center gap-3 rounded-xl border p-3.5 text-[14px] font-medium shadow-card transition hover:-translate-y-0.5 hover:shadow-pop", a.primary ? "border-transparent bg-gradient-to-r from-[#168B55] to-[#43A263] text-white" : "border-border bg-card hover:border-brand-200")}>
          <span className={cn("grid size-9 shrink-0 place-items-center rounded-lg [&_svg]:size-[18px]", a.primary ? "bg-white/15" : "bg-accent text-primary")}>{a.icon}</span>
          <span className="min-w-0 flex-1 leading-tight">{a.label}</span>
          <ArrowRight className={cn("size-4 shrink-0 opacity-0 transition group-hover:translate-x-0.5 group-hover:opacity-100", a.primary ? "text-white" : "text-muted-foreground")} />
        </Link>
      ))}
    </div>
  );
}

function AttentionTable({ rows }: { rows: AttentionRow[] }) {
  const { unit } = useLookups();
  return (
    <Card className="overflow-hidden" data-testid="documentos-atencao">
      <CardHeader title="Documentos que necessitam de atenção" description="Recebidos, em atraso, a aguardar a sua decisão ou devolvidos." icon={<Timer />} action={<Button variant="ghost" size="sm" asChild><Link href="/caixa-de-entrada">Ver todos <ArrowRight /></Link></Button>} />
      {rows.length === 0 ? (
        <EmptyState icon={<CheckCircle2 />} title="Está tudo em dia" description="Não há documentos a necessitar da sua atenção." compact />
      ) : (
        <div className="overflow-x-auto border-t border-border">
          <table className="w-full min-w-[720px] text-[13.5px]">
            <thead className="bg-muted/40 text-left text-xs text-muted-foreground">
              <tr><th className="px-3 py-2.5 font-medium">Referência</th><th className="px-3 py-2.5 font-medium">Assunto</th><th className="px-3 py-2.5 font-medium">Origem</th><th className="px-3 py-2.5 font-medium">Prazo</th><th className="px-3 py-2.5 font-medium">Estado</th><th className="px-3 py-2.5 text-right font-medium">Acção</th></tr>
            </thead>
            <tbody>
              {rows.map(({ doc, reason, action }) => (
                <tr key={doc.id} className="border-t border-border transition hover:bg-muted/40">
                  <td className="whitespace-nowrap px-3 py-3 font-mono text-[12px] text-muted-foreground">{doc.reference}</td>
                  <td className="max-w-[260px] px-3 py-3 2xl:max-w-[380px]"><Link href={`/documentos/${doc.id}`} className="block truncate font-medium hover:text-primary">{doc.title}</Link><span className="text-xs text-muted-foreground">{reason}</span></td>
                  <td className="max-w-[140px] truncate px-3 py-3">{unit.get(doc.unitId)?.shortName}</td>
                  <td className="whitespace-nowrap px-3 py-3"><DeadlineBadge deadline={doc.deadline} done={!isDocOpen(doc)} /></td>
                  <td className="whitespace-nowrap px-3 py-3"><StatusBadge status={doc.status} /></td>
                  <td className="whitespace-nowrap px-3 py-3 text-right"><Button size="sm" variant={action === "Assinar" || action === "Aprovar" ? "default" : "outline"} asChild><Link href={`/documentos/${doc.id}`}>{action === "Assinar" && <FileSignature />}{action}</Link></Button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

function SidePanel({ title, icon, items, footer }: { title: string; icon: React.ReactNode; items: { label: string; value?: React.ReactNode; href?: string; sub?: string }[]; footer?: { label: string; href: string } }) {
  return (
    <Card className="h-full">
      <CardHeader title={title} icon={icon} action={footer ? <Button variant="ghost" size="sm" asChild><Link href={footer.href}>{footer.label} <ArrowRight /></Link></Button> : undefined} />
      <ul className="divide-y divide-border border-t border-border">
        {items.length === 0 && <li className="px-5 py-4 text-[13px] text-muted-foreground">Sem informação para apresentar.</li>}
        {items.map((it) => {
          const inner = (
            <span className="flex items-center justify-between gap-3 px-5 py-3">
              <span className="min-w-0"><span className="block truncate text-[13.5px] font-medium">{it.label}</span>{it.sub && <span className="block truncate text-xs text-muted-foreground">{it.sub}</span>}</span>
              {it.value !== undefined && <span className="shrink-0 text-[13px] tabular-nums text-muted-foreground">{it.value}</span>}
            </span>
          );
          return <li key={it.label + (it.sub ?? "")}>{it.href ? <Link href={it.href} className="block transition hover:bg-muted/50">{inner}</Link> : inner}</li>;
        })}
      </ul>
    </Card>
  );
}

export function OverviewDashboard() {
  const ctx = useAccess();
  const docs = useVisibleDocuments();
  const processes = useVisibleProcesses();
  const correspondences = useVisibleCorrespondences();
  const inbox = useMyInbox();
  const myApprovals = useMyPendingApprovals();
  const { approvals, units, employees, auditLogs, protocols, users, dispatches } = useData(useShallow((s) => ({ approvals: s.approvals, units: s.units, employees: s.employees, auditLogs: s.auditLogs, protocols: s.protocols, users: s.users, dispatches: s.dispatches })));
  const { unit, document, employee } = useLookups();
  const now = React.useMemo(() => new Date(), []);

  const data = React.useMemo(() => {
    if (!ctx) return null;
    const me = ctx.employee.id;
    const role = ctx.role.id;
    const manager = MANAGERS.includes(role);
    const isMine = (d: Document) => d.authorId === me || d.responsibleId === me;
    const scopeDocs = manager ? docs : docs.filter(isMine);
    const recent = (d: Document) => now.getTime() - new Date(d.updatedAt).getTime() < 30 * DAY;
    const inboxOpen = inbox.filter((i) => i.state !== "concluido" && i.entityType === "documento");
    const toSign = docs.filter((d) => canSignNow(d, me, approvals));

    // Linhas de atenção (sem duplicados), por prioridade.
    const rows = new Map<string, AttentionRow>();
    const add = (doc: Document | undefined, reason: string, action: string, weight: number) => {
      if (!doc) return;
      const prev = rows.get(doc.id);
      if (!prev || prev.weight < weight) rows.set(doc.id, { doc, reason, action, weight });
    };
    toSign.forEach((d) => add(d, myApprovals.some((a) => a.documentId === d.id) ? "Aguarda a sua aprovação e assinatura" : "Aguarda a sua assinatura", "Assinar", 100));
    myApprovals.forEach((a) => add(document.get(a.documentId), "Aguarda a sua aprovação", "Aprovar", 90));
    docs.filter((d) => d.status === "devolvido" && d.authorId === me).forEach((d) => add(d, "Devolvido para correcção", "Corrigir", 80));
    inboxOpen.forEach((i) => add(document.get(i.entityId), i.kind === "parecer" ? "Parecer solicitado" : "Recebido na sua caixa de entrada", "Tratar", 60 + (i.read ? 0 : 5)));
    scopeDocs.filter((d) => isDocOverdue(d, now)).forEach((d) => add(d, "Prazo ultrapassado", "Ver", 70));
    const attention = [...rows.values()]
      .map((r) => ({ ...r, weight: r.weight + (isDocOverdue(r.doc, now) ? 15 : 0) }))
      .sort((a, b) => b.weight - a.weight || (a.doc.deadline ?? "9").localeCompare(b.doc.deadline ?? "9"))
      .slice(0, 8);

    // KPIs
    let kpis: Kpi[];
    if (role === "admin_sistema") {
      const denied = auditLogs.filter((l) => l.action === "acesso_negado" && now.getTime() - new Date(l.at).getTime() < 7 * DAY).length;
      kpis = [
        { label: "Utilizadores activos", value: users.filter((u) => u.active).length, hint: `${users.filter((u) => !u.active).length} desactivados`, href: "/configuracoes/utilizadores", icon: <UserCog /> },
        { label: "Departamentos", value: units.filter((u) => u.kind === "departamento" && u.active !== false).length, hint: `${units.length} unidades orgânicas`, href: "/configuracoes/departamentos", icon: <Building2 /> },
        { label: "Perfis de acesso", value: Object.keys(ROLES).length, hint: "com permissões definidas", href: "/configuracoes/perfis", icon: <KeyRound /> },
        { label: "Acessos negados", value: denied, hint: "nos últimos 7 dias", href: "/auditoria", icon: <ShieldAlert />, tone: denied ? "warning" : "default" },
      ];
    } else if (role === "secretariado") {
      const received = correspondences.filter((c) => c.direction === "recebida");
      kpis = [
        { label: "Documentos recebidos", value: received.filter((c) => c.status === "pendente").length, hint: `${received.filter((c) => now.getTime() - new Date(c.date).getTime() < DAY).length} hoje`, href: "/correspondencias/recebidas", icon: <Inbox /> },
        { label: "Em tratamento", value: correspondences.filter((c) => c.status === "em_tratamento").length, hint: `${protocols.filter((p) => !p.distributed).length} por distribuir`, href: "/correspondencias", icon: <FolderKanban /> },
        { label: "Aprovações pendentes", value: docs.filter((d) => d.status === "a_aguardar_aprovacao" || d.status === "a_aguardar_assinatura").length, hint: "documentos em decisão", href: "/documentos?estado=a_aguardar_aprovacao", icon: <CheckSquare />, tone: "warning" },
        { label: "Concluídos", value: correspondences.filter((c) => ["respondida", "concluida", "arquivada"].includes(c.status) && now.getTime() - new Date(c.date).getTime() < 30 * DAY).length, hint: "nos últimos 30 dias", href: "/correspondencias", icon: <CheckCircle2 />, tone: "success" },
      ];
    } else {
      const received = manager ? scopeDocs.filter((d) => d.status === "registado").length + inboxOpen.length : inboxOpen.length;
      const pendingApprovals = manager ? myApprovals.length + toSign.filter((d) => !myApprovals.some((a) => a.documentId === d.id)).length : scopeDocs.filter((d) => d.authorId === me && ["a_aguardar_aprovacao", "a_aguardar_assinatura"].includes(d.status)).length;
      kpis = [
        { label: "Documentos recebidos", value: received, hint: `${inboxOpen.filter((i) => !i.read).length} por ler na caixa de entrada`, href: "/caixa-de-entrada", icon: <Inbox /> },
        { label: "Em tratamento", value: scopeDocs.filter(isDocOpen).length, hint: `${scopeDocs.filter((d) => isDocOverdue(d, now)).length} com prazo ultrapassado`, href: manager ? "/documentos?filtro=abertos" : "/meus-documentos", icon: <FileText />, tone: scopeDocs.some((d) => isDocOverdue(d, now)) ? "warning" : "default" },
        { label: "Aprovações pendentes", value: pendingApprovals, hint: manager ? `${toSign.length} a aguardar a sua assinatura` : "documentos seus em decisão", href: canAccessRoute(ctx, "/aprovacoes") ? "/aprovacoes" : "/meus-documentos?aba=enviados", icon: <CheckSquare />, tone: pendingApprovals ? "warning" : "default" },
        { label: "Concluídos", value: scopeDocs.filter((d) => DONE.includes(d.status) && recent(d)).length, hint: "nos últimos 30 dias", href: "/arquivo", icon: <CheckCircle2 />, tone: "success" },
      ];
    }

    // Painel específico do perfil
    let panel: React.ComponentProps<typeof SidePanel>;
    if (role === "admin_sistema") {
      panel = { title: "Administração do sistema", icon: <Settings />, items: [
        { label: "Utilizadores", sub: "Contas, estado e perfil", href: "/configuracoes/utilizadores", value: users.length },
        { label: "Departamentos", sub: "Estrutura organizacional", href: "/configuracoes/departamentos", value: units.length },
        { label: "Perfis", sub: "Responsabilidades e níveis", href: "/configuracoes/perfis", value: Object.keys(ROLES).length },
        { label: "Permissões", sub: "Matriz por perfil", href: "/configuracoes/permissoes" },
        { label: "Configurações", sub: "Parâmetros gerais", href: "/configuracoes" },
      ] };
    } else if (role === "secretariado") {
      panel = { title: "Correspondência e protocolo", icon: <Stamp />, footer: { label: "Protocolo", href: "/protocolo" }, items: [
        { label: "Recebidas", sub: "Correspondência de entrada pendente", value: correspondences.filter((c) => c.direction === "recebida" && c.status === "pendente").length, href: "/correspondencias/recebidas" },
        { label: "Expedidas", sub: "Nos últimos 30 dias", value: correspondences.filter((c) => c.direction === "expedida" && now.getTime() - new Date(c.date).getTime() < 30 * DAY).length, href: "/correspondencias/expedidas" },
        { label: "Por distribuir", sub: "Registos de protocolo sem destino", value: protocols.filter((p) => !p.distributed).length, href: "/protocolo" },
        { label: "Encaminhamentos pendentes", sub: "Na sua caixa de entrada", value: inboxOpen.length, href: "/caixa-de-entrada" },
      ] };
    } else if (role === "funcionario" || role === "chefe_sec") {
      const soon = docs.filter((d) => isMine(d) && isDocOpen(d) && d.deadline && new Date(d.deadline).getTime() - now.getTime() < 7 * DAY).sort((a, b) => (a.deadline ?? "").localeCompare(b.deadline ?? "")).slice(0, 5);
      panel = { title: "Prazos próximos", icon: <Timer />, footer: { label: "Meus Documentos", href: "/meus-documentos" }, items: soon.map((d) => ({ label: d.title, sub: d.reference, href: `/documentos/${d.id}`, value: <DeadlineBadge deadline={d.deadline} /> })) };
    } else if (role === "chefe_dep") {
      const dept = getDepartmentOf(units, ctx.employee.unitId);
      const ids = dept ? getSubtreeIds(units, dept.id) : new Set<string>();
      const team = employees.filter((e) => ids.has(e.unitId) && e.id !== me);
      const rowsTeam = team.map((e) => ({ e, open: docs.filter((d) => d.responsibleId === e.id && isDocOpen(d)).length })).sort((a, b) => b.open - a.open).slice(0, 5);
      panel = { title: "Actividade da equipa", icon: <Users />, footer: { label: "Funcionários", href: "/funcionarios" }, items: rowsTeam.map(({ e, open }) => ({ label: e.name, sub: e.position, href: `/funcionarios/${e.id}`, value: `${open} em tratamento` })) };
    } else {
      // PCA, administradores, auditor: resumo por departamento + processos críticos
      const byDep = new Map<string, { open: number; late: number }>();
      docs.forEach((d) => {
        const dep = getDepartmentOf(units, d.unitId)?.id ?? d.unitId;
        const r = byDep.get(dep) ?? { open: 0, late: 0 };
        if (isDocOpen(d)) r.open++;
        if (isDocOverdue(d, now)) r.late++;
        byDep.set(dep, r);
      });
      const critical = processes.filter((p) => isProcActive(p) && isProcOverdue(p, now)).length;
      const lastDispatches = dispatches.filter((d) => now.getTime() - new Date(d.date).getTime() < 30 * DAY).length;
      panel = { title: role === "pca" ? "Actividade dos departamentos" : "Actividade da área", icon: <Building2 />, footer: { label: "Relatórios", href: canAccessRoute(ctx, "/relatorios") ? "/relatorios" : "/departamentos" }, items: [
        { label: "Processos críticos", sub: "Activos com prazo ultrapassado", value: critical, href: "/processos?filtro=atrasados" },
        ...(role === "pca" ? [{ label: "Despachos emitidos", sub: "Nos últimos 30 dias", value: lastDispatches, href: "/despachos" }] : [{ label: "Processos activos", sub: "Na sua área", value: processes.filter(isProcActive).length, href: "/processos" }]),
        ...[...byDep.entries()].sort((a, b) => b[1].late - a[1].late || b[1].open - a[1].open).slice(0, 4).map(([id, r]) => ({ label: unit.get(id)?.name ?? id, sub: `${r.open} em tratamento`, value: r.late ? <span className="font-medium text-danger">{r.late} em atraso</span> : "em dia", href: `/documentos?departamento=${id}` })),
      ] };
    }

    // Actividade recente (no âmbito do utilizador)
    const visibleIds = new Set(scopeDocs.map((d) => d.id));
    const activity = role === "admin_sistema"
      ? auditLogs.filter((l) => l.entityType !== "documento")
      : auditLogs.filter((l) => l.actorId === me || (l.entityId && visibleIds.has(l.entityId)));

    // Gráficos (no máximo 2), apenas para perfis de gestão
    const showCharts = manager;
    const monthly = showCharts ? monthlyDocumentSeries(docs, correspondences, 6, now) : [];
    const statusDist = showCharts
      ? Object.entries(docs.reduce<Record<string, number>>((m, d) => { m[d.status] = (m[d.status] ?? 0) + 1; return m; }, {}))
          .map(([k, v]) => ({ name: DOCUMENT_STATUS[k as Document["status"]].label, value: v })).sort((a, b) => b.value - a.value)
      : [];
    return { kpis, attention, panel, activity, showCharts, monthly, statusDist };
  }, [ctx, docs, processes, correspondences, inbox, myApprovals, approvals, units, employees, auditLogs, protocols, users, dispatches, document, unit, now]);

  if (!ctx || !data) return null;
  const statusTop = data.statusDist.slice(0, 6);
  const others = data.statusDist.slice(6).reduce((s, x) => s + x.value, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <Header name={ctx.employee.name} roleId={ctx.role.id} />
        <div className="flex items-center gap-2 text-[13px] text-muted-foreground"><EmployeeAvatar employee={employee.get(ctx.employee.id)} size="xs" /> {ctx.role.name}</div>
      </div>

      <Stagger className="grid grid-cols-2 gap-3 xl:grid-cols-4" data-testid="kpis">
        {data.kpis.map((k) => (
          <StaggerItem key={k.label}><MetricCard label={k.label} value={k.value} hint={k.hint} href={k.href} icon={k.icon} tone={k.tone} /></StaggerItem>
        ))}
      </Stagger>

      {ctx.role.id !== "admin_sistema" && <QuickActions />}

      {ctx.role.id !== "admin_sistema" && <AttentionTable rows={data.attention} />}

      <div className="grid gap-4 xl:grid-cols-[1fr_1fr]">
        <SidePanel {...data.panel} />
        <ActivityFeed logs={data.activity} title="Actividade recente" limit={6} />
      </div>

      {data.showCharts && (
        <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
          <ChartCard title="Evolução documental" description="Documentos criados e tratados nos últimos 6 meses" icon={<FileText />}>
            <TrendAreaChart data={data.monthly} xKey="mes" series={[{ key: "criados", name: "Criados" }, { key: "tratados", name: "Tratados" }]} />
          </ChartCard>
          <ChartCard title="Distribuição por estado" description="Documentos a que tem acesso" icon={<Archive />}>
            <DonutChart data={others ? [...statusTop, { name: "Outros", value: others }] : statusTop} centerLabel="documentos" centerValue={docs.length} />
          </ChartCard>
        </div>
      )}
      {ctx.role.id === "admin_sistema" && (
        <p className="flex items-center gap-2 text-xs text-muted-foreground"><Lock className="size-3.5" /> O perfil de administração do sistema não tem acesso ao conteúdo dos documentos confidenciais.</p>
      )}
    </div>
  );
}
