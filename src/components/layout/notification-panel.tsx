"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { AlarmClock, Bell, BellRing, CalendarPlus, CheckCheck, CheckCircle2, FilePlus2, FileSignature, Forward, HelpCircle, ListPlus, MessageSquareText, Megaphone, RotateCcw, TimerOff } from "lucide-react";
import { NOTIFICATION_TYPE } from "@/config/labels";
import { EmptyState } from "@/components/common/empty-state";
import { Button } from "@/components/ui/button";
import { Dialog, DialogTitle, SheetContent } from "@/components/ui/dialog";
import { useMyNotifications } from "@/hooks/use-visible";
import { cn } from "@/lib/utils/cn";
import { formatDateTime, formatRelative } from "@/lib/utils/dates";
import { services } from "@/services";
import { useSession } from "@/stores/session-store";
import type { Notification, NotificationType } from "@/types";

export const NOTIF_ICON: Record<NotificationType, typeof Bell> = {
  novo_documento: FilePlus2,
  documento_encaminhado: Forward,
  aprovacao_solicitada: BellRing,
  documento_aprovado: CheckCircle2,
  documento_devolvido: RotateCcw,
  processo_atrasado: TimerOff,
  prazo_proximo: AlarmClock,
  contrato_a_vencer: FileSignature,
  nova_tarefa: ListPlus,
  nova_reuniao: CalendarPlus,
  comunicado: Megaphone,
  nova_mensagem: MessageSquareText,
  esclarecimento: HelpCircle,
};

const TONE_BG: Record<string, string> = {
  brand: "bg-accent text-primary",
  info: "bg-info-soft text-info",
  warning: "bg-warning-soft text-[#b45309] dark:text-warning",
  success: "bg-success-soft text-success",
  danger: "bg-danger-soft text-danger",
  neutral: "bg-muted text-muted-foreground",
  muted: "bg-muted text-muted-foreground",
  orange: "bg-warning-soft text-[#c2410c] dark:text-warning",
};

export function NotificationItem({ n, onOpen }: { n: Notification; onOpen?: () => void }) {
  const Icon = NOTIF_ICON[n.type] ?? Bell;
  const tone = NOTIFICATION_TYPE[n.type]?.tone ?? "neutral";
  const router = useRouter();
  return (
    <motion.li layout initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.25 }}>
      <button
        onClick={() => {
          services.notifications.markRead(n.id);
          if (n.link) { onOpen?.(); router.push(n.link); }
        }}
        className={cn("flex w-full gap-3 rounded-xl px-3 py-3 text-left transition hover:bg-muted", !n.read && "bg-accent/40")}
      >
        <span className={cn("grid size-9 shrink-0 place-items-center rounded-lg", TONE_BG[tone])}><Icon className="size-4" /></span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className="truncate text-sm font-medium">{n.title}</span>
            {!n.read && <span className="size-2 shrink-0 rounded-full bg-primary" aria-label="Por ler" />}
          </span>
          <span className="mt-0.5 line-clamp-2 block text-[13px] text-muted-foreground">{n.message}</span>
          <span className="mt-1 block text-[11px] text-muted-foreground/80" title={formatDateTime(n.createdAt)}>{NOTIFICATION_TYPE[n.type]?.label} · {formatRelative(n.createdAt)}</span>
        </span>
      </button>
    </motion.li>
  );
}

export function NotificationPanel() {
  const open = useSession((s) => s.notificationsOpen);
  const setOpen = useSession((s) => s.setNotificationsOpen);
  const list = useMyNotifications();
  const [tab, setTab] = React.useState<"todas" | "naolidas">("naolidas");
  const shown = tab === "todas" ? list : list.filter((n) => !n.read);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <SheetContent width="max-w-md" aria-describedby={undefined}>
        <div className="flex items-center justify-between border-b border-border px-5 py-4 pr-12">
          <div>
            <DialogTitle className="text-base font-semibold">Notificações</DialogTitle>
            <p className="text-xs text-muted-foreground">{list.filter((n) => !n.read).length} por ler</p>
          </div>
          <Button variant="ghost" size="sm" onClick={() => services.notifications.markAllRead()}><CheckCheck /> Marcar todas</Button>
        </div>
        <div className="flex gap-1 px-5 pt-3">
          {(["naolidas", "todas"] as const).map((t) => (
            <button key={t} onClick={() => setTab(t)} className={cn("rounded-md px-3 py-1.5 text-xs font-medium", tab === t ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted")}>{t === "todas" ? "Todas" : "Não lidas"}</button>
          ))}
        </div>
        <ul className="flex-1 space-y-1 overflow-y-auto p-3 scrollbar-thin">
          <AnimatePresence initial={false}>
            {shown.slice(0, 40).map((n) => <NotificationItem key={n.id} n={n} onOpen={() => setOpen(false)} />)}
          </AnimatePresence>
          {shown.length === 0 && <EmptyState icon={<Bell />} title="Está tudo em dia" description="Não existem notificações por ler." compact />}
        </ul>
        <div className="border-t border-border p-3">
          <Button variant="outline" className="w-full" asChild><Link href="/notificacoes" onClick={() => setOpen(false)}>Ver centro de notificações</Link></Button>
        </div>
      </SheetContent>
    </Dialog>
  );
}
