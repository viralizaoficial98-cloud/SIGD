"use client";
import * as React from "react";
import Link from "next/link";
import { BookCheck } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { MetricCard } from "@/components/common/metric-card";
import { PageHeader } from "@/components/common/page-header";
import { SearchInput } from "@/components/common/search-input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/menu";
import { useLookups, useVisibleMeetings } from "@/hooks/use-visible";
import { formatDate } from "@/lib/utils/dates";
import { normalize, stripHtml } from "@/lib/utils/format";

const LABEL = { por_elaborar: ["Por elaborar", "muted"], rascunho: ["Rascunho", "neutral"], em_aprovacao: ["Em aprovação", "warning"], publicada: ["Publicada", "success"] } as const;

export default function ActasPage() {
  const meetings = useVisibleMeetings();
  const { employee } = useLookups();
  const [tab, setTab] = React.useState("todas");
  const [q, setQ] = React.useState("");
  const withMinutes = meetings.filter((m) => m.status !== "cancelada" && (m.minutes.status !== "por_elaborar" || new Date(m.endDate) < new Date()));
  const list = withMinutes.filter((m) => tab === "todas" || m.minutes.status === tab).filter((m) => !q || normalize(`${m.title} ${stripHtml(m.minutes.content)}`).includes(normalize(q))).sort((a, b) => b.date.localeCompare(a.date));
  return (
    <div className="space-y-4">
      <PageHeader eyebrow="Gestão institucional" title="Actas" description="Elaboração, aprovação e publicação das actas das reuniões." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {(Object.keys(LABEL) as (keyof typeof LABEL)[]).map((k) => <MetricCard key={k} label={LABEL[k][0]} value={withMinutes.filter((m) => m.minutes.status === k).length} icon={<BookCheck />} tone={k === "em_aprovacao" ? "warning" : k === "publicada" ? "success" : "default"} />)}
      </div>
      <Card className="flex flex-wrap items-center gap-2 p-3">
        <Tabs value={tab} onValueChange={setTab}><TabsList><TabsTrigger value="todas">Todas</TabsTrigger><TabsTrigger value="rascunho">Rascunho</TabsTrigger><TabsTrigger value="em_aprovacao">Em aprovação</TabsTrigger><TabsTrigger value="publicada">Publicadas</TabsTrigger></TabsList></Tabs>
        <SearchInput value={q} onChange={setQ} placeholder="Pesquisar no conteúdo das actas…" className="w-full sm:w-80" />
      </Card>
      {list.length === 0 && <Card><EmptyState icon={<BookCheck />} title="Sem actas" /></Card>}
      <Card className="divide-y divide-border">
        {list.map((m) => (
          <Link key={m.id} href={`/reunioes/${m.id}`} className="flex flex-col gap-2 px-5 py-4 transition hover:bg-muted/40 sm:flex-row sm:items-center">
            <BookCheck className="hidden size-5 shrink-0 text-primary sm:block" />
            <div className="min-w-0 flex-1">
              <p className="font-medium">Acta — {m.title}</p>
              <p className="line-clamp-1 text-[13px] text-muted-foreground">{stripHtml(m.minutes.content).slice(0, 180) || "Acta ainda sem conteúdo."}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{m.kind} · {formatDate(m.date)} · {m.deliberations.length} deliberações{m.minutes.approvedById ? ` · aprovada por ${employee.get(m.minutes.approvedById)?.name}` : ""}</p>
            </div>
            <Badge tone={LABEL[m.minutes.status][1]} dot>{LABEL[m.minutes.status][0]}</Badge>
          </Link>
        ))}
      </Card>
    </div>
  );
}
