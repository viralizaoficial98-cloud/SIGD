"use client";
import * as React from "react";
import { toast } from "sonner";
import { LayoutTemplate } from "lucide-react";
import { DOCUMENT_TYPES } from "@/config/document-types";
import { RichEditor } from "@/components/editor/rich-editor";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader } from "@/components/ui/dialog";
import { Field, Input, NativeSelect, Textarea } from "@/components/ui/input";
import { uid } from "@/lib/utils/random";
import { mutate } from "@/stores/data-store";
import type { DocumentTemplate, DocumentTypeId } from "@/types";

export function TemplateEditor({ tpl, onClose }: { tpl: DocumentTemplate | null; onClose: () => void }) {
  const [v, setV] = React.useState<DocumentTemplate | null>(tpl);
  React.useEffect(() => setV(tpl), [tpl]);
  const save = () => {
    if (!v) return;
    if (v.name.trim().length < 3) { toast.error("Indique o nome do modelo."); return; }
    mutate((d) => {
      const now = new Date().toISOString();
      if (v.id) { const t = d.templates.find((x) => x.id === v.id); if (t) Object.assign(t, { ...v, updatedAt: now }); }
      else d.templates.unshift({ ...v, id: uid("tpl"), updatedAt: now });
    });
    toast.success(v.id ? "Modelo actualizado" : "Modelo criado");
    onClose();
  };
  return (
    <Dialog open={!!tpl} onOpenChange={(o) => !o && onClose()}>
      <DialogContent size="xl">
        {v && (
          <>
            <DialogHeader title={v.id ? "Editar modelo" : "Novo modelo"} icon={<LayoutTemplate />} />
            <DialogBody className="max-h-[70vh] space-y-4 overflow-y-auto">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Nome" htmlFor="t-name" required><Input id="t-name" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} /></Field>
                <Field label="Tipo" htmlFor="t-type"><NativeSelect id="t-type" value={v.typeId} onChange={(e) => setV({ ...v, typeId: e.target.value as DocumentTypeId })}>{Object.values(DOCUMENT_TYPES).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</NativeSelect></Field>
                <Field label="Descrição" htmlFor="t-desc" className="sm:col-span-2"><Textarea id="t-desc" rows={2} value={v.description} onChange={(e) => setV({ ...v, description: e.target.value })} /></Field>
              </div>
              <RichEditor value={v.content} onChange={(c) => setV((p) => (p ? { ...p, content: c } : p))} minHeight={260} />
            </DialogBody>
            <DialogFooter><Button variant="outline" onClick={onClose}>Cancelar</Button><Button onClick={save}>Guardar modelo</Button></DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
