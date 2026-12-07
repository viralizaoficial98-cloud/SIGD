"use client";
/* Pedido formal de esclarecimento (§6.3): o documento passa a «Aguarda Esclarecimento»
   e retoma o estado anterior quando o responsável responde. A conversa (chat) nunca
   substitui a decisão formal: aprovar, devolver ou assinar continuam a ser acções próprias. */
import * as React from "react";
import { toast } from "sonner";
import { HelpCircle, MessageCircleQuestion, Reply, XCircle } from "lucide-react";
import { PersonSelect } from "@/components/common/person-select";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader } from "@/components/ui/dialog";
import { Field, Input, Textarea } from "@/components/ui/input";
import { useAccess } from "@/hooks/use-access";
import { useLookups } from "@/hooks/use-visible";
import { can } from "@/lib/permissions";
import { formatDateTime, fromInputDate } from "@/lib/utils/dates";
import { services } from "@/services";
import { useData } from "@/stores/data-store";
import type { ClarificationRequest, Document } from "@/types";

type OpenProps = { open: boolean; onOpenChange: (v: boolean) => void };

function attempt(fn: () => void, ok: string) {
  try {
    fn();
    toast.success(ok);
    return true;
  } catch (e) {
    toast.error("Operação não permitida", { description: e instanceof Error ? e.message : String(e) });
    return false;
  }
}

/** Pedido pendente de esclarecimento do documento, se existir. */
export function usePendingClarification(documentId: string | undefined): ClarificationRequest | undefined {
  return useData((s) => (documentId ? s.clarifications.find((c) => c.documentId === documentId && c.status === "pendente") : undefined));
}

export function canRequestClarification(ctx: ReturnType<typeof useAccess>, doc: Document, pending: ClarificationRequest | undefined) {
  return !!ctx && can(ctx, "esclarecimentos.solicitar") && !pending && !doc.locked && !["rascunho", "arquivado", "concluido"].includes(doc.status);
}

export function RequestClarificationDialog({ open, onOpenChange, doc }: OpenProps & { doc: Document }) {
  const ctx = useAccess();
  const [to, setTo] = React.useState("");
  const [question, setQuestion] = React.useState("");
  const [deadline, setDeadline] = React.useState("");
  React.useEffect(() => {
    if (open) {
      const target = [doc.responsibleId, doc.authorId].find((id) => id && id !== ctx?.employee.id) ?? "";
      setTo(target); setQuestion(""); setDeadline("");
    }
  }, [open, doc.responsibleId, doc.authorId, ctx?.employee.id]);
  const submit = () => {
    if (attempt(() => services.clarifications.request(doc.id, { responsibleId: to, question: question.trim(), deadline: deadline ? fromInputDate(deadline) : null }), "Esclarecimento solicitado")) onOpenChange(false);
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="md" data-testid="dialogo-esclarecimento">
        <DialogHeader title="Solicitar esclarecimento" description={`${doc.reference} · ${doc.title}`} icon={<MessageCircleQuestion />} />
        <DialogBody className="space-y-4">
          <p className="rounded-lg bg-muted/60 px-3 py-2 text-[13px] text-muted-foreground">O documento ficará no estado <strong className="text-foreground">Aguarda Esclarecimento</strong> até à resposta do responsável. A decisão é retomada depois, no circuito formal.</p>
          <Field label="Dirigido a" required><PersonSelect value={to} onChange={setTo} filter={(id) => id !== ctx?.employee.id} preferred={[doc.responsibleId, doc.authorId].filter(Boolean) as string[]} /></Field>
          <Field label="Questão" required hint="Descreva com precisão o que necessita de ser esclarecido."><Textarea value={question} onChange={(e) => setQuestion(e.target.value)} rows={4} placeholder="Ex.: Confirmar a origem da verba indicada no ponto 3." data-testid="questao-esclarecimento" /></Field>
          <Field label="Prazo de resposta"><Input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} /></Field>
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button disabled={!to || question.trim().length < 5} onClick={submit} data-testid="enviar-esclarecimento"><HelpCircle /> Solicitar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function AnswerClarificationDialog({ open, onOpenChange, request }: OpenProps & { request: ClarificationRequest }) {
  const { employee, document } = useLookups();
  const [answer, setAnswer] = React.useState("");
  React.useEffect(() => { if (open) setAnswer(""); }, [open]);
  const doc = document.get(request.documentId);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="md" data-testid="dialogo-resposta-esclarecimento">
        <DialogHeader title="Responder ao esclarecimento" description={doc ? `${doc.reference} · ${doc.title}` : undefined} icon={<Reply />} />
        <DialogBody className="space-y-4">
          <div className="rounded-lg border-l-4 border-amber-400 bg-amber-50 px-3 py-2 text-[13.5px] dark:bg-amber-950/30">
            <p className="text-xs text-muted-foreground">{employee.get(request.requestedById)?.name} · {formatDateTime(request.createdAt)}</p>
            <p className="mt-1">{request.question}</p>
          </div>
          <Field label="Resposta" required><Textarea value={answer} onChange={(e) => setAnswer(e.target.value)} rows={5} data-testid="resposta-esclarecimento" /></Field>
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button disabled={answer.trim().length < 3} onClick={() => attempt(() => services.clarifications.answer(request.id, answer.trim()), "Esclarecimento respondido") && onOpenChange(false)} data-testid="enviar-resposta-esclarecimento"><Reply /> Responder</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Faixa informativa com o pedido pendente e as acções disponíveis para o utilizador activo. */
export function ClarificationBanner({ doc }: { doc: Document }) {
  const ctx = useAccess();
  const pending = usePendingClarification(doc.id);
  const answered = useData((s) => s.clarifications.filter((c) => c.documentId === doc.id && c.status === "respondido").sort((a, b) => (b.answeredAt ?? "").localeCompare(a.answeredAt ?? ""))[0]);
  const { employee } = useLookups();
  const [answering, setAnswering] = React.useState(false);
  if (!ctx) return null;
  const me = ctx.employee.id;
  if (pending) {
    return (
      <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-[13.5px] dark:border-amber-700/60 dark:bg-amber-950/30" data-testid="esclarecimento-pendente">
        <p className="flex items-center gap-2 font-semibold text-amber-900 dark:text-amber-200"><MessageCircleQuestion className="size-4" /> Aguarda esclarecimento</p>
        <p className="mt-1 text-muted-foreground">Pedido por <strong className="text-foreground">{employee.get(pending.requestedById)?.name}</strong> a <strong className="text-foreground">{employee.get(pending.responsibleId)?.name}</strong> · {formatDateTime(pending.createdAt)}</p>
        <p className="mt-1.5">{pending.question}</p>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {pending.responsibleId === me && can(ctx, "esclarecimentos.responder") && <Button size="sm" onClick={() => setAnswering(true)} data-testid="responder-esclarecimento"><Reply /> Responder</Button>}
          {pending.requestedById === me && <Button size="sm" variant="outline" onClick={() => attempt(() => services.clarifications.cancel(pending.id, "Pedido retirado pelo requerente."), "Pedido cancelado")}><XCircle /> Retirar pedido</Button>}
        </div>
        <AnswerClarificationDialog open={answering} onOpenChange={setAnswering} request={pending} />
      </div>
    );
  }
  if (answered) {
    return (
      <div className="rounded-xl border border-border bg-muted/40 px-4 py-3 text-[13.5px]" data-testid="esclarecimento-respondido">
        <p className="flex items-center gap-2 font-semibold"><Reply className="size-4 text-primary" /> Esclarecimento respondido por {employee.get(answered.responsibleId)?.name}</p>
        <p className="mt-1 text-muted-foreground">«{answered.question}»</p>
        <p className="mt-1">{answered.answer}</p>
      </div>
    );
  }
  return null;
}
