"use client";
import { useMemo } from "react";
import { canViewContract, canViewCorrespondence, canViewDocument, canViewMeeting, canViewProcess } from "@/lib/permissions";
import { useData } from "@/stores/data-store";
import { useAccess } from "./use-access";

/* Listagens já filtradas pelas permissões simuladas do perfil activo. */

export function useVisibleDocuments() {
  const ctx = useAccess();
  const documents = useData((s) => s.documents);
  return useMemo(() => documents.filter((d) => canViewDocument(ctx, d)), [ctx, documents]);
}

export function useVisibleProcesses() {
  const ctx = useAccess();
  const processes = useData((s) => s.processes);
  return useMemo(() => processes.filter((p) => canViewProcess(ctx, p)), [ctx, processes]);
}

export function useVisibleContracts() {
  const ctx = useAccess();
  const contracts = useData((s) => s.contracts);
  return useMemo(() => contracts.filter((c) => canViewContract(ctx, c)), [ctx, contracts]);
}

export function useVisibleCorrespondences() {
  const ctx = useAccess();
  const list = useData((s) => s.correspondences);
  return useMemo(() => list.filter((c) => canViewCorrespondence(ctx, c)), [ctx, list]);
}

export function useVisibleMeetings() {
  const ctx = useAccess();
  const list = useData((s) => s.meetings);
  return useMemo(() => list.filter((m) => canViewMeeting(ctx, m)), [ctx, list]);
}

export function useMyNotifications() {
  const ctx = useAccess();
  const list = useData((s) => s.notifications);
  return useMemo(() => list.filter((n) => n.recipientId === ctx?.employee.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [ctx, list]);
}

export function useMyInbox() {
  const ctx = useAccess();
  const list = useData((s) => s.inbox);
  return useMemo(() => list.filter((i) => i.recipientId === ctx?.employee.id).sort((a, b) => b.receivedAt.localeCompare(a.receivedAt)), [ctx, list]);
}

export function useMyPendingApprovals() {
  const ctx = useAccess();
  const list = useData((s) => s.approvals);
  return useMemo(() => list.filter((a) => a.approverId === ctx?.employee.id && a.status === "pendente"), [ctx, list]);
}

/** Mapas de consulta rápida por identificador. */
export function useLookups() {
  const employees = useData((s) => s.employees);
  const units = useData((s) => s.units);
  const documents = useData((s) => s.documents);
  const processes = useData((s) => s.processes);
  return useMemo(() => ({
    employee: new Map(employees.map((e) => [e.id, e])),
    unit: new Map(units.map((u) => [u.id, u])),
    document: new Map(documents.map((d) => [d.id, d])),
    process: new Map(processes.map((p) => [p.id, p])),
  }), [employees, units, documents, processes]);
}
