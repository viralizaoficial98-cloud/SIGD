"use client";
import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { AnimatePresence } from "motion/react";
import { Bell, CheckCheck, Settings } from "lucide-react";
import { NOTIFICATION_TYPE } from "@/config/labels";
import { EmptyState } from "@/components/common/empty-state";
import { FilterSelect } from "@/components/common/filters";
import { PageHeader } from "@/components/common/page-header";
import { NotificationItem } from "@/components/layout/notification-panel";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/menu";
import { useMyNotifications } from "@/hooks/use-visible";
import { services } from "@/services";

export default function NotificacoesPage() {
  const all = useMyNotifications();
  const [tab, setTab] = React.useState<"todas" | "por_ler">("todas");
  const [type, setType] = React.useState("");
  const list = all.filter((n) => (tab === "todas" || !n.read) && (!type || n.type === type));
  const unread = all.filter((n) => !n.read).length;
  const today = new Date().toDateString();
  const groups = [
    { label: "Hoje", items: list.filter((n) => new Date(n.createdAt).toDateString() === today) },
    { label: "Anteriores", items: list.filter((n) => new Date(n.createdAt).toDateString() !== today) },
  ].filter((g) => g.items.length);

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <PageHeader eyebrow="Área pessoal" title="Notificações" description={`${unread} por ler · as notificações são simuladas e não são enviadas por e-mail.`} actions={<>
        <Button variant="outline" asChild><Link href="/configuracoes"><Settings /> Preferências</Link></Button>
        <Button disabled={!unread} onClick={() => { services.notifications.markAllRead(); toast.success("Todas marcadas como lidas"); }}><CheckCheck /> Marcar todas como lidas</Button>
      </>} />
      <Card className="flex flex-wrap items-center gap-2 p-3">
        <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)}><TabsList><TabsTrigger value="todas">Todas ({all.length})</TabsTrigger><TabsTrigger value="por_ler">Por ler ({unread})</TabsTrigger></TabsList></Tabs>
        <FilterSelect label="Tipo" value={type} onChange={setType} options={Object.entries(NOTIFICATION_TYPE).map(([value, t]) => ({ value, label: t.label }))} />
      </Card>
      {list.length === 0 && <Card><EmptyState icon={<Bell />} title="Está tudo em dia" description="Não existem notificações para os critérios seleccionados." /></Card>}
      {groups.map((g) => (
        <Card key={g.label} className="p-2">
          <p className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{g.label}</p>
          <ul className="space-y-0.5"><AnimatePresence initial={false}>{g.items.map((n) => <NotificationItem key={n.id} n={n} />)}</AnimatePresence></ul>
        </Card>
      ))}
    </div>
  );
}
