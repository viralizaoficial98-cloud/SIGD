"use client";
import * as React from "react";
import Link from "next/link";
import { StartChatButton } from "@/components/messages/start-chat-button";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Archive, ArrowLeft, Check, CheckCircle2, CircleDot, Clock, CornerUpLeft, FileText, FolderX, GitBranch, Hourglass, MessageSquare, PenLine, Play, RotateCcw, Send, ThumbsUp, Workflow, XCircle,
} from "lucide-react";
import { AccessDenied } from "@/components/layout/access-denied";
import { AvatarStack, EmployeeAvatar } from "@/components/common/avatar";
import { ConfidentialityBadge, DeadlineBadge, PriorityBadge, StatusBadge } from "@/components/common/badges";
import { EmptyState } from "@/components/common/empty-state";
import { ActivityTimeline } from "@/components/common/timeline";
import { TextPromptDialog } from "@/components/documents/workflow-dialogs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, UnderlineTabsList, UnderlineTabsTrigger } from "@/components/ui/menu";
import { Progress } from "@/components/ui/misc";
import { useAccess } from "@/hooks/use-access";
import { useLookups } from "@/hooks/use-visible";
import { canActOnProcessStep, canViewProcess, canViewDocument, can, canAccessRoute } from "@/lib/permissions";
import { isProcActive, isProcOverdue, processStepDurationDays } from "@/lib/metrics";
import { formatDate, formatDateTime } from "@/lib/utils/dates";
import { formatKz } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import { services } from "@/services";
import { useData } from "@/stores/data-store";
import type { Process, ProcessStep } from "@/types";

const KIND_LABEL: Record<string, string> = { inicio: "Início", etapa: "Etapa", parecer: "Parecer", aprovacao: "Aprovação", paralelo: "Paralelo", condicao: "Condição", execucao: "Execução", assinatura: "Assinatura", fim: "Fim" };

export default function ProcessPage() {
  const { id } = useParams<{ id: string }>();
  const ctx = useAccess();
  const p = useData((s) => s.processes.find((x) => x.id === id));
  if (!p) return <Card className="mx-auto mt-10 max-w-lg"><EmptyState icon={<FolderX />} title="Processo não encontrado" action={<Button asChild variant="outline"><Link href="/processos"><ArrowLeft /> Voltar</Link></Button>} /></Card>;
  if (!canViewProcess(ctx, p)) return <AccessDenied resource={`Processo ${p.reference}`} />;
  return <ProcessDetail p={p} />;
}

function stepIcon(s: ProcessStep) {
  if (s.status === "concluida") return <Check className="size-4" />;
  if (s.status === "devolvida") return <CornerUpLeft className="size-4" />;
  if (s.status === "actual") return <CircleDot className="size-4" />;
  return <span className="size-1.5 rounded-full bg-current" />;
}

function ProcessDetail({ p }: { p: Process }) {
  const router = useRouter();
  const ctx = useAccess()!;
  const { employee, unit, document } = useLookups();
  const workflows = useData((s) => s.workflows);
  const wf = workflows.find((w) => w.id === p.workflowId);
  const now = new Date();
  const step = p.steps[p.currentStepIndex];
  const canAct = canActOnProcessStep(ctx, p);
  const isCreator = p.createdById === ctx.employee.id;
  const [dlg, setDlg] = React.useState<null | "avancar" | "obs" | "devolver" | "rejeitar" | "reenviar" | "comentar">(null);
  const [tab, setTab] = React.useState("percurso");
  const done = p.steps.filter((s) => s.status === "concluida").length;
  const late = isProcOverdue(p, now);
  const comments = p.history.filter((h) => h.kind === "comentario");

  const primary = step ? ({
    aprovacao: { label: "Aprovar", icon: <ThumbsUp /> },
    parecer: { label: "Emitir parecer", icon: <MessageSquare /> },
    execucao: { label: "Registar execução", icon: <Play /> },
    assinatura: { label: "Assinar", icon: <PenLine /> },
    fim: { label: "Arquivar processo", icon: <Archive /> },
  } as Record<string, { label: string; icon: React.ReactNode }>)[step.kind] ?? { label: "Concluir etapa e avançar", icon: <Send /> } : null;

  const act = (fn: () => void, msg: string) => { try { fn(); toast.success(msg); return true; } catch (e) { toast.error("Operação não permitida", { description: String(e) }); return false; } };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div className="min-w-0">
          <button onClick={() => router.back()} className="mb-2 inline-flex items-center gap-1 text-[13px] text-muted-foreground hover:text-foreground"><ArrowLeft className="size-3.5" /> Voltar</button>
          <div className="flex flex-wrap items-center gap-2"><span className="font-mono text-[13px] text-muted-foreground">{p.reference}</span><StatusBadge kind="process" status={p.status} /><PriorityBadge priority={p.priority} /><ConfidentialityBadge level={p.confidentiality} />{late && <Badge tone="danger" dot>Atrasado</Badge>}</div>
          <h1 className="mt-1.5 text-xl font-semibold tracking-tight sm:text-2xl">{p.subject}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{p.type} · {unit.get(p.originUnitId)?.name} · iniciado a {formatDate(p.createdAt)} por {employee.get(p.createdById)?.name}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canAct && p.status !== "devolvido" && primary && <Button onClick={() => setDlg("avancar")}>{primary.icon}{primary.label}</Button>}
          {canAct && p.status !== "devolvido" && step?.kind === "aprovacao" && <Button variant="outline" onClick={() => setDlg("obs")}><PenLine /> Aprovar c/ observações</Button>}
          {canAct && p.status !== "devolvido" && p.currentStepIndex > 0 && <Button variant="outline" onClick={() => setDlg("devolver")}><CornerUpLeft /> Devolver</Button>}
          {canAct && p.status !== "devolvido" && step?.kind === "aprovacao" && can(ctx, "aprovacoes.decidir") && <Button variant="destructive-outline" onClick={() => setDlg("rejeitar")}><XCircle /> Rejeitar</Button>}
          {p.status === "devolvido" && (isCreator || canAct) && <Button onClick={() => setDlg("reenviar")}><RotateCcw /> Corrigir e reenviar</Button>}
          {(() => { const other = [p.currentResponsibleId, p.createdById].find((id) => id !== ctx.employee.id); return other ? <StartChatButton employeeId={other} processId={p.id} label="Conversar com o Responsável" /> : null; })()}
          {wf && canAccessRoute(ctx, "/processos/workflows") && <Button variant="outline" asChild><Link href={`/processos/workflows?id=${wf.id}`}><Workflow /> Ver fluxo</Link></Button>}
        </div>
      </div>

      {/* Visualizador de percurso */}
      <Card className="p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div><p className="text-[13.5px] font-semibold">Percurso do processo</p><p className="text-xs text-muted-foreground">{done} de {p.steps.length} etapas concluídas · fluxo «{wf?.name}» (provisório)</p></div>
          <div className="flex w-full items-center gap-3 sm:w-64"><Progress value={(done / p.steps.length) * 100} tone={late ? "danger" : "brand"} /><span className="text-xs font-medium tabular-nums">{Math.round((done / p.steps.length) * 100)}%</span></div>
        </div>
        <div className="scrollbar-thin -mx-1 overflow-x-auto px-1 pb-2">
          <ol className="flex min-w-max items-start">
            {p.steps.map((s, i) => {
              const dur = processStepDurationDays(s, now);
              const overdue = s.status === "actual" && s.dueAt && new Date(s.dueAt) < now;
              return (
                <li key={s.id} className="flex items-start">
                  <div className="flex w-[150px] flex-col items-center text-center">
                    <span className={cn("relative grid size-9 place-items-center rounded-full border-2 transition",
                      s.status === "concluida" && "border-primary bg-primary text-primary-foreground",
                      s.status === "actual" && (overdue ? "border-danger bg-danger-soft text-danger" : "border-primary bg-accent text-primary"),
                      s.status === "devolvida" && "border-warning bg-warning-soft text-[#b45309]",
                      (s.status === "pendente" || s.status === "ignorada") && "border-border bg-card text-muted-foreground",
                    )}>
                      {s.status === "actual" && <span className={cn("absolute inset-0 rounded-full animate-pulse-ring", overdue ? "bg-danger/20" : "bg-primary/20")} />}
                      {stepIcon(s)}
                    </span>
                    <p className={cn("mt-2 line-clamp-2 px-1 text-[12.5px] font-medium leading-tight", s.status === "pendente" && "text-muted-foreground")}>{s.name}</p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">{KIND_LABEL[s.kind]}{s.unitId ? ` · ${unit.get(s.unitId)?.shortName}` : ""}</p>
                    {s.assigneeId && <span className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground"><EmployeeAvatar employee={employee.get(s.assigneeId)} size="xs" />{employee.get(s.assigneeId)?.name.split(" ")[0]}</span>}
                    <p className={cn("mt-1 text-[11px] tabular-nums", overdue ? "font-medium text-danger" : "text-muted-foreground")}>
                      {dur !== null ? `${dur.toFixed(1).replace(".", ",")} d` : `SLA ${s.slaDays} d`}{s.status === "actual" && s.dueAt ? ` · até ${formatDate(s.dueAt)}` : ""}
                    </p>
                  </div>
                  {i < p.steps.length - 1 && <span className={cn("mt-[18px] h-0.5 w-8 shrink-0 rounded-full", s.status === "concluida" ? "bg-primary" : "bg-border")} />}
                </li>
              );
            })}
          </ol>
        </div>
      </Card>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Card className="overflow-hidden">
          <Tabs value={tab} onValueChange={setTab}>
            <UnderlineTabsList className="scrollbar-none overflow-x-auto px-3">
              <UnderlineTabsTrigger value="percurso"><GitBranch className="size-3.5" /> Etapas</UnderlineTabsTrigger>
              <UnderlineTabsTrigger value="documentos"><FileText className="size-3.5" /> Documentos <span className="text-[11px] text-muted-foreground">{p.documentIds.length}</span></UnderlineTabsTrigger>
              <UnderlineTabsTrigger value="decisoes"><CheckCircle2 className="size-3.5" /> Decisões</UnderlineTabsTrigger>
              <UnderlineTabsTrigger value="historico"><Clock className="size-3.5" /> Histórico</UnderlineTabsTrigger>
              <UnderlineTabsTrigger value="comentarios"><MessageSquare className="size-3.5" /> Comentários</UnderlineTabsTrigger>
            </UnderlineTabsList>
            <TabsContent value="percurso" className="p-4">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-[13px]">
                  <thead className="text-left text-xs text-muted-foreground"><tr><th className="pb-2 font-medium">#</th><th className="pb-2 font-medium">Etapa</th><th className="pb-2 font-medium">Responsável</th><th className="pb-2 font-medium">Início</th><th className="pb-2 font-medium">Conclusão</th><th className="pb-2 font-medium">Duração / SLA</th><th className="pb-2 font-medium">Estado</th></tr></thead>
                  <tbody className="divide-y divide-border">
                    {p.steps.map((s, i) => {
                      const dur = processStepDurationDays(s, now);
                      const over = dur !== null && s.slaDays > 0 && dur > s.slaDays;
                      return (
                        <tr key={s.id} className={cn(s.status === "actual" && "bg-accent/40")}>
                          <td className="py-2.5 pr-2 tabular-nums text-muted-foreground">{i + 1}</td>
                          <td className="py-2.5 pr-2"><p className="font-medium">{s.name}</p>{s.notes && <p className="line-clamp-1 text-xs text-muted-foreground">“{s.notes}”</p>}</td>
                          <td className="py-2.5 pr-2">{s.assigneeId ? employee.get(s.assigneeId)?.name : "—"}</td>
                          <td className="py-2.5 pr-2 text-muted-foreground">{s.startedAt ? formatDate(s.startedAt) : "—"}</td>
                          <td className="py-2.5 pr-2 text-muted-foreground">{s.completedAt ? formatDate(s.completedAt) : "—"}</td>
                          <td className={cn("py-2.5 pr-2 tabular-nums", over && "font-medium text-danger")}>{dur !== null ? `${dur.toFixed(1).replace(".", ",")} / ${s.slaDays} d` : `— / ${s.slaDays} d`}</td>
                          <td className="py-2.5"><Badge tone={s.status === "concluida" ? "success" : s.status === "actual" ? "brand" : s.status === "devolvida" ? "warning" : "muted"}>{{ concluida: "Concluída", actual: "Em curso", pendente: "Pendente", devolvida: "Devolvida", ignorada: "Não aplicável" }[s.status]}</Badge></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </TabsContent>
            <TabsContent value="documentos" className="space-y-2 p-4">
              {p.documentIds.length === 0 && <EmptyState icon={<FileText />} title="Sem documentos associados" compact />}
              {p.documentIds.map((id) => {
                const d = document.get(id);
                if (!d) return null;
                const visible = canViewDocument(ctx, d);
                return visible ? (
                  <Link key={id} href={`/documentos/${id}`} className="flex items-center gap-3 rounded-lg border border-border px-3 py-2.5 hover:bg-muted"><FileText className="size-5 text-primary" /><div className="min-w-0 flex-1"><p className="truncate text-[13.5px] font-medium">{d.title}</p><p className="font-mono text-xs text-muted-foreground">{d.reference}</p></div><StatusBadge status={d.status} /></Link>
                ) : (
                  <div key={id} className="flex items-center gap-3 rounded-lg border border-dashed border-border px-3 py-2.5 text-[13px] text-muted-foreground"><FileText className="size-5" />{d.reference} — conteúdo restrito ao seu perfil</div>
                );
              })}
              {can(ctx, "processos.iniciar") && isProcActive(p) && <Button variant="outline" asChild className="mt-2"><Link href={`/documentos/novo?processo=${p.id}`}><FileText /> Criar documento no processo</Link></Button>}
            </TabsContent>
            <TabsContent value="decisoes" className="p-4">
              {p.decisions.length === 0 ? <p className="text-[13px] text-muted-foreground">Sem decisões registadas.</p> : (
                <ul className="space-y-3">
                  {[...p.decisions].reverse().map((d) => (
                    <li key={d.id} className="flex gap-3"><EmployeeAvatar employee={employee.get(d.actorId)} size="sm" /><div className="min-w-0 flex-1 rounded-lg bg-muted/50 px-3 py-2"><p className="text-[13px]"><strong className="font-medium">{employee.get(d.actorId)?.name}</strong> <Badge tone={d.decision === "rejeitado" ? "danger" : d.decision === "devolvido" ? "warning" : "success"} className="ml-1">{d.decision.replace("_", " ")}</Badge></p><p className="text-[13px] text-muted-foreground">{d.text}</p><p className="text-[11px] text-muted-foreground">{formatDateTime(d.at)}</p></div></li>
                  ))}
                </ul>
              )}
            </TabsContent>
            <TabsContent value="historico" className="max-h-[560px] overflow-y-auto p-4 scrollbar-thin"><ActivityTimeline items={[...p.history].reverse()} employees={employee} /></TabsContent>
            <TabsContent value="comentarios" className="space-y-3 p-4">
              {comments.length === 0 && <p className="text-[13px] text-muted-foreground">Sem comentários.</p>}
              {comments.map((c) => <div key={c.id} className="flex gap-2.5"><EmployeeAvatar employee={employee.get(c.actorId)} size="sm" /><div className="rounded-lg bg-muted/60 px-3 py-2"><p className="text-[12.5px] font-medium">{employee.get(c.actorId)?.name} <span className="font-normal text-muted-foreground">· {formatDateTime(c.at)}</span></p><p className="text-[13px]">{c.description}</p></div></div>)}
              <CommentBox onSend={(t) => act(() => services.processes.addComment(p.id, t), "Comentário adicionado")} />
            </TabsContent>
          </Tabs>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Resumo" />
            <dl className="space-y-2.5 border-t border-border p-4 text-[13px]">
              <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Etapa actual</dt><dd className="text-right font-medium">{step?.name ?? "—"}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Responsável</dt><dd className="flex items-center gap-1.5"><EmployeeAvatar employee={employee.get(p.currentResponsibleId)} size="xs" />{employee.get(p.currentResponsibleId)?.name}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Prazo global</dt><dd className="flex items-center gap-2">{formatDate(p.deadline)} <DeadlineBadge deadline={p.deadline} done={!isProcActive(p)} /></dd></div>
              {p.estimatedValue ? <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Valor estimado</dt><dd className="font-medium tabular-nums">{formatKz(p.estimatedValue)}</dd></div> : null}
              <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Participantes</dt><dd><AvatarStack employees={p.participantIds.map((id) => employee.get(id))} max={5} /></dd></div>
            </dl>
          </Card>
          {canAct && step && (
            <Card className="border-primary/30 bg-accent/30 p-4">
              <p className="flex items-center gap-2 text-[13.5px] font-semibold"><Hourglass className="size-4 text-primary" /> Aguarda a sua acção</p>
              <p className="mt-1 text-[13px] text-muted-foreground">Etapa «{step.name}» ({KIND_LABEL[step.kind]}). {step.dueAt ? `Prazo da etapa: ${formatDate(step.dueAt)}.` : ""}</p>
            </Card>
          )}
          <p className="rounded-lg bg-muted/60 px-3 py-2 text-[11.5px] text-muted-foreground">Os circuitos de tramitação apresentados são exemplos provisórios e não constituem procedimentos oficiais da ALFA 5.</p>
        </div>
      </div>

      <TextPromptDialog open={dlg === "avancar"} onOpenChange={(v) => !v && setDlg(null)} title={primary?.label ?? "Avançar"} description={`${p.reference} — ${step?.name}`} label={step?.kind === "parecer" ? "Parecer" : "Nota / despacho"} placeholder={step?.kind === "aprovacao" ? "Ex.: Aprovado. Prossiga-se com a execução." : "Descreva o trabalho realizado ou a decisão."} minLength={step?.kind === "parecer" ? 10 : 0} confirm={primary?.label ?? "Confirmar"} icon={primary?.icon}
        onConfirm={(t) => act(() => services.processes.advance(p.id, t), step?.kind === "fim" ? "Processo arquivado" : "Etapa concluída — processo avançou")} />
      <TextPromptDialog open={dlg === "obs"} onOpenChange={(v) => !v && setDlg(null)} title="Aprovar com observações" label="Observações" minLength={5} confirm="Aprovar" icon={<PenLine />} onConfirm={(t) => act(() => services.processes.advance(p.id, t, { withObservations: true }), "Aprovado com observações")} />
      <TextPromptDialog open={dlg === "devolver"} onOpenChange={(v) => !v && setDlg(null)} title="Devolver para correcção" description="O processo regressa à etapa anterior. A justificação é obrigatória." label="Justificação" minLength={10} confirm="Devolver" icon={<CornerUpLeft />} onConfirm={(t) => act(() => services.processes.returnForCorrection(p.id, t), "Processo devolvido")} />
      <TextPromptDialog open={dlg === "rejeitar"} onOpenChange={(v) => !v && setDlg(null)} destructive title="Rejeitar processo" description="O processo é encerrado como rejeitado. A justificação é obrigatória." label="Justificação" minLength={10} confirm="Rejeitar" icon={<XCircle />} onConfirm={(t) => act(() => services.processes.reject(p.id, t), "Processo rejeitado")} />
      <TextPromptDialog open={dlg === "reenviar"} onOpenChange={(v) => !v && setDlg(null)} title="Corrigir e reenviar" label="Correcções efectuadas" minLength={5} confirm="Reenviar" icon={<RotateCcw />} onConfirm={(t) => act(() => services.processes.resubmit(p.id, t), "Processo reenviado")} />
    </div>
  );
}

function CommentBox({ onSend }: { onSend: (t: string) => void }) {
  const [t, setT] = React.useState("");
  return (
    <form className="flex gap-2 pt-1" onSubmit={(e) => { e.preventDefault(); if (!t.trim()) return; onSend(t.trim()); setT(""); }}>
      <Input value={t} onChange={(e) => setT(e.target.value)} placeholder="Escrever comentário…" aria-label="Comentário" />
      <Button type="submit" size="icon" aria-label="Enviar"><Send /></Button>
    </form>
  );
}
