import { AlertTriangle, ArrowDown, ArrowUp, Clock, Lock, Minus, ShieldAlert, ShieldCheck, Flame } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { APPROVAL_STATUS, CONFIDENTIALITY, CONTRACT_STATUS, CORRESPONDENCE_STATUS, DOCUMENT_STATUS, MEETING_STATUS, PRIORITY, PROCESS_STATUS, TASK_STATUS } from "@/config/labels";
import { deadlineLabel, deadlineState } from "@/lib/utils/dates";
import { cn } from "@/lib/utils/cn";
import type { ApprovalStatus, Confidentiality, ContractStatus, CorrespondenceStatus, DocumentStatus, MeetingStatus, Priority, ProcessStatus, TaskStatus } from "@/types";

type Kind = "document" | "process" | "contract" | "correspondence" | "task" | "approval" | "meeting";
const MAP = { document: DOCUMENT_STATUS, process: PROCESS_STATUS, contract: CONTRACT_STATUS, correspondence: CORRESPONDENCE_STATUS, task: TASK_STATUS, approval: APPROVAL_STATUS, meeting: MEETING_STATUS } as const;

export function StatusBadge({ status, kind = "document", className }: { status: DocumentStatus | ProcessStatus | ContractStatus | CorrespondenceStatus | TaskStatus | ApprovalStatus | MeetingStatus; kind?: Kind; className?: string }) {
  const info = (MAP[kind] as Record<string, { label: string; tone: Parameters<typeof Badge>[0]["tone"] }>)[status] ?? { label: status, tone: "neutral" };
  return <Badge tone={info.tone} dot className={className}>{info.label}</Badge>;
}

export function PriorityBadge({ priority, className, compact }: { priority: Priority; className?: string; compact?: boolean }) {
  const info = PRIORITY[priority];
  const Icon = priority === "urgente" ? Flame : priority === "alta" ? ArrowUp : priority === "baixa" ? ArrowDown : Minus;
  return (
    <span className={cn("inline-flex items-center gap-1 text-xs font-medium", { "text-danger": priority === "urgente", "text-[#b45309] dark:text-warning": priority === "alta", "text-muted-foreground": priority === "baixa" || priority === "normal" }, className)}>
      <Icon className="size-3.5" aria-hidden />
      {!compact && info.label}
    </span>
  );
}

export function ConfidentialityBadge({ level, className, compact }: { level: Confidentiality; className?: string; compact?: boolean }) {
  const info = CONFIDENTIALITY[level];
  const Icon = level >= 4 ? ShieldAlert : level === 3 ? Lock : ShieldCheck;
  return (
    <Badge tone={info.tone} className={className} title={info.description}>
      <Icon className="size-3" aria-hidden />
      {compact ? info.short : info.label}
    </Badge>
  );
}

export function DeadlineBadge({ deadline, done, className }: { deadline: string | null; done?: boolean; className?: string }) {
  if (!deadline) return <span className={cn("text-xs text-muted-foreground", className)}>Sem prazo</span>;
  const state = deadlineState(deadline, new Date(), done);
  if (done) return <span className={cn("text-xs text-muted-foreground", className)}>—</span>;
  const tone = state === "atrasado" ? "danger" : state === "hoje" || state === "proximo" ? "warning" : "muted";
  const Icon = state === "atrasado" ? AlertTriangle : Clock;
  return (
    <Badge tone={tone} className={className}>
      <Icon className="size-3" aria-hidden />
      {deadlineLabel(deadline)}
    </Badge>
  );
}
