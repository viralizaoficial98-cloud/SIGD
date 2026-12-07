"use client";
/* Caixa de Entrada.
   Cada item aponta para um documento ou processo real (sem ligações fictícias).
   O documento abre-se num painel lateral, sem sair da caixa; os itens de processo
   apresentam a lista dos documentos do processo. */
import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  AlertTriangle, ArrowLeft, CheckCircle2, Clock, CornerUpLeft, Eye, FileSignature, FileText, FolderKanban, History, Inbox, Mail, MailOpen,
  MessageCircleQuestion, MessageSquareText, Paperclip, Reply, Send, ShieldCheck, Stamp, ThumbsDown,
} from "lucide-react";
import { DOCUMENT_TYPES } from "@/config/document-types";
import { INBOX_KIND, INBOX_STATE } from "@/config/labels";
import { EmployeeAvatar } from "@/components/common/avatar";
import { ConfidentialityBadge, DeadlineBadge, PriorityBadge, StatusBadge } from "@/components/common/badges";
import { EmptyState } from "@/components/common/empty-state";
import { FilterSelect } from "@/components/common/filters";
import { PageHeader } from "@/components/common/page-header";
import { SearchInput } from "@/components/common/search-input";
import { AnswerClarificationDialog, ClarificationBanner, RequestClarificationDialog, canRequestClarification, usePendingClarification } from "@/components/documents/clarification-dialogs";
import { DocumentPreviewSheet, type PreviewTab } from "@/components/documents/document-preview-sheet";
import { DecisionDialog, OpinionDialog, RouteDialog } from "@/components/documents/workflow-dialogs";
import { StartChatButton } from "@/components/messages/start-chat-button";
import { ApproveSignDialog } from "@/components/signatures/approve-sign-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/menu";
import { useAccess } from "@/hooks/use-access";
import { useLookups, useMyInbox } from "@/hooks/use-visible";
import { getDepartmentOf } from "@/lib/org";
import { can, canViewDocument } from "@/lib/permissions";
import { canSignNow } from "@/lib/signatures";
import { formatDateTime, formatRelative } from "@/lib/utils/dates";
import { normalize, stripHtml } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import { markInboxRead, setInboxState } from "@/services";
import { useData } from "@/stores/data-store";
import type { Document, InboxItem, InboxState, Process } from "@/types";

const HIGH = ["alta", "urgente"];

/** Resolve o item: documento e/ou processo associados, origem e prioridade. */
function useResolver() {
  const { document, process, employee, unit } = useLookups();
  const units = useData((s) => s.units);
  return React.useCallback((i: InboxItem) => {
    const doc = i.entityType === "documento" ? document.get(i.entityId) : undefined;
    const proc = i.entityType === "processo" ? process.get(i.entityId) : doc?.processId ? process.get(doc.processId) : undefined;
    const sender = employee.get(i.senderId);
    const originUnitId = doc?.unitId ?? proc?.originUnitId ?? sender?.unitId;
    const origin = originUnitId ? (getDepartmentOf(units, originUnitId) ?? unit.get(originUnitId)) : undefined;
    const title = doc?.title ?? (i.entityType === "processo" ? proc?.subject : undefined);
    const reference = doc?.reference ?? (i.entityType === "processo" ? proc?.reference : undefined);
    const priority = doc?.priority ?? proc?.priority ?? "normal";
    const deadline = i.deadline ?? doc?.deadline ?? proc?.deadline ?? null;
    return { doc, proc, sender, origin, title, reference, priority, deadline };
  }, [document, process, employee, unit, units]);
}

export function InboxView() {
  const sp = useSearchParams();
  const router = useRouter();
  const items = useMyInbox();
  const resolve = useResolver();
  const [state, setState] = React.useState<InboxState | "todos">(sp.get("estado") as InboxState | null ?? "a_tratar");
  const [kind, setKind] = React.useState(sp.get("tipo") ?? "");
  const [q, setQ] = React.useState("");
  const [onlyUnread, setOnlyUnread] = React.useState(false);
  const [priorityOnly, setPriorityOnly] = React.useState(sp.get("filtro") === "prioritarios");
  const [selected, setSelected] = React.useState<string | null>(sp.get("item"));
  const now = React.useMemo(() => new Date(), []);

  const rows = React.useMemo(() => items.map((i) => ({ item: i, r: resolve(i) })), [items, resolve]);
  const isPriority = (r: ReturnType<typeof resolve>, i: InboxItem) => HIGH.includes(r.priority) || (!!r.deadline && new Date(r.deadline) < now && i.state !== "concluido");
  const list = rows
    .filter(({ item: i }) => state === "todos" || i.state === state)
    .filter(({ item: i }) => !kind || i.kind === kind)
    .filter(({ item: i }) => !onlyUnread || !i.read)
    .filter(({ item: i, r }) => !priorityOnly || isPriority(r, i))
    .filter(({ item: i, r }) => !q || normalize(`${r.title} ${r.reference} ${r.sender?.name} ${r.origin?.name} ${r.proc?.reference ?? ""} ${i.note}`).includes(normalize(q)));
  const counts = Object.fromEntries((Object.keys(INBOX_STATE) as InboxState[]).map((s) => [s, items.filter((i) => i.state === s).length]));
  const current = items.find((i) => i.id === selected) ?? null;

  React.useEffect(() => { if (current && !current.read) markInboxRead(current.id); }, [current]);
  const select = (id: string | null) => {
    setSelected(id);
    const params = new URLSearchParams(sp.toString());
    if (id) params.set("item", id); else params.delete("item");
    router.replace(`/caixa-de-entrada${params.size ? `?${params}` : ""}`, { scroll: false });
  };

  return (
    <div className="space-y-4">
      <PageHeader eyebrow="Área de trabalho" title="Caixa de Entrada" description={`${items.filter((i) => !i.read).length} itens não lidos · documentos e processos encaminhados para si.`} />
      <Card className="flex flex-wrap items-center gap-2 p-3">
        <Tabs value={state} onValueChange={(v) => setState(v as typeof state)}>
          <TabsList className="flex-wrap">
            {(Object.keys(INBOX_STATE) as InboxState[]).map((s) => <TabsTrigger key={s} value={s} data-testid={`estado-${s}`}>{INBOX_STATE[s].label} <span className="ml-1 text-[11px] text-muted-foreground" data-count={counts[s]}>{counts[s]}</span></TabsTrigger>)}
            <TabsTrigger value="todos">Todos <span className="ml-1 text-[11px] text-muted-foreground">{items.length}</span></TabsTrigger>
          </TabsList>
        </Tabs>
        <SearchInput value={q} onChange={setQ} placeholder="Pesquisar por título, referência, remetente…" className="w-full sm:w-72" />
        <FilterSelect label="Tipo" value={kind} onChange={setKind} options={Object.entries(INBOX_KIND).map(([value, k]) => ({ value, label: k.label }))} />
        <button onClick={() => setOnlyUnread((v) => !v)} className={cn("h-9 rounded-lg border px-3 text-[13px] font-medium transition", onlyUnread ? "border-primary bg-accent text-primary" : "border-border text-muted-foreground hover:text-foreground")}>Apenas não lidos</button>
        <button onClick={() => setPriorityOnly((v) => !v)} data-testid="filtro-prioritarios" className={cn("h-9 rounded-lg border px-3 text-[13px] font-medium transition", priorityOnly ? "border-primary bg-accent text-primary" : "border-border text-muted-foreground hover:text-foreground")}>Prioritários ou em atraso</button>
      </Card>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,440px)_1fr]">
        <Card className={cn("overflow-hidden", current && "hidden lg:block")}>
          {list.length === 0 ? <EmptyState icon={<Inbox />} title="Nada por aqui" description="Não existem itens com estes critérios." /> : (
            <ul className="max-h-[calc(100dvh-280px)] divide-y divide-border overflow-y-auto scrollbar-thin" data-testid="lista-caixa">
              {list.map(({ item: i, r }) => (
                <li key={i.id}>
                  <button onClick={() => select(i.id)} data-testid="item-caixa" data-item={i.id} className={cn("flex w-full gap-3 px-4 py-3 text-left transition hover:bg-muted/50", selected === i.id && "bg-accent/70 hover:bg-accent/70")}>
                    <span className={cn("mt-2 size-2 shrink-0 rounded-full", i.read ? "bg-transparent" : "bg-primary")} />
                    <EmployeeAvatar employee={r.sender} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2"><p className={cn("truncate text-[13px]", !i.read ? "font-semibold" : "text-muted-foreground")}>{r.sender?.name}</p><time className="shrink-0 text-[11px] text-muted-foreground">{formatRelative(i.receivedAt)}</time></div>
                      <p className={cn("truncate text-[13.5px]", !i.read && "font-semibold")}>{r.title ?? "Item indisponível"}</p>
                      <p className="truncate text-[11.5px] text-muted-foreground">{r.origin?.shortName ?? r.origin?.name}{r.proc && i.entityType === "documento" ? ` · Processo ${r.proc.reference}` : ""}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <Badge tone={INBOX_KIND[i.kind].tone}>{INBOX_KIND[i.kind].label}</Badge>
                        {i.entityType === "processo" && <Badge tone="sky"><FolderKanban className="size-3" /> Processo</Badge>}
                        {HIGH.includes(r.priority) && <PriorityBadge priority={r.priority} compact />}
                        <span className="truncate font-mono text-[11px] text-muted-foreground">{r.reference}</span>
                        {r.deadline && <DeadlineBadge deadline={r.deadline} done={i.state === "concluido"} className="ml-auto" />}
                      </div>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <div className={cn(!current && "hidden lg:block")}>
          {current ? <InboxDetail key={current.id} item={current} onBack={() => select(null)} /> : <Card className="grid h-full min-h-[400px] place-items-center"><EmptyState icon={<Mail />} title="Seleccione um item" description="Escolha um item da lista para ver os detalhes e agir." /></Card>}
        </div>
      </div>
    </div>
  );
}

type Dlg = null | "encaminhar" | "decisao" | "devolver" | "parecer" | "assinar" | "esclarecer" | "responder";

function InboxDetail({ item, onBack }: { item: InboxItem; onBack: () => void }) {
  const ctx = useAccess()!;
  const resolve = useResolver();
  const { doc, proc, sender, origin, title, reference, priority, deadline } = resolve(item);
  const { document } = useLookups();
  const approvals = useData((s) => s.approvals);
  const toFormalize = useData((s) => (doc && can(ctx, "despachos.formalizar") ? s.dispatches.find((x) => x.documentId === doc.id && x.formalizedAt === null) : undefined));
  const [dlg, setDlg] = React.useState<Dlg>(null);
  const [preview, setPreview] = React.useState<{ id: string; tab: PreviewTab } | null>(null);
  const me = ctx.employee.id;
  const pending = usePendingClarification(doc?.id);
  const approval = doc ? approvals.find((a) => a.documentId === doc.id && a.approverId === me && a.status === "pendente") : undefined;
  const maySign = !!doc && canSignNow(doc, me, approvals);
  const open = item.state !== "concluido";
  const awaiting = doc?.status === "aguarda_esclarecimento";
  const responsible = doc ? [doc.responsibleId, doc.authorId].find((id) => id && id !== me) ?? item.senderId : proc ? (proc.currentResponsibleId !== me ? proc.currentResponsibleId : proc.createdById) : item.senderId;
  const procDocs = proc ? proc.documentIds.map((id) => document.get(id)).filter((d): d is Document => !!d) : [];
  const move = (s: InboxState, msg: string) => { setInboxState(item.id, s); toast.success(msg); };
  const openDoc = (id: string, tab: PreviewTab = "documento") => setPreview({ id, tab });

  return (
    <Card className="overflow-hidden" data-testid="detalhe-caixa">
      <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-2.5">
        <Button variant="ghost" size="sm" className="lg:hidden" onClick={onBack}><ArrowLeft /> Voltar</Button>
        <Badge tone={INBOX_STATE[item.state].tone} dot>{INBOX_STATE[item.state].label}</Badge>
        <div className="ml-auto flex gap-1">
          <Button variant="ghost" size="sm" onClick={() => { markInboxRead(item.id, !item.read); }}>{item.read ? <><Mail /> Marcar não lido</> : <><MailOpen /> Marcar lido</>}</Button>
        </div>
      </div>
      <div className="space-y-5 p-5">
        <div className="flex items-start gap-3">
          <EmployeeAvatar employee={sender} size="md" />
          <div className="min-w-0">
            <p className="text-[13.5px]"><strong>{sender?.name}</strong> <span className="text-muted-foreground">· {sender?.position}</span></p>
            <p className="text-xs text-muted-foreground">Recebido em {formatDateTime(item.receivedAt)}</p>
          </div>
        </div>
        {item.note && <blockquote className="rounded-lg border-l-4 border-primary bg-accent/50 px-4 py-2.5 text-[13.5px]">{item.note}</blockquote>}

        <div className="rounded-xl border border-border p-4">
          <p className="font-mono text-xs text-muted-foreground">{reference}</p>
          <h2 className="mt-0.5 text-lg font-semibold" data-testid="titulo-item">{title ?? "Item indisponível"}</h2>
          <dl className="mt-3 grid grid-cols-[130px_1fr] gap-x-3 gap-y-2 text-[13px]" data-testid="campos-item">
            <dt className="text-muted-foreground">Remetente</dt><dd>{sender?.name} <span className="text-muted-foreground">· {sender?.position}</span></dd>
            <dt className="text-muted-foreground">Departamento de origem</dt><dd>{origin?.name ?? "—"}</dd>
            <dt className="text-muted-foreground">Tipo</dt><dd>{doc ? DOCUMENT_TYPES[doc.typeId].name : proc ? `Processo · ${proc.type}` : "—"} <span className="text-muted-foreground">· {INBOX_KIND[item.kind].label}</span></dd>
            <dt className="text-muted-foreground">Data de recepção</dt><dd>{formatDateTime(item.receivedAt)}</dd>
            <dt className="text-muted-foreground">Prioridade</dt><dd><PriorityBadge priority={priority} /></dd>
            <dt className="text-muted-foreground">Prazo</dt><dd>{deadline ? <DeadlineBadge deadline={deadline} done={!open} /> : "Sem prazo"}</dd>
            <dt className="text-muted-foreground">Estado</dt><dd className="flex flex-wrap gap-1.5">{doc ? <StatusBadge status={doc.status} /> : proc ? <StatusBadge kind="process" status={proc.status} /> : "—"}{doc && <ConfidentialityBadge level={doc.confidentiality} compact />}</dd>
            <dt className="text-muted-foreground">Processo</dt><dd>{proc ? <Link href={`/processos/${proc.id}`} className="font-mono text-[12.5px] text-primary hover:underline">{proc.reference}</Link> : "Sem processo associado"}</dd>
            <dt className="text-muted-foreground">Acção solicitada</dt><dd className="font-medium" data-testid="accao-solicitada">{INBOX_KIND[item.kind].action}</dd>
          </dl>
          {doc && canViewDocument(ctx, doc) && <p className="mt-3 line-clamp-3 text-[13px] leading-relaxed text-muted-foreground">{stripHtml(doc.content).slice(0, 360)}…</p>}
          {!doc && !proc && <p className="mt-3 flex items-center gap-2 text-[13px] text-muted-foreground"><AlertTriangle className="size-4" /> O elemento associado já não está disponível.</p>}
        </div>

        {doc && <ClarificationBanner doc={doc} />}

        {/* Acções principais */}
        {doc && (
          <div className="flex flex-wrap gap-2" data-testid="accoes-item">
            <Button onClick={() => openDoc(doc.id)} data-testid="abrir-documento"><Eye /> Abrir Documento</Button>
            {proc && <Button variant="outline" asChild data-testid="consultar-processo"><Link href={`/processos/${proc.id}`}><FolderKanban /> Consultar Processo</Link></Button>}
            <Button variant="outline" onClick={() => openDoc(doc.id, "anexos")} data-testid="ver-anexos"><Paperclip /> Visualizar Anexos ({doc.attachments.length})</Button>
            <Button variant="outline" onClick={() => openDoc(doc.id, "historico")} data-testid="ver-historico"><History /> Consultar Histórico</Button>
          </div>
        )}
        {proc && !doc && (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2" data-testid="accoes-item">
              <Button asChild data-testid="abrir-processo"><Link href={`/processos/${proc.id}`}><FolderKanban /> Abrir Processo</Link></Button>
            </div>
            <ProcessDocuments proc={proc} docs={procDocs} onOpen={openDoc} />
          </div>
        )}

        {/* Decisão e tramitação */}
        <div className="flex flex-wrap gap-2 border-t border-border pt-4" data-testid="accoes-decisao">
          {doc && approval && !maySign && !awaiting && <Button onClick={() => setDlg("decisao")} data-testid="aprovar"><ShieldCheck /> Aprovar</Button>}
          {doc && maySign && !awaiting && <Button onClick={() => setDlg("assinar")} data-testid="assinar"><FileSignature /> {approval ? "Aprovar e Assinar" : "Assinar"}</Button>}
          {doc && approval && !awaiting && <Button variant="outline" onClick={() => setDlg("devolver")}><ThumbsDown /> Devolver</Button>}
          {doc && item.kind === "parecer" && open && <Button variant="outline" onClick={() => setDlg("parecer")} data-testid="emitir-parecer"><MessageSquareText /> Emitir Parecer</Button>}
          {doc && canRequestClarification(ctx, doc, pending) && <Button variant="outline" onClick={() => setDlg("esclarecer")} data-testid="solicitar-esclarecimento"><MessageCircleQuestion /> Solicitar Esclarecimento</Button>}
          {pending && pending.responsibleId === me && <Button onClick={() => setDlg("responder")} data-testid="responder-esclarecimento-caixa"><Reply /> Responder Esclarecimento</Button>}
          {toFormalize && <Button asChild data-testid="formalizar-despacho-caixa"><Link href={`/despachos?id=${toFormalize.id}`}><Stamp /> Formalizar Despacho</Link></Button>}
          {responsible && <StartChatButton employeeId={responsible} documentId={doc?.id ?? null} processId={proc?.id ?? null} label="Conversar com o Responsável" />}
          {doc && can(ctx, "documentos.encaminhar") && doc.status !== "rascunho" && !doc.locked && <Button variant="outline" onClick={() => setDlg("encaminhar")}><Send /> Encaminhar</Button>}
        </div>
        <div className="flex flex-wrap gap-2">
          {item.state !== "aguardar_resposta" && open && <Button variant="ghost" size="sm" onClick={() => move("aguardar_resposta", "Movido para «A aguardar resposta»")}><Clock /> Aguardar resposta</Button>}
          {open ? <Button variant="ghost" size="sm" onClick={() => move("concluido", "Item concluído")} data-testid="concluir-item"><CheckCircle2 /> Marcar como concluído</Button> : <Button variant="ghost" size="sm" onClick={() => move("a_tratar", "Item reaberto")}><CornerUpLeft /> Reabrir</Button>}
        </div>
      </div>

      <DocumentPreviewSheet documentId={preview?.id ?? null} tab={preview?.tab} onOpenChange={(v) => !v && setPreview(null)} />
      {doc && <RouteDialog open={dlg === "encaminhar"} onOpenChange={(v) => !v && setDlg(null)} doc={doc} kind="encaminhar" />}
      {doc && <OpinionDialog open={dlg === "parecer"} onOpenChange={(v) => !v && setDlg(null)} doc={doc} />}
      {doc && approval && <DecisionDialog key={dlg ?? "x"} open={dlg === "decisao" || dlg === "devolver"} onOpenChange={(v) => !v && setDlg(null)} approvalId={approval.id} doc={doc} initial={dlg === "devolver" ? "devolvido" : "aprovado"} />}
      {doc && maySign && <ApproveSignDialog open={dlg === "assinar"} onOpenChange={(v) => !v && setDlg(null)} doc={doc} approvalId={approval?.id} withApproval={!!approval} />}
      {doc && <RequestClarificationDialog open={dlg === "esclarecer"} onOpenChange={(v) => !v && setDlg(null)} doc={doc} />}
      {pending && <AnswerClarificationDialog open={dlg === "responder"} onOpenChange={(v) => !v && setDlg(null)} request={pending} />}
    </Card>
  );
}

function ProcessDocuments({ proc, docs, onOpen }: { proc: Process; docs: Document[]; onOpen: (id: string) => void }) {
  const ctx = useAccess();
  return (
    <div className="rounded-xl border border-border" data-testid="documentos-processo">
      <p className="flex items-center gap-2 border-b border-border px-4 py-2.5 text-[13px] font-semibold"><FileText className="size-4 text-primary" /> Documentos do processo <span className="font-normal text-muted-foreground">({docs.length})</span></p>
      <p className="px-4 pt-2 text-xs text-muted-foreground">Etapa actual: <strong className="text-foreground">{proc.steps[proc.currentStepIndex]?.name ?? "—"}</strong> · {proc.steps.filter((s) => s.status === "concluida").length}/{proc.steps.length} etapas concluídas</p>
      {docs.length === 0 ? <p className="px-4 py-3 text-[13px] text-muted-foreground">O processo ainda não tem documentos associados.</p> : (
        <ul className="divide-y divide-border">
          {docs.map((d) => {
            const allowed = canViewDocument(ctx, d);
            return (
              <li key={d.id} className="flex items-center gap-3 px-4 py-2.5">
                <div className="min-w-0 flex-1"><p className="font-mono text-[11px] text-muted-foreground">{d.reference}</p><p className="truncate text-[13.5px] font-medium">{d.title}</p></div>
                <StatusBadge status={d.status} />
                <Button size="sm" variant="outline" disabled={!allowed} onClick={() => onOpen(d.id)} data-testid="abrir-documento-processo"><Eye /> Abrir</Button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
