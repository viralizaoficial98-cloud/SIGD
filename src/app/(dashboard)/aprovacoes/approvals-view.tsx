"use client";
import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { CheckSquare, CornerUpLeft, Eye, FileSignature, Forward, History, MessageCircleQuestion, PenLine, ThumbsUp, XCircle } from "lucide-react";
import { ApproveSignDialog } from "@/components/signatures/approve-sign-dialog";
import { RequestClarificationDialog } from "@/components/documents/clarification-dialogs";
import { DocumentPreviewSheet } from "@/components/documents/document-preview-sheet";
import { StartChatButton } from "@/components/messages/start-chat-button";
import { canSignNow } from "@/lib/signatures";
import { APPROVAL_STATUS } from "@/config/labels";
import { DOCUMENT_TYPES } from "@/config/document-types";
import { EmployeeAvatar } from "@/components/common/avatar";
import { ConfidentialityBadge, DeadlineBadge, PriorityBadge, StatusBadge } from "@/components/common/badges";
import { EmptyState } from "@/components/common/empty-state";
import { FileIcon } from "@/components/common/file-icon";
import { MetricCard } from "@/components/common/metric-card";
import { PageHeader } from "@/components/common/page-header";
import { PersonSelect } from "@/components/common/person-select";
import { SearchInput } from "@/components/common/search-input";
import { DecisionDialog, type Decision } from "@/components/documents/workflow-dialogs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader } from "@/components/ui/dialog";
import { Field, Textarea } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/menu";
import { useAccess } from "@/hooks/use-access";
import { useLookups } from "@/hooks/use-visible";
import { formatDateTime, formatRelative } from "@/lib/utils/dates";
import { normalize, stripHtml } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import { services } from "@/services";
import { useData } from "@/stores/data-store";
import type { Approval, Document } from "@/types";

export function ApprovalsView() {
  const sp = useSearchParams();
  const ctx = useAccess()!;
  const approvals = useData((s) => s.approvals);
  const { document, employee, unit } = useLookups();
  const me = ctx.employee.id;
  const [tab, setTab] = React.useState<"pendentes" | "decididas" | "solicitadas">("pendentes");
  const [q, setQ] = React.useState("");
  const [decision, setDecision] = React.useState<{ a: Approval; d: Decision } | null>(null);
  const [fwd, setFwd] = React.useState<Approval | null>(null);
  const [preview, setPreview] = React.useState<string | null>(null);
  const [clarify, setClarify] = React.useState<Document | null>(null);
  const [signing, setSigning] = React.useState<{ doc: Document; approvalId: string | null } | null>(null);
  const documents = useData((s) => s.documents);
  const toSign = documents.filter((d) => !approvals.some((a) => a.documentId === d.id && a.approverId === me && a.status === "pendente") && canSignNow(d, me, approvals));
  const highlight = sp.get("id");
  const now = new Date();

  const pending = approvals.filter((a) => a.approverId === me && a.status === "pendente");
  const decided = approvals.filter((a) => a.approverId === me && a.status !== "pendente");
  const requested = approvals.filter((a) => a.requestedById === me);
  const base = tab === "pendentes" ? pending : tab === "decididas" ? decided : requested;
  const list = base
    .filter((a) => { const d = document.get(a.documentId); return !q || normalize(`${d?.title} ${d?.reference}`).includes(normalize(q)); })
    .sort((a, b) => (tab === "pendentes" ? (a.dueAt ?? "9").localeCompare(b.dueAt ?? "9") : (b.decidedAt ?? b.requestedAt).localeCompare(a.decidedAt ?? a.requestedAt)));

  return (
    <div className="space-y-4">
      <PageHeader eyebrow="Gestão documental" title="Aprovações e Despachos" description="Documentos que aguardam a sua decisão ou assinatura." actions={<Button variant="outline" asChild><Link href="/despachos"><PenLine /> Despachos</Link></Button>} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricCard label="A aguardar decisão" value={pending.length} icon={<CheckSquare />} tone="warning" />
        <MetricCard label="Fora do prazo" value={pending.filter((a) => a.dueAt && new Date(a.dueAt) < now).length} icon={<History />} tone="danger" />
        <MetricCard label="Decididas (total)" value={decided.length} icon={<ThumbsUp />} tone="success" />
        <MetricCard label="Pedidos submetidos" value={requested.length} icon={<Forward />} />
      </div>
      <Card className="flex flex-wrap items-center gap-2 p-3">
        <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)}>
          <TabsList>
            <TabsTrigger value="pendentes">Pendentes <span className="ml-1 text-[11px] text-muted-foreground">{pending.length}</span></TabsTrigger>
            <TabsTrigger value="decididas">Decididas</TabsTrigger>
            <TabsTrigger value="solicitadas">Solicitadas por mim</TabsTrigger>
          </TabsList>
        </Tabs>
        <SearchInput value={q} onChange={setQ} placeholder="Pesquisar…" className="w-full sm:w-72" />
      </Card>

      {tab === "pendentes" && toSign.length > 0 && (
        <Card id="assinaturas" className="scroll-mt-24 border-violet-200 p-4 dark:border-violet-900" data-testid="aguardam-assinatura">
          <p className="mb-3 flex items-center gap-2 text-sm font-semibold"><FileSignature className="size-4 text-violet-600" /> Aguardam a sua assinatura <Badge tone="purple">{toSign.length}</Badge></p>
          <ul className="divide-y divide-border">
            {toSign.map((d) => (
              <li key={d.id} className="flex flex-col gap-2 py-2.5 sm:flex-row sm:items-center sm:justify-between">
                <Link href={`/documentos/${d.id}`} className="min-w-0"><span className="block font-mono text-xs text-muted-foreground">{d.reference}</span><span className="block truncate text-[14px] font-medium hover:text-primary">{d.title}</span></Link>
                <div className="flex gap-1.5"><Button size="sm" onClick={() => setSigning({ doc: d, approvalId: null })}><FileSignature /> Assinar</Button><Button size="sm" variant="ghost" asChild><Link href={`/documentos/${d.id}`}><Eye /> Ver</Link></Button></div>
              </li>
            ))}
          </ul>
        </Card>
      )}
      {list.length === 0 && <Card><EmptyState icon={<CheckSquare />} title={tab === "pendentes" ? "Sem aprovações pendentes" : "Sem registos"} description={tab === "pendentes" ? "Todas as decisões estão em dia." : undefined} /></Card>}
      <div className="space-y-3">
        {list.map((a) => {
          const d = document.get(a.documentId);
          if (!d) return null;
          const overdue = a.status === "pendente" && a.dueAt && new Date(a.dueAt) < now;
          return (
            <Card key={a.id} className={cn("p-4 transition sm:p-5", highlight === a.id && "ring-2 ring-primary", overdue && "border-danger/40")}>
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
                <FileIcon kind={d.fileKind} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2"><span className="font-mono text-xs text-muted-foreground">{d.reference}</span><StatusBadge status={d.status} /><PriorityBadge priority={d.priority} /><ConfidentialityBadge level={d.confidentiality} compact /></div>
                  <Link href={`/documentos/${d.id}`} className="mt-1 block text-[15px] font-semibold hover:text-primary">{d.title}</Link>
                  <p className="mt-1 line-clamp-2 text-[13px] text-muted-foreground">{stripHtml(d.content).slice(0, 220)}</p>
                  <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1.5"><EmployeeAvatar employee={employee.get(a.requestedById)} size="xs" />Solicitado por {employee.get(a.requestedById)?.name} · {formatRelative(a.requestedAt)}</span>
                    {tab === "solicitadas" && <span>Aprovador: <strong className="text-foreground">{employee.get(a.approverId)?.name}</strong></span>}
                    <span>{DOCUMENT_TYPES[d.typeId].name} · {unit.get(d.unitId)?.shortName}</span>
                    {d.attachments.length > 0 && <span>{d.attachments.length} anexos</span>}
                  </div>
                  {a.comment && <p className="mt-2 rounded-md bg-muted/60 px-3 py-1.5 text-[12.5px]">“{a.comment}”</p>}
                </div>
                <div className="flex shrink-0 flex-col items-start gap-2 lg:items-end">
                  {a.status === "pendente" ? <DeadlineBadge deadline={a.dueAt} /> : <Badge tone={APPROVAL_STATUS[a.status].tone} dot>{APPROVAL_STATUS[a.status].label}{a.decidedAt ? ` · ${formatDateTime(a.decidedAt)}` : ""}</Badge>}
                  {tab === "pendentes" && d.status === "aguarda_esclarecimento" && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone="orange" dot>Aguarda esclarecimento</Badge>
                      <Button size="sm" variant="ghost" onClick={() => setPreview(d.id)}><Eye /> Ver</Button>
                    </div>
                  )}
                  {tab === "pendentes" && d.status !== "aguarda_esclarecimento" && (
                    <div className="flex flex-wrap gap-1.5">
                      {canSignNow(d, me, approvals) ? (
                        <>
                          <Button size="sm" onClick={() => setSigning({ doc: d, approvalId: a.id })}><FileSignature /> Aprovar e Assinar</Button>
                          <Button size="sm" variant="outline" onClick={() => setDecision({ a, d: "aprovado" })}><ThumbsUp /> Aprovar</Button>
                        </>
                      ) : <Button size="sm" onClick={() => setDecision({ a, d: "aprovado" })}><ThumbsUp /> Aprovar</Button>}
                      <Button size="sm" variant="outline" onClick={() => setDecision({ a, d: "devolvido" })}><CornerUpLeft /> Devolver</Button>
                      <Button size="sm" variant="destructive-outline" onClick={() => setDecision({ a, d: "rejeitado" })}><XCircle /> Rejeitar</Button>
                      <Button size="sm" variant="ghost" onClick={() => setClarify(d)}><MessageCircleQuestion /> Esclarecimento</Button>
                      <Button size="sm" variant="ghost" onClick={() => setFwd(a)}><Forward /> Encaminhar</Button>
                      <Button size="sm" variant="ghost" onClick={() => setPreview(d.id)} data-testid="ver-documento-aprovacao"><Eye /> Ver</Button>
                    </div>
                  )}
                  {a.requestedById !== me && <StartChatButton employeeId={a.requestedById} documentId={d.id} processId={d.processId} size="sm" variant="ghost" label="Conversar" />}
                </div>
              </div>
            </Card>
          );
        })}
      </div>
      {decision && document.get(decision.a.documentId) && <DecisionDialog open onOpenChange={(v) => !v && setDecision(null)} approvalId={decision.a.id} doc={document.get(decision.a.documentId)!} initial={decision.d} />}
      <ForwardDialog approval={fwd} onClose={() => setFwd(null)} />
      <DocumentPreviewSheet documentId={preview} onOpenChange={(v) => !v && setPreview(null)} />
      {clarify && <RequestClarificationDialog open onOpenChange={(v) => !v && setClarify(null)} doc={clarify} />}
      {signing && <ApproveSignDialog open onOpenChange={(v) => !v && setSigning(null)} doc={documents.find((x) => x.id === signing.doc.id) ?? signing.doc} approvalId={signing.approvalId} withApproval={!!signing.approvalId} />}
    </div>
  );
}

function ForwardDialog({ approval, onClose }: { approval: Approval | null; onClose: () => void }) {
  const [to, setTo] = React.useState("");
  const [c, setC] = React.useState("");
  React.useEffect(() => { setTo(""); setC(""); }, [approval]);
  return (
    <Dialog open={!!approval} onOpenChange={(v) => !v && onClose()}>
      <DialogContent size="md">
        <DialogHeader title="Encaminhar aprovação" description="A decisão passa para outro aprovador." icon={<Forward />} />
        <DialogBody className="space-y-4">
          <Field label="Novo aprovador" htmlFor="fw-to" required><PersonSelect id="fw-to" value={to} onChange={setTo} /></Field>
          <Field label="Comentário" htmlFor="fw-c"><Textarea id="fw-c" rows={3} value={c} onChange={(e) => setC(e.target.value)} /></Field>
        </DialogBody>
        <DialogFooter><Button variant="outline" onClick={onClose}>Cancelar</Button><Button disabled={!to} onClick={() => { if (!approval) return; services.approvals.forward(approval.id, to, c); toast.success("Aprovação reencaminhada"); onClose(); }}><Forward /> Encaminhar</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
