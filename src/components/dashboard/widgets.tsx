"use client";
import * as React from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight, CalendarClock, CheckSquare, FileSignature, FileText, FolderKanban, ListChecks, MapPin, TimerOff, Users } from "lucide-react";
import { AUDIT_ACTION } from "@/config/labels";
import { EmployeeAvatar } from "@/components/common/avatar";
import { DeadlineBadge, PriorityBadge, StatusBadge } from "@/components/common/badges";
import { EmptyState } from "@/components/common/empty-state";
import { FileIcon } from "@/components/common/file-icon";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader } from "@/components/ui/card";
import { Progress } from "@/components/ui/misc";
import { useLookups } from "@/hooks/use-visible";
import { cn } from "@/lib/utils/cn";
import { daysBetween, formatDate, formatRelative, formatTime } from "@/lib/utils/dates";
import { formatCompactKz } from "@/lib/utils/format";
import type { Approval, AuditLog, Contract, Document, Meeting, Process, Task } from "@/types";

function ViewAll({ href, label = "Ver todos" }: { href: string; label?: string }) {
  return <Link href={href} className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">{label} <ArrowRight className="size-3" /></Link>;
}

export function ApprovalQueue({ approvals, title = "Aprovações pendentes", limit = 5, className }: { approvals: Approval[]; title?: string; limit?: number; className?: string }) {
  const { document, employee } = useLookups();
  const list = [...approvals].sort((a, b) => (a.dueAt ?? "9").localeCompare(b.dueAt ?? "9")).slice(0, limit);
  return (
    <Card className={className}>
      <CardHeader title={title} description={`${approvals.length} a aguardar decisão`} icon={<CheckSquare />} action={<ViewAll href="/aprovacoes" />} />
      <ul className="divide-y divide-border border-t border-border">
        {list.map((a) => {
          const d = document.get(a.documentId);
          if (!d) return null;
          return (
            <li key={a.id}>
              <Link href={`/aprovacoes?id=${a.id}`} className="flex items-center gap-3 px-5 py-3 transition hover:bg-muted/50">
                <FileIcon kind={d.fileKind} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13.5px] font-medium">{d.title}</p>
                  <p className="truncate text-xs text-muted-foreground">{d.reference} · {employee.get(a.requestedById)?.name}</p>
                </div>
                <div className="hidden flex-col items-end gap-1 sm:flex">
                  <PriorityBadge priority={d.priority} />
                  <DeadlineBadge deadline={a.dueAt} />
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
      {list.length === 0 && <EmptyState icon={<CheckSquare />} title="Sem aprovações pendentes" description="Todas as decisões estão em dia." compact />}
    </Card>
  );
}

export function DocumentListCard({ docs, title, description, href = "/documentos", limit = 5, icon, className, showStatus = true }: { docs: Document[]; title: string; description?: string; href?: string; limit?: number; icon?: React.ReactNode; className?: string; showStatus?: boolean }) {
  const { employee } = useLookups();
  return (
    <Card className={className}>
      <CardHeader title={title} description={description} icon={icon ?? <FileText />} action={<ViewAll href={href} />} />
      <ul className="divide-y divide-border border-t border-border">
        {docs.slice(0, limit).map((d) => (
          <li key={d.id}>
            <Link href={`/documentos/${d.id}`} className="flex items-center gap-3 px-5 py-3 transition hover:bg-muted/50">
              <FileIcon kind={d.fileKind} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13.5px] font-medium">{d.title}</p>
                <p className="truncate text-xs text-muted-foreground">{d.reference} · {employee.get(d.responsibleId)?.name}</p>
              </div>
              <div className="hidden shrink-0 flex-col items-end gap-1 sm:flex">
                {showStatus && <StatusBadge status={d.status} />}
                <DeadlineBadge deadline={d.deadline} done={!["registado", "em_analise", "a_aguardar_parecer", "a_aguardar_aprovacao", "devolvido", "a_aguardar_assinatura", "rascunho"].includes(d.status)} />
              </div>
            </Link>
          </li>
        ))}
      </ul>
      {docs.length === 0 && <EmptyState icon={<FileText />} title="Sem documentos" description="Não existem documentos nesta categoria." compact />}
    </Card>
  );
}

export function ProcessListCard({ processes, title, description, limit = 5, className }: { processes: Process[]; title: string; description?: string; limit?: number; className?: string }) {
  const { employee } = useLookups();
  return (
    <Card className={className}>
      <CardHeader title={title} description={description} icon={<FolderKanban />} action={<ViewAll href="/processos" />} />
      <ul className="divide-y divide-border border-t border-border">
        {processes.slice(0, limit).map((p) => {
          const done = p.steps.filter((s) => s.status === "concluida").length;
          const pct = (done / Math.max(1, p.steps.length)) * 100;
          const late = new Date(p.deadline) < new Date();
          return (
            <li key={p.id}>
              <Link href={`/processos/${p.id}`} className="block px-5 py-3 transition hover:bg-muted/50">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-[13.5px] font-medium">{p.subject}</p>
                    <p className="truncate text-xs text-muted-foreground">{p.reference} · {p.steps[p.currentStepIndex]?.name} · {employee.get(p.currentResponsibleId)?.name}</p>
                  </div>
                  <DeadlineBadge deadline={p.deadline} />
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <Progress value={pct} size="sm" tone={late ? "danger" : "brand"} />
                  <span className="w-10 text-right text-[11px] tabular-nums text-muted-foreground">{done}/{p.steps.length}</span>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
      {processes.length === 0 && <EmptyState icon={<FolderKanban />} title="Sem processos críticos" compact />}
    </Card>
  );
}

export function ActivityFeed({ logs, title = "Actividades recentes", limit = 7, className }: { logs: AuditLog[]; title?: string; limit?: number; className?: string }) {
  const { employee } = useLookups();
  return (
    <Card className={className}>
      <CardHeader title={title} description="Registo de operações na plataforma" icon={<Users />} />
      <ul className="space-y-3 border-t border-border px-5 py-4">
        {logs.slice(0, limit).map((l) => {
          const e = employee.get(l.actorId);
          return (
            <li key={l.id} className="flex gap-3">
              <EmployeeAvatar employee={e} size="sm" />
              <div className="min-w-0 flex-1 text-[13px]">
                <p className="leading-snug"><strong className="font-medium">{e?.name}</strong> <span className="text-muted-foreground">— {AUDIT_ACTION[l.action].label.toLowerCase()}</span></p>
                <p className="truncate text-xs text-muted-foreground">{l.entityLabel}</p>
              </div>
              <time className="shrink-0 text-[11px] text-muted-foreground">{formatRelative(l.at)}</time>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

export function AgendaCard({ meetings, title = "Agenda e próximas reuniões", className }: { meetings: Meeting[]; title?: string; className?: string }) {
  const upcoming = meetings.filter((m) => new Date(m.endDate) >= new Date() && m.status !== "cancelada").sort((a, b) => a.date.localeCompare(b.date)).slice(0, 4);
  return (
    <Card className={className}>
      <CardHeader title={title} icon={<CalendarClock />} action={<ViewAll href="/calendario" label="Calendário" />} />
      <ul className="space-y-2 border-t border-border px-5 py-4">
        {upcoming.map((m) => {
          const d = new Date(m.date);
          return (
            <li key={m.id}>
              <Link href={`/reunioes/${m.id}`} className="flex items-center gap-3 rounded-lg p-1.5 transition hover:bg-muted/60">
                <div className="grid w-12 shrink-0 place-items-center rounded-lg border border-border bg-accent/50 py-1.5 text-center">
                  <span className="text-[10px] font-medium uppercase text-primary">{d.toLocaleDateString("pt-PT", { month: "short" }).replace(".", "")}</span>
                  <span className="text-lg font-semibold leading-none">{d.getDate()}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13.5px] font-medium">{m.title}</p>
                  <p className="flex items-center gap-1 truncate text-xs text-muted-foreground">{formatTime(m.date)}–{formatTime(m.endDate)} · <MapPin className="size-3" /> {m.location}</p>
                </div>
                <StatusBadge kind="meeting" status={m.status} className="hidden sm:inline-flex" />
              </Link>
            </li>
          );
        })}
        {upcoming.length === 0 && <EmptyState icon={<CalendarClock />} title="Agenda livre" description="Sem reuniões agendadas." compact />}
      </ul>
    </Card>
  );
}

export interface AlertItem { id: string; tone: "danger" | "warning" | "info"; title: string; text: string; href: string }

export function AlertsCard({ alerts, className }: { alerts: AlertItem[]; className?: string }) {
  return (
    <Card className={className}>
      <CardHeader title="Alertas importantes" description="Situações que requerem atenção" icon={<AlertTriangle />} />
      <ul className="space-y-2 border-t border-border px-4 py-4">
        {alerts.slice(0, 5).map((a) => (
          <li key={a.id}>
            <Link href={a.href} className={cn("flex gap-3 rounded-lg border px-3 py-2.5 transition hover:shadow-card", a.tone === "danger" ? "border-danger/25 bg-danger-soft/60" : a.tone === "warning" ? "border-warning/30 bg-warning-soft/60" : "border-info/25 bg-info-soft/50")}>
              {a.tone === "danger" ? <TimerOff className="mt-0.5 size-4 shrink-0 text-danger" /> : <AlertTriangle className={cn("mt-0.5 size-4 shrink-0", a.tone === "warning" ? "text-[#b45309] dark:text-warning" : "text-info")} />}
              <div className="min-w-0">
                <p className="text-[13px] font-medium">{a.title}</p>
                <p className="truncate text-xs text-muted-foreground">{a.text}</p>
              </div>
            </Link>
          </li>
        ))}
        {alerts.length === 0 && <EmptyState icon={<AlertTriangle />} title="Sem alertas" compact />}
      </ul>
    </Card>
  );
}

export function ContractsExpiringCard({ contracts, className }: { contracts: Contract[]; className?: string }) {
  return (
    <Card className={className}>
      <CardHeader title="Contratos a vencer" description="Próximos 30 dias" icon={<FileSignature />} action={<ViewAll href="/contratos?filtro=a_vencer" />} />
      <ul className="divide-y divide-border border-t border-border">
        {contracts.slice(0, 5).map((c) => {
          const days = daysBetween(new Date(), c.endDate);
          return (
            <li key={c.id}>
              <Link href={`/contratos/${c.id}`} className="flex items-center gap-3 px-5 py-3 transition hover:bg-muted/50">
                <div className={cn("grid size-10 shrink-0 place-items-center rounded-lg text-center leading-none", days <= 7 ? "bg-danger-soft text-danger" : "bg-warning-soft text-[#b45309] dark:text-warning")}>
                  <span><span className="block text-sm font-bold">{days}</span><span className="text-[9px]">dias</span></span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13.5px] font-medium">{c.entity}</p>
                  <p className="truncate text-xs text-muted-foreground">{c.number} · termina a {formatDate(c.endDate)}</p>
                </div>
                {c.value > 0 && <span className="hidden text-xs font-medium tabular-nums text-muted-foreground sm:block">{formatCompactKz(c.value)}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
      {contracts.length === 0 && <EmptyState icon={<FileSignature />} title="Nenhum contrato a vencer" compact />}
    </Card>
  );
}

export function DelayedDepartmentsCard({ rows, className }: { rows: { id: string; name: string; atrasados: number; processos: number; cumprimento: number }[]; className?: string }) {
  const list = rows.filter((r) => r.atrasados > 0).sort((a, b) => b.atrasados - a.atrasados).slice(0, 6);
  const max = Math.max(1, ...list.map((r) => r.atrasados));
  return (
    <Card className={className}>
      <CardHeader title="Departamentos com atrasos" description="Documentos e processos fora do prazo" icon={<TimerOff />} action={<ViewAll href="/produtividade" label="Produtividade" />} />
      <ul className="space-y-3 border-t border-border px-5 py-4">
        {list.map((r) => (
          <li key={r.id}>
            <Link href={`/departamentos/${r.id}`} className="block">
              <div className="mb-1 flex items-center justify-between text-[13px]">
                <span className="truncate font-medium">{r.name}</span>
                <span className="shrink-0 text-xs text-muted-foreground"><strong className="text-danger">{r.atrasados}</strong> atrasados · {r.cumprimento}% no prazo</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-danger/80 transition-[width] duration-700" style={{ width: `${(r.atrasados / max) * 100}%` }} /></div>
            </Link>
          </li>
        ))}
        {list.length === 0 && <EmptyState icon={<TimerOff />} title="Sem atrasos" compact />}
      </ul>
    </Card>
  );
}

export function TaskListCard({ tasks, title = "Tarefas", className, limit = 5 }: { tasks: Task[]; title?: string; className?: string; limit?: number }) {
  const { employee } = useLookups();
  return (
    <Card className={className}>
      <CardHeader title={title} description={`${tasks.length} em aberto`} icon={<ListChecks />} action={<ViewAll href="/tarefas" />} />
      <ul className="divide-y divide-border border-t border-border">
        {tasks.slice(0, limit).map((t) => {
          const done = t.checklist.filter((c) => c.done).length;
          return (
            <li key={t.id}>
              <Link href={`/tarefas?tarefa=${t.id}`} className="flex items-center gap-3 px-5 py-3 transition hover:bg-muted/50">
                <EmployeeAvatar employee={employee.get(t.assigneeId)} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13.5px] font-medium">{t.title}</p>
                  <p className="text-xs text-muted-foreground">{done}/{t.checklist.length} itens · <StatusBadge kind="task" status={t.status} className="ml-1 align-middle" /></p>
                </div>
                <DeadlineBadge deadline={t.deadline} done={t.status === "concluido"} />
              </Link>
            </li>
          );
        })}
      </ul>
      {tasks.length === 0 && <EmptyState icon={<ListChecks />} title="Sem tarefas em aberto" compact />}
    </Card>
  );
}

export function QuickStat({ label, value, tone = "default" }: { label: string; value: React.ReactNode; tone?: "default" | "danger" | "warning" }) {
  return (
    <div className="rounded-lg border border-border bg-card px-3 py-2.5">
      <p className="text-[11.5px] text-muted-foreground">{label}</p>
      <p className={cn("text-lg font-semibold tabular-nums", tone === "danger" && "text-danger", tone === "warning" && "text-[#b45309] dark:text-warning")}>{value}</p>
    </div>
  );
}

export { Badge };
