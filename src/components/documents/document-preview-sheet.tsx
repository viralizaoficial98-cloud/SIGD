"use client";
/* Pré-visualização de um documento num painel lateral, sem sair da página actual
   (caixa de entrada, processo, aprovações). Separadores: documento, anexos, histórico. */
import * as React from "react";
import Link from "next/link";
import { ExternalLink, FileText, History, Lock, Paperclip } from "lucide-react";
import { DOCUMENT_TYPES } from "@/config/document-types";
import { ConfidentialityBadge, PriorityBadge, StatusBadge } from "@/components/common/badges";
import { EmptyState } from "@/components/common/empty-state";
import { FileIcon } from "@/components/common/file-icon";
import { ActivityTimeline } from "@/components/common/timeline";
import { DocumentPaper } from "@/components/documents/document-paper";
import { Button } from "@/components/ui/button";
import { Dialog, DialogTitle, SheetContent } from "@/components/ui/dialog";
import { Tabs, TabsContent, UnderlineTabsList, UnderlineTabsTrigger } from "@/components/ui/menu";
import { useAccess } from "@/hooks/use-access";
import { useLookups } from "@/hooks/use-visible";
import { canViewDocument } from "@/lib/permissions";
import { formatDate } from "@/lib/utils/dates";
import { formatBytes } from "@/lib/utils/format";

export type PreviewTab = "documento" | "anexos" | "historico";

export function DocumentPreviewSheet({ documentId, tab = "documento", onOpenChange, actions }: { documentId: string | null; tab?: PreviewTab; onOpenChange: (open: boolean) => void; actions?: React.ReactNode }) {
  const ctx = useAccess();
  const { document, employee, unit } = useLookups();
  const doc = documentId ? document.get(documentId) : undefined;
  const [current, setCurrent] = React.useState<PreviewTab>(tab);
  React.useEffect(() => { setCurrent(tab); }, [tab, documentId]);
  const allowed = !!doc && canViewDocument(ctx, doc);

  return (
    <Dialog open={!!documentId} onOpenChange={onOpenChange}>
      <SheetContent width="max-w-4xl" aria-describedby={undefined} data-testid="pre-visualizacao-documento">
        <div className="flex items-start gap-3 border-b border-border px-5 py-3.5 pr-14">
          <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-lg bg-accent text-primary"><FileText className="size-[18px]" /></span>
          <div className="min-w-0 flex-1">
            <p className="font-mono text-xs text-muted-foreground">{doc?.reference ?? "Documento"}</p>
            <DialogTitle className="truncate text-[16px] font-semibold">{doc?.title ?? "Documento indisponível"}</DialogTitle>
            {doc && allowed && (
              <div className="mt-1.5 flex flex-wrap gap-1.5"><StatusBadge status={doc.status} /><PriorityBadge priority={doc.priority} /><ConfidentialityBadge level={doc.confidentiality} compact />{doc.locked && <span className="inline-flex items-center gap-1 text-xs text-muted-foreground"><Lock className="size-3" /> Bloqueado após assinatura</span>}</div>
            )}
          </div>
        </div>
        {!doc || !allowed ? (
          <EmptyState icon={<Lock />} title="Documento indisponível" description="O documento não existe ou não tem acesso ao seu conteúdo." />
        ) : (
          <Tabs value={current} onValueChange={(v) => setCurrent(v as PreviewTab)} className="flex min-h-0 flex-1 flex-col">
            <div className="flex flex-wrap items-center gap-2 border-b border-border px-5">
              <UnderlineTabsList>
                <UnderlineTabsTrigger value="documento"><FileText /> Documento</UnderlineTabsTrigger>
                <UnderlineTabsTrigger value="anexos" data-testid="separador-anexos"><Paperclip /> Anexos ({doc.attachments.length})</UnderlineTabsTrigger>
                <UnderlineTabsTrigger value="historico" data-testid="separador-historico"><History /> Histórico</UnderlineTabsTrigger>
              </UnderlineTabsList>
              <Button asChild variant="ghost" size="sm" className="ml-auto"><Link href={`/documentos/${doc.id}`}>Página completa <ExternalLink /></Link></Button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto scrollbar-thin">
              <TabsContent value="documento" className="bg-[#e9eeeb] p-3 sm:p-6 dark:bg-[#0c1511]">
                <DocumentPaper reference={doc.reference} title={doc.title} typeId={doc.typeId} unitName={unit.get(doc.unitId)?.name ?? ""} date={doc.createdAt} recipient={doc.recipient} confidentiality={doc.confidentiality} content={doc.content} signatures={doc.signatures} signatureFlow={doc.signatureFlow} employees={employee} units={unit} pages={doc.pages} draft={doc.status === "rascunho"} />
              </TabsContent>
              <TabsContent value="anexos" className="space-y-2 p-5">
                <p className="text-[13px] text-muted-foreground">{DOCUMENT_TYPES[doc.typeId].name} · elaborado por {employee.get(doc.authorId)?.name}</p>
                {doc.attachments.length === 0 ? <EmptyState icon={<Paperclip />} title="Sem anexos" compact /> : (
                  <ul className="grid gap-2 sm:grid-cols-2">
                    {doc.attachments.map((a) => (
                      <li key={a.id} className="flex items-center gap-3 rounded-lg border border-border px-3 py-2">
                        <FileIcon kind={a.kind} size="sm" />
                        <div className="min-w-0 flex-1"><p className="truncate text-[13px] font-medium">{a.name}</p><p className="text-xs text-muted-foreground">{formatBytes(a.size)} · {formatDate(a.uploadedAt)}</p></div>
                        {a.objectUrl && <Button asChild variant="ghost" size="sm"><a href={a.objectUrl} target="_blank" rel="noreferrer">Abrir</a></Button>}
                      </li>
                    ))}
                  </ul>
                )}
              </TabsContent>
              <TabsContent value="historico" className="p-5">
                <ActivityTimeline items={[...doc.history].reverse()} employees={employee} />
              </TabsContent>
            </div>
            {actions && <div className="flex flex-wrap gap-2 border-t border-border px-5 py-3">{actions}</div>}
          </Tabs>
        )}
      </SheetContent>
    </Dialog>
  );
}
