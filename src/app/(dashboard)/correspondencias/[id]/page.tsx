"use client";
import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, CheckCheck, CornerDownRight, FileText, MailX, Reply, Share2, Stamp } from "lucide-react";
import { CORRESPONDENCE_STATUS } from "@/config/labels";
import { AccessDenied } from "@/components/layout/access-denied";
import { EmployeeAvatar } from "@/components/common/avatar";
import { ConfidentialityBadge, DeadlineBadge, PriorityBadge, StatusBadge } from "@/components/common/badges";
import { EmptyState } from "@/components/common/empty-state";
import { FileIcon } from "@/components/common/file-icon";
import { PersonSelect } from "@/components/common/person-select";
import { ActivityTimeline } from "@/components/common/timeline";
import { TextPromptDialog } from "@/components/documents/workflow-dialogs";
import { ProtocolReceiptDialog } from "@/components/protocol/protocol-receipt";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader } from "@/components/ui/dialog";
import { Field, NativeSelect, Textarea } from "@/components/ui/input";
import { useAccess } from "@/hooks/use-access";
import { useLookups } from "@/hooks/use-visible";
import { can, canViewCorrespondence } from "@/lib/permissions";
import { formatDate, formatDateTime } from "@/lib/utils/dates";
import { formatBytes } from "@/lib/utils/format";
import { services } from "@/services";
import { useData } from "@/stores/data-store";
import type { Correspondence, Protocol } from "@/types";

export default function CorrespondencePage() {
  const { id } = useParams<{ id: string }>();
  const ctx = useAccess();
  const c = useData((s) => s.correspondences.find((x) => x.id === id));
  if (!c) return <Card className="mx-auto mt-10 max-w-lg"><EmptyState icon={<MailX />} title="Correspondência não encontrada" action={<Button asChild variant="outline"><Link href="/correspondencias"><ArrowLeft /> Voltar</Link></Button>} /></Card>;
  if (!canViewCorrespondence(ctx, c)) return <AccessDenied resource={`Correspondência ${c.reference}`} />;
  return <Detail c={c} />;
}

function Detail({ c }: { c: Correspondence }) {
  const router = useRouter();
  const ctx = useAccess()!;
  const { employee, unit, document } = useLookups();
  const protocols = useData((s) => s.protocols);
  const units = useData((s) => s.units);
  const correspondences = useData((s) => s.correspondences);
  const protocol = protocols.find((p) => p.id === c.protocolId) ?? null;
  const [receipt, setReceipt] = React.useState<Protocol | null>(null);
  const [replyOpen, setReplyOpen] = React.useState(false);
  const [distOpen, setDistOpen] = React.useState(false);
  const [dUnit, setDUnit] = React.useState(c.unitId);
  const [dResp, setDResp] = React.useState(c.responsibleId);
  const [dNote, setDNote] = React.useState("");
  const doc = c.documentId ? document.get(c.documentId) : null;
  const replies = correspondences.filter((x) => x.direction === "expedida" && x.history.some((h) => h.description.includes(c.reference)));
  const mine = c.responsibleId === ctx.employee.id;
  const canManage = mine || ["secretariado", "pca", "chefe_dep", "admin_af", "admin_op"].includes(ctx.role.id);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <button onClick={() => router.back()} className="mb-2 inline-flex items-center gap-1 text-[13px] text-muted-foreground hover:text-foreground"><ArrowLeft className="size-3.5" /> Voltar</button>
          <div className="flex flex-wrap items-center gap-2"><span className="font-mono text-[13px] text-muted-foreground">{c.reference}</span><StatusBadge kind="correspondence" status={c.status} /><PriorityBadge priority={c.priority} /><ConfidentialityBadge level={c.confidentiality} /></div>
          <h1 className="mt-1.5 text-xl font-semibold tracking-tight sm:text-2xl">{c.subject}</h1>
          <p className="mt-1 text-sm text-muted-foreground">Correspondência {c.direction} · {c.channel} · {formatDate(c.date)}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {protocol && <Button variant="outline" onClick={() => setReceipt(protocol)}><Stamp /> Comprovativo</Button>}
          {c.direction === "recebida" && !c.receiptConfirmed && mine && <Button variant="outline" onClick={() => { services.correspondence.confirmReceipt(c.id); toast.success("Recepção confirmada"); }}><CheckCheck /> Confirmar recepção</Button>}
          {canManage && c.direction === "recebida" && can(ctx, "encaminhar") && <Button variant="outline" onClick={() => setDistOpen(true)}><Share2 /> Distribuir</Button>}
          {canManage && c.direction === "recebida" && !["respondida", "arquivada"].includes(c.status) && can(ctx, "criar") && <Button onClick={() => setReplyOpen(true)}><Reply /> Responder</Button>}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-4">
          <Card>
            <CardHeader title="Dados da correspondência" />
            <dl className="grid gap-x-6 gap-y-3 border-t border-border p-5 text-[13px] sm:grid-cols-2">
              <div><dt className="text-muted-foreground">Remetente</dt><dd className="font-medium">{c.sender}</dd></div>
              <div><dt className="text-muted-foreground">Destinatário</dt><dd className="font-medium">{c.recipient}</dd></div>
              <div><dt className="text-muted-foreground">Unidade</dt><dd>{unit.get(c.unitId)?.name}</dd></div>
              <div><dt className="text-muted-foreground">Responsável</dt><dd className="flex items-center gap-1.5"><EmployeeAvatar employee={employee.get(c.responsibleId)} size="xs" />{employee.get(c.responsibleId)?.name}</dd></div>
              <div><dt className="text-muted-foreground">Prazo de resposta</dt><dd className="flex items-center gap-2">{c.responseDeadline ? formatDate(c.responseDeadline) : "Sem prazo"} <DeadlineBadge deadline={c.responseDeadline} done={["respondida", "concluida", "arquivada"].includes(c.status)} /></dd></div>
              <div><dt className="text-muted-foreground">Recepção</dt><dd>{c.receiptConfirmed ? "Confirmada" : "Por confirmar"}</dd></div>
              <div className="sm:col-span-2"><dt className="text-muted-foreground">Resumo</dt><dd className="leading-relaxed">{c.summary || "—"}</dd></div>
            </dl>
          </Card>
          <Card>
            <CardHeader title="Documento e anexos" />
            <div className="space-y-2 border-t border-border p-4">
              {doc && <Link href={`/documentos/${doc.id}`} className="flex items-center gap-3 rounded-lg border border-border px-3 py-2.5 hover:bg-muted"><FileText className="size-5 text-primary" /><div className="min-w-0"><p className="truncate text-[13.5px] font-medium">{doc.title}</p><p className="font-mono text-xs text-muted-foreground">{doc.reference}</p></div><StatusBadge status={doc.status} className="ml-auto" /></Link>}
              {c.attachments.map((a) => <div key={a.id} className="flex items-center gap-3 rounded-lg border border-border px-3 py-2"><FileIcon kind={a.kind} size="sm" /><span className="min-w-0 flex-1 truncate text-[13px]">{a.name}</span><span className="text-xs text-muted-foreground">{formatBytes(a.size)}</span></div>)}
              {!doc && c.attachments.length === 0 && <p className="text-[13px] text-muted-foreground">Sem documentos associados.</p>}
            </div>
          </Card>
          {replies.length > 0 && (
            <Card>
              <CardHeader title="Respostas" />
              <ul className="divide-y divide-border border-t border-border">{replies.map((r) => <li key={r.id}><Link href={`/correspondencias/${r.id}`} className="flex items-center gap-2 px-5 py-3 text-[13px] hover:bg-muted/50"><CornerDownRight className="size-4 text-muted-foreground" /><span className="font-mono text-xs">{r.reference}</span><span className="truncate">{r.subject}</span><span className="ml-auto text-xs text-muted-foreground">{formatDateTime(r.date)}</span></Link></li>)}</ul>
            </Card>
          )}
        </div>
        <div className="space-y-4">
          {canManage && (
            <Card className="p-4">
              <Field label="Alterar estado" htmlFor="c-status">
                <NativeSelect id="c-status" value={c.status} onChange={(e) => { services.correspondence.setStatus(c.id, e.target.value as Correspondence["status"]); toast.success("Estado actualizado"); }}>
                  {Object.entries(CORRESPONDENCE_STATUS).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
                </NativeSelect>
              </Field>
            </Card>
          )}
          <Card>
            <CardHeader title="Histórico" />
            <div className="border-t border-border p-4"><ActivityTimeline items={[...c.history].reverse()} employees={employee} /></div>
          </Card>
        </div>
      </div>

      <ProtocolReceiptDialog protocol={receipt} onOpenChange={(v) => !v && setReceipt(null)} />
      <TextPromptDialog open={replyOpen} onOpenChange={setReplyOpen} title="Responder à correspondência" description={`Será registada uma correspondência expedida para ${c.sender}.`} label="Texto da resposta" minLength={10} confirm="Registar resposta" icon={<Reply />}
        onConfirm={(t) => { const r = services.correspondence.reply(c.id, t); toast.success("Resposta registada", { description: r.reference }); }} />
      <Dialog open={distOpen} onOpenChange={setDistOpen}>
        <DialogContent size="md">
          <DialogHeader title="Distribuir correspondência" description={c.reference} icon={<Share2 />} />
          <DialogBody className="space-y-4">
            <Field label="Unidade" htmlFor="dd-unit"><NativeSelect id="dd-unit" value={dUnit} onChange={(e) => { setDUnit(e.target.value); const h = units.find((u) => u.id === e.target.value)?.headId; if (h) setDResp(h); }}>{units.filter((u) => u.active && u.kind !== "seccao").map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</NativeSelect></Field>
            <Field label="Responsável" htmlFor="dd-resp"><PersonSelect id="dd-resp" value={dResp} onChange={setDResp} /></Field>
            <Field label="Instruções" htmlFor="dd-note"><Textarea id="dd-note" rows={3} value={dNote} onChange={(e) => setDNote(e.target.value)} /></Field>
          </DialogBody>
          <DialogFooter><Button variant="outline" onClick={() => setDistOpen(false)}>Cancelar</Button><Button disabled={!dResp} onClick={() => { services.correspondence.distribute(c.id, dUnit, dResp, dNote); toast.success("Correspondência distribuída"); setDistOpen(false); }}><Share2 /> Distribuir</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
