import { beforeEach, describe, expect, it } from "vitest";
import { services } from "@/services";
import { getData, useData } from "@/stores/data-store";
import { useSession } from "@/stores/session-store";
import type { NewDocumentInput } from "./contracts";

const as = (userId: string) => useSession.setState({ userId });
const input = (over: Partial<NewDocumentInput> = {}): NewDocumentInput => ({
  typeId: "memorando", title: "Memorando para circuito de assinaturas", subject: "Teste", description: "", unitId: "rh", recipient: "PCA", category: "Recursos Humanos", keywords: [],
  priority: "normal", confidentiality: 2, deadline: null, responsibleId: "emp-rh", processId: null, content: "<p>Conteúdo fictício.</p>", attachments: [], ...over,
});
const doc = (id: string) => getData().documents.find((d) => d.id === id)!;
const pendingApproval = (id: string) => getData().approvals.find((a) => a.documentId === id && a.status === "pendente");

/** Documento com aprovação pendente (Adm. AF) e circuito: Aprovado por (AF) → Autorizado por (PCA). */
function setup() {
  as("u-chefe-rh");
  const d = services.documents.create(input(), "aprovacao", "emp-adm-af");
  services.signatures.setFlow(d.id, [{ label: "Aprovado por", signerId: "emp-adm-af" }, { label: "Autorizado por", signerId: "emp-pca" }]);
  return d.id;
}

beforeEach(() => {
  useData.getState().reset();
});

describe("assinaturas (memória do navegador)", () => {
  it("a semente inclui assinaturas fictícias apenas como imagens geradas", () => {
    const sigs = Object.values(getData().userSignatures);
    expect(sigs.length).toBeGreaterThan(0);
    for (const s of sigs) expect(s.dataUrl.startsWith("data:image/svg+xml")).toBe(true);
  });

  it("exige confirmação expressa antes de assinar", () => {
    const id = setup();
    as("u-adm-af");
    expect(() => services.signatures.approveAndSign(id, { approvalId: pendingApproval(id)!.id, signatureOwnerId: "emp-adm-af", confirmed: false })).toThrow(/Confirme/);
    expect(doc(id).signatures.length).toBe(0);
  });

  it("não permite utilizar a assinatura de outro utilizador", () => {
    const id = setup();
    as("u-adm-af");
    expect(() => services.signatures.approveAndSign(id, { approvalId: pendingApproval(id)!.id, signatureOwnerId: "emp-pca", confirmed: true })).toThrow(/outro utilizador/);
  });

  it("só o signatário da etapa actual pode assinar", () => {
    const id = setup();
    as("u-pca");
    expect(() => services.signatures.approveAndSign(id, { signatureOwnerId: "emp-pca", confirmed: true })).toThrow();
  });

  it("circuito com vários signatários: aprova, encaminha e bloqueia a versão assinada", () => {
    const id = setup();
    as("u-adm-af");
    services.signatures.approveAndSign(id, { approvalId: pendingApproval(id)!.id, signatureOwnerId: "emp-adm-af", confirmed: true, comment: "Aprovado." });
    let d = doc(id);
    expect(d.status).toBe("a_aguardar_assinatura");
    expect(d.responsibleId).toBe("emp-pca");
    expect(d.signatureFlow![0].status).toBe("assinado");
    expect(d.signatures[0].imageDataUrl).toBeTruthy();
    expect(getData().inbox.some((i) => i.recipientId === "emp-pca" && i.entityId === id)).toBe(true);

    as("u-pca");
    expect(() => services.documents.conclude(id)).toThrow(/exige assinatura/);
    services.signatures.approveAndSign(id, { signatureOwnerId: "emp-pca", confirmed: true, placement: { page: 1, x: 60, y: 80, width: 30 } });
    d = doc(id);
    expect(d.status).toBe("assinado");
    expect(d.locked).toBe(true);
    expect(d.signatures.map((s) => s.stepLabel)).toEqual(["Aprovado por", "Autorizado por"]);
    expect(d.signatures[1].placement?.x).toBe(60);
  });

  it("um documento assinado não pode ser alterado directamente", () => {
    const id = setup();
    as("u-adm-af");
    services.signatures.approveAndSign(id, { approvalId: pendingApproval(id)!.id, signatureOwnerId: "emp-adm-af", confirmed: true });
    as("u-pca");
    services.signatures.approveAndSign(id, { signatureOwnerId: "emp-pca", confirmed: true });
    as("u-chefe-rh");
    const before = JSON.stringify(doc(id));
    expect(() => services.documents.update(id, { title: "Título alterado" })).toThrow();
    expect(() => services.documents.rename(id, "Outro título")).toThrow();
    expect(() => services.documents.addAttachments(id, [])).toThrow(/assinado/);
    expect(() => services.documents.removeAttachment(id, "x")).toThrow();
    expect(() => services.signatures.setFlow(id, [{ label: "Aprovado por", signerId: "emp-pca" }])).toThrow(/assinado/);
    as("u-pca");
    expect(() => services.signatures.approveAndSign(id, { signatureOwnerId: "emp-pca", confirmed: true })).toThrow();
    expect(() => services.documents.addAttachments(id, [])).toThrow();
    expect(JSON.stringify(doc(id))).toBe(before);
  });

  it("uma nova versão invalida as assinaturas e reinicia o circuito", () => {
    const id = setup();
    as("u-adm-af");
    services.signatures.approveAndSign(id, { approvalId: pendingApproval(id)!.id, signatureOwnerId: "emp-adm-af", confirmed: true });
    as("u-pca");
    services.signatures.approveAndSign(id, { signatureOwnerId: "emp-pca", confirmed: true });
    expect(doc(id).locked).toBe(true);
    as("u-chefe-rh");
    services.documents.newVersion(id, "Correcção do texto");
    const d = doc(id);
    expect(d.signatures.every((s) => s.superseded)).toBe(true);
    expect(d.signatureFlow!.every((s) => s.status === "pendente")).toBe(true);
  });

  it("a assinatura pessoal pode ser registada, substituída e removida", () => {
    as("u-func-ops");
    const me = getData().users.find((u) => u.id === "u-func-ops")!.employeeId;
    expect(services.signatures.getMine()).toBeNull();
    services.signatures.saveMine("data:image/png;base64,iVBORw0KGgo=", "desenhada");
    expect(getData().userSignatures[me].source).toBe("desenhada");
    expect(() => services.signatures.saveMine("data:text/plain,abc", "carregada")).toThrow(/Formato/);
    services.signatures.removeMine();
    expect(getData().userSignatures[me]).toBeUndefined();
  });
});
