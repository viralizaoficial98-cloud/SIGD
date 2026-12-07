import { uid, validationCode } from "@/lib/utils/random";
import { mutate, getData } from "@/stores/data-store";
import type { ApprovalService, DocumentService, DocumentSubmitMode, NewDocumentInput } from "@/services/contracts";
import type { Approval, Attachment, Dispatch, Document, Opinion, Signature } from "@/types";
import { currentSignatureStep, hasPendingSignatures } from "@/lib/signatures";
import { assertCan, closeInbox, currentActor, PermissionError, documentReference, employeeName, historyEntry, nextReference, nowIso, pushAudit, pushInbox, pushNotification } from "./effects";

function requireDoc(d: ReturnType<typeof getData>, id: string): Document {
  const doc = d.documents.find((x) => x.id === id);
  if (!doc) throw new Error("Documento inexistente");
  return doc;
}

function assertMutable(doc: Document) {
  if (doc.locked || ["aprovado", "assinado", "arquivado", "concluido"].includes(doc.status)) {
    throw new Error("Documento aprovado ou arquivado: crie uma nova versão (rectificação).");
  }
}

/** Só o autor, o responsável, a chefia do departamento de origem ou o secretário autorizado
 *  (documentos registados) podem alterar um documento. O PCA e os administradores executivos
 *  decidem sobre os documentos, mas não os alteram. */
function assertEditor(d: ReturnType<typeof getData>, doc: Document) {
  const actor = currentActor();
  const p = actor.permissions;
  if (!p.has("documentos.elaborar") && !p.has("documentos.registar")) throw new PermissionError("O seu perfil não permite alterar documentos.");
  const me = actor.employee.id;
  if (doc.authorId === me || doc.responsibleId === me) return;
  if (p.has("documentos.registar") && doc.registryId) return;
  if (actor.user.roleId === "chefe_dep") {
    const unitsUnder = new Set<string>();
    const walk = (id: string) => { unitsUnder.add(id); d.units.filter((u) => u.parentId === id).forEach((u) => walk(u.id)); };
    const dep = d.units.find((u) => u.id === actor.employee.unitId);
    if (dep) walk(dep.id);
    if (unitsUnder.has(doc.unitId)) return;
  }
  throw new PermissionError("Apenas o autor, o responsável ou a chefia do departamento podem alterar este documento.");
}

export class MockDocumentService implements DocumentService {
  create(input: NewDocumentInput, mode: DocumentSubmitMode, approverId?: string): Document {
    assertCan(["documentos.elaborar", "documentos.registar"], "O seu perfil não permite criar documentos.");
    const { employee } = currentActor();
    let created!: Document;
    mutate((d) => {
      const now = nowIso();
      const id = uid("doc");
      const status = mode === "rascunho" ? "rascunho" : mode === "aprovacao" ? "a_aguardar_aprovacao" : "registado";
      const reference = documentReference(d, input.unitId, input.typeId);
      const doc: Document = {
        id,
        reference,
        title: input.title,
        subject: input.subject || input.title,
        description: input.description,
        typeId: input.typeId,
        category: input.category,
        keywords: input.keywords,
        unitId: input.unitId,
        sectionId: employee.unitId !== input.unitId ? employee.unitId : null,
        authorId: employee.id,
        responsibleId: mode === "aprovacao" && approverId ? approverId : input.responsibleId || employee.id,
        recipient: input.recipient,
        createdAt: now,
        updatedAt: now,
        deadline: input.deadline,
        status,
        priority: input.priority,
        confidentiality: input.confidentiality,
        processId: input.processId,
        content: input.content,
        fileKind: "pdf",
        pages: Math.max(1, Math.ceil(input.content.length / 2200)),
        attachments: input.attachments,
        versions: [{ id: uid("v"), version: "1.0", authorId: employee.id, createdAt: now, description: "Criação do documento", status, content: input.content, attachmentIds: input.attachments.map((a) => a.id) }],
        history: [historyEntry(employee.id, "criacao", mode === "rascunho" ? "Rascunho guardado" : "Documento registado", `Referência ${reference}`)],
        opinions: [],
        comments: [],
        signatures: [],
        relatedIds: [],
        favoriteOf: [],
        locked: false,
        archivedAt: null,
        retentionYears: d.settings.defaultRetentionYears,
        isDemo: true,
      };
      if (input.processId) {
        const p = d.processes.find((x) => x.id === input.processId);
        if (p && !p.documentIds.includes(id)) p.documentIds.push(id);
      }
      if (mode === "aprovacao" && approverId) {
        doc.history.push(historyEntry(employee.id, "encaminhamento", "Aprovação solicitada", `Submetido a ${employeeName(d, approverId)}`));
        d.approvals.unshift({ id: uid("ap"), documentId: id, processId: input.processId, requestedById: employee.id, approverId, requestedAt: now, dueAt: input.deadline, status: "pendente", decidedAt: null, comment: "", forwardedToId: null });
        pushInbox(d, { recipientId: approverId, senderId: employee.id, entityType: "documento", entityId: id, kind: "aprovacao", deadline: input.deadline, note: "Solicita-se aprovação." });
        pushInbox(d, { recipientId: employee.id, senderId: employee.id, entityType: "documento", entityId: id, kind: "conhecimento", deadline: input.deadline, note: "A aguardar aprovação.", state: "aguardar_resposta" });
        pushNotification(d, approverId, "aprovacao_solicitada", "Aprovação solicitada", `${reference} — ${input.title}`, `/documentos/${id}`);
      } else if (mode === "registar" && doc.responsibleId !== employee.id) {
        pushInbox(d, { recipientId: doc.responsibleId, senderId: employee.id, entityType: "documento", entityId: id, kind: "encaminhamento", deadline: input.deadline, note: "Para tratamento." });
        pushNotification(d, doc.responsibleId, "novo_documento", "Novo documento", `${reference} — ${input.title}`, `/documentos/${id}`);
      }
      d.documents.unshift(doc);
      pushAudit(d, "criacao", "documento", id, `${reference} — ${input.title}`);
      created = doc;
    });
    return getData().documents.find((x) => x.id === created.id)!;
  }

  update(id: string, patch: Parameters<DocumentService["update"]>[1]) {
    const { employee } = currentActor();
    mutate((d) => {
      const doc = requireDoc(d, id);
      assertMutable(doc);
      assertEditor(d, doc);
      Object.assign(doc, patch);
      doc.updatedAt = nowIso();
      if (patch.content !== undefined) {
        const last = doc.versions[doc.versions.length - 1];
        if (doc.status === "rascunho" && last) last.content = patch.content;
      }
      doc.history.push(historyEntry(employee.id, "edicao", "Documento editado", "Alteração de metadados ou conteúdo"));
      pushAudit(d, "alteracao", "documento", id, `${doc.reference} — ${doc.title}`);
    });
  }

  rename(id: string, title: string) {
    const { employee } = currentActor();
    mutate((d) => {
      const doc = requireDoc(d, id);
      assertMutable(doc);
      assertEditor(d, doc);
      const old = doc.title;
      doc.title = title;
      doc.updatedAt = nowIso();
      doc.history.push(historyEntry(employee.id, "edicao", "Documento renomeado", `De "${old}" para "${title}"`));
      pushAudit(d, "alteracao", "documento", id, `${doc.reference} — ${title}`);
    });
  }

  duplicate(id: string): Document {
    assertCan(["documentos.elaborar", "documentos.registar"], "O seu perfil não permite criar documentos.");
    const { employee } = currentActor();
    let newId = "";
    mutate((d) => {
      const src = requireDoc(d, id);
      const now = nowIso();
      newId = uid("doc");
      const reference = documentReference(d, src.unitId, src.typeId);
      d.documents.unshift({
        ...JSON.parse(JSON.stringify(src)),
        id: newId,
        reference,
        title: `${src.title} (cópia)`,
        authorId: employee.id,
        responsibleId: employee.id,
        status: "rascunho",
        locked: false,
        archivedAt: null,
        createdAt: now,
        updatedAt: now,
        opinions: [],
        comments: [],
        signatures: [],
        favoriteOf: [],
        processId: null,
        versions: [{ id: uid("v"), version: "1.0", authorId: employee.id, createdAt: now, description: `Duplicado de ${src.reference}`, status: "rascunho", content: src.content, attachmentIds: [] }],
        history: [historyEntry(employee.id, "criacao", "Documento duplicado", `Criado a partir de ${src.reference}`)],
      });
      pushAudit(d, "criacao", "documento", newId, `${reference} — cópia de ${src.reference}`);
    });
    return getData().documents.find((x) => x.id === newId)!;
  }

  forward(id: string, toEmployeeId: string, note: string) {
    assertCan("documentos.encaminhar", "O seu perfil não permite encaminhar documentos.");
    const { employee } = currentActor();
    mutate((d) => {
      const doc = requireDoc(d, id);
      const prev = doc.responsibleId;
      doc.responsibleId = toEmployeeId;
      if (["registado", "rascunho", "devolvido"].includes(doc.status)) doc.status = "em_analise";
      doc.updatedAt = nowIso();
      doc.history.push(historyEntry(employee.id, "encaminhamento", "Encaminhado", `Para ${employeeName(d, toEmployeeId)}${note ? ` — ${note}` : ""}`));
      closeInbox(d, id, employee.id);
      if (prev !== employee.id) closeInbox(d, id, prev);
      pushInbox(d, { recipientId: toEmployeeId, senderId: employee.id, entityType: "documento", entityId: id, kind: "encaminhamento", deadline: doc.deadline, note: note || "Para tratamento." });
      pushNotification(d, toEmployeeId, "documento_encaminhado", "Documento encaminhado", `${doc.reference} — ${doc.title}`, `/documentos/${id}`);
      pushAudit(d, "encaminhamento", "documento", id, `${doc.reference} → ${employeeName(d, toEmployeeId)}`);
    });
  }

  requestOpinion(id: string, toEmployeeId: string, note: string) {
    assertCan(["documentos.encaminhar", "esclarecimentos.solicitar"], "O seu perfil não permite solicitar pareceres.");
    const { employee } = currentActor();
    mutate((d) => {
      const doc = requireDoc(d, id);
      doc.status = "a_aguardar_parecer";
      doc.responsibleId = toEmployeeId;
      doc.updatedAt = nowIso();
      doc.history.push(historyEntry(employee.id, "encaminhamento", "Parecer solicitado", `A ${employeeName(d, toEmployeeId)}${note ? ` — ${note}` : ""}`));
      closeInbox(d, id, employee.id);
      pushInbox(d, { recipientId: toEmployeeId, senderId: employee.id, entityType: "documento", entityId: id, kind: "parecer", deadline: doc.deadline, note: note || "Solicita-se parecer." });
      pushNotification(d, toEmployeeId, "documento_encaminhado", "Parecer solicitado", `${doc.reference} — ${doc.title}`, `/documentos/${id}`);
      pushAudit(d, "encaminhamento", "documento", id, `Pedido de parecer: ${doc.reference}`);
    });
  }

  issueOpinion(id: string, verdict: Opinion["verdict"], text: string) {
    const { employee } = currentActor();
    mutate((d) => {
      const doc = requireDoc(d, id);
      doc.opinions.push({ id: uid("op"), authorId: employee.id, unitId: employee.unitId, createdAt: nowIso(), verdict, text });
      if (doc.status === "a_aguardar_parecer" || doc.status === "registado") doc.status = "em_analise";
      doc.updatedAt = nowIso();
      const v = doc.versions[doc.versions.length - 1];
      const [maj, min] = (v?.version ?? "1.0").split(".").map(Number);
      doc.versions.push({ id: uid("v"), version: `${maj}.${min + 1}`, authorId: employee.id, createdAt: nowIso(), description: "Parecer técnico integrado", status: doc.status, content: doc.content, attachmentIds: [] });
      doc.history.push(historyEntry(employee.id, "parecer", "Parecer emitido", text));
      const requester = doc.history.slice().reverse().find((hh) => hh.kind === "encaminhamento" && hh.actorId !== employee.id)?.actorId;
      if (requester) pushNotification(d, requester, "documento_encaminhado", "Parecer emitido", `${doc.reference}: parecer de ${employee.name}`, `/documentos/${id}`);
      d.inbox.forEach((i) => { if (i.entityId === id && i.recipientId === employee.id && i.kind === "parecer") i.state = "concluido"; });
      pushAudit(d, "alteracao", "documento", id, `Parecer em ${doc.reference}`);
    });
  }

  requestApproval(id: string, approverId: string, note: string) {
    assertCan("documentos.encaminhar", "O seu perfil não permite submeter documentos a aprovação.");
    const { employee } = currentActor();
    mutate((d) => {
      const doc = requireDoc(d, id);
      doc.status = "a_aguardar_aprovacao";
      doc.responsibleId = approverId;
      doc.updatedAt = nowIso();
      doc.history.push(historyEntry(employee.id, "encaminhamento", "Aprovação solicitada", `A ${employeeName(d, approverId)}${note ? ` — ${note}` : ""}`));
      d.approvals = d.approvals.filter((a) => !(a.documentId === id && a.status === "pendente"));
      d.approvals.unshift({ id: uid("ap"), documentId: id, processId: doc.processId, requestedById: employee.id, approverId, requestedAt: nowIso(), dueAt: doc.deadline, status: "pendente", decidedAt: null, comment: note, forwardedToId: null });
      closeInbox(d, id, employee.id);
      pushInbox(d, { recipientId: approverId, senderId: employee.id, entityType: "documento", entityId: id, kind: "aprovacao", deadline: doc.deadline, note: note || "Solicita-se aprovação." });
      pushInbox(d, { recipientId: employee.id, senderId: employee.id, entityType: "documento", entityId: id, kind: "conhecimento", deadline: doc.deadline, note: "A aguardar aprovação.", state: "aguardar_resposta" });
      pushNotification(d, approverId, "aprovacao_solicitada", "Aprovação solicitada", `${doc.reference} — ${doc.title}`, `/documentos/${id}`);
      pushAudit(d, "encaminhamento", "documento", id, `Pedido de aprovação: ${doc.reference}`);
    });
  }

  addComment(id: string, text: string) {
    const { employee } = currentActor();
    mutate((d) => {
      const doc = requireDoc(d, id);
      doc.comments.push({ id: uid("c"), authorId: employee.id, createdAt: nowIso(), text });
      doc.history.push(historyEntry(employee.id, "comentario", "Comentário adicionado", text.slice(0, 120)));
    });
  }

  toggleFavorite(id: string): boolean {
    const { employee } = currentActor();
    let fav = false;
    mutate((d) => {
      const doc = requireDoc(d, id);
      const i = doc.favoriteOf.indexOf(employee.id);
      if (i >= 0) doc.favoriteOf.splice(i, 1);
      else doc.favoriteOf.push(employee.id);
      fav = i < 0;
    });
    return fav;
  }

  addAttachments(id: string, files: Attachment[]) {
    const { employee } = currentActor();
    mutate((d) => {
      const doc = requireDoc(d, id);
      if (doc.locked || doc.status === "assinado") throw new Error("Documento assinado: crie uma nova versão para adicionar anexos.");
      assertEditor(d, doc);
      doc.attachments.push(...files);
      doc.history.push(historyEntry(employee.id, "edicao", "Anexos adicionados", files.map((f) => f.name).join(", ")));
      pushAudit(d, "alteracao", "documento", id, `Anexos em ${doc.reference}`);
    });
  }

  removeAttachment(id: string, attachmentId: string) {
    const { employee } = currentActor();
    mutate((d) => {
      const doc = requireDoc(d, id);
      assertMutable(doc);
      assertEditor(d, doc);
      const a = doc.attachments.find((x) => x.id === attachmentId);
      doc.attachments = doc.attachments.filter((x) => x.id !== attachmentId);
      doc.history.push(historyEntry(employee.id, "edicao", "Anexo removido", a?.name ?? ""));
    });
  }

  newVersion(id: string, description: string, content?: string) {
    const { employee } = currentActor();
    mutate((d) => {
      const doc = requireDoc(d, id);
      assertEditor(d, doc);
      const last = doc.versions[doc.versions.length - 1];
      const [maj, min] = (last?.version ?? "1.0").split(".").map(Number);
      // Rectificação de documento aprovado gera nova versão maior e reabre a tramitação.
      const wasLocked = doc.locked;
      const version = wasLocked ? `${maj + 1}.0` : `${maj}.${min + 1}`;
      if (content !== undefined) doc.content = content;
      if (wasLocked) {
        doc.locked = false;
        doc.status = "em_analise";
        // As assinaturas da versão anterior deixam de valer para a nova versão:
        // é necessária nova aprovação e nova assinatura.
        doc.signatures.forEach((s) => { s.superseded = true; });
        doc.signatureFlow?.forEach((s) => { s.status = "pendente"; s.signedAt = null; s.signatureId = null; });
      }
      doc.versions.push({ id: uid("v"), version, authorId: employee.id, createdAt: nowIso(), description, status: doc.status, content: doc.content, attachmentIds: doc.attachments.map((a) => a.id) });
      doc.updatedAt = nowIso();
      doc.history.push(historyEntry(employee.id, "versao", `Nova versão ${version}`, description));
      pushAudit(d, "alteracao", "documento", id, `${doc.reference} — versão ${version}`);
    });
  }

  sign(id: string): Signature {
    assertCan("assinaturas.aplicar", "O seu perfil não permite assinar documentos.");
    const { employee } = currentActor();
    let sig!: Signature;
    mutate((d) => {
      const doc = requireDoc(d, id);
      if (doc.signatureFlow?.length) throw new Error("Este documento tem circuito de assinaturas: utilize «Aprovar e Assinar».");
      sig = { id: uid("sig"), signerId: employee.id, position: employee.position, signedAt: nowIso(), validationCode: validationCode(), status: "valida_simulada" };
      doc.signatures.push(sig);
      if (doc.status === "a_aguardar_assinatura") {
        doc.status = "aprovado";
        doc.locked = true;
      }
      doc.updatedAt = nowIso();
      doc.history.push(historyEntry(employee.id, "assinatura", "Assinatura", `Código ${sig.validationCode} — sem validade jurídica`));
      pushAudit(d, "assinatura", "documento", id, `${doc.reference} — assinatura`);
    });
    return sig;
  }

  conclude(id: string, note?: string) {
    const { employee } = currentActor();
    mutate((d) => {
      const doc = requireDoc(d, id);
      if (hasPendingSignatures(doc)) throw new Error("O documento exige assinatura antes de ser concluído.");
      doc.status = "concluido";
      doc.locked = true;
      doc.updatedAt = nowIso();
      doc.history.push(historyEntry(employee.id, "conclusao", "Concluído", note || "Tramitação concluída"));
      closeInbox(d, id);
      pushNotification(d, doc.authorId, "documento_aprovado", "Documento concluído", `${doc.reference} — ${doc.title}`, `/documentos/${id}`);
      pushAudit(d, "alteracao", "documento", id, `${doc.reference} concluído`);
    });
  }

  archive(id: string) {
    assertCan("arquivo.administrar", "O arquivo administrativo é efectuado pelo Secretariado.");
    const { employee } = currentActor();
    mutate((d) => {
      const doc = requireDoc(d, id);
      if (doc.status === "rascunho") throw new Error("Não é possível arquivar um rascunho.");
      doc.status = "arquivado";
      doc.locked = true;
      doc.archivedAt = nowIso();
      doc.updatedAt = nowIso();
      doc.history.push(historyEntry(employee.id, "arquivo", "Arquivado", "Transferido para o Arquivo Digital"));
      closeInbox(d, id);
      pushAudit(d, "arquivamento", "documento", id, `${doc.reference} — ${doc.title}`);
    });
  }

  deleteDraft(id: string) {
    mutate((d) => {
      const doc = requireDoc(d, id);
      if (doc.status !== "rascunho") throw new Error("Apenas rascunhos podem ser eliminados.");
      if (doc.authorId !== currentActor().employee.id) throw new PermissionError("Apenas o autor pode eliminar o rascunho.");
      d.documents = d.documents.filter((x) => x.id !== id);
      d.inbox = d.inbox.filter((i) => i.entityId !== id);
      pushAudit(d, "alteracao", "documento", id, `Rascunho eliminado: ${doc.reference}`);
    });
  }

  registerAccess(id: string, kind: "consulta" | "download" | "acesso_negado") {
    mutate((d) => {
      const doc = d.documents.find((x) => x.id === id);
      const label = doc ? `${doc.reference} — ${doc.title}` : `Documento ${id}`;
      pushAudit(d, kind, "documento", id, label, kind === "acesso_negado" ? "negado" : "sucesso", kind === "acesso_negado" ? "Tentativa de acesso a documento sem autorização." : undefined);
    });
  }
}

export class MockApprovalService implements ApprovalService {
  decide(approvalId: string, decision: "aprovado" | "aprovado_obs" | "rejeitado" | "devolvido", comment: string) {
    assertCan("aprovacoes.decidir", "O seu perfil não permite decidir aprovações.");
    const { employee } = currentActor();
    if ((decision === "rejeitado" || decision === "devolvido") && !comment.trim()) throw new Error("A justificação é obrigatória.");
    mutate((d) => {
      const ap = d.approvals.find((a) => a.id === approvalId) as Approval;
      if (!ap || ap.status !== "pendente") throw new Error("Aprovação já decidida.");
      if (ap.approverId !== employee.id) throw new PermissionError("Apenas o aprovador designado pode decidir. Ninguém decide em nome de outro responsável.");
      const doc = requireDoc(d, ap.documentId);
      if (doc.status === "aguarda_esclarecimento") throw new Error("O documento aguarda esclarecimento: a decisão fica suspensa até à resposta.");
      ap.status = decision;
      ap.decidedAt = nowIso();
      ap.comment = comment;
      const label = `${doc.reference} — ${doc.title}`;
      if ((decision === "aprovado" || decision === "aprovado_obs") && hasPendingSignatures(doc)) {
        // Aprovado, mas ainda falta assinar: segue para o signatário da etapa actual.
        const step = currentSignatureStep(doc);
        const signer = step?.signerId ?? employee.id;
        doc.status = "a_aguardar_assinatura";
        doc.responsibleId = signer;
        doc.history.push(historyEntry(employee.id, "aprovacao", decision === "aprovado" ? "Aprovado" : "Aprovado com observações", `${comment || `Aprovado por ${employee.name}`} · aguarda assinatura`));
        pushInbox(d, { recipientId: signer, senderId: employee.id, entityType: "documento", entityId: doc.id, kind: "aprovacao", deadline: doc.deadline, note: "Aprovado. Solicita-se assinatura." });
        if (signer !== employee.id) pushNotification(d, signer, "aprovacao_solicitada", "Assinatura solicitada", label, `/documentos/${doc.id}`);
        pushNotification(d, ap.requestedById, "documento_aprovado", "Documento aprovado (aguarda assinatura)", label, `/documentos/${doc.id}`);
        pushAudit(d, "aprovacao", "documento", doc.id, label, "sucesso", comment || "Aprovação registada; assinatura pendente.");
      } else if (decision === "aprovado" || decision === "aprovado_obs") {
        doc.status = "aprovado";
        doc.locked = true;
        doc.responsibleId = doc.authorId;
        const last = doc.versions[doc.versions.length - 1];
        const maj = Number((last?.version ?? "1.0").split(".")[0]);
        doc.versions.push({ id: uid("v"), version: `${maj + 1}.0`, authorId: employee.id, createdAt: nowIso(), description: "Aprovação final", status: "aprovado", content: doc.content, attachmentIds: doc.attachments.map((a) => a.id) });
        doc.history.push(historyEntry(employee.id, "aprovacao", decision === "aprovado" ? "Aprovado" : "Aprovado com observações", comment || `Aprovado por ${employee.name}`));
        pushNotification(d, ap.requestedById, "documento_aprovado", "Documento aprovado", label, `/documentos/${doc.id}`);
        if (doc.authorId !== ap.requestedById) pushNotification(d, doc.authorId, "documento_aprovado", "Documento aprovado", label, `/documentos/${doc.id}`);
        pushInbox(d, { recipientId: ap.requestedById, senderId: employee.id, entityType: "documento", entityId: doc.id, kind: "conhecimento", deadline: null, note: "Aprovado. Prosseguir com a execução / conclusão." });
        pushAudit(d, "aprovacao", "documento", doc.id, label, "sucesso", comment || "Aprovação registada.");
      } else if (decision === "rejeitado") {
        doc.status = "rejeitado";
        doc.responsibleId = doc.authorId;
        doc.history.push(historyEntry(employee.id, "rejeicao", "Rejeitado", comment));
        pushNotification(d, ap.requestedById, "documento_devolvido", "Documento rejeitado", label, `/documentos/${doc.id}`);
        pushAudit(d, "rejeicao", "documento", doc.id, label, "sucesso", comment);
      } else {
        doc.status = "devolvido";
        doc.responsibleId = doc.authorId;
        doc.history.push(historyEntry(employee.id, "devolucao", "Devolvido para correcção", comment));
        pushInbox(d, { recipientId: doc.authorId, senderId: employee.id, entityType: "documento", entityId: doc.id, kind: "devolucao", deadline: doc.deadline, note: comment, state: "devolvido" });
        pushNotification(d, doc.authorId, "documento_devolvido", "Documento devolvido", `${doc.reference}: ${comment}`, `/documentos/${doc.id}`);
        pushAudit(d, "devolucao", "documento", doc.id, label, "sucesso", comment);
      }
      doc.updatedAt = nowIso();
      const awaitingMySignature = doc.status === "a_aguardar_assinatura" && doc.responsibleId === employee.id;
      if (!awaitingMySignature) d.inbox.forEach((i) => { if (i.entityId === doc.id && i.recipientId === employee.id && i.state !== "concluido") i.state = "concluido"; });
      if (doc.status !== "a_aguardar_assinatura") d.inbox.forEach((i) => { if (i.entityId === doc.id && i.state === "aguardar_resposta") i.state = "concluido"; });
    });
  }

  forward(approvalId: string, toEmployeeId: string, comment: string) {
    assertCan(["aprovacoes.decidir", "documentos.encaminhar"], "O seu perfil não permite encaminhar aprovações.");
    const { employee } = currentActor();
    mutate((d) => {
      const ap = d.approvals.find((a) => a.id === approvalId);
      if (!ap) return;
      const doc = requireDoc(d, ap.documentId);
      ap.status = "encaminhado";
      ap.decidedAt = nowIso();
      ap.comment = comment;
      ap.forwardedToId = toEmployeeId;
      d.approvals.unshift({ id: uid("ap"), documentId: doc.id, processId: ap.processId, requestedById: employee.id, approverId: toEmployeeId, requestedAt: nowIso(), dueAt: ap.dueAt, status: "pendente", decidedAt: null, comment: "", forwardedToId: null });
      doc.responsibleId = toEmployeeId;
      doc.history.push(historyEntry(employee.id, "encaminhamento", "Aprovação encaminhada", `Para ${employeeName(d, toEmployeeId)}${comment ? ` — ${comment}` : ""}`));
      closeInbox(d, doc.id, employee.id);
      pushInbox(d, { recipientId: toEmployeeId, senderId: employee.id, entityType: "documento", entityId: doc.id, kind: "aprovacao", deadline: ap.dueAt, note: comment || "Solicita-se aprovação." });
      pushNotification(d, toEmployeeId, "aprovacao_solicitada", "Aprovação solicitada", `${doc.reference} — ${doc.title}`, `/documentos/${doc.id}`);
      pushAudit(d, "encaminhamento", "documento", doc.id, `Aprovação encaminhada: ${doc.reference}`);
    });
  }

  issueDispatch(input: Omit<Dispatch, "id" | "reference" | "date" | "authorId" | "position" | "formalizedAt" | "formalizedById">): Dispatch {
    assertCan("despachos.emitir", "O seu perfil não permite emitir despachos.");
    const { employee, user } = currentActor();
    let created!: Dispatch;
    mutate((d) => {
      const dep = d.units.find((u) => u.id === employee.unitId);
      const presidential = user.roleId === "pca";
      created = { ...input, id: uid("desp"), reference: nextReference(d, `${dep?.code ?? "PCA"}/DESP`), date: nowIso(), authorId: employee.id, position: employee.position, formalizedAt: presidential ? null : undefined, formalizedById: null };
      d.dispatches.unshift(created);
      const doc = d.documents.find((x) => x.id === input.documentId);
      if (doc) {
        doc.history.push(historyEntry(employee.id, "despacho", `Despacho ${created.reference}`, input.text));
        closeInbox(d, doc.id, employee.id);
        if (presidential) {
          // Despacho da Presidência: segue para formalização pelo Secretário autorizado.
          const secretaries = d.users.filter((u) => u.active && (u.delegations ?? []).includes("secretario_autorizado")).map((u) => u.employeeId);
          secretaries.forEach((sid) => {
            pushInbox(d, { recipientId: sid, senderId: employee.id, entityType: "documento", entityId: doc.id, kind: "despacho", deadline: null, note: `Formalizar o despacho ${created.reference}.` });
            pushNotification(d, sid, "documento_encaminhado", "Despacho para formalizar", `${created.reference} sobre ${doc.reference}`, `/despachos?id=${created.id}`);
          });
        } else {
          pushInbox(d, { recipientId: input.recipientId, senderId: employee.id, entityType: "documento", entityId: doc.id, kind: "despacho", deadline: null, note: input.text });
          pushNotification(d, input.recipientId, "documento_encaminhado", "Novo despacho", `${created.reference} sobre ${doc.reference}`, `/documentos/${doc.id}`);
        }
      }
      pushAudit(d, "criacao", "documento", input.documentId, `Despacho ${created.reference}`);
    });
    return created;
  }

  formalizeDispatch(id: string, note: string): void {
    assertCan("despachos.formalizar", "Apenas o Secretário autorizado pode formalizar despachos.");
    const { employee } = currentActor();
    mutate((d) => {
      const disp = d.dispatches.find((x) => x.id === id);
      if (!disp) throw new Error("Despacho inexistente.");
      if (disp.formalizedAt) throw new Error("O despacho já foi formalizado.");
      disp.formalizedAt = nowIso();
      disp.formalizedById = employee.id;
      const doc = d.documents.find((x) => x.id === disp.documentId);
      if (doc) {
        doc.history.push(historyEntry(employee.id, "despacho", `Despacho ${disp.reference} formalizado`, note || "Formalizado e comunicado ao destinatário."));
        d.inbox.forEach((i) => { if (i.entityId === doc.id && i.kind === "despacho" && i.recipientId !== disp.recipientId && i.state !== "concluido") i.state = "concluido"; });
        pushInbox(d, { recipientId: disp.recipientId, senderId: employee.id, entityType: "documento", entityId: doc.id, kind: "despacho", deadline: null, note: `Despacho ${disp.reference}: ${disp.text}` });
        pushNotification(d, disp.recipientId, "documento_encaminhado", "Despacho da Presidência", `${disp.reference} sobre ${doc.reference}`, `/documentos/${doc.id}`);
      }
      pushAudit(d, "alteracao", "documento", disp.documentId, `Despacho ${disp.reference} formalizado`);
    });
  }
}
