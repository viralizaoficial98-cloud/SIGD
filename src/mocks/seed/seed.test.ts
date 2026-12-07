import { describe, expect, it } from "vitest";
import { createSeed, DEMO_USERS_DEF, SALARY_DOC_ID } from "./index";
import { FIN_TECH_EMPLOYEE_ID, QUICK_ACCESS } from "@/config/roles";

const NOW = new Date("2026-12-02T10:00:00Z");

describe("semente de dados de demonstração", () => {
  const s = createSeed(NOW);

  it("gera os volumes esperados", () => {
    expect(s.employees).toHaveLength(100);
    expect(s.documents).toHaveLength(321);
    expect(s.processes).toHaveLength(80);
    expect(s.registries).toHaveLength(63);
    expect(s.contracts).toHaveLength(25);
    expect(s.tasks.length).toBeGreaterThanOrEqual(40);
    expect(s.meetings).toHaveLength(12);
    expect(s.notifications.length).toBeGreaterThanOrEqual(50);
    expect(s.auditLogs).toHaveLength(100);
    expect(s.workflows).toHaveLength(8);
    expect(s.templates).toHaveLength(15);
  });

  it("é determinística", () => {
    const b = createSeed(NOW);
    expect(b.documents.map((d) => d.reference)).toEqual(s.documents.map((d) => d.reference));
  });

  it("mantém integridade referencial", () => {
    const emp = new Set(s.employees.map((e) => e.id));
    const units = new Set(s.units.map((u) => u.id));
    const docs = new Set(s.documents.map((d) => d.id));
    s.employees.forEach((e) => expect(units.has(e.unitId)).toBe(true));
    s.documents.forEach((d) => {
      expect(emp.has(d.authorId)).toBe(true);
      expect(emp.has(d.responsibleId)).toBe(true);
      expect(units.has(d.unitId)).toBe(true);
    });
    s.processes.forEach((p) => {
      expect(p.documentIds.length).toBeGreaterThan(0);
      p.documentIds.forEach((id) => expect(docs.has(id)).toBe(true));
      p.steps.forEach((st) => st.assigneeId && expect(emp.has(st.assigneeId)).toBe(true));
    });
    s.approvals.forEach((a) => expect(docs.has(a.documentId)).toBe(true));
    DEMO_USERS_DEF.forEach((u) => expect(emp.has(u.employeeId)).toBe(true));
  });

  it("gera referências únicas", () => {
    const refs = s.documents.map((d) => d.reference);
    expect(new Set(refs).size).toBe(refs.length);
    expect(refs).toContain("PCA/DESP/2026/000021");
    expect(refs).toContain("RH/MEM/2026/000080");
    expect(refs).toContain("FIN/REL/2026/000143");
  });

  it("prepara aprovações pendentes para o PCA e o documento salarial", () => {
    expect(s.approvals.filter((a) => a.approverId === "emp-pca" && a.status === "pendente").length).toBeGreaterThanOrEqual(8);
    expect(s.documents.find((d) => d.id === SALARY_DOC_ID)?.category).toBe("Processamento Salarial");
  });

  it("todas as unidades têm responsável", () => {
    s.units.forEach((u) => expect(u.headId, u.id).not.toBeNull());
  });
});

describe("integridade da caixa de entrada", () => {
  it("todos os itens apontam para documentos ou processos existentes", () => {
    const d = createSeed();
    const docs = new Set(d.documents.map((x) => x.id));
    const procs = new Set(d.processes.map((x) => x.id));
    for (const i of d.inbox) {
      if (i.entityType === "documento") expect(docs.has(i.entityId), i.id).toBe(true);
      else expect(procs.has(i.entityId), i.id).toBe(true);
    }
  });

  it("os documentos referidos por processos existem", () => {
    const d = createSeed();
    const docs = new Set(d.documents.map((x) => x.id));
    for (const p of d.processes) for (const id of p.documentIds) expect(docs.has(id), `${p.id} → ${id}`).toBe(true);
  });
});

describe("circuitos de referência", () => {
  const d = createSeed(NOW);
  const doc = (id: string) => d.documents.find((x) => x.id === id)!;

  it("circuito completo em curso chega ao PCA com assinatura pendente", () => {
    expect(doc("doc-fluxo-a").status).toBe("a_aguardar_aprovacao");
    expect(d.approvals.some((a) => a.documentId === "doc-fluxo-a" && a.approverId === "emp-pca" && a.status === "pendente")).toBe(true);
    expect(doc("doc-fluxo-a").signatureFlow?.at(-1)).toMatchObject({ signerId: "emp-pca", status: "pendente" });
    expect(d.inbox.some((i) => i.recipientId === "emp-pca" && i.entityId === "doc-fluxo-a" && i.state === "a_tratar")).toBe(true);
  });

  it("circuito concluído: entrada respondida, documento assinado e saída expedida", () => {
    const entrada = d.registries.find((r) => r.id === "cor-fluxo-b")!;
    const saida = d.registries.find((r) => r.id === "cor-fluxo-b-saida")!;
    expect(entrada.status).toBe("respondido");
    expect(saida.replyToId).toBe(entrada.id);
    expect(doc("doc-fluxo-b").locked).toBe(true);
    expect(d.dispatches.find((x) => x.id === "desp-fluxo-b")!.formalizedById).toBe("emp-sec");
  });

  it("esclarecimento pendente e despacho por formalizar", () => {
    expect(doc("doc-fluxo-c").status).toBe("aguarda_esclarecimento");
    expect(d.clarifications.find((c) => c.documentId === "doc-fluxo-c")?.previousStatus).toBe("a_aguardar_aprovacao");
    expect(d.dispatches.find((x) => x.id === "desp-fluxo-d")!.formalizedAt).toBeNull();
  });

  it("circuitos departamentais não envolvem o PCA", () => {
    for (const id of ["doc-circuito-ops", "doc-circuito-rh", "doc-circuito-com"]) {
      expect(d.approvals.filter((a) => a.documentId === id).every((a) => a.approverId !== "emp-pca")).toBe(true);
      expect(d.inbox.filter((i) => i.entityId === id).every((i) => i.recipientId !== "emp-pca")).toBe(true);
    }
  });

  it("numeração de protocolo cronológica e única", () => {
    const ent = d.registries.filter((r) => r.direction === "entrada").sort((a, b) => a.registeredAt.localeCompare(b.registeredAt));
    const nums = ent.map((r) => r.protocolNumber);
    expect(new Set(nums).size).toBe(nums.length);
    expect([...nums].sort()).toEqual(nums);
  });

  it("mensagens referem conversas existentes e participantes válidos", () => {
    const convs = new Map(d.conversations.map((c) => [c.id, c]));
    for (const m of d.messages) expect(convs.get(m.conversationId)?.participantIds).toContain(m.senderId);
    expect(d.calls.length).toBeGreaterThan(0);
  });
});

describe("entrada rápida (cinco utilizadores)", () => {
  const s = createSeed(new Date("2026-06-15T10:00:00Z"));
  const emp = new Map(s.employees.map((e) => [e.id, e]));
  const user = (id: string) => s.users.find((u) => u.id === id)!;

  it("apresenta cinco utilizadores existentes, por ordem hierárquica", () => {
    expect(QUICK_ACCESS.map((q) => q.userId)).toEqual(["u-pca", "u-secretariado", "u-adm-af", "u-chefe-fin", "u-func-fin"]);
    expect(QUICK_ACCESS.map((q) => user(q.userId).roleId)).toEqual(["pca", "secretariado", "admin_af", "chefe_dep", "funcionario"]);
    QUICK_ACCESS.forEach((q) => expect(user(q.userId).active).toBe(true));
  });

  it("o funcionário pertence ao Departamento de Contabilidade e Finanças e reporta à sua hierarquia", () => {
    const e = emp.get(FIN_TECH_EMPLOYEE_ID)!;
    expect(e.roleId).toBe("funcionario");
    const unit = s.units.find((u) => u.id === e.unitId)!;
    expect([unit.id, unit.parentId]).toContain("fin");
    expect(emp.get(e.supervisorId!)!.supervisorId).toBe("emp-fin");
    expect(emp.get("emp-fin")!.supervisorId).toBe("emp-adm-af");
    expect(emp.get("emp-adm-af")!.supervisorId).toBe("emp-pca");
  });

  it("sem perfis duplicados e sem eliminar os restantes utilizadores", () => {
    const empIds = s.users.map((u) => u.employeeId);
    expect(new Set(empIds).size).toBe(empIds.length);
    expect(s.users.length).toBeGreaterThan(QUICK_ACCESS.length);
    for (const id of ["u-chefe-ops", "u-chefe-rh", "u-admin-sis", "u-adm-ao", "u-auditor", "u-func-ops"]) expect(s.users.some((u) => u.id === id)).toBe(true);
    expect(s.employees).toHaveLength(100);
  });

  it("o Secretário mantém o registo oficial e a delegação de administração da plataforma", () => {
    expect(user("u-secretariado").delegations).toEqual(["secretario_autorizado", "administracao_plataforma"]);
  });

  it("circuito do Departamento de Finanças: funcionário → chefe de departamento", () => {
    const d = s.documents.find((x) => x.id === "doc-circuito-fin")!;
    expect(d.authorId).toBe(FIN_TECH_EMPLOYEE_ID);
    expect(s.approvals.some((a) => a.documentId === d.id && a.approverId === "emp-fin" && a.status === "pendente")).toBe(true);
    expect(s.inbox.some((i) => i.entityId === d.id && i.recipientId === "emp-fin" && i.state === "a_tratar")).toBe(true);
  });
});
