"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "sonner";
import { ArrowDownToLine, ArrowUpFromLine, CheckCircle2, FileDown, Plus, Share2, Stamp } from "lucide-react";
import { DOCUMENT_TYPES } from "@/config/document-types";
import { REGISTRY_DONE, REGISTRY_NATURE, REGISTRY_STATUS } from "@/config/labels";
import { PriorityBadge, StatusBadge } from "@/components/common/badges";
import { DataTable } from "@/components/common/data-table";
import { ClearFilters, FilterSelect } from "@/components/common/filters";
import { MetricCard } from "@/components/common/metric-card";
import { PageHeader } from "@/components/common/page-header";
import { Highlight, SearchInput } from "@/components/common/search-input";
import { ForwardRegistryDialog } from "@/components/registry/forward-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { UnderlineTabsList, UnderlineTabsTrigger, Tabs } from "@/components/ui/menu";
import { useAccess } from "@/hooks/use-access";
import { useLookups, useVisibleRegistries } from "@/hooks/use-visible";
import { can, canRegisterOfficial } from "@/lib/permissions";
import { formatDate, formatDateTime, toInputDate } from "@/lib/utils/dates";
import { downloadCsv } from "@/lib/utils/download";
import { normalize } from "@/lib/utils/format";
import type { Registry } from "@/types";

export type RegistryTab = "todos" | "entradas" | "saidas" | "recebidas" | "expedidas" | "pendentes" | "concluidos";

/** Cada separador corresponde a um critério único: as naturezas não se sobrepõem. */
export const REGISTRY_TABS: { id: RegistryTab; label: string; match: (r: Registry) => boolean }[] = [
  { id: "todos", label: "Todos os Registos", match: () => true },
  { id: "entradas", label: "Entradas", match: (r) => r.nature === "protocolo_entrada" },
  { id: "saidas", label: "Saídas", match: (r) => r.nature === "protocolo_saida" },
  { id: "recebidas", label: "Correspondências Recebidas", match: (r) => r.nature === "correspondencia_recebida" },
  { id: "expedidas", label: "Correspondências Expedidas", match: (r) => r.nature === "correspondencia_expedida" },
  { id: "pendentes", label: "Pendentes de Encaminhamento", match: (r) => r.status === "pendente_encaminhamento" },
  { id: "concluidos", label: "Concluídos", match: (r) => REGISTRY_DONE.includes(r.status) },
];

export function RegistryBook() {
  const ctx = useAccess();
  const router = useRouter();
  const sp = useSearchParams();
  const all = useVisibleRegistries();
  const { unit } = useLookups();
  const registrar = canRegisterOfficial(ctx);
  const initialTab = (REGISTRY_TABS.find((t) => t.id === sp.get("tab"))?.id ?? "todos") as RegistryTab;
  const [tab, setTab] = React.useState<RegistryTab>(initialTab);
  const [q, setQ] = React.useState(sp.get("q") ?? "");
  const [dep, setDep] = React.useState("");
  const [type, setType] = React.useState("");
  const [status, setStatus] = React.useState(sp.get("estado") ?? "");
  const [date, setDate] = React.useState("");
  const [fwd, setFwd] = React.useState<Registry | null>(null);

  const changeTab = (v: string) => {
    setTab(v as RegistryTab);
    const params = new URLSearchParams(sp.toString());
    if (v === "todos") params.delete("tab"); else params.set("tab", v);
    router.replace(`/protocolo-correspondencias${params.size ? `?${params}` : ""}`, { scroll: false });
  };

  const searchText = React.useCallback((r: Registry) => normalize([
    r.protocolNumber, r.reference, r.subject, r.sender, r.recipient, r.entity, r.externalReference ?? "",
    unit.get(r.unitId ?? "")?.name ?? "", DOCUMENT_TYPES[r.typeId].name, formatDate(r.registeredAt), formatDate(r.documentDate), REGISTRY_STATUS[r.status].label, REGISTRY_NATURE[r.nature].label,
  ].join(" ")), [unit]);

  const filtered = React.useMemo(() => all
    .filter((r) => !dep || r.unitId === dep)
    .filter((r) => !type || r.typeId === type)
    .filter((r) => !status || r.status === status)
    .filter((r) => !date || toInputDate(r.registeredAt) === date)
    .filter((r) => !q || searchText(r).includes(normalize(q))), [all, dep, type, status, date, q, searchText]);
  const current = REGISTRY_TABS.find((t) => t.id === tab)!;
  const list = React.useMemo(() => filtered.filter(current.match).sort((a, b) => b.registeredAt.localeCompare(a.registeredAt)), [filtered, current]);

  const columns = React.useMemo<ColumnDef<Registry, unknown>[]>(() => [
    { id: "num", header: "N.º de protocolo", accessorFn: (r) => r.protocolNumber, cell: ({ row: { original: r } }) => (
      <span className="flex items-center gap-2 whitespace-nowrap">
        {r.direction === "entrada" ? <ArrowDownToLine className="size-3.5 shrink-0 text-primary" aria-label="Entrada" /> : <ArrowUpFromLine className="size-3.5 shrink-0 text-info" aria-label="Saída" />}
        <span><span className="block font-mono text-[12.5px]"><Highlight text={r.protocolNumber} query={q} /></span><span className="block font-mono text-[11px] text-muted-foreground"><Highlight text={r.reference} query={q} /></span></span>
      </span>
    ) },
    { id: "nat", header: "Natureza", accessorFn: (r) => r.nature, cell: ({ row: { original: r } }) => <Badge tone={r.direction === "entrada" ? "brand" : "info"}>{REGISTRY_NATURE[r.nature].label}</Badge> },
    { id: "assunto", header: "Assunto", accessorFn: (r) => r.subject, cell: ({ row: { original: r } }) => <span className="line-clamp-2 min-w-[220px] font-medium"><Highlight text={r.subject} query={q} /></span> },
    { id: "ent", header: "Remetente / Destinatário", accessorFn: (r) => (r.direction === "entrada" ? r.sender : r.recipient), cell: ({ row: { original: r } }) => <span className="line-clamp-2 min-w-[160px] text-muted-foreground"><Highlight text={r.direction === "entrada" ? r.sender : r.recipient} query={q} /></span> },
    { id: "dep", header: "Departamento", accessorFn: (r) => unit.get(r.unitId ?? "")?.shortName ?? "—", cell: (c) => <span className="whitespace-nowrap">{c.getValue() as string}</span> },
    { id: "data", header: "Data", accessorFn: (r) => r.registeredAt, cell: (c) => <span className="whitespace-nowrap text-muted-foreground">{formatDateTime(c.getValue() as string)}</span> },
    { id: "prio", header: "Prioridade", accessorFn: (r) => r.priority, cell: ({ row: { original: r } }) => <PriorityBadge priority={r.priority} /> },
    { id: "estado", header: "Estado", accessorFn: (r) => r.status, cell: ({ row: { original: r } }) => <StatusBadge kind="registry" status={r.status} /> },
    { id: "acc", header: "", enableSorting: false, cell: ({ row: { original: r } }) => (
      <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
        {registrar && r.status === "pendente_encaminhamento" && <Button size="sm" variant="outline" onClick={() => setFwd(r)}><Share2 /> Encaminhar</Button>}
      </div>
    ) },
  ], [q, unit, registrar]);

  const kpi = {
    entradas: all.filter((r) => r.direction === "entrada").length,
    saidas: all.filter((r) => r.direction === "saida").length,
    pendentes: all.filter((r) => r.status === "pendente_encaminhamento").length,
    concluidos: all.filter((r) => REGISTRY_DONE.includes(r.status)).length,
  };
  const anyFilter = !!(q || dep || type || status || date);

  return (
    <div className="space-y-4">
      <PageHeader eyebrow="Gestão documental" title="Protocolo e Correspondências" description={registrar ? "Registo oficial das comunicações recebidas e expedidas, com numeração, encaminhamento e histórico únicos." : "Consulta das comunicações oficiais registadas pelo Secretariado."}
        actions={<>
          {can(ctx, "relatorios.consultar") && <Button variant="outline" onClick={() => { downloadCsv(list.map((r) => ({ Protocolo: r.protocolNumber, Referência: r.reference, Natureza: REGISTRY_NATURE[r.nature].label, Data: formatDateTime(r.registeredAt), Assunto: r.subject, Remetente: r.sender, Destinatário: r.recipient, Departamento: unit.get(r.unitId ?? "")?.name ?? "", Tipo: DOCUMENT_TYPES[r.typeId].name, Estado: REGISTRY_STATUS[r.status].label })), "protocolo-e-correspondencias"); toast.success("Lista exportada"); }}><FileDown /> Exportar</Button>}
          {registrar && <Button asChild data-testid="novo-registo"><Link href="/protocolo-correspondencias/novo"><Plus /> Novo Registo</Link></Button>}
        </>} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricCard label="Entradas" value={kpi.entradas} icon={<ArrowDownToLine />} hint="Protocolos e correspondências recebidas" />
        <MetricCard label="Saídas" value={kpi.saidas} icon={<ArrowUpFromLine />} hint="Protocolos e correspondências expedidas" />
        <MetricCard label="Pendentes de encaminhamento" value={kpi.pendentes} icon={<Share2 />} tone={kpi.pendentes ? "warning" : "default"} />
        <MetricCard label="Concluídos" value={kpi.concluidos} icon={<CheckCircle2 />} tone="success" />
      </div>
      <Card className="space-y-3 p-3">
        <Tabs value={tab} onValueChange={changeTab}>
          <UnderlineTabsList className="scrollbar-none w-full overflow-x-auto">
            {REGISTRY_TABS.map((t) => {
              const n = filtered.filter(t.match).length;
              return <UnderlineTabsTrigger key={t.id} value={t.id} className="whitespace-nowrap">{t.label}<span className="ml-1.5 rounded-full bg-muted px-1.5 text-[11px] tabular-nums text-muted-foreground" data-count={t.id}>{n}</span></UnderlineTabsTrigger>;
            })}
          </UnderlineTabsList>
        </Tabs>
        <div className="flex flex-wrap items-center gap-2">
          <SearchInput value={q} onChange={setQ} placeholder="N.º de protocolo, referência, assunto, remetente…" className="w-full sm:w-80" />
          <FilterSelect label="Departamento" value={dep} onChange={setDep} options={[...new Set(all.map((r) => r.unitId).filter(Boolean) as string[])].map((id) => ({ value: id, label: unit.get(id)?.name ?? id }))} />
          <FilterSelect label="Tipo" value={type} onChange={setType} options={[...new Set(all.map((r) => r.typeId))].map((t) => ({ value: t, label: DOCUMENT_TYPES[t].name }))} />
          <FilterSelect label="Estado" value={status} onChange={setStatus} options={Object.entries(REGISTRY_STATUS).map(([k, v]) => ({ value: k, label: v.label }))} />
          <Input type="date" aria-label="Data de registo" value={date} onChange={(e) => setDate(e.target.value)} className="h-9 w-auto" />
          <ClearFilters show={anyFilter} onClick={() => { setQ(""); setDep(""); setType(""); setStatus(""); setDate(""); }} />
        </div>
      </Card>
      <Card className="overflow-hidden">
        <DataTable data={list} columns={columns} getRowId={(r) => r.id} onRowClick={(r) => router.push(`/protocolo-correspondencias/${r.id}`)} pageSize={15} emptyIcon={<Stamp />} emptyTitle="Sem registos" />
      </Card>
      {!registrar && <p className="text-xs text-muted-foreground">O registo oficial, a atribuição de referências e o encaminhamento administrativo são efectuados exclusivamente pelo Secretário autorizado.</p>}
      <ForwardRegistryDialog registry={fwd} onClose={() => setFwd(null)} />
    </div>
  );
}
