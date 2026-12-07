/* ==========================================================================
   Motor de permissões — ÚNICA fonte de verdade para:
   menus, páginas, botões, formulários, serviços locais, rotas e acções.

   Representa as regras funcionais do frontend (perfil + delegações).
   A segurança de produção será obrigatoriamente aplicada no servidor,
   reutilizando esta mesma matriz (ver docs/PERMISSOES-E-PERFIS.md).
   ========================================================================== */
import { effectivePermissions, ROLES } from "@/config/roles";
import { getAdministrationOf, getDepartmentOf, getSubtreeIds } from "@/lib/org";
import type {
  Confidentiality, Contract, Registry, Document, Employee, Meeting, OrganizationalUnit, Permission, Process, Role, RoleId, User,
} from "@/types";

export interface AccessContext {
  user: User;
  employee: Employee;
  role: Role;
  /** Permissões efectivas (perfil + delegações). */
  permissions: Set<Permission>;
  units: OrganizationalUnit[];
  /** Documentos em que o utilizador é interveniente (aprovações, encaminhamentos, pareceres). */
  involvedDocumentIds: Set<string>;
  involvedProcessIds: Set<string>;
}

export const SALARY_CATEGORY = "Processamento Salarial";

export function can(ctx: Pick<AccessContext, "permissions"> | null, permission: Permission): boolean {
  if (!ctx) return false;
  return ctx.permissions.has(permission);
}

export function canAny(ctx: Pick<AccessContext, "permissions"> | null, ...permissions: Permission[]): boolean {
  return !!ctx && permissions.some((p) => ctx.permissions.has(p));
}

/** Constrói as permissões efectivas de um utilizador. */
export function permissionsOf(user: Pick<User, "roleId" | "delegations">): Set<Permission> {
  return effectivePermissions(user.roleId, user.delegations ?? []);
}

/** Pode efectuar registos oficiais (protocolo/correspondência). */
export function canRegisterOfficial(ctx: Pick<AccessContext, "permissions"> | null): boolean {
  return canAny(ctx, "protocolo.registar", "correspondencias.registar");
}

/** Tem acesso a alguma área da administração da plataforma. */
export function canAdministerPlatform(ctx: Pick<AccessContext, "permissions"> | null): boolean {
  return canAny(ctx, "utilizadores.administrar", "permissoes.administrar", "departamentos.administrar", "funcionarios.cadastrar", "fluxos.configurar", "modelos.administrar", "configuracoes.administrar");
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
    case "apoio_tecnico":
      return getSubtreeIds(units, employee.unitId);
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
  if (ctx.role.id === "apoio_tecnico") return doc.confidentiality === 1;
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
  if (ctx.role.id === "apoio_tecnico") return p.confidentiality === 1;
  const me = ctx.employee.id;
  if (p.participantIds.includes(me) || p.currentResponsibleId === me || p.createdById === me || ctx.involvedProcessIds.has(p.id)) return true;
  if (p.confidentiality === 1) return true;
  if (!inScope(ctx, p.originUnitId)) return false;
  return p.confidentiality <= maxConfFor(ctx, p.originUnitId);
}

export function canViewContract(ctx: AccessContext | null, c: Pick<Contract, "unitId" | "confidentiality" | "responsibleId">): boolean {
  if (!ctx) return false;
  if (ctx.role.id === "apoio_tecnico" || ctx.role.id === "funcionario") return c.responsibleId === ctx.employee.id;
  if (c.responsibleId === ctx.employee.id) return true;
  if (hasRole(ctx, "chefe_sec") && !inScope(ctx, c.unitId)) return false;
  // Contratos são transversais à Assessoria Jurídica.
  if (ctx.employee.unitId === "jur") return c.confidentiality <= 4;
  if (!inScope(ctx, c.unitId) && !hasRole(ctx, "secretariado")) return false;
  if (hasRole(ctx, "secretariado")) return c.confidentiality <= 2;
  return c.confidentiality <= maxConfFor(ctx, c.unitId);
}

export function canViewRegistry(ctx: AccessContext | null, r: Pick<Registry, "unitId" | "confidentiality" | "responsibleId" | "documentId" | "registeredById">): boolean {
  if (!ctx) return false;
  if (r.responsibleId === ctx.employee.id || r.registeredById === ctx.employee.id) return true;
  if (r.documentId && ctx.involvedDocumentIds.has(r.documentId)) return true;
  // O Secretariado regista toda a comunicação oficial (metadados), até ao nível restrito.
  if (canRegisterOfficial(ctx) || ctx.role.id === "secretariado") return r.confidentiality <= 3;
  if (ctx.role.id === "apoio_tecnico" || ctx.role.id === "funcionario") return false;
  if (!r.unitId) return ctx.role.id === "pca" || ctx.role.id === "auditor";
  if (!inScope(ctx, r.unitId)) return false;
  return r.confidentiality <= maxConfFor(ctx, r.unitId);
}

export function canViewMeeting(ctx: AccessContext | null, m: Pick<Meeting, "participantIds" | "organizerId" | "confidentiality">): boolean {
  if (!ctx) return false;
  if (m.participantIds.includes(ctx.employee.id) || m.organizerId === ctx.employee.id) return true;
  if (ctx.role.id === "apoio_tecnico") return false;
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

/** Alterar conteúdo, anexos e versões: só quem elabora conteúdo e é autor/responsável
 *  (ou chefia do departamento de origem). O PCA e os administradores executivos
 *  decidem sobre os documentos, mas não os alteram. */
export function canEditDocument(ctx: AccessContext | null, doc: Pick<Document, "locked" | "status" | "authorId" | "responsibleId" | "unitId">): boolean {
  if (!ctx || !can(ctx, "documentos.elaborar")) return false;
  if (doc.locked || ["aprovado", "assinado", "arquivado", "concluido", "rejeitado"].includes(doc.status)) return false;
  if (doc.authorId === ctx.employee.id) return true;
  if (doc.responsibleId === ctx.employee.id && hasRole(ctx, "chefe_dep", "chefe_sec", "funcionario", "secretariado")) return true;
  if (hasRole(ctx, "chefe_dep")) {
    const dep = getDepartmentOf(ctx.units, ctx.employee.unitId);
    return !!dep && getSubtreeIds(ctx.units, dep.id).has(doc.unitId);
  }
  return false;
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
  // Decisões de etapa (aprovação/autorização) pela hierarquia; o PCA não executa etapas administrativas.
  if (ctx.role.id === "pca") return ["aprovacao", "assinatura", "parecer"].includes(step.kind);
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
const REGISTRY_READERS: RoleId[] = ["pca", "admin_af", "admin_op", "admin_indep", "chefe_dep", "secretariado", "auditor"];

export const ROUTE_RULES: RouteRule[] = [
  { prefix: "/configuracoes/utilizadores", allow: (c) => canAny(c, "utilizadores.administrar", "permissoes.administrar") },
  { prefix: "/configuracoes/perfis", allow: (c) => canAny(c, "permissoes.administrar") },
  { prefix: "/configuracoes/permissoes", allow: (c) => canAny(c, "permissoes.administrar") },
  { prefix: "/configuracoes/departamentos", allow: (c) => canAny(c, "departamentos.administrar") },
  { prefix: "/configuracoes/workflows", allow: (c) => canAny(c, "fluxos.configurar") },
  { prefix: "/configuracoes/modelos", allow: (c) => canAny(c, "modelos.administrar") },
  { prefix: "/configuracoes", allow: (c) => canAdministerPlatform(c) || can(c, "auditoria.consultar") },
  { prefix: "/auditoria", allow: (c) => can(c, "auditoria.consultar") },
  { prefix: "/produtividade", allow: (c) => hasRole(c, ...MANAGERS) },
  { prefix: "/relatorios", allow: (c) => can(c, "relatorios.consultar") },
  { prefix: "/protocolo-correspondencias/novo", allow: (c) => canRegisterOfficial(c) },
  { prefix: "/protocolo-correspondencias", allow: (c) => hasRole(c, ...REGISTRY_READERS) || canRegisterOfficial(c) },
  { prefix: "/aprovacoes", allow: (c) => can(c, "aprovacoes.decidir") },
  { prefix: "/despachos", allow: (c) => canAny(c, "despachos.emitir", "despachos.formalizar") || hasRole(c, "auditor", "admin_indep") },
  { prefix: "/mensagens", allow: (c) => can(c, "mensagens.comunicar") },
  { prefix: "/arquivo", allow: (c) => can(c, "arquivo.consultar") },
  { prefix: "/organograma", allow: (c) => can(c, "funcionarios.consultar") },
  { prefix: "/departamentos", allow: (c) => can(c, "funcionarios.consultar") },
  { prefix: "/funcionarios", allow: (c) => can(c, "funcionarios.consultar") },
  { prefix: "/contratos", allow: (c) => !hasRole(c, "funcionario", "apoio_tecnico") },
  { prefix: "/processos/workflows", allow: (c) => can(c, "fluxos.configurar") || hasRole(c, "admin_af", "admin_op", "chefe_dep", "chefe_sec", "auditor") },
  { prefix: "/processos/novo", allow: (c) => can(c, "processos.iniciar") },
  { prefix: "/processos", allow: (c) => can(c, "processos.consultar") },
  { prefix: "/actas", allow: (c) => !hasRole(c, "apoio_tecnico") },
  { prefix: "/reunioes", allow: (c) => !hasRole(c, "apoio_tecnico") },
  { prefix: "/documentos/novo", allow: (c) => canAny(c, "documentos.elaborar", "documentos.registar") },
  { prefix: "/documentos/modelos", allow: (c) => canAny(c, "documentos.elaborar", "modelos.administrar") },
  { prefix: "/meus-documentos", allow: (c) => canAny(c, "documentos.elaborar", "documentos.registar") },
  { prefix: "/minha-area", allow: (c) => canAny(c, "documentos.elaborar", "documentos.registar") },
  { prefix: "/tarefas", allow: (c) => !hasRole(c, "pca") },
  { prefix: "/documentos", allow: (c) => can(c, "documentos.consultar") },
];

export function canAccessRoute(ctx: AccessContext | null, pathname: string): boolean {
  if (!ctx) return false;
  const rule = ROUTE_RULES.filter((r) => pathname === r.prefix || pathname.startsWith(r.prefix + "/")).sort((a, b) => b.prefix.length - a.prefix.length)[0];
  return rule ? rule.allow(ctx) : true;
}

export function roleOf(id: RoleId): Role {
  return ROLES[id];
}
