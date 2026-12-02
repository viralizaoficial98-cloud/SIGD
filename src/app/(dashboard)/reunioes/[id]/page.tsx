"use client";
import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, BookCheck, CalendarClock, CalendarX2, CheckCircle2, FileText, Gavel, ListChecks, ListOrdered, MapPin, Megaphone, Plus, Printer, Save, Send, Users } from "lucide-react";
import { AccessDenied } from "@/components/layout/access-denied";
import { EmployeeAvatar } from "@/components/common/avatar";
import { ConfidentialityBadge, DeadlineBadge, StatusBadge } from "@/components/common/badges";
import { EmptyState } from "@/components/common/empty-state";
import { PersonSelect } from "@/components/common/person-select";
import { DocumentPaper } from "@/components/documents/document-paper";
import { RichEditor } from "@/components/editor/rich-editor";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/input";
import { Tabs, TabsContent, UnderlineTabsList, UnderlineTabsTrigger } from "@/components/ui/menu";
import { useAccess } from "@/hooks/use-access";
import { useLookups } from "@/hooks/use-visible";
import { canViewMeeting } from "@/lib/permissions";
import { addDays, formatDate, formatLongDate, formatTime, fromInputDate, toInputDate } from "@/lib/utils/dates";
import { printArea } from "@/lib/utils/download";
import { services } from "@/services";
import { useData } from "@/stores/data-store";
import type { Meeting } from "@/types";

export default function MeetingPage() {
  const { id } = useParams<{ id: string }>();
  const ctx = useAccess();
  const m = useData((s) => s.meetings.find((x) => x.id === id));
  if (!m) return <Card className="mx-auto mt-10 max-w-lg"><EmptyState icon={<CalendarX2 />} title="Reunião não encontrada" action={<Button asChild variant="outline"><Link href="/reunioes"><ArrowLeft /> Voltar</Link></Button>} /></Card>;
  if (!canViewMeeting(ctx, m)) return <AccessDenied resource={`Reunião «${m.title}»`} />;
  return <Detail m={m} />;
}

const MINUTES_LABEL = { por_elaborar: "Por elaborar", rascunho: "Rascunho", em_aprovacao: "Em aprovação", publicada: "Publicada" } as const;

function Detail({ m }: { m: Meeting }) {
  const router = useRouter();
  const ctx = useAccess()!;
  const { employee, document } = useLookups();
  const tasks = useData((s) => s.tasks);
  const [tab, setTab] = React.useState(m.status === "realizada" || m.minutes.status !== "por_elaborar" ? "acta" : "agenda");
  const [agendaItem, setAgendaItem] = React.useState("");
  const [person, setPerson] = React.useState("");
  const [minutes, setMinutes] = React.useState(m.minutes.content || defaultMinutes(m, employee));
  const [del, setDel] = React.useState({ text: "", resp: "", deadline: toInputDate(addDays(new Date(), 14)) });
  const organizer = m.organizerId === ctx.employee.id || ["pca", "secretariado"].includes(ctx.role.id);
  const canPublish = ["pca", "admin_af", "admin_op"].includes(ctx.role.id) || m.organizerId === ctx.employee.id;
  const minutesLocked = m.minutes.status === "publicada";

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <button onClick={() => router.back()} className="mb-2 inline-flex items-center gap-1 text-[13px] text-muted-foreground hover:text-foreground"><ArrowLeft className="size-3.5" /> Voltar</button>
          <div className="flex flex-wrap items-center gap-2"><Badge tone="neutral">{m.kind}</Badge><StatusBadge kind="meeting" status={m.status} /><ConfidentialityBadge level={m.confidentiality} /></div>
          <h1 className="mt-1.5 text-xl font-semibold tracking-tight sm:text-2xl">{m.title}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground"><span className="flex items-center gap-1"><CalendarClock className="size-3.5" />{formatLongDate(m.date)}, {formatTime(m.date)}–{formatTime(m.endDate)}</span><span className="flex items-center gap-1"><MapPin className="size-3.5" />{m.location}</span><span>Organizador: {employee.get(m.organizerId)?.name}</span></p>
        </div>
        {organizer && (
          <div className="flex flex-wrap gap-2">
            {m.status === "agendada" && <Button onClick={() => { services.meetings.convoke(m.id); toast.success("Convocatória enviada", { description: `${m.participantIds.length} participantes notificados (simulação).` }); }}><Megaphone /> Convocar</Button>}
            {["agendada", "convocada"].includes(m.status) && <Button variant="outline" onClick={() => { services.meetings.markHeld(m.id); setTab("acta"); toast.success("Reunião marcada como realizada"); }}><CheckCircle2 /> Marcar como realizada</Button>}
          </div>
        )}
      </div>

      <Card className="overflow-hidden">
        <Tabs value={tab} onValueChange={setTab}>
          <UnderlineTabsList className="scrollbar-none overflow-x-auto px-3">
            <UnderlineTabsTrigger value="agenda"><ListOrdered className="size-3.5" /> Ordem de trabalhos</UnderlineTabsTrigger>
            <UnderlineTabsTrigger value="participantes"><Users className="size-3.5" /> Participantes <span className="text-[11px] text-muted-foreground">{m.participantIds.length}</span></UnderlineTabsTrigger>
            <UnderlineTabsTrigger value="documentos"><FileText className="size-3.5" /> Documentos de apoio</UnderlineTabsTrigger>
            <UnderlineTabsTrigger value="acta"><BookCheck className="size-3.5" /> Acta</UnderlineTabsTrigger>
            <UnderlineTabsTrigger value="deliberacoes"><Gavel className="size-3.5" /> Deliberações <span className="text-[11px] text-muted-foreground">{m.deliberations.length}</span></UnderlineTabsTrigger>
          </UnderlineTabsList>

          <TabsContent value="agenda" className="space-y-3 p-5">
            <ol className="space-y-2">
              {m.agenda.map((a, i) => (
                <li key={a.id} className="flex items-center gap-3 rounded-lg border border-border px-3 py-2.5">
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-accent text-[13px] font-semibold text-primary">{i + 1}</span>
                  <span className="flex-1 text-[13.5px] font-medium">{a.title}</span>
                  <span className="hidden items-center gap-1.5 text-xs text-muted-foreground sm:flex"><EmployeeAvatar employee={employee.get(a.presenterId)} size="xs" />{employee.get(a.presenterId)?.name.split(" ")[0]} · {a.durationMin} min</span>
                </li>
              ))}
            </ol>
            {m.agenda.length === 0 && <p className="text-[13px] text-muted-foreground">Sem pontos na ordem de trabalhos.</p>}
            {organizer && !minutesLocked && (
              <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (agendaItem.trim().length < 3) return; services.meetings.addAgendaItem(m.id, agendaItem.trim()); setAgendaItem(""); toast.success("Ponto adicionado"); }}>
                <Input value={agendaItem} onChange={(e) => setAgendaItem(e.target.value)} placeholder="Novo ponto da ordem de trabalhos" aria-label="Novo ponto" /><Button type="submit" variant="outline"><Plus /> Adicionar</Button>
              </form>
            )}
          </TabsContent>

          <TabsContent value="participantes" className="space-y-3 p-5">
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {m.participantIds.map((id) => { const e = employee.get(id); return <div key={id} className="flex items-center gap-3 rounded-lg border border-border px-3 py-2"><EmployeeAvatar employee={e} size="sm" /><div className="min-w-0"><p className="truncate text-[13px] font-medium">{e?.name}</p><p className="truncate text-xs text-muted-foreground">{e?.position}</p></div>{id === m.organizerId && <Badge tone="brand" className="ml-auto">Organizador</Badge>}</div>; })}
            </div>
            {organizer && (
              <div className="flex gap-2"><PersonSelect value={person} onChange={setPerson} placeholder="Adicionar participante…" /><Button variant="outline" disabled={!person} onClick={() => { services.meetings.addParticipants(m.id, [person]); setPerson(""); toast.success("Participante adicionado"); }}><Plus /> Adicionar</Button></div>
            )}
          </TabsContent>

          <TabsContent value="documentos" className="space-y-2 p-5">
            {m.supportDocIds.length === 0 && <p className="text-[13px] text-muted-foreground">Sem documentos de apoio associados.</p>}
            {m.supportDocIds.map((id) => { const d = document.get(id); return d ? <Link key={id} href={`/documentos/${id}`} className="flex items-center gap-3 rounded-lg border border-border px-3 py-2.5 hover:bg-muted"><FileText className="size-5 text-primary" /><span className="min-w-0 flex-1"><span className="block truncate text-[13.5px] font-medium">{d.title}</span><span className="font-mono text-xs text-muted-foreground">{d.reference}</span></span><StatusBadge status={d.status} /></Link> : null; })}
          </TabsContent>

          <TabsContent value="acta" className="space-y-4 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[13px]">Estado da acta: <Badge tone={m.minutes.status === "publicada" ? "success" : m.minutes.status === "em_aprovacao" ? "warning" : "muted"}>{MINUTES_LABEL[m.minutes.status]}</Badge>{m.minutes.publishedAt && <span className="ml-2 text-xs text-muted-foreground">Publicada a {formatDate(m.minutes.publishedAt)} · aprovada por {employee.get(m.minutes.approvedById ?? "")?.name}</span>}</p>
              <div className="flex flex-wrap gap-2">
                {!minutesLocked && organizer && <Button variant="outline" size="sm" onClick={() => { services.meetings.saveMinutes(m.id, minutes); toast.success("Acta guardada"); }}><Save /> Guardar</Button>}
                {["rascunho"].includes(m.minutes.status) && organizer && <Button size="sm" onClick={() => { services.meetings.saveMinutes(m.id, minutes); services.meetings.requestMinutesApproval(m.id); toast.success("Acta submetida para aprovação"); }}><Send /> Submeter para aprovação</Button>}
                {m.minutes.status === "em_aprovacao" && canPublish && <Button size="sm" onClick={() => { services.meetings.publishMinutes(m.id); toast.success("Acta aprovada e publicada"); }}><CheckCircle2 /> Aprovar e publicar</Button>}
                {minutesLocked && <Button size="sm" variant="outline" onClick={() => printArea()}><Printer /> Imprimir</Button>}
              </div>
            </div>
            {m.minutes.status === "por_elaborar" && !["realizada"].includes(m.status) ? (
              <EmptyState icon={<BookCheck />} title="Acta por elaborar" description="A acta fica disponível para edição depois de a reunião ser marcada como realizada." compact />
            ) : minutesLocked || !organizer ? (
              <div className="overflow-auto rounded-xl bg-[#e9eeeb] p-4 dark:bg-[#0c1511]" data-print-root>
                <DocumentPaper reference={`ACTA/${m.id.toUpperCase()}`} title={`Acta — ${m.title}`} typeId="acta" unitName={m.kind} date={m.date} confidentiality={m.confidentiality} content={m.minutes.content || minutes} zoom={0.9} />
              </div>
            ) : (
              <RichEditor value={minutes} onChange={setMinutes} minHeight={360} />
            )}
          </TabsContent>

          <TabsContent value="deliberacoes" className="space-y-3 p-5">
            {m.deliberations.length === 0 && <p className="text-[13px] text-muted-foreground">Sem deliberações registadas.</p>}
            {m.deliberations.map((d) => {
              const task = tasks.find((t) => t.id === d.taskId);
              return (
                <div key={d.id} className="flex flex-col gap-2 rounded-lg border border-border px-4 py-3 sm:flex-row sm:items-center">
                  <Gavel className="size-4 shrink-0 text-primary" />
                  <div className="min-w-0 flex-1"><p className="text-[13.5px] font-medium">{d.text}</p><p className="text-xs text-muted-foreground">Responsável: {employee.get(d.responsibleId)?.name} · prazo {formatDate(d.deadline)}</p></div>
                  <DeadlineBadge deadline={d.deadline} done={task?.status === "concluido"} />
                  {task ? <Button asChild size="sm" variant="ghost"><Link href={`/tarefas?tarefa=${task.id}`}><ListChecks /> Ver tarefa</Link></Button> : organizer && <Button size="sm" variant="outline" onClick={() => { services.meetings.createTaskFromDeliberation(m.id, d.id); toast.success("Tarefa criada a partir da deliberação"); }}><ListChecks /> Criar tarefa</Button>}
                </div>
              );
            })}
            {organizer && (
              <div className="grid gap-2 rounded-lg border border-dashed border-border p-3 sm:grid-cols-[1fr_220px_150px_auto] sm:items-end">
                <Field label="Nova deliberação" htmlFor="dl-t"><Input id="dl-t" value={del.text} onChange={(e) => setDel({ ...del, text: e.target.value })} placeholder="Ex.: Elaborar plano de contingência" /></Field>
                <Field label="Responsável" htmlFor="dl-r"><PersonSelect id="dl-r" value={del.resp} onChange={(v) => setDel({ ...del, resp: v })} /></Field>
                <Field label="Prazo" htmlFor="dl-d"><Input id="dl-d" type="date" value={del.deadline} onChange={(e) => setDel({ ...del, deadline: e.target.value })} /></Field>
                <Button disabled={del.text.trim().length < 5 || !del.resp} onClick={() => { services.meetings.addDeliberation(m.id, del.text.trim(), del.resp, fromInputDate(del.deadline)); setDel({ ...del, text: "", resp: "" }); toast.success("Deliberação registada"); }}><Plus /> Registar</Button>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </Card>
    </div>
  );
}

function defaultMinutes(m: Meeting, employee: Map<string, { name: string }>) {
  return `<h2>Acta da ${m.kind}</h2><p>Aos ${formatLongDate(m.date)}, pelas ${formatTime(m.date)}, reuniu em ${m.location} a ${m.kind}, com a presença de: ${m.participantIds.map((id) => employee.get(id)?.name).filter(Boolean).join(", ")}.</p><h3>Ordem de trabalhos</h3><ol>${m.agenda.map((a) => `<li>${a.title}</li>`).join("")}</ol><h3>Discussão e deliberações</h3><p></p><p>Nada mais havendo a tratar, foi encerrada a reunião, da qual se lavrou a presente acta.</p>`;
}
