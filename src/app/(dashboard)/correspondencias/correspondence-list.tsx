"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import type { ColumnDef } from "@tanstack/react-table";
import { ArrowDownToLine, ArrowLeftRight, ArrowUpFromLine, Mail, Plus } from "lucide-react";
import { CORRESPONDENCE_STATUS } from "@/config/labels";
import { EmployeeAvatar } from "@/components/common/avatar";
import { DeadlineBadge, PriorityBadge, StatusBadge } from "@/components/common/badges";
import { DataTable } from "@/components/common/data-table";
import { FilterSelect } from "@/components/common/filters";
import { PageHeader } from "@/components/common/page-header";
import { Highlight, SearchInput } from "@/components/common/search-input";
import { RegisterCorrespondenceForm } from "@/components/protocol/register-form";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogBody, DialogContent, DialogHeader } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/menu";
import { useAccess } from "@/hooks/use-access";
import { useLookups, useVisibleCorrespondences } from "@/hooks/use-visible";
import { can } from "@/lib/permissions";
import { formatDate } from "@/lib/utils/dates";
import { normalize } from "@/lib/utils/format";
import type { Correspondence, CorrespondenceDirection } from "@/types";

const DIR_ICON = { recebida: <ArrowDownToLine className="size-3.5 text-primary" />, expedida: <ArrowUpFromLine className="size-3.5 text-info" />, interna: <ArrowLeftRight className="size-3.5 text-muted-foreground" /> };

export function CorrespondenceList({ preset }: { preset?: CorrespondenceDirection }) {
  const router = useRouter();
  const ctx = useAccess();
  const all = useVisibleCorrespondences();
  const { employee, unit } = useLookups();
  const [dir, setDir] = React.useState<string>(preset ?? "todas");
  const [q, setQ] = React.useState("");
  const [status, setStatus] = React.useState("");
  const [newDir, setNewDir] = React.useState<CorrespondenceDirection | null>(null);

  const list = React.useMemo(() => all
    .filter((c) => dir === "todas" || c.direction === dir)
    .filter((c) => !status || c.status === status)
    .filter((c) => !q || normalize(`${c.reference} ${c.subject} ${c.sender} ${c.recipient}`).includes(normalize(q)))
    .sort((a, b) => b.date.localeCompare(a.date)), [all, dir, status, q]);

  const columns = React.useMemo<ColumnDef<Correspondence, unknown>[]>(() => [
    { id: "ref", header: "Referência", accessorFn: (c) => c.reference, cell: ({ row: { original: c } }) => <span className="flex items-center gap-2 whitespace-nowrap font-mono text-[12.5px]">{DIR_ICON[c.direction]}<Highlight text={c.reference} query={q} /></span> },
    { id: "assunto", header: "Assunto", accessorFn: (c) => c.subject, cell: ({ row: { original: c } }) => <div className="min-w-[240px]"><p className="line-clamp-1 font-medium"><Highlight text={c.subject} query={q} /></p><p className="line-clamp-1 text-xs text-muted-foreground">{c.direction === "recebida" ? `De: ${c.sender}` : `Para: ${c.recipient}`}</p></div> },
    { id: "data", header: "Data", accessorFn: (c) => c.date, cell: (x) => <span className="whitespace-nowrap text-muted-foreground">{formatDate(x.getValue() as string)}</span> },
    { id: "unidade", header: "Unidade", accessorFn: (c) => unit.get(c.unitId)?.shortName, cell: (x) => <span className="whitespace-nowrap">{x.getValue() as string}</span> },
    { id: "resp", header: "Responsável", accessorFn: (c) => employee.get(c.responsibleId)?.name, cell: ({ row: { original: c } }) => <span className="flex items-center gap-2 whitespace-nowrap"><EmployeeAvatar employee={employee.get(c.responsibleId)} size="xs" />{employee.get(c.responsibleId)?.name.split(" ").slice(0, 2).join(" ")}</span> },
    { id: "prio", header: "Prioridade", accessorFn: (c) => c.priority, cell: ({ row: { original: c } }) => <PriorityBadge priority={c.priority} /> },
    { id: "estado", header: "Estado", accessorFn: (c) => c.status, cell: ({ row: { original: c } }) => <StatusBadge kind="correspondence" status={c.status} /> },
    { id: "prazo", header: "Prazo de resposta", accessorFn: (c) => c.responseDeadline ?? "9", cell: ({ row: { original: c } }) => <DeadlineBadge deadline={c.responseDeadline} done={["respondida", "concluida", "arquivada"].includes(c.status)} /> },
  ], [q, unit, employee]);

  const title = preset === "recebida" ? "Correspondência recebida" : preset === "expedida" ? "Correspondência expedida" : "Correspondências";
  const canRegister = can(ctx, "criar") && ctx && ["secretariado", "pca", "chefe_dep", "chefe_sec", "admin_af", "admin_op"].includes(ctx.role.id);

  return (
    <div className="space-y-4">
      <PageHeader eyebrow="Gestão documental" title={title} description="Registo, distribuição, resposta e acompanhamento de prazos de correspondência."
        actions={canRegister ? (
          <>
            <Button variant="outline" onClick={() => setNewDir("expedida")}><ArrowUpFromLine /> Nova expedida</Button>
            <Button onClick={() => setNewDir("recebida")}><Plus /> Registar recebida</Button>
          </>
        ) : null} />
      <Card className="flex flex-wrap items-center gap-2 p-3">
        {!preset && (
          <Tabs value={dir} onValueChange={setDir}>
            <TabsList>
              <TabsTrigger value="todas">Todas <span className="ml-1 text-xs text-muted-foreground">{all.length}</span></TabsTrigger>
              <TabsTrigger value="recebida">Recebidas</TabsTrigger>
              <TabsTrigger value="expedida">Expedidas</TabsTrigger>
              <TabsTrigger value="interna">Internas</TabsTrigger>
            </TabsList>
          </Tabs>
        )}
        <SearchInput value={q} onChange={setQ} placeholder="Referência, assunto, entidade…" className="w-full sm:w-72" />
        <FilterSelect label="Estado" value={status} onChange={setStatus} options={Object.entries(CORRESPONDENCE_STATUS).map(([value, s]) => ({ value, label: s.label }))} />
        <span className="ml-auto text-xs text-muted-foreground">{list.length} registos</span>
      </Card>
      <Card className="overflow-hidden"><DataTable data={list} columns={columns} onRowClick={(c) => router.push(`/correspondencias/${c.id}`)} getRowId={(c) => c.id} emptyIcon={<Mail />} /></Card>
      <Dialog open={!!newDir} onOpenChange={(v) => !v && setNewDir(null)}>
        <DialogContent size="xl">
          <DialogHeader title={newDir === "recebida" ? "Registar correspondência recebida" : "Registar correspondência expedida"} description="É atribuído automaticamente um número de protocolo." icon={<Mail />} />
          <DialogBody className="max-h-[75vh] overflow-y-auto">{newDir && <RegisterCorrespondenceForm key={newDir} direction={newDir} compact />}</DialogBody>
        </DialogContent>
      </Dialog>
    </div>
  );
}
