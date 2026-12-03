"use client";
import * as React from "react";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, CheckCircle2, FileSignature, Info, LayoutTemplate, Move, PenLine, ShieldCheck, Upload } from "lucide-react";
import { DOCUMENT_TYPES } from "@/config/document-types";
import { DocumentPaper, placementToSheet } from "@/components/documents/document-paper";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader } from "@/components/ui/dialog";
import { Field, NativeSelect, Textarea } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/menu";
import { useCurrentUser } from "@/hooks/use-access";
import { useLookups } from "@/hooks/use-visible";
import { currentSignatureStep, defaultPlacement } from "@/lib/signatures";
import { formatSignatureDate } from "@/lib/utils/dates";
import { cn } from "@/lib/utils/cn";
import { services } from "@/services";
import { useData } from "@/stores/data-store";
import type { Document, SignaturePlacement } from "@/types";
import { SignatureEditor, SignatureImage } from "./signature-editor";

type Choice = "registada" | "desenhar" | "carregar";

export function ApproveSignDialog({ open, onOpenChange, doc, approvalId, withApproval }: { open: boolean; onOpenChange: (v: boolean) => void; doc: Document; approvalId?: string | null; withApproval: boolean }) {
  const current = useCurrentUser();
  const { unit, employee } = useLookups();
  const me = current?.employee;
  const mine = useData((s) => (me ? s.userSignatures[me.id] : undefined));
  const [step, setStep] = React.useState<1 | 2>(1);
  const [choice, setChoice] = React.useState<Choice>("registada");
  const [comment, setComment] = React.useState("");
  const [mode, setMode] = React.useState<"modelo" | "personalizada">("modelo");
  const [placement, setPlacement] = React.useState<SignaturePlacement>(() => defaultPlacement(0, doc.pages));
  const [ack, setAck] = React.useState(false);
  const [now, setNow] = React.useState(() => new Date());
  const [done, setDone] = React.useState(false);

  const flowStep = currentSignatureStep(doc);
  const stepIndex = doc.signatureFlow?.findIndex((s) => s.id === flowStep?.id) ?? 0;

  // Repõe o estado apenas quando o diálogo abre (não quando o documento muda após assinar).
  React.useEffect(() => {
    if (!open) return;
    setStep(1); setChoice("registada"); setComment(""); setMode("modelo"); setAck(false); setDone(false);
    setPlacement(defaultPlacement(Math.max(0, stepIndex), doc.pages));
    const t = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!me) return null;
  const version = doc.versions[doc.versions.length - 1]?.version ?? "1.0";
  const editing = !mine || choice !== "registada";

  const saveSignature = (url: string, source: "carregada" | "desenhada") => {
    try {
      services.signatures.saveMine(url, source);
      setChoice("registada");
      toast.success(mine ? "Nova assinatura registada no seu perfil" : "Assinatura registada no seu perfil", { description: "Pode continuar a assinatura do documento." });
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const confirm = () => {
    try {
      services.signatures.approveAndSign(doc.id, { approvalId, comment: comment.trim(), placement: mode === "personalizada" ? placement : null, signatureOwnerId: me.id, confirmed: ack });
      setDone(true);
      toast.success(withApproval ? "Documento aprovado e assinado" : "Documento assinado", { description: `${doc.reference} · versão ${version}` });
    } catch (e) {
      toast.error("Não foi possível assinar", { description: (e as Error).message });
    }
  };

  const title = withApproval ? "Aprovar e Assinar" : "Assinar documento";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size={step === 2 ? "full" : "xl"} data-testid="approve-sign-dialog" onInteractOutside={(e) => { if (step === 2 && !done) e.preventDefault(); }}>
        <DialogHeader title={title} description={done ? "Operação concluída" : step === 1 ? "Passo 1 de 2 — Rever dados e assinatura" : "Passo 2 de 2 — Posicionar e confirmar"} icon={<FileSignature />} />
        {done ? (
          <DialogBody className="space-y-3 text-center">
            <CheckCircle2 className="mx-auto size-12 text-success" />
            <p className="text-base font-semibold">{withApproval ? "Aprovado e assinado com sucesso" : "Assinado com sucesso"}</p>
            <p className="text-sm text-muted-foreground">A assinatura foi registada no histórico e aparece no documento. {doc.signatureFlow && currentSignatureStep(useData.getState().documents.find((d) => d.id === doc.id) ?? doc) ? "O documento seguiu para o próximo signatário." : "A versão assinada fica bloqueada para edição."}</p>
          </DialogBody>
        ) : step === 1 ? (
          <DialogBody className="space-y-5">
            <div className="grid gap-4 md:grid-cols-2">
              <section className="rounded-xl border border-border p-4">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Documento</p>
                <dl className="grid grid-cols-[110px_1fr] gap-y-1.5 text-[13px]">
                  <dt className="text-muted-foreground">Referência</dt><dd className="font-mono">{doc.reference}</dd>
                  <dt className="text-muted-foreground">Título</dt><dd className="font-medium">{doc.title}</dd>
                  <dt className="text-muted-foreground">Tipo</dt><dd>{DOCUMENT_TYPES[doc.typeId].name}</dd>
                  <dt className="text-muted-foreground">Departamento</dt><dd>{unit.get(doc.unitId)?.name}</dd>
                  <dt className="text-muted-foreground">Versão</dt><dd>{version}</dd>
                  <dt className="text-muted-foreground">{withApproval ? "Aprovador" : "Signatário"}</dt><dd>{me.name}</dd>
                  {flowStep && <><dt className="text-muted-foreground">Etapa</dt><dd>{flowStep.label}</dd></>}
                </dl>
              </section>
              <section className="rounded-xl border border-border p-4">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Signatário</p>
                <dl className="grid grid-cols-[110px_1fr] gap-y-1.5 text-[13px]">
                  <dt className="text-muted-foreground">Nome</dt><dd className="font-medium">{me.name}</dd>
                  <dt className="text-muted-foreground">Cargo</dt><dd>{me.position}</dd>
                  <dt className="text-muted-foreground">Departamento</dt><dd>{unit.get(me.unitId)?.name}</dd>
                  <dt className="text-muted-foreground">Data e hora</dt><dd>{formatSignatureDate(now)}</dd>
                </dl>
              </section>
            </div>

            <section className="space-y-3">
              <p className="text-sm font-semibold">Assinatura</p>
              {mine && (
                <div className="grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Origem da assinatura">
                  {([["registada", "Usar assinatura registada", ShieldCheck], ["desenhar", "Desenhar nova", PenLine], ["carregar", "Carregar Ficheiro", Upload]] as const).map(([v, l, Icon]) => (
                    <button key={v} type="button" role="radio" aria-checked={choice === v} onClick={() => setChoice(v)} className={cn("flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-[13px] font-medium transition", choice === v ? "border-primary bg-accent text-accent-foreground" : "border-border hover:bg-muted")}>
                      <Icon className="size-4 shrink-0" /> {l}
                    </button>
                  ))}
                </div>
              )}
              {!mine && (
                <div className="flex items-start gap-2 rounded-xl border border-info/30 bg-info-soft/50 px-3 py-2.5 text-[13px]">
                  <Info className="mt-0.5 size-4 shrink-0 text-info" />
                  <p>Ainda não tem assinatura registada. Desenhe-a ou carregue uma imagem — fica guardada no seu perfil durante esta sessão e os restantes dados deste formulário mantêm-se.</p>
                </div>
              )}
              {!editing && mine ? (
                <div className="grid h-28 place-items-center rounded-xl border border-border bg-white p-3" data-testid="assinatura-registada">
                  <SignatureImage src={mine.dataUrl} alt="A sua assinatura registada" className="max-h-20 w-auto max-w-full object-contain" />
                </div>
              ) : (
                <SignatureEditor key={choice} defaultTab={choice === "carregar" ? "carregar" : "desenhar"} onConfirm={saveSignature} confirmLabel="Usar esta assinatura" />
              )}
            </section>

            <Field label="Observações ou despacho (opcional)" htmlFor="as-obs">
              <Textarea id="as-obs" rows={2} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Ex.: Aprovado. Proceda-se conforme proposto." />
            </Field>
          </DialogBody>
        ) : (
          <DialogBody className="grid gap-5 lg:grid-cols-[300px_1fr]">
            <div className="space-y-4">
              <div className="space-y-2" role="radiogroup" aria-label="Posição da assinatura">
                <button type="button" role="radio" aria-checked={mode === "modelo"} onClick={() => setMode("modelo")} className={cn("flex w-full items-start gap-2 rounded-xl border px-3 py-2.5 text-left text-[13px] transition", mode === "modelo" ? "border-primary bg-accent" : "border-border hover:bg-muted")}>
                  <LayoutTemplate className="mt-0.5 size-4 shrink-0 text-primary" />
                  <span><strong className="block font-medium">Área de assinaturas do modelo</strong><span className="text-muted-foreground">Recomendado. A assinatura é colocada no espaço «{flowStep?.label ?? "Assinado por"}».</span></span>
                </button>
                <button type="button" role="radio" aria-checked={mode === "personalizada"} onClick={() => setMode("personalizada")} data-testid="posicao-personalizada" className={cn("flex w-full items-start gap-2 rounded-xl border px-3 py-2.5 text-left text-[13px] transition", mode === "personalizada" ? "border-primary bg-accent" : "border-border hover:bg-muted")}>
                  <Move className="mt-0.5 size-4 shrink-0 text-primary" />
                  <span><strong className="block font-medium">Posição personalizada</strong><span className="text-muted-foreground">Arraste a assinatura na pré-visualização.</span></span>
                </button>
              </div>
              {mode === "personalizada" && (
                <div className="space-y-3 rounded-xl border border-border p-3">
                  <Field label="Página" htmlFor="as-page">
                    <NativeSelect id="as-page" value={placement.page} onChange={(e) => setPlacement((p) => ({ ...p, page: Number(e.target.value) }))}>
                      {Array.from({ length: Math.max(1, doc.pages) }, (_, i) => <option key={i} value={i + 1}>Página {i + 1}</option>)}
                    </NativeSelect>
                  </Field>
                  <label className="block text-xs">
                    <span className="flex justify-between text-muted-foreground"><span>Tamanho da assinatura</span><span className="tabular-nums">{placement.width}%</span></span>
                    <input type="range" min={15} max={50} value={placement.width} onChange={(e) => setPlacement((p) => ({ ...p, width: Number(e.target.value), x: Math.min(p.x, 100 - Number(e.target.value)) }))} className="mt-1 w-full accent-[#168B55]" aria-label="Tamanho da assinatura" />
                  </label>
                  <Button type="button" variant="outline" size="sm" className="w-full" onClick={() => setPlacement(defaultPlacement(Math.max(0, stepIndex), doc.pages))}>Repor posição sugerida</Button>
                </div>
              )}
              {comment.trim() && <p className="rounded-lg bg-muted/60 px-3 py-2 text-xs"><strong>Observações:</strong> {comment}</p>}
              <label className="flex items-start gap-2 rounded-xl border border-border p-3 text-[13px]">
                <Checkbox checked={ack} onCheckedChange={(v) => setAck(!!v)} className="mt-0.5" aria-label="Confirmar assinatura" data-testid="confirmar-assinatura" />
                <span>Confirmo que revi o documento <strong>{doc.reference}</strong> (versão {version}) e autorizo a aposição da minha assinatura{withApproval ? ", aprovando-o" : ""}.</span>
              </label>
              <p className="text-[11.5px] text-muted-foreground">A imagem da assinatura não constitui assinatura digital certificada · Sem validade jurídica.</p>
            </div>
            <div className="max-h-[62dvh] overflow-auto rounded-xl bg-[#e9eeeb] p-3 dark:bg-[#0c1511]">
              <DocumentPaper
                reference={doc.reference} title={doc.title} typeId={doc.typeId} unitName={unit.get(doc.unitId)?.name ?? ""} date={doc.createdAt} recipient={doc.recipient}
                confidentiality={doc.confidentiality} content={doc.content} signatures={doc.signatures} signatureFlow={doc.signatureFlow} employees={employee} units={unit} pages={doc.pages}
                zoom={0.8}
                overlay={mode === "personalizada" && mine ? <PlacementEditor placement={placement} pages={Math.max(1, doc.pages)} onChange={setPlacement} image={mine.dataUrl} name={me.name} position={me.position} when={formatSignatureDate(now)} /> : null}
              />
            </div>
          </DialogBody>
        )}
        <DialogFooter>
          {done ? <Button onClick={() => onOpenChange(false)}>Fechar</Button> : step === 1 ? (
            <>
              <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
              <Button disabled={!mine || editing} onClick={() => setStep(2)} data-testid="seguinte-posicionar">Seguinte: posicionar <ArrowRight /></Button>
            </>
          ) : (
            <>
              <Button variant="ghost" onClick={() => setStep(1)}><ArrowLeft /> Voltar</Button>
              <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
              <Button disabled={!ack} onClick={confirm} data-testid="confirmar-e-assinar"><FileSignature /> {withApproval ? "Confirmar aprovação e assinatura" : "Confirmar assinatura"}</Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Caixa arrastável e redimensionável sobre a pré-visualização. */
function PlacementEditor({ placement, pages, onChange, image, name, position, when }: { placement: SignaturePlacement; pages: number; onChange: (p: SignaturePlacement) => void; image: string; name: string; position: string; when: string }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const drag = React.useRef<{ kind: "move" | "resize"; sx: number; sy: number; start: SignaturePlacement } | null>(null);
  const pos = placementToSheet(placement, pages);

  const onDown = (kind: "move" | "resize") => (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = { kind, sx: e.clientX, sy: e.clientY, start: placement };
  };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    const box = ref.current?.getBoundingClientRect();
    if (!d || !box) return;
    const dx = ((e.clientX - d.sx) / box.width) * 100;
    const dyPage = ((e.clientY - d.sy) / (box.height / pages)) * 100;
    if (d.kind === "move") {
      onChange({ ...d.start, x: Math.round(Math.min(100 - d.start.width, Math.max(0, d.start.x + dx))), y: Math.round(Math.min(92, Math.max(0, d.start.y + dyPage))) });
    } else {
      const w = Math.round(Math.min(50, Math.max(15, d.start.width + dx)));
      onChange({ ...d.start, width: w, x: Math.min(d.start.x, 100 - w) });
    }
  };
  const onUp = () => { drag.current = null; };
  const nudge = (e: React.KeyboardEvent) => {
    const step = e.shiftKey ? 5 : 1;
    const map: Record<string, Partial<SignaturePlacement>> = { ArrowLeft: { x: Math.max(0, placement.x - step) }, ArrowRight: { x: Math.min(100 - placement.width, placement.x + step) }, ArrowUp: { y: Math.max(0, placement.y - step) }, ArrowDown: { y: Math.min(92, placement.y + step) } };
    if (map[e.key]) { e.preventDefault(); onChange({ ...placement, ...map[e.key] }); }
  };

  return (
    <div ref={ref} className="absolute inset-0" onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
      <div
        role="slider"
        aria-valuenow={placement.y}
        aria-valuemin={0}
        aria-valuemax={92}
        tabIndex={0}
        aria-label="Posição da assinatura (use as setas para mover)"
        aria-valuetext={`Página ${placement.page}, ${placement.x}% horizontal, ${placement.y}% vertical`}
        data-testid="signature-placement"
        onKeyDown={nudge}
        onPointerDown={onDown("move")}
        className="absolute cursor-move touch-none rounded-md border-2 border-dashed border-[#168B55] bg-[#168B55]/[0.06] p-1 shadow-sm outline-none ring-[#43A263]/40 focus-visible:ring-4"
        style={{ left: `${pos.left}%`, top: `${pos.top}%`, width: `${pos.width}%` }}
      >
        <img src={image} alt="" className="pointer-events-none h-auto w-full object-contain" draggable={false} />
        <div className="pointer-events-none mt-0.5 border-t border-slate-400 pt-0.5 text-[9px] leading-tight text-slate-700">
          <p className="font-semibold">{name}</p>
          <p>{position}</p>
          <p className="text-slate-500">{when}</p>
        </div>
        <span onPointerDown={onDown("resize")} className="absolute -bottom-1.5 -right-1.5 size-3.5 cursor-nwse-resize rounded-sm border-2 border-white bg-[#168B55]" aria-hidden />
      </div>
    </div>
  );
}
