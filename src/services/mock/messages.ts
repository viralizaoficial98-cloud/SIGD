/* Mensagens internas, chamadas (sinalização local) e pedidos de esclarecimento. */
import { uid } from "@/lib/utils/random";
import { getData, mutate, type DataState } from "@/stores/data-store";
import type { CallService, ClarificationService, MessageService } from "@/services/contracts";
import type { ActiveCall, Attachment, ChatMessage, ClarificationRequest, Conversation } from "@/types";
import { assertCan, closeInbox, currentActor, employeeName, historyEntry, nowIso, PermissionError, pushAudit, pushInbox, pushNotification } from "./effects";

const sameSet = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x));

function requireConversation(d: DataState, id: string, me: string): Conversation {
  const c = d.conversations.find((x) => x.id === id);
  if (!c) throw new Error("Conversa inexistente.");
  if (!c.participantIds.includes(me)) throw new PermissionError("Não participa nesta conversa.");
  return c;
}

export class MockMessageService implements MessageService {
  openConversation(withEmployeeId: string, context: { documentId?: string | null; processId?: string | null } = {}): Conversation {
    assertCan("mensagens.comunicar", "O seu perfil não permite enviar mensagens.");
    const { employee } = currentActor();
    if (withEmployeeId === employee.id) throw new Error("Não é possível iniciar uma conversa consigo próprio.");
    const documentId = context.documentId ?? null;
    const processId = context.processId ?? null;
    let id = "";
    mutate((d) => {
      if (!d.employees.some((e) => e.id === withEmployeeId)) throw new Error("Funcionário inexistente.");
      const pair = [employee.id, withEmployeeId];
      const existing = d.conversations.find((c) => sameSet(c.participantIds, pair) && c.documentId === documentId);
      if (existing) { id = existing.id; return; }
      const now = nowIso();
      const conv: Conversation = { id: uid("conv"), participantIds: pair, documentId, processId, createdAt: now, updatedAt: now };
      d.conversations.unshift(conv);
      if (documentId) {
        const doc = d.documents.find((x) => x.id === documentId);
        const proc = processId ? d.processes.find((x) => x.id === processId) : doc?.processId ? d.processes.find((x) => x.id === doc.processId) : undefined;
        if (proc && !conv.processId) conv.processId = proc.id;
        d.messages.push({
          id: uid("msg"), conversationId: conv.id, senderId: employee.id, sentAt: now, readBy: { [employee.id]: now }, replyToId: null, attachments: [], documentId, kind: "sistema",
          text: `Conversa sobre o documento ${doc?.reference ?? ""} — ${doc?.title ?? ""}${proc ? ` (processo ${proc.reference})` : ""}.`,
        });
      }
      id = conv.id;
    });
    return getData().conversations.find((c) => c.id === id)!;
  }

  send(conversationId: string, text: string, opts: { replyToId?: string | null; attachments?: Attachment[]; documentId?: string | null } = {}): ChatMessage {
    assertCan("mensagens.comunicar", "O seu perfil não permite enviar mensagens.");
    const { employee } = currentActor();
    const body = text.trim();
    if (!body && !opts.attachments?.length) throw new Error("Escreva a mensagem.");
    if (body.length > 4000) throw new Error("A mensagem excede 4000 caracteres.");
    let msg!: ChatMessage;
    mutate((d) => {
      const c = requireConversation(d, conversationId, employee.id);
      const now = nowIso();
      msg = { id: uid("msg"), conversationId, senderId: employee.id, text: body, sentAt: now, readBy: { [employee.id]: now }, replyToId: opts.replyToId ?? null, attachments: opts.attachments ?? [], documentId: opts.documentId ?? null, kind: "texto" };
      d.messages.push(msg);
      c.updatedAt = now;
      for (const p of c.participantIds.filter((x) => x !== employee.id)) {
        // Uma notificação por conversa ainda não lida, para não inundar o sino.
        const unreadExists = d.notifications.some((n) => n.recipientId === p && !n.read && n.type === "nova_mensagem" && n.link === `/mensagens?c=${conversationId}`);
        if (!unreadExists) pushNotification(d, p, "nova_mensagem", `Mensagem de ${employee.name}`, body.slice(0, 120) || "Ficheiro anexado", `/mensagens?c=${conversationId}`);
      }
    });
    return msg;
  }

  markRead(conversationId: string) {
    const { employee } = currentActor();
    const d0 = getData();
    const pending = d0.messages.some((m) => m.conversationId === conversationId && !m.readBy[employee.id]);
    if (!pending) return;
    mutate((d) => {
      const now = nowIso();
      d.messages.forEach((m) => { if (m.conversationId === conversationId && !m.readBy[employee.id]) m.readBy[employee.id] = now; });
      d.notifications.forEach((n) => { if (n.recipientId === employee.id && n.link === `/mensagens?c=${conversationId}`) n.read = true; });
    });
  }
}

/** Tempo máximo de chamada sem resposta (ms). */
export const CALL_RING_TIMEOUT = 90_000;

export class MockCallService implements CallService {
  start(conversationId: string, mode: "voz" | "video"): ActiveCall {
    assertCan("chamadas.iniciar", "O seu perfil não permite efectuar chamadas.");
    const { employee } = currentActor();
    let call!: ActiveCall;
    mutate((d) => {
      if (d.activeCall) throw new Error("Já existe uma chamada em curso.");
      const c = requireConversation(d, conversationId, employee.id);
      const calleeId = c.participantIds.find((p) => p !== employee.id)!;
      call = { id: uid("call"), conversationId, callerId: employee.id, calleeId, mode, state: "a_chamar", createdAt: nowIso(), connectedAt: null };
      d.activeCall = call;
    });
    return call;
  }

  accept(callId: string) {
    const { employee } = currentActor();
    mutate((d) => {
      const call = d.activeCall;
      if (!call || call.id !== callId) throw new Error("Chamada inexistente.");
      if (call.calleeId !== employee.id) throw new PermissionError("Apenas o destinatário pode atender.");
      call.state = "em_curso";
      call.connectedAt = nowIso();
    });
  }

  decline(callId: string) { this.finish(callId, "recusada"); }
  end(callId: string) { this.finish(callId, "end"); }
  expire(callId: string) { this.finish(callId, "perdida"); }

  private finish(callId: string, kind: "recusada" | "perdida" | "end") {
    const { employee } = currentActor();
    mutate((d) => {
      const call = d.activeCall;
      if (!call || call.id !== callId) return;
      if (![call.callerId, call.calleeId].includes(employee.id) && kind !== "perdida") throw new PermissionError("Não participa nesta chamada.");
      const now = nowIso();
      const status = kind === "end" ? (call.state === "em_curso" ? "atendida" : "cancelada") : kind;
      const durationSec = call.connectedAt ? Math.max(0, Math.round((Date.parse(now) - Date.parse(call.connectedAt)) / 1000)) : 0;
      d.calls.unshift({ id: call.id, conversationId: call.conversationId, callerId: call.callerId, calleeId: call.calleeId, mode: call.mode, startedAt: call.createdAt, endedAt: now, status, durationSec });
      const label = call.mode === "video" ? "Chamada de vídeo" : "Chamada de voz";
      const text = status === "atendida" ? `${label} · ${Math.floor(durationSec / 60)}:${String(durationSec % 60).padStart(2, "0")}` : status === "recusada" ? `${label} recusada` : status === "perdida" ? `${label} sem resposta` : `${label} cancelada`;
      d.messages.push({ id: uid("msg"), conversationId: call.conversationId, senderId: call.callerId, text, sentAt: now, readBy: { [call.callerId]: now }, replyToId: null, attachments: [], documentId: null, kind: "chamada" });
      const conv = d.conversations.find((c) => c.id === call.conversationId);
      if (conv) conv.updatedAt = now;
      d.activeCall = null;
    });
  }
}

export class MockClarificationService implements ClarificationService {
  request(documentId: string, input: { responsibleId: string; question: string; deadline: string | null }): ClarificationRequest {
    assertCan("esclarecimentos.solicitar", "O seu perfil não permite solicitar esclarecimentos.");
    const { employee } = currentActor();
    if (input.question.trim().length < 10) throw new Error("Formule a questão (mínimo 10 caracteres).");
    if (input.responsibleId === employee.id) throw new Error("Indique outro responsável.");
    let req!: ClarificationRequest;
    mutate((d) => {
      const doc = d.documents.find((x) => x.id === documentId);
      if (!doc) throw new Error("Documento inexistente.");
      if (doc.status === "aguarda_esclarecimento") throw new Error("Já existe um pedido de esclarecimento pendente para este documento.");
      if (["rascunho", "arquivado"].includes(doc.status)) throw new Error("Não é possível pedir esclarecimentos sobre este documento.");
      const now = nowIso();
      req = { id: uid("esc"), documentId, processId: doc.processId, requestedById: employee.id, responsibleId: input.responsibleId, question: input.question.trim(), deadline: input.deadline, createdAt: now, status: "pendente", answer: null, answeredAt: null, previousStatus: doc.status };
      d.clarifications.unshift(req);
      doc.status = "aguarda_esclarecimento";
      doc.updatedAt = now;
      doc.history.push(historyEntry(employee.id, "esclarecimento", "Pedido de esclarecimento", `A ${employeeName(d, input.responsibleId)}: ${req.question}`));
      // O item do requerente fica «a aguardar resposta» até ao esclarecimento.
      d.inbox.forEach((i) => { if (i.entityId === documentId && i.recipientId === employee.id && i.state === "a_tratar") i.state = "aguardar_resposta"; });
      pushInbox(d, { recipientId: input.responsibleId, senderId: employee.id, entityType: "documento", entityId: documentId, kind: "esclarecimento", deadline: input.deadline, note: req.question });
      pushNotification(d, input.responsibleId, "esclarecimento", "Pedido de esclarecimento", `${doc.reference} — ${req.question.slice(0, 100)}`, `/documentos/${documentId}`);
      pushAudit(d, "alteracao", "esclarecimento", req.id, `${doc.reference}: pedido a ${employeeName(d, input.responsibleId)}`);
    });
    return req;
  }

  answer(id: string, answer: string) {
    assertCan("esclarecimentos.responder", "O seu perfil não permite responder a esclarecimentos.");
    const { employee } = currentActor();
    if (answer.trim().length < 5) throw new Error("Escreva a resposta (mínimo 5 caracteres).");
    mutate((d) => {
      const req = d.clarifications.find((x) => x.id === id);
      if (!req) throw new Error("Pedido inexistente.");
      if (req.responsibleId !== employee.id) throw new PermissionError("Apenas o responsável indicado pode responder.");
      if (req.status !== "pendente") throw new Error("Este pedido já foi tratado.");
      const now = nowIso();
      req.status = "respondido";
      req.answer = answer.trim();
      req.answeredAt = now;
      const doc = d.documents.find((x) => x.id === req.documentId);
      if (doc) {
        doc.status = req.previousStatus;
        doc.updatedAt = now;
        doc.history.push(historyEntry(employee.id, "esclarecimento", "Esclarecimento prestado", req.answer));
        closeInbox(d, doc.id, employee.id);
        pushInbox(d, { recipientId: req.requestedById, senderId: employee.id, entityType: "documento", entityId: doc.id, kind: "esclarecimento", deadline: null, note: `Esclarecimento recebido: ${req.answer.slice(0, 140)}` });
        pushNotification(d, req.requestedById, "esclarecimento", "Esclarecimento recebido", `${doc.reference} — o documento regressou à fase anterior.`, `/documentos/${doc.id}`);
        pushAudit(d, "alteracao", "esclarecimento", req.id, `${doc.reference}: esclarecimento prestado`);
      }
    });
  }

  cancel(id: string, reason: string) {
    const { employee } = currentActor();
    mutate((d) => {
      const req = d.clarifications.find((x) => x.id === id);
      if (!req || req.status !== "pendente") return;
      if (req.requestedById !== employee.id) throw new PermissionError("Apenas quem solicitou pode cancelar o pedido.");
      req.status = "cancelado";
      const doc = d.documents.find((x) => x.id === req.documentId);
      if (doc) {
        doc.status = req.previousStatus;
        doc.history.push(historyEntry(employee.id, "esclarecimento", "Pedido de esclarecimento cancelado", reason || "Sem observações."));
        closeInbox(d, doc.id, req.responsibleId);
      }
    });
  }
}
