/* Circuitos de assinaturas múltiplas na semente (dados fictícios). */
import type { Approval, Document, Employee, Signature, SignatureStep, UserSignature } from "@/types";
import { fictitiousSignature } from "./fictitious";

/** Utilizadores com assinatura (fictícia) já registada no perfil. */
export const SEEDED_SIGNATURE_OWNERS = ["emp-pca", "emp-adm-af", "emp-adm-ao", "emp-rh"];

export function seedUserSignatures(now: Date): Record<string, UserSignature> {
  const out: Record<string, UserSignature> = {};
  SEEDED_SIGNATURE_OWNERS.forEach((id, i) => {
    out[id] = { employeeId: id, dataUrl: fictitiousSignature(`perfil-${id}`), source: i % 2 ? "carregada" : "desenhada", updatedAt: new Date(now.getTime() - (20 + i * 3) * 86400000).toISOString() };
  });
  return out;
}

const DEFAULT_LABELS = ["Elaborado por", "Verificado por", "Aprovado por", "Autorizado por"];

interface StepDef { label?: string; signerId: string; signedDaysAgo?: number }

/** Cria o circuito de assinaturas, gerando as assinaturas já efectuadas. */
export function buildSignatureFlow(doc: Document, defs: StepDef[], emp: Map<string, Employee>, now: Date, profileSignatures: Record<string, UserSignature>) {
  const version = doc.versions[doc.versions.length - 1]?.version ?? "1.0";
  const steps: SignatureStep[] = [];
  const sigs: Signature[] = [];
  defs.forEach((def, i) => {
    const signer = emp.get(def.signerId);
    const label = def.label ?? DEFAULT_LABELS[i] ?? "Assinado por";
    const stepId = `${doc.id}-st${i + 1}`;
    if (def.signedDaysAgo !== undefined && signer) {
      const signedAt = new Date(now.getTime() - def.signedDaysAgo * 86400000 - (i + 1) * 3600000 * 2.3).toISOString();
      const sigId = `${doc.id}-sig${i + 1}`;
      sigs.push({
        id: sigId, signerId: signer.id, position: signer.position, unitId: signer.unitId, signedAt,
        validationCode: `AS-${(doc.id.length * 7919 + i * 104729).toString(36).toUpperCase().padStart(6, "0").slice(-6)}`,
        status: "valida_simulada",
        imageDataUrl: profileSignatures[signer.id]?.dataUrl ?? fictitiousSignature(`doc-${signer.id}`),
        version, stepLabel: label, placement: null,
      });
      steps.push({ id: stepId, label, signerId: signer.id, status: "assinado", signedAt, signatureId: sigId });
    } else {
      steps.push({ id: stepId, label, signerId: def.signerId, status: "pendente", signedAt: null, signatureId: null });
    }
  });
  doc.requiresSignature = true;
  doc.signatureFlow = steps;
  doc.signatures = [...doc.signatures.filter((s) => !s.id.startsWith(doc.id + "-sig")), ...sigs];
  return steps;
}

/** Aplica circuitos de assinatura a alguns documentos da semente. */
export function applySeedSignatureFlows(documents: Document[], approvals: Approval[], employees: Employee[], now: Date, profileSignatures: Record<string, UserSignature>) {
  const emp = new Map(employees.map((e) => [e.id, e]));
  const used = new Set<string>();
  const pendingFor = (approverId: string) => {
    const a = approvals.find((x) => x.approverId === approverId && x.status === "pendente" && !used.has(x.documentId));
    const d = a && documents.find((x) => x.id === a.documentId);
    if (d) used.add(d.id);
    return d;
  };
  const author = (d: Document) => (d.authorId === "emp-pca" ? "emp-sec" : d.authorId);

  // 1) PCA: autorização final com três assinaturas já efectuadas.
  const d1 = pendingFor("emp-pca");
  if (d1) buildSignatureFlow(d1, [{ signerId: author(d1), signedDaysAgo: 4 }, { signerId: "emp-adm-af", signedDaysAgo: 2 }, { signerId: "emp-pca", label: "Autorizado por" }], emp, now, profileSignatures);

  // 2) Administradora AF: aprova e assina; depois segue para o PCA.
  const d2 = pendingFor("emp-adm-af");
  if (d2) buildSignatureFlow(d2, [{ signerId: author(d2), signedDaysAgo: 3 }, { signerId: "emp-adm-af", label: "Aprovado por" }, { signerId: "emp-pca", label: "Autorizado por" }], emp, now, profileSignatures);

  // 3) Chefe do Departamento Operativo (sem assinatura registada): configura no próprio modal.
  const d3 = pendingFor("emp-ops");
  if (d3) buildSignatureFlow(d3, [{ signerId: author(d3), signedDaysAgo: 1 }, { signerId: "emp-ops", label: "Verificado por" }], emp, now, profileSignatures);

  // 4) Chefe de RH: aprova e assina.
  const d4 = pendingFor("emp-rh");
  if (d4) buildSignatureFlow(d4, [{ signerId: author(d4), signedDaysAgo: 2 }, { signerId: "emp-rh", label: "Aprovado por" }], emp, now, profileSignatures);

  // 5) Administrador AO: um documento a aguardar apenas assinatura.
  const d5 = pendingFor("emp-adm-ao");
  if (d5) buildSignatureFlow(d5, [{ signerId: author(d5), signedDaysAgo: 5 }, { signerId: "emp-adm-ao", label: "Aprovado por" }], emp, now, profileSignatures);

  // 6) Documento totalmente assinado (bloqueado).
  const d6 = documents.find((d) => d.status === "aprovado" && d.authorId !== "emp-adm-af" && !used.has(d.id) && d.confidentiality <= 3);
  if (d6) {
    buildSignatureFlow(d6, [{ signerId: author(d6), signedDaysAgo: 9 }, { signerId: "emp-adm-af", label: "Aprovado por", signedDaysAgo: 7 }], emp, now, profileSignatures);
    d6.status = "assinado";
    d6.locked = true;
  }
}
