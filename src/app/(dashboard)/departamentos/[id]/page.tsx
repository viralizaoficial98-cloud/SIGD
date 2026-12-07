"use client";
import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, Building2, FileText, FolderKanban, ListChecks, MoveRight, Network, PenLine, Power, UserCheck, Users } from "lucide-react";
import { EmployeeAvatar } from "@/components/common/avatar";
import { DeadlineBadge, StatusBadge } from "@/components/common/badges";
import { EmptyState } from "@/components/common/empty-state";
import { MetricCard } from "@/components/common/metric-card";
import { PageHeader } from "@/components/common/page-header";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { MoveUnitDialog, SetHeadDialog, UnitFormDialog } from "@/components/organization/unit-dialogs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { UnderlineTabsList, UnderlineTabsTrigger, Tabs, TabsContent } from "@/components/ui/menu";
import { Progress } from "@/components/ui/misc";
import { useAccess } from "@/hooks/use-access";
import { useVisibleDocuments, useVisibleProcesses } from "@/hooks/use-visible";
import { complianceRate, isDocOpen, isDocOverdue, isProcActive, isProcOverdue, isTaskOverdue } from "@/lib/metrics";
import { getAncestors, getChildren, getSubtreeIds, UNIT_KIND_LABEL } from "@/lib/org";
import { can } from "@/lib/permissions";
import { EMPLOYEE_STATUS as EMP_STATUS } from "@/config/labels";
import { formatDate } from "@/lib/utils/dates";
import { services } from "@/services";
import { useData } from "@/stores/data-store";


export default function DepartamentoPage() {
  const { id } = useParams<{ id: string }>();
  const ctx = useAccess();
  const units = useData((s) => s.units);
  const employees = useData((s) => s.employees);
  const tasks = useData((s) => s.tasks);
  const docs = useVisibleDocuments();
  const procs = useVisibleProcesses();
  const [dlg, setDlg] = React.useState<null | "editar" | "mover" | "chefe" | "estado" | "nova">(null);
  const u = units.find((x) => x.id === id);
  if (!u) return <Card className="mx-auto mt-10 max-w-lg"><EmptyState icon={<Building2 />} title="Unidade não encontrada" action={<Button asChild variant="outline"><Link href="/departamentos"><ArrowLeft /> Voltar</Link></Button>} /></Card>;

  const now = new Date();
  const ids = getSubtreeIds(units, u.id);
  const head = employees.find((e) => e.id === u.headId);
  const members = employees.filter((e) => ids.has(e.unitId));
  const children = getChildren(units, u.id);
  const path = getAncestors(units, u.id).reverse();
  const uDocs = docs.filter((d) => ids.has(d.unitId));
  const uProcs = procs.filter((p) => ids.has(p.originUnitId));
  const uTasks = tasks.filter((t) => ids.has(t.unitId));
  const manage = can(ctx, "departamentos.administrar");
  const compliance = Math.round(complianceRate(uDocs));

  return (
    <div className="space-y-4">
      <nav className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground"><Link href="/departamentos" className="hover:text-primary">Departamentos</Link>{path.map((p) => <React.Fragment key={p.id}><span>/</span><Link href={`/departamentos/${p.id}`} className="hover:text-primary">{p.shortName}</Link></React.Fragment>)}</nav>
      <PageHeader eyebrow={`${UNIT_KIND_LABEL[u.kind]} · ${u.code}`} title={<span className="flex flex-wrap items-center gap-2">{u.name}{!u.active && <Badge tone="muted">Inactiva</Badge>}</span>} description={u.description || "Sem atribuições descritas."} actions={<>
        <Button variant="outline" asChild><Link href={`/organograma?unidade=${u.id}`}><Network /> No organograma</Link></Button>
        {manage && <>
          <Button variant="outline" onClick={() => setDlg("chefe")}><UserCheck /> Responsável</Button>
          {u.parentId && <Button variant="outline" onClick={() => setDlg("mover")}><MoveRight /> Mover</Button>}
          {u.parentId && <Button variant="outline" onClick={() => setDlg("estado")}><Power /> {u.active ? "Desactivar" : "Activar"}</Button>}
          <Button onClick={() => setDlg("editar")}><PenLine /> Editar</Button>
        </>}
      </>} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <MetricCard label="Colaboradores" value={members.length} icon={<Users />} />
        <MetricCard label="Documentos em aberto" value={uDocs.filter(isDocOpen).length} icon={<FileText />} href={`/documentos?departamento=${u.id}`} />
        <MetricCard label="Processos activos" value={uProcs.filter(isProcActive).length} icon={<FolderKanban />} href={`/processos?departamento=${u.id}`} />
        <MetricCard label="Tarefas pendentes" value={uTasks.filter((t) => t.status !== "concluido").length} icon={<ListChecks />} />
        <MetricCard label="Cumprimento de prazos" value={compliance} suffix="%" tone={compliance >= 80 ? "success" : "warning"} className="col-span-2 lg:col-span-1" />
      </div>

      <Tabs defaultValue="resumo">
        <UnderlineTabsList>
          <UnderlineTabsTrigger value="resumo">Resumo</UnderlineTabsTrigger>
          <UnderlineTabsTrigger value="equipa">Equipa ({members.length})</UnderlineTabsTrigger>
          <UnderlineTabsTrigger value="documentos">Documentos ({uDocs.length})</UnderlineTabsTrigger>
          <UnderlineTabsTrigger value="processos">Processos ({uProcs.length})</UnderlineTabsTrigger>
          <UnderlineTabsTrigger value="tarefas">Tarefas ({uTasks.length})</UnderlineTabsTrigger>
        </UnderlineTabsList>

        <TabsContent value="resumo" className="mt-4 grid gap-4 lg:grid-cols-3">
          <Card className="p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Responsável</p>
            <div className="mt-3 flex items-center gap-3"><EmployeeAvatar employee={head} size="lg" /><div className="min-w-0">{head ? <Link href={`/funcionarios/${head.id}`} className="block font-semibold hover:text-primary">{head.name}</Link> : <p className="font-semibold">Por designar</p>}<p className="text-[13px] text-muted-foreground">{head?.position}</p><p className="text-xs text-muted-foreground">{head?.email}</p></div></div>
          </Card>
          <Card className="p-4 lg:col-span-2">
            <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">Subunidades</p>
            {children.length === 0 ? <p className="text-[13px] text-muted-foreground">Sem subunidades.</p> : (
              <div className="grid gap-2 sm:grid-cols-2">
                {children.map((c) => { const cIds = getSubtreeIds(units, c.id); const ch = employees.find((e) => e.id === c.headId); return (
                  <Link key={c.id} href={`/departamentos/${c.id}`} className="rounded-lg border border-border p-3 transition hover:border-brand-200 hover:bg-muted/40">
                    <p className="text-[13.5px] font-medium">{c.name}</p>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground"><EmployeeAvatar employee={ch} size="xs" />{ch?.name ?? "Por designar"} · {employees.filter((e) => cIds.has(e.unitId)).length} pessoas</p>
                  </Link>
                ); })}
              </div>
            )}
          </Card>
          <Card className="p-4 lg:col-span-3">
            <p className="mb-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">Indicadores de gestão (apoio à decisão)</p>
            <div className="grid gap-4 sm:grid-cols-3">
              {[{ l: "Documentos atrasados", v: uDocs.filter((d) => isDocOverdue(d, now)).length, t: uDocs.filter(isDocOpen).length },
                { l: "Processos atrasados", v: uProcs.filter((p) => isProcOverdue(p, now)).length, t: uProcs.filter(isProcActive).length },
                { l: "Tarefas atrasadas", v: uTasks.filter((t) => isTaskOverdue(t, now)).length, t: uTasks.filter((t) => t.status !== "concluido").length }].map((x) => (
                <div key={x.l}><div className="mb-1 flex justify-between text-[13px]"><span>{x.l}</span><span className="tabular-nums text-muted-foreground">{x.v} / {x.t}</span></div><Progress value={x.t ? (x.v / x.t) * 100 : 0} tone={x.v ? "warning" : "success"} size="sm" /></div>
              ))}
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="equipa" className="mt-4">
          <Card className="divide-y divide-border">
            {members.length === 0 && <EmptyState icon={<Users />} title="Sem colaboradores" compact />}
            {members.map((e) => (
              <Link key={e.id} href={`/funcionarios/${e.id}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-muted/40">
                <EmployeeAvatar employee={e} size="sm" />
                <div className="min-w-0 flex-1"><p className="truncate text-[13.5px] font-medium">{e.name}{e.id === u.headId && <Badge tone="brand" className="ml-2">Responsável</Badge>}</p><p className="truncate text-xs text-muted-foreground">{e.position} · {units.find((x) => x.id === e.unitId)?.shortName}</p></div>
                <span className="hidden font-mono text-xs text-muted-foreground sm:block">{e.number}</span>
                <Badge tone={EMP_STATUS[e.status].tone}>{EMP_STATUS[e.status].label}</Badge>
              </Link>
            ))}
          </Card>
        </TabsContent>

        <TabsContent value="documentos" className="mt-4">
          <Card className="divide-y divide-border">
            {uDocs.length === 0 && <EmptyState icon={<FileText />} title="Sem documentos acessíveis" description="Apenas são listados documentos permitidos pelo seu perfil." compact />}
            {uDocs.slice(0, 40).map((d) => (
              <Link key={d.id} href={`/documentos/${d.id}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-muted/40">
                <div className="min-w-0 flex-1"><p className="truncate text-[13.5px] font-medium">{d.title}</p><p className="truncate font-mono text-[11.5px] text-muted-foreground">{d.reference} · {formatDate(d.createdAt)}</p></div>
                <DeadlineBadge deadline={d.deadline} done={!isDocOpen(d)} />
                <StatusBadge status={d.status} />
              </Link>
            ))}
            {uDocs.length > 40 && <div className="p-3 text-center"><Button variant="link" asChild><Link href={`/documentos?departamento=${u.id}`}>Ver todos os {uDocs.length} documentos</Link></Button></div>}
          </Card>
        </TabsContent>

        <TabsContent value="processos" className="mt-4">
          <Card className="divide-y divide-border">
            {uProcs.length === 0 && <EmptyState icon={<FolderKanban />} title="Sem processos acessíveis" compact />}
            {uProcs.slice(0, 40).map((p) => (
              <Link key={p.id} href={`/processos/${p.id}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-muted/40">
                <div className="min-w-0 flex-1"><p className="truncate text-[13.5px] font-medium">{p.subject}</p><p className="truncate font-mono text-[11.5px] text-muted-foreground">{p.reference} · {p.type}</p></div>
                <DeadlineBadge deadline={p.deadline} done={!isProcActive(p)} />
                <StatusBadge kind="process" status={p.status} />
              </Link>
            ))}
          </Card>
        </TabsContent>

        <TabsContent value="tarefas" className="mt-4">
          <Card className="divide-y divide-border">
            {uTasks.length === 0 && <EmptyState icon={<ListChecks />} title="Sem tarefas" compact />}
            {uTasks.slice(0, 40).map((t) => (
              <Link key={t.id} href={`/tarefas?tarefa=${t.id}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-muted/40">
                <div className="min-w-0 flex-1"><p className="truncate text-[13.5px] font-medium">{t.title}</p><p className="text-xs text-muted-foreground">{employees.find((e) => e.id === t.assigneeId)?.name}</p></div>
                <DeadlineBadge deadline={t.deadline} done={t.status === "concluido"} />
                <StatusBadge kind="task" status={t.status} />
              </Link>
            ))}
          </Card>
        </TabsContent>
      </Tabs>

      <UnitFormDialog open={dlg === "editar"} onOpenChange={(v) => setDlg(v ? "editar" : null)} unit={u} />
      <MoveUnitDialog open={dlg === "mover"} onOpenChange={(v) => setDlg(v ? "mover" : null)} unit={u} />
      <SetHeadDialog open={dlg === "chefe"} onOpenChange={(v) => setDlg(v ? "chefe" : null)} unit={u} />
      <ConfirmDialog open={dlg === "estado"} onOpenChange={(v) => setDlg(v ? "estado" : null)} title={u.active ? "Desactivar unidade?" : "Activar unidade?"} description={u.active ? "A unidade deixa de aparecer no organograma e nas listas de selecção. Os registos históricos mantêm-se." : "A unidade volta a ficar disponível."} confirmLabel={u.active ? "Desactivar" : "Activar"} destructive={u.active} onConfirm={() => { services.departments.toggleActive(u.id); toast.success(u.active ? "Unidade desactivada" : "Unidade activada"); }} />
    </div>
  );
}
