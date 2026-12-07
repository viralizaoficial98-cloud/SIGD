import { describe, expect, it } from "vitest";
import { createSeed } from "@/mocks/seed";
import { contextFor } from "@/test-utils";
import { SECONDARY_ROUTES } from "@/config/navigation";
import { canAccessRoute } from "@/lib/permissions";
import { visibleNavigation } from "./navigation";

const data = createSeed();
const nav = (userId: string) => visibleNavigation(contextFor(data, userId));
const hrefs = (userId: string) => nav(userId).flatMap((g) => g.items.map((i) => i.href));
const groups = (userId: string) => nav(userId).map((g) => g.label);

describe("navegação por perfil", () => {
  it("o PCA vê exactamente o menu executivo, sem Configurações", () => {
    expect(groups("u-pca")).toEqual(["Área executiva", "Gestão documental", "Organização", "Comunicação", "Supervisão"]);
    expect(hrefs("u-pca")).toEqual([
      "/dashboard", "/caixa-de-entrada",
      "/documentos", "/protocolo-correspondencias", "/processos", "/aprovacoes", "/arquivo",
      "/organograma", "/departamentos", "/funcionarios",
      "/mensagens",
      "/relatorios",
    ]);
    expect(canAccessRoute(contextFor(data, "u-pca"), "/configuracoes")).toBe(false);
  });

  it("as funcionalidades secundárias não figuram no menu, mas as rotas mantêm-se", () => {
    for (const u of ["u-pca", "u-secretariado", "u-chefe-rh"]) {
      const all = hrefs(u);
      for (const r of SECONDARY_ROUTES) expect(all).not.toContain(r.href);
    }
    expect(canAccessRoute(contextFor(data, "u-pca"), "/contratos")).toBe(true);
  });

  it("a administração da plataforma (GAT) tem acesso às Configurações", () => {
    expect(hrefs("u-admin-sis")).toContain("/configuracoes");
    expect(hrefs("u-secretariado")).toContain("/protocolo-correspondencias");
  });

  it("todas as entradas visíveis são rotas acessíveis ao perfil", () => {
    for (const u of data.users) {
      const ctx = contextFor(data, u.id);
      for (const h of hrefs(u.id)) expect(canAccessRoute(ctx, h), `${u.id} → ${h}`).toBe(true);
    }
  });

  it("o funcionário não vê a Administração", () => {
    expect(groups("u-func-ops")).not.toContain("Administração");
    expect(hrefs("u-func-ops")).toContain("/meus-documentos");
  });
});
