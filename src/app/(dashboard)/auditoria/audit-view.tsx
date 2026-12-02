"use client";
import * as React from "react";
import { toast } from "sonner";
import type { ColumnDef } from "@tanstack/react-table";
import { Activity, AlertOctagon, FileDown, Info, ShieldAlert, ShieldCheck, Users } from "lucide-react";
import { AUDIT_ACTION } from "@/config/labels";
import { ROLES } from "@/config/roles";
import { EmployeeAvatar } from "@/components/common/avatar";
import { DataTable } from "@/components/common/data-table";
import { ClearFilters, FilterSelect, useUrlFilters } from "@/components/common/filters";
import { MetricCard } from "@/components/common/metric-card";
import { PageHeader } from "@/components/common/page-header";
import { SearchInput } from "@/components/common/search-input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { SheetContent } from "@/components/ui/dialog";
import { useAccess } from "@/hooks/use-access";
import { useLookups } from "@/hooks/use-visible";
import { can } from "@/lib/permissions";
import { downloadCsv } from "@/lib/utils/download";
import { addDays, formatDateTime } from "@/lib/utils/dates";
import { normalize } from "@/lib/utils/format";
import { services } from "@/services";
import { useData } from "@/stores/data-store";
import type { AuditLog } from "@/types";

const KEYS = ["q", "accao", "utilizador", "entidade", "resultado", "periodo"] as const;
const ENTITY: Record<AuditLog["entityType"], string> = {
  documento: "Documento", processo: "Processo", contrato: "Contrato", correspondencia: "Correspondência", protocolo: "Protocolo", utilizador: "Utilizador", perfil: "Perfil / configuração", departamento: "Unidade orgânica", sessao: "Sessão", reuniao: "Reunião", tarefa: "Tarefa", relatorio: "Relatório",
};
const RESULT = { sucesso: { label: "Sucesso", tone: "success" }, negado: { label: "Negado", tone: "danger" }, falha: { label: "Falha", tone: "warning" } } as const;

export function AuditView() {
  const ctx = useAccess();
  const logs = useData((s) => s.auditLogs);
  const { employee, unit } = useLookups();
  const { values: f, set, clear, active } = useUrlFilters(KEYS);
  const [sel, setSel] = React.useState<AuditLog | null>(null);
  const days = f.periodo ? Number(f.periodo) : 0;
  const since = days ? addDays(new Date(), -days) : null;

  const list = React.useMemo(() => logs
    .filter((l) => !f.accao || l.action === f.accao)
    .filter((l) => !f.utilizador || l.actorId === f.utilizador)
    .filter((l) => !f.entidade || l.entityType === f.entidade)
    .filter((l) => !f.resultado || l.result === f.resultado)
    .filter((l) => !since || new Date(l.at) >= since)
    .filter((l) => !f.q || normalize(`${l.entityLabel} ${l.details} ${employee.get(l.actorId)?.name ?? ""}`).includes(normalize(f.q)))
    .sort((a, b) => b.at.localeCompare(a.at)), [logs, f, since, employee]);

  const actors = Array.from(new Set(logs.map((l) => l.actorId))).map((id) => ({ value: id, label: employee.get(id)?.name ?? id })).sort((a, b) => a.label.localeCompare(b.label));

  const columns = React.useMemo<ColumnDef<AuditLog, unknown>[]>(() => [
    { id: "data", header: "Data e hora", accessorKey: "at", cell: ({ getValue }) => <span className="whitespace-nowrap font-mono text-xs">{formatDateTime(String(getValue()))}</span> },
    { id: "user", header: "Utilizador", accessorFn: (l) => employee.get(l.actorId)?.name ?? "", cell: ({ row: { original: l } }) => <div className="flex items-center gap-2"><EmployeeAvatar employee={employee.get(l.actorId)} size="xs" /><div className="min-w-0"><p className="truncate text-[13px]">{employee.get(l.actorId)?.name}</p><p className="truncate text-[11px] text-muted-foreground">{ROLES[l.roleId].shortName} · {unit.get(l.unitId)?.shortName}</p></div></div> },
    { id: "accao", header: "Acção", accessorKey: "action", cell: ({ row: { original: l } }) => <Badge tone={AUDIT_ACTION[l.action].tone}>{AUDIT_ACTION[l.action].label}</Badge> },
    { id: "obj", header: "Objecto", accessorKey: "entityLabel", cell: ({ row: { original: l } }) => <div className="max-w-[320px]"><p className="truncate text-[13px]">{l.entityLabel}</p><p className="text-[11px] text-muted-foreground">{ENTITY[l.entityType]}</p></div> },
    { id: "res", header: "Resultado", accessorKey: "result", cell: ({ row: { original: l } }) => <Badge tone={RESULT[l.result].tone} dot>{RESULT[l.result].label}</Badge> },
    { id: "ip", header: "Endereço (simulado)", accessorKey: "ip", cell: ({ getValue }) => <span className="font-mono text-xs text-muted-foreground">{String(getValue())}</span> },
  ], [employee, unit]);

  const exportCsv = () => {
    downloadCsv(list.map((l) => ({ Data: formatDateTime(l.at), Utilizador: employee.get(l.actorId)?.name, Perfil: ROLES[l.roleId].name, Unidade: unit.get(l.unitId)?.name, Acção: AUDIT_ACTION[l.action].label, Tipo: ENTITY[l.entityType], Objecto: l.entityLabel, Resultado: RESULT[l.result].label, IP: l.ip, Detalhes: l.details })), "auditoria-demonstracao");
    services.administration.logReport("Registo de auditoria", "csv");
    toast.success("Registo exportado (CSV)");
  };

  const today = logs.filter((l) => new Date(l.at).toDateString() === new Date().toDateString()).length;

  return (
    <div className="space-y-4">
      <PageHeader eyebrow="Gestão e controlo" title="Auditoria" description="Rasto de acções registadas na plataforma de demonstração." actions={can(ctx, "exportar") ? <Button variant="outline" onClick={exportCsv}><FileDown /> Exportar</Button> : null} />
      <div className="flex items-start gap-2.5 rounded-xl border border-info/30 bg-info-soft/40 p-3.5 text-[13px]">
        <Info className="mt-0.5 size-4 shrink-0 text-info" />
        <p><strong>Registo de auditoria simulado.</strong> Gerado no navegador a partir de dados fictícios e reposto ao recarregar a página. Não é um registo real, inviolável nem com valor probatório — numa versão de produção, a auditoria será gerada e protegida no servidor (registos imutáveis, assinatura temporal e retenção controlada).</p>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricCard label="Eventos registados" value={logs.length} icon={<Activity />} />
        <MetricCard label="Eventos hoje" value={today} icon={<ShieldCheck />} />
        <MetricCard label="Acessos negados" value={logs.filter((l) => l.result === "negado").length} icon={<ShieldAlert />} tone="danger" href="/auditoria?resultado=negado" />
        <MetricCard label="Alterações de permissões" value={logs.filter((l) => l.action === "alteracao_permissoes" || l.action === "alteracao_utilizador").length} icon={<Users />} href="/auditoria?accao=alteracao_permissoes" />
      </div>
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card p-3 shadow-card">
        <SearchInput value={f.q} onChange={(v) => set("q", v)} placeholder="Objecto, detalhe, utilizador…" className="w-full sm:w-64" />
        <FilterSelect label="Acção" value={f.accao} onChange={(v) => set("accao", v)} options={Object.entries(AUDIT_ACTION).map(([value, a]) => ({ value, label: a.label }))} />
        <FilterSelect label="Utilizador" value={f.utilizador} onChange={(v) => set("utilizador", v)} options={actors} />
        <FilterSelect label="Objecto" value={f.entidade} onChange={(v) => set("entidade", v)} options={Object.entries(ENTITY).map(([value, label]) => ({ value, label }))} />
        <FilterSelect label="Resultado" value={f.resultado} onChange={(v) => set("resultado", v)} options={Object.entries(RESULT).map(([value, r]) => ({ value, label: r.label }))} />
        <FilterSelect label="Período" value={f.periodo} onChange={(v) => set("periodo", v)} options={[{ value: "1", label: "Últimas 24 horas" }, { value: "7", label: "Últimos 7 dias" }, { value: "30", label: "Últimos 30 dias" }, { value: "90", label: "Últimos 90 dias" }]} />
        <ClearFilters show={active} onClick={clear} />
        <span className="ml-auto text-xs text-muted-foreground">{list.length} eventos</span>
      </div>
      <DataTable data={list} columns={columns} getRowId={(l) => l.id} onRowClick={setSel} pageSize={20} dense rowClassName={(l) => (l.result === "negado" ? "bg-danger-soft/30" : undefined)} emptyIcon={<AlertOctagon />} />

      <Dialog open={!!sel} onOpenChange={(v) => !v && setSel(null)}>
        <SheetContent width="max-w-md">
          {sel && (
            <div className="flex h-full flex-col overflow-y-auto p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Evento de auditoria</p>
              <h2 className="mt-1 text-lg font-semibold">{AUDIT_ACTION[sel.action].label}</h2>
              <dl className="mt-4 space-y-3 text-[13px]">
                {[["Data e hora", formatDateTime(sel.at)], ["Utilizador", employee.get(sel.actorId)?.name], ["Perfil", ROLES[sel.roleId].name], ["Unidade", unit.get(sel.unitId)?.name], ["Tipo de objecto", ENTITY[sel.entityType]], ["Objecto", sel.entityLabel], ["Identificador", sel.entityId ?? "—"], ["Resultado", RESULT[sel.result].label], ["Endereço IP (simulado)", sel.ip], ["Detalhes", sel.details || "—"], ["Identificador do evento", sel.id]].map(([k, v]) => (
                  <div key={k} className="grid grid-cols-[130px_1fr] gap-2 border-b border-border/60 pb-2"><dt className="text-muted-foreground">{k}</dt><dd className="break-words">{v}</dd></div>
                ))}
              </dl>
              <p className="mt-auto pt-4 text-[11.5px] text-muted-foreground">Evento simulado — sem valor probatório.</p>
            </div>
          )}
        </SheetContent>
      </Dialog>
    </div>
  );
}
