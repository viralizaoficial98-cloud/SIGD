/* Cenários funcionais (§16) verificados ao nível dos serviços: as regras são aplicadas
   nos serviços e não apenas na interface. */
import { beforeEach, describe, expect, it } from "vitest";
import { services } from "@/services";
import { getData, useData } from "@/stores/data-store";
import { useSession } from "@/stores/session-store";
import type { RegisterInput } from "./contracts";

const as = (userId: string) => useSession.setState({ userId });
const doc = (id: string) => getData().documents.find((d) => d.id === id)!;
const registerInput = (over: Partial<RegisterInput> = {}): RegisterInput => ({
  nature: "correspondencia_recebida", sender: "Entidade Fictícia, Lda.", recipient: "ALFA 5, S.A.", entity: "Entidade Fictícia, Lda.", subject: "Pedido de informação de teste", summary: "Teste",
  channel: "Correio físico", typeId: "oficio", externalReference: null, documentDate: new Date().toISOString(), unitId: "ops", responsibleId: "emp-ops", priority: "normal",
  confidentiality: 1, deadline: null, notes: "", mainFile: null, attachments: [], forward: true, ...over,
});

beforeEach(() => {
  useData.getState().reset();
  as("u-pca");
});

describe("PCA: perfil executivo", () => {
  it("não pode criar, registar, configurar nem arquivar (bloqueio nos serviços)", () => {
    expect(() => services.documents.create({ typeId: "memorando", title: "Teste do PCA", subject: "x", description: "", unitId: "pca", recipient: "x", category: "Institucional", keywords: [], priority: "normal", confidentiality: 1, deadline: null, responsibleId: "emp-pca", processId: null, content: "<p>x</p>", attachments: [] }, "registar")).toThrow();
    expect(() => services.registry.register(registerInput())).toThrow();
    expect(() => services.administration.setUserDelegations("u-func-ops", ["secretario_autorizado"])).toThrow();
    expect(() => services.documents.archive("doc-circuito-rh")).toThrow();
    const wf = getData().workflows[0];
    expect(() => services.processes.create({ workflowId: wf.id, subject: "Processo do PCA", originUnitId: "pca", priority: "normal", confidentiality: 1, deadline: null, documentIds: [], estimatedValue: null, note: "" })).toThrow();
  });

  it("aprova e assina o documento do circuito completo, que fica bloqueado", () => {
    const ap = getData().approvals.find((a) => a.id === "ap-fluxo-a")!;
    services.signatures.approveAndSign("doc-fluxo-a", { approvalId: ap.id, signatureOwnerId: "emp-pca", confirmed: true, comment: "Autorizo." });
    const d = doc("doc-fluxo-a");
    expect(["assinado", "aprovado"]).toContain(d.status);
    expect(d.signatureFlow?.every((s) => s.status === "assinado")).toBe(true);
    expect(d.locked).toBe(true);
    as("u-chefe-ops");
    expect(() => services.documents.update("doc-fluxo-a", { title: "Alteração indevida" })).toThrow();
  });

  it("ninguém assina em nome de outro", () => {
    as("u-adm-ao");
    const ap = getData().approvals.find((a) => a.id === "ap-fluxo-a")!;
    expect(() => services.signatures.approveAndSign("doc-fluxo-a", { approvalId: ap.id, signatureOwnerId: "emp-pca", confirmed: true })).toThrow();
  });
});

describe("Protocolo e Correspondências", () => {
  it("o Secretário autorizado regista e encaminha; o documento e o registo são uma só comunicação", () => {
    as("u-secretariado");
    const { registry, document } = services.registry.register(registerInput());
    expect(document.registryId).toBe(registry.id);
    expect(getData().inbox.some((i) => i.recipientId === "emp-ops" && i.entityId === document.id)).toBe(true);
    expect(getData().documents.filter((d) => d.registryId === registry.id)).toHaveLength(1);
  });

  it("outros perfis não registam (assistente do Secretariado, chefe, GAT)", () => {
    for (const u of ["u-sec-ass", "u-chefe-ops", "u-admin-sis", "u-func-ops", "u-pca"]) {
      as(u);
      expect(() => services.registry.register(registerInput()), u).toThrow();
    }
  });

  it("apenas o responsável confirma a recepção", () => {
    as("u-chefe-rh");
    expect(() => services.registry.confirmReceipt("cor-fluxo-a")).toThrow();
  });
});

describe("Esclarecimentos", () => {
  it("ciclo completo: pedido → aguarda esclarecimento → resposta → retoma o estado", () => {
    // Responde ao pedido semeado
    as("u-chefe-fin");
    const req = getData().clarifications.find((c) => c.documentId === "doc-fluxo-c" && c.status === "pendente")!;
    services.clarifications.answer(req.id, "Verba proveniente da rubrica de contingência; impacto de 0,4% no orçamento anual.");
    expect(doc("doc-fluxo-c").status).toBe("a_aguardar_aprovacao");
    // Novo pedido do PCA
    as("u-pca");
    services.clarifications.request("doc-fluxo-c", { responsibleId: "emp-adm-af", question: "Confirme a validação da verba pela Administração.", deadline: null });
    expect(doc("doc-fluxo-c").status).toBe("aguarda_esclarecimento");
    const ap = getData().approvals.find((a) => a.id === "ap-fluxo-c")!;
    expect(() => services.approvals.decide(ap.id, "aprovado", "Aprovado")).toThrow();
  });

  it("só o responsável indicado responde", () => {
    as("u-chefe-rh");
    const req = getData().clarifications.find((c) => c.documentId === "doc-fluxo-c")!;
    expect(() => services.clarifications.answer(req.id, "Resposta indevida de terceiro.")).toThrow();
  });
});

describe("Despachos", () => {
  it("despacho do PCA segue para formalização pelo Secretário autorizado", () => {
    as("u-chefe-rh");
    expect(() => services.approvals.formalizeDispatch("desp-fluxo-d", "")).toThrow();
    as("u-secretariado");
    services.approvals.formalizeDispatch("desp-fluxo-d", "Comunicado ao CENFORSEG.");
    expect(getData().dispatches.find((d) => d.id === "desp-fluxo-d")!.formalizedById).toBe("emp-sec");
    expect(getData().inbox.some((i) => i.recipientId === "emp-cenf" && i.entityId === "doc-fluxo-d" && i.kind === "despacho")).toBe(true);
  });
});

describe("Mensagens e chamadas", () => {
  it("envio e resposta numa conversa contextual, com leitura", () => {
    as("u-chefe-ops");
    const conv = services.messages.openConversation("emp-adm-ao", { documentId: "doc-fluxo-a" });
    expect(conv.documentId).toBe("doc-fluxo-a");
    const m = services.messages.send(conv.id, "Pode confirmar o número de vigilantes?");
    as("u-adm-ao");
    services.messages.markRead(conv.id);
    expect(getData().messages.find((x) => x.id === m.id)!.readBy["emp-adm-ao"]).toBeTruthy();
    const r = services.messages.send(conv.id, "Confirmo: 12 vigilantes.", { replyToId: m.id });
    expect(r.replyToId).toBe(m.id);
  });

  it("estados da chamada: a chamar → em curso → terminada, com registo", () => {
    as("u-chefe-ops");
    const conv = services.messages.openConversation("emp-adm-ao");
    const call = services.calls.start(conv.id, "voz");
    expect(getData().activeCall?.state).toBe("a_chamar");
    expect(() => services.calls.accept(call.id)).toThrow(); // só o destinatário atende
    as("u-adm-ao");
    services.calls.accept(call.id);
    expect(getData().activeCall?.state).toBe("em_curso");
    services.calls.end(call.id);
    expect(getData().activeCall).toBeNull();
    expect(getData().calls.some((c) => c.conversationId === conv.id && c.status === "atendida")).toBe(true);
  });

  it("chamada recusada fica registada", () => {
    as("u-chefe-ops");
    const conv = services.messages.openConversation("emp-adm-ao");
    const call = services.calls.start(conv.id, "video");
    as("u-adm-ao");
    services.calls.decline(call.id);
    expect(getData().calls.some((c) => c.id === call.id || (c.conversationId === conv.id && c.status === "recusada"))).toBe(true);
  });
});

describe("Delegações", () => {
  it("a administração da plataforma atribui delegações, mas não confere poderes de aprovação", () => {
    as("u-admin-sis");
    services.administration.setUserDelegations("u-sec-ass", ["secretario_autorizado"]);
    expect(getData().users.find((u) => u.id === "u-sec-ass")!.delegations).toContain("secretario_autorizado");
    const ap = getData().approvals.find((a) => a.id === "ap-fluxo-a")!;
    expect(() => services.approvals.decide(ap.id, "aprovado", "Tentativa indevida")).toThrow();
  });

  it("delegações só são atribuíveis a unidades autorizadas", () => {
    as("u-admin-sis");
    expect(() => services.administration.setUserDelegations("u-func-ops", ["secretario_autorizado"])).toThrow();
  });
});
