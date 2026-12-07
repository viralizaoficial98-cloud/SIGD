"use client";
import { useMemo } from "react";
import { useShallow } from "zustand/react/shallow";
import { ROLES } from "@/config/roles";
import { permissionsOf, type AccessContext } from "@/lib/permissions";
import { useData } from "@/stores/data-store";
import { useSession } from "@/stores/session-store";

/** Utilizador actualmente seleccionado. */
export function useCurrentUser() {
  const userId = useSession((s) => s.userId);
  const users = useData((s) => s.users);
  const employees = useData((s) => s.employees);
  return useMemo(() => {
    const user = users.find((u) => u.id === userId);
    if (!user) return null;
    const employee = employees.find((e) => e.id === user.employeeId);
    if (!employee) return null;
    return { user, employee, role: ROLES[user.roleId], permissions: permissionsOf(user) };
  }, [userId, users, employees]);
}

/** Contexto de acesso (permissões simuladas) do utilizador actual. */
export function useAccess(): AccessContext | null {
  const current = useCurrentUser();
  const { units, approvals, inbox } = useData(useShallow((s) => ({ units: s.units, approvals: s.approvals, inbox: s.inbox })));
  return useMemo(() => {
    if (!current) return null;
    const me = current.employee.id;
    const involvedDocumentIds = new Set<string>();
    const involvedProcessIds = new Set<string>();
    approvals.forEach((a) => { if (a.approverId === me || a.requestedById === me) involvedDocumentIds.add(a.documentId); });
    inbox.forEach((i) => {
      if (i.recipientId !== me) return;
      if (i.entityType === "documento") involvedDocumentIds.add(i.entityId);
      if (i.entityType === "processo") involvedProcessIds.add(i.entityId);
    });
    return { ...current, units, involvedDocumentIds, involvedProcessIds };
  }, [current, units, approvals, inbox]);
}
