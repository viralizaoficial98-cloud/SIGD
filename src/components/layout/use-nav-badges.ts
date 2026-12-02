"use client";
import { useMemo } from "react";
import type { BadgeKey } from "@/config/navigation";
import { useAccess } from "@/hooks/use-access";
import { useMyInbox, useMyNotifications, useMyPendingApprovals, useVisibleContracts, useVisibleProcesses } from "@/hooks/use-visible";
import { contractsExpiring, isProcActive } from "@/lib/metrics";
import { useData } from "@/stores/data-store";

export function useNavBadges(): Record<BadgeKey, number> {
  const ctx = useAccess();
  const inbox = useMyInbox();
  const notifications = useMyNotifications();
  const approvals = useMyPendingApprovals();
  const processes = useVisibleProcesses();
  const contracts = useVisibleContracts();
  const tasks = useData((s) => s.tasks);
  const protocols = useData((s) => s.protocols);
  const correspondences = useData((s) => s.correspondences);
  return useMemo(() => {
    const me = ctx?.employee.id;
    return {
      inbox: inbox.filter((i) => !i.read && i.state !== "concluido").length,
      notifications: notifications.filter((n) => !n.read).length,
      approvals: approvals.length,
      tasks: tasks.filter((t) => t.assigneeId === me && t.status !== "concluido").length,
      protocol: ctx?.role.id === "secretariado" ? protocols.filter((p) => !p.distributed).length : 0,
      correspondence: correspondences.filter((c) => c.responsibleId === me && c.status === "pendente").length,
      processes: processes.filter((p) => p.currentResponsibleId === me && isProcActive(p)).length,
      contracts: contractsExpiring(contracts).length,
    };
  }, [ctx, inbox, notifications, approvals, tasks, protocols, correspondences, processes, contracts]);
}
