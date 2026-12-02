"use client";
import * as React from "react";
import Link from "next/link";
import { Eye, FilePlus2, LayoutTemplate, PenLine, Plus } from "lucide-react";
import { DOCUMENT_TYPES } from "@/config/document-types";
import { PageHeader } from "@/components/common/page-header";
import { SearchInput } from "@/components/common/search-input";
import { FilterSelect } from "@/components/common/filters";
import { EmptyState } from "@/components/common/empty-state";
import { DocumentPaper } from "@/components/documents/document-paper";
import { TemplateEditor } from "@/components/documents/template-editor";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader } from "@/components/ui/dialog";
import { useAccess } from "@/hooks/use-access";
import { useLookups } from "@/hooks/use-visible";
import { can } from "@/lib/permissions";
import { formatDate } from "@/lib/utils/dates";
import { normalize, stripHtml } from "@/lib/utils/format";
import { useData } from "@/stores/data-store";
import type { DocumentTemplate } from "@/types";

export default function ModelosPage() {
  const ctx = useAccess();
  const templates = useData((s) => s.templates);
  const { unit } = useLookups();
  const [q, setQ] = React.useState("");
  const [type, setType] = React.useState("");
  const [preview, setPreview] = React.useState<DocumentTemplate | null>(null);
  const [edit, setEdit] = React.useState<DocumentTemplate | null>(null);
  const manage = ctx && (ctx.role.permissions.includes("configurar_departamentos") || ["pca", "chefe_dep", "secretariado"].includes(ctx.role.id));

  const list = templates.filter((t) => (!type || t.typeId === type) && (!q || normalize(`${t.name} ${t.description}`).includes(normalize(q)))).sort((a, b) => b.usageCount - a.usageCount);

  return (
    <div className="space-y-4">
      <PageHeader eyebrow="Gestão documental" title="Modelos de documentos" description={`${templates.length} modelos institucionais com estrutura e linguagem padronizadas.`}
        actions={manage ? <Button onClick={() => setEdit({ id: "", name: "", typeId: "memorando", description: "", unitId: null, content: "<h2>Assunto</h2><p></p>", usageCount: 0, updatedAt: new Date().toISOString() })}><Plus /> Novo modelo</Button> : null} />
      <Card className="flex flex-wrap items-center gap-2 p-3">
        <SearchInput value={q} onChange={setQ} placeholder="Pesquisar modelos…" className="w-full sm:w-72" />
        <FilterSelect label="Tipo" value={type} onChange={setType} options={Object.values(DOCUMENT_TYPES).map((t) => ({ value: t.id, label: t.name }))} />
      </Card>
      {list.length === 0 && <Card><EmptyState icon={<LayoutTemplate />} title="Nenhum modelo encontrado" /></Card>}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {list.map((t) => (
          <Card key={t.id} className="group flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-pop">
            <button onClick={() => setPreview(t)} className="relative h-36 overflow-hidden border-b border-border bg-[#e9eeeb] px-6 pt-4 text-left dark:bg-[#0c1511]" aria-label={`Pré-visualizar ${t.name}`}>
              <div className="h-full rounded-t-sm bg-white px-4 pt-3 text-[7px] leading-snug text-slate-500 shadow-card">
                <div className="mb-2 h-1 w-10 rounded bg-[#168B55]" />
                <p className="mb-1 text-[9px] font-semibold text-slate-800">{t.name}</p>
                <p className="line-clamp-6">{stripHtml(t.content)}</p>
              </div>
              <span className="absolute inset-0 grid place-items-center bg-black/0 opacity-0 transition group-hover:bg-black/20 group-hover:opacity-100"><span className="rounded-full bg-white px-3 py-1 text-xs font-medium text-slate-800 shadow"><Eye className="mr-1 inline size-3.5" />Pré-visualizar</span></span>
            </button>
            <div className="flex flex-1 flex-col p-4">
              <div className="flex items-start justify-between gap-2">
                <p className="font-medium">{t.name}</p>
                <Badge tone="brand">{DOCUMENT_TYPES[t.typeId].code}</Badge>
              </div>
              <p className="mt-1 line-clamp-2 text-[13px] text-muted-foreground">{t.description}</p>
              <p className="mt-2 text-xs text-muted-foreground">{t.unitId ? unit.get(t.unitId)?.shortName : "Todas as unidades"} · usado {t.usageCount} vezes · {formatDate(t.updatedAt)}</p>
              <div className="mt-auto flex gap-2 pt-4">
                {can(ctx, "criar") && <Button asChild size="sm" className="flex-1"><Link href={`/documentos/novo?modelo=${t.id}`}><FilePlus2 /> Usar modelo</Link></Button>}
                {manage && <Button size="sm" variant="outline" onClick={() => setEdit(t)}><PenLine /> Editar</Button>}
              </div>
            </div>
          </Card>
        ))}
      </div>

      <Dialog open={!!preview} onOpenChange={(v) => !v && setPreview(null)}>
        <DialogContent size="xl">
          {preview && (
            <>
              <DialogHeader title={preview.name} description={preview.description} icon={<LayoutTemplate />} />
              <DialogBody className="max-h-[70vh] overflow-auto bg-[#e9eeeb] dark:bg-[#0c1511]">
                <DocumentPaper reference={`${DOCUMENT_TYPES[preview.typeId].code}/MODELO`} title={preview.name} typeId={preview.typeId} unitName="Unidade de origem" date={new Date().toISOString()} confidentiality={1} content={preview.content} zoom={0.85} />
              </DialogBody>
              <DialogFooter>
                <Button variant="outline" onClick={() => setPreview(null)}>Fechar</Button>
                {can(ctx, "criar") && <Button asChild><Link href={`/documentos/novo?modelo=${preview.id}`}><FilePlus2 /> Usar este modelo</Link></Button>}
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
      <TemplateEditor tpl={edit} onClose={() => setEdit(null)} />
    </div>
  );
}
