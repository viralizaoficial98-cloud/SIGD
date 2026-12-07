"use client";
import { useMemo } from "react";
import type { BadgeKey } from "@/config/navigation";
import { useAccess } from "@/hooks/use-access";
import { useUnreadMessages } from "@/hooks/use-messages";
import { useMyInbox, useMyNotifications, useMyPendingApprovals, useVisibleContracts, useVisibleProcesses, useVisibleRegistries } from "@/hooks/use-visible";
import { canRegisterOfficial } from "@/lib/permissions";
import { contractsExpiring, isProcActive } from "@/lib/metrics";
import { useData } from "@/stores/data-store";

export function useNavBadges(): Record<BadgeKey, number> {
  const ctx = useAccess();
  const inbox = useMyInbox();
  const notifications = useMyNotifications();
  const approvals = useMyPendingApprovals();
  const processes = useVisibleProcesses();
  const contracts = useVisibleContracts();
  const registries = useVisibleRegistries();
  const messages = useUnreadMessages();
  const tasks = useData((s) => s.tasks);
  return useMemo(() => {
    const me = ctx?.employee.id;
    return {
      inbox: inbox.filter((i) => !i.read && i.state !== "concluido").length,
      notifications: notifications.filter((n) => !n.read).length,
      approvals: approvals.length,
      tasks: tasks.filter((t) => t.assigneeId === me && t.status !== "concluido").length,
      // Secretário autorizado: registos por encaminhar; restantes: registos a seu cargo sem recepção confirmada.
      registry: canRegisterOfficial(ctx)
        ? registries.filter((r) => r.status === "pendente_encaminhamento").length
        : registries.filter((r) => r.responsibleId === me && !r.receiptConfirmed && r.status === "em_tratamento").length,
      messages,
      processes: processes.filter((p) => p.currentResponsibleId === me && isProcActive(p)).length,
      contracts: contractsExpiring(contracts).length,
    };
  }, [ctx, inbox, notifications, approvals, tasks, registries, messages, processes, contracts]);
}
