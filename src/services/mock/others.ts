import { DELEGATION_UNITS, DELEGATIONS, ROLES } from "@/config/roles";
import { getDepartmentOf, getSubtreeIds } from "@/lib/org";
import { uid, validationCode } from "@/lib/utils/random";
import { getData, mutate } from "@/stores/data-store";
import type {
  AdministrationService, CommunicationService, ContractService, DepartmentService, EmployeeService, MeetingService,
  NotificationService, TaskService,
} from "@/services/contracts";
import type { Announcement, ArchiveFolder, Contract, Delegation, DocumentTemplate, Employee, Meeting, OrganizationalUnit, Task, TaskStatus } from "@/types";
import { assertCan, currentActor, employeeName, historyEntry, nextReference, nowIso, pushAudit, pushNotification } from "./effects";

/* ---------------- Estrutura organizacional ---------------- */
export class MockDepartmentService implements DepartmentService {
  create(input: Parameters<DepartmentService["create"]>[0]): OrganizationalUnit {
    assertCan("departamentos.administrar", "Apenas a administração da plataforma gere a estrutura organizacional.");
    const id = uid("un");
    const unit: OrganizationalUnit = { ...input, id, active: true, order: 999 };
    mutate((d) => {
      d.units.push(unit);
      pushAudit(d, "criacao", "departamento", id, input.name);
    });
    return unit;
  }
  update(id: string, patch: Parameters<DepartmentService["update"]>[1]) {
    assertCan("departamentos.administrar", "Apenas a administração da plataforma gere a estrutura organizacional.");
    mutate((d) => {
      const u = d.units.find((x) => x.id === id);
      if (u) Object.assign(u, patch);
      pushAudit(d, "alteracao", "departamento", id, u?.name ?? id);
    });
  }
  setHead(id: string, employeeId: string | null) {
    assertCan("departamentos.administrar", "Apenas a administração da plataforma gere a estrutura organizacional.");
    mutate((d) => {
      const u = d.units.find((x) => x.id === id);
      if (!u) return;
      u.headId = employeeId;
      pushAudit(d, "alteracao", "departamento", id, `${u.name}: responsável ${employeeName(d, employeeId)}`);
    });
  }
  move(id: string, newParentId: string) {
    assertCan("departamentos.administrar", "Apenas a administração da plataforma gere a estrutura organizacional.");
    mutate((d) => {
      const u = d.units.find((x) => x.id === id);
      if (!u || id === newParentId) return;
      if (getSubtreeIds(d.units, id).has(newParentId)) throw new Error("Não é possível mover uma unidade para dentro de si própria.");
      u.parentId = newParentId;
      pushAudit(d, "alteracao", "departamento", id, `${u.name} movida para ${d.units.find((x) => x.id === newParentId)?.name}`);
    });
  }
  toggleActive(id: string) {
    assertCan("departamentos.administrar", "Apenas a administração da plataforma gere a estrutura organizacional.");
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
    assertCan("funcionarios.cadastrar", "O seu perfil não permite cadastrar funcionários.");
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
    assertCan("funcionarios.cadastrar", "O seu perfil não permite alterar dados de funcionários.");
    mutate((d) => {
      const e = d.employees.find((x) => x.id === id);
      if (e) Object.assign(e, patch);
      pushAudit(d, "alteracao_utilizador", "utilizador", id, `Funcionário alterado: ${e?.name}`);
    });
  }
  addPosition(title: string) {
    assertCan("funcionarios.cadastrar", "O seu perfil não permite criar cargos.");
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
    assertCan(["documentos.elaborar", "documentos.registar"], "O seu perfil não permite registar contratos.");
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
    assertCan("aprovacoes.decidir", "O seu perfil não permite aprovar contratos.");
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
    assertCan("assinaturas.aplicar", "O seu perfil não permite assinar contratos.");
    const { employee } = currentActor();
    mutate((d) => {
      const c = requireContract(id, d);
      c.status = new Date(c.endDate) < new Date() ? "expirado" : "activo";
      c.history.push(historyEntry(employee.id, "assinatura", "Assinatura", `Código ${validationCode()} — sem validade jurídica`));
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
    assertCan("utilizadores.administrar", "Apenas a administração da plataforma gere utilizadores.");
    mutate((d) => {
      const u = d.users.find((x) => x.id === userId);
      if (!u) return;
      u.active = !u.active;
      pushAudit(d, "alteracao_utilizador", "utilizador", userId, `${u.email} ${u.active ? "activada" : "desactivada"}`);
    });
  }
  changeUserRole(userId: string, roleId: Parameters<AdministrationService["changeUserRole"]>[1]) {
    assertCan("permissoes.administrar", "Apenas a administração da plataforma gere permissões.");
    mutate((d) => {
      const u = d.users.find((x) => x.id === userId);
      if (!u) return;
      const old = ROLES[u.roleId].name;
      u.roleId = roleId;
      pushAudit(d, "alteracao_permissoes", "perfil", userId, `${u.email}: ${old} → ${ROLES[roleId].name}`);
    });
  }
  setUserDelegations(userId: string, delegations: Delegation[]) {
    assertCan("permissoes.administrar", "Apenas a administração da plataforma atribui delegações.");
    mutate((d) => {
      const u = d.users.find((x) => x.id === userId);
      if (!u) return;
      const emp = d.employees.find((e) => e.id === u.employeeId);
      if (delegations.length && (!emp || !(DELEGATION_UNITS as readonly string[]).includes(emp.unitId))) {
        throw new Error("As delegações técnicas só podem ser atribuídas a funcionários do Secretariado ou do Gabinete de Apoio Técnico.");
      }
      const before = u.delegations.map((x) => DELEGATIONS[x].name).join(", ") || "nenhuma";
      u.delegations = [...new Set(delegations)];
      const after = u.delegations.map((x) => DELEGATIONS[x].name).join(", ") || "nenhuma";
      pushAudit(d, "alteracao_permissoes", "perfil", userId, `${u.email}: delegações ${before} → ${after}`);
    });
  }
  saveTemplate(template: DocumentTemplate) {
    assertCan("modelos.administrar", "Apenas a administração da plataforma gere modelos de documentos.");
    mutate((d) => {
      const now = nowIso();
      if (template.id) {
        const t = d.templates.find((x) => x.id === template.id);
        if (t) Object.assign(t, { ...template, updatedAt: now });
      } else d.templates.unshift({ ...template, id: uid("tpl"), updatedAt: now });
      pushAudit(d, "alteracao", "documento", template.id || null, `Modelo de documento: ${template.name}`);
    });
  }
  updateSettings(patch: Parameters<AdministrationService["updateSettings"]>[0]) {
    assertCan("configuracoes.administrar", "Apenas a administração da plataforma altera as configurações.");
    mutate((d) => {
      Object.assign(d.settings, patch);
      pushAudit(d, "alteracao", "perfil", null, "Configurações gerais alteradas");
    });
  }
  createFolder(name: string, parentPath: string): ArchiveFolder {
    assertCan("arquivo.administrar", "O seu perfil não permite criar pastas de arquivo.");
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
