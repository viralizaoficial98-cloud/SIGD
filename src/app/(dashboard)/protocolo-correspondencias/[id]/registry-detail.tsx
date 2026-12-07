"use client";
import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Archive, ArrowLeft, CheckCircle2, CheckCheck, Clock, FileText, FileX2, FolderKanban, Hourglass, MessageSquareText, Paperclip, PenLine, Reply, Send, Share2, Stamp } from "lucide-react";
import { DOCUMENT_TYPES } from "@/config/document-types";
import { CONFIDENTIALITY, PRIORITY, REGISTRY_NATURE } from "@/config/labels";
import { AccessDenied } from "@/components/layout/access-denied";
import { EmployeeAvatar } from "@/components/common/avatar";
import { ConfidentialityBadge, DeadlineBadge, PriorityBadge, StatusBadge } from "@/components/common/badges";
import { EmptyState } from "@/components/common/empty-state";
import { FileIcon } from "@/components/common/file-icon";
import { ActivityTimeline } from "@/components/common/timeline";
import { TextPromptDialog, runAction } from "@/components/documents/workflow-dialogs";
import { ForwardRegistryDialog } from "@/components/registry/forward-dialog";
import { RegistryReceiptDialog } from "@/components/registry/registry-receipt";
import { StartChatButton } from "@/components/messages/start-chat-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader } from "@/components/ui/dialog";
import { Field, Input, NativeSelect, Textarea } from "@/components/ui/input";
import { useAccess } from "@/hooks/use-access";
import { useLookups } from "@/hooks/use-visible";
import { canRegisterOfficial, canViewDocument, canViewRegistry, can } from "@/lib/permissions";
import { formatDate, formatDateTime, fromInputDate, toInputDate } from "@/lib/utils/dates";
import { formatBytes } from "@/lib/utils/format";
import { services } from "@/services";
import { useData } from "@/stores/data-store";
import type { Priority, Registry } from "@/types";

export function RegistryDetailView() {
  const { id } = useParams<{ id: string }>();
  const ctx = useAccess();
  const reg = useData((s) => s.registries.find((r) => r.id === id));
  if (!reg) {
    return <Card className="mx-auto mt-10 max-w-lg"><EmptyState icon={<FileX2 />} title="Registo não encontrado" description="O registo pode ter sido removido ou os dados foram repostos." action={<Button asChild variant="outline"><Link href="/protocolo-correspondencias"><ArrowLeft /> Voltar a Protocolo e Correspondências</Link></Button>} /></Card>;
  }
  if (!ctx || !canViewRegistry(ctx, reg)) return <AccessDenied resource={`Registo ${reg.protocolNumber} (${CONFIDENTIALITY[reg.confidentiality].label})`} />;
  return <RegistryDetail reg={reg} />;
}

type Dlg = null | "forward" | "edit" | "await" | "dispatch" | "conclude" | "archive" | "receipt";

function RegistryDetail({ reg }: { reg: Registry }) {
  const ctx = useAccess()!;
  const { employee, unit, document, process } = useLookups();
  const registries = useData((s) => s.registries);
  const [dlg, setDlg] = React.useState<Dlg>(null);
  const registrar = canRegisterOfficial(ctx);
  const doc = reg.documentId ? document.get(reg.documentId) : undefined;
  const canOpenDoc = !!doc && canViewDocument(ctx, doc);
  const proc = reg.processId ? process.get(reg.processId) : undefined;
  const responsible = reg.responsibleId ? employee.get(reg.responsibleId) : undefined;
  const isResponsible = reg.responsibleId === ctx.employee.id;
  const replyTo = reg.replyToId ? registries.find((r) => r.id === reg.replyToId) : undefined;
  const replies = registries.filter((r) => r.replyToId === reg.id);
  const open = !["concluido", "arquivado"].includes(reg.status);
  const files = [...(reg.mainFile ? [reg.mainFile] : []), ...reg.attachments];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 text-[13px] text-muted-foreground">
        <Link href="/protocolo-correspondencias" className="inline-flex items-center gap-1 hover:text-foreground"><ArrowLeft className="size-3.5" /> Protocolo e Correspondências</Link>
      </div>
      <Card className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={reg.direction === "entrada" ? "brand" : "info"}>{REGISTRY_NATURE[reg.nature].label}</Badge>
              <StatusBadge kind="registry" status={reg.status} />
              <PriorityBadge priority={reg.priority} />
              <ConfidentialityBadge level={reg.confidentiality} />
            </div>
            <h1 className="text-xl font-semibold leading-snug">{reg.subject}</h1>
            <p className="font-mono text-[13px] text-muted-foreground">{reg.protocolNumber} · {reg.reference}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {canOpenDoc && <Button asChild data-testid="abrir-documento"><Link href={`/documentos/${doc!.id}`}><FileText /> Abrir Documento</Link></Button>}
            {responsible && responsible.id !== ctx.employee.id && <StartChatButton employeeId={responsible.id} documentId={doc?.id ?? null} processId={reg.processId} label="Conversar com o Responsável" />}
            <Button variant="outline" onClick={() => setDlg("receipt")}><Stamp /> Comprovativo</Button>
          </div>
        </div>

        {isResponsible && !reg.receiptConfirmed && open && reg.direction === "entrada" && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-info/30 bg-info-soft/40 p-3 text-[13px]">
            <span>Foi designado(a) responsável pelo tratamento desta comunicação.</span>
            <Button size="sm" onClick={() => runAction(() => services.registry.confirmReceipt(reg.id), "Recepção confirmada")}><CheckCheck /> Confirmar recepção</Button>
          </div>
        )}

        {registrar && (
          <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4" data-testid="accoes-secretario">
            {reg.direction === "entrada" && open && <Button variant={reg.status === "pendente_encaminhamento" ? "default" : "outline"} onClick={() => setDlg("forward")}><Share2 /> {reg.status === "pendente_encaminhamento" ? "Encaminhar" : "Reencaminhar"}</Button>}
            {reg.direction === "entrada" && reg.status === "em_tratamento" && <Button variant="outline" onClick={() => setDlg("await")}><Hourglass /> Aguarda resposta</Button>}
            {reg.direction === "entrada" && !["pendente_encaminhamento", "respondido", "arquivado"].includes(reg.status) && <Button variant="outline" asChild><Link href={`/protocolo-correspondencias/novo?resposta=${reg.id}`}><Reply /> Registar resposta</Link></Button>}
            {reg.direction === "saida" && reg.status === "registado" && <Button onClick={() => setDlg("dispatch")}><Send /> Registar expedição</Button>}
            {reg.status !== "arquivado" && <Button variant="outline" onClick={() => setDlg("edit")}><PenLine /> Dados administrativos</Button>}
            {open && reg.status !== "pendente_encaminhamento" && <Button variant="outline" onClick={() => setDlg("conclude")}><CheckCircle2 /> Concluir</Button>}
            {can(ctx, "arquivo.administrar") && ["concluido", "respondido", "expedido"].includes(reg.status) && <Button variant="outline" onClick={() => setDlg("archive")}><Archive /> Arquivar</Button>}
          </div>
        )}
      </Card>

      <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          <Card>
            <CardHeader title="Dados do registo" icon={<Stamp />} />
            <dl className="grid gap-x-6 gap-y-3 px-5 pb-5 text-[13px] sm:grid-cols-2">
              <Item k="Remetente" v={reg.sender} />
              <Item k="Destinatário" v={reg.recipient} />
              <Item k="Entidade" v={reg.entity || "—"} />
              <Item k="Tipo de documento" v={DOCUMENT_TYPES[reg.typeId].name} />
              <Item k="Referência externa" v={reg.externalReference ?? "—"} mono />
              <Item k="Data do documento" v={formatDate(reg.documentDate)} />
              <Item k="Data de registo" v={formatDateTime(reg.registeredAt)} />
              <Item k="Canal" v={reg.channel} />
              <Item k="Departamento responsável" v={reg.unitId ? unit.get(reg.unitId)?.name ?? "—" : "Por encaminhar"} />
              <div><dt className="text-xs text-muted-foreground">Prazo</dt><dd className="mt-0.5">{reg.deadline ? <DeadlineBadge deadline={reg.deadline} done={!open} /> : "—"}</dd></div>
              <Item k="Registado por" v={employee.get(reg.registeredById)?.name ?? "—"} />
              <Item k="Recepção confirmada" v={reg.direction === "entrada" ? (reg.receiptConfirmed ? "Sim" : "Não") : "—"} />
            </dl>
            {(reg.summary || reg.notes) && (
              <div className="space-y-2 border-t border-border px-5 py-4 text-[13px]">
                {reg.summary && <p><span className="text-xs text-muted-foreground">Resumo</span><br />{reg.summary}</p>}
                {reg.notes && <p><span className="text-xs text-muted-foreground">Observações</span><br />{reg.notes}</p>}
              </div>
            )}
          </Card>
          <Card>
            <CardHeader title="Ficheiros" icon={<Paperclip />} description={`${files.length} ficheiro(s)`} />
            <ul className="divide-y divide-border">
              {files.map((f, i) => (
                <li key={f.id} className="flex items-center gap-3 px-5 py-2.5">
                  <FileIcon kind={f.kind} size="sm" />
                  <span className="min-w-0 flex-1"><span className="block truncate text-[13px] font-medium">{f.name}</span><span className="text-xs text-muted-foreground">{i === 0 && reg.mainFile ? "Ficheiro principal · " : ""}{formatBytes(f.size)}</span></span>
                </li>
              ))}
              {!files.length && <li className="px-5 py-4 text-[13px] text-muted-foreground">Sem ficheiros associados.</li>}
            </ul>
          </Card>
          <Card>
            <CardHeader title="Histórico" icon={<Clock />} description="Histórico único da comunicação" />
            <div className="px-5 pb-5"><ActivityTimeline items={reg.history} employees={employee} /></div>
          </Card>
        </div>
        <div className="space-y-4">
          <Card className="p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Responsável pelo tratamento</p>
            {responsible ? (
              <div className="mt-3 flex items-center gap-3">
                <EmployeeAvatar employee={responsible} size="md" />
                <div className="min-w-0"><p className="truncate text-[13.5px] font-medium">{responsible.name}</p><p className="truncate text-xs text-muted-foreground">{responsible.position}</p><p className="truncate text-xs text-muted-foreground">{unit.get(responsible.unitId)?.name}</p></div>
              </div>
            ) : <p className="mt-2 text-[13px] text-muted-foreground">A aguardar encaminhamento pelo Secretariado.</p>}
          </Card>
          {doc && (
            <Card className="p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Documento associado</p>
              {canOpenDoc ? (
                <Link href={`/documentos/${doc.id}`} className="mt-2 flex items-start gap-2.5 rounded-lg p-2 -mx-2 hover:bg-muted">
                  <FileText className="mt-0.5 size-4 shrink-0 text-primary" />
                  <span className="min-w-0"><span className="block truncate text-[13px] font-medium">{doc.title}</span><span className="block font-mono text-xs text-muted-foreground">{doc.reference}</span><StatusBadge status={doc.status} className="mt-1" /></span>
                </Link>
              ) : <p className="mt-2 text-[13px] text-muted-foreground">Sem permissão para consultar o conteúdo.</p>}
            </Card>
          )}
          {proc && (
            <Card className="p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Processo associado</p>
              <Link href={`/processos/${proc.id}`} className="mt-2 flex items-start gap-2.5 rounded-lg p-2 -mx-2 hover:bg-muted"><FolderKanban className="mt-0.5 size-4 shrink-0 text-primary" /><span className="min-w-0"><span className="block truncate text-[13px] font-medium">{proc.subject}</span><span className="block font-mono text-xs text-muted-foreground">{proc.reference}</span></span></Link>
            </Card>
          )}
          {(replyTo || replies.length > 0) && (
            <Card className="p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Registos relacionados</p>
              <ul className="mt-2 space-y-1.5 text-[13px]">
                {replyTo && <li><span className="text-muted-foreground">Em resposta a </span><Link className="font-mono text-primary hover:underline" href={`/protocolo-correspondencias/${replyTo.id}`}>{replyTo.protocolNumber}</Link></li>}
                {replies.map((r) => <li key={r.id}><span className="text-muted-foreground">Resposta </span><Link className="font-mono text-primary hover:underline" href={`/protocolo-correspondencias/${r.id}`}>{r.protocolNumber}</Link></li>)}
              </ul>
            </Card>
          )}
          {!registrar && (
            <Card className="flex gap-2.5 p-4 text-[12.5px] text-muted-foreground"><MessageSquareText className="mt-0.5 size-4 shrink-0" />O registo oficial e os dados administrativos são geridos exclusivamente pelo Secretário autorizado. O tratamento faz-se a partir do documento associado.</Card>
          )}
        </div>
      </div>

      <ForwardRegistryDialog registry={dlg === "forward" ? reg : null} onClose={() => setDlg(null)} />
      <RegistryReceiptDialog registry={dlg === "receipt" ? reg : null} onOpenChange={(v) => !v && setDlg(null)} />
      <EditAdminDialog reg={reg} open={dlg === "edit"} onClose={() => setDlg(null)} />
      <TextPromptDialog open={dlg === "await"} onOpenChange={(v) => !v && setDlg(null)} title="Aguarda resposta" label="Nota" confirm="Confirmar" icon={<Hourglass />} onConfirm={(t) => runAction(() => services.registry.markAwaitingResponse(reg.id, t), "Registo actualizado")} />
      <TextPromptDialog open={dlg === "dispatch"} onOpenChange={(v) => !v && setDlg(null)} title="Registar expedição" description={`Canal: ${reg.channel}`} label="Observações da expedição" placeholder="Ex.: Entregue em mão ao destinatário." confirm="Registar expedição" icon={<Send />} onConfirm={(t) => runAction(() => services.registry.recordDispatch(reg.id, t), "Expedição registada")} />
      <TextPromptDialog open={dlg === "conclude"} onOpenChange={(v) => !v && setDlg(null)} title="Concluir registo" label="Nota de conclusão" confirm="Concluir" icon={<CheckCircle2 />} onConfirm={(t) => runAction(() => services.registry.conclude(reg.id, t), "Registo concluído")} />
      <TextPromptDialog open={dlg === "archive"} onOpenChange={(v) => !v && setDlg(null)} title="Arquivar registo" description="O registo e o documento associado são transferidos para o Arquivo Digital." label="Observações" confirm="Arquivar" icon={<Archive />} onConfirm={() => runAction(() => services.registry.archive(reg.id), "Registo arquivado")} />
    </div>
  );
}

function Item({ k, v, mono }: { k: string; v: React.ReactNode; mono?: boolean }) {
  return <div><dt className="text-xs text-muted-foreground">{k}</dt><dd className={mono ? "mt-0.5 font-mono" : "mt-0.5"}>{v}</dd></div>;
}

function EditAdminDialog({ reg, open, onClose }: { reg: Registry; open: boolean; onClose: () => void }) {
  const [f, setF] = React.useState({ subject: reg.subject, sender: reg.sender, recipient: reg.recipient, entity: reg.entity, externalReference: reg.externalReference ?? "", priority: reg.priority, deadline: toInputDate(reg.deadline), notes: reg.notes });
  React.useEffect(() => { if (open) setF({ subject: reg.subject, sender: reg.sender, recipient: reg.recipient, entity: reg.entity, externalReference: reg.externalReference ?? "", priority: reg.priority, deadline: toInputDate(reg.deadline), notes: reg.notes }); }, [open, reg]);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF((x) => ({ ...x, [k]: e.target.value }));
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent size="lg">
        <DialogHeader title="Dados administrativos" description={reg.protocolNumber} icon={<PenLine />} />
        <DialogBody className="grid gap-3 sm:grid-cols-2">
          <Field label="Assunto" htmlFor="ea-subj" className="sm:col-span-2"><Input id="ea-subj" value={f.subject} onChange={set("subject")} /></Field>
          <Field label="Remetente" htmlFor="ea-snd"><Input id="ea-snd" value={f.sender} onChange={set("sender")} /></Field>
          <Field label="Destinatário" htmlFor="ea-rcp"><Input id="ea-rcp" value={f.recipient} onChange={set("recipient")} /></Field>
          <Field label="Entidade" htmlFor="ea-ent"><Input id="ea-ent" value={f.entity} onChange={set("entity")} /></Field>
          <Field label="Referência externa" htmlFor="ea-ext"><Input id="ea-ext" value={f.externalReference} onChange={set("externalReference")} /></Field>
          <Field label="Prioridade" htmlFor="ea-pri"><NativeSelect id="ea-pri" value={f.priority} onChange={set("priority")}>{Object.entries(PRIORITY).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</NativeSelect></Field>
          <Field label="Prazo" htmlFor="ea-dl"><Input id="ea-dl" type="date" value={f.deadline} onChange={set("deadline")} /></Field>
          <Field label="Observações" htmlFor="ea-notes" className="sm:col-span-2"><Textarea id="ea-notes" rows={3} value={f.notes} onChange={set("notes")} /></Field>
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button onClick={() => {
            if (runAction(() => services.registry.updateAdministrative(reg.id, { subject: f.subject, sender: f.sender, recipient: f.recipient, entity: f.entity, externalReference: f.externalReference || null, priority: f.priority as Priority, deadline: f.deadline ? fromInputDate(f.deadline) : null, notes: f.notes }), "Dados administrativos actualizados")) onClose();
          }}>Guardar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
