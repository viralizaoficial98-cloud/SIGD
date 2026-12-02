"use client";
import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Building2, CalendarDays, CheckCircle2, Clock, FileText, Info, ListChecks, Mail, PenLine, Phone, ShieldCheck, UserRound } from "lucide-react";
import { EMPLOYEE_STATUS } from "@/config/labels";
import { ROLES } from "@/config/roles";
import { EmployeeAvatar } from "@/components/common/avatar";
import { DeadlineBadge, StatusBadge } from "@/components/common/badges";
import { EmptyState } from "@/components/common/empty-state";
import { MetricCard } from "@/components/common/metric-card";
import { EmployeeDialog } from "@/components/organization/employee-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, UnderlineTabsList, UnderlineTabsTrigger } from "@/components/ui/menu";
import { useAccess } from "@/hooks/use-access";
import { useVisibleDocuments } from "@/hooks/use-visible";
import { employeeProductivity, isDocOpen } from "@/lib/metrics";
import { unitPath } from "@/lib/org";
import { can, canViewPerformanceOf } from "@/lib/permissions";
import { formatDate } from "@/lib/utils/dates";
import { useData } from "@/stores/data-store";

export default function FuncionarioPage() {
  const { id } = useParams<{ id: string }>();
  const ctx = useAccess();
  const employees = useData((s) => s.employees);
  const units = useData((s) => s.units);
  const documents = useData((s) => s.documents);
  const processes = useData((s) => s.processes);
  const tasks = useData((s) => s.tasks);
  const visibleDocs = useVisibleDocuments();
  const [edit, setEdit] = React.useState(false);
  const e = employees.find((x) => x.id === id);
  if (!e) return <Card className="mx-auto mt-10 max-w-lg"><EmptyState icon={<UserRound />} title="Funcionário não encontrado" action={<Button asChild variant="outline"><Link href="/funcionarios"><ArrowLeft /> Voltar</Link></Button>} /></Card>;

  const sup = employees.find((x) => x.id === e.supervisorId);
  const reports = employees.filter((x) => x.supervisorId === e.id);
  const unit = units.find((u) => u.id === e.unitId);
  const perf = canViewPerformanceOf(ctx, e) ? employeeProductivity(e, documents, processes, tasks) : null;
  const myDocs = visibleDocs.filter((d) => d.responsibleId === e.id || d.authorId === e.id);
  const myTasks = tasks.filter((t) => t.assigneeId === e.id);
  const canSeeTasks = !!perf;
  const manage = can(ctx, "gerir_utilizadores") || can(ctx, "configurar_departamentos");
  const st = EMPLOYEE_STATUS[e.status];

  return (
    <div className="space-y-4">
      <Link href="/funcionarios" className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-primary"><ArrowLeft className="size-3.5" /> Funcionários</Link>
      <Card className="overflow-hidden">
        <div className="h-20 bg-[linear-gradient(120deg,#0B4F31,#168B55)]" />
        <div className="flex flex-wrap items-end gap-4 px-5 pb-5">
          <EmployeeAvatar employee={e} size="xl" className="-mt-8 ring-4 ring-card" />
          <div className="min-w-0 flex-1 pt-2">
            <h1 className="text-xl font-semibold tracking-tight">{e.name}</h1>
            <p className="text-[13.5px] text-muted-foreground">{e.position} · {unit?.name}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={st.tone} dot>{st.label}</Badge>
            <Badge tone="brand"><ShieldCheck className="size-3" />{ROLES[e.roleId].shortName}</Badge>
            {manage && <Button variant="outline" size="sm" onClick={() => setEdit(true)}><PenLine /> Editar ficha</Button>}
          </div>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
        <div className="space-y-4">
          <Card className="space-y-3 p-4 text-[13px]">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Identificação</p>
            <p className="flex items-center gap-2"><UserRound className="size-4 text-muted-foreground" /> N.º mecanográfico <span className="ml-auto font-mono">{e.number}</span></p>
            <p className="flex items-center gap-2"><Mail className="size-4 text-muted-foreground" /><span className="truncate">{e.email}</span></p>
            <p className="flex items-center gap-2"><Phone className="size-4 text-muted-foreground" />{e.phone}</p>
            <p className="flex items-center gap-2"><CalendarDays className="size-4 text-muted-foreground" /> Admissão <span className="ml-auto">{formatDate(e.admissionDate)}</span></p>
            <p className="flex items-start gap-2"><Building2 className="mt-0.5 size-4 shrink-0 text-muted-foreground" /><Link href={`/departamentos/${e.unitId}`} className="hover:text-primary">{unitPath(units, e.unitId)}</Link></p>
            <p className="rounded-md bg-muted px-2.5 py-1.5 text-[11.5px] text-muted-foreground">Dados fictícios para demonstração.</p>
          </Card>
          <Card className="p-4">
            <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">Hierarquia</p>
            {sup ? <Link href={`/funcionarios/${sup.id}`} className="flex items-center gap-2 rounded-md p-1.5 hover:bg-muted"><EmployeeAvatar employee={sup} size="sm" /><div className="min-w-0"><p className="truncate text-[13px] font-medium">{sup.name}</p><p className="truncate text-xs text-muted-foreground">Superior · {sup.position}</p></div></Link> : <p className="text-[13px] text-muted-foreground">Sem superior directo registado.</p>}
            {reports.length > 0 && <>
              <p className="mb-1 mt-3 text-xs text-muted-foreground">Subordinados directos ({reports.length})</p>
              <ul className="max-h-60 space-y-0.5 overflow-y-auto scrollbar-thin">{reports.map((r) => <li key={r.id}><Link href={`/funcionarios/${r.id}`} className="flex items-center gap-2 rounded-md p-1.5 text-[13px] hover:bg-muted"><EmployeeAvatar employee={r} size="xs" /><span className="truncate">{r.name}</span></Link></li>)}</ul>
            </>}
          </Card>
          <Card className="p-4">
            <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">Responsabilidades do perfil</p>
            <ul className="space-y-1.5 text-[13px]">{ROLES[e.roleId].responsibilities.map((r) => <li key={r} className="flex gap-2"><CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-primary" />{r}</li>)}</ul>
          </Card>
        </div>

        <div className="space-y-4">
          {perf ? (
            <>
              <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                <MetricCard label="Documentos atribuídos" value={perf.assigned} icon={<FileText />} />
                <MetricCard label="Tratados" value={perf.treated} icon={<CheckCircle2 />} tone="success" />
                <MetricCard label="Tempo médio" value={perf.avgDays} decimals={1} suffix=" dias" icon={<Clock />} />
                <MetricCard label="Pendências atrasadas" value={perf.overdue} icon={<ListChecks />} tone={perf.overdue ? "warning" : "default"} />
              </div>
              <p className="flex items-start gap-2 rounded-lg border border-border bg-muted/40 p-3 text-xs text-muted-foreground"><Info className="mt-0.5 size-3.5 shrink-0" />Indicadores de apoio à gestão, calculados sobre dados fictícios. Não constituem avaliação de desempenho definitiva e devem considerar complexidade, ausências e contexto.</p>
            </>
          ) : (
            <Card className="flex items-start gap-3 p-4 text-[13px] text-muted-foreground"><ShieldCheck className="mt-0.5 size-4 shrink-0" />Os indicadores de desempenho deste colaborador só são visíveis para a respectiva hierarquia.</Card>
          )}

          <Tabs defaultValue="documentos">
            <UnderlineTabsList>
              <UnderlineTabsTrigger value="documentos">Documentos ({myDocs.length})</UnderlineTabsTrigger>
              {canSeeTasks && <UnderlineTabsTrigger value="tarefas">Tarefas ({myTasks.length})</UnderlineTabsTrigger>}
            </UnderlineTabsList>
            <TabsContent value="documentos" className="mt-3">
              <Card className="divide-y divide-border">
                {myDocs.length === 0 && <EmptyState icon={<FileText />} title="Sem documentos visíveis" description="Apenas documentos acessíveis ao seu perfil são listados." compact />}
                {myDocs.slice(0, 30).map((d) => (
                  <Link key={d.id} href={`/documentos/${d.id}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-muted/40">
                    <div className="min-w-0 flex-1"><p className="truncate text-[13.5px] font-medium">{d.title}</p><p className="truncate font-mono text-[11.5px] text-muted-foreground">{d.reference}</p></div>
                    <DeadlineBadge deadline={d.deadline} done={!isDocOpen(d)} />
                    <StatusBadge status={d.status} />
                  </Link>
                ))}
              </Card>
            </TabsContent>
            {canSeeTasks && (
              <TabsContent value="tarefas" className="mt-3">
                <Card className="divide-y divide-border">
                  {myTasks.length === 0 && <EmptyState icon={<ListChecks />} title="Sem tarefas" compact />}
                  {myTasks.map((t) => (
                    <Link key={t.id} href={`/tarefas?tarefa=${t.id}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-muted/40">
                      <p className="min-w-0 flex-1 truncate text-[13.5px] font-medium">{t.title}</p>
                      <DeadlineBadge deadline={t.deadline} done={t.status === "concluido"} />
                      <StatusBadge kind="task" status={t.status} />
                    </Link>
                  ))}
                </Card>
              </TabsContent>
            )}
          </Tabs>
        </div>
      </div>
      <EmployeeDialog open={edit} onOpenChange={setEdit} employee={e} />
    </div>
  );
}
