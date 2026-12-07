"use client";
import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Archive, ArrowLeft, CheckCircle2, ChevronDown, Copy, CornerUpLeft, Download, FileSignature, FileText, FileX2, Gavel, GitBranch, History, Info, Link2, Lock, Maximize2,
  MessageSquareText, Minus, Paperclip, PenLine, Plus, Printer, Send, ShieldCheck, Star, ThumbsUp, Trash2, Upload, Users, XCircle,
  MessageCircleQuestion,
} from "lucide-react";
import { ClarificationBanner, RequestClarificationDialog, canRequestClarification, usePendingClarification } from "@/components/documents/clarification-dialogs";
import { StartChatButton } from "@/components/messages/start-chat-button";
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
import { DecisionDialog, DispatchDialog, OpinionDialog, RouteDialog, TextPromptDialog, runAction, type Decision } from "@/components/documents/workflow-dialogs";
import { PersonSelect } from "@/components/common/person-select";
import { ApproveSignDialog } from "@/components/signatures/approve-sign-dialog";
import { RichEditor } from "@/components/editor/rich-editor";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, SheetContent } from "@/components/ui/dialog";
import { Field, Input, NativeSelect, Textarea } from "@/components/ui/input";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger, Tabs, TabsContent, UnderlineTabsList, UnderlineTabsTrigger, Tooltip } from "@/components/ui/menu";
import { useAccess } from "@/hooks/use-access";
import { useLookups } from "@/hooks/use-visible";
import { can, canAny, canDeleteDocument, canEditDocument, canViewDocument } from "@/lib/permissions";
import { isDocOpen } from "@/lib/metrics";
import { unitPath } from "@/lib/org";
import { formatDate, formatDateTime, formatRelative, formatSignatureDate } from "@/lib/utils/dates";
import { canSignNow, currentSignatureStep, hasPendingSignatures } from "@/lib/signatures";
import { formatBytes } from "@/lib/utils/format";
import { downloadDocumentHtml, printArea } from "@/lib/utils/download";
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
    return <Card className="mx-auto mt-10 max-w-lg"><EmptyState icon={<FileX2 />} title="Documento não encontrado" description="O documento pode ter sido eliminado ou os dados foram repostos." action={<Button asChild variant="outline"><Link href="/documentos"><ArrowLeft /> Voltar aos documentos</Link></Button>} /></Card>;
  }
  if (!allowed) return <AccessDenied resource={`Documento ${doc.reference} (${CONFIDENTIALITY[doc.confidentiality].label})`} />;
  return <DocumentDetail doc={doc} />;
}

type DialogKind = null | "encaminhar" | "parecer" | "aprovacao" | "emitir_parecer" | "decisao" | "assinar" | "aprovar_assinar" | "despacho" | "versao" | "editar" | "concluir" | "arquivar" | "eliminar" | "renomear" | "signatarios" | "esclarecimento";

const STAGES = ["Recebido", "Em análise", "Parecer", "Aprovação", "Assinatura", "Encaminhamento / Arquivo"];

function stageOf(doc: Document): number {
  switch (doc.status) {
    case "rascunho": return -1;
    case "registado": return 0;
    case "em_analise": case "devolvido": return 1;
    case "a_aguardar_parecer": return 2;
    case "a_aguardar_aprovacao": return 3;
    case "a_aguardar_assinatura": return 4;
    case "aprovado": return hasPendingSignatures(doc) ? 4 : 5;
    case "assinado": case "concluido": return 5;
    case "arquivado": return 6;
    default: return 3;
  }
}

function StageTracker({ doc }: { doc: Document }) {
  const stage = stageOf(doc);
  const stopped = doc.status === "rejeitado" || doc.status === "devolvido";
  return (
    <ol className="scrollbar-none flex items-center gap-1 overflow-x-auto rounded-xl border border-border bg-card px-3 py-2.5" aria-label="Etapas da tramitação" data-print-hide>
      {doc.status === "rascunho" && <li className="mr-2 whitespace-nowrap text-[12.5px] font-medium text-muted-foreground">Rascunho — ainda não enviado</li>}
      {STAGES.map((s, i) => {
        const done = i < stage;
        const now = i === stage;
        return (
          <li key={s} className="flex items-center gap-1">
            {i > 0 && <span className={cn("h-px w-5 shrink-0 sm:w-8", done || now ? "bg-primary" : "bg-border")} aria-hidden />}
            <span className={cn("flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[12px] font-medium", now && !stopped && "bg-primary text-primary-foreground", now && stopped && (doc.status === "rejeitado" ? "bg-danger-soft text-danger" : "bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-200"), done && "text-primary", !done && !now && "text-muted-foreground")} aria-current={now ? "step" : undefined}>
              {done ? <CheckCircle2 className="size-3.5" /> : <span className={cn("grid size-4 place-items-center rounded-full border text-[9px]", now ? "border-current" : "border-border")}>{i + 1}</span>}
              {s}
            </span>
          </li>
        );
      })}
      {doc.status === "rejeitado" && <li className="ml-2 whitespace-nowrap text-[12.5px] font-semibold text-danger">Rejeitado</li>}
      {doc.status === "devolvido" && <li className="ml-2 whitespace-nowrap text-[12.5px] font-semibold text-orange-700 dark:text-orange-300">Devolvido para correcção</li>}
    </ol>
  );
}

function DocumentDetail({ doc }: { doc: Document }) {
  const router = useRouter();
  const ctx = useAccess()!;
  const { employee, unit, process, document } = useLookups();
  const approvals = useData((s) => s.approvals);
  const inbox = useData((s) => s.inbox);
  const dispatches = useData((s) => s.dispatches);
  const me = ctx.employee.id;
  const [dlg, setDlg] = React.useState<DialogKind>(null);
  const [decision, setDecision] = React.useState<Decision>("aprovado");
  const [zoom, setZoom] = React.useState(1);
  const [tab, setTab] = React.useState("documento");
  const [comment, setComment] = React.useState("");
  const fileRef = React.useRef<HTMLInputElement>(null);

  const myApproval = approvals.find((a) => a.documentId === doc.id && a.approverId === me && a.status === "pendente");
  const opinionRequested = inbox.some((i) => i.entityId === doc.id && i.recipientId === me && i.kind === "parecer" && i.state !== "concluido");
  const pendingClar = usePendingClarification(doc.id);
  const awaitingClar = doc.status === "aguarda_esclarecimento";
  const maySign = canSignNow(doc, me, approvals) && !awaitingClar;
  const signNeeded = !!doc.requiresSignature || !!doc.signatureFlow?.length;
  const editable = canEditDocument(ctx, doc);
  const open = isDocOpen(doc) || doc.status === "rascunho";
  const fav = doc.favoriteOf.includes(me);
  const docDispatches = dispatches.filter((d) => d.documentId === doc.id);
  const docApprovals = approvals.filter((a) => a.documentId === doc.id);
  const proc = doc.processId ? process.get(doc.processId) : null;
  const unitName = unit.get(doc.unitId)?.name ?? "";
  const version = doc.versions[doc.versions.length - 1]?.version ?? "1.0";
  const step = currentSignatureStep(doc);
  const chatWith = [doc.responsibleId, doc.authorId].find((id) => id && id !== me) ?? null;
  const canArchive = can(ctx, "arquivo.administrar") && !["arquivado", "rascunho"].includes(doc.status) && !hasPendingSignatures(doc);
  const canFlow = canAny(ctx, "documentos.elaborar", "documentos.registar") && (doc.authorId === me || editable || can(ctx, "aprovacoes.decidir")) && !doc.locked && !["rejeitado", "arquivado", "concluido"].includes(doc.status);

  const download = async () => {
    const active = doc.signatures.filter((s) => !s.superseded);
    const byId = new Map(active.map((s) => [s.id, s]));
    const items = doc.signatureFlow?.length
      ? doc.signatureFlow.map((st) => { const s = st.signatureId ? byId.get(st.signatureId) : undefined; const e = employee.get(st.signerId); return { label: st.label, name: e?.name ?? "", position: s?.position ?? e?.position ?? "", unit: unit.get(s?.unitId ?? e?.unitId ?? "")?.shortName ?? "", when: s ? formatSignatureDate(s.signedAt) : "", version: s?.version, imageDataUrl: s?.imageDataUrl, pending: !s }; })
      : active.map((s) => ({ label: s.stepLabel ?? "Assinado por", name: employee.get(s.signerId)?.name ?? "", position: s.position, unit: unit.get(s.unitId ?? "")?.shortName ?? "", when: formatSignatureDate(s.signedAt), version: s.version, imageDataUrl: s.imageDataUrl }));
    await downloadDocumentHtml({ reference: doc.reference, title: doc.title, type: DOCUMENT_TYPES[doc.typeId].name, unit: unitName, date: formatDate(doc.createdAt), recipient: doc.recipient, contentHtml: doc.content, signatures: items });
    services.documents.registerAccess(doc.id, "download");
    toast.success("Documento descarregado", { description: `${doc.reference}.html` });
  };
  const print = () => { setTab("documento"); setTimeout(() => { printArea(); services.administration.logReport(`Impressão ${doc.reference}`, "impressao"); }, 60); };
  const decide = (d: Decision) => { setDecision(d); setDlg("decisao"); };

  const onFiles = (files: FileList | null) => {
    if (!files?.length) return;
    runAction(() => services.documents.addAttachments(doc.id, filesToAttachments(files, me)), `${files.length} anexo(s) adicionado(s)`, "Ficheiros mantidos apenas na sessão do navegador.");
  };

  // Acção principal conforme a etapa.
  const primary = maySign
    ? { label: myApproval ? "Aprovar e Assinar" : "Assinar", icon: <FileSignature />, run: () => setDlg(myApproval ? "aprovar_assinar" : "assinar"), testid: "accao-assinar" }
    : myApproval && !awaitingClar
      ? { label: "Aprovar", icon: <ThumbsUp />, run: () => decide("aprovado"), testid: "accao-aprovar" }
      : opinionRequested
        ? { label: "Emitir parecer", icon: <MessageSquareText />, run: () => setDlg("emitir_parecer"), testid: "accao-parecer" }
        : doc.status === "rascunho" && doc.authorId === me
          ? { label: "Enviar para aprovação", icon: <ShieldCheck />, run: () => setDlg("aprovacao"), testid: "accao-enviar" }
          : null;

  return (
    <div className="space-y-4">
      {/* Cabeçalho */}
      <div className="flex flex-col gap-3">
        <div>
          <Button variant="ghost" size="sm" className="-ml-2 mb-1" onClick={() => router.back()}><ArrowLeft /> Voltar</Button>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[13px] text-muted-foreground">{doc.reference}</span>
            <StatusBadge status={doc.status} />
            {doc.priority !== "normal" && <PriorityBadge priority={doc.priority} />}
            {doc.confidentiality >= 3 && <ConfidentialityBadge level={doc.confidentiality} />}
            {doc.locked && <Badge tone="muted"><Lock className="size-3" /> Bloqueado para edição</Badge>}
          </div>
          <h1 className="mt-1.5 text-xl font-semibold tracking-tight sm:text-2xl">{doc.title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{DOCUMENT_TYPES[doc.typeId].name} · {unitName} · versão {version}</p>
        </div>

        {/* Barra de acções — apenas as acções permitidas */}
        <div className="flex flex-wrap items-center gap-2" data-print-hide data-testid="barra-accoes">
          {primary && <Button onClick={primary.run} data-testid={primary.testid} className={cn(maySign && "bg-gradient-to-r from-[#168B55] to-[#43A263] shadow-[0_6px_18px_-8px_rgba(22,139,85,0.8)]")}>{primary.icon} {primary.label}</Button>}
          {maySign && myApproval && <Button variant="outline" onClick={() => decide("aprovado")}><ThumbsUp /> Aprovar</Button>}
          {canRequestClarification(ctx, doc, pendingClar) && <Button variant="outline" onClick={() => setDlg("esclarecimento")} data-testid="solicitar-esclarecimento"><MessageCircleQuestion /> <span className="hidden sm:inline">Solicitar Esclarecimento</span></Button>}
          {chatWith && <StartChatButton employeeId={chatWith} documentId={doc.id} processId={doc.processId} label="Conversar com o Responsável" />}
          {open && can(ctx, "documentos.encaminhar") && doc.status !== "rascunho" && <Button variant="outline" onClick={() => setDlg("encaminhar")}><Send /> Encaminhar</Button>}
          <Tooltip content="Imprimir"><Button variant="outline" onClick={print}><Printer /> <span className="hidden sm:inline">Imprimir</span></Button></Tooltip>
          <Tooltip content="Descarregar"><Button variant="outline" onClick={download}><Download /> <span className="hidden sm:inline">Descarregar</span></Button></Tooltip>
          {canArchive && <Button variant="outline" onClick={() => setDlg("arquivar")}><Archive /> <span className="hidden sm:inline">Arquivar</span></Button>}
          <Tooltip content={fav ? "Remover dos favoritos" : "Adicionar aos favoritos"}>
            <Button variant="ghost" size="icon" aria-label={fav ? "Remover dos favoritos" : "Adicionar aos favoritos"} onClick={() => { const on = services.documents.toggleFavorite(doc.id); toast.success(on ? "Adicionado aos favoritos" : "Removido dos favoritos"); }}><Star className={cn(fav && "fill-[#d4a017] text-[#d4a017]")} /></Button>
          </Tooltip>
          <DropdownMenu>
            <DropdownMenuTrigger asChild><Button variant="ghost">Mais <ChevronDown /></Button></DropdownMenuTrigger>
            <DropdownMenuContent className="w-64">
              {myApproval && !awaitingClar && (<>
                <DropdownMenuLabel>Decisão</DropdownMenuLabel>
                <DropdownMenuItem onSelect={() => decide("aprovado_obs")}><ThumbsUp /> Aprovar com observações</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => decide("devolvido")}><CornerUpLeft /> Devolver para correcção</DropdownMenuItem>
                <DropdownMenuItem destructive onSelect={() => decide("rejeitado")}><XCircle /> Rejeitar</DropdownMenuItem>
                <DropdownMenuSeparator />
              </>)}
              <DropdownMenuLabel>Tramitação</DropdownMenuLabel>
              {open && can(ctx, "documentos.encaminhar") && <DropdownMenuItem onSelect={() => setDlg("parecer")}><MessageSquareText /> Solicitar parecer</DropdownMenuItem>}
              {open && !myApproval && can(ctx, "documentos.encaminhar") && <DropdownMenuItem onSelect={() => setDlg("aprovacao")}><ShieldCheck /> Pedir aprovação</DropdownMenuItem>}
              {can(ctx, "despachos.emitir") && <DropdownMenuItem onSelect={() => setDlg("despacho")}><Gavel /> Emitir despacho</DropdownMenuItem>}
              {canFlow && <DropdownMenuItem onSelect={() => setDlg("signatarios")}><Users /> Definir signatários</DropdownMenuItem>}
              {open && doc.status !== "rascunho" && (doc.responsibleId === me || can(ctx, "aprovacoes.decidir")) && <DropdownMenuItem onSelect={() => setDlg("concluir")}><CheckCircle2 /> Concluir tramitação</DropdownMenuItem>}
              <DropdownMenuSeparator />
              <DropdownMenuLabel>Documento</DropdownMenuLabel>
              {editable && <DropdownMenuItem onSelect={() => setDlg("editar")}><PenLine /> Editar</DropdownMenuItem>}
              {can(ctx, "documentos.elaborar") && <DropdownMenuItem onSelect={() => setDlg("versao")}><GitBranch /> Nova versão / rectificação</DropdownMenuItem>}
              {editable && <DropdownMenuItem onSelect={() => setDlg("renomear")}><PenLine /> Renomear</DropdownMenuItem>}
              {can(ctx, "documentos.elaborar") && <DropdownMenuItem onSelect={() => { const c = services.documents.duplicate(doc.id); toast.success("Duplicado como rascunho", { description: c.reference }); router.push(`/documentos/${c.id}`); }}><Copy /> Duplicar</DropdownMenuItem>}
              {canDeleteDocument(ctx, doc) && (<><DropdownMenuSeparator /><DropdownMenuItem destructive onSelect={() => setDlg("eliminar")}><Trash2 /> Eliminar rascunho</DropdownMenuItem></>)}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <StageTracker doc={doc} />
      <ClarificationBanner doc={doc} />

      {(myApproval || maySign) && !awaitingClar && (
        <div className="flex flex-col gap-3 rounded-xl border border-warning/40 bg-warning-soft/70 px-4 py-3 sm:flex-row sm:items-center sm:justify-between" data-print-hide>
          <p className="text-[13.5px]">
            <strong>{maySign ? (myApproval ? "Aguarda a sua aprovação e assinatura." : `Aguarda a sua assinatura${step ? ` (${step.label.toLowerCase()})` : ""}.`) : "Aguarda a sua decisão."}</strong>{" "}
            {myApproval && <>Solicitado por {employee.get(myApproval.requestedById)?.name} {formatRelative(myApproval.requestedAt)}{myApproval.comment ? ` — “${myApproval.comment}”` : ""}.</>}
          </p>
          {myApproval && <DeadlineBadge deadline={myApproval.dueAt} />}
        </div>
      )}
      {doc.status === "devolvido" && (
        <div className="rounded-xl border border-orange-300 bg-orange-50 px-4 py-3 text-[13.5px] dark:border-orange-800 dark:bg-orange-950/40" data-print-hide>
          <strong>Documento devolvido para correcção.</strong> {[...doc.history].reverse().find((h) => h.kind === "devolucao")?.description}
          {editable && <Button size="sm" variant="outline" className="ml-3" onClick={() => setDlg("aprovacao")}>Corrigir e reenviar</Button>}
        </div>
      )}
      {doc.locked && doc.status === "assinado" && (
        <div className="flex items-start gap-2 rounded-xl border border-border bg-card px-4 py-3 text-[13px] text-muted-foreground" data-print-hide>
          <Lock className="mt-0.5 size-4 shrink-0 text-primary" />
          <p>Versão {version} assinada e bloqueada para edição. Qualquer alteração cria uma nova versão, que exige nova aprovação e nova assinatura.</p>
        </div>
      )}

      <Tabs value={tab} onValueChange={setTab}>
        <Card className="overflow-hidden">
          <UnderlineTabsList className="scrollbar-none overflow-x-auto px-3" data-print-hide>
            <UnderlineTabsTrigger value="documento"><FileText className="size-3.5" /> Documento</UnderlineTabsTrigger>
            <UnderlineTabsTrigger value="informacoes"><Info className="size-3.5" /> Informações</UnderlineTabsTrigger>
            <UnderlineTabsTrigger value="anexos"><Paperclip className="size-3.5" /> Anexos {doc.attachments.length > 0 && <span className="text-[11px] text-muted-foreground">{doc.attachments.length}</span>}</UnderlineTabsTrigger>
            <UnderlineTabsTrigger value="historico"><History className="size-3.5" /> Histórico</UnderlineTabsTrigger>
            <UnderlineTabsTrigger value="aprovacoes"><ShieldCheck className="size-3.5" /> Aprovações</UnderlineTabsTrigger>
            <UnderlineTabsTrigger value="assinaturas" data-testid="tab-assinaturas"><FileSignature className="size-3.5" /> Assinaturas {signNeeded && hasPendingSignatures(doc) && <span className="size-1.5 rounded-full bg-violet-500" aria-label="pendentes" />}</UnderlineTabsTrigger>
          </UnderlineTabsList>

          <TabsContent value="documento" forceMount className="data-[state=inactive]:hidden">
            <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-2" data-print-hide>
              <div className="flex items-center gap-1">
                <Button variant="ghost" size="icon-sm" aria-label="Reduzir" onClick={() => setZoom((z) => Math.max(0.5, +(z - 0.1).toFixed(1)))}><Minus /></Button>
                <button onClick={() => setZoom(1)} className="w-12 text-center text-xs tabular-nums text-muted-foreground" aria-label="Repor zoom">{Math.round(zoom * 100)}%</button>
                <Button variant="ghost" size="icon-sm" aria-label="Ampliar" onClick={() => setZoom((z) => Math.min(1.6, +(z + 0.1).toFixed(1)))}><Plus /></Button>
                <span className="ml-2 hidden text-xs text-muted-foreground sm:inline">{doc.pages} {doc.pages === 1 ? "página" : "páginas"}</span>
              </div>
              <Tooltip content="Ecrã inteiro"><Button variant="ghost" size="icon-sm" aria-label="Ecrã inteiro" onClick={() => (globalThis.document.querySelector("[data-paper]") as HTMLElement | null)?.requestFullscreen?.()}><Maximize2 /></Button></Tooltip>
            </div>
            <div data-paper data-print-root className="max-h-[calc(100dvh-200px)] min-h-[520px] overflow-auto bg-[#e9eeeb] p-3 scrollbar-thin sm:p-8 dark:bg-[#0c1511]">
              <DocumentPaper reference={doc.reference} title={doc.title} typeId={doc.typeId} unitName={unitName} date={doc.createdAt} recipient={doc.recipient} confidentiality={doc.confidentiality} content={doc.content} signatures={doc.signatures} signatureFlow={doc.signatureFlow} employees={employee} units={unit} pages={doc.pages} draft={doc.status === "rascunho"} zoom={zoom} />
            </div>
          </TabsContent>

          <TabsContent value="informacoes" className="grid gap-6 p-5 lg:grid-cols-2">
            <dl className="grid grid-cols-[140px_1fr] gap-x-3 gap-y-2.5 text-[13.5px]">
              <dt className="text-muted-foreground">Assunto</dt><dd>{doc.subject}</dd>
              <dt className="text-muted-foreground">Tipo</dt><dd>{DOCUMENT_TYPES[doc.typeId].name}</dd>
              <dt className="text-muted-foreground">Origem</dt><dd className="text-[13px]">{unitPath(ctx.units, doc.unitId)}</dd>
              <dt className="text-muted-foreground">Destinatário</dt><dd>{doc.recipient || "—"}</dd>
              <dt className="text-muted-foreground">Autor</dt><dd className="flex items-center gap-1.5"><EmployeeAvatar employee={employee.get(doc.authorId)} size="xs" />{employee.get(doc.authorId)?.name}</dd>
              <dt className="text-muted-foreground">Responsável actual</dt><dd className="flex items-center gap-1.5"><EmployeeAvatar employee={employee.get(doc.responsibleId)} size="xs" />{employee.get(doc.responsibleId)?.name}</dd>
              <dt className="text-muted-foreground">Prazo</dt><dd>{doc.deadline ? <span className="flex items-center gap-2">{formatDate(doc.deadline)} <DeadlineBadge deadline={doc.deadline} done={!isDocOpen(doc)} /></span> : "Sem prazo"}</dd>
              <dt className="text-muted-foreground">Prioridade</dt><dd>{PRIORITY[doc.priority].label}</dd>
            </dl>
            <dl className="grid grid-cols-[140px_1fr] gap-x-3 gap-y-2.5 text-[13.5px]">
              <dt className="text-muted-foreground">Registado em</dt><dd>{formatDateTime(doc.createdAt)}</dd>
              <dt className="text-muted-foreground">Actualizado</dt><dd>{formatRelative(doc.updatedAt)}</dd>
              <dt className="text-muted-foreground">Categoria</dt><dd>{doc.category}</dd>
              <dt className="text-muted-foreground">Confidencialidade</dt><dd>{CONFIDENTIALITY[doc.confidentiality].label}</dd>
              <dt className="text-muted-foreground">Conservação</dt><dd>{doc.retentionYears} anos{doc.archivedAt ? ` · arquivado a ${formatDate(doc.archivedAt)}` : ""}</dd>
              {doc.keywords.length > 0 && <><dt className="text-muted-foreground">Palavras-chave</dt><dd className="flex flex-wrap gap-1.5">{doc.keywords.map((k) => <Badge key={k} tone="neutral">#{k}</Badge>)}</dd></>}
            </dl>
            {(proc || doc.relatedIds.length > 0) && (
              <div className="space-y-2 lg:col-span-2">
                <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground"><Link2 className="size-3.5" /> Relacionados</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {proc && <Link href={`/processos/${proc.id}`} className="block rounded-lg border border-border px-3 py-2 text-[13px] hover:bg-muted"><span className="font-medium">Processo {proc.reference}</span><span className="block truncate text-xs text-muted-foreground">{proc.subject}</span></Link>}
                  {doc.relatedIds.map((rid) => { const r = document.get(rid); return r ? <Link key={rid} href={`/documentos/${rid}`} className="block rounded-lg border border-border px-3 py-2 text-[13px] hover:bg-muted"><span className="font-medium">{r.reference}</span><span className="block truncate text-xs text-muted-foreground">{r.title}</span></Link> : null; })}
                </div>
              </div>
            )}
          </TabsContent>

          <TabsContent value="anexos" className="space-y-3 p-5">
            <input ref={fileRef} type="file" multiple className="hidden" onChange={(e) => { onFiles(e.target.files); e.target.value = ""; }} />
            {can(ctx, "documentos.elaborar") && !doc.locked && <Button variant="outline" className="w-full border-dashed" onClick={() => fileRef.current?.click()}><Upload /> Carregar Ficheiro</Button>}
            {doc.attachments.length === 0 && <EmptyState icon={<Paperclip />} title="Sem anexos" compact />}
            <ul className="grid gap-2 md:grid-cols-2">
              {doc.attachments.map((a) => (
                <li key={a.id} className="flex items-center gap-3 rounded-lg border border-border px-3 py-2">
                  <FileIcon kind={a.kind} size="sm" />
                  <div className="min-w-0 flex-1"><p className="truncate text-[13px] font-medium">{a.name}</p><p className="text-xs text-muted-foreground">{formatBytes(a.size)} · {formatDate(a.uploadedAt)}</p></div>
                  {a.objectUrl ? <Button asChild variant="ghost" size="icon-sm"><a href={a.objectUrl} target="_blank" rel="noreferrer" aria-label="Abrir anexo"><Download /></a></Button> : <Tooltip content="Descarregar documento"><Button variant="ghost" size="icon-sm" aria-label="Descarregar" onClick={download}><Download /></Button></Tooltip>}
                  {can(ctx, "documentos.elaborar") && !doc.locked && <Button variant="ghost" size="icon-sm" aria-label="Remover anexo" onClick={() => runAction(() => services.documents.removeAttachment(doc.id, a.id), "Anexo removido")}><Trash2 /></Button>}
                </li>
              ))}
            </ul>
          </TabsContent>

          <TabsContent value="historico" className="grid gap-6 p-5 lg:grid-cols-[1fr_320px]">
            <div className="max-h-[640px] overflow-y-auto pr-1 scrollbar-thin">
              <ActivityTimeline items={[...doc.history].reverse()} employees={employee} />
            </div>
            <div className="space-y-3">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Versões</p>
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
              {can(ctx, "documentos.elaborar") && <Button variant="outline" size="sm" className="w-full" onClick={() => setDlg("versao")}><GitBranch /> Criar nova versão</Button>}
            </div>
          </TabsContent>

          <TabsContent value="aprovacoes" className="grid gap-6 p-5 lg:grid-cols-2">
            <div className="space-y-3">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Fluxo de Aprovação</p>
              {docApprovals.length === 0 && <p className="text-[13px] text-muted-foreground">Sem pedidos de aprovação.</p>}
              {docApprovals.map((a) => (
                <div key={a.id} className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-[13px]">
                  <span className="flex min-w-0 items-center gap-2"><EmployeeAvatar employee={employee.get(a.approverId)} size="xs" /><span className="min-w-0"><span className="block truncate font-medium">{employee.get(a.approverId)?.name}</span><span className="block text-xs text-muted-foreground">{a.decidedAt ? formatDateTime(a.decidedAt) : `Pedido ${formatRelative(a.requestedAt)}`}{a.comment ? ` · “${a.comment}”` : ""}</span></span></span>
                  <StatusBadge kind="approval" status={a.status} />
                </div>
              ))}
              {docDispatches.map((d) => (
                <div key={d.id} className="rounded-lg bg-muted/60 px-3 py-2 text-[12.5px]"><p className="font-medium">Despacho {d.reference} · {employee.get(d.authorId)?.name}</p><p className="text-muted-foreground">“{d.text}”</p></div>
              ))}
            </div>
            <div className="space-y-3">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Pareceres</p>
              {doc.opinions.length === 0 && <p className="text-[13px] text-muted-foreground">Ainda não foram emitidos pareceres.</p>}
              {doc.opinions.map((o) => (
                <div key={o.id} className="rounded-lg border border-border p-3">
                  <div className="flex items-center justify-between gap-2"><span className="flex items-center gap-2 text-[13px] font-medium"><EmployeeAvatar employee={employee.get(o.authorId)} size="xs" />{employee.get(o.authorId)?.name}</span><Badge tone={VERDICT[o.verdict].t}>{VERDICT[o.verdict].l}</Badge></div>
                  <p className="mt-2 text-[13px] leading-relaxed">{o.text}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{unit.get(o.unitId)?.shortName} · {formatDateTime(o.createdAt)}</p>
                </div>
              ))}
              <p className="pt-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">Comentários</p>
              <ul className="space-y-3">
                {doc.comments.map((c) => (
                  <li key={c.id} className="flex gap-2.5"><EmployeeAvatar employee={employee.get(c.authorId)} size="sm" /><div className="min-w-0 flex-1 rounded-lg bg-muted/60 px-3 py-2"><p className="text-[12.5px] font-medium">{employee.get(c.authorId)?.name} <span className="font-normal text-muted-foreground">· {formatRelative(c.createdAt)}</span></p><p className="text-[13px]">{c.text}</p></div></li>
                ))}
              </ul>
              <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (!comment.trim()) return; services.documents.addComment(doc.id, comment.trim()); setComment(""); toast.success("Comentário adicionado"); }}>
                <Input value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Escrever comentário…" aria-label="Novo comentário" />
                <Button type="submit" aria-label="Enviar comentário"><Send /> Enviar</Button>
              </form>
            </div>
          </TabsContent>

          <TabsContent value="assinaturas" className="p-5">
            <SignaturesPanel doc={doc} onDefine={canFlow ? () => setDlg("signatarios") : undefined} onSign={maySign ? () => setDlg(myApproval ? "aprovar_assinar" : "assinar") : undefined} />
          </TabsContent>
        </Card>
      </Tabs>

      {/* Diálogos */}
      <RouteDialog open={dlg === "encaminhar"} onOpenChange={(v) => !v && setDlg(null)} doc={doc} kind="encaminhar" />
      <RouteDialog open={dlg === "parecer"} onOpenChange={(v) => !v && setDlg(null)} doc={doc} kind="parecer" />
      <RouteDialog open={dlg === "aprovacao"} onOpenChange={(v) => !v && setDlg(null)} doc={doc} kind="aprovacao" />
      <OpinionDialog open={dlg === "emitir_parecer"} onOpenChange={(v) => !v && setDlg(null)} doc={doc} />
      {myApproval && <DecisionDialog key={decision} open={dlg === "decisao"} onOpenChange={(v) => !v && setDlg(null)} approvalId={myApproval.id} doc={doc} initial={decision} />}
      <ApproveSignDialog open={dlg === "aprovar_assinar" || dlg === "assinar"} onOpenChange={(v) => !v && setDlg(null)} doc={doc} approvalId={myApproval?.id} withApproval={dlg === "aprovar_assinar"} />
      <SignatoriesDialog open={dlg === "signatarios"} onOpenChange={(v) => !v && setDlg(null)} doc={doc} />
      <RequestClarificationDialog open={dlg === "esclarecimento"} onOpenChange={(v) => !v && setDlg(null)} doc={doc} />
      <DispatchDialog open={dlg === "despacho"} onOpenChange={(v) => !v && setDlg(null)} doc={doc} />
      <NewVersionDialog open={dlg === "versao"} onOpenChange={(v) => !v && setDlg(null)} doc={doc} />
      <EditSheet open={dlg === "editar"} onOpenChange={(v) => !v && setDlg(null)} doc={doc} />
      <TextPromptDialog open={dlg === "concluir"} onOpenChange={(v) => !v && setDlg(null)} title="Concluir tramitação" description={doc.reference} label="Nota de conclusão" placeholder="Ex.: Executado conforme despacho." confirm="Concluir" icon={<CheckCircle2 />} onConfirm={(t) => runAction(() => services.documents.conclude(doc.id, t), "Tramitação concluída")} />
      <TextPromptDialog open={dlg === "renomear"} onOpenChange={(v) => !v && setDlg(null)} title="Renomear documento" label="Novo título" confirm="Guardar" minLength={5} icon={<PenLine />} onConfirm={(t) => runAction(() => services.documents.rename(doc.id, t), "Título actualizado")} />
      <ConfirmDialog open={dlg === "arquivar"} onOpenChange={(v) => !v && setDlg(null)} title="Arquivar documento?" description={`${doc.reference} passará para o Arquivo Digital, com período de conservação de ${doc.retentionYears} anos.`} confirmLabel="Arquivar" onConfirm={() => { runAction(() => services.documents.archive(doc.id), "Documento arquivado"); }} />
      <ConfirmDialog open={dlg === "eliminar"} onOpenChange={(v) => !v && setDlg(null)} destructive title="Eliminar rascunho?" description="Apenas rascunhos podem ser eliminados. Esta acção é registada na auditoria." confirmLabel="Eliminar" onConfirm={() => { if (runAction(() => services.documents.deleteDraft(doc.id), "Rascunho eliminado")) router.push("/documentos"); }} />
    </div>
  );
}

/** Secção de assinaturas: etapas concluídas e pendentes, responsável actual e estado. */
function SignaturesPanel({ doc, onDefine, onSign }: { doc: Document; onDefine?: () => void; onSign?: () => void }) {
  const { employee, unit } = useLookups();
  const active = doc.signatures.filter((s) => !s.superseded);
  const old = doc.signatures.filter((s) => s.superseded);
  const byId = new Map(doc.signatures.map((s) => [s.id, s]));
  const flow = doc.signatureFlow ?? [];
  const step = currentSignatureStep(doc);
  const rows = flow.length
    ? flow.map((st) => ({ key: st.id, label: st.label, signerId: st.signerId, sig: st.signatureId ? byId.get(st.signatureId) : undefined, current: st.id === step?.id }))
    : active.map((s) => ({ key: s.id, label: s.stepLabel ?? "Assinado por", signerId: s.signerId, sig: s, current: false }));
  const signedCount = rows.filter((r) => r.sig).length;
  return (
    <div className="space-y-4" data-testid="painel-assinaturas">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold">{rows.length ? `${signedCount} de ${rows.length} assinaturas efectuadas` : "Sem assinaturas"}</p>
          <p className="text-[13px] text-muted-foreground">{step ? <>Responsável actual: <strong className="text-foreground">{employee.get(step.signerId)?.name}</strong> ({step.label.toLowerCase()})</> : doc.status === "assinado" ? "Circuito de assinaturas concluído." : doc.requiresSignature || doc.status === "a_aguardar_assinatura" ? `Assinatura pendente${doc.responsibleId ? ` — responsável: ${employee.get(doc.responsibleId)?.name ?? "—"}` : ""}.` : "Este documento não exige assinatura."} · Estado: <StatusBadge status={doc.status} /></p>
        </div>
        <div className="flex gap-2">
          {onSign && <Button onClick={onSign}><FileSignature /> Assinar agora</Button>}
          {onDefine && <Button variant="outline" onClick={onDefine}><Users /> Definir signatários</Button>}
        </div>
      </div>
      {rows.length > 0 && (
        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full min-w-[720px] text-[13px]">
            <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
              <tr><th className="px-3 py-2 font-medium">Etapa</th><th className="px-3 py-2 font-medium">Signatário</th><th className="px-3 py-2 font-medium">Cargo · Departamento</th><th className="px-3 py-2 font-medium">Data</th><th className="px-3 py-2 font-medium">Hora</th><th className="px-3 py-2 font-medium">Versão</th><th className="px-3 py-2 font-medium">Estado</th></tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const e = employee.get(r.signerId);
                return (
                  <tr key={r.key} className={cn("border-t border-border", r.current && "bg-violet-50/60 dark:bg-violet-950/20")}>
                    <td className="px-3 py-2.5 font-medium">{r.label}</td>
                    <td className="px-3 py-2.5"><span className="flex items-center gap-2"><EmployeeAvatar employee={e} size="xs" />{e?.name}</span></td>
                    <td className="px-3 py-2.5 text-muted-foreground">{r.sig?.position ?? e?.position} · {unit.get(r.sig?.unitId ?? e?.unitId ?? "")?.shortName}</td>
                    <td className="px-3 py-2.5 tabular-nums">{r.sig ? formatDate(r.sig.signedAt) : "—"}</td>
                    <td className="px-3 py-2.5 tabular-nums">{r.sig ? formatSignatureDate(r.sig.signedAt).split("— ")[1] : "—"}</td>
                    <td className="px-3 py-2.5 font-mono text-xs">{r.sig?.version ? `v${r.sig.version}` : "—"}</td>
                    <td className="px-3 py-2.5">{r.sig ? <Badge tone="green"><CheckCircle2 className="size-3" /> Assinado</Badge> : <Badge tone={r.current ? "purple" : "muted"}>{r.current ? "Aguarda assinatura" : "Pendente"}</Badge>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {old.length > 0 && <p className="text-xs text-muted-foreground">{old.length} assinatura(s) de versões anteriores mantida(s) no histórico (sem efeito na versão actual).</p>}
      <p className="flex items-start gap-2 rounded-lg bg-muted/50 px-3 py-2 text-xs text-muted-foreground"><Info className="mt-0.5 size-3.5 shrink-0" /> As assinaturas são imagens apostas pelos próprios signatários após confirmação expressa. Não constituem assinatura digital certificada · Sem validade jurídica.</p>
    </div>
  );
}

const STEP_LABELS = ["Elaborado por", "Verificado por", "Aprovado por", "Autorizado por"];

function SignatoriesDialog({ open, onOpenChange, doc }: { open: boolean; onOpenChange: (v: boolean) => void; doc: Document }) {
  const [rows, setRows] = React.useState<{ label: string; signerId: string }[]>([]);
  React.useEffect(() => {
    if (open) setRows(doc.signatureFlow?.length ? doc.signatureFlow.map((s) => ({ label: s.label, signerId: s.signerId })) : [{ label: "Elaborado por", signerId: doc.authorId }, { label: "Aprovado por", signerId: "" }]);
  }, [open, doc]);
  const valid = rows.length > 0 && rows.every((r) => r.signerId && r.label.trim());
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="lg">
        <DialogHeader title="Definir signatários" description="Cada etapa tem o seu signatário. A ordem é respeitada." icon={<Users />} />
        <DialogBody className="space-y-3">
          {rows.map((r, i) => (
            <div key={i} className="grid gap-2 rounded-xl border border-border p-3 sm:grid-cols-[180px_1fr_auto] sm:items-end">
              <Field label={`Etapa ${i + 1}`} htmlFor={`sg-l-${i}`}>
                <NativeSelect id={`sg-l-${i}`} value={r.label} onChange={(e) => setRows((x) => x.map((y, j) => (j === i ? { ...y, label: e.target.value } : y)))}>
                  {STEP_LABELS.map((l) => <option key={l} value={l}>{l}</option>)}
                </NativeSelect>
              </Field>
              <Field label="Signatário" htmlFor={`sg-p-${i}`}>
                <PersonSelect id={`sg-p-${i}`} value={r.signerId} onChange={(v) => setRows((x) => x.map((y, j) => (j === i ? { ...y, signerId: v } : y)))} />
              </Field>
              <Button variant="ghost" size="icon" aria-label="Remover etapa" disabled={rows.length === 1} onClick={() => setRows((x) => x.filter((_, j) => j !== i))}><Trash2 /></Button>
            </div>
          ))}
          {rows.length < 4 && <Button variant="outline" size="sm" onClick={() => setRows((x) => [...x, { label: STEP_LABELS[Math.min(x.length, 3)], signerId: "" }])}><Plus /> Adicionar etapa</Button>}
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button disabled={!valid} onClick={() => { if (runAction(() => services.signatures.setFlow(doc.id, rows), "Signatários definidos", "Cada signatário assina pela ordem indicada.")) onOpenChange(false); }}>Guardar signatários</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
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
