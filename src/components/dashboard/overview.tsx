"use client";
/* Visão Geral por perfil.
   - PCA: painel executivo mínimo (decisão, assinatura, prioridades, mensagens), sem gráficos.
   - Secretariado e Gabinete de Apoio Técnico: protocolo, encaminhamentos e, consoante as
     delegações atribuídas, atalhos de administração da plataforma.
   - Restantes perfis: documentos, aprovações e actividade no respectivo âmbito. */
import * as React from "react";
import Link from "next/link";
import { useShallow } from "zustand/react/shallow";
import {
  Archive, ArrowRight, BarChart3, Building2, CheckCircle2, CheckSquare, FilePlus2, FileSignature, FileText, FolderKanban, Forward, Inbox, KeyRound,
  ListChecks, Lock, MessageSquareText, Search, Send, Settings, ShieldAlert, Stamp, Timer, UserCog, Users, Workflow,
} from "lucide-react";
import { DOCUMENT_STATUS, REGISTRY_DONE, REGISTRY_NATURE } from "@/config/labels";
import { ROLES } from "@/config/roles";
import { ChartCard } from "@/components/common/chart-card";
import { DeadlineBadge, PriorityBadge, StatusBadge } from "@/components/common/badges";
import { EmployeeAvatar } from "@/components/common/avatar";
import { EmptyState } from "@/components/common/empty-state";
import { FadeIn, Stagger, StaggerItem } from "@/components/common/motion";
import { MetricCard } from "@/components/common/metric-card";
import { DonutChart, TrendAreaChart } from "@/components/charts";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { useAccess } from "@/hooks/use-access";
import { useMyConversations } from "@/hooks/use-messages";
import { useLookups, useMyInbox, useMyPendingApprovals, useVisibleDocuments, useVisibleProcesses, useVisibleRegistries } from "@/hooks/use-visible";
import { getDepartmentOf, getSubtreeIds } from "@/lib/org";
import { can, canAccessRoute, canAdministerPlatform, canRegisterOfficial, type AccessContext } from "@/lib/permissions";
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
const HIGH = ["alta", "urgente"];

type Kpi = { label: string; value: number; hint: string; href: string; icon: React.ReactNode; tone?: "default" | "warning" | "danger" | "success"; testId?: string };
type AttentionRow = { doc: Document; reason: string; action: string; weight: number };
type QuickAction = { label: string; href: string; icon: React.ReactNode; primary?: boolean; show?: boolean };
type PanelItem = { label: string; value?: React.ReactNode; href?: string; sub?: string };

/* ───────────────────────── Componentes comuns ───────────────────────── */

function Header({ name, roleId, subtitle }: { name: string; roleId: RoleId; subtitle: string }) {
  const first = roleId === "pca" ? "Presidente" : name.split(" ")[0];
  return (
    <FadeIn>
      <div className="flex flex-col gap-1">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">Visão Geral · {formatLongDate(new Date())}</p>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-[28px]" data-testid="saudacao">{greeting()}, {first}.</h1>
        <p className="text-[15px] text-muted-foreground">{subtitle}</p>
      </div>
    </FadeIn>
  );
}

function Kpis({ items }: { items: Kpi[] }) {
  return (
    <Stagger className="grid grid-cols-2 gap-3 xl:grid-cols-4" data-testid="kpis">
      {items.map((k) => (
        <StaggerItem key={k.label}><div data-testid={k.testId} data-value={k.value}><MetricCard label={k.label} value={k.value} hint={k.hint} href={k.href} icon={k.icon} tone={k.tone} /></div></StaggerItem>
      ))}
    </Stagger>
  );
}

function QuickActions({ actions }: { actions: QuickAction[] }) {
  const ctx = useAccess();
  const list = actions.filter((a) => a.show !== false && canAccessRoute(ctx, a.href.split(/[?#]/)[0]));
  if (list.length === 0) return null;
  return (
    <div className={cn("grid grid-cols-2 gap-3", list.length > 4 ? "lg:grid-cols-3 2xl:grid-cols-6" : "lg:grid-cols-4")} data-testid="accoes-rapidas">
      {list.map((a) => (
        <Link key={a.label} href={a.href} className={cn("group flex items-center gap-3 rounded-xl border p-3.5 text-[14px] font-medium shadow-card transition hover:-translate-y-0.5 hover:shadow-pop", a.primary ? "border-transparent bg-gradient-to-r from-[#168B55] to-[#43A263] text-white" : "border-border bg-card hover:border-brand-200")}>
          <span className={cn("grid size-9 shrink-0 place-items-center rounded-lg [&_svg]:size-[18px]", a.primary ? "bg-white/15" : "bg-accent text-primary")}>{a.icon}</span>
          <span className="min-w-0 flex-1 leading-tight">{a.label}</span>
          <ArrowRight className={cn("size-4 shrink-0 opacity-0 transition group-hover:translate-x-0.5 group-hover:opacity-100", a.primary ? "text-white" : "text-muted-foreground")} />
        </Link>
      ))}
    </div>
  );
}

function AttentionTable({ rows, title, description, testId = "documentos-atencao" }: { rows: AttentionRow[]; title: string; description: string; testId?: string }) {
  const { unit } = useLookups();
  return (
    <Card className="overflow-hidden" data-testid={testId}>
      <CardHeader title={title} description={description} icon={<Timer />} action={<Button variant="ghost" size="sm" asChild><Link href="/caixa-de-entrada">Caixa de Entrada <ArrowRight /></Link></Button>} />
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

function SidePanel({ title, icon, items, footer, testId, empty = "Sem informação para apresentar." }: { title: string; icon: React.ReactNode; items: PanelItem[]; footer?: { label: string; href: string }; testId?: string; empty?: string }) {
  return (
    <Card className="h-full" data-testid={testId}>
      <CardHeader title={title} icon={icon} action={footer ? <Button variant="ghost" size="sm" asChild><Link href={footer.href}>{footer.label} <ArrowRight /></Link></Button> : undefined} />
      <ul className="divide-y divide-border border-t border-border">
        {items.length === 0 && <li className="px-5 py-4 text-[13px] text-muted-foreground">{empty}</li>}
        {items.map((it, i) => {
          const inner = (
            <span className="flex items-center justify-between gap-3 px-5 py-3">
              <span className="min-w-0"><span className="block truncate text-[13.5px] font-medium">{it.label}</span>{it.sub && <span className="block truncate text-xs text-muted-foreground">{it.sub}</span>}</span>
              {it.value !== undefined && <span className="shrink-0 text-[13px] tabular-nums text-muted-foreground">{it.value}</span>}
            </span>
          );
          return <li key={`${it.label}-${i}`}>{it.href ? <Link href={it.href} className="block transition hover:bg-muted/50">{inner}</Link> : inner}</li>;
        })}
      </ul>
    </Card>
  );
}

/* ───────────────────────── Dados comuns ───────────────────────── */

function useAttention(ctx: AccessContext | null, now: Date) {
  const docs = useVisibleDocuments();
  const inbox = useMyInbox();
  const myApprovals = useMyPendingApprovals();
  const approvals = useData((s) => s.approvals);
  const { document } = useLookups();
  return React.useMemo(() => {
    const me = ctx?.employee.id ?? "";
    const inboxOpen = inbox.filter((i) => i.state !== "concluido");
    const toSign = docs.filter((d) => canSignNow(d, me, approvals));
    const rows = new Map<string, AttentionRow>();
    const add = (doc: Document | undefined, reason: string, action: string, weight: number) => {
      if (!doc) return;
      const prev = rows.get(doc.id);
      if (!prev || prev.weight < weight) rows.set(doc.id, { doc, reason, action, weight });
    };
    toSign.forEach((d) => add(d, myApprovals.some((a) => a.documentId === d.id) ? "Aguarda a sua aprovação e assinatura" : "Aguarda a sua assinatura", "Assinar", 100));
    myApprovals.forEach((a) => {
      const d = document.get(a.documentId);
      add(d, d?.status === "aguarda_esclarecimento" ? "Aguarda esclarecimento solicitado" : "Aguarda a sua aprovação", d?.status === "aguarda_esclarecimento" ? "Ver" : "Aprovar", 90);
    });
    docs.filter((d) => d.status === "devolvido" && d.authorId === me).forEach((d) => add(d, "Devolvido para correcção", "Corrigir", 80));
    inboxOpen.filter((i) => i.entityType === "documento").forEach((i) => {
      const reason = i.kind === "parecer" ? "Parecer solicitado" : i.kind === "esclarecimento" ? "Esclarecimento solicitado" : i.kind === "despacho" ? "Despacho recebido" : "Recebido na sua caixa de entrada";
      add(document.get(i.entityId), reason, i.kind === "esclarecimento" ? "Responder" : "Tratar", 60 + (i.read ? 0 : 5));
    });
    const attention = [...rows.values()]
      .map((r) => ({ ...r, weight: r.weight + (isDocOverdue(r.doc, now) ? 15 : 0) + (HIGH.includes(r.doc.priority) ? 5 : 0) }))
      .sort((a, b) => b.weight - a.weight || (a.doc.deadline ?? "9").localeCompare(b.doc.deadline ?? "9"));
    return { docs, inboxOpen, toSign, myApprovals, attention };
  }, [ctx, docs, inbox, myApprovals, approvals, document, now]);
}

function unreadPanel(conversations: ReturnType<typeof useMyConversations>, name: (id: string) => string | undefined): PanelItem[] {
  return conversations.filter((c) => c.unread > 0).slice(0, 5).map((c) => ({
    label: name(c.otherId) ?? "Conversa",
    sub: c.last?.text ?? "",
    value: <span className="rounded-full bg-primary px-2 py-0.5 text-[11px] font-semibold text-primary-foreground">{c.unread}</span>,
    href: `/mensagens?c=${c.conversation.id}`,
  }));
}

/* ───────────────────────── PCA ───────────────────────── */

function PcaDashboard({ ctx }: { ctx: AccessContext }) {
  const now = React.useMemo(() => new Date(), []);
  const { inboxOpen, toSign, myApprovals, attention, docs } = useAttention(ctx, now);
  const processes = useVisibleProcesses();
  const conversations = useMyConversations();
  const auditLogs = useData((s) => s.auditLogs);
  const { employee, document } = useLookups();

  const priorityProcesses = processes
    .filter((p) => isProcActive(p) && (HIGH.includes(p.priority) || isProcOverdue(p, now) || p.currentResponsibleId === ctx.employee.id))
    .sort((a, b) => Number(isProcOverdue(b, now)) - Number(isProcOverdue(a, now)) || a.deadline.localeCompare(b.deadline))
    .slice(0, 5);
  const priorityOpen = attention.filter((r) => HIGH.includes(r.doc.priority) || isDocOverdue(r.doc, now)).length;
  const docsReceived = inboxOpen.filter((i) => i.entityType === "documento");
  const visibleIds = new Set(docs.map((d) => d.id));
  const activity = auditLogs.filter((l) => l.actorId === ctx.employee.id || (l.entityId && visibleIds.has(l.entityId)));
  const unread = conversations.reduce((s, c) => s + c.unread, 0);

  const kpis: Kpi[] = [
    { label: "Documentos recebidos", value: docsReceived.length, hint: `${docsReceived.filter((i) => !i.read).length} por ler`, href: "/caixa-de-entrada", icon: <Inbox />, testId: "kpi-recebidos" },
    { label: "Aprovações pendentes", value: myApprovals.length, hint: "aguardam a sua decisão", href: "/aprovacoes", icon: <CheckSquare />, tone: myApprovals.length ? "warning" : "default", testId: "kpi-aprovacoes" },
    { label: "Assinaturas pendentes", value: toSign.length, hint: "aguardam a sua assinatura", href: "/aprovacoes#assinaturas", icon: <FileSignature />, tone: toSign.length ? "warning" : "default", testId: "kpi-assinaturas" },
    { label: "Prioritários ou em atraso", value: priorityOpen, hint: `${processes.filter((p) => isProcActive(p) && isProcOverdue(p, now)).length} processos em atraso`, href: "/caixa-de-entrada?filtro=prioritarios", icon: <Timer />, tone: priorityOpen ? "danger" : "default", testId: "kpi-prioritarios" },
  ];

  return (
    <div className="space-y-6" data-testid="painel-executivo">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <Header name={ctx.employee.name} roleId="pca" subtitle="Documentos e processos que aguardam a decisão da Presidência." />
        <div className="flex items-center gap-2 text-[13px] text-muted-foreground"><EmployeeAvatar employee={employee.get(ctx.employee.id)} size="xs" /> {ctx.role.name}</div>
      </div>
      <Kpis items={kpis} />
      <QuickActions actions={[
        { label: "Consultar Aprovações", href: "/aprovacoes", icon: <CheckSquare />, primary: true },
        { label: "Assinaturas Pendentes", href: "/aprovacoes#assinaturas", icon: <FileSignature /> },
        { label: "Consultar Processos", href: "/processos", icon: <FolderKanban /> },
        { label: "Consultar Relatórios", href: "/relatorios", icon: <BarChart3 /> },
      ]} />
      <AttentionTable rows={attention.slice(0, 8)} title="Documentos que aguardam a sua decisão" description="Aprovações, assinaturas, pareceres e despachos dirigidos à Presidência." testId="documentos-decisao" />
      <div className="grid gap-4 xl:grid-cols-2">
        <SidePanel title="Processos prioritários" icon={<FolderKanban />} testId="processos-prioritarios" footer={{ label: "Processos", href: "/processos?filtro=activos" }} empty="Sem processos prioritários em curso."
          items={priorityProcesses.map((p) => ({ label: p.subject, sub: `${p.reference} · ${employee.get(p.currentResponsibleId)?.name ?? ""}`, href: `/processos/${p.id}`, value: isProcOverdue(p, now) ? <span className="font-medium text-danger">Em atraso</span> : <PriorityBadge priority={p.priority} /> }))} />
        <SidePanel title="Aguardam assinatura" icon={<FileSignature />} testId="aguardam-assinatura-painel" footer={{ label: "Assinar", href: "/aprovacoes#assinaturas" }} empty="Não há documentos a aguardar a sua assinatura."
          items={toSign.slice(0, 5).map((d) => ({ label: d.title, sub: d.reference, href: `/documentos/${d.id}`, value: <DeadlineBadge deadline={d.deadline} /> }))} />
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <SidePanel title={`Mensagens não lidas${unread ? ` (${unread})` : ""}`} icon={<MessageSquareText />} testId="mensagens-nao-lidas" footer={{ label: "Mensagens", href: "/mensagens" }} empty="Não tem mensagens por ler."
          items={unreadPanel(conversations, (id) => employee.get(id)?.name)} />
        <ActivityFeed logs={activity} title="Actividade recente" limit={6} />
      </div>
      {myApprovals.some((a) => document.get(a.documentId)?.status === "aguarda_esclarecimento") && (
        <p className="text-xs text-muted-foreground">Os documentos a aguardar esclarecimento retomam a sua decisão quando o responsável responder.</p>
      )}
    </div>
  );
}

/* ───────────────────────── Secretariado e GAT ───────────────────────── */

function SupportDashboard({ ctx }: { ctx: AccessContext }) {
  const now = React.useMemo(() => new Date(), []);
  const { inboxOpen, attention } = useAttention(ctx, now);
  const registries = useVisibleRegistries();
  const processes = useVisibleProcesses();
  const conversations = useMyConversations();
  const { users, units, auditLogs } = useData(useShallow((s) => ({ users: s.users, units: s.units, auditLogs: s.auditLogs })));
  const { employee } = useLookups();
  const registrar = canRegisterOfficial(ctx);
  const platform = canAdministerPlatform(ctx);
  const me = ctx.employee.id;
  const within = (iso: string, days: number) => now.getTime() - new Date(iso).getTime() < days * DAY;

  const received = registries.filter((r) => r.direction === "entrada");
  const pending = registries.filter((r) => r.status === "pendente_encaminhamento");
  const awaiting = registries.filter((r) => r.status === "aguarda_resposta");
  const toDispatch = registries.filter((r) => r.direction === "saida" && r.status === "registado");
  const toArchive = registries.filter((r) => REGISTRY_DONE.includes(r.status) && r.status !== "arquivado");
  const followed = processes.filter((p) => isProcActive(p) && (p.currentResponsibleId === me || p.createdById === me || p.participantIds.includes(me)));
  const denied = auditLogs.filter((l) => l.action === "acesso_negado" && within(l.at, 7)).length;
  const delegated = users.filter((u) => (u.delegations ?? []).length > 0).length;

  const kpis: Kpi[] = registrar
    ? [
        { label: "Correspondência recebida", value: received.filter((r) => within(r.registeredAt, 7)).length, hint: `${received.filter((r) => within(r.registeredAt, 1)).length} nas últimas 24 horas`, href: "/protocolo-correspondencias?tab=recebidas", icon: <Inbox />, testId: "kpi-recebida" },
        { label: "Pendentes de encaminhamento", value: pending.length, hint: "registos sem destino", href: "/protocolo-correspondencias?tab=pendentes", icon: <Forward />, tone: pending.length ? "warning" : "default", testId: "kpi-pendentes" },
        { label: "A aguardar resposta", value: awaiting.length, hint: `${toDispatch.length} saídas por expedir`, href: "/protocolo-correspondencias?tab=todos&estado=aguarda_resposta", icon: <Send />, testId: "kpi-aguarda" },
        { label: "Concluídos", value: registries.filter((r) => REGISTRY_DONE.includes(r.status) && within(r.registeredAt, 30)).length, hint: "nos últimos 30 dias", href: "/protocolo-correspondencias?tab=concluidos", icon: <CheckCircle2 />, tone: "success" },
      ]
    : [
        { label: "Utilizadores activos", value: users.filter((u) => u.active).length, hint: `${users.filter((u) => !u.active).length} desactivados`, href: "/configuracoes/utilizadores", icon: <UserCog /> },
        { label: "Unidades orgânicas", value: units.length, hint: `${units.filter((u) => u.kind === "departamento").length} departamentos`, href: "/configuracoes/departamentos", icon: <Building2 /> },
        { label: "Utilizadores com delegações", value: delegated, hint: "secretário ou administração", href: "/configuracoes/utilizadores", icon: <KeyRound /> },
        { label: "Acessos negados", value: denied, hint: "nos últimos 7 dias", href: "/auditoria", icon: <ShieldAlert />, tone: denied ? "warning" : "default" },
      ];

  const actions: QuickAction[] = [
    { label: "Novo Registo", href: "/protocolo-correspondencias/novo", icon: <Stamp />, primary: true, show: registrar },
    { label: "Novo Documento Administrativo", href: "/documentos/novo", icon: <FilePlus2 />, primary: !registrar, show: can(ctx, "documentos.elaborar") || can(ctx, "documentos.registar") },
    { label: "Encaminhar Documentos", href: "/protocolo-correspondencias?tab=pendentes", icon: <Forward />, show: registrar && can(ctx, "documentos.encaminhar") },
    { label: "Consultar Pendências", href: "/caixa-de-entrada", icon: <ListChecks /> },
    { label: "Gerir Utilizadores", href: "/configuracoes/utilizadores", icon: <UserCog />, show: can(ctx, "utilizadores.administrar") },
    { label: "Configurar Fluxos", href: "/processos/workflows", icon: <Workflow />, show: can(ctx, "fluxos.configurar") },
  ];

  const nat = (n: keyof typeof REGISTRY_NATURE) => REGISTRY_NATURE[n].short;
  return (
    <div className="space-y-6" data-testid="painel-secretariado">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <Header name={ctx.employee.name} roleId={ctx.role.id} subtitle={registrar ? "Registo, encaminhamento e acompanhamento da correspondência institucional." : "Acompanhe as suas pendências e a administração da plataforma."} />
        <div className="flex items-center gap-2 text-[13px] text-muted-foreground"><EmployeeAvatar employee={employee.get(me)} size="xs" /> {ctx.role.name}</div>
      </div>
      <Kpis items={kpis} />
      <QuickActions actions={actions} />
      {registrar && (
        <div className="grid gap-4 xl:grid-cols-3">
          <SidePanel title="Correspondência recebida" icon={<Inbox />} testId="painel-recebida" footer={{ label: "Ver", href: "/protocolo-correspondencias?tab=recebidas" }} empty="Sem correspondência recebida recentemente."
            items={[...received].sort((a, b) => b.registeredAt.localeCompare(a.registeredAt)).slice(0, 5).map((r) => ({ label: r.subject, sub: `${r.protocolNumber} · ${r.sender}`, href: `/protocolo-correspondencias/${r.id}`, value: nat(r.nature) }))} />
          <SidePanel title="Pendentes de encaminhamento" icon={<Forward />} testId="painel-pendentes" footer={{ label: "Encaminhar", href: "/protocolo-correspondencias?tab=pendentes" }} empty="Todos os registos foram encaminhados."
            items={pending.slice(0, 5).map((r) => ({ label: r.subject, sub: `${r.protocolNumber} · ${r.entity}`, href: `/protocolo-correspondencias/${r.id}`, value: <PriorityBadge priority={r.priority} /> }))} />
          <SidePanel title="A aguardar resposta" icon={<Send />} testId="painel-aguarda" footer={{ label: "Ver", href: "/protocolo-correspondencias?tab=todos&estado=aguarda_resposta" }} empty="Sem registos a aguardar resposta."
            items={awaiting.slice(0, 5).map((r) => ({ label: r.subject, sub: r.protocolNumber, href: `/protocolo-correspondencias/${r.id}`, value: <DeadlineBadge deadline={r.deadline} /> }))} />
        </div>
      )}
      <div className="grid gap-4 xl:grid-cols-3">
        {registrar ? (
          <SidePanel title="Para expedir e arquivar" icon={<Archive />} testId="painel-arquivo" footer={{ label: "Concluídos", href: "/protocolo-correspondencias?tab=concluidos" }}
            items={[
              { label: "Saídas por expedir", sub: "Registadas, sem expedição", value: toDispatch.length, href: "/protocolo-correspondencias?tab=saidas" },
              { label: "Prontos para arquivo", sub: "Respondidos, expedidos ou concluídos", value: toArchive.length, href: "/protocolo-correspondencias?tab=concluidos" },
              { label: "Encaminhamentos na caixa", sub: "Pendências na sua caixa de entrada", value: inboxOpen.length, href: "/caixa-de-entrada" },
            ]} />
        ) : (
          <SidePanel title="Administração da plataforma" icon={<Settings />} testId="painel-administracao"
            items={[
              { label: "Utilizadores", sub: "Contas, perfis e delegações", href: "/configuracoes/utilizadores", value: users.length },
              { label: "Departamentos", sub: "Estrutura organizacional", href: "/configuracoes/departamentos", value: units.length },
              { label: "Perfis", sub: "Responsabilidades e níveis", href: "/configuracoes/perfis", value: Object.keys(ROLES).length },
              { label: "Permissões", sub: "Matriz por perfil e delegação", href: "/configuracoes/permissoes" },
            ].filter(() => platform)} />
        )}
        <SidePanel title="Processos a acompanhar" icon={<FolderKanban />} testId="painel-processos" footer={{ label: "Processos", href: "/processos?filtro=meus" }} empty="Sem processos a acompanhar."
          items={followed.slice(0, 5).map((p) => ({ label: p.subject, sub: p.reference, href: `/processos/${p.id}`, value: <DeadlineBadge deadline={p.deadline} /> }))} />
        <SidePanel title="Mensagens não lidas" icon={<MessageSquareText />} testId="mensagens-nao-lidas" footer={{ label: "Mensagens", href: "/mensagens" }} empty="Não tem mensagens por ler."
          items={unreadPanel(conversations, (id) => employee.get(id)?.name)} />
      </div>
      {attention.length > 0 && <AttentionTable rows={attention.slice(0, 6)} title="Documentos que necessitam de atenção" description="Recebidos, devolvidos ou a aguardar a sua acção." />}
      {!registrar && platform && (
        <p className="flex items-center gap-2 text-xs text-muted-foreground"><Lock className="size-3.5" /> A administração da plataforma não confere poderes de aprovação nem acesso ao conteúdo de documentos confidenciais.</p>
      )}
    </div>
  );
}

/* ───────────────────────── Restantes perfis ───────────────────────── */

function StandardDashboard({ ctx }: { ctx: AccessContext }) {
  const now = React.useMemo(() => new Date(), []);
  const { docs, inboxOpen, toSign, myApprovals, attention } = useAttention(ctx, now);
  const processes = useVisibleProcesses();
  const registries = useVisibleRegistries();
  const conversations = useMyConversations();
  const { units, employees, auditLogs } = useData(useShallow((s) => ({ units: s.units, employees: s.employees, auditLogs: s.auditLogs })));
  const { unit, employee } = useLookups();
  const me = ctx.employee.id;
  const role = ctx.role.id;
  const manager = MANAGERS.includes(role);
  const isMine = (d: Document) => d.authorId === me || d.responsibleId === me;
  const scopeDocs = manager ? docs : docs.filter(isMine);
  const recent = (d: Document) => now.getTime() - new Date(d.updatedAt).getTime() < 30 * DAY;
  const inboxDocs = inboxOpen.filter((i) => i.entityType === "documento");
  const received = manager ? scopeDocs.filter((d) => d.status === "registado").length + inboxDocs.length : inboxDocs.length;
  const pendingApprovals = manager ? myApprovals.length + toSign.filter((d) => !myApprovals.some((a) => a.documentId === d.id)).length : scopeDocs.filter((d) => d.authorId === me && ["a_aguardar_aprovacao", "a_aguardar_assinatura"].includes(d.status)).length;

  const kpis: Kpi[] = [
    { label: "Documentos recebidos", value: received, hint: `${inboxDocs.filter((i) => !i.read).length} por ler na caixa de entrada`, href: "/caixa-de-entrada", icon: <Inbox /> },
    { label: "Em tratamento", value: scopeDocs.filter(isDocOpen).length, hint: `${scopeDocs.filter((d) => isDocOverdue(d, now)).length} com prazo ultrapassado`, href: manager ? "/documentos?filtro=abertos" : "/meus-documentos", icon: <FileText />, tone: scopeDocs.some((d) => isDocOverdue(d, now)) ? "warning" : "default" },
    { label: "Aprovações pendentes", value: pendingApprovals, hint: manager ? `${toSign.length} a aguardar a sua assinatura` : "documentos seus em decisão", href: canAccessRoute(ctx, "/aprovacoes") ? "/aprovacoes" : "/meus-documentos?aba=enviados", icon: <CheckSquare />, tone: pendingApprovals ? "warning" : "default" },
    { label: "Concluídos", value: scopeDocs.filter((d) => DONE.includes(d.status) && recent(d)).length, hint: "nos últimos 30 dias", href: "/arquivo", icon: <CheckCircle2 />, tone: "success" },
  ];

  let panel: React.ComponentProps<typeof SidePanel>;
  if (role === "funcionario" || role === "chefe_sec") {
    const soon = docs.filter((d) => isMine(d) && isDocOpen(d) && d.deadline && new Date(d.deadline).getTime() - now.getTime() < 7 * DAY).sort((a, b) => (a.deadline ?? "").localeCompare(b.deadline ?? "")).slice(0, 5);
    panel = { title: "Prazos próximos", icon: <Timer />, footer: { label: "Meus Documentos", href: "/meus-documentos" }, items: soon.map((d) => ({ label: d.title, sub: d.reference, href: `/documentos/${d.id}`, value: <DeadlineBadge deadline={d.deadline} /> })) };
  } else if (role === "chefe_dep") {
    const dept = getDepartmentOf(units, ctx.employee.unitId);
    const ids = dept ? getSubtreeIds(units, dept.id) : new Set<string>();
    const team = employees.filter((e) => ids.has(e.unitId) && e.id !== me);
    const rowsTeam = team.map((e) => ({ e, open: docs.filter((d) => d.responsibleId === e.id && isDocOpen(d)).length })).sort((a, b) => b.open - a.open).slice(0, 5);
    panel = { title: "Actividade da equipa", icon: <Users />, footer: { label: "Funcionários", href: "/funcionarios" }, items: rowsTeam.map(({ e, open }) => ({ label: e.name, sub: e.position, href: `/funcionarios/${e.id}`, value: `${open} em tratamento` })) };
  } else {
    const byDep = new Map<string, { open: number; late: number }>();
    docs.forEach((d) => {
      const dep = getDepartmentOf(units, d.unitId)?.id ?? d.unitId;
      const r = byDep.get(dep) ?? { open: 0, late: 0 };
      if (isDocOpen(d)) r.open++;
      if (isDocOverdue(d, now)) r.late++;
      byDep.set(dep, r);
    });
    panel = { title: "Actividade da área", icon: <Building2 />, footer: canAccessRoute(ctx, "/relatorios") ? { label: "Relatórios", href: "/relatorios" } : undefined, items: [
      { label: "Processos críticos", sub: "Activos com prazo ultrapassado", value: processes.filter((p) => isProcActive(p) && isProcOverdue(p, now)).length, href: "/processos?filtro=atrasados" },
      { label: "Processos activos", sub: "Na sua área", value: processes.filter(isProcActive).length, href: "/processos?filtro=activos" },
      ...[...byDep.entries()].sort((a, b) => b[1].late - a[1].late || b[1].open - a[1].open).slice(0, 4).map(([id, r]) => ({ label: unit.get(id)?.name ?? id, sub: `${r.open} em tratamento`, value: r.late ? <span className="font-medium text-danger">{r.late} em atraso</span> : "em dia", href: `/documentos?departamento=${id}` })),
    ] };
  }

  const visibleIds = new Set(scopeDocs.map((d) => d.id));
  const activity = auditLogs.filter((l) => l.actorId === me || (l.entityId && visibleIds.has(l.entityId)));
  const showCharts = manager;
  const monthly = showCharts ? monthlyDocumentSeries(docs, registries, 6, now) : [];
  const statusDist = showCharts
    ? Object.entries(docs.reduce<Record<string, number>>((m, d) => { m[d.status] = (m[d.status] ?? 0) + 1; return m; }, {}))
        .map(([k, v]) => ({ name: DOCUMENT_STATUS[k as Document["status"]].label, value: v })).sort((a, b) => b.value - a.value)
    : [];
  const statusTop = statusDist.slice(0, 6);
  const others = statusDist.slice(6).reduce((s, x) => s + x.value, 0);
  const myRegistries = registries.filter((r) => r.responsibleId === me && !REGISTRY_DONE.includes(r.status));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <Header name={ctx.employee.name} roleId={role} subtitle="Acompanhe os seus documentos, processos e aprovações." />
        <div className="flex items-center gap-2 text-[13px] text-muted-foreground"><EmployeeAvatar employee={employee.get(me)} size="xs" /> {ctx.role.name}</div>
      </div>
      <Kpis items={kpis} />
      <QuickActions actions={[
        { label: "Novo Documento", href: "/documentos/novo", icon: <FilePlus2 />, primary: true, show: can(ctx, "documentos.elaborar") || can(ctx, "documentos.registar") },
        { label: "Consultar Aprovações", href: "/aprovacoes", icon: <CheckSquare />, show: can(ctx, "aprovacoes.decidir") },
        { label: "Caixa de Entrada", href: "/caixa-de-entrada", icon: <Inbox />, show: !can(ctx, "aprovacoes.decidir") },
        { label: "Protocolo e Correspondências", href: "/protocolo-correspondencias", icon: <Stamp /> },
        { label: "Pesquisar no Arquivo", href: "/arquivo", icon: <Search /> },
      ]} />
      <AttentionTable rows={attention.slice(0, 8)} title="Documentos que necessitam de atenção" description="Recebidos, em atraso, a aguardar a sua decisão ou devolvidos." />
      <div className="grid gap-4 xl:grid-cols-3">
        <SidePanel {...panel} />
        <SidePanel title="Correspondência a seu cargo" icon={<Stamp />} footer={{ label: "Ver", href: "/protocolo-correspondencias" }} empty="Sem correspondência atribuída."
          items={myRegistries.slice(0, 5).map((r) => ({ label: r.subject, sub: `${r.protocolNumber}${r.receiptConfirmed ? "" : " · recepção por confirmar"}`, href: `/protocolo-correspondencias/${r.id}`, value: <DeadlineBadge deadline={r.deadline} /> }))} />
        <SidePanel title="Mensagens não lidas" icon={<MessageSquareText />} testId="mensagens-nao-lidas" footer={{ label: "Mensagens", href: "/mensagens" }} empty="Não tem mensagens por ler."
          items={unreadPanel(conversations, (id) => employee.get(id)?.name)} />
      </div>
      <ActivityFeed logs={activity} title="Actividade recente" limit={6} />
      {showCharts && (
        <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
          <ChartCard title="Evolução documental" description="Documentos criados e tratados nos últimos 6 meses" icon={<FileText />}>
            <TrendAreaChart data={monthly} xKey="mes" series={[{ key: "criados", name: "Criados" }, { key: "tratados", name: "Tratados" }]} />
          </ChartCard>
          <ChartCard title="Distribuição por estado" description="Documentos a que tem acesso" icon={<Archive />}>
            <DonutChart data={others ? [...statusTop, { name: "Outros", value: others }] : statusTop} centerLabel="documentos" centerValue={docs.length} />
          </ChartCard>
        </div>
      )}
    </div>
  );
}

export function OverviewDashboard() {
  const ctx = useAccess();
  if (!ctx) return null;
  if (ctx.role.id === "pca") return <PcaDashboard ctx={ctx} />;
  if (ctx.role.id === "secretariado" || ctx.role.id === "apoio_tecnico" || canRegisterOfficial(ctx)) return <SupportDashboard ctx={ctx} />;
  return <StandardDashboard ctx={ctx} />;
}
