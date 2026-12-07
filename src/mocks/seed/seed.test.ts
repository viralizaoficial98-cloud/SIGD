import { describe, expect, it } from "vitest";
import { createSeed, DEMO_USERS_DEF, SALARY_DOC_ID } from "./index";

const NOW = new Date("2026-12-02T10:00:00Z");

describe("semente de dados de demonstração", () => {
  const s = createSeed(NOW);

  it("gera os volumes esperados", () => {
    expect(s.employees).toHaveLength(100);
    expect(s.documents).toHaveLength(310);
    expect(s.processes).toHaveLength(80);
    expect(s.registries).toHaveLength(60);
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
