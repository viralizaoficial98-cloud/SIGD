"use client";
import * as React from "react";
import { Check, Crop, ImageUp, Loader2, Wand2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/menu";
import { ACCEPTED_SIGNATURE_TYPES, MAX_SIGNATURE_FILE, processSignatureImage, readFileAsDataUrl } from "@/lib/signatures/image";
import { cn } from "@/lib/utils/cn";

const CHECKER = "bg-[length:16px_16px] bg-[linear-gradient(45deg,#f1f5f3_25%,transparent_25%),linear-gradient(-45deg,#f1f5f3_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#f1f5f3_75%),linear-gradient(-45deg,transparent_75%,#f1f5f3_75%)] bg-white";

function Slider({ label, value, min, max, onChange, suffix = "%" }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void; suffix?: string }) {
  const id = React.useId();
  return (
    <label htmlFor={id} className="block text-xs">
      <span className="flex justify-between text-muted-foreground"><span>{label}</span><span className="tabular-nums">{value}{suffix}</span></span>
      <input id={id} type="range" min={min} max={max} value={value} onChange={(e) => onChange(Number(e.target.value))} className="mt-1 w-full accent-[#168B55]" />
    </label>
  );
}

/** Carregar imagem da assinatura (PNG, JPEG ou WEBP) com recorte, limpeza de margens e redimensionamento. */
export function SignatureUpload({ onConfirm, confirmLabel = "Usar esta imagem" }: { onConfirm: (dataUrl: string) => void; confirmLabel?: string }) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [src, setSrc] = React.useState<string | null>(null);
  const [name, setName] = React.useState("");
  const [crop, setCrop] = React.useState({ top: 0, right: 0, bottom: 0, left: 0 });
  const [autoTrim, setAutoTrim] = React.useState(true);
  const [width, setWidth] = React.useState(420);
  const [result, setResult] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  const pick = async (file: File | undefined) => {
    if (!file) return;
    if (!ACCEPTED_SIGNATURE_TYPES.includes(file.type)) { toast.error("Formato não suportado", { description: "Utilize PNG, JPEG ou WEBP." }); return; }
    if (file.size > MAX_SIGNATURE_FILE) { toast.error("Ficheiro demasiado grande", { description: "O limite é 4 MB." }); return; }
    setName(file.name);
    setCrop({ top: 0, right: 0, bottom: 0, left: 0 });
    setSrc(await readFileAsDataUrl(file));
  };

  React.useEffect(() => {
    if (!src) return;
    let alive = true;
    setBusy(true);
    const t = setTimeout(() => {
      processSignatureImage(src, { crop, autoTrim, width })
        .then((url) => alive && setResult(url))
        .catch(() => alive && toast.error("Não foi possível processar a imagem."))
        .finally(() => alive && setBusy(false));
    }, 120);
    return () => { alive = false; clearTimeout(t); };
  }, [src, crop, autoTrim, width]);

  return (
    <div className="space-y-3">
      <input ref={inputRef} type="file" accept={ACCEPTED_SIGNATURE_TYPES.join(",")} className="sr-only" data-testid="signature-file" aria-label="Seleccionar imagem da assinatura" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
      {!src ? (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => { e.preventDefault(); pick(e.dataTransfer.files?.[0]); }}
          className="flex w-full flex-col items-center gap-2 rounded-xl border-2 border-dashed border-border bg-muted/30 px-4 py-8 text-center transition hover:border-brand-300 hover:bg-accent/40"
        >
          <ImageUp className="size-7 text-primary" />
          <span className="text-sm font-medium">Carregar Ficheiro</span>
          <span className="text-xs text-muted-foreground">PNG, JPEG ou WEBP · até 4 MB · recomenda-se PNG com fundo transparente</span>
        </button>
      ) : (
        <div className="grid gap-4 md:grid-cols-[1fr_220px]">
          <div className="space-y-2">
            <div className={cn("grid min-h-[150px] place-items-center rounded-xl border border-border p-3", CHECKER)}>
              {result ? (
                <img src={result} alt="Pré-visualização da assinatura carregada" className="max-h-[140px] w-auto max-w-full" />
              ) : <Loader2 className="size-5 animate-spin text-muted-foreground" />}
            </div>
            <p className="truncate text-xs text-muted-foreground">{name} · pré-visualização com fundo transparente</p>
          </div>
          <div className="space-y-3">
            <p className="flex items-center gap-1.5 text-xs font-semibold"><Crop className="size-3.5" /> Recortar</p>
            <Slider label="Topo" value={crop.top} min={0} max={45} onChange={(v) => setCrop((c) => ({ ...c, top: v }))} />
            <Slider label="Base" value={crop.bottom} min={0} max={45} onChange={(v) => setCrop((c) => ({ ...c, bottom: v }))} />
            <Slider label="Esquerda" value={crop.left} min={0} max={45} onChange={(v) => setCrop((c) => ({ ...c, left: v }))} />
            <Slider label="Direita" value={crop.right} min={0} max={45} onChange={(v) => setCrop((c) => ({ ...c, right: v }))} />
            <Slider label="Tamanho" value={width} min={160} max={800} suffix=" px" onChange={setWidth} />
            <label className="flex items-center justify-between gap-2 text-xs"><span className="flex items-center gap-1.5"><Wand2 className="size-3.5" /> Remover fundo e margens</span><Switch checked={autoTrim} onCheckedChange={setAutoTrim} aria-label="Remover fundo e margens automaticamente" /></label>
          </div>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {src && <Button type="button" variant="outline" size="sm" onClick={() => inputRef.current?.click()}><ImageUp /> Escolher outra imagem</Button>}
        <div className="flex-1" />
        <Button type="button" size="sm" disabled={!result || busy} onClick={() => result && onConfirm(result)} data-testid="confirmar-carregamento"><Check /> {confirmLabel}</Button>
      </div>
    </div>
  );
}
