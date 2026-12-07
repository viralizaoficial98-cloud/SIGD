import { getAdministrationOf, getDepartmentOf } from "@/lib/org";
import { uid } from "@/lib/utils/random";
import { getData, mutate, type DataState } from "@/stores/data-store";
import type { NewProcessInput, ProcessService, WorkflowService } from "@/services/contracts";
import type { Process, ProcessStatus, ProcessStep, Workflow, WorkflowStep } from "@/types";
import { assertCan, closeInbox, currentActor, employeeName, headOf, historyEntry, nextReference, nowIso, pushAudit, pushInbox, pushNotification } from "./effects";

const DAY = 86_400_000;

/** Linearização de um circuito em etapas executáveis (partilhada com a semente). */
export function instantiateSteps(d: DataState, wf: Workflow, creatorId: string, originUnitId: string, value: number): ProcessStep[] {
  const out: ProcessStep[] = [];
  const visited = new Set<string>();
  const start = wf.steps.find((s) => s.kind === "inicio") ?? wf.steps[0];
  let frontier = start ? [start.id] : [];
  const dep = getDepartmentOf(d.units, originUnitId);
  const adm = getAdministrationOf(d.units, originUnitId);
  while (frontier.length) {
    const next: string[] = [];
    for (const id of frontier) {
      if (visited.has(id)) continue;
      visited.add(id);
      const s = wf.steps.find((x) => x.id === id) as WorkflowStep | undefined;
      if (!s) continue;
      if (s.kind !== "paralelo" && s.kind !== "condicao") {
        let assignee: string;
        if (s.kind === "inicio" && !s.unitId) assignee = creatorId;
        else if (s.role === "Chefe de Departamento") assignee = dep?.headId ?? headOf(d, originUnitId);
        else if (s.role.startsWith("Administra")) assignee = adm?.headId ?? "emp-pca";
        else assignee = s.unitId ? headOf(d, s.unitId) : creatorId;
        out.push({ id: uid("st"), name: s.label, kind: s.kind, unitId: s.kind === "inicio" && !s.unitId ? originUnitId : s.unitId, assigneeId: assignee, status: "pendente", startedAt: null, completedAt: null, dueAt: null, slaDays: s.slaDays, notes: "" });
      }
      const outs = wf.edges.filter((e) => e.source === id && e.kind !== "devolucao");
      if (s.kind === "condicao") {
        const chosen = value > 5_000_000 ? outs.find((e) => e.label === "Sim") ?? outs[0] : outs.find((e) => e.label === "Não") ?? outs[0];
        if (chosen) next.push(chosen.target);
      } else outs.forEach((e) => next.push(e.target));
    }
    frontier = next;
  }
  return out;
}

function statusForStep(step: ProcessStep | undefined): ProcessStatus {
  if (!step) return "concluido";
  switch (step.kind) {
    case "parecer": return "a_aguardar_parecer";
    case "aprovacao": return "a_aguardar_aprovacao";
    case "assinatura": return "a_aguardar_assinatura";
    case "execucao": return "em_execucao";
    case "fim": return "em_execucao";
    default: return "em_analise";
  }
}

function requireProcess(d: DataState, id: string): Process {
  const p = d.processes.find((x) => x.id === id);
  if (!p) throw new Error("Processo inexistente");
  return p;
}

function activate(d: DataState, p: Process, index: number, actorId: string) {
  const step = p.steps[index];
  p.currentStepIndex = index;
  step.status = "actual";
  step.startedAt = nowIso();
  step.dueAt = new Date(Date.now() + Math.max(1, step.slaDays) * DAY).toISOString();
  p.currentResponsibleId = step.assigneeId ?? p.createdById;
  p.status = statusForStep(step);
  if (step.assigneeId && !p.participantIds.includes(step.assigneeId)) p.participantIds.push(step.assigneeId);
  if (step.assigneeId) {
    pushInbox(d, { recipientId: step.assigneeId, senderId: actorId, entityType: "processo", entityId: p.id, kind: step.kind === "aprovacao" ? "aprovacao" : step.kind === "parecer" ? "parecer" : "encaminhamento", deadline: step.dueAt, note: `Etapa: ${step.name}` });
    pushNotification(d, step.assigneeId, step.kind === "aprovacao" ? "aprovacao_solicitada" : "documento_encaminhado", step.kind === "aprovacao" ? "Aprovação solicitada" : "Processo encaminhado", `${p.reference} — ${step.name}`, `/processos/${p.id}`);
  }
}

export class MockProcessService implements ProcessService {
  create(input: NewProcessInput): Process {
    assertCan("processos.iniciar", "O seu perfil não permite iniciar processos.");
    const { employee } = currentActor();
    let id = "";
    mutate((d) => {
      const wf = d.workflows.find((w) => w.id === input.workflowId);
      if (!wf) throw new Error("Workflow inexistente");
      const dep = getDepartmentOf(d.units, input.originUnitId);
      const steps = instantiateSteps(d, wf, employee.id, input.originUnitId, input.estimatedValue ?? 0);
      const totalSla = steps.reduce((a, s) => a + Math.max(1, s.slaDays), 0);
      id = uid("proc");
      const reference = nextReference(d, `PRC/${dep?.code ?? "GER"}`);
      const p: Process = {
        id,
        reference,
        subject: input.subject,
        type: wf.name,
        workflowId: wf.id,
        originUnitId: dep?.id ?? input.originUnitId,
        createdById: employee.id,
        createdAt: nowIso(),
        currentResponsibleId: employee.id,
        participantIds: [employee.id],
        priority: input.priority,
        deadline: input.deadline ?? new Date(Date.now() + totalSla * DAY).toISOString(),
        status: "registado",
        confidentiality: input.confidentiality,
        documentIds: input.documentIds,
        steps,
        currentStepIndex: 0,
        history: [historyEntry(employee.id, "criacao", "Processo iniciado", input.note || `Circuito: ${wf.name}`)],
        decisions: [],
        estimatedValue: input.estimatedValue,
      };
      // A etapa inicial (criação) fica concluída e o processo avança para a seguinte.
      if (steps[0]) {
        steps[0].status = "concluida";
        steps[0].startedAt = nowIso();
        steps[0].completedAt = nowIso();
      }
      d.processes.unshift(p);
      const proc = d.processes[0];
      if (proc.steps.length > 1) activate(d, proc, 1, employee.id);
      input.documentIds.forEach((docId) => {
        const doc = d.documents.find((x) => x.id === docId);
        if (doc) {
          doc.processId = id;
          if (doc.status === "rascunho") doc.status = "registado";
          doc.history.push(historyEntry(employee.id, "encaminhamento", "Associado a processo", reference));
        }
      });
      pushAudit(d, "criacao", "processo", id, `${reference} — ${input.subject}`);
    });
    return getData().processes.find((x) => x.id === id)!;
  }

  advance(id: string, text: string, opts?: { withObservations?: boolean }) {
    const { employee } = currentActor();
    mutate((d) => {
      const p = requireProcess(d, id);
      const step = p.steps[p.currentStepIndex];
      if (!step) return;
      step.status = "concluida";
      step.completedAt = nowIso();
      step.notes = text;
      const kind = step.kind === "aprovacao" ? "aprovacao" : step.kind === "parecer" ? "parecer" : step.kind === "assinatura" ? "assinatura" : step.kind === "fim" ? "arquivo" : "encaminhamento";
      const action = step.kind === "aprovacao" ? (opts?.withObservations ? "Aprovado com observações" : "Aprovado") : step.kind === "parecer" ? "Parecer emitido" : step.kind === "assinatura" ? "Assinado (simulação)" : step.kind === "execucao" ? "Execução registada" : step.kind === "fim" ? "Arquivado" : "Etapa concluída";
      p.history.push(historyEntry(employee.id, kind, `${step.name}: ${action}`, text || action));
      p.decisions.push({ id: uid("dec"), at: nowIso(), actorId: employee.id, decision: step.kind === "aprovacao" ? (opts?.withObservations ? "aprovado_obs" : "aprovado") : step.kind === "parecer" ? "parecer" : step.kind === "execucao" ? "execucao" : step.kind === "fim" ? "conclusao" : "encaminhado", text: text || action });
      closeInbox(d, p.id, step.assigneeId ?? undefined);
      closeInbox(d, p.id, employee.id);
      const nextIndex = p.currentStepIndex + 1;
      if (nextIndex >= p.steps.length) {
        p.status = step.kind === "fim" ? "arquivado" : "concluido";
        p.currentResponsibleId = p.createdById;
        p.history.push(historyEntry(employee.id, "conclusao", "Processo concluído", "Todas as etapas foram cumpridas."));
        pushNotification(d, p.createdById, "documento_aprovado", "Processo concluído", `${p.reference} — ${p.subject}`, `/processos/${p.id}`);
        // Documentos associados acompanham o encerramento
        p.documentIds.forEach((docId) => {
          const doc = d.documents.find((x) => x.id === docId);
          if (doc && !["arquivado", "rejeitado"].includes(doc.status)) {
            doc.status = p.status === "arquivado" ? "arquivado" : "concluido";
            doc.locked = true;
            if (p.status === "arquivado") doc.archivedAt = nowIso();
            doc.history.push(historyEntry(employee.id, p.status === "arquivado" ? "arquivo" : "conclusao", p.status === "arquivado" ? "Arquivado com o processo" : "Concluído com o processo", p.reference));
          }
        });
      } else {
        activate(d, p, nextIndex, employee.id);
        if (step.kind === "aprovacao") {
          // Documentos pendentes do processo passam a aprovados quando a última aprovação é dada.
          const remainingApprovals = p.steps.slice(nextIndex).some((s) => s.kind === "aprovacao");
          if (!remainingApprovals) {
            p.documentIds.forEach((docId) => {
              const doc = d.documents.find((x) => x.id === docId);
              if (doc && ["a_aguardar_aprovacao", "em_analise", "a_aguardar_parecer", "registado"].includes(doc.status)) {
                doc.status = "aprovado";
                doc.locked = true;
                doc.history.push(historyEntry(employee.id, "aprovacao", "Aprovado no âmbito do processo", p.reference));
                d.approvals.forEach((a) => { if (a.documentId === doc.id && a.status === "pendente") { a.status = "aprovado"; a.decidedAt = nowIso(); } });
              }
            });
          }
        }
      }
      pushAudit(d, step.kind === "aprovacao" ? "aprovacao" : step.kind === "fim" ? "arquivamento" : "encaminhamento", "processo", p.id, `${p.reference} — ${step.name}`);
    });
  }

  returnForCorrection(id: string, reason: string) {
    if (!reason.trim()) throw new Error("A justificação é obrigatória.");
    const { employee } = currentActor();
    mutate((d) => {
      const p = requireProcess(d, id);
      const step = p.steps[p.currentStepIndex];
      if (!step) return;
      step.status = "devolvida";
      step.notes = reason;
      p.status = "devolvido";
      // Regressa à etapa anterior não inicial, ou ao requerente.
      const prevIndex = Math.max(0, p.currentStepIndex - 1);
      const target = prevIndex === 0 ? p.createdById : p.steps[prevIndex].assigneeId ?? p.createdById;
      p.currentResponsibleId = target;
      p.history.push(historyEntry(employee.id, "devolucao", "Devolvido para correcção", reason));
      p.decisions.push({ id: uid("dec"), at: nowIso(), actorId: employee.id, decision: "devolvido", text: reason });
      closeInbox(d, p.id, employee.id);
      pushInbox(d, { recipientId: target, senderId: employee.id, entityType: "processo", entityId: p.id, kind: "devolucao", deadline: p.deadline, note: reason, state: "devolvido" });
      pushNotification(d, target, "documento_devolvido", "Processo devolvido", `${p.reference}: ${reason}`, `/processos/${p.id}`);
      pushAudit(d, "devolucao", "processo", p.id, `${p.reference} — ${step.name}`, "sucesso", reason);
    });
  }

  resubmit(id: string, note: string) {
    const { employee } = currentActor();
    mutate((d) => {
      const p = requireProcess(d, id);
      const step = p.steps[p.currentStepIndex];
      if (!step) return;
      p.history.push(historyEntry(employee.id, "encaminhamento", "Correcções submetidas", note || "Processo corrigido e reenviado."));
      closeInbox(d, p.id, employee.id);
      activate(d, p, p.currentStepIndex, employee.id);
      pushAudit(d, "encaminhamento", "processo", p.id, `${p.reference} reenviado`);
    });
  }

  reject(id: string, reason: string) {
    if (!reason.trim()) throw new Error("A justificação é obrigatória.");
    const { employee } = currentActor();
    mutate((d) => {
      const p = requireProcess(d, id);
      const step = p.steps[p.currentStepIndex];
      if (step) { step.status = "concluida"; step.completedAt = nowIso(); step.notes = reason; }
      p.steps.forEach((s, i) => { if (i > p.currentStepIndex) s.status = "ignorada"; });
      p.status = "rejeitado";
      p.currentResponsibleId = p.createdById;
      p.history.push(historyEntry(employee.id, "rejeicao", "Processo rejeitado", reason));
      p.decisions.push({ id: uid("dec"), at: nowIso(), actorId: employee.id, decision: "rejeitado", text: reason });
      closeInbox(d, p.id);
      pushNotification(d, p.createdById, "documento_devolvido", "Processo rejeitado", `${p.reference}: ${reason}`, `/processos/${p.id}`);
      pushAudit(d, "rejeicao", "processo", p.id, p.reference, "sucesso", reason);
    });
  }

  archive(id: string) {
    assertCan(["processos.administrar", "arquivo.administrar"], "O arquivo de processos é efectuado pelo Secretariado.");
    const { employee } = currentActor();
    mutate((d) => {
      const p = requireProcess(d, id);
      p.status = "arquivado";
      p.steps.forEach((s) => { if (s.status === "actual" || s.status === "pendente") { s.status = "concluida"; s.completedAt = nowIso(); } });
      p.currentStepIndex = p.steps.length - 1;
      p.history.push(historyEntry(employee.id, "arquivo", "Processo arquivado", "Transferido para o Arquivo Digital"));
      p.documentIds.forEach((docId) => {
        const doc = d.documents.find((x) => x.id === docId);
        if (doc && doc.status !== "rascunho") { doc.status = "arquivado"; doc.locked = true; doc.archivedAt = nowIso(); }
      });
      closeInbox(d, p.id);
      pushAudit(d, "arquivamento", "processo", p.id, p.reference);
    });
  }

  addComment(id: string, text: string) {
    const { employee } = currentActor();
    mutate((d) => {
      const p = requireProcess(d, id);
      p.history.push(historyEntry(employee.id, "comentario", "Observação", text));
    });
  }
}

export class MockWorkflowService implements WorkflowService {
  save(workflow: Workflow) {
    assertCan("fluxos.configurar", "Apenas a administração da plataforma configura fluxos.");
    mutate((d) => {
      const i = d.workflows.findIndex((w) => w.id === workflow.id);
      const [maj, min] = workflow.version.split(".").map(Number);
      const updated: Workflow = { ...workflow, version: `${maj}.${(min || 0) + 1}`, updatedAt: nowIso(), unitIds: Array.from(new Set(workflow.steps.map((s) => s.unitId).filter(Boolean) as string[])) };
      if (i >= 0) d.workflows[i] = updated;
      else d.workflows.push(updated);
      pushAudit(d, "alteracao", "processo", workflow.id, `Workflow ${workflow.name}`);
    });
  }

  create(name: string, processType: string): Workflow {
    assertCan("fluxos.configurar", "Apenas a administração da plataforma configura fluxos.");
    const id = uid("wf");
    const wf: Workflow = {
      id, name, processType, description: "Novo circuito de demonstração.", unitIds: [], active: true, version: "0.1", updatedAt: nowIso(), provisional: true,
      steps: [
        { id: `${id}-s0`, kind: "inicio", label: "Início", unitId: null, role: "Requerente", slaDays: 0, position: { x: 0, y: 0 } },
        { id: `${id}-s1`, kind: "aprovacao", label: "Aprovação", unitId: null, role: "Chefe de Departamento", slaDays: 2, position: { x: 260, y: 0 } },
        { id: `${id}-s2`, kind: "fim", label: "Arquivamento", unitId: null, role: "Secretariado", slaDays: 1, position: { x: 520, y: 0 } },
      ],
      edges: [
        { id: `${id}-e0`, source: `${id}-s0`, target: `${id}-s1`, kind: "normal" },
        { id: `${id}-e1`, source: `${id}-s1`, target: `${id}-s2`, kind: "normal" },
      ],
    };
    mutate((d) => {
      d.workflows.push(wf);
      pushAudit(d, "criacao", "processo", id, `Workflow ${name}`);
    });
    return wf;
  }

  toggleActive(id: string) {
    assertCan("fluxos.configurar", "Apenas a administração da plataforma configura fluxos.");
    mutate((d) => {
      const w = d.workflows.find((x) => x.id === id);
      if (w) w.active = !w.active;
    });
  }
}

export { employeeName };
