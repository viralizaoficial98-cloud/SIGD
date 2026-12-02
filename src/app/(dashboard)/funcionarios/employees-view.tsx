"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { ColumnDef } from "@tanstack/react-table";
import { FileDown, LayoutGrid, List, Plus, UserCheck, Users, UserX, Plane } from "lucide-react";
import { EMPLOYEE_STATUS } from "@/config/labels";
import { ROLES } from "@/config/roles";
import { EmployeeAvatar } from "@/components/common/avatar";
import { DataTable } from "@/components/common/data-table";
import { ClearFilters, FilterSelect, useUrlFilters, ViewToggle } from "@/components/common/filters";
import { MetricCard } from "@/components/common/metric-card";
import { PageHeader } from "@/components/common/page-header";
import { Highlight, SearchInput } from "@/components/common/search-input";
import { EmployeeDialog } from "@/components/organization/employee-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useAccess } from "@/hooks/use-access";
import { getDepartmentOf, getSubtreeIds } from "@/lib/org";
import { can } from "@/lib/permissions";
import { downloadCsv } from "@/lib/utils/download";
import { formatDate } from "@/lib/utils/dates";
import { normalize } from "@/lib/utils/format";
import { useData } from "@/stores/data-store";
import type { Employee } from "@/types";

const KEYS = ["q", "unidade", "estado", "perfil"] as const;

export function EmployeesView() {
  const router = useRouter();
  const ctx = useAccess();
  const employees = useData((s) => s.employees);
  const units = useData((s) => s.units);
  const { values: f, set, clear, active } = useUrlFilters(KEYS);
  const [view, setView] = React.useState<"lista" | "grelha">("lista");
  const [open, setOpen] = React.useState(false);
  const unitById = React.useMemo(() => new Map(units.map((u) => [u.id, u])), [units]);
  const scope = React.useMemo(() => (f.unidade ? getSubtreeIds(units, f.unidade) : null), [f.unidade, units]);

  const list = employees
    .filter((e) => !scope || scope.has(e.unitId))
    .filter((e) => !f.estado || e.status === f.estado)
    .filter((e) => !f.perfil || e.roleId === f.perfil)
    .filter((e) => !f.q || normalize(`${e.name} ${e.number} ${e.position} ${e.email}`).includes(normalize(f.q)));

  const columns = React.useMemo<ColumnDef<Employee, unknown>[]>(() => [
    { id: "nome", header: "Funcionário", accessorFn: (e) => e.name, cell: ({ row: { original: e } }) => <div className="flex items-center gap-2.5"><EmployeeAvatar employee={e} size="sm" /><div className="min-w-0"><p className="truncate font-medium"><Highlight text={e.name} query={f.q} /></p><p className="truncate text-xs text-muted-foreground">{e.email}</p></div></div> },
    { id: "num", header: "N.º", accessorFn: (e) => e.number, cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span>, size: 90 },
    { id: "cargo", header: "Cargo", accessorFn: (e) => e.position, cell: ({ getValue }) => <span className="text-[13px]">{String(getValue())}</span> },
    { id: "unidade", header: "Unidade", accessorFn: (e) => unitById.get(e.unitId)?.shortName ?? "", cell: ({ row: { original: e } }) => <div className="text-[13px]"><p>{unitById.get(e.unitId)?.shortName}</p><p className="text-xs text-muted-foreground">{getDepartmentOf(units, e.unitId)?.id !== e.unitId ? getDepartmentOf(units, e.unitId)?.shortName : ""}</p></div> },
    { id: "perfil", header: "Perfil", accessorFn: (e) => ROLES[e.roleId].shortName, cell: ({ getValue }) => <Badge tone="neutral">{String(getValue())}</Badge> },
    { id: "estado", header: "Situação", accessorFn: (e) => e.status, cell: ({ row: { original: e } }) => <Badge tone={EMPLOYEE_STATUS[e.status].tone} dot>{EMPLOYEE_STATUS[e.status].label}</Badge> },
  ], [f.q, unitById, units]);

  const deptOptions = units.filter((u) => ["departamento", "gabinete", "administracao", "orgao"].includes(u.kind)).map((u) => ({ value: u.id, label: u.name }));

  return (
    <div className="space-y-4">
      <PageHeader eyebrow="Estrutura" title="Funcionários" description="Colaboradores fictícios da estrutura de demonstração, cargos e afectação orgânica." actions={<>
        {can(ctx, "exportar") && <Button variant="outline" onClick={() => { downloadCsv(list.map((e) => ({ Número: e.number, Nome: e.name, Cargo: e.position, Unidade: unitById.get(e.unitId)?.name, Perfil: ROLES[e.roleId].name, Situação: EMPLOYEE_STATUS[e.status].label, Admissão: formatDate(e.admissionDate) })), "funcionarios"); toast.success("Listagem exportada (CSV)"); }}><FileDown /> Exportar</Button>}
        {can(ctx, "gerir_utilizadores") || can(ctx, "configurar_departamentos") ? <Button onClick={() => setOpen(true)}><Plus /> Registar funcionário</Button> : null}
      </>} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricCard label="Total de colaboradores" value={employees.length} icon={<Users />} />
        <MetricCard label="Em actividade" value={employees.filter((e) => e.status === "activo").length} icon={<UserCheck />} tone="success" />
        <MetricCard label="Férias ou licença" value={employees.filter((e) => e.status === "ferias" || e.status === "licenca").length} icon={<Plane />} />
        <MetricCard label="Inactivos" value={employees.filter((e) => e.status === "inactivo").length} icon={<UserX />} />
      </div>
      <Card className="flex flex-wrap items-center gap-2 p-3">
        <SearchInput value={f.q} onChange={(v) => set("q", v)} placeholder="Nome, número, cargo…" className="w-full sm:w-72" />
        <FilterSelect label="Unidade" value={f.unidade} onChange={(v) => set("unidade", v)} options={deptOptions} />
        <FilterSelect label="Situação" value={f.estado} onChange={(v) => set("estado", v)} options={Object.entries(EMPLOYEE_STATUS).map(([value, s]) => ({ value, label: s.label }))} />
        <FilterSelect label="Perfil" value={f.perfil} onChange={(v) => set("perfil", v)} options={Object.values(ROLES).map((r) => ({ value: r.id, label: r.name }))} />
        <ClearFilters show={active} onClick={clear} />
        <span className="ml-auto text-xs text-muted-foreground">{list.length} resultados</span>
        <ViewToggle value={view} onChange={setView} options={[{ value: "lista", label: "Lista", icon: <List /> }, { value: "grelha", label: "Grelha", icon: <LayoutGrid /> }]} />
      </Card>
      {view === "lista" ? (
        <DataTable data={list} columns={columns} onRowClick={(e) => router.push(`/funcionarios/${e.id}`)} getRowId={(e) => e.id} pageSize={15} emptyIcon={<Users />} />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {list.slice(0, 80).map((e) => (
            <Link key={e.id} href={`/funcionarios/${e.id}`} className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 shadow-card transition hover:-translate-y-0.5 hover:shadow-pop">
              <EmployeeAvatar employee={e} size="lg" />
              <div className="min-w-0"><p className="truncate font-semibold">{e.name}</p><p className="truncate text-[13px] text-muted-foreground">{e.position}</p><p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground"><Badge tone={EMPLOYEE_STATUS[e.status].tone} dot>{EMPLOYEE_STATUS[e.status].label}</Badge>{unitById.get(e.unitId)?.shortName}</p></div>
            </Link>
          ))}
          {list.length > 80 && <p className="col-span-full text-center text-xs text-muted-foreground">A mostrar 80 de {list.length}. Refine a pesquisa ou use a vista de lista.</p>}
        </div>
      )}
      <EmployeeDialog open={open} onOpenChange={setOpen} onCreated={(e) => router.push(`/funcionarios/${e.id}`)} />
    </div>
  );
}
