/* ==========================================================================
   Cálculo centralizado de indicadores. TODOS os números apresentados nos
   dashboards derivam destas funções aplicadas aos dados em memória.
   ========================================================================== */
import { getDepartmentOf, getAdministrationOf } from "@/lib/org";
import type { Contract, Registry, Document, Employee, OrganizationalUnit, Process, Task } from "@/types";

const DAY = 86_400_000;
export const OPEN_DOC_STATUSES: Document["status"][] = ["registado", "em_analise", "a_aguardar_parecer", "a_aguardar_aprovacao", "devolvido", "a_aguardar_assinatura"];
export const DONE_DOC_STATUSES: Document["status"][] = ["aprovado", "assinado", "concluido", "arquivado", "rejeitado"];
export const DONE_PROC_STATUSES: Process["status"][] = ["concluido", "arquivado", "rejeitado"];

export const isDocOpen = (d: Document) => OPEN_DOC_STATUSES.includes(d.status);
export const isDocDone = (d: Document) => DONE_DOC_STATUSES.includes(d.status);
export const isDocOverdue = (d: Document, now = new Date()) => isDocOpen(d) && !!d.deadline && new Date(d.deadline) < now;
export const isProcActive = (p: Process) => !DONE_PROC_STATUSES.includes(p.status) && p.status !== "rascunho";
export const isProcOverdue = (p: Process, now = new Date()) => isProcActive(p) && new Date(p.deadline) < now;
export const isTaskOverdue = (t: Task, now = new Date()) => t.status !== "concluido" && new Date(t.deadline) < now;

export function docCompletionDate(d: Document): string | null {
  const e = [...d.history].reverse().find((h) => ["aprovacao", "conclusao", "arquivo", "rejeicao"].includes(h.kind));
  return e?.at ?? null;
}

export function docTreatmentDays(d: Document): number | null {
  const end = docCompletionDate(d);
  if (!end) return null;
  return Math.max(0.2, (new Date(end).getTime() - new Date(d.createdAt).getTime()) / DAY);
}

export function avgTreatmentDays(docs: Document[]): number {
  const v = docs.map(docTreatmentDays).filter((x): x is number => x !== null);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0;
}

/** % de documentos tratados dentro do prazo (entre os tratados com prazo). */
export function complianceRate(docs: Document[]): number {
  const withDeadline = docs.filter((d) => d.deadline && docCompletionDate(d));
  if (!withDeadline.length) return 100;
  const ok = withDeadline.filter((d) => new Date(docCompletionDate(d)!) <= new Date(d.deadline!)).length;
  return (ok / withDeadline.length) * 100;
}

export function processCompliance(procs: Process[], now = new Date()): number {
  const relevant = procs.filter((p) => p.status !== "rascunho");
  if (!relevant.length) return 100;
  const late = relevant.filter((p) => {
    if (isProcActive(p)) return new Date(p.deadline) < now;
    const end = p.history[p.history.length - 1]?.at;
    return end ? new Date(end) > new Date(p.deadline) : false;
  }).length;
  return ((relevant.length - late) / relevant.length) * 100;
}

export function contractsExpiring(contracts: Contract[], days = 30, now = new Date()) {
  return contracts
    .filter((c) => c.status === "activo")
    .filter((c) => {
      const diff = (new Date(c.endDate).getTime() - now.getTime()) / DAY;
      return diff >= 0 && diff <= days;
    })
    .sort((a, b) => a.endDate.localeCompare(b.endDate));
}

export interface ExecutiveKpis {
  totalDocuments: number;
  received: number;
  expedited: number;
  activeProcesses: number;
  completedProcesses: number;
  pendingApprovals: number;
  overdueDocuments: number;
  expiringContracts: number;
  avgTreatmentDays: number;
  complianceRate: number;
}

export function executiveKpis(input: { documents: Document[]; processes: Process[]; registries: Pick<Registry, "direction">[]; contracts: Contract[]; pendingApprovals: number; now?: Date }): ExecutiveKpis {
  const now = input.now ?? new Date();
  return {
    totalDocuments: input.documents.length,
    received: input.registries.filter((c) => c.direction === "entrada").length,
    expedited: input.registries.filter((c) => c.direction === "saida").length,
    activeProcesses: input.processes.filter(isProcActive).length,
    completedProcesses: input.processes.filter((p) => p.status === "concluido" || p.status === "arquivado").length,
    pendingApprovals: input.pendingApprovals,
    overdueDocuments: input.documents.filter((d) => isDocOverdue(d, now)).length,
    expiringContracts: contractsExpiring(input.contracts, 30, now).length,
    avgTreatmentDays: avgTreatmentDays(input.documents),
    complianceRate: complianceRate(input.documents),
  };
}

function monthKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

const MONTH_SHORT = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

export function lastMonths(n: number, now = new Date()) {
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (n - 1 - i), 1);
    return { key: monthKey(d), label: `${MONTH_SHORT[d.getMonth()]}`, date: d };
  });
}

export function monthlyDocumentSeries(docs: Document[], registries: Pick<Registry, "direction" | "registeredAt">[], months = 12, now = new Date()) {
  const base = lastMonths(months, now);
  return base.map((m) => {
    const created = docs.filter((d) => monthKey(new Date(d.createdAt)) === m.key).length;
    const done = docs.filter((d) => { const c = docCompletionDate(d); return c && monthKey(new Date(c)) === m.key; }).length;
    const recebidos = registries.filter((c) => c.direction === "entrada" && monthKey(new Date(c.registeredAt)) === m.key).length;
    const expedidos = registries.filter((c) => c.direction === "saida" && monthKey(new Date(c.registeredAt)) === m.key).length;
    const monthDocs = docs.filter((d) => { const c = docCompletionDate(d); return c && monthKey(new Date(c)) === m.key; });
    return { mes: m.label, key: m.key, criados: created, tratados: done, recebidos, expedidos, cumprimento: Math.round(complianceRate(monthDocs)), tempoMedio: Number(avgTreatmentDays(monthDocs).toFixed(1)) };
  });
}

/** Agrupa por departamento (ou órgão de topo) de origem. */
export function byDepartment<T>(items: T[], unitOf: (x: T) => string, units: OrganizationalUnit[]) {
  const map = new Map<string, number>();
  items.forEach((x) => {
    const dep = getDepartmentOf(units, unitOf(x));
    const id = dep?.id ?? unitOf(x);
    map.set(id, (map.get(id) ?? 0) + 1);
  });
  return Array.from(map.entries())
    .map(([id, value]) => ({ id, name: units.find((u) => u.id === id)?.shortName ?? id, value }))
    .sort((a, b) => b.value - a.value);
}

export function efficiencyByAdministration(docs: Document[], processes: Process[], units: OrganizationalUnit[]) {
  const groups: { id: string; name: string }[] = [
    { id: "pca", name: "Presidência e Órgãos" },
    { id: "af", name: "Administração e Finanças" },
    { id: "ao", name: "Área Operativa" },
  ];
  const adminOf = (unitId: string) => getAdministrationOf(units, unitId)?.id ?? "pca";
  return groups.map((g) => {
    const gd = docs.filter((d) => adminOf(d.unitId) === g.id);
    const gp = processes.filter((p) => adminOf(p.originUnitId) === g.id);
    return {
      id: g.id,
      name: g.name,
      cumprimento: Math.round(complianceRate(gd)),
      tempoMedio: Number(avgTreatmentDays(gd).toFixed(1)),
      processos: gp.filter(isProcActive).length,
      documentos: gd.length,
    };
  });
}

export function weeklyActivity(docs: Document[], now = new Date()) {
  const days = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
  return Array.from({ length: 7 }, (_, i) => {
    const day = new Date(now.getTime() - (6 - i) * DAY);
    const key = day.toDateString();
    let criados = 0;
    let movimentos = 0;
    docs.forEach((d) => {
      if (new Date(d.createdAt).toDateString() === key) criados += 1;
      d.history.forEach((h) => { if (h.kind !== "criacao" && new Date(h.at).toDateString() === key) movimentos += 1; });
    });
    return { dia: days[day.getDay()], criados, movimentos };
  });
}

export function workloadByDepartment(docs: Document[], processes: Process[], tasks: Task[], units: OrganizationalUnit[], now = new Date()) {
  const deps = units.filter((u) => u.kind === "departamento" && u.active);
  return deps
    .map((u) => {
      const dd = docs.filter((d) => d.unitId === u.id);
      const pp = processes.filter((p) => p.originUnitId === u.id);
      const tt = tasks.filter((t) => t.unitId === u.id);
      return {
        id: u.id,
        name: u.shortName,
        documentos: dd.filter(isDocOpen).length,
        processos: pp.filter(isProcActive).length,
        tarefas: tt.filter((t) => t.status !== "concluido").length,
        atrasados: dd.filter((d) => isDocOverdue(d, now)).length + pp.filter((p) => isProcOverdue(p, now)).length,
        cumprimento: Math.round(complianceRate(dd)),
      };
    })
    .sort((a, b) => b.documentos + b.processos + b.tarefas - (a.documentos + a.processos + a.tarefas));
}

export interface EmployeeProductivity {
  employeeId: string;
  assigned: number;
  treated: number;
  pending: number;
  overdue: number;
  avgDays: number;
  compliance: number;
  processesActive: number;
  tasksAssigned: number;
  tasksDone: number;
  returned: number;
  complexity: number; // 1–5 (média ponderada de prioridade/confidencialidade)
}

export function employeeProductivity(e: Employee, docs: Document[], processes: Process[], tasks: Task[], now = new Date()): EmployeeProductivity {
  const mine = docs.filter((d) => d.responsibleId === e.id || d.authorId === e.id || d.history.some((h) => h.actorId === e.id && h.kind !== "consulta"));
  const treated = mine.filter((d) => d.history.some((h) => h.actorId === e.id && ["aprovacao", "parecer", "conclusao", "encaminhamento", "arquivo", "rejeicao", "devolucao"].includes(h.kind)));
  const pending = mine.filter((d) => d.responsibleId === e.id && isDocOpen(d));
  const myTasks = tasks.filter((t) => t.assigneeId === e.id);
  const weights = { baixa: 1, normal: 2, alta: 3.5, urgente: 5 } as const;
  const complexity = mine.length ? mine.reduce((a, d) => a + (weights[d.priority] + d.confidentiality) / 2, 0) / mine.length : 0;
  return {
    employeeId: e.id,
    assigned: mine.length,
    treated: treated.length,
    pending: pending.length,
    overdue: pending.filter((d) => isDocOverdue(d, now)).length + myTasks.filter((t) => isTaskOverdue(t, now)).length,
    avgDays: Number(avgTreatmentDays(treated).toFixed(1)),
    compliance: Math.round(complianceRate(treated)),
    processesActive: processes.filter((p) => p.currentResponsibleId === e.id && isProcActive(p)).length,
    tasksAssigned: myTasks.length,
    tasksDone: myTasks.filter((t) => t.status === "concluido").length,
    returned: mine.filter((d) => d.authorId === e.id && d.history.some((h) => h.kind === "devolucao")).length,
    complexity: Number(complexity.toFixed(1)),
  };
}

export function processStepDurationDays(step: { startedAt: string | null; completedAt: string | null }, now = new Date()): number | null {
  if (!step.startedAt) return null;
  const end = step.completedAt ? new Date(step.completedAt) : now;
  return Math.max(0, (end.getTime() - new Date(step.startedAt).getTime()) / DAY);
}
