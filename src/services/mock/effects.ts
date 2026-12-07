/* Efeitos transversais das operações simuladas: auditoria, notificações,
   caixa de entrada, histórico e numeração. */
import { DOCUMENT_TYPES } from "@/config/document-types";
import { effectivePermissions, ROLES } from "@/config/roles";
import { getDepartmentOf } from "@/lib/org";
import { uid } from "@/lib/utils/random";
import { getData, useData, type DataState } from "@/stores/data-store";
import { useSession } from "@/stores/session-store";
import type { AuditAction, AuditLog, DocumentTypeId, HistoryEntry, InboxItem, NotificationType, Permission } from "@/types";

export function currentActor() {
  const data = getData();
  const userId = useSession.getState().userId;
  const user = data.users.find((u) => u.id === userId) ?? data.users[0];
  const employee = data.employees.find((e) => e.id === user.employeeId)!;
  return { user, employee, role: ROLES[user.roleId], permissions: effectivePermissions(user.roleId, user.delegations) };
}

/** Erro de permissão funcional (a matriz é aplicada também nos serviços locais). */
export class PermissionError extends Error {
  constructor(message = "Operação não permitida para o seu perfil.") {
    super(message);
    this.name = "PermissionError";
  }
}

/**
 * Garante que o utilizador actual possui pelo menos uma das permissões indicadas.
 * Regista a tentativa recusada na auditoria e lança PermissionError.
 */
export function assertCan(permissions: Permission | Permission[], message?: string) {
  const list = Array.isArray(permissions) ? permissions : [permissions];
  const actor = currentActor();
  if (list.some((p) => actor.permissions.has(p))) return actor;
  useData.setState((d) => {
    d.auditLogs.unshift({ id: uid("aud"), at: nowIso(), actorId: actor.employee.id, roleId: actor.user.roleId, unitId: actor.employee.unitId, action: "acesso_negado", entityType: "sessao", entityId: null, entityLabel: `Operação recusada (${list.join(", ")})`, result: "negado", ip: "10.20.0.15", details: "Operação recusada pela matriz de permissões." });
  });
  throw new PermissionError(message);
}

export function nowIso() {
  return new Date().toISOString();
}

export function historyEntry(actorId: string, kind: HistoryEntry["kind"], action: string, description: string): HistoryEntry {
  return { id: uid("h"), at: nowIso(), actorId, kind, action, description };
}

export function pushAudit(d: DataState, action: AuditAction, entityType: AuditLog["entityType"], entityId: string | null, entityLabel: string, result: AuditLog["result"] = "sucesso", details = "Operação registada.") {
  const { employee, user } = currentActor();
  d.auditLogs.unshift({ id: uid("aud"), at: nowIso(), actorId: employee.id, roleId: user.roleId, unitId: employee.unitId, action, entityType, entityId, entityLabel, result, ip: "10.20.0.15", details });
}

export function pushNotification(d: DataState, recipientId: string, type: NotificationType, title: string, message: string, link: string | null) {
  if (!d.settings.notificationPrefs[type]) return;
  d.notifications.unshift({ id: uid("not"), recipientId, type, title, message, createdAt: nowIso(), read: false, link });
}

export function pushInbox(d: DataState, item: Omit<InboxItem, "id" | "receivedAt" | "read" | "state"> & { state?: InboxItem["state"] }) {
  // Um único item activo por destinatário/entidade.
  d.inbox = d.inbox.filter((i) => !(i.recipientId === item.recipientId && i.entityId === item.entityId && i.state !== "concluido"));
  d.inbox.unshift({ ...item, id: uid("inb"), receivedAt: nowIso(), read: false, state: item.state ?? "a_tratar" });
}

export function closeInbox(d: DataState, entityId: string, recipientId?: string, state: InboxItem["state"] = "concluido") {
  d.inbox.forEach((i) => {
    if (i.entityId === entityId && (!recipientId || i.recipientId === recipientId) && i.state !== "concluido") i.state = state;
  });
}

export function nextReference(d: DataState, prefix: string): string {
  const year = new Date().getFullYear();
  const key = `${prefix}/${year}`;
  const exists = (ref: string) => d.documents.some((x) => x.reference === ref) || d.processes.some((x) => x.reference === ref);
  let ref = "";
  do {
    d.sequences[key] = (d.sequences[key] ?? 0) + 1;
    ref = `${prefix}/${year}/${String(d.sequences[key]).padStart(d.settings.sequenceDigits, "0")}`;
  } while (exists(ref));
  return ref;
}

export function documentReference(d: DataState, unitId: string, typeId: DocumentTypeId): string {
  const dep = getDepartmentOf(d.units, unitId);
  return nextReference(d, `${dep?.code ?? "GER"}/${DOCUMENT_TYPES[typeId].code}`);
}

export function employeeName(d: DataState, id: string | null | undefined) {
  return d.employees.find((e) => e.id === id)?.name ?? "—";
}

export function headOf(d: DataState, unitId: string) {
  return d.units.find((u) => u.id === unitId)?.headId ?? "emp-pca";
}
