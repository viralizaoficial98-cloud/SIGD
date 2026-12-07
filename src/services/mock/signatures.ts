/* Assinaturas — implementação em memória.
   - A imagem da assinatura vive apenas no estado em memória (sem localStorage,
     IndexedDB, base de dados ou serviços externos) e perde-se ao recarregar.
   - Um utilizador só pode utilizar a SUA assinatura.
   - Nenhuma assinatura é aplicada sem confirmação expressa.
   - A imagem não é uma assinatura digital certificada. */
import { canSignNow, currentSignatureStep, pendingApprovalFor } from "@/lib/signatures";
import { uid, validationCode } from "@/lib/utils/random";
import { getData, mutate } from "@/stores/data-store";
import type { ApproveAndSignInput, SignatureService } from "@/services/contracts";
import type { Signature, UserSignature } from "@/types";
import { assertCan, closeInbox, currentActor, employeeName, historyEntry, nowIso, pushAudit, pushInbox, pushNotification } from "./effects";

const MAX_SIGNATURE_BYTES = 1_500_000;

export class SignatureError extends Error {}

export class MockSignatureService implements SignatureService {
  getMine(): UserSignature | null {
    const { employee } = currentActor();
    return getData().userSignatures[employee.id] ?? null;
  }

  saveMine(dataUrl: string, source: UserSignature["source"]): UserSignature {
    const { employee } = currentActor();
    if (!/^data:image\/(png|jpeg|webp|svg\+xml)[;,]/.test(dataUrl)) throw new SignatureError("Formato de imagem não suportado. Utilize PNG, JPEG ou WEBP.");
    if (dataUrl.length > MAX_SIGNATURE_BYTES) throw new SignatureError("A imagem é demasiado grande. Reduza o tamanho e tente novamente.");
    const sig: UserSignature = { employeeId: employee.id, dataUrl, source, updatedAt: nowIso() };
    mutate((d) => {
      const had = !!d.userSignatures[employee.id];
      d.userSignatures[employee.id] = sig;
      pushAudit(d, "alteracao", "sessao", null, had ? "Assinatura pessoal substituída" : "Assinatura pessoal registada", "sucesso", "Imagem mantida apenas em memória.");
    });
    return sig;
  }

  removeMine() {
    const { employee } = currentActor();
    mutate((d) => {
      delete d.userSignatures[employee.id];
      pushAudit(d, "alteracao", "sessao", null, "Assinatura pessoal removida");
    });
  }

  setFlow(documentId: string, steps: { label: string; signerId: string }[]) {
    assertCan(["documentos.elaborar", "documentos.registar"], "O seu perfil não permite definir signatários.");
    const { employee } = currentActor();
    if (!steps.length) throw new SignatureError("Indique pelo menos um signatário.");
    mutate((d) => {
      const doc = d.documents.find((x) => x.id === documentId);
      if (!doc) throw new SignatureError("Documento inexistente.");
      if (doc.locked) throw new SignatureError("Documento assinado: crie uma nova versão para alterar os signatários.");
      doc.requiresSignature = true;
      doc.signatureFlow = steps.map((s, i) => ({ id: uid("st") + i, label: s.label, signerId: s.signerId, status: "pendente", signedAt: null, signatureId: null }));
      if (doc.status === "aprovado") {
        doc.status = "a_aguardar_assinatura";
        doc.responsibleId = steps[0].signerId;
        pushInbox(d, { recipientId: steps[0].signerId, senderId: employee.id, entityType: "documento", entityId: doc.id, kind: "aprovacao", deadline: doc.deadline, note: "Solicita-se assinatura." });
      }
      doc.updatedAt = nowIso();
      doc.history.push(historyEntry(employee.id, "edicao", "Circuito de assinaturas definido", steps.map((s) => `${s.label}: ${employeeName(d, s.signerId)}`).join(" · ")));
    });
  }

  approveAndSign(documentId: string, input: ApproveAndSignInput): Signature {
    assertCan("assinaturas.aplicar", "O seu perfil não permite assinar documentos.");
    const { employee } = currentActor();
    if (!input.confirmed) throw new SignatureError("Confirme expressamente a assinatura antes de continuar.");
    if (input.signatureOwnerId !== employee.id) throw new SignatureError("Não é permitido utilizar a assinatura de outro utilizador.");
    let created!: Signature;
    mutate((d) => {
      const own = d.userSignatures[employee.id];
      if (!own) throw new SignatureError("Registe primeiro a sua assinatura.");
      const doc = d.documents.find((x) => x.id === documentId);
      if (!doc) throw new SignatureError("Documento inexistente.");
      if (doc.status === "aguarda_esclarecimento") throw new SignatureError("O documento aguarda esclarecimento: a assinatura fica suspensa até à resposta.");
      if (!canSignNow(doc, employee.id, d.approvals)) throw new SignatureError("Não é o signatário desta etapa.");
      const now = nowIso();
      const label = `${doc.reference} — ${doc.title}`;

      // 1) Aprovação (quando existe uma aprovação pendente para o signatário).
      const ap = (input.approvalId && d.approvals.find((a) => a.id === input.approvalId && a.status === "pendente" && a.approverId === employee.id)) || pendingApprovalFor(d.approvals, doc.id, employee.id);
      if (ap) {
        ap.status = "aprovado";
        ap.decidedAt = now;
        ap.comment = input.comment ?? "";
        doc.history.push(historyEntry(employee.id, "aprovacao", "Aprovado", input.comment || `Aprovado por ${employee.name}`));
        pushNotification(d, ap.requestedById, "documento_aprovado", "Documento aprovado e assinado", label, `/documentos/${doc.id}`);
        pushAudit(d, "aprovacao", "documento", doc.id, label, "sucesso", input.comment || "Aprovação registada.");
      }

      // 2) Assinatura da etapa actual.
      const version = doc.versions[doc.versions.length - 1]?.version ?? "1.0";
      const step = currentSignatureStep(doc);
      created = {
        id: uid("sig"), signerId: employee.id, position: employee.position, unitId: employee.unitId, signedAt: now,
        validationCode: validationCode(), status: "valida_simulada", imageDataUrl: own.dataUrl, version,
        stepLabel: step?.label ?? "Assinado por", placement: input.placement ?? null, comment: input.comment?.trim() || undefined,
      };
      doc.signatures.push(created);
      if (step) {
        step.status = "assinado";
        step.signedAt = now;
        step.signatureId = created.id;
      }
      doc.history.push(historyEntry(employee.id, "assinatura", ap ? "Aprovado e assinado" : "Assinado", `${created.stepLabel} ${employee.name} · versão ${version} · sem validade jurídica${input.comment ? ` — ${input.comment}` : ""}`));

      // 3) Próxima etapa ou conclusão do circuito.
      const next = currentSignatureStep(doc);
      closeInbox(d, doc.id, employee.id);
      if (next) {
        doc.status = "a_aguardar_assinatura";
        doc.responsibleId = next.signerId;
        pushInbox(d, { recipientId: next.signerId, senderId: employee.id, entityType: "documento", entityId: doc.id, kind: "aprovacao", deadline: doc.deadline, note: `Solicita-se assinatura (${next.label.toLowerCase()}).` });
        pushNotification(d, next.signerId, "aprovacao_solicitada", "Assinatura solicitada", label, `/documentos/${doc.id}`);
      } else {
        doc.status = "assinado";
        doc.locked = true;
        doc.responsibleId = doc.authorId;
        const maj = Number(version.split(".")[0]) || 1;
        doc.versions.push({ id: uid("v"), version: `${maj + 1}.0`, authorId: employee.id, createdAt: now, description: "Versão assinada (bloqueada para edição)", status: "assinado", content: doc.content, attachmentIds: doc.attachments.map((a) => a.id) });
        pushNotification(d, doc.authorId, "documento_aprovado", "Documento assinado", label, `/documentos/${doc.id}`);
        if (doc.authorId !== employee.id) pushInbox(d, { recipientId: doc.authorId, senderId: employee.id, entityType: "documento", entityId: doc.id, kind: "conhecimento", deadline: null, note: "Documento assinado. Pode encaminhar ou arquivar." });
      }
      d.inbox.forEach((i) => { if (i.entityId === doc.id && i.state === "aguardar_resposta" && !next) i.state = "concluido"; });
      doc.updatedAt = now;
      pushAudit(d, "assinatura", "documento", doc.id, `${label} — ${created.stepLabel}`, "sucesso", "Imagem de assinatura aplicada (sem validade jurídica).");
    });
    return created;
  }
}
