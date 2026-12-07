import * as React from "react";
import { ArrowRightLeft, HelpCircle, Inbox as InboxIcon, CheckCircle2, FilePen, FilePlus2, MessageSquare, PenTool, RotateCcw, Archive, XCircle, Eye, GitBranch, Stamp, Flag, ScrollText } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { formatDateTime, formatRelative } from "@/lib/utils/dates";
import type { Employee, HistoryEntry } from "@/types";
import { EmployeeAvatar } from "./avatar";

const KIND: Record<HistoryEntry["kind"], { Icon: typeof Eye; cls: string }> = {
  criacao: { Icon: FilePlus2, cls: "bg-accent text-primary" },
  edicao: { Icon: FilePen, cls: "bg-muted text-muted-foreground" },
  encaminhamento: { Icon: ArrowRightLeft, cls: "bg-info-soft text-info" },
  parecer: { Icon: ScrollText, cls: "bg-warning-soft text-[#b45309] dark:text-warning" },
  aprovacao: { Icon: CheckCircle2, cls: "bg-success-soft text-success" },
  rejeicao: { Icon: XCircle, cls: "bg-danger-soft text-danger" },
  devolucao: { Icon: RotateCcw, cls: "bg-danger-soft text-danger" },
  assinatura: { Icon: PenTool, cls: "bg-success-soft text-success" },
  arquivo: { Icon: Archive, cls: "bg-muted text-muted-foreground" },
  versao: { Icon: GitBranch, cls: "bg-accent text-primary" },
  consulta: { Icon: Eye, cls: "bg-muted text-muted-foreground" },
  conclusao: { Icon: Flag, cls: "bg-success-soft text-success" },
  comentario: { Icon: MessageSquare, cls: "bg-muted text-muted-foreground" },
  despacho: { Icon: Stamp, cls: "bg-accent text-primary" },
  esclarecimento: { Icon: HelpCircle, cls: "bg-warning-soft text-[#b45309] dark:text-warning" },
  registo: { Icon: InboxIcon, cls: "bg-info-soft text-info" },
};

export function ActivityTimeline({ items, employees, className, limit }: { items: HistoryEntry[]; employees: Map<string, Employee>; className?: string; limit?: number }) {
  const list = [...items].sort((a, b) => b.at.localeCompare(a.at)).slice(0, limit);
  return (
    <ol className={cn("relative space-y-4", className)}>
      {list.map((h, i) => {
        const k = KIND[h.kind] ?? KIND.consulta;
        const e = employees.get(h.actorId);
        return (
          <li key={h.id} className="relative flex gap-3">
            {i < list.length - 1 && <span className="absolute left-[15px] top-8 h-[calc(100%-8px)] w-px bg-border" aria-hidden />}
            <span className={cn("relative z-10 grid size-8 shrink-0 place-items-center rounded-full ring-4 ring-card [&_svg]:size-3.5", k.cls)}><k.Icon /></span>
            <div className="min-w-0 flex-1 pt-0.5">
              <div className="flex flex-wrap items-baseline gap-x-2">
                <p className="text-sm font-medium">{h.action}</p>
                <time className="text-xs text-muted-foreground" dateTime={h.at} title={formatDateTime(h.at)}>{formatRelative(h.at)}</time>
              </div>
              {h.description && <p className="mt-0.5 text-[13px] text-muted-foreground">{h.description}</p>}
              {e && (
                <div className="mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                  <EmployeeAvatar employee={e} size="xs" />
                  {e.name}
                  <span className="hidden sm:inline">· {formatDateTime(h.at)}</span>
                </div>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
