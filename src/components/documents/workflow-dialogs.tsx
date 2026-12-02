"use client";
import * as React from "react";
import { toast } from "sonner";
import { AlertTriangle, CheckCircle2, CornerUpLeft, FileSignature, Gavel, MessageSquareText, PenLine, Send, ShieldCheck, ThumbsDown, ThumbsUp, XCircle } from "lucide-react";
import { PersonSelect } from "@/components/common/person-select";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader } from "@/components/ui/dialog";
import { Field, NativeSelect, Textarea } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/menu";
import { useCurrentUser } from "@/hooks/use-access";
import { formatDateTime } from "@/lib/utils/dates";
import { cn } from "@/lib/utils/cn";
import { services } from "@/services";
import { useData } from "@/stores/data-store";
import type { Dispatch, Document, Signature } from "@/types";

type OpenProps = { open: boolean; onOpenChange: (v: boolean) => void };

function run(fn: () => void, ok: string, description?: string) {
  try {
    fn();
    toast.success(ok, { description });
    return true;
  } catch (e) {
    toast.error("Operação não permitida", { description: e instanceof Error ? e.message : String(e) });
    return false;
  }
}

/* ---------------------------------- Encaminhar / pedir parecer / aprovação */
export function RouteDialog({ open, onOpenChange, doc, kind }: OpenProps & { doc: Document; kind: "encaminhar" | "parecer" | "aprovacao" }) {
  const [to, setTo] = React.useState("");
  const [note, setNote] = React.useState("");
  const [err, setErr] = React.useState("");
  React.useEffect(() => { if (open) { setTo(""); setNote(""); setErr(""); } }, [open]);
  const meta = {
    encaminhar: { title: "Encaminhar documento", desc: "O destinatário recebe o documento na caixa de entrada.", icon: <Send />, btn: "Encaminhar", who: "Destinatário" },
    parecer: { title: "Solicitar parecer", desc: "Peça um parecer técnico ou jurídico sobre o documento.", icon: <MessageSquareText />, btn: "Solicitar parecer", who: "Emissor do parecer" },
    aprovacao: { title: "Submeter para aprovação", desc: "O aprovador é notificado e o documento fica a aguardar decisão.", icon: <ShieldCheck />, btn: "Submeter", who: "Aprovador" },
  }[kind];
  const submit = () => {
    if (!to) { setErr("Seleccione um destinatário."); return; }
    const ok = run(() => {
      if (kind === "encaminhar") services.documents.forward(doc.id, to, note);
      if (kind === "parecer") services.documents.requestOpinion(doc.id, to, note);
      if (kind === "aprovacao") services.documents.requestApproval(doc.id, to, note);
    }, kind === "encaminhar" ? "Documento encaminhado" : kind === "parecer" ? "Parecer solicitado" : "Submetido para aprovação", doc.reference);
    if (ok) onOpenChange(false);
  };
  const employees = useData((s) => s.employees);
  const roleOf = React.useMemo(() => new Map(employees.map((e) => [e.id, e.roleId as string])), [employees]);
  const preferredRoles = kind === "aprovacao" ? ["pca", "admin_af", "admin_op", "chefe_dep"] : kind === "parecer" ? ["chefe_dep", "funcionario"] : undefined;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="md">
        <DialogHeader title={meta.title} description={meta.desc} icon={meta.icon} />
        <DialogBody className="space-y-4">
          <div className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-[13px]"><p className="font-medium">{doc.title}</p><p className="font-mono text-xs text-muted-foreground">{doc.reference}</p></div>
          <Field label={meta.who} htmlFor="route-to" error={err} required>
            <PersonSelect id="route-to" value={to} onChange={(v) => { setTo(v); setErr(""); }} filter={preferredRoles ? (id) => preferredRoles.includes(roleOf.get(id) ?? "") : undefined} />
          </Field>
          <Field label="Nota / instruções" htmlFor="route-note">
            <Textarea id="route-note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ex.: Para análise e emissão de parecer até sexta-feira." />
          </Field>
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={submit}>{meta.icon}{meta.btn}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* --------------------------------------------------------- Emitir parecer */
export function OpinionDialog({ open, onOpenChange, doc }: OpenProps & { doc: Document }) {
  const [verdict, setVerdict] = React.useState<"favoravel" | "favoravel_condicionado" | "desfavoravel">("favoravel");
  const [text, setText] = React.useState("");
  const [err, setErr] = React.useState("");
  const submit = () => {
    if (text.trim().length < 10) { setErr("Fundamente o parecer (mínimo 10 caracteres)."); return; }
    if (run(() => services.documents.issueOpinion(doc.id, verdict, text.trim()), "Parecer emitido", doc.reference)) { onOpenChange(false); setText(""); }
  };
  const opts = [
    { v: "favoravel" as const, l: "Favorável", i: <ThumbsUp />, c: "border-success/40 bg-success-soft text-success" },
    { v: "favoravel_condicionado" as const, l: "Favorável condicionado", i: <AlertTriangle />, c: "border-warning/40 bg-warning-soft text-[#b45309] dark:text-warning" },
    { v: "desfavoravel" as const, l: "Desfavorável", i: <ThumbsDown />, c: "border-danger/40 bg-danger-soft text-danger" },
  ];
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="md">
        <DialogHeader title="Emitir parecer" description={doc.reference} icon={<MessageSquareText />} />
        <DialogBody className="space-y-4">
          <div className="grid gap-2 sm:grid-cols-3">
            {opts.map((o) => (
              <button key={o.v} type="button" onClick={() => setVerdict(o.v)} className={cn("flex items-center gap-2 rounded-lg border px-3 py-2.5 text-left text-[13px] font-medium transition [&_svg]:size-4", verdict === o.v ? o.c : "border-border hover:bg-muted")}>{o.i}{o.l}</button>
            ))}
          </div>
          <Field label="Fundamentação" htmlFor="op-text" error={err} required>
            <Textarea id="op-text" rows={5} value={text} onChange={(e) => { setText(e.target.value); setErr(""); }} placeholder="Descreva a análise técnica e as recomendações…" />
          </Field>
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={submit}><CheckCircle2 /> Emitir parecer</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* --------------------------------------------------- Decisão de aprovação */
export type Decision = "aprovado" | "aprovado_obs" | "rejeitado" | "devolvido";
export function DecisionDialog({ open, onOpenChange, approvalId, doc, initial = "aprovado", onDone }: OpenProps & { approvalId: string; doc: Document; initial?: Decision; onDone?: () => void }) {
  const [decision, setDecision] = React.useState<Decision>(initial);
  const [comment, setComment] = React.useState("");
  const [err, setErr] = React.useState("");
  React.useEffect(() => { if (open) { setDecision(initial); setComment(""); setErr(""); } }, [open, initial]);
  const needs = decision !== "aprovado";
  const opts: { v: Decision; l: string; i: React.ReactNode; c: string }[] = [
    { v: "aprovado", l: "Aprovar", i: <ThumbsUp />, c: "border-success/40 bg-success-soft text-success" },
    { v: "aprovado_obs", l: "Aprovar com observações", i: <PenLine />, c: "border-info/40 bg-info-soft text-info" },
    { v: "devolvido", l: "Devolver para correcção", i: <CornerUpLeft />, c: "border-warning/40 bg-warning-soft text-[#b45309] dark:text-warning" },
    { v: "rejeitado", l: "Rejeitar", i: <XCircle />, c: "border-danger/40 bg-danger-soft text-danger" },
  ];
  const submit = () => {
    if (needs && comment.trim().length < 5) { setErr(decision === "aprovado_obs" ? "Indique as observações." : "A justificação é obrigatória para rejeitar ou devolver."); return; }
    const label = { aprovado: "Documento aprovado", aprovado_obs: "Aprovado com observações", devolvido: "Documento devolvido para correcção", rejeitado: "Documento rejeitado" }[decision];
    if (run(() => services.approvals.decide(approvalId, decision, comment.trim()), label, doc.reference)) { onOpenChange(false); onDone?.(); }
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="md">
        <DialogHeader title="Decisão sobre o documento" description={`${doc.reference} — ${doc.title}`} icon={<ShieldCheck />} />
        <DialogBody className="space-y-4">
          <div className="grid gap-2 sm:grid-cols-2">
            {opts.map((o) => (
              <button key={o.v} type="button" onClick={() => { setDecision(o.v); setErr(""); }} className={cn("flex items-center gap-2 rounded-lg border px-3 py-2.5 text-left text-[13px] font-medium transition [&_svg]:size-4", decision === o.v ? o.c : "border-border hover:bg-muted")}>{o.i}{o.l}</button>
            ))}
          </div>
          <Field label={needs ? "Justificação / observações" : "Comentário (opcional)"} htmlFor="dec-comment" error={err} required={needs}>
            <Textarea id="dec-comment" rows={4} value={comment} onChange={(e) => { setComment(e.target.value); setErr(""); }} placeholder={needs ? "Fundamente a decisão…" : "Comentário opcional para o requerente"} />
          </Field>
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button variant={decision === "rejeitado" ? "destructive" : "default"} onClick={submit}>Confirmar decisão</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------------------------------- Assinatura simulada */
export function SignDialog({ open, onOpenChange, doc }: OpenProps & { doc: Document }) {
  const current = useCurrentUser();
  const [ack, setAck] = React.useState(false);
  const [result, setResult] = React.useState<Signature | null>(null);
  React.useEffect(() => { if (open) { setAck(false); setResult(null); } }, [open]);
  const sign = () => {
    try { setResult(services.documents.sign(doc.id)); toast.success("Documento assinado (simulação)"); } catch (e) { toast.error("Não foi possível assinar", { description: String(e) }); }
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="md">
        <DialogHeader title="Assinatura electrónica" description={doc.reference} icon={<FileSignature />} />
        <DialogBody className="space-y-4">
          <div className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2.5 text-[13px] text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200">
            <p className="font-semibold">Assinatura simulada — sem validade jurídica.</p>
            <p className="text-xs">Nesta fase não é utilizado certificado digital. A integração com um prestador de assinatura qualificada será feita na fase de produção.</p>
          </div>
          <dl className="grid grid-cols-[120px_1fr] gap-y-2 text-[13px]">
            <dt className="text-muted-foreground">Signatário</dt><dd className="font-medium">{current?.employee.name}</dd>
            <dt className="text-muted-foreground">Cargo</dt><dd>{current?.employee.position}</dd>
            <dt className="text-muted-foreground">Data e hora</dt><dd>{formatDateTime(result?.signedAt ?? new Date().toISOString())}</dd>
            <dt className="text-muted-foreground">Código</dt><dd className="font-mono">{result?.validationCode ?? "gerado ao assinar"}</dd>
          </dl>
          {result ? (
            <div className="flex items-center gap-2 rounded-lg border border-success/40 bg-success-soft px-3 py-2.5 text-[13px] text-success"><CheckCircle2 className="size-4" /> Assinatura registada no histórico e na pré-visualização do documento.</div>
          ) : (
            <label className="flex items-start gap-2 text-[13px]"><Checkbox checked={ack} onCheckedChange={(v) => setAck(!!v)} className="mt-0.5" /> Confirmo que revi o conteúdo e compreendo que se trata de uma assinatura de demonstração.</label>
          )}
        </DialogBody>
        <DialogFooter>
          {result ? <Button onClick={() => onOpenChange(false)}>Concluir</Button> : (
            <>
              <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
              <Button disabled={!ack} onClick={sign}><PenLine /> Assinar (simulação)</Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------------------------------------------- Despacho */
export const DISPATCH_DECISIONS: { v: Dispatch["decision"]; l: string }[] = [
  { v: "autorizado", l: "Autorizado" },
  { v: "autorizado_condicionado", l: "Autorizado com condições" },
  { v: "indeferido", l: "Indeferido" },
  { v: "para_parecer", l: "Para parecer" },
  { v: "para_conhecimento", l: "Para conhecimento" },
  { v: "devolvido", l: "Devolvido" },
];

export function DispatchDialog({ open, onOpenChange, doc }: OpenProps & { doc: Document }) {
  const [decision, setDecision] = React.useState<Dispatch["decision"]>("autorizado");
  const [text, setText] = React.useState("");
  const [to, setTo] = React.useState(doc.authorId);
  const [err, setErr] = React.useState("");
  React.useEffect(() => { if (open) { setText(""); setErr(""); setTo(doc.authorId); } }, [open, doc.authorId]);
  const submit = () => {
    if (text.trim().length < 5) { setErr("Escreva o texto do despacho."); return; }
    let ref = "";
    if (run(() => { ref = services.approvals.issueDispatch({ documentId: doc.id, processId: doc.processId, text: text.trim(), decision, recipientId: to }).reference; }, "Despacho emitido", undefined)) {
      toast.message(`Referência ${ref}`);
      onOpenChange(false);
    }
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="md">
        <DialogHeader title="Emitir despacho" description={doc.reference} icon={<Gavel />} />
        <DialogBody className="space-y-4">
          <Field label="Decisão" htmlFor="dsp-dec"><NativeSelect id="dsp-dec" value={decision} onChange={(e) => setDecision(e.target.value as Dispatch["decision"])}>{DISPATCH_DECISIONS.map((d) => <option key={d.v} value={d.v}>{d.l}</option>)}</NativeSelect></Field>
          <Field label="Destinatário" htmlFor="dsp-to"><PersonSelect id="dsp-to" value={to} onChange={setTo} /></Field>
          <Field label="Texto do despacho" htmlFor="dsp-text" error={err} required>
            <Textarea id="dsp-text" rows={4} value={text} onChange={(e) => { setText(e.target.value); setErr(""); }} placeholder="Ex.: Autorizo a despesa, condicionada à apresentação de três propostas." />
          </Field>
          <div className="flex flex-wrap gap-1.5">
            {["Autorizo. Proceda-se em conformidade.", "Ao Departamento Jurídico para parecer.", "Tomei conhecimento. Arquive-se.", "Devolva-se para reformulação."].map((s) => (
              <button key={s} type="button" onClick={() => setText(s)} className="rounded-full border border-border px-2.5 py-1 text-xs text-muted-foreground transition hover:border-primary hover:text-primary">{s}</button>
            ))}
          </div>
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={submit}><Gavel /> Emitir despacho</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* --------------------------------------------- Texto obrigatório genérico */
export function TextPromptDialog({ open, onOpenChange, title, description, label, placeholder, confirm, onConfirm, minLength = 0, icon, destructive }: OpenProps & { title: string; description?: string; label: string; placeholder?: string; confirm: string; onConfirm: (text: string) => boolean | void; minLength?: number; icon?: React.ReactNode; destructive?: boolean }) {
  const [text, setText] = React.useState("");
  const [err, setErr] = React.useState("");
  React.useEffect(() => { if (open) { setText(""); setErr(""); } }, [open]);
  const submit = () => {
    if (text.trim().length < minLength) { setErr(`Campo obrigatório (mínimo ${minLength} caracteres).`); return; }
    if (onConfirm(text.trim()) !== false) onOpenChange(false);
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="sm">
        <DialogHeader title={title} description={description} icon={icon} />
        <DialogBody>
          <Field label={label} htmlFor="tp-text" error={err} required={minLength > 0}>
            <Textarea id="tp-text" rows={4} value={text} onChange={(e) => { setText(e.target.value); setErr(""); }} placeholder={placeholder} />
          </Field>
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button variant={destructive ? "destructive" : "default"} onClick={submit}>{confirm}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export { run as runAction };
