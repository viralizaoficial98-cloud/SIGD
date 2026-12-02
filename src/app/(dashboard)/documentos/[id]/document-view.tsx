"use client";
import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Archive, ArrowLeft, CheckCircle2, ChevronDown, Copy, Download, FileSignature, FileX2, Gavel, GitBranch, History, Info, Link2, Lock, Maximize2, MessageSquareText,
  Minus, Paperclip, PenLine, Plus, Printer, Send, ShieldCheck, Star, Trash2, Upload, Users,
} from "lucide-react";
import { DOCUMENT_TYPES } from "@/config/document-types";
import { CONFIDENTIALITY, PRIORITY } from "@/config/labels";
import { AccessDenied } from "@/components/layout/access-denied";
import { EmployeeAvatar } from "@/components/common/avatar";
import { ConfidentialityBadge, DeadlineBadge, PriorityBadge, StatusBadge } from "@/components/common/badges";
import { EmptyState } from "@/components/common/empty-state";
import { FileIcon } from "@/components/common/file-icon";
import { filesToAttachments } from "@/components/common/file-uploader";
import { ActivityTimeline } from "@/components/common/timeline";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { DocumentPaper } from "@/components/documents/document-paper";
import { DecisionDialog, DispatchDialog, OpinionDialog, RouteDialog, SignDialog, TextPromptDialog, runAction } from "@/components/documents/workflow-dialogs";
import { RichEditor } from "@/components/editor/rich-editor";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, SheetContent } from "@/components/ui/dialog";
import { Field, Input, Textarea } from "@/components/ui/input";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger, Tabs, TabsContent, UnderlineTabsList, UnderlineTabsTrigger, Tooltip } from "@/components/ui/menu";
import { useAccess } from "@/hooks/use-access";
import { useLookups } from "@/hooks/use-visible";
import { can, canDeleteDocument, canEditDocument, canViewDocument } from "@/lib/permissions";
import { isDocOpen } from "@/lib/metrics";
import { unitPath } from "@/lib/org";
import { formatDate, formatDateTime, formatRelative } from "@/lib/utils/dates";
import { formatBytes } from "@/lib/utils/format";
import { downloadDemoDocument, printArea } from "@/lib/utils/download";
import { cn } from "@/lib/utils/cn";
import { services } from "@/services";
import { useData } from "@/stores/data-store";
import type { Document } from "@/types";

const VERDICT = { favoravel: { l: "Favorável", t: "success" }, favoravel_condicionado: { l: "Favorável condicionado", t: "warning" }, desfavoravel: { l: "Desfavorável", t: "danger" } } as const;

export function DocumentView() {
  const { id } = useParams<{ id: string }>();
  const ctx = useAccess();
  const doc = useData((s) => s.documents.find((d) => d.id === id));
  const allowed = !!doc && !!ctx && canViewDocument(ctx, doc);
  const logged = React.useRef(false);

  React.useEffect(() => {
    if (!doc || !ctx || logged.current) return;
    logged.current = true;
    services.documents.registerAccess(doc.id, allowed ? "consulta" : "acesso_negado");
  }, [doc, ctx, allowed]);

  if (!doc) {
    return <Card className="mx-auto mt-10 max-w-lg"><EmptyState icon={<FileX2 />} title="Documento não encontrado" description="O documento pode ter sido eliminado ou a demonstração foi reiniciada." action={<Button asChild variant="outline"><Link href="/documentos"><ArrowLeft /> Voltar aos documentos</Link></Button>} /></Card>;
  }
  if (!allowed) return <AccessDenied resource={`Documento ${doc.reference} (${CONFIDENTIALITY[doc.confidentiality].label})`} />;
  return <DocumentDetail doc={doc} />;
}

type DialogKind = null | "encaminhar" | "parecer" | "aprovacao" | "emitir_parecer" | "decisao" | "assinar" | "despacho" | "versao" | "editar" | "concluir" | "arquivar" | "eliminar" | "renomear";

function DocumentDetail({ doc }: { doc: Document }) {
  const router = useRouter();
  const ctx = useAccess()!;
  const { employee, unit, process, document } = useLookups();
  const approvals = useData((s) => s.approvals);
  const inbox = useData((s) => s.inbox);
  const dispatches = useData((s) => s.dispatches);
  const me = ctx.employee.id;
  const [dlg, setDlg] = React.useState<DialogKind>(null);
  const [zoom, setZoom] = React.useState(1);
  const [tab, setTab] = React.useState("detalhes");
  const [comment, setComment] = React.useState("");
  const fileRef = React.useRef<HTMLInputElement>(null);

  const myApproval = approvals.find((a) => a.documentId === doc.id && a.approverId === me && a.status === "pendente");
  const opinionRequested = inbox.some((i) => i.entityId === doc.id && i.recipientId === me && i.kind === "parecer" && i.state !== "concluido");
  const editable = canEditDocument(ctx, doc);
  const open = isDocOpen(doc) || doc.status === "rascunho";
  const fav = doc.favoriteOf.includes(me);
  const docDispatches = dispatches.filter((d) => d.documentId === doc.id);
  const docApprovals = approvals.filter((a) => a.documentId === doc.id);
  const proc = doc.processId ? process.get(doc.processId) : null;
  const unitName = unit.get(doc.unitId)?.name ?? "";

  const download = () => {
    downloadDemoDocument({ reference: doc.reference, title: doc.title, unit: unitName, date: formatDate(doc.createdAt), contentHtml: doc.content });
    services.documents.registerAccess(doc.id, "download");
    toast.success("Cópia de demonstração descarregada");
  };

  const onFiles = (files: FileList | null) => {
    if (!files?.length) return;
    runAction(() => services.documents.addAttachments(doc.id, filesToAttachments(files, me)), `${files.length} anexo(s) adicionado(s)`, "Ficheiros mantidos apenas na sessão do navegador.");
  };

  return (
    <div className="space-y-4">
      {/* Cabeçalho */}
      <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div className="min-w-0">
          <button onClick={() => router.back()} className="mb-2 inline-flex items-center gap-1 text-[13px] text-muted-foreground hover:text-foreground"><ArrowLeft className="size-3.5" /> Voltar</button>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[13px] text-muted-foreground">{doc.reference}</span>
            <StatusBadge status={doc.status} />
            <PriorityBadge priority={doc.priority} />
            <ConfidentialityBadge level={doc.confidentiality} />
            {doc.locked && <Badge tone="muted"><Lock className="size-3" /> Bloqueado</Badge>}
          </div>
          <h1 className="mt-1.5 text-xl font-semibold tracking-tight sm:text-2xl">{doc.title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{DOCUMENT_TYPES[doc.typeId].name} · {unitName} · versão {doc.versions[doc.versions.length - 1]?.version ?? "1.0"}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2" data-print-hide>
          {myApproval && <Button onClick={() => setDlg("decisao")}><ShieldCheck /> Decidir</Button>}
          {opinionRequested && <Button onClick={() => setDlg("emitir_parecer")}><MessageSquareText /> Emitir parecer</Button>}
          {doc.status === "a_aguardar_assinatura" && can(ctx, "aprovar") && <Button onClick={() => setDlg("assinar")}><PenLine /> Assinar</Button>}
          {open && can(ctx, "encaminhar") && <Button variant="outline" onClick={() => setDlg("encaminhar")}><Send /> Encaminhar</Button>}
          {editable && <Button variant="outline" onClick={() => setDlg("editar")}><PenLine /> Editar</Button>}
          <Tooltip content={fav ? "Remover dos favoritos" : "Adicionar aos favoritos"}>
            <Button variant="outline" size="icon" aria-label="Favorito" onClick={() => { const on = services.documents.toggleFavorite(doc.id); toast.success(on ? "Adicionado aos favoritos" : "Removido dos favoritos"); }}><Star className={cn(fav && "fill-[#d4a017] text-[#d4a017]")} /></Button>
          </Tooltip>
          <DropdownMenu>
            <DropdownMenuTrigger asChild><Button variant="outline">Mais acções <ChevronDown /></Button></DropdownMenuTrigger>
            <DropdownMenuContent className="w-60">
              <DropdownMenuLabel>Tramitação</DropdownMenuLabel>
              {open && can(ctx, "encaminhar") && <DropdownMenuItem onSelect={() => setDlg("parecer")}><MessageSquareText /> Solicitar parecer</DropdownMenuItem>}
              {open && !myApproval && can(ctx, "encaminhar") && <DropdownMenuItem onSelect={() => setDlg("aprovacao")}><ShieldCheck /> Submeter para aprovação</DropdownMenuItem>}
              {can(ctx, "despachar") && <DropdownMenuItem onSelect={() => setDlg("despacho")}><Gavel /> Emitir despacho</DropdownMenuItem>}
              {can(ctx, "aprovar") && doc.status !== "rascunho" && <DropdownMenuItem onSelect={() => setDlg("assinar")}><FileSignature /> Assinar (simulação)</DropdownMenuItem>}
              {open && doc.status !== "rascunho" && (doc.responsibleId === me || can(ctx, "aprovar")) && <DropdownMenuItem onSelect={() => setDlg("concluir")}><CheckCircle2 /> Concluir tramitação</DropdownMenuItem>}
              <DropdownMenuSeparator />
              <DropdownMenuLabel>Documento</DropdownMenuLabel>
              {can(ctx, "editar") && <DropdownMenuItem onSelect={() => setDlg("versao")}><GitBranch /> Nova versão / rectificação</DropdownMenuItem>}
              {editable && <DropdownMenuItem onSelect={() => setDlg("renomear")}><PenLine /> Renomear</DropdownMenuItem>}
              {can(ctx, "criar") && <DropdownMenuItem onSelect={() => { const c = services.documents.duplicate(doc.id); toast.success("Duplicado como rascunho", { description: c.reference }); router.push(`/documentos/${c.id}`); }}><Copy /> Duplicar</DropdownMenuItem>}
              <DropdownMenuItem onSelect={download}><Download /> Descarregar cópia</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => { printArea(); services.administration.logReport(`Impressão ${doc.reference}`, "impressao"); }}><Printer /> Imprimir</DropdownMenuItem>
              {can(ctx, "arquivar") && doc.status !== "arquivado" && doc.status !== "rascunho" && <DropdownMenuItem onSelect={() => setDlg("arquivar")}><Archive /> Arquivar</DropdownMenuItem>}
              {canDeleteDocument(ctx, doc) && (<><DropdownMenuSeparator /><DropdownMenuItem destructive onSelect={() => setDlg("eliminar")}><Trash2 /> Eliminar rascunho</DropdownMenuItem></>)}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {myApproval && (
        <div className="flex flex-col gap-3 rounded-xl border border-warning/40 bg-warning-soft/70 px-4 py-3 sm:flex-row sm:items-center sm:justify-between" data-print-hide>
          <p className="text-[13.5px]"><strong>Aguarda a sua decisão.</strong> Solicitado por {employee.get(myApproval.requestedById)?.name} {formatRelative(myApproval.requestedAt)}{myApproval.comment ? ` — “${myApproval.comment}”` : ""}.</p>
          <DeadlineBadge deadline={myApproval.dueAt} />
        </div>
      )}
      {doc.status === "devolvido" && (
        <div className="rounded-xl border border-danger/30 bg-danger-soft/60 px-4 py-3 text-[13.5px]" data-print-hide>
          <strong>Documento devolvido para correcção.</strong> {[...doc.history].reverse().find((h) => h.kind === "devolucao")?.description}
          {editable && <Button size="sm" variant="outline" className="ml-3" onClick={() => setDlg("aprovacao")}>Corrigir e reenviar</Button>}
        </div>
      )}

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
        {/* Pré-visualização */}
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-2" data-print-hide>
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon-sm" aria-label="Reduzir" onClick={() => setZoom((z) => Math.max(0.5, +(z - 0.1).toFixed(1)))}><Minus /></Button>
              <button onClick={() => setZoom(1)} className="w-12 text-center text-xs tabular-nums text-muted-foreground">{Math.round(zoom * 100)}%</button>
              <Button variant="ghost" size="icon-sm" aria-label="Ampliar" onClick={() => setZoom((z) => Math.min(1.6, +(z + 0.1).toFixed(1)))}><Plus /></Button>
              <span className="ml-2 hidden text-xs text-muted-foreground sm:inline">Página 1 de {doc.pages}</span>
            </div>
            <div className="flex items-center gap-1">
              <Tooltip content="Ecrã inteiro"><Button variant="ghost" size="icon-sm" aria-label="Ecrã inteiro" onClick={() => (globalThis.document.querySelector("[data-paper]") as HTMLElement | null)?.requestFullscreen?.()}><Maximize2 /></Button></Tooltip>
              <Tooltip content="Imprimir"><Button variant="ghost" size="icon-sm" aria-label="Imprimir" onClick={() => printArea()}><Printer /></Button></Tooltip>
              <Tooltip content="Descarregar"><Button variant="ghost" size="icon-sm" aria-label="Descarregar" onClick={download}><Download /></Button></Tooltip>
            </div>
          </div>
          <div data-paper data-print-root className="max-h-[calc(100dvh-220px)] min-h-[520px] overflow-auto bg-[#e9eeeb] p-3 scrollbar-thin sm:p-6 dark:bg-[#0c1511]">
            <DocumentPaper reference={doc.reference} title={doc.title} typeId={doc.typeId} unitName={unitName} date={doc.createdAt} recipient={doc.recipient} confidentiality={doc.confidentiality} content={doc.content} signatures={doc.signatures} employees={employee} draft={doc.status === "rascunho"} zoom={zoom} />
          </div>
        </Card>

        {/* Painel lateral */}
        <Card className="h-fit overflow-hidden" data-print-hide>
          <Tabs value={tab} onValueChange={setTab}>
            <UnderlineTabsList className="scrollbar-none overflow-x-auto px-3">
              <UnderlineTabsTrigger value="detalhes"><Info className="size-3.5" /> Detalhes</UnderlineTabsTrigger>
              <UnderlineTabsTrigger value="historico"><History className="size-3.5" /> Histórico</UnderlineTabsTrigger>
              <UnderlineTabsTrigger value="anexos"><Paperclip className="size-3.5" /> Anexos {doc.attachments.length > 0 && <span className="text-[11px] text-muted-foreground">{doc.attachments.length}</span>}</UnderlineTabsTrigger>
              <UnderlineTabsTrigger value="versoes"><GitBranch className="size-3.5" /> Versões</UnderlineTabsTrigger>
              <UnderlineTabsTrigger value="pareceres"><MessageSquareText className="size-3.5" /> Pareceres</UnderlineTabsTrigger>
            </UnderlineTabsList>

            <TabsContent value="detalhes" className="space-y-4 p-4">
              <dl className="grid grid-cols-[130px_1fr] gap-x-3 gap-y-2.5 text-[13px]">
                <dt className="text-muted-foreground">Assunto</dt><dd>{doc.subject}</dd>
                <dt className="text-muted-foreground">Tipo</dt><dd>{DOCUMENT_TYPES[doc.typeId].name}</dd>
                <dt className="text-muted-foreground">Categoria</dt><dd>{doc.category}</dd>
                <dt className="text-muted-foreground">Origem</dt><dd className="text-[12.5px]">{unitPath(ctx.units, doc.unitId)}</dd>
                <dt className="text-muted-foreground">Destinatário</dt><dd>{doc.recipient || "—"}</dd>
                <dt className="text-muted-foreground">Autor</dt><dd className="flex items-center gap-1.5"><EmployeeAvatar employee={employee.get(doc.authorId)} size="xs" />{employee.get(doc.authorId)?.name}</dd>
                <dt className="text-muted-foreground">Responsável</dt><dd className="flex items-center gap-1.5"><EmployeeAvatar employee={employee.get(doc.responsibleId)} size="xs" />{employee.get(doc.responsibleId)?.name}</dd>
                <dt className="text-muted-foreground">Registado em</dt><dd>{formatDateTime(doc.createdAt)}</dd>
                <dt className="text-muted-foreground">Actualizado</dt><dd>{formatRelative(doc.updatedAt)}</dd>
                <dt className="text-muted-foreground">Prazo</dt><dd>{doc.deadline ? <span className="flex items-center gap-2">{formatDate(doc.deadline)} <DeadlineBadge deadline={doc.deadline} done={!isDocOpen(doc)} /></span> : "Sem prazo"}</dd>
                <dt className="text-muted-foreground">Prioridade</dt><dd>{PRIORITY[doc.priority].label}</dd>
                <dt className="text-muted-foreground">Confidencialidade</dt><dd>{CONFIDENTIALITY[doc.confidentiality].label} <span className="block text-xs text-muted-foreground">{CONFIDENTIALITY[doc.confidentiality].description}</span></dd>
                <dt className="text-muted-foreground">Conservação</dt><dd>{doc.retentionYears} anos{doc.archivedAt ? ` · arquivado a ${formatDate(doc.archivedAt)}` : ""}</dd>
              </dl>
              {doc.keywords.length > 0 && <div className="flex flex-wrap gap-1.5">{doc.keywords.map((k) => <Badge key={k} tone="neutral">#{k}</Badge>)}</div>}
              {(proc || doc.relatedIds.length > 0) && (
                <div className="space-y-2 border-t border-border pt-3">
                  <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground"><Link2 className="size-3.5" /> Relacionados</p>
                  {proc && <Link href={`/processos/${proc.id}`} className="block rounded-lg border border-border px-3 py-2 text-[13px] hover:bg-muted"><span className="font-medium">Processo {proc.reference}</span><span className="block truncate text-xs text-muted-foreground">{proc.subject}</span></Link>}
                  {doc.relatedIds.map((rid) => { const r = document.get(rid); return r ? <Link key={rid} href={`/documentos/${rid}`} className="block rounded-lg border border-border px-3 py-2 text-[13px] hover:bg-muted"><span className="font-medium">{r.reference}</span><span className="block truncate text-xs text-muted-foreground">{r.title}</span></Link> : null; })}
                </div>
              )}
              {(docApprovals.length > 0 || docDispatches.length > 0) && (
                <div className="space-y-2 border-t border-border pt-3">
                  <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground"><Users className="size-3.5" /> Aprovações e despachos</p>
                  {docApprovals.map((a) => (
                    <div key={a.id} className="flex items-center justify-between gap-2 text-[13px]"><span className="flex items-center gap-1.5 truncate"><EmployeeAvatar employee={employee.get(a.approverId)} size="xs" />{employee.get(a.approverId)?.name}</span><StatusBadge kind="approval" status={a.status} /></div>
                  ))}
                  {docDispatches.map((d) => (
                    <div key={d.id} className="rounded-lg bg-muted/60 px-3 py-2 text-[12.5px]"><p className="font-medium">{d.reference} · {employee.get(d.authorId)?.name}</p><p className="text-muted-foreground">“{d.text}”</p></div>
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="historico" className="max-h-[640px] overflow-y-auto p-4 scrollbar-thin">
              <ActivityTimeline items={[...doc.history].reverse()} employees={employee} />
            </TabsContent>

            <TabsContent value="anexos" className="space-y-3 p-4">
              <input ref={fileRef} type="file" multiple className="hidden" onChange={(e) => { onFiles(e.target.files); e.target.value = ""; }} />
              {can(ctx, "editar") && !doc.locked && <Button variant="outline" className="w-full border-dashed" onClick={() => fileRef.current?.click()}><Upload /> Adicionar anexos</Button>}
              {doc.attachments.length === 0 && <EmptyState icon={<Paperclip />} title="Sem anexos" compact />}
              <ul className="space-y-2">
                {doc.attachments.map((a) => (
                  <li key={a.id} className="flex items-center gap-3 rounded-lg border border-border px-3 py-2">
                    <FileIcon kind={a.kind} size="sm" />
                    <div className="min-w-0 flex-1"><p className="truncate text-[13px] font-medium">{a.name}</p><p className="text-xs text-muted-foreground">{formatBytes(a.size)} · {formatDate(a.uploadedAt)}</p></div>
                    {a.objectUrl ? <Button asChild variant="ghost" size="icon-sm"><a href={a.objectUrl} target="_blank" rel="noreferrer" aria-label="Abrir anexo"><Download /></a></Button> : <Tooltip content="Ficheiro fictício (sem conteúdo)"><Button variant="ghost" size="icon-sm" aria-label="Descarregar anexo" onClick={download}><Download /></Button></Tooltip>}
                    {can(ctx, "editar") && !doc.locked && <Button variant="ghost" size="icon-sm" aria-label="Remover anexo" onClick={() => runAction(() => services.documents.removeAttachment(doc.id, a.id), "Anexo removido")}><Trash2 /></Button>}
                  </li>
                ))}
              </ul>
            </TabsContent>

            <TabsContent value="versoes" className="space-y-3 p-4">
              {can(ctx, "editar") && <Button variant="outline" className="w-full" onClick={() => setDlg("versao")}><GitBranch /> Criar nova versão</Button>}
              <ol className="relative space-y-3 border-l border-border pl-4">
                {[...doc.versions].reverse().map((v, i) => (
                  <li key={v.id} className="relative">
                    <span className={cn("absolute -left-[21px] top-1 size-2.5 rounded-full ring-4 ring-card", i === 0 ? "bg-primary" : "bg-muted-foreground/40")} />
                    <div className="flex items-center gap-2"><span className="font-mono text-[13px] font-semibold">v{v.version}</span>{i === 0 && <Badge tone="brand">Actual</Badge>}<StatusBadge status={v.status} /></div>
                    <p className="text-[13px]">{v.description}</p>
                    <p className="text-xs text-muted-foreground">{employee.get(v.authorId)?.name} · {formatDateTime(v.createdAt)}</p>
                  </li>
                ))}
              </ol>
              {doc.locked && <p className="rounded-lg bg-muted/60 px-3 py-2 text-xs text-muted-foreground">Documento aprovado: o conteúdo original está protegido. Alterações implicam nova versão (rectificação).</p>}
            </TabsContent>

            <TabsContent value="pareceres" className="space-y-4 p-4">
              {doc.opinions.length === 0 && <p className="text-[13px] text-muted-foreground">Ainda não foram emitidos pareceres.</p>}
              {doc.opinions.map((o) => (
                <div key={o.id} className="rounded-lg border border-border p-3">
                  <div className="flex items-center justify-between gap-2"><span className="flex items-center gap-2 text-[13px] font-medium"><EmployeeAvatar employee={employee.get(o.authorId)} size="xs" />{employee.get(o.authorId)?.name}</span><Badge tone={VERDICT[o.verdict].t}>{VERDICT[o.verdict].l}</Badge></div>
                  <p className="mt-2 text-[13px] leading-relaxed">{o.text}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{unit.get(o.unitId)?.shortName} · {formatDateTime(o.createdAt)}</p>
                </div>
              ))}
              <div className="border-t border-border pt-3">
                <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">Comentários internos</p>
                <ul className="space-y-3">
                  {doc.comments.map((c) => (
                    <li key={c.id} className="flex gap-2.5"><EmployeeAvatar employee={employee.get(c.authorId)} size="sm" /><div className="min-w-0 flex-1 rounded-lg bg-muted/60 px-3 py-2"><p className="text-[12.5px] font-medium">{employee.get(c.authorId)?.name} <span className="font-normal text-muted-foreground">· {formatRelative(c.createdAt)}</span></p><p className="text-[13px]">{c.text}</p></div></li>
                  ))}
                </ul>
                <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (!comment.trim()) return; services.documents.addComment(doc.id, comment.trim()); setComment(""); toast.success("Comentário adicionado"); }}>
                  <Input value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Escrever comentário…" aria-label="Novo comentário" />
                  <Button type="submit" size="icon" aria-label="Enviar comentário"><Send /></Button>
                </form>
              </div>
            </TabsContent>
          </Tabs>
        </Card>
      </div>

      {/* Diálogos */}
      <RouteDialog open={dlg === "encaminhar"} onOpenChange={(v) => !v && setDlg(null)} doc={doc} kind="encaminhar" />
      <RouteDialog open={dlg === "parecer"} onOpenChange={(v) => !v && setDlg(null)} doc={doc} kind="parecer" />
      <RouteDialog open={dlg === "aprovacao"} onOpenChange={(v) => !v && setDlg(null)} doc={doc} kind="aprovacao" />
      <OpinionDialog open={dlg === "emitir_parecer"} onOpenChange={(v) => !v && setDlg(null)} doc={doc} />
      {myApproval && <DecisionDialog open={dlg === "decisao"} onOpenChange={(v) => !v && setDlg(null)} approvalId={myApproval.id} doc={doc} />}
      <SignDialog open={dlg === "assinar"} onOpenChange={(v) => !v && setDlg(null)} doc={doc} />
      <DispatchDialog open={dlg === "despacho"} onOpenChange={(v) => !v && setDlg(null)} doc={doc} />
      <NewVersionDialog open={dlg === "versao"} onOpenChange={(v) => !v && setDlg(null)} doc={doc} />
      <EditSheet open={dlg === "editar"} onOpenChange={(v) => !v && setDlg(null)} doc={doc} />
      <TextPromptDialog open={dlg === "concluir"} onOpenChange={(v) => !v && setDlg(null)} title="Concluir tramitação" description={doc.reference} label="Nota de conclusão" placeholder="Ex.: Executado conforme despacho." confirm="Concluir" icon={<CheckCircle2 />} onConfirm={(t) => runAction(() => services.documents.conclude(doc.id, t), "Tramitação concluída")} />
      <TextPromptDialog open={dlg === "renomear"} onOpenChange={(v) => !v && setDlg(null)} title="Renomear documento" label="Novo título" confirm="Guardar" minLength={5} icon={<PenLine />} onConfirm={(t) => runAction(() => services.documents.rename(doc.id, t), "Título actualizado")} />
      <ConfirmDialog open={dlg === "arquivar"} onOpenChange={(v) => !v && setDlg(null)} title="Arquivar documento?" description={`${doc.reference} passará para o arquivo digital, com período de conservação de ${doc.retentionYears} anos.`} confirmLabel="Arquivar" onConfirm={() => { runAction(() => services.documents.archive(doc.id), "Documento arquivado"); }} />
      <ConfirmDialog open={dlg === "eliminar"} onOpenChange={(v) => !v && setDlg(null)} destructive title="Eliminar rascunho?" description="Apenas rascunhos podem ser eliminados. Esta acção é registada na auditoria." confirmLabel="Eliminar" onConfirm={() => { if (runAction(() => services.documents.deleteDraft(doc.id), "Rascunho eliminado")) router.push("/documentos"); }} />
    </div>
  );
}

function NewVersionDialog({ open, onOpenChange, doc }: { open: boolean; onOpenChange: (v: boolean) => void; doc: Document }) {
  const [desc, setDesc] = React.useState("");
  const [content, setContent] = React.useState(doc.content);
  const [err, setErr] = React.useState("");
  React.useEffect(() => { if (open) { setDesc(""); setContent(doc.content); setErr(""); } }, [open, doc.content]);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="xl">
        <DialogHeader title="Nova versão" description={doc.locked ? "Documento aprovado — será criada uma rectificação (nova versão principal) e o original mantém-se protegido." : "Registe uma nova versão com descrição das alterações."} icon={<GitBranch />} />
        <DialogBody className="space-y-4">
          <Field label="Descrição das alterações" htmlFor="nv-desc" error={err} required><Textarea id="nv-desc" rows={2} value={desc} onChange={(e) => { setDesc(e.target.value); setErr(""); }} placeholder="Ex.: Actualização dos valores do mapa após revisão financeira." /></Field>
          <RichEditor value={content} onChange={setContent} minHeight={240} />
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={() => { if (desc.trim().length < 5) { setErr("Descreva as alterações."); return; } if (runAction(() => services.documents.newVersion(doc.id, desc.trim(), content), "Nova versão criada")) onOpenChange(false); }}><GitBranch /> Criar versão</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function EditSheet({ open, onOpenChange, doc }: { open: boolean; onOpenChange: (v: boolean) => void; doc: Document }) {
  const [title, setTitle] = React.useState(doc.title);
  const [subject, setSubject] = React.useState(doc.subject);
  const [content, setContent] = React.useState(doc.content);
  React.useEffect(() => { if (open) { setTitle(doc.title); setSubject(doc.subject); setContent(doc.content); } }, [open, doc]);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <SheetContent width="max-w-3xl">
        <DialogHeader title="Editar documento" description={doc.reference} icon={<PenLine />} />
        <DialogBody className="flex-1 space-y-4 overflow-y-auto">
          <Field label="Título" htmlFor="ed-title" required><Input id="ed-title" value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
          <Field label="Assunto" htmlFor="ed-subj"><Input id="ed-subj" value={subject} onChange={(e) => setSubject(e.target.value)} /></Field>
          <RichEditor value={content} onChange={setContent} minHeight={360} />
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={() => { if (title.trim().length < 5) { toast.error("O título deve ter pelo menos 5 caracteres."); return; } if (runAction(() => services.documents.update(doc.id, { title: title.trim(), subject, content }), "Alterações guardadas")) onOpenChange(false); }}>Guardar alterações</Button>
        </DialogFooter>
      </SheetContent>
    </Dialog>
  );
}
