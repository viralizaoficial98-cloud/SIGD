"use client";
import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { BadgeCheck, Gavel, Plus, Stamp } from "lucide-react";
import { EmployeeAvatar } from "@/components/common/avatar";
import { EmptyState } from "@/components/common/empty-state";
import { FilterSelect } from "@/components/common/filters";
import { PageHeader } from "@/components/common/page-header";
import { SearchInput } from "@/components/common/search-input";
import { DISPATCH_DECISIONS, DispatchDialog, TextPromptDialog } from "@/components/documents/workflow-dialogs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogBody, DialogContent, DialogHeader } from "@/components/ui/dialog";
import { useAccess } from "@/hooks/use-access";
import { useLookups, useVisibleDocuments } from "@/hooks/use-visible";
import { can } from "@/lib/permissions";
import { formatDateTime } from "@/lib/utils/dates";
import { normalize } from "@/lib/utils/format";
import { services } from "@/services";
import { useData } from "@/stores/data-store";
import type { Document } from "@/types";

const TONE: Record<string, "success" | "warning" | "danger" | "info" | "neutral"> = { autorizado: "success", autorizado_condicionado: "warning", indeferido: "danger", para_parecer: "info", para_conhecimento: "neutral", devolvido: "warning" };

export default function DespachosPage() {
  const ctx = useAccess()!;
  const dispatches = useData((s) => s.dispatches);
  const docs = useVisibleDocuments();
  const { employee, document } = useLookups();
  const [q, setQ] = React.useState("");
  const [dec, setDec] = React.useState("");
  const [pick, setPick] = React.useState(false);
  const [pq, setPq] = React.useState("");
  const [target, setTarget] = React.useState<Document | null>(null);
  const [formalize, setFormalize] = React.useState<string | null>(null);
  const highlight = useSearchParams().get("id");
  const me = ctx.employee.id;
  const formalizer = can(ctx, "despachos.formalizar");
  const wide = ["pca", "admin_af", "admin_op", "auditor"].includes(ctx.role.id);
  const visibleDocIds = new Set(docs.map((d) => d.id));
  const list = dispatches
    .filter((d) => wide ? visibleDocIds.has(d.documentId) || d.authorId === me : d.authorId === me || d.recipientId === me || (formalizer && d.formalizedAt !== undefined))
    .filter((d) => !dec || d.decision === dec)
    .filter((d) => !q || normalize(`${d.reference} ${d.text} ${document.get(d.documentId)?.title}`).includes(normalize(q)))
    .sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="space-y-4">
      <PageHeader eyebrow="Processos e actividades" title="Despachos" description="Decisões formais emitidas sobre documentos e processos." actions={can(ctx, "despachos.emitir") ? <Button onClick={() => setPick(true)}><Plus /> Emitir despacho</Button> : null} />
      <Card className="flex flex-wrap items-center gap-2 p-3">
        <SearchInput value={q} onChange={setQ} placeholder="Referência, texto, documento…" className="w-full sm:w-72" />
        <FilterSelect label="Decisão" value={dec} onChange={setDec} options={DISPATCH_DECISIONS.map((d) => ({ value: d.v, label: d.l }))} />
        <span className="ml-auto text-xs text-muted-foreground">{list.length} despachos</span>
      </Card>
      {list.length === 0 && <Card><EmptyState icon={<Gavel />} title="Sem despachos" /></Card>}
      <div className="grid gap-3 lg:grid-cols-2">
        {list.map((d) => {
          const doc = document.get(d.documentId);
          return (
            <Card key={d.id} className={`p-4 ${highlight === d.id ? "ring-2 ring-primary" : ""}`} data-testid="despacho" data-dispatch={d.id}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0"><p className="font-mono text-xs text-muted-foreground">{d.reference}</p>{doc && <Link href={`/documentos/${doc.id}`} className="line-clamp-1 text-[14px] font-medium hover:text-primary">{doc.title}</Link>}</div>
                <Badge tone={TONE[d.decision]} dot>{DISPATCH_DECISIONS.find((x) => x.v === d.decision)?.l}</Badge>
              </div>
              <blockquote className="mt-3 border-l-4 border-primary/60 pl-3 font-serif text-[14px] italic leading-relaxed">“{d.text}”</blockquote>
              <div className="mt-3 flex items-center justify-between gap-2 text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5"><EmployeeAvatar employee={employee.get(d.authorId)} size="xs" />{employee.get(d.authorId)?.name} · {d.position}</span>
                <span>{formatDateTime(d.date)}</span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">Destinatário: {employee.get(d.recipientId)?.name}</p>
              {d.formalizedAt !== undefined && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs">
                  {d.formalizedAt
                    ? <span className="flex items-center gap-1.5 text-success"><BadgeCheck className="size-3.5" /> Formalizado por {employee.get(d.formalizedById ?? "")?.name} · {formatDateTime(d.formalizedAt)}</span>
                    : <span className="flex items-center gap-1.5 text-warning"><Stamp className="size-3.5" /> Aguarda formalização pelo Secretariado</span>}
                  {!d.formalizedAt && formalizer && <Button size="sm" onClick={() => setFormalize(d.id)} data-testid="formalizar-despacho"><Stamp /> Formalizar</Button>}
                </div>
              )}
            </Card>
          );
        })}
      </div>
      <Dialog open={pick} onOpenChange={setPick}>
        <DialogContent size="lg">
          <DialogHeader title="Seleccionar documento" description="Escolha o documento sobre o qual vai emitir o despacho." icon={<Gavel />} />
          <DialogBody className="space-y-3">
            <SearchInput value={pq} onChange={setPq} placeholder="Pesquisar documento…" autoFocus />
            <ul className="max-h-[360px] space-y-1 overflow-y-auto scrollbar-thin">
              {docs.filter((d) => !["arquivado", "rascunho"].includes(d.status) && (!pq || normalize(`${d.reference} ${d.title}`).includes(normalize(pq)))).slice(0, 40).map((d) => (
                <li key={d.id}><button onClick={() => { setTarget(d); setPick(false); }} className="w-full rounded-lg px-3 py-2 text-left hover:bg-muted"><span className="block truncate text-[13.5px] font-medium">{d.title}</span><span className="font-mono text-[11.5px] text-muted-foreground">{d.reference}</span></button></li>
              ))}
            </ul>
          </DialogBody>
        </DialogContent>
      </Dialog>
      <TextPromptDialog open={!!formalize} onOpenChange={(v) => !v && setFormalize(null)} title="Formalizar despacho" description="O despacho é comunicado ao destinatário e registado no histórico do documento." label="Nota de formalização (opcional)" placeholder="Ex.: Comunicado por ofício interno." confirm="Formalizar" icon={<Stamp />}
        onConfirm={(note) => { try { services.approvals.formalizeDispatch(formalize!, note); toast.success("Despacho formalizado"); } catch (e) { toast.error("Operação não permitida", { description: e instanceof Error ? e.message : String(e) }); } }} />
      {target && <DispatchDialog open onOpenChange={(v) => !v && setTarget(null)} doc={target} />}
    </div>
  );
}
