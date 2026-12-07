"use client";
import * as React from "react";
import Link from "next/link";
import { CalendarDays, CheckSquare, Clock, FilePen, FilePlus2, FileText, FolderKanban, FolderPlus, Inbox, ListChecks, Star, Timer } from "lucide-react";
import { ROLES } from "@/config/roles";
import { EmployeeAvatar } from "@/components/common/avatar";
import { MetricCard } from "@/components/common/metric-card";
import { ApprovalQueue, DocumentListCard, ProcessListCard, TaskListCard } from "@/components/dashboard/widgets";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { useAccess } from "@/hooks/use-access";
import { useMyInbox, useMyPendingApprovals, useVisibleDocuments, useVisibleProcesses } from "@/hooks/use-visible";
import { employeeProductivity, isDocOpen, isDocOverdue, isProcActive, isTaskOverdue } from "@/lib/metrics";
import { can } from "@/lib/permissions";
import { formatLongDate, formatTime } from "@/lib/utils/dates";
import { cn } from "@/lib/utils/cn";
import { useData } from "@/stores/data-store";

export default function MinhaAreaPage() {
  const ctx = useAccess()!;
  const me = ctx.employee;
  const docs = useVisibleDocuments();
  const procs = useVisibleProcesses();
  const inbox = useMyInbox();
  const approvals = useMyPendingApprovals();
  const tasks = useData((s) => s.tasks);
  const meetings = useData((s) => s.meetings);
  const allDocs = useData((s) => s.documents);
  const allProcs = useData((s) => s.processes);
  const now = new Date();
  const week = new Date(now.getTime() + 7 * 86400000);

  const myDocs = docs.filter((d) => d.responsibleId === me.id && isDocOpen(d)).sort((a, b) => (a.deadline ?? "9").localeCompare(b.deadline ?? "9"));
  const drafts = docs.filter((d) => d.authorId === me.id && d.status === "rascunho");
  const favs = docs.filter((d) => d.favoriteOf.includes(me.id));
  const myProcs = procs.filter((p) => isProcActive(p) && (p.currentResponsibleId === me.id || p.createdById === me.id));
  const myTasks = tasks.filter((t) => t.assigneeId === me.id && t.status !== "concluido").sort((a, b) => a.deadline.localeCompare(b.deadline));
  const unreadInbox = inbox.filter((i) => !i.read).length;
  const myMeetings = meetings.filter((m) => m.participantIds.includes(me.id) && new Date(m.date) >= now && new Date(m.date) <= week && m.status !== "cancelada").sort((a, b) => a.date.localeCompare(b.date));
  const deadlines = [
    ...myDocs.filter((d) => d.deadline && new Date(d.deadline) <= week).map((d) => ({ id: d.id, label: d.title, at: d.deadline!, href: `/documentos/${d.id}`, kind: "Documento", late: isDocOverdue(d, now) })),
    ...myTasks.filter((t) => new Date(t.deadline) <= week).map((t) => ({ id: t.id, label: t.title, at: t.deadline, href: `/tarefas?tarefa=${t.id}`, kind: "Tarefa", late: isTaskOverdue(t, now) })),
  ].sort((a, b) => a.at.localeCompare(b.at)).slice(0, 8);
  const perf = employeeProductivity(me, allDocs, allProcs, tasks);

  return (
    <div className="space-y-4">
      <Card className="flex flex-wrap items-center gap-4 p-5">
        <EmployeeAvatar employee={me} size="xl" />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">Minha área de trabalho</p>
          <h1 className="text-xl font-semibold tracking-tight">{me.name}</h1>
          <p className="text-[13px] text-muted-foreground">{me.position} · {ROLES[ctx.role.id].name}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {can(ctx, "documentos.elaborar") && <Button asChild><Link href="/documentos/novo"><FilePlus2 /> Novo documento</Link></Button>}
          {can(ctx, "documentos.elaborar") && <Button variant="outline" asChild><Link href="/processos/novo"><FolderPlus /> Iniciar processo</Link></Button>}
          <Button variant="outline" asChild><Link href="/tarefas"><ListChecks /> Tarefas</Link></Button>
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
        <MetricCard label="Caixa de entrada" value={unreadInbox} hint="por ler" icon={<Inbox />} href="/caixa-de-entrada" />
        <MetricCard label="Aprovações" value={approvals.length} hint="a aguardar decisão" icon={<CheckSquare />} href="/aprovacoes" tone={approvals.length ? "warning" : "default"} />
        <MetricCard label="Documentos a meu cargo" value={myDocs.length} icon={<FileText />} href="/documentos?filtro=meus" />
        <MetricCard label="Processos" value={myProcs.length} icon={<FolderKanban />} href="/processos?filtro=meus" />
        <MetricCard label="Tarefas abertas" value={myTasks.length} icon={<ListChecks />} href="/tarefas" />
        <MetricCard label="Rascunhos" value={drafts.length} icon={<FilePen />} href="/documentos?estado=rascunho" />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-1">
          <CardHeader title="Prazos desta semana" icon={<Timer />} />
          <ul className="divide-y divide-border px-2 pb-2">
            {deadlines.length === 0 && <li className="px-2 py-6 text-center text-[13px] text-muted-foreground">Sem prazos nos próximos 7 dias.</li>}
            {deadlines.map((d) => (
              <li key={d.kind + d.id}><Link href={d.href} className="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-muted">
                <span className={cn("w-14 shrink-0 text-center text-xs font-semibold", d.late ? "text-danger" : "text-primary")}>{new Date(d.at).toLocaleDateString("pt-PT", { day: "2-digit", month: "2-digit" })}</span>
                <span className="min-w-0 flex-1"><span className="block truncate text-[13px] font-medium">{d.label}</span><span className="text-[11.5px] text-muted-foreground">{d.kind}{d.late && " · atrasado"}</span></span>
              </Link></li>
            ))}
          </ul>
        </Card>
        <Card>
          <CardHeader title="Reuniões (7 dias)" icon={<CalendarDays />} action={<Button variant="link" asChild><Link href="/calendario">Calendário</Link></Button>} />
          <ul className="divide-y divide-border px-2 pb-2">
            {myMeetings.length === 0 && <li className="px-2 py-6 text-center text-[13px] text-muted-foreground">Sem reuniões agendadas.</li>}
            {myMeetings.slice(0, 6).map((m) => <li key={m.id}><Link href={`/reunioes/${m.id}`} className="block rounded-lg px-2 py-2 hover:bg-muted"><p className="truncate text-[13px] font-medium">{m.title}</p><p className="text-[11.5px] text-muted-foreground">{formatLongDate(m.date)}, {formatTime(m.date)} · {m.location}</p></Link></li>)}
          </ul>
        </Card>
        <Card>
          <CardHeader title="O meu desempenho" description="Indicadores pessoais de apoio" icon={<Clock />} />
          <div className="grid grid-cols-2 gap-3 px-4 pb-4 text-center">
            {[["Tratados", perf.treated], ["Pendentes", perf.pending], ["Tempo médio", `${perf.avgDays} d`], ["Cumprimento", `${perf.compliance}%`]].map(([l, v]) => <div key={String(l)} className="rounded-lg bg-muted/60 p-3"><p className="text-lg font-semibold tabular-nums">{v}</p><p className="text-xs text-muted-foreground">{l}</p></div>)}
          </div>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        {approvals.length > 0 && <ApprovalQueue approvals={approvals} title="A aguardar a minha decisão" />}
        <DocumentListCard docs={myDocs} title="Documentos a meu cargo" href="/documentos?filtro=meus" icon={<FileText />} />
        <ProcessListCard processes={myProcs} title="Os meus processos" />
        <TaskListCard tasks={myTasks} title="As minhas tarefas" />
        {drafts.length > 0 && <DocumentListCard docs={drafts} title="Rascunhos" href="/documentos?estado=rascunho" icon={<FilePen />} showStatus={false} />}
        {favs.length > 0 && <DocumentListCard docs={favs} title="Favoritos" href="/documentos/favoritos" icon={<Star />} />}
      </div>
    </div>
  );
}
