import { describe, expect, it } from "vitest";
import { createSeed } from "@/mocks/seed";
import { contextFor } from "@/test-utils";
import { SECONDARY_ROUTES } from "@/config/navigation";
import { canAccessRoute } from "@/lib/permissions";
import { visibleNavigation } from "./navigation";

const data = createSeed();
const hrefs = (userId: string) => visibleNavigation(contextFor(data, userId)).flatMap((g) => g.items.map((i) => i.href));
const groups = (userId: string) => visibleNavigation(contextFor(data, userId)).map((g) => g.label);

describe("navegação simplificada por perfil", () => {
  it("o PCA vê os quatro grupos principais", () => {
    expect(groups("u-pca")).toEqual(["Área de trabalho", "Gestão documental", "Organização", "Administração"]);
    expect(hrefs("u-pca")).toEqual(expect.arrayContaining(["/dashboard", "/caixa-de-entrada", "/meus-documentos", "/documentos", "/protocolo", "/aprovacoes", "/arquivo"]));
  });

  it("as funcionalidades secundárias não figuram no menu, mas as rotas mantêm-se", () => {
    const all = hrefs("u-pca");
    for (const r of SECONDARY_ROUTES) expect(all).not.toContain(r.href);
    expect(canAccessRoute(contextFor(data, "u-pca"), "/contratos")).toBe(true);
  });

  it("o Administrador de Sistema não vê a gestão documental", () => {
    expect(groups("u-admin-sis")).not.toContain("Gestão documental");
    expect(hrefs("u-admin-sis")).not.toContain("/documentos");
    expect(hrefs("u-admin-sis")).toContain("/configuracoes");
  });

  it("o funcionário vê apenas o que lhe é permitido", () => {
    const h = hrefs("u-func-ops");
    expect(h).toContain("/meus-documentos");
    for (const x of h) expect(canAccessRoute(contextFor(data, "u-func-ops"), x)).toBe(true);
  });
});
