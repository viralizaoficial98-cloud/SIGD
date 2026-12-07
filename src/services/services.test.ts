import { beforeEach, describe, expect, it } from "vitest";
import { services } from "@/services";
import { getData, useData } from "@/stores/data-store";
import { useSession } from "@/stores/session-store";
import type { NewDocumentInput } from "./contracts";

const as = (userId: string) => useSession.setState({ userId });
const input = (over: Partial<NewDocumentInput> = {}): NewDocumentInput => ({
  typeId: "memorando", title: "Memorando de teste automatizado", subject: "Teste", description: "", unitId: "rh", recipient: "PCA", category: "Recursos Humanos", keywords: ["teste"],
  priority: "normal", confidentiality: 2, deadline: null, responsibleId: "emp-rh", processId: null, content: "<p>Conteúdo fictício.</p>", attachments: [], ...over,
});

beforeEach(() => {
  useData.getState().reset();
  as("u-chefe-rh");
});

describe("serviços simulados (estado em memória)", () => {
  it("cria um documento com referência sequencial e regista auditoria", () => {
    const before = getData().auditLogs.length;
    const a = services.documents.create(input(), "registar");
    const b = services.documents.create(input(), "registar");
    expect(a.reference).toMatch(/^RH\/MEM\/\d{4}\/\d+$/);
    expect(a.reference).not.toBe(b.reference);
    expect(a.status).toBe("registado");
    expect(getData().auditLogs.length).toBeGreaterThan(before);
  });

  it("circuito de aprovação: pedido → decisão do aprovador", () => {
    const doc = services.documents.create(input(), "aprovacao", "emp-adm-af");
    const ap = getData().approvals.find((x) => x.documentId === doc.id && x.status === "pendente");
    expect(ap).toBeDefined();
    expect(getData().inbox.some((i) => i.recipientId === "emp-adm-af" && i.entityId === doc.id)).toBe(true);
    as("u-adm-af");
    services.approvals.decide(ap!.id, "aprovado", "Aprovado para efeitos de teste.");
    expect(getData().documents.find((d) => d.id === doc.id)!.status).toBe("aprovado");
    expect(() => services.approvals.decide(ap!.id, "rejeitado", "Tarde demais")).toThrow();
  });

  it("devolução para correcção altera o estado", () => {
    const doc = services.documents.create(input(), "aprovacao", "emp-adm-af");
    const ap = getData().approvals.find((x) => x.documentId === doc.id)!;
    as("u-adm-af");
    services.approvals.decide(ap.id, "devolvido", "Rever o ponto 2.");
    expect(getData().documents.find((d) => d.id === doc.id)!.status).toBe("devolvido");
  });

  it("assinatura simulada fica registada no documento", () => {
    const doc = services.documents.create(input(), "registar");
    const sig = services.documents.sign(doc.id);
    expect(sig.signerId).toBe("emp-rh");
    expect(getData().documents.find((d) => d.id === doc.id)!.signatures).toHaveLength(1);
  });

  it("rascunhos podem ser eliminados", () => {
    const doc = services.documents.create(input(), "rascunho");
    services.documents.deleteDraft(doc.id);
    expect(getData().documents.some((d) => d.id === doc.id)).toBe(false);
  });

  it("processo avança etapa a etapa até à conclusão", () => {
    as("u-chefe-rh");
    const wf = getData().workflows.find((w) => w.active)!;
    const p = services.processes.create({ workflowId: wf.id, subject: "Processo de teste", originUnitId: "rh", priority: "normal", confidentiality: 2, deadline: null, documentIds: [], estimatedValue: null, note: "" });
    expect(p.status).not.toBe("concluido");
    for (let i = 0; i < 30; i++) {
      const cur = getData().processes.find((x) => x.id === p.id)!;
      if (["concluido", "arquivado"].includes(cur.status)) break;
      services.processes.advance(p.id, "Etapa cumprida.");
    }
    expect(["concluido", "arquivado"]).toContain(getData().processes.find((x) => x.id === p.id)!.status);
  });

  it("registo de correspondência gera um único registo com documento associado", () => {
    as("u-secretariado");
    const before = getData().registries.length;
    const r = services.registry.register({
      nature: "correspondencia_recebida", sender: "Entidade Fictícia, Lda.", recipient: "ALFA 5, S.A.", entity: "Entidade Fictícia, Lda.", subject: "Pedido de informação", summary: "Teste",
      channel: "Correio físico", typeId: "oficio", externalReference: null, documentDate: new Date().toISOString(), unitId: "rh", responsibleId: "emp-rh", priority: "normal",
      confidentiality: 1, deadline: null, notes: "", mainFile: null, attachments: [], forward: true,
    });
    expect(r.registry.protocolNumber).toMatch(/^PROTO\/ENT\//);
    expect(getData().registries.length).toBe(before + 1);
    expect(r.document.registryId).toBe(r.registry.id);
    expect(r.registry.status).toBe("em_tratamento");
  });

  it("não permite mover uma unidade para dentro de si própria", () => {
    as("u-admin-sis");
    const child = getData().units.find((u) => u.parentId === "rh")!;
    expect(() => services.departments.move("rh", child.id)).toThrow();
  });

  it("reiniciar a demonstração repõe os dados", () => {
    const n = getData().documents.length;
    services.documents.create(input(), "registar");
    expect(getData().documents.length).toBe(n + 1);
    useData.getState().reset();
    expect(getData().documents.length).toBe(n);
  });
});
