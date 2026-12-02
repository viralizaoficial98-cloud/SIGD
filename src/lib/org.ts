import type { Employee, OrganizationalUnit } from "@/types";

/* Utilitários de navegação na hierarquia organizacional (independentes da UI). */

export function unitMap(units: OrganizationalUnit[]): Map<string, OrganizationalUnit> {
  return new Map(units.map((u) => [u.id, u]));
}

export function getAncestors(units: OrganizationalUnit[], unitId: string): OrganizationalUnit[] {
  const map = unitMap(units);
  const out: OrganizationalUnit[] = [];
  let cur = map.get(unitId);
  const guard = new Set<string>();
  while (cur && cur.parentId && !guard.has(cur.id)) {
    guard.add(cur.id);
    const p = map.get(cur.parentId);
    if (!p) break;
    out.push(p);
    cur = p;
  }
  return out;
}

export function getChildren(units: OrganizationalUnit[], unitId: string | null): OrganizationalUnit[] {
  return units.filter((u) => u.parentId === unitId).sort((a, b) => a.order - b.order);
}

export function getSubtreeIds(units: OrganizationalUnit[], unitId: string): Set<string> {
  const out = new Set<string>([unitId]);
  let frontier = [unitId];
  while (frontier.length) {
    const next: string[] = [];
    for (const id of frontier) {
      for (const u of units) {
        if (u.parentId === id && !out.has(u.id)) {
          out.add(u.id);
          next.push(u.id);
        }
      }
    }
    frontier = next;
  }
  return out;
}

/** Departamento (ou gabinete/órgão de primeiro nível) a que a unidade pertence. */
export function getDepartmentOf(units: OrganizationalUnit[], unitId: string): OrganizationalUnit | undefined {
  const map = unitMap(units);
  const u = map.get(unitId);
  if (!u) return undefined;
  if (u.kind === "seccao" && u.parentId) return map.get(u.parentId);
  return u;
}

/** Administração (pelouro) a que a unidade pertence, se existir. */
export function getAdministrationOf(units: OrganizationalUnit[], unitId: string): OrganizationalUnit | undefined {
  const map = unitMap(units);
  const u = map.get(unitId);
  if (!u) return undefined;
  if (u.kind === "administracao") return u;
  return getAncestors(units, unitId).find((a) => a.kind === "administracao");
}

/** Unidade de topo (filho directo da PCA) — usada para agrupar o arquivo. */
export function getTopLevelOf(units: OrganizationalUnit[], unitId: string): OrganizationalUnit | undefined {
  const map = unitMap(units);
  const u = map.get(unitId);
  if (!u) return undefined;
  if (u.parentId === null) return u;
  const chain = [u, ...getAncestors(units, unitId)];
  const idx = chain.findIndex((x) => x.parentId === null);
  return idx > 0 ? chain[idx - 1] : u;
}

export function employeesOfUnit(employees: Employee[], units: OrganizationalUnit[], unitId: string, deep = true): Employee[] {
  if (!deep) return employees.filter((e) => e.unitId === unitId);
  const ids = getSubtreeIds(units, unitId);
  return employees.filter((e) => ids.has(e.unitId));
}

export function unitPath(units: OrganizationalUnit[], unitId: string): string {
  const map = unitMap(units);
  const u = map.get(unitId);
  if (!u) return "—";
  return [...getAncestors(units, unitId).reverse().filter((a) => a.kind !== "presidencia"), u].map((x) => x.shortName).join(" › ");
}

export const UNIT_KIND_LABEL: Record<OrganizationalUnit["kind"], string> = {
  presidencia: "Presidência",
  orgao: "Órgão",
  gabinete: "Gabinete",
  administracao: "Administração",
  departamento: "Departamento",
  seccao: "Secção",
};
