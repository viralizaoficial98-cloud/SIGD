"use client";
import * as React from "react";
import Link from "next/link";
import { AlertTriangle, Building2, FileText, FolderKanban, Network, Plus, Users } from "lucide-react";
import { EmployeeAvatar } from "@/components/common/avatar";
import { FilterSelect } from "@/components/common/filters";
import { MetricCard } from "@/components/common/metric-card";
import { PageHeader } from "@/components/common/page-header";
import { SearchInput } from "@/components/common/search-input";
import { UnitFormDialog } from "@/components/organization/unit-dialogs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/misc";
import { useAccess } from "@/hooks/use-access";
import { complianceRate, isDocOpen, isDocOverdue, isProcActive, isProcOverdue } from "@/lib/metrics";
import { getAdministrationOf, getChildren, getSubtreeIds } from "@/lib/org";
import { can } from "@/lib/permissions";
import { normalize } from "@/lib/utils/format";
import { useData } from "@/stores/data-store";

export default function DepartamentosPage() {
  const ctx = useAccess();
  const units = useData((s) => s.units);
  const employees = useData((s) => s.employees);
  const documents = useData((s) => s.documents);
  const processes = useData((s) => s.processes);
  const [q, setQ] = React.useState("");
  const [adm, setAdm] = React.useState("");
  const [open, setOpen] = React.useState(false);
  const now = new Date();
  const administrations = units.filter((u) => u.kind === "administracao" || u.kind === "gabinete" || u.kind === "orgao");

  const rows = units
    .filter((u) => u.kind === "departamento" || u.kind === "gabinete")
    .filter((u) => !adm || getAdministrationOf(units, u.id)?.id === adm || u.parentId === adm)
    .filter((u) => !q || normalize(`${u.name} ${u.code}`).includes(normalize(q)))
    .map((u) => {
      const ids = getSubtreeIds(units, u.id);
      const docs = documents.filter((d) => ids.has(d.unitId));
      const procs = processes.filter((p) => ids.has(p.originUnitId));
      return {
        u,
        head: employees.find((e) => e.id === u.headId),
        people: employees.filter((e) => ids.has(e.unitId)).length,
        sections: getChildren(units, u.id).length,
        open: docs.filter(isDocOpen).length,
        procs: procs.filter(isProcActive).length,
        late: docs.filter((d) => isDocOverdue(d, now)).length + procs.filter((p) => isProcOverdue(p, now)).length,
        compliance: Math.round(complianceRate(docs)),
      };
    });

  return (
    <div className="space-y-4">
      <PageHeader eyebrow="Estrutura" title="Departamentos" description="Unidades orgânicas, responsáveis, efectivos e indicadores documentais." actions={<>
        <Button variant="outline" asChild><Link href="/organograma"><Network /> Ver organograma</Link></Button>
        {can(ctx, "departamentos.administrar") && <Button onClick={() => setOpen(true)}><Plus /> Nova unidade</Button>}
      </>} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricCard label="Departamentos e gabinetes" value={rows.length} icon={<Building2 />} />
        <MetricCard label="Colaboradores abrangidos" value={rows.reduce((a, r) => a + r.people, 0)} icon={<Users />} />
        <MetricCard label="Documentos em aberto" value={rows.reduce((a, r) => a + r.open, 0)} icon={<FileText />} href="/documentos" />
        <MetricCard label="Pendências atrasadas" value={rows.reduce((a, r) => a + r.late, 0)} icon={<AlertTriangle />} tone="warning" href="/documentos?filtro=atrasados" />
      </div>
      <Card className="flex flex-wrap items-center gap-2 p-3">
        <SearchInput value={q} onChange={setQ} placeholder="Pesquisar departamento…" className="w-full sm:w-72" />
        <FilterSelect label="Órgão / administração" value={adm} onChange={setAdm} options={administrations.map((u) => ({ value: u.id, label: u.shortName }))} />
      </Card>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {rows.map((r) => (
          <Link key={r.u.id} href={`/departamentos/${r.u.id}`} className="group flex flex-col rounded-xl border border-border bg-card p-4 shadow-card transition hover:-translate-y-0.5 hover:shadow-pop">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{r.u.code} · {units.find((x) => x.id === r.u.parentId)?.shortName}</p>
                <p className="text-[15px] font-semibold leading-snug group-hover:text-primary">{r.u.name}</p>
              </div>
              {!r.u.active && <Badge tone="muted">Inactiva</Badge>}
              {r.late > 0 && r.u.active && <Badge tone="warning" dot>{r.late} atrasados</Badge>}
            </div>
            <div className="mt-3 flex items-center gap-2 text-[13px]"><EmployeeAvatar employee={r.head} size="sm" /><div className="min-w-0"><p className="truncate font-medium">{r.head?.name ?? "Por designar"}</p><p className="truncate text-xs text-muted-foreground">{r.head?.position}</p></div></div>
            <div className="mt-4 grid grid-cols-4 gap-2 text-center text-xs">
              <div><p className="text-base font-semibold tabular-nums">{r.people}</p><p className="text-muted-foreground">Pessoas</p></div>
              <div><p className="text-base font-semibold tabular-nums">{r.sections}</p><p className="text-muted-foreground">Secções</p></div>
              <div><p className="text-base font-semibold tabular-nums">{r.open}</p><p className="text-muted-foreground">Docs.</p></div>
              <div className="flex flex-col items-center"><p className="flex items-center gap-1 text-base font-semibold tabular-nums"><FolderKanban className="size-3.5 text-muted-foreground" />{r.procs}</p><p className="text-muted-foreground">Proc.</p></div>
            </div>
            <div className="mt-auto pt-4">
              <div className="mb-1 flex justify-between text-xs text-muted-foreground"><span>Cumprimento de prazos</span><span className="tabular-nums">{r.compliance}%</span></div>
              <Progress value={r.compliance} size="sm" tone={r.compliance >= 80 ? "success" : r.compliance >= 60 ? "warning" : "danger"} />
            </div>
          </Link>
        ))}
      </div>
      <UnitFormDialog open={open} onOpenChange={setOpen} />
    </div>
  );
}
