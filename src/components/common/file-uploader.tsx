"use client";
import * as React from "react";
import { UploadCloud, X, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatBytes } from "@/lib/utils/format";
import { uid } from "@/lib/utils/random";
import { cn } from "@/lib/utils/cn";
import type { Attachment } from "@/types";
import { FileIcon, fileKindFromName } from "./file-icon";

/** Ficheiros mantidos exclusivamente na memória do navegador (URL de objecto). */
export function filesToAttachments(files: FileList | File[], uploadedById: string): Attachment[] {
  return Array.from(files).map((f) => ({ id: uid("att"), name: f.name, size: f.size, kind: fileKindFromName(f.name), uploadedAt: new Date().toISOString(), uploadedById, objectUrl: URL.createObjectURL(f) }));
}

export function FileUploader({ value, onChange, uploadedById, className }: { value: Attachment[]; onChange: (v: Attachment[]) => void; uploadedById: string; className?: string }) {
  const [drag, setDrag] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const add = (files: FileList | null) => { if (files?.length) onChange([...value, ...filesToAttachments(files, uploadedById)]); };
  return (
    <div className={className}>
      <div
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); add(e.dataTransfer.files); }}
        className={cn("flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-8 text-center transition-colors", drag ? "border-primary bg-accent" : "border-border bg-muted/30")}
      >
        <div className="mb-3 grid size-11 place-items-center rounded-xl bg-card text-primary shadow-card"><UploadCloud className="size-5" /></div>
        <p className="text-sm font-medium">Arraste ficheiros para aqui</p>
        <p className="mt-1 text-xs text-muted-foreground">PDF, DOCX, XLSX, JPG, PNG — os ficheiros permanecem apenas na memória do navegador.</p>
        <Button variant="outline" size="sm" className="mt-4" onClick={() => inputRef.current?.click()}>Seleccionar ficheiros</Button>
        <input ref={inputRef} type="file" multiple className="sr-only" onChange={(e) => { add(e.target.files); e.target.value = ""; }} aria-label="Seleccionar ficheiros" />
      </div>
      {value.length > 0 && (
        <ul className="mt-3 divide-y divide-border rounded-xl border border-border">
          {value.map((a) => (
            <li key={a.id} className="flex items-center gap-3 px-3 py-2.5">
              <FileIcon kind={a.kind} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{a.name}</p>
                <p className="text-xs text-muted-foreground">{formatBytes(a.size)} · .{a.name.split(".").pop()}</p>
              </div>
              {a.objectUrl && <Button variant="ghost" size="icon-sm" asChild><a href={a.objectUrl} target="_blank" rel="noreferrer" aria-label={`Pré-visualizar ${a.name}`}><Eye /></a></Button>}
              <Button variant="ghost" size="icon-sm" onClick={() => onChange(value.filter((x) => x.id !== a.id))} aria-label={`Remover ${a.name}`}><X /></Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
