/* Utilitários partilhados pelos testes unitários. */
import { ROLES } from "@/config/roles";
import { permissionsOf, type AccessContext } from "@/lib/permissions";
import type { SeedData } from "@/mocks/seed";

/** Constrói o contexto de acesso de uma conta de demonstração a partir dos dados. */
export function contextFor(data: Pick<SeedData, "users" | "employees" | "units" | "approvals" | "inbox">, userId: string): AccessContext {
  const user = data.users.find((u) => u.id === userId);
  if (!user) throw new Error(`Conta inexistente: ${userId}`);
  const employee = data.employees.find((e) => e.id === user.employeeId)!;
  const involvedDocumentIds = new Set<string>();
  const involvedProcessIds = new Set<string>();
  data.approvals.forEach((a) => { if (a.approverId === employee.id || a.requestedById === employee.id) involvedDocumentIds.add(a.documentId); });
  data.inbox.forEach((i) => {
    if (i.recipientId !== employee.id) return;
    if (i.entityType === "documento") involvedDocumentIds.add(i.entityId);
    if (i.entityType === "processo") involvedProcessIds.add(i.entityId);
  });
  return { user, employee, role: ROLES[user.roleId], permissions: permissionsOf(user), units: data.units, involvedDocumentIds, involvedProcessIds };
}
