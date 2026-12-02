import { describe, expect, it } from "vitest";
import { createSeed } from "@/mocks/seed";
import { complianceRate, contractsExpiring, executiveKpis, isDocOverdue, workloadByDepartment, employeeProductivity } from "./index";

const NOW = new Date("2026-12-02T10:00:00Z");
const data = createSeed(NOW);

describe("indicadores de gestão", () => {
  it("taxa de cumprimento entre 0 e 100", () => {
    const r = complianceRate(data.documents);
    expect(r).toBeGreaterThanOrEqual(0);
    expect(r).toBeLessThanOrEqual(100);
    expect(complianceRate([])).toBe(100);
  });

  it("KPIs executivos coerentes com os dados", () => {
    const k = executiveKpis({ documents: data.documents, processes: data.processes, correspondences: data.correspondences, contracts: data.contracts, pendingApprovals: 3, now: NOW });
    expect(k.totalDocuments).toBe(data.documents.length);
    expect(k.overdueDocuments).toBe(data.documents.filter((d) => isDocOverdue(d, NOW)).length);
    expect(k.pendingApprovals).toBe(3);
  });

  it("contratos a vencer estão activos e dentro do horizonte", () => {
    contractsExpiring(data.contracts, 30, NOW).forEach((c) => {
      expect(c.status).toBe("activo");
      const days = (new Date(c.endDate).getTime() - NOW.getTime()) / 86400000;
      expect(days).toBeGreaterThanOrEqual(0);
      expect(days).toBeLessThanOrEqual(30);
    });
  });

  it("carga de trabalho ordenada por volume", () => {
    const w = workloadByDepartment(data.documents, data.processes, data.tasks, data.units, NOW);
    const total = (x: (typeof w)[number]) => x.documentos + x.processos + x.tarefas;
    for (let i = 1; i < w.length; i++) expect(total(w[i - 1])).toBeGreaterThanOrEqual(total(w[i]));
  });

  it("produtividade individual sem valores negativos", () => {
    data.employees.slice(0, 20).forEach((e) => {
      const p = employeeProductivity(e, data.documents, data.processes, data.tasks, NOW);
      expect(p.treated).toBeLessThanOrEqual(p.assigned);
      expect(p.pending).toBeGreaterThanOrEqual(0);
      expect(p.complexity).toBeLessThanOrEqual(5);
    });
  });
});
