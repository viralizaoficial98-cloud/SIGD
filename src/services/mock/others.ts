import { ROLES } from "@/config/roles";
import { getDepartmentOf, getSubtreeIds } from "@/lib/org";
import { uid, validationCode } from "@/lib/utils/random";
import { getData, mutate } from "@/stores/data-store";
import type {
  AdministrationService, CommunicationService, ContractService, CorrespondenceService, DepartmentService, EmployeeService, MeetingService,
  NotificationService, RegisterCorrespondenceInput, TaskService,
} from "@/services/contracts";
import type { Announcement, ArchiveFolder, Contract, Correspondence, Document, Employee, Meeting, OrganizationalUnit, Protocol, Task, TaskStatus } from "@/types";
import { closeInbox, currentActor, documentReference, employeeName, historyEntry, nextReference, nowIso, pushAudit, pushInbox, pushNotification } from "./effects";

/* ---------------- Estrutura organizacional ---------------- */
export class MockDepartmentService implements DepartmentService {
  create(input: Parameters<DepartmentService["create"]>[0]): OrganizationalUnit {
    const id = uid("un");
    const unit: OrganizationalUnit = { ...input, id, active: true, order: 999 };
    mutate((d) => {
      d.units.push(unit);
      pushAudit(d, "criacao", "departamento", id, input.name);
    });
    return unit;
  }
  update(id: string, patch: Parameters<DepartmentService["update"]>[1]) {
    mutate((d) => {
      const u = d.units.find((x) => x.id === id);
      if (u) Object.assign(u, patch);
      pushAudit(d, "alteracao", "departamento", id, u?.name ?? id);
    });
  }
  setHead(id: string, employeeId: string | null) {
    mutate((d) => {
      const u = d.units.find((x) => x.id === id);
      if (!u) return;
      u.headId = employeeId;
      pushAudit(d, "alteracao", "departamento", id, `${u.name}: responsável ${employeeName(d, employeeId)}`);
    });
  }
  move(id: string, newParentId: string) {
    mutate((d) => {
      const u = d.units.find((x) => x.id === id);
      if (!u || id === newParentId) return;
      if (getSubtreeIds(d.units, id).has(newParentId)) throw new Error("Não é possível mover uma unidade para dentro de si própria.");
      u.parentId = newParentId;
      pushAudit(d, "alteracao", "departamento", id, `${u.name} movida para ${d.units.find((x) => x.id === newParentId)?.name}`);
    });
  }
  toggleActive(id: string) {
    mutate((d) => {
      const u = d.units.find((x) => x.id === id);
      if (!u) return;
      u.active = !u.active;
      pushAudit(d, "alteracao", "departamento", id, `${u.name} ${u.active ? "activada" : "desactivada"}`);
    });
  }
}

/* ---------------- Funcionários ---------------- */
export class MockEmployeeService implements EmployeeService {
  create(input: Parameters<EmployeeService["create"]>[0]): Employee {
    let e!: Employee;
    mutate((d) => {
      const n = d.employees.length + 1;
      const parts = input.name.trim().split(/\s+/);
      e = {
        ...input,
        id: uid("emp"),
        number: `A5-${String(n + 100).padStart(4, "0")}`,
        initials: ((parts[0]?.[0] ?? "") + (parts[parts.length - 1]?.[0] ?? "")).toUpperCase(),
        phone: "+244 900 000 000",
        admissionDate: nowIso(),
        status: "activo",
        avatarHue: 140,
      };
      d.employees.push(e);
      pushAudit(d, "alteracao_utilizador", "utilizador", e.id, `Funcionário criado: ${e.name}`);
    });
    return e;
  }
  update(id: string, patch: Parameters<EmployeeService["update"]>[1]) {
    mutate((d) => {
      const e = d.employees.find((x) => x.id === id);
      if (e) Object.assign(e, patch);
      pushAudit(d, "alteracao_utilizador", "utilizador", id, `Funcionário alterado: ${e?.name}`);
    });
  }
  addPosition(title: string) {
    mutate((d) => {
      if (!d.positions.includes(title)) d.positions.push(title);
      d.settings.positions = d.positions;
    });
  }
}

/* ---------------- Contratos ---------------- */
function requireContract(id: string, d = getData()) {
  const c = d.contracts.find((x) => x.id === id);
  if (!c) throw new Error("Contrato inexistente");
  return c;
}

export class MockContractService implements ContractService {
  register(input: Parameters<ContractService["register"]>[0]): Contract {
    const { employee } = currentActor();
    let c!: Contract;
    mutate((d) => {
      const dep = getDepartmentOf(d.units, input.unitId);
      c = { ...input, id: uid("ctr"), number: nextReference(d, `CTR/${dep?.code ?? "GER"}`), status: "rascunho", documentIds: [], attachments: [], renewals: [], history: [historyEntry(employee.id, "criacao", "Contrato registado", "Registo inicial (demonstração)")] };
      d.contracts.unshift(c);
      pushAudit(d, "criacao", "contrato", c.id, `${c.number} — ${c.entity}`);
    });
    return c;
  }
  review(id: string, note: string) {
    const { employee } = currentActor();
    mutate((d) => {
      const c = requireContract(id, d);
      c.status = "em_revisao";
      c.history.push(historyEntry(employee.id, "parecer", "Revisão", note || "Contrato em revisão"));
      pushAudit(d, "alteracao", "contrato", id, c.number);
    });
  }
  sendForApproval(id: string, approverId: string) {
    const { employee } = currentActor();
    mutate((d) => {
      const c = requireContract(id, d);
      c.status = "pendente_aprovacao";
      c.history.push(historyEntry(employee.id, "encaminhamento", "Enviado para aprovação", `A ${employeeName(d, approverId)}`));
      pushNotification(d, approverId, "aprovacao_solicitada", "Aprovação de contrato", `${c.number} — ${c.entity}`, `/contratos/${c.id}`);
      pushAudit(d, "encaminhamento", "contrato", id, c.number);
    });
  }
  approve(id: string) {
    const { employee } = currentActor();
    mutate((d) => {
      const c = requireContract(id, d);
      c.status = "aguardar_assinatura";
      c.history.push(historyEntry(employee.id, "aprovacao", "Aprovado", `Aprovado por ${employee.name}`));
      pushNotification(d, c.responsibleId, "documento_aprovado", "Contrato aprovado", `${c.number} — ${c.entity}`, `/contratos/${c.id}`);
      pushAudit(d, "aprovacao", "contrato", id, c.number);
    });
  }
  sign(id: string) {
    const { employee } = currentActor();
    mutate((d) => {
      const c = requireContract(id, d);
      c.status = new Date(c.endDate) < new Date() ? "expirado" : "activo";
      c.history.push(historyEntry(employee.id, "assinatura", "Assinatura (simulada)", `Código ${validationCode()} — sem validade jurídica`));
      pushAudit(d, "assinatura", "contrato", id, c.number);
    });
  }
  renew(id: string, newEnd: string, note: string) {
    const { employee } = currentActor();
    mutate((d) => {
      const c = requireContract(id, d);
      c.renewals.push({ id: uid("ren"), at: nowIso(), previousEnd: c.endDate, newEnd, byId: employee.id, note: note || "Renovação iniciada" });
      c.endDate = newEnd;
      c.status = "pendente_aprovacao";
      c.history.push(historyEntry(employee.id, "versao", "Renovação iniciada", note || "Proposta de renovação submetida"));
      pushAudit(d, "alteracao", "contrato", id, `${c.number} — renovação`);
    });
  }
  close(id: string, note: string) {
    const { employee } = currentActor();
    mutate((d) => {
      const c = requireContract(id, d);
      c.status = "encerrado";
      c.history.push(historyEntry(employee.id, "conclusao", "Contrato encerrado", note || "Encerramento"));
      pushAudit(d, "arquivamento", "contrato", id, c.number);
    });
  }
}

/* ---------------- Correspondência e protocolo ---------------- */
export class MockCorrespondenceService implements CorrespondenceService {
  register(input: RegisterCorrespondenceInput) {
    const { employee } = currentActor();
    let result!: { correspondence: Correspondence; protocol: Protocol | null; document: Document };
    mutate((d) => {
      const now = nowIso();
      const cid = uid("cor");
      const docId = uid("doc");
      let protocol: Protocol | null = null;
      if (input.direction !== "interna") {
        protocol = {
          id: uid("pro"),
          number: nextReference(d, input.direction === "recebida" ? "PROTO/ENT" : "PROTO/SAI"),
          direction: input.direction === "recebida" ? "entrada" : "saida",
          sender: input.sender, recipient: input.recipient, subject: input.subject, classification: input.classification,
          registeredAt: now, registeredById: employee.id, priority: input.priority, distributed: input.distribute,
          distributedToUnitId: input.distribute ? input.unitId : null, correspondenceId: cid, documentId: docId,
          attachmentName: input.attachments[0]?.name ?? null, pages: 1 + input.attachments.length, validationCode: validationCode(),
        };
        d.protocols.unshift(protocol);
      }
      const reference = input.direction === "interna" ? documentReference(d, input.unitId, "memorando") : nextReference(d, input.direction === "recebida" ? "COR/ENT" : "COR/SAI");
      const responsible = input.distribute ? input.responsibleId : employee.id;
      const c: Correspondence = {
        id: cid, reference, direction: input.direction, sender: input.sender, recipient: input.recipient, subject: input.subject, summary: input.summary,
        date: now, channel: input.channel, attachments: input.attachments, responseDeadline: input.responseDeadline, responsibleId: responsible,
        unitId: input.unitId, status: "pendente", priority: input.priority, confidentiality: input.confidentiality, receiptConfirmed: false,
        protocolId: protocol?.id ?? null, documentId: docId,
        history: [historyEntry(employee.id, "criacao", "Correspondência registada", protocol ? `Protocolo ${protocol.number}` : "Registo interno")],
      };
      const doc: Document = {
        id: docId, reference: protocol?.number.replace("PROTO", "DOC") ?? reference, title: input.subject, subject: input.subject, description: input.summary,
        typeId: input.classification, category: "Administrativo", keywords: ["correspondência", input.direction], unitId: input.unitId, sectionId: null,
        authorId: employee.id, responsibleId: responsible, recipient: input.recipient, createdAt: now, updatedAt: now, deadline: input.responseDeadline,
        status: "registado", priority: input.priority, confidentiality: input.confidentiality, processId: null,
        content: `<p><strong>Remetente:</strong> ${input.sender}</p><p><strong>Destinatário:</strong> ${input.recipient}</p><p><strong>Assunto:</strong> ${input.subject}</p><hr/><p>${input.summary || "Correspondência digitalizada (demonstração)."}</p>`,
        fileKind: "pdf", pages: 1 + input.attachments.length, attachments: input.attachments,
        versions: [{ id: uid("v"), version: "1.0", authorId: employee.id, createdAt: now, description: "Digitalização e registo", status: "registado", content: input.summary, attachmentIds: input.attachments.map((a) => a.id) }],
        history: [historyEntry(employee.id, "criacao", "Registado em protocolo", protocol?.number ?? reference)],
        opinions: [], comments: [], signatures: [], relatedIds: [], favoriteOf: [], locked: false, archivedAt: null, retentionYears: d.settings.defaultRetentionYears, isDemo: true,
      };
      if (input.distribute) {
        c.history.push(historyEntry(employee.id, "encaminhamento", "Distribuído", `Para ${employeeName(d, input.responsibleId)}`));
        doc.history.push(historyEntry(employee.id, "encaminhamento", "Encaminhado", `Para ${employeeName(d, input.responsibleId)}`));
        doc.status = "em_analise";
        c.status = "em_tratamento";
        pushInbox(d, { recipientId: input.responsibleId, senderId: employee.id, entityType: "documento", entityId: docId, kind: "encaminhamento", deadline: input.responseDeadline, note: `Correspondência ${protocol?.number ?? reference}` });
        pushNotification(d, input.responsibleId, "novo_documento", "Nova correspondência", `${protocol?.number ?? reference} — ${input.subject}`, `/documentos/${docId}`);
      }
      d.correspondences.unshift(c);
      d.documents.unshift(doc);
      pushAudit(d, "criacao", "protocolo", protocol?.id ?? cid, `${protocol?.number ?? reference} — ${input.subject}`);
      result = { correspondence: c, protocol, document: doc };
    });
    const data = getData();
    return {
      correspondence: data.correspondences.find((x) => x.id === result.correspondence.id)!,
      protocol: result.protocol ? data.protocols.find((x) => x.id === result.protocol!.id)! : null,
      document: data.documents.find((x) => x.id === result.document.id)!,
    };
  }

  distribute(correspondenceId: string, unitId: string, responsibleId: string, note: string) {
    const { employee } = currentActor();
    mutate((d) => {
      const c = d.correspondences.find((x) => x.id === correspondenceId);
      if (!c) return;
      c.unitId = unitId;
      c.responsibleId = responsibleId;
      c.status = "em_tratamento";
      c.history.push(historyEntry(employee.id, "encaminhamento", "Distribuído", `Para ${employeeName(d, responsibleId)}${note ? ` — ${note}` : ""}`));
      const p = d.protocols.find((x) => x.correspondenceId === correspondenceId);
      if (p) { p.distributed = true; p.distributedToUnitId = unitId; }
      const entityId = c.documentId ?? c.id;
      const doc = c.documentId ? d.documents.find((x) => x.id === c.documentId) : undefined;
      if (doc) { doc.responsibleId = responsibleId; doc.status = "em_analise"; doc.unitId = unitId; doc.history.push(historyEntry(employee.id, "encaminhamento", "Encaminhado", `Para ${employeeName(d, responsibleId)}`)); }
      closeInbox(d, c.id, employee.id);
      pushInbox(d, { recipientId: responsibleId, senderId: employee.id, entityType: doc ? "documento" : "correspondencia", entityId, kind: "encaminhamento", deadline: c.responseDeadline, note: note || "Correspondência para tratamento." });
      pushNotification(d, responsibleId, "documento_encaminhado", "Correspondência distribuída", `${c.reference} — ${c.subject}`, doc ? `/documentos/${doc.id}` : `/correspondencias/${c.id}`);
      pushAudit(d, "encaminhamento", "correspondencia", c.id, `${c.reference} → ${employeeName(d, responsibleId)}`);
    });
  }

  confirmReceipt(id: string) {
    const { employee } = currentActor();
    mutate((d) => {
      const c = d.correspondences.find((x) => x.id === id);
      if (!c) return;
      c.receiptConfirmed = true;
      if (c.status === "pendente") c.status = "em_tratamento";
      c.history.push(historyEntry(employee.id, "consulta", "Recepção confirmada", `Por ${employee.name}`));
    });
  }

  reply(id: string, text: string): Correspondence {
    const { employee } = currentActor();
    let reply!: Correspondence;
    mutate((d) => {
      const c = d.correspondences.find((x) => x.id === id);
      if (!c) return;
      reply = {
        ...JSON.parse(JSON.stringify(c)),
        id: uid("cor"),
        reference: nextReference(d, "COR/SAI"),
        direction: "expedida",
        sender: "ALFA 5, S.A.",
        recipient: c.sender,
        subject: `RE: ${c.subject}`,
        summary: text,
        date: nowIso(),
        status: "respondida",
        responseDeadline: null,
        responsibleId: employee.id,
        attachments: [],
        receiptConfirmed: true,
        history: [historyEntry(employee.id, "criacao", "Resposta elaborada", `Resposta a ${c.reference}: ${text.slice(0, 100)}`)],
      };
      d.correspondences.unshift(reply);
      c.status = "respondida";
      c.history.push(historyEntry(employee.id, "conclusao", "Respondida", reply.reference));
      pushAudit(d, "criacao", "correspondencia", reply.id, `${reply.reference} — resposta a ${c.reference}`);
    });
    return reply;
  }

  setStatus(id: string, status: Correspondence["status"]) {
    const { employee } = currentActor();
    mutate((d) => {
      const c = d.correspondences.find((x) => x.id === id);
      if (!c) return;
      c.status = status;
      c.history.push(historyEntry(employee.id, status === "arquivada" ? "arquivo" : "conclusao", status === "arquivada" ? "Arquivada" : "Concluída", ""));
      if (status === "concluida" || status === "arquivada") closeInbox(d, c.id);
      pushAudit(d, status === "arquivada" ? "arquivamento" : "alteracao", "correspondencia", id, c.reference);
    });
  }
}

/* ---------------- Tarefas ---------------- */
export class MockTaskService implements TaskService {
  create(input: Parameters<TaskService["create"]>[0]): Task {
    const { employee } = currentActor();
    let t!: Task;
    mutate((d) => {
      const assignee = d.employees.find((e) => e.id === input.assigneeId);
      const dep = assignee ? getDepartmentOf(d.units, assignee.unitId) : undefined;
      t = {
        id: uid("tar"), title: input.title, description: input.description, assigneeId: input.assigneeId, createdById: employee.id,
        unitId: dep?.id ?? employee.unitId, processId: input.processId, documentId: input.documentId, meetingId: input.meetingId,
        priority: input.priority, startDate: nowIso(), deadline: input.deadline, status: "por_iniciar", completedAt: null, comments: [],
        checklist: (input.checklist ?? []).filter(Boolean).map((text) => ({ id: uid("ck"), text, done: false })),
      };
      d.tasks.unshift(t);
      if (input.assigneeId !== employee.id) pushNotification(d, input.assigneeId, "nova_tarefa", "Nova tarefa atribuída", input.title, `/tarefas?tarefa=${t.id}`);
      pushAudit(d, "criacao", "tarefa", t.id, input.title);
    });
    return t;
  }
  move(id: string, status: TaskStatus) {
    mutate((d) => {
      const t = d.tasks.find((x) => x.id === id);
      if (!t || t.status === status) return;
      t.status = status;
      t.completedAt = status === "concluido" ? nowIso() : null;
      if (status === "concluido") t.checklist.forEach((c) => (c.done = true));
      pushAudit(d, "alteracao", "tarefa", id, `${t.title} → ${status}`);
    });
  }
  toggleChecklist(id: string, itemId: string) {
    mutate((d) => {
      const t = d.tasks.find((x) => x.id === id);
      const c = t?.checklist.find((x) => x.id === itemId);
      if (c) c.done = !c.done;
    });
  }
  addComment(id: string, text: string) {
    const { employee } = currentActor();
    mutate((d) => {
      const t = d.tasks.find((x) => x.id === id);
      t?.comments.push({ id: uid("tc"), authorId: employee.id, createdAt: nowIso(), text });
    });
  }
}

/* ---------------- Reuniões ---------------- */
function requireMeeting(d: ReturnType<typeof getData>, id: string): Meeting {
  const m = d.meetings.find((x) => x.id === id);
  if (!m) throw new Error("Reunião inexistente");
  return m;
}

export class MockMeetingService implements MeetingService {
  create(input: Parameters<MeetingService["create"]>[0]): Meeting {
    const { employee } = currentActor();
    let m!: Meeting;
    mutate((d) => {
      m = {
        id: uid("reu"), title: input.title, kind: input.kind, date: input.date, endDate: input.endDate, location: input.location, organizerId: employee.id,
        participantIds: Array.from(new Set([employee.id, ...input.participantIds])),
        agenda: input.agenda.filter(Boolean).map((title) => ({ id: uid("ag"), title, presenterId: employee.id, durationMin: 20 })),
        supportDocIds: [], status: "agendada", minutes: { content: "", status: "por_elaborar", approvedById: null, publishedAt: null }, deliberations: [], confidentiality: input.confidentiality,
      };
      d.meetings.push(m);
      pushAudit(d, "criacao", "reuniao", m.id, m.title);
    });
    return m;
  }
  convoke(id: string) {
    mutate((d) => {
      const m = requireMeeting(d, id);
      m.status = "convocada";
      m.participantIds.forEach((pid) => pushNotification(d, pid, "nova_reuniao", "Convocatória de reunião", m.title, `/reunioes/${m.id}`));
      pushAudit(d, "encaminhamento", "reuniao", id, `Convocatória: ${m.title}`);
    });
  }
  addParticipants(id: string, ids: string[]) {
    mutate((d) => {
      const m = requireMeeting(d, id);
      ids.forEach((x) => { if (!m.participantIds.includes(x)) { m.participantIds.push(x); if (m.status === "convocada") pushNotification(d, x, "nova_reuniao", "Convocatória de reunião", m.title, `/reunioes/${m.id}`); } });
    });
  }
  addAgendaItem(id: string, title: string) {
    const { employee } = currentActor();
    mutate((d) => {
      requireMeeting(d, id).agenda.push({ id: uid("ag"), title, presenterId: employee.id, durationMin: 15 });
    });
  }
  markHeld(id: string) {
    mutate((d) => {
      const m = requireMeeting(d, id);
      m.status = "realizada";
      if (m.minutes.status === "por_elaborar") m.minutes.status = "rascunho";
    });
  }
  addDeliberation(id: string, text: string, responsibleId: string, deadline: string) {
    mutate((d) => {
      requireMeeting(d, id).deliberations.push({ id: uid("del"), text, responsibleId, deadline, taskId: null });
    });
  }
  saveMinutes(id: string, content: string) {
    mutate((d) => {
      const m = requireMeeting(d, id);
      m.minutes.content = content;
      if (m.minutes.status === "por_elaborar") m.minutes.status = "rascunho";
    });
  }
  requestMinutesApproval(id: string) {
    mutate((d) => {
      const m = requireMeeting(d, id);
      m.minutes.status = "em_aprovacao";
      m.status = "acta_em_aprovacao";
      pushNotification(d, "emp-pca", "aprovacao_solicitada", "Aprovação de acta", m.title, `/reunioes/${m.id}`);
      pushAudit(d, "encaminhamento", "reuniao", id, `Acta para aprovação: ${m.title}`);
    });
  }
  publishMinutes(id: string) {
    const { employee } = currentActor();
    mutate((d) => {
      const m = requireMeeting(d, id);
      m.minutes.status = "publicada";
      m.minutes.approvedById = employee.id;
      m.minutes.publishedAt = nowIso();
      m.status = "acta_publicada";
      m.participantIds.forEach((pid) => pushNotification(d, pid, "comunicado", "Acta publicada", m.title, `/reunioes/${m.id}`));
      pushAudit(d, "aprovacao", "reuniao", id, `Acta publicada: ${m.title}`);
    });
  }
  createTaskFromDeliberation(meetingId: string, deliberationId: string) {
    const { employee } = currentActor();
    mutate((d) => {
      const m = requireMeeting(d, meetingId);
      const del = m.deliberations.find((x) => x.id === deliberationId);
      if (!del || del.taskId) return;
      const resp = d.employees.find((e) => e.id === del.responsibleId);
      const t: Task = {
        id: uid("tar"), title: del.text.replace(/\.$/, ""), description: `Deliberação da reunião: ${m.title}.`, assigneeId: del.responsibleId, createdById: employee.id,
        unitId: resp ? getDepartmentOf(d.units, resp.unitId)?.id ?? resp.unitId : employee.unitId, processId: null, documentId: null, meetingId,
        priority: "alta", startDate: nowIso(), deadline: del.deadline, status: "por_iniciar", completedAt: null, comments: [], checklist: [{ id: uid("ck"), text: "Executar deliberação", done: false }],
      };
      d.tasks.unshift(t);
      del.taskId = t.id;
      pushNotification(d, del.responsibleId, "nova_tarefa", "Nova tarefa (deliberação)", t.title, `/tarefas?tarefa=${t.id}`);
    });
  }
}

/* ---------------- Comunicação, notificações, administração ---------------- */
export class MockCommunicationService implements CommunicationService {
  publish(input: Parameters<CommunicationService["publish"]>[0]): Announcement {
    const { employee } = currentActor();
    let a!: Announcement;
    mutate((d) => {
      a = { ...input, id: uid("com"), authorId: employee.id, publishedAt: nowIso(), readBy: [employee.id] };
      d.announcements.unshift(a);
      const targets = input.audience.kind === "empresa" ? d.employees.map((e) => e.id)
        : input.audience.kind === "funcionario" ? input.audience.ids
        : d.employees.filter((e) => input.audience.ids.some((u) => getSubtreeIds(d.units, u).has(e.unitId))).map((e) => e.id);
      const demoTargets = new Set(d.users.map((u) => u.employeeId));
      targets.filter((t) => demoTargets.has(t) && t !== employee.id).forEach((t) => pushNotification(d, t, "comunicado", "Novo comunicado interno", input.title, `/comunicacao?id=${a.id}`));
    });
    return a;
  }
  markRead(id: string) {
    const { employee } = currentActor();
    mutate((d) => {
      const a = d.announcements.find((x) => x.id === id);
      if (a && !a.readBy.includes(employee.id)) a.readBy.push(employee.id);
    });
  }
  togglePin(id: string) {
    mutate((d) => {
      const a = d.announcements.find((x) => x.id === id);
      if (a) a.pinned = !a.pinned;
    });
  }
}

export class MockNotificationService implements NotificationService {
  markRead(id: string) {
    mutate((d) => {
      const n = d.notifications.find((x) => x.id === id);
      if (n) n.read = true;
    });
  }
  markAllRead() {
    const { employee } = currentActor();
    mutate((d) => d.notifications.forEach((n) => { if (n.recipientId === employee.id) n.read = true; }));
  }
  setPreference(type: Parameters<NotificationService["setPreference"]>[0], enabled: boolean) {
    mutate((d) => { d.settings.notificationPrefs[type] = enabled; });
  }
}

export class MockAdministrationService implements AdministrationService {
  toggleUserActive(userId: string) {
    mutate((d) => {
      const u = d.users.find((x) => x.id === userId);
      if (!u) return;
      u.active = !u.active;
      pushAudit(d, "alteracao_utilizador", "utilizador", userId, `${u.email} ${u.active ? "activada" : "desactivada"}`);
    });
  }
  changeUserRole(userId: string, roleId: Parameters<AdministrationService["changeUserRole"]>[1]) {
    mutate((d) => {
      const u = d.users.find((x) => x.id === userId);
      if (!u) return;
      const old = ROLES[u.roleId].name;
      u.roleId = roleId;
      pushAudit(d, "alteracao_permissoes", "perfil", userId, `${u.email}: ${old} → ${ROLES[roleId].name}`);
    });
  }
  updateSettings(patch: Parameters<AdministrationService["updateSettings"]>[0]) {
    mutate((d) => {
      Object.assign(d.settings, patch);
      pushAudit(d, "alteracao", "perfil", null, "Configurações gerais alteradas");
    });
  }
  createFolder(name: string, parentPath: string): ArchiveFolder {
    const { employee } = currentActor();
    const f: ArchiveFolder = { id: uid("pasta"), name, parentId: parentPath, createdById: employee.id, createdAt: nowIso() };
    mutate((d) => { d.folders.push(f); });
    return f;
  }
  logReport(name: string, format: "pdf" | "csv" | "impressao") {
    mutate((d) => pushAudit(d, "download", "relatorio", null, `${name} (${format.toUpperCase()})`));
  }
}

export function markInboxRead(id: string, read = true) {
  mutate((d) => {
    const i = d.inbox.find((x) => x.id === id);
    if (i) i.read = read;
  });
}

export function setInboxState(id: string, state: "a_tratar" | "aguardar_resposta" | "devolvido" | "concluido") {
  mutate((d) => {
    const i = d.inbox.find((x) => x.id === id);
    if (i) i.state = state;
  });
}
