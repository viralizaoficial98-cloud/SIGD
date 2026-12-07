import { describe, expect, it } from "vitest";
import { createSeed, SALARY_DOC_ID } from "@/mocks/seed";
import { contextFor } from "@/test-utils";
import { canAccessRoute, canDeleteDocument, canEditDocument, canViewDocument, canViewPerformanceOf, can, scopeUnitIds } from "./index";

const data = createSeed(new Date("2026-12-02T10:00:00Z"));
const ctx = (id: string) => contextFor(data, id);
const salary = data.documents.find((d) => d.id === SALARY_DOC_ID)!;

describe("motor de permissões (simulação no frontend)", () => {
  it("o PCA tem âmbito global e a administração da plataforma apenas a sua unidade", () => {
    expect(scopeUnitIds(ctx("u-pca"))).toBe("all");
    const sys = scopeUnitIds(ctx("u-admin-sis"));
    expect(sys).not.toBe("all");
    expect([...(sys as Set<string>)]).toEqual(["ti"]);
  });

  it("a administração da plataforma não vê conteúdo confidencial", () => {
    const sys = ctx("u-admin-sis");
    const confidential = data.documents.filter((d) => d.confidentiality >= 2);
    expect(confidential.length).toBeGreaterThan(0);
    confidential.forEach((d) => expect(canViewDocument(sys, d)).toBe(false));
  });

  it("documentos de processamento salarial ficam restritos", () => {
    expect(salary.category).toBe("Processamento Salarial");
    expect(canViewDocument(ctx("u-pca"), salary)).toBe(true);
    expect(canViewDocument(ctx("u-adm-af"), salary)).toBe(true);
    expect(canViewDocument(ctx("u-func-ops"), salary)).toBe(false);
    expect(canViewDocument(ctx("u-chefe-ops"), salary)).toBe(false);
    expect(canViewDocument(ctx("u-adm-ao"), salary)).toBe(false);
  });

  it("um funcionário não vê documentos confidenciais de outros departamentos", () => {
    const f = ctx("u-func-ops");
    const foreign = data.documents.filter((d) => d.confidentiality >= 3 && d.authorId !== f.employee.id && d.responsibleId !== f.employee.id && !f.involvedDocumentIds.has(d.id) && !scopeOk(f, d.unitId));
    expect(foreign.length).toBeGreaterThan(0);
    foreign.forEach((d) => expect(canViewDocument(f, d)).toBe(false));
  });

  it("apenas o autor pode eliminar um rascunho", () => {
    const draft = data.documents.find((d) => d.status === "rascunho")!;
    const author = data.users.find((u) => u.employeeId === draft.authorId);
    if (author) expect(canDeleteDocument(ctx(author.id), draft)).toBe(true);
    expect(canDeleteDocument(ctx("u-pca"), { ...draft, authorId: "outro" })).toBe(false);
  });

  it("documentos aprovados ou arquivados não são editáveis", () => {
    const approved = data.documents.find((d) => d.status === "arquivado" || d.status === "aprovado")!;
    expect(canEditDocument(ctx("u-pca"), approved)).toBe(false);
  });

  it("controla o acesso às rotas por perfil", () => {
    expect(canAccessRoute(ctx("u-func-ops"), "/auditoria")).toBe(false);
    expect(canAccessRoute(ctx("u-auditor"), "/auditoria")).toBe(true);
    expect(canAccessRoute(ctx("u-func-ops"), "/configuracoes/utilizadores")).toBe(false);
    expect(canAccessRoute(ctx("u-admin-sis"), "/configuracoes/utilizadores")).toBe(true);
    expect(canAccessRoute(ctx("u-admin-sis"), "/contratos")).toBe(false);
    expect(canAccessRoute(ctx("u-func-ops"), "/documentos")).toBe(true);
    expect(canAccessRoute(null, "/dashboard")).toBe(false);
  });

  it("permissões funcionais dos perfis", () => {
    expect(can(ctx("u-pca"), "despachos.emitir")).toBe(true);
    expect(can(ctx("u-func-ops"), "aprovacoes.decidir")).toBe(false);
    expect(can(ctx("u-admin-sis"), "utilizadores.administrar")).toBe(true);
  });

  it("indicadores de desempenho só visíveis na hierarquia", () => {
    const f = ctx("u-func-ops");
    const other = data.employees.find((e) => e.id !== f.employee.id)!;
    expect(canViewPerformanceOf(f, f.employee)).toBe(true);
    expect(canViewPerformanceOf(f, other)).toBe(false);
    expect(canViewPerformanceOf(ctx("u-pca"), other)).toBe(true);
  });
});

function scopeOk(c: ReturnType<typeof ctx>, unitId: string) {
  const s = scopeUnitIds(c);
  return s === "all" || s.has(unitId);
}

describe("cinco utilizadores de entrada rápida", () => {
  it("cada um acede à sua área de trabalho com as permissões existentes", () => {
    for (const id of ["u-pca", "u-secretariado", "u-adm-af", "u-chefe-fin", "u-func-fin"]) expect(canAccessRoute(ctx(id), "/dashboard"), id).toBe(true);
    expect(canAccessRoute(ctx("u-pca"), "/configuracoes")).toBe(false);
    expect(can(ctx("u-pca"), "protocolo.registar")).toBe(false);
    expect(canAccessRoute(ctx("u-secretariado"), "/configuracoes/utilizadores")).toBe(true);
    expect(can(ctx("u-secretariado"), "protocolo.registar")).toBe(true);
    expect(can(ctx("u-secretariado"), "aprovacoes.decidir")).toBe(false);
    expect(can(ctx("u-adm-af"), "aprovacoes.decidir")).toBe(true);
    expect(can(ctx("u-chefe-fin"), "esclarecimentos.responder")).toBe(true);
    expect(can(ctx("u-func-fin"), "documentos.elaborar")).toBe(true);
    expect(canAccessRoute(ctx("u-func-fin"), "/configuracoes")).toBe(false);
  });

  it("o circuito de Finanças é visível ao funcionário, ao chefe e à Administração AF", () => {
    const d = data.documents.find((x) => x.id === "doc-circuito-fin")!;
    for (const id of ["u-func-fin", "u-chefe-fin", "u-adm-af"]) expect(canViewDocument(ctx(id), d), id).toBe(true);
  });
});
