/* ==========================================================================
   Motor de permissões simuladas — ÚNICA fonte de verdade para:
   sidebar, páginas, pesquisas, listagens, dashboards, acções e rotas.

   ATENÇÃO: isto é apenas uma simulação da experiência de acesso no frontend.
   A segurança real será obrigatoriamente implementada no servidor.
   ========================================================================== */
import { ROLES } from "@/config/roles";
import { getAdministrationOf, getDepartmentOf, getSubtreeIds } from "@/lib/org";
import type {
  Confidentiality, Contract, Correspondence, Document, Employee, Meeting, OrganizationalUnit, Permission, Process, Role, RoleId, User,
} from "@/types";

export interface AccessContext {
  user: User;
  employee: Employee;
  role: Role;
  units: OrganizationalUnit[];
  /** Documentos em que o utilizador é interveniente (aprovações, encaminhamentos, pareceres). */
  involvedDocumentIds: Set<string>;
  involvedProcessIds: Set<string>;
}

export const SALARY_CATEGORY = "Processamento Salarial";

export function can(ctx: AccessContext | null, permission: Permission): boolean {
  if (!ctx) return false;
  return ctx.role.permissions.includes(permission);
}

export function hasRole(ctx: AccessContext | null, ...roles: RoleId[]): boolean {
  return !!ctx && roles.includes(ctx.role.id);
}

/** Conjunto de unidades no âmbito de consulta do perfil (sem considerar confidencialidade). */
export function scopeUnitIds(ctx: AccessContext): Set<string> | "all" {
  const { role, employee, units } = ctx;
  switch (role.id) {
    case "pca":
    case "auditor":
    case "admin_indep":
      return "all";
    case "admin_af":
      return getSubtreeIds(units, "af");
    case "admin_op":
      return getSubtreeIds(units, "ao");
    case "secretariado":
      return new Set(["sec", "pca"]);
    case "chefe_dep":
    case "funcionario": {
      const dep = getDepartmentOf(units, employee.unitId);
      return dep ? getSubtreeIds(units, dep.id) : new Set([employee.unitId]);
    }
    case "chefe_sec":
      return getSubtreeIds(units, employee.unitId);
    case "admin_sistema":
      return new Set();
  }
}

function inScope(ctx: AccessContext, unitId: string): boolean {
  const scope = scopeUnitIds(ctx);
  return scope === "all" || scope.has(unitId);
}

function maxConfFor(ctx: AccessContext, unitId: string): Confidentiality {
  // Chefe de secção: confidencialidade departamental fora da própria secção.
  if (ctx.role.id === "chefe_sec") {
    const own = getSubtreeIds(ctx.units, ctx.employee.unitId);
    if (own.has(unitId)) return ctx.role.maxConfidentiality;
    const dep = getDepartmentOf(ctx.units, ctx.employee.unitId);
    if (dep && getSubtreeIds(ctx.units, dep.id).has(unitId)) return 2;
    return 1;
  }
  return ctx.role.maxConfidentiality;
}

function isSalaryAuthorized(ctx: AccessContext): boolean {
  if (hasRole(ctx, "pca", "admin_af", "auditor")) return true;
  const rhIds = getSubtreeIds(ctx.units, "rh");
  return rhIds.has(ctx.employee.unitId) && hasRole(ctx, "chefe_dep", "chefe_sec");
}

export function canViewDocument(ctx: AccessContext | null, doc: Pick<Document, "id" | "authorId" | "responsibleId" | "confidentiality" | "unitId" | "category" | "processId">): boolean {
  if (!ctx) return false;
  if (ctx.role.id === "admin_sistema") return doc.confidentiality === 1;
  const me = ctx.employee.id;
  if (doc.authorId === me || doc.responsibleId === me || ctx.involvedDocumentIds.has(doc.id)) return true;
  if (doc.processId && ctx.involvedProcessIds.has(doc.processId) && doc.confidentiality <= 3) return true;
  if (doc.category === SALARY_CATEGORY && !isSalaryAuthorized(ctx)) return false;
  if (doc.confidentiality === 1) return true;
  if (!inScope(ctx, doc.unitId)) return false;
  return doc.confidentiality <= maxConfFor(ctx, doc.unitId);
}

export function canViewProcess(ctx: AccessContext | null, p: Pick<Process, "id" | "originUnitId" | "confidentiality" | "participantIds" | "currentResponsibleId" | "createdById">): boolean {
  if (!ctx) return false;
  if (ctx.role.id === "admin_sistema") return p.confidentiality === 1;
  const me = ctx.employee.id;
  if (p.participantIds.includes(me) || p.currentResponsibleId === me || p.createdById === me || ctx.involvedProcessIds.has(p.id)) return true;
  if (p.confidentiality === 1) return true;
  if (!inScope(ctx, p.originUnitId)) return false;
  return p.confidentiality <= maxConfFor(ctx, p.originUnitId);
}

export function canViewContract(ctx: AccessContext | null, c: Pick<Contract, "unitId" | "confidentiality" | "responsibleId">): boolean {
  if (!ctx) return false;
  if (ctx.role.id === "admin_sistema" || ctx.role.id === "funcionario") return c.responsibleId === ctx.employee.id;
  if (c.responsibleId === ctx.employee.id) return true;
  if (hasRole(ctx, "chefe_sec") && !inScope(ctx, c.unitId)) return false;
  // Contratos são transversais à Assessoria Jurídica.
  if (ctx.employee.unitId === "jur") return c.confidentiality <= 4;
  if (!inScope(ctx, c.unitId) && !hasRole(ctx, "secretariado")) return false;
  if (hasRole(ctx, "secretariado")) return c.confidentiality <= 2;
  return c.confidentiality <= maxConfFor(ctx, c.unitId);
}

export function canViewCorrespondence(ctx: AccessContext | null, c: Pick<Correspondence, "unitId" | "confidentiality" | "responsibleId" | "documentId">): boolean {
  if (!ctx) return false;
  if (c.responsibleId === ctx.employee.id) return true;
  if (c.documentId && ctx.involvedDocumentIds.has(c.documentId)) return true;
  if (ctx.role.id === "admin_sistema") return false;
  // O Secretariado regista toda a correspondência (metadados), até ao nível restrito.
  if (ctx.role.id === "secretariado") return c.confidentiality <= 3;
  if (c.confidentiality === 1 && ctx.role.id !== "funcionario") return true;
  if (!inScope(ctx, c.unitId)) return false;
  return c.confidentiality <= maxConfFor(ctx, c.unitId);
}

export function canViewMeeting(ctx: AccessContext | null, m: Pick<Meeting, "participantIds" | "organizerId" | "confidentiality">): boolean {
  if (!ctx) return false;
  if (m.participantIds.includes(ctx.employee.id) || m.organizerId === ctx.employee.id) return true;
  if (ctx.role.id === "admin_sistema") return false;
  if (hasRole(ctx, "pca", "secretariado", "auditor")) return true;
  return m.confidentiality <= 2;
}

/** O PCA, as administrações e chefias vêem indicadores de desempenho na sua hierarquia. */
export function canViewPerformanceOf(ctx: AccessContext | null, employee: Employee): boolean {
  if (!ctx) return false;
  if (employee.id === ctx.employee.id) return true;
  if (hasRole(ctx, "pca", "auditor", "admin_indep")) return true;
  if (hasRole(ctx, "admin_af", "admin_op", "chefe_dep", "chefe_sec")) return inScope(ctx, employee.unitId);
  return false;
}

export function canEditDocument(ctx: AccessContext | null, doc: Document): boolean {
  if (!ctx || !can(ctx, "editar")) return false;
  if (doc.locked || ["aprovado", "assinado", "arquivado", "concluido", "rejeitado"].includes(doc.status)) return false;
  return doc.authorId === ctx.employee.id || doc.responsibleId === ctx.employee.id || hasRole(ctx, "chefe_dep", "admin_af", "admin_op", "pca");
}

export function canDeleteDocument(ctx: AccessContext | null, doc: Document): boolean {
  if (!ctx) return false;
  return doc.status === "rascunho" && doc.authorId === ctx.employee.id;
}

/** Pode decidir uma etapa de processo: o responsável actual ou a hierarquia superior. */
export function canActOnProcessStep(ctx: AccessContext | null, p: Process): boolean {
  if (!ctx) return false;
  const step = p.steps[p.currentStepIndex];
  if (!step || ["concluido", "arquivado", "rejeitado"].includes(p.status)) return false;
  if (step.assigneeId === ctx.employee.id || p.currentResponsibleId === ctx.employee.id) return true;
  if (ctx.role.id === "pca") return true;
  if (step.unitId && hasRole(ctx, "admin_af", "admin_op")) {
    const adm = getAdministrationOf(ctx.units, step.unitId);
    const mine = ctx.role.id === "admin_af" ? "af" : "ao";
    return adm?.id === mine;
  }
  return false;
}

/* ---------- Rotas ---------- */

type RouteRule = { prefix: string; allow: (ctx: AccessContext) => boolean };

const MANAGERS: RoleId[] = ["pca", "admin_af", "admin_op", "admin_indep", "chefe_dep", "chefe_sec", "auditor"];

export const ROUTE_RULES: RouteRule[] = [
  { prefix: "/configuracoes/utilizadores", allow: (c) => can(c, "gerir_utilizadores") },
  { prefix: "/configuracoes/perfis", allow: (c) => can(c, "gerir_utilizadores") },
  { prefix: "/configuracoes/permissoes", allow: (c) => can(c, "gerir_utilizadores") },
  { prefix: "/configuracoes", allow: (c) => can(c, "gerir_utilizadores") || can(c, "configurar_departamentos") },
  { prefix: "/auditoria", allow: (c) => can(c, "consultar_auditoria") },
  { prefix: "/produtividade", allow: (c) => hasRole(c, ...MANAGERS) },
  { prefix: "/relatorios", allow: (c) => can(c, "exportar") },
  { prefix: "/protocolo", allow: (c) => hasRole(c, "secretariado", "pca", "admin_af", "admin_op", "admin_indep", "chefe_dep", "auditor") },
  { prefix: "/aprovacoes", allow: (c) => can(c, "aprovar") },
  { prefix: "/despachos", allow: (c) => can(c, "aprovar") || hasRole(c, "auditor", "admin_indep", "secretariado") },
  { prefix: "/contratos", allow: (c) => !hasRole(c, "funcionario", "admin_sistema") },
  { prefix: "/processos/workflows", allow: (c) => !hasRole(c, "funcionario") },
  { prefix: "/actas", allow: (c) => !hasRole(c, "admin_sistema") },
  { prefix: "/reunioes", allow: (c) => !hasRole(c, "admin_sistema") },
  { prefix: "/processos/novo", allow: (c) => can(c, "criar") },
  { prefix: "/documentos/novo", allow: (c) => can(c, "criar") },
];

export function canAccessRoute(ctx: AccessContext | null, pathname: string): boolean {
  if (!ctx) return false;
  const rule = ROUTE_RULES.filter((r) => pathname === r.prefix || pathname.startsWith(r.prefix + "/")).sort((a, b) => b.prefix.length - a.prefix.length)[0];
  return rule ? rule.allow(ctx) : true;
}

export function roleOf(id: RoleId): Role {
  return ROLES[id];
}
