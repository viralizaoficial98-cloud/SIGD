/* Regras puras do circuito de assinaturas (partilhadas por serviços e páginas). */
import type { Approval, Document, SignatureStep } from "@/types";

/** Etapa pendente actual (a primeira por ordem). */
export function currentSignatureStep(doc: Pick<Document, "signatureFlow">): SignatureStep | null {
  return doc.signatureFlow?.find((s) => s.status === "pendente") ?? null;
}

export function pendingSignatureSteps(doc: Pick<Document, "signatureFlow">): SignatureStep[] {
  return doc.signatureFlow?.filter((s) => s.status === "pendente") ?? [];
}

/** O documento exige assinaturas que ainda não foram efectuadas. */
export function hasPendingSignatures(doc: Pick<Document, "signatureFlow" | "requiresSignature" | "signatures">): boolean {
  if (doc.signatureFlow?.length) return doc.signatureFlow.some((s) => s.status === "pendente");
  return !!doc.requiresSignature && doc.signatures.filter((s) => !s.superseded).length === 0;
}

/** Aprovação pendente atribuída ao funcionário para este documento. */
export function pendingApprovalFor(approvals: Approval[], docId: string, employeeId: string): Approval | null {
  return approvals.find((a) => a.documentId === docId && a.approverId === employeeId && a.status === "pendente") ?? null;
}

/**
 * Pode o funcionário assinar agora?
 * - com circuito: apenas o signatário da etapa actual;
 * - sem circuito: o responsável de um documento "Aguarda assinatura", ou o
 *   aprovador de uma aprovação pendente quando o documento exige assinatura.
 */
export function canSignNow(doc: Document, employeeId: string, approvals: Approval[]): boolean {
  if (["rascunho", "rejeitado", "arquivado", "concluido"].includes(doc.status)) return false;
  const step = currentSignatureStep(doc);
  if (doc.signatureFlow?.length) return !!step && step.signerId === employeeId;
  if (doc.status === "a_aguardar_assinatura") return doc.responsibleId === employeeId;
  return !!doc.requiresSignature && !!pendingApprovalFor(approvals, doc.id, employeeId);
}

/** Área de assinatura por omissão (posição no modelo), por ordem da etapa. */
export function defaultPlacement(index: number, pages = 1) {
  const col = index % 2;
  const row = Math.floor(index / 2);
  return { page: Math.max(1, pages), x: col ? 54 : 8, y: Math.min(86, 70 + row * 12), width: 30 };
}
