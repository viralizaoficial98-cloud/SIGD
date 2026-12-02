"use client";
import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "sonner";
import { ArrowDownToLine, ArrowUpFromLine, FileDown, Inbox, Send, Share2, Stamp } from "lucide-react";
import { DOCUMENT_TYPES } from "@/config/document-types";
import { PriorityBadge } from "@/components/common/badges";
import { DataTable } from "@/components/common/data-table";
import { FilterSelect } from "@/components/common/filters";
import { MetricCard } from "@/components/common/metric-card";
import { PageHeader } from "@/components/common/page-header";
import { PersonSelect } from "@/components/common/person-select";
import { SearchInput, Highlight } from "@/components/common/search-input";
import { ProtocolReceiptDialog } from "@/components/protocol/protocol-receipt";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader } from "@/components/ui/dialog";
import { Field, NativeSelect, Textarea } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/menu";
import { useAccess } from "@/hooks/use-access";
import { useLookups } from "@/hooks/use-visible";
import { can } from "@/lib/permissions";
import { formatDateTime } from "@/lib/utils/dates";
import { downloadCsv } from "@/lib/utils/download";
import { normalize } from "@/lib/utils/format";
import { services } from "@/services";
import { mutate, useData } from "@/stores/data-store";
import type { Protocol } from "@/types";

export function ProtocolBook() {
  const ctx = useAccess();
  const sp = useSearchParams();
  const protocols = useData((s) => s.protocols);
  const units = useData((s) => s.units);
  const { employee, unit } = useLookups();
  const [tab, setTab] = React.useState<"todos" | "entrada" | "saida" | "por_distribuir">("todos");
  const [q, setQ] = React.useState("");
  const [cls, setCls] = React.useState("");
  const [receipt, setReceipt] = React.useState<Protocol | null>(() => protocols.find((p) => p.id === sp.get("id")) ?? null);
  const [dist, setDist] = React.useState<Protocol | null>(null);
  const isSec = ctx && ["secretariado", "pca"].includes(ctx.role.id);

  const list = React.useMemo(() => protocols
    .filter((p) => tab === "todos" || (tab === "por_distribuir" ? p.direction === "entrada" && !p.distributed : p.direction === tab))
    .filter((p) => !cls || p.classification === cls)
    .filter((p) => !q || normalize(`${p.number} ${p.subject} ${p.sender} ${p.recipient}`).includes(normalize(q)))
    .sort((a, b) => b.registeredAt.localeCompare(a.registeredAt)), [protocols, tab, cls, q]);

  const today = new Date().toDateString();
  const columns = React.useMemo<ColumnDef<Protocol, unknown>[]>(() => [
    { id: "num", header: "Número", accessorFn: (p) => p.number, cell: ({ row: { original: p } }) => <span className="flex items-center gap-2 whitespace-nowrap font-mono text-[12.5px]">{p.direction === "entrada" ? <ArrowDownToLine className="size-3.5 text-primary" /> : <ArrowUpFromLine className="size-3.5 text-info" />}<Highlight text={p.number} query={q} /></span> },
    { id: "data", header: "Data", accessorFn: (p) => p.registeredAt, cell: (c) => <span className="whitespace-nowrap text-muted-foreground">{formatDateTime(c.getValue() as string)}</span> },
    { id: "assunto", header: "Assunto", accessorFn: (p) => p.subject, cell: ({ row: { original: p } }) => <span className="line-clamp-1 min-w-[220px] font-medium"><Highlight text={p.subject} query={q} /></span> },
    { id: "ent", header: "Remetente / Destinatário", accessorFn: (p) => (p.direction === "entrada" ? p.sender : p.recipient), cell: (c) => <span className="line-clamp-1 min-w-[160px] text-muted-foreground">{c.getValue() as string}</span> },
    { id: "class", header: "Classificação", accessorFn: (p) => DOCUMENT_TYPES[p.classification].name, cell: (c) => <span className="whitespace-nowrap">{c.getValue() as string}</span> },
    { id: "prio", header: "Prioridade", accessorFn: (p) => p.priority, cell: ({ row: { original: p } }) => <PriorityBadge priority={p.priority} /> },
    { id: "estado", header: "Estado", accessorFn: (p) => p.distributed, cell: ({ row: { original: p } }) => p.direction === "saida" ? <Badge tone="info" dot>Expedido</Badge> : p.distributed ? <Badge tone="success" dot>Distribuído · {unit.get(p.distributedToUnitId ?? "")?.shortName}</Badge> : <Badge tone="warning" dot>Por distribuir</Badge> },
    { id: "acc", header: "", enableSorting: false, cell: ({ row: { original: p } }) => (
      <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
        {p.direction === "entrada" && !p.distributed && isSec && <Button size="sm" variant="outline" onClick={() => setDist(p)}><Share2 /> Distribuir</Button>}
        <Button size="sm" variant="ghost" onClick={() => setReceipt(p)}><Stamp /> Comprovativo</Button>
      </div>
    ) },
  ], [q, unit, isSec]);

  return (
    <div className="space-y-4">
      <PageHeader eyebrow="Secretariado" title="Protocolo electrónico" description="Livro de registo de entradas e saídas com numeração sequencial automática."
        actions={
          <>
            {can(ctx, "exportar") && <Button variant="outline" onClick={() => { downloadCsv(list.map((p) => ({ Número: p.number, Data: formatDateTime(p.registeredAt), Sentido: p.direction, Assunto: p.subject, Remetente: p.sender, Destinatário: p.recipient, Classificação: DOCUMENT_TYPES[p.classification].name, Distribuído: p.distributed ? "Sim" : "Não" })), "livro-protocolo"); toast.success("Livro de protocolo exportado"); }}><FileDown /> Exportar</Button>}
            {isSec && <Button variant="outline" asChild><Link href="/protocolo/saida"><Send /> Registar saída</Link></Button>}
            {isSec && <Button asChild><Link href="/protocolo/entrada"><Inbox /> Registar entrada</Link></Button>}
          </>
        } />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricCard label="Registos de hoje" value={protocols.filter((p) => new Date(p.registeredAt).toDateString() === today).length} icon={<Stamp />} />
        <MetricCard label="Entradas" value={protocols.filter((p) => p.direction === "entrada").length} icon={<ArrowDownToLine />} />
        <MetricCard label="Saídas" value={protocols.filter((p) => p.direction === "saida").length} icon={<ArrowUpFromLine />} />
        <MetricCard label="Por distribuir" value={protocols.filter((p) => p.direction === "entrada" && !p.distributed).length} icon={<Share2 />} tone="warning" />
      </div>
      <Card className="flex flex-wrap items-center gap-2 p-3">
        <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)}>
          <TabsList>
            <TabsTrigger value="todos">Todos</TabsTrigger>
            <TabsTrigger value="entrada">Entradas</TabsTrigger>
            <TabsTrigger value="saida">Saídas</TabsTrigger>
            <TabsTrigger value="por_distribuir">Por distribuir</TabsTrigger>
          </TabsList>
        </Tabs>
        <SearchInput value={q} onChange={setQ} placeholder="Número, assunto, entidade…" className="w-full sm:w-72" />
        <FilterSelect label="Classificação" value={cls} onChange={setCls} options={Object.values(DOCUMENT_TYPES).map((t) => ({ value: t.id, label: t.name }))} />
      </Card>
      <Card className="overflow-hidden"><DataTable data={list} columns={columns} onRowClick={setReceipt} getRowId={(p) => p.id} pageSize={15} /></Card>
      <ProtocolReceiptDialog protocol={receipt} onOpenChange={(v) => !v && setReceipt(null)} />
      <DistributeDialog protocol={dist} onClose={() => setDist(null)} units={units.filter((u) => u.active && u.kind !== "seccao")} employeeName={(id) => employee.get(id)?.name ?? ""} />
    </div>
  );
}

function DistributeDialog({ protocol, onClose, units, employeeName }: { protocol: Protocol | null; onClose: () => void; units: { id: string; name: string; headId: string | null }[]; employeeName: (id: string) => string }) {
  const [unitId, setUnitId] = React.useState("");
  const [resp, setResp] = React.useState("");
  const [note, setNote] = React.useState("");
  React.useEffect(() => { setUnitId(""); setResp(""); setNote(""); }, [protocol]);
  React.useEffect(() => { const h = units.find((u) => u.id === unitId)?.headId; if (h) setResp(h); }, [unitId, units]);
  return (
    <Dialog open={!!protocol} onOpenChange={(v) => !v && onClose()}>
      <DialogContent size="md">
        <DialogHeader title="Distribuir correspondência" description={protocol ? `${protocol.number} — ${protocol.subject}` : ""} icon={<Share2 />} />
        <DialogBody className="space-y-4">
          <Field label="Unidade de destino" htmlFor="d-unit" required><NativeSelect id="d-unit" value={unitId} onChange={(e) => setUnitId(e.target.value)}><option value="">Seleccionar…</option>{units.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</NativeSelect></Field>
          <Field label="Responsável" htmlFor="d-resp" hint={resp ? `Sugerido: ${employeeName(resp)} (chefia da unidade)` : undefined} required><PersonSelect id="d-resp" value={resp} onChange={setResp} /></Field>
          <Field label="Instruções" htmlFor="d-note"><Textarea id="d-note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ex.: Para tratamento e resposta até ao prazo indicado." /></Field>
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button disabled={!unitId || !resp} onClick={() => {
            if (!protocol) return;
            if (protocol.correspondenceId) services.correspondence.distribute(protocol.correspondenceId, unitId, resp, note);
            else mutate((d) => { const x = d.protocols.find((y) => y.id === protocol.id); if (x) { x.distributed = true; x.distributedToUnitId = unitId; } });
            toast.success("Correspondência distribuída", { description: `Encaminhada para ${employeeName(resp)}` });
            onClose();
          }}><Share2 /> Distribuir</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
