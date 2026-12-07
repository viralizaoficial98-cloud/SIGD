/* ==========================================================================
   Semente de dados de DEMONSTRAÇÃO — determinística e coerente.
   Todas as entidades são fictícias. Os dashboards calculam indicadores a
   partir destes mesmos dados (nenhum valor está fixo na interface).
   ========================================================================== */
import { DOCUMENT_TYPES } from "@/config/document-types";
import { FIN_TECH_EMPLOYEE_ID } from "@/config/roles";
import { getAdministrationOf, getDepartmentOf, getSubtreeIds } from "@/lib/org";
import { createRng, validationCode, type Rng } from "@/lib/utils/random";
import { ORGANIZATION_SEED } from "@/mocks/departments/organization";
import { AREAS, CATALOG, CLIENTES, FORNECEDORES, LOCAIS, MONTHS, SEMESTRES, TEMAS, TEMAS_RH, TRIMESTRES } from "@/mocks/documents/catalog";
import { generateContent, TEMPLATES_SEED } from "@/mocks/documents/content";
import { assignUnitHeads, generateEmployees } from "@/mocks/employees/employees";
import { WORKFLOWS_SEED } from "@/mocks/workflows/workflows";
import { applySeedSignatureFlows, seedUserSignatures } from "@/mocks/signatures/flows";
import { seedFlows } from "./flows";
import type {
  Announcement, Approval, AppSettings, ArchiveFolder, Attachment, AuditAction, AuditLog, Confidentiality, Contract, ContractStatus, ContractType,
  ActiveCall, CallRecord, ChatMessage, ClarificationRequest, Conversation, Dispatch, Document, DocumentStatus, DocumentTemplate, DocumentTypeId, DocumentVersion, Employee, FileKind,
  HistoryEntry, InboxItem, Meeting, Notification, NotificationType, OrganizationalUnit, Priority, Process, ProcessStatus, ProcessStep, Registry, RegistryNature, RegistryStatus,
  Task, TaskStatus, User, UserSignature, Workflow,
} from "@/types";

export interface SeedData {
  units: OrganizationalUnit[];
  employees: Employee[];
  users: User[];
  documents: Document[];
  inbox: InboxItem[];
  registries: Registry[];
  clarifications: ClarificationRequest[];
  conversations: Conversation[];
  messages: ChatMessage[];
  calls: CallRecord[];
  activeCall: ActiveCall | null;
  processes: Process[];
  workflows: Workflow[];
  approvals: Approval[];
  dispatches: Dispatch[];
  contracts: Contract[];
  meetings: Meeting[];
  tasks: Task[];
  announcements: Announcement[];
  notifications: Notification[];
  auditLogs: AuditLog[];
  templates: DocumentTemplate[];
  folders: ArchiveFolder[];
  settings: AppSettings;
  sequences: Record<string, number>;
  positions: string[];
  /** Assinaturas pessoais registadas (apenas em memória). */
  userSignatures: Record<string, UserSignature>;
}

export const DEMO_USERS_DEF: Omit<User, "lastAccess" | "email">[] = [
  { id: "u-pca", employeeId: "emp-pca", roleId: "pca", delegations: [], label: "Presidente do Conselho de Administração", description: "Decisões, despachos, aprovações finais e assinaturas.", active: true },
  { id: "u-secretariado", employeeId: "emp-sec", roleId: "secretariado", delegations: ["secretario_autorizado", "administracao_plataforma"], label: "Secretária Executiva", description: "Protocolo, correspondências, formalização de despachos e administração da plataforma.", active: true },
  { id: "u-sec-ass", employeeId: "emp-sec-ass", roleId: "secretariado", delegations: [], label: "Assistente Administrativa do Secretariado", description: "Consulta e apoio administrativo, sem registo oficial atribuído.", active: true },
  { id: "u-admin-sis", employeeId: "emp-ti", roleId: "apoio_tecnico", delegations: ["administracao_plataforma"], label: "Responsável de Tecnologias de Informação", description: "Administração da plataforma: utilizadores, permissões, fluxos e configurações.", active: true },
  { id: "u-auditor", employeeId: "emp-aud", roleId: "auditor", delegations: [], label: "Auditor Interno Chefe", description: "Consulta de histórico, conformidade e auditoria.", active: true },
  { id: "u-adm-af", employeeId: "emp-adm-af", roleId: "admin_af", delegations: [], label: "Administradora de Administração e Finanças", description: "Pelouro de Finanças, RH, Património e Comercial.", active: true },
  { id: "u-adm-ao", employeeId: "emp-adm-ao", roleId: "admin_op", delegations: [], label: "Administrador da Área Operativa", description: "Pelouro Operativo, Valores e Alarmes, CENFORSEG.", active: true },
  { id: "u-ai", employeeId: "emp-ai1", roleId: "admin_indep", delegations: [], label: "Administrador Independente", description: "Consulta e acompanhamento não executivo.", active: true },
  { id: "u-chefe-rh", employeeId: "emp-rh", roleId: "chefe_dep", delegations: [], label: "Chefe de Departamento — Recursos Humanos", description: "Gestão documental do Departamento de RH.", active: true },
  { id: "u-chefe-fin", employeeId: "emp-fin", roleId: "chefe_dep", delegations: [], label: "Chefe de Departamento — Contabilidade e Finanças", description: "Pagamentos, orçamento e relatórios financeiros.", active: true },
  { id: "u-chefe-com", employeeId: "emp-com", roleId: "chefe_dep", delegations: [], label: "Chefe de Departamento — Comercial", description: "Propostas, clientes e contratos comerciais.", active: true },
  { id: "u-chefe-ops", employeeId: "emp-ops", roleId: "chefe_dep", delegations: [], label: "Chefe de Departamento — Operativo", description: "Requisições, ocorrências e relatórios operacionais.", active: true },
  { id: "u-chefe-pat", employeeId: "emp-pat", roleId: "chefe_dep", delegations: [], label: "Chefe de Departamento — Património e Serviços Gerais", description: "Património, manutenção e serviços gerais.", active: true },
  { id: "u-chefe-tva", employeeId: "emp-tva", roleId: "chefe_dep", delegations: [], label: "Chefe de Departamento — Transporte de Valores e Alarmes", description: "Transporte de valores e centralização de alarmes.", active: true },
  { id: "u-chefe-cenf", employeeId: "emp-cenf", roleId: "chefe_dep", delegations: [], label: "Director do CENFORSEG", description: "Formação e certificação de pessoal de segurança.", active: true },
  { id: "u-chefe-sec", employeeId: "emp-cmp", roleId: "chefe_sec", delegations: [], label: "Chefe de Secção — Compras", description: "Procedimentos de compras e fornecedores.", active: true },
  { id: "u-func-ops", employeeId: "emp-min-tec", roleId: "funcionario", delegations: [], label: "Técnico Operativo — Área Mineira", description: "Requisições e relatórios operacionais.", active: true },
  { id: "u-func-fin", employeeId: FIN_TECH_EMPLOYEE_ID, roleId: "funcionario", delegations: [], label: "Técnico Financeiro — Contabilidade e Finanças", description: "Elaboração de documentos financeiros e acompanhamento de processos.", active: true },
  { id: "u-func-com", employeeId: "emp-mkt-tec", roleId: "funcionario", delegations: [], label: "Técnica de Marketing e Vendas", description: "Propostas comerciais e marketing.", active: true },
];

/** Identificador do documento salarial usado no cenário de controlo de acesso. */
export const SALARY_DOC_ID = "doc-salarial-nov";

const SEED = 20260512;

export function createSeed(nowInput: Date = new Date()): SeedData {
  const rng = createRng(SEED);
  const now = new Date(nowInput);
  const year = now.getFullYear();
  const DAY = 86_400_000;
  const at = (daysAgo: number, hour = rng.int(8, 17), minute = rng.int(0, 59)) => {
    const d = new Date(now.getTime() - daysAgo * DAY);
    d.setHours(hour, minute, 0, 0);
    return d;
  };
  const iso = (d: Date) => d.toISOString();
  const plusDays = (d: Date | string, days: number) => new Date(new Date(d).getTime() + days * DAY);

  /* ---------- Organização e pessoas ---------- */
  const rawEmployees = generateEmployees(rng, ORGANIZATION_SEED, now, 100);
  const units = assignUnitHeads(ORGANIZATION_SEED, rawEmployees);
  const employees = rawEmployees;
  const emp = new Map(employees.map((e) => [e.id, e]));
  const unit = new Map(units.map((u) => [u.id, u]));
  const headOf = (unitId: string) => unit.get(unitId)?.headId ?? "emp-pca";
  const deptOf = (unitId: string) => getDepartmentOf(units, unitId) ?? unit.get(unitId)!;
  const refCode = (unitId: string) => deptOf(unitId).code;
  const membersOf = (unitId: string) => {
    const ids = getSubtreeIds(units, unitId);
    return employees.filter((e) => ids.has(e.unitId) && e.status !== "inactivo");
  };
  const adminHeadOf = (unitId: string) => {
    const adm = getAdministrationOf(units, unitId);
    return adm ? headOf(adm.id) : "emp-pca";
  };

  const users: User[] = DEMO_USERS_DEF.map((u, i) => ({ ...u, email: emp.get(u.employeeId)!.email, lastAccess: iso(at(i % 3, 8 + i, 10)) }));
  const demoEmpIds = users.map((u) => u.employeeId);

  /* ---------- Sequências de referência ---------- */
  const sequences: Record<string, number> = {};
  const usedRefs = new Set<string>();
  const nextRef = (prefix: string, yr = year, start?: number): string => {
    const key = `${prefix}/${yr}`;
    if (sequences[key] === undefined) sequences[key] = start ?? rng.int(8, 60);
    let ref = "";
    do {
      sequences[key] += 1;
      ref = `${prefix}/${yr}/${String(sequences[key]).padStart(6, "0")}`;
    } while (usedRefs.has(ref));
    usedRefs.add(ref);
    return ref;
  };

  /* ---------- Utilitários ---------- */
  let hid = 0;
  const h = (atD: Date | string, actorId: string, kind: HistoryEntry["kind"], action: string, description: string): HistoryEntry => ({
    id: `h-${++hid}`, at: typeof atD === "string" ? atD : iso(atD), actorId, kind, action, description,
  });
  let aid = 0;
  const fileKinds: FileKind[] = ["pdf", "pdf", "pdf", "docx", "xlsx", "jpg"];
  const attachment = (name: string, uploadedById: string, when: Date, kind?: FileKind): Attachment => {
    const k = kind ?? rng.pick(fileKinds);
    return { id: `att-${++aid}`, name: `${name}.${k}`, size: rng.int(80, 4800) * 1024, kind: k, uploadedAt: iso(when), uploadedById };
  };
  const fill = (title: string) =>
    title
      .replace("{mes}", MONTHS[(now.getMonth() + 11 - rng.int(0, 3)) % 12])
      .replace("{ano}", String(year))
      .replace("{n}", String(rng.int(10, 240)))
      .replace("{local}", rng.pick(LOCAIS))
      .replace("{fornecedor}", rng.pick(FORNECEDORES))
      .replace("{cliente}", rng.pick(CLIENTES))
      .replace("{tema_rh}", rng.pick(TEMAS_RH))
      .replace("{tema}", rng.pick(TEMAS))
      .replace("{area}", rng.pick(AREAS))
      .replace("{trimestre}", `${rng.pick(TRIMESTRES)} ${year}`)
      .replace("{semestre}", `${rng.pick(SEMESTRES)} ${year}`)
      .replace("{matricula}", `LD-${rng.int(10, 99)}-${rng.int(10, 99)}-AA`);

  /* ======================================================================
     DOCUMENTOS
     ====================================================================== */
  const documents: Document[] = [];
  const approvals: Approval[] = [];
  const RECIPIENTS = ["Presidência do Conselho de Administração", "Administração e Finanças", "Administração da Área Operativa", "Departamento de Recursos Humanos", "Departamento Operativo", "Todos os colaboradores", "Secretariado"];

  const pickApprover = (unitId: string, conf: Confidentiality): string => {
    const top = deptOf(unitId);
    if (conf >= 4 || ["pca", "sec", "gat", "jur", "aud", "hsst", "ti", "ai"].includes(top.id)) return "emp-pca";
    const r = rng.next();
    if (r < 0.4) return headOf(top.id) === "emp-pca" ? "emp-pca" : headOf(top.id);
    if (r < 0.8) return adminHeadOf(unitId);
    return "emp-pca";
  };

  interface DocSpec {
    id?: string;
    reference?: string;
    unitId: string;
    typeId: DocumentTypeId;
    category: string;
    title: string;
    conf: Confidentiality;
    keywords: string[];
    daysAgo: number;
    status?: DocumentStatus;
    authorId?: string;
    responsibleId?: string;
    approverId?: string;
    priority?: Priority;
  }

  const statusForAge = (days: number): DocumentStatus => {
    if (days > 60) return rng.weighted([["arquivado", 45], ["concluido", 25], ["aprovado", 25], ["rejeitado", 5]] as const);
    if (days > 20) return rng.weighted([["aprovado", 28], ["concluido", 18], ["arquivado", 14], ["em_analise", 10], ["a_aguardar_aprovacao", 12], ["devolvido", 5], ["a_aguardar_assinatura", 5], ["a_aguardar_parecer", 8]] as const);
    return rng.weighted([["rascunho", 7], ["registado", 10], ["em_analise", 24], ["a_aguardar_parecer", 15], ["a_aguardar_aprovacao", 22], ["devolvido", 7], ["a_aguardar_assinatura", 5], ["aprovado", 10]] as const);
  };

  const OPEN: DocumentStatus[] = ["registado", "em_analise", "a_aguardar_parecer", "a_aguardar_aprovacao", "devolvido", "a_aguardar_assinatura"];

  const makeDoc = (s: DocSpec): Document => {
    const created = at(s.daysAgo);
    const status = s.status ?? statusForAge(s.daysAgo);
    const members = membersOf(deptOf(s.unitId).id);
    const sectionMembers = membersOf(s.unitId);
    // Os funcionários da demonstração são autores de parte dos documentos das suas unidades.
    const demoInUnit = sectionMembers.filter((e) => demoEmpIds.includes(e.id));
    const authorId = s.authorId ?? (demoInUnit.length && rng.chance(0.35) ? rng.pick(demoInUnit).id : rng.pick(sectionMembers.length ? sectionMembers : members.length ? members : employees).id);
    const conf = s.conf;
    const approverId = s.approverId ?? pickApprover(s.unitId, conf);
    const deptHead = headOf(deptOf(s.unitId).id);
    let responsibleId = s.responsibleId ?? authorId;
    if (!s.responsibleId) {
      if (status === "a_aguardar_aprovacao" || status === "a_aguardar_assinatura") responsibleId = approverId;
      else if (status === "em_analise" || status === "a_aguardar_parecer" || status === "registado") responsibleId = deptHead === authorId ? approverId : deptHead;
    }
    const typeInfo = DOCUMENT_TYPES[s.typeId];
    const deadlineDays = Math.max(3, typeInfo.defaultDeadlineDays || 5) + rng.int(0, 6);
    const deadline = OPEN.includes(status) || status === "rascunho" ? plusDays(created, deadlineDays) : plusDays(created, deadlineDays);
    const u = unit.get(s.unitId)!;
    const recipient = rng.pick(RECIPIENTS);
    const content = generateContent(rng, s.typeId, s.title, u.name, recipient);
    const priority: Priority = s.priority ?? rng.weighted([["baixa", 15], ["normal", 55], ["alta", 22], ["urgente", 8]] as const);

    const history: HistoryEntry[] = [h(created, authorId, "criacao", "Documento criado", `Registado por ${emp.get(authorId)?.name ?? "—"}`)];
    const versions: DocumentVersion[] = [{ id: `v-${documents.length}-1`, version: "1.0", authorId, createdAt: iso(created), description: "Criação do documento", status: "rascunho", content, attachmentIds: [] }];
    const opinions: Document["opinions"] = [];
    const comments: Document["comments"] = [];
    const signatures: Document["signatures"] = [];
    let t = plusDays(created, 0.2);
    const step = () => (t = plusDays(t, rng.int(1, 3) * 0.6));

    if (status !== "rascunho") {
      history.push(h(step(), authorId, "encaminhamento", "Encaminhado", `Encaminhado para ${emp.get(deptHead)?.name}`));
      if (rng.chance(0.5)) {
        versions.push({ id: `v-${documents.length}-2`, version: "1.1", authorId, createdAt: iso(t), description: "Correcção de conteúdo e anexos", status: "em_analise", content, attachmentIds: [] });
        history.push(h(t, authorId, "versao", "Nova versão 1.1", "Correcção de conteúdo e anexos"));
      }
    }
    const needsOpinion = !["rascunho", "registado"].includes(status) && rng.chance(0.65);
    if (needsOpinion) {
      const opUnit = rng.pick(["jur", "fin", "hsst", deptOf(s.unitId).id]);
      const opAuthor = headOf(opUnit);
      step();
      opinions.push({
        id: `op-${documents.length}`, authorId: opAuthor, unitId: opUnit, createdAt: iso(t),
        verdict: rng.weighted([["favoravel", 70], ["favoravel_condicionado", 22], ["desfavoravel", 8]] as const),
        text: rng.pick([
          "Nada a opor quanto ao conteúdo. Recomenda-se o prosseguimento do processo.",
          "Parecer favorável, condicionado à confirmação da cabimentação orçamental.",
          "Documento conforme os procedimentos internos. Sugere-se a revisão do prazo indicado.",
          "Recomenda-se a clarificação dos responsáveis pela execução antes da aprovação.",
        ]),
      });
      history.push(h(t, opAuthor, "parecer", "Parecer emitido", `Parecer de ${unit.get(opUnit)?.shortName}`));
      versions.push({ id: `v-${documents.length}-3`, version: `1.${versions.length}`, authorId: opAuthor, createdAt: iso(t), description: "Integração de parecer técnico", status: "a_aguardar_parecer", content, attachmentIds: [] });
    }
    if (rng.chance(0.4)) {
      comments.push({ id: `c-${documents.length}`, authorId: deptHead, createdAt: iso(step()), text: rng.pick(["Por favor, confirmar os valores do quadro 2.", "Prioridade para esta semana.", "Ver anexos actualizados.", "Concordo com a proposta apresentada."]) });
    }

    const docId = s.id ?? `doc-${String(documents.length + 1).padStart(3, "0")}`;
    const decidedStatuses: DocumentStatus[] = ["aprovado", "concluido", "arquivado", "rejeitado", "a_aguardar_assinatura"];
    if (status === "a_aguardar_aprovacao") {
      step();
      history.push(h(t, deptHead, "encaminhamento", "Aprovação solicitada", `Submetido a aprovação de ${emp.get(approverId)?.name}`));
      approvals.push({ id: `ap-${approvals.length + 1}`, documentId: docId, processId: null, requestedById: deptHead === approverId ? authorId : deptHead, approverId, requestedAt: iso(t), dueAt: iso(plusDays(t, rng.int(-2, 6))), status: "pendente", decidedAt: null, comment: "", forwardedToId: null });
    } else if (status === "devolvido") {
      step();
      approvals.push({ id: `ap-${approvals.length + 1}`, documentId: docId, processId: null, requestedById: deptHead, approverId, requestedAt: iso(t), dueAt: null, status: "devolvido", decidedAt: iso(plusDays(t, 1)), comment: "Rever a fundamentação e completar os anexos em falta.", forwardedToId: null });
      history.push(h(plusDays(t, 1), approverId, "devolucao", "Devolvido para correcção", "Rever a fundamentação e completar os anexos em falta."));
      responsibleId = authorId;
    } else if (decidedStatuses.includes(status)) {
      step();
      const rejected = status === "rejeitado";
      const st = rejected ? "rejeitado" : rng.chance(0.25) ? "aprovado_obs" : "aprovado";
      approvals.push({ id: `ap-${approvals.length + 1}`, documentId: docId, processId: null, requestedById: deptHead, approverId, requestedAt: iso(t), dueAt: null, status: st, decidedAt: iso(plusDays(t, 1)), comment: rejected ? "Não se enquadra nas prioridades orçamentais do exercício." : st === "aprovado_obs" ? "Aprovado. Acompanhar a execução com rigor." : "", forwardedToId: null });
      t = plusDays(t, 1);
      history.push(h(t, approverId, rejected ? "rejeicao" : "aprovacao", rejected ? "Rejeitado" : "Aprovado", rejected ? "Pedido rejeitado pela entidade competente." : `Aprovado por ${emp.get(approverId)?.name}`));
      if (!rejected) {
        versions.push({ id: `v-${docId}-f`, version: "2.0", authorId: approverId, createdAt: iso(t), description: "Aprovação final", status: "aprovado", content, attachmentIds: [] });
        if (rng.chance(0.5) || status === "a_aguardar_assinatura") {
          if (status !== "a_aguardar_assinatura") {
            signatures.push({ id: `sig-${docId}`, signerId: approverId, position: emp.get(approverId)!.position, signedAt: iso(t), validationCode: validationCode(rng.int(1, 1e9)), status: "valida_simulada" });
            history.push(h(t, approverId, "assinatura", "Assinatura", "Sem validade jurídica"));
          }
        }
      }
      if (status === "concluido" || status === "arquivado") history.push(h(plusDays(t, 1), responsibleId, "conclusao", "Concluído", "Tramitação concluída"));
      if (status === "arquivado") history.push(h(plusDays(t, 2), headOf("sec"), "arquivo", "Arquivado", "Transferido para o Arquivo Digital"));
    }

    const nAtt = rng.int(0, 3);
    const attachments = Array.from({ length: nAtt }, (_, i) => attachment(["Anexo_tecnico", "Quadro_resumo", "Comprovativo", "Fotografia_local", "Mapa_auxiliar"][i % 5] + `_${i + 1}`, authorId, created));
    const ref = s.reference ?? nextRef(`${refCode(s.unitId)}/${typeInfo.code}`);
    const d: Document = {
      id: docId,
      reference: ref,
      title: s.title,
      subject: s.title,
      description: `Documento relativo a ${s.title.toLowerCase()}.`,
      typeId: s.typeId,
      category: s.category,
      keywords: s.keywords,
      unitId: deptOf(s.unitId).id,
      sectionId: unit.get(s.unitId)?.kind === "seccao" ? s.unitId : null,
      authorId,
      responsibleId,
      recipient,
      createdAt: iso(created),
      updatedAt: iso(t),
      deadline: s.typeId === "circular" || s.typeId === "comprovativo" ? null : iso(deadline),
      status,
      priority,
      confidentiality: conf,
      processId: null,
      content,
      fileKind: rng.weighted([["pdf", 70], ["docx", 20], ["xlsx", 10]] as const),
      pages: rng.int(1, 6),
      attachments,
      versions,
      history,
      opinions,
      comments,
      signatures,
      relatedIds: [],
      favoriteOf: [],
      locked: ["aprovado", "arquivado", "concluido"].includes(status),
      archivedAt: status === "arquivado" ? iso(plusDays(t, 2)) : null,
      retentionYears: rng.pick([5, 10, 10, 20]),
      isDemo: true,
    };
    documents.push(d);
    return d;
  };

  // Documentos de referência (cenários de apresentação)
  const showcase: DocSpec[] = [
    { id: "doc-pca-desp", reference: `PCA/DESP/${year}/000021`, unitId: "pca", typeId: "despacho", category: "Institucional", title: "Despacho sobre a implementação da plataforma de gestão documental", conf: 2, keywords: ["gestão documental", "transformação digital"], daysAgo: 34, status: "aprovado", authorId: "emp-pca", responsibleId: "emp-pca", approverId: "emp-pca", priority: "alta" },
    { id: "doc-rh-mem", reference: `RH/MEM/${year}/000080`, unitId: "rh", typeId: "memorando", category: "Recursos Humanos", title: "Memorando administrativo sobre o plano de férias de " + (year + 1), conf: 2, keywords: ["férias", "planeamento"], daysAgo: 4, status: "a_aguardar_aprovacao", authorId: "emp-rh", approverId: "emp-adm-af", priority: "normal" },
    { id: "doc-fin-rel", reference: `FIN/REL/${year}/000143`, unitId: "fin", typeId: "relatorio", category: "Financeiro", title: `Relatório financeiro mensal — ${MONTHS[(now.getMonth() + 11) % 12]} ${year}`, conf: 4, keywords: ["finanças", "mensal"], daysAgo: 3, status: "a_aguardar_aprovacao", authorId: "emp-fin", approverId: "emp-pca", priority: "alta" },
    { id: "doc-ops-os", reference: `OPS/OS/${year}/000224`, unitId: "ops", typeId: "ordem_servico", category: "Operacional", title: "Ordem de serviço — reforço de vigilância no Posto Kilamba", conf: 3, keywords: ["vigilância", "ordem de serviço"], daysAgo: 2, status: "em_analise", authorId: "emp-ops", responsibleId: "emp-adm-ao", priority: "urgente" },
    { id: "doc-pat-req", reference: `PAT/REQ/${year}/000032`, unitId: "cmp", typeId: "requisicao", category: "Património", title: "Solicitação de aquisição de equipamentos de comunicação", conf: 2, keywords: ["aquisição", "rádios"], daysAgo: 6, status: "a_aguardar_parecer", authorId: "emp-cmp", responsibleId: "emp-fin", priority: "alta" },
    { id: "doc-com-prop", reference: `COM/PROP/${year}/000075`, unitId: "mkt", typeId: "proposta", category: "Comercial", title: "Proposta comercial de serviços de segurança — Grupo Mineiro Kwanza Norte", conf: 3, keywords: ["proposta", "cliente"], daysAgo: 5, status: "a_aguardar_aprovacao", authorId: "emp-mkt-tec", approverId: "emp-adm-af", priority: "alta" },
    { id: "doc-min-rel", unitId: "min", typeId: "relatorio_operacional", category: "Operacional", title: `Relatório mensal da Área Mineira — ${MONTHS[(now.getMonth() + 11) % 12]} ${year}`, conf: 2, keywords: ["área mineira", "mensal"], daysAgo: 2, status: "a_aguardar_aprovacao", authorId: "emp-min-tec", approverId: "emp-ops", priority: "normal" },
    { id: "doc-lda-map", unitId: "lda", typeId: "mapa", category: "Operacional", title: `Mapa de efectivos da Área Luanda — ${MONTHS[now.getMonth()]} ${year}`, conf: 3, keywords: ["efectivos", "Luanda"], daysAgo: 1, status: "em_analise", responsibleId: "emp-ops", priority: "normal" },
    { id: "doc-jur-par", unitId: "jur", typeId: "parecer", category: "Jurídico", title: "Parecer jurídico sobre contrato de prestação de serviços com Palanca Tecnologia, S.A.", conf: 3, keywords: ["parecer", "contrato"], daysAgo: 7, status: "a_aguardar_aprovacao", authorId: "emp-jur", approverId: "emp-pca", priority: "alta" },
    { id: "doc-aud-rel", unitId: "aud", typeId: "relatorio", category: "Auditoria", title: "Relatório de auditoria interna — procedimentos de compras", conf: 4, keywords: ["auditoria", "compras"], daysAgo: 9, status: "a_aguardar_aprovacao", authorId: "emp-aud", approverId: "emp-pca", priority: "alta" },
    { id: "doc-sgp-req", unitId: "sgp", typeId: "requisicao", category: "Património", title: "Pedido de manutenção de viatura LD-27-41-AA", conf: 1, keywords: ["viatura", "manutenção"], daysAgo: 8, status: "em_analise", responsibleId: "emp-pat", priority: "normal" },
    { id: "doc-sec-acta", unitId: "sec", typeId: "acta", category: "Institucional", title: `Acta do Conselho de Administração — ${MONTHS[(now.getMonth() + 11) % 12]} ${year}`, conf: 4, keywords: ["acta", "conselho"], daysAgo: 6, status: "a_aguardar_aprovacao", authorId: "emp-sec", approverId: "emp-pca", priority: "alta" },
    { id: "doc-cmp-req", unitId: "cmp", typeId: "requisicao", category: "Património", title: `Requisição de material de escritório — ${MONTHS[now.getMonth()]}`, conf: 1, keywords: ["material", "escritório"], daysAgo: 1, status: "registado", authorId: "emp-cmp", priority: "baixa" },
    { id: "doc-scop-oc", unitId: "scop", typeId: "relatorio_operacional", category: "Operacional", title: "Relatório fictício de ocorrência operacional — Posto Viana Industrial", conf: 3, keywords: ["ocorrência", "SCOP"], daysAgo: 3, status: "a_aguardar_aprovacao", approverId: "emp-adm-ao", priority: "urgente" },
    { id: "doc-cenf-plan", unitId: "cenf", typeId: "relatorio", category: "Formação", title: `Plano de formação CENFORSEG — 1.º semestre ${year + 1}`, conf: 1, keywords: ["formação", "CENFORSEG"], daysAgo: 10, status: "a_aguardar_aprovacao", authorId: "emp-cenf", approverId: "emp-adm-ao", priority: "normal" },
    { id: "doc-hsst-rel", unitId: "hsst", typeId: "relatorio", category: "Segurança no Trabalho", title: `Relatório de segurança no trabalho — ${MONTHS[(now.getMonth() + 11) % 12]} ${year}`, conf: 1, keywords: ["HSST"], daysAgo: 12, status: "aprovado", authorId: "emp-hsst", priority: "normal" },
    { id: "doc-ti-rel", unitId: "ti", typeId: "relatorio", category: "Tecnologias de Informação", title: "Relatório de manutenção de equipamentos informáticos — 2.º semestre", conf: 1, keywords: ["TI", "manutenção"], daysAgo: 15, status: "concluido", authorId: "emp-ti", priority: "baixa" },
    { id: "doc-pca-circ", unitId: "pca", typeId: "circular", category: "Institucional", title: "Circular sobre procedimentos internos de gestão documental", conf: 1, keywords: ["circular", "procedimentos"], daysAgo: 30, status: "aprovado", authorId: "emp-pca", responsibleId: "emp-sec", approverId: "emp-pca", priority: "normal" },
    { id: SALARY_DOC_ID, reference: `RH/MAP/${year}/000210`, unitId: "sal", typeId: "mapa", category: "Processamento Salarial", title: `Mapa de processamento salarial — ${MONTHS[(now.getMonth() + 11) % 12]} ${year}`, conf: 4, keywords: ["salários", "processamento salarial", "remunerações"], daysAgo: 5, status: "a_aguardar_aprovacao", authorId: "emp-head-sal", approverId: "emp-adm-af", priority: "alta" },
    { id: "doc-tv-rel", unitId: "tv", typeId: "relatorio_operacional", category: "Operacional", title: `Relatório documental de conformidade de serviços de valores — ${MONTHS[(now.getMonth() + 11) % 12]}`, conf: 4, keywords: ["valores", "conformidade"], daysAgo: 4, status: "a_aguardar_aprovacao", authorId: "emp-tva", approverId: "emp-adm-ao", priority: "alta" },
    { id: "doc-func-rascunho", unitId: "min", typeId: "requisicao", category: "Operacional", title: "Requisição de lanternas e rádios portáteis — Concessão Mineira Norte", conf: 1, keywords: ["requisição", "equipamentos"], daysAgo: 0, status: "rascunho", authorId: "emp-min-tec", priority: "normal" },
    { id: "doc-com-rasc", unitId: "mkt", typeId: "proposta", category: "Comercial", title: "Proposta comercial — Condomínio Residencial Talatona Sul (rascunho)", conf: 2, keywords: ["proposta"], daysAgo: 1, status: "rascunho", authorId: "emp-mkt-tec", priority: "normal" },
  ];
  showcase.forEach((s) => s.reference && usedRefs.add(s.reference));
  showcase.forEach((s) => makeDoc(s));

  // Documentos gerados
  while (documents.length < 250) {
    const entry = rng.pick(CATALOG);
    const daysAgo = Math.floor(Math.pow(rng.next(), 1.6) * 360);
    const conf = rng.int(entry.conf[0], entry.conf[1]) as Confidentiality;
    makeDoc({ unitId: entry.unitId, typeId: entry.typeId, category: entry.category, title: fill(entry.title), conf, keywords: entry.keywords, daysAgo });
  }

  // Documentos relacionados
  for (const d of documents) {
    const same = documents.filter((x) => x.unitId === d.unitId && x.id !== d.id);
    d.relatedIds = rng.sample(same, Math.min(same.length, rng.int(0, 3))).map((x) => x.id);
  }
  // Favoritos
  for (const u of users) {
    rng.sample(documents.filter((d) => d.confidentiality <= 2 || d.authorId === u.employeeId), 5).forEach((d) => d.favoriteOf.push(u.employeeId));
  }

  // Garantir um volume mínimo de aprovações pendentes por aprovador da demonstração
  const ensurePending = (approverId: string, min: number, unitFilter: (d: Document) => boolean) => {
    const count = approvals.filter((a) => a.approverId === approverId && a.status === "pendente").length;
    const candidates = documents.filter((d) => ["em_analise", "registado"].includes(d.status) && unitFilter(d) && d.id !== "doc-ops-os" && d.id !== "doc-lda-map" && d.id !== "doc-sgp-req");
    for (const d of candidates.slice(0, Math.max(0, min - count))) {
      d.status = "a_aguardar_aprovacao";
      d.responsibleId = approverId;
      const when = plusDays(d.updatedAt, 0.5);
      d.history.push(h(when, headOf(d.unitId), "encaminhamento", "Aprovação solicitada", `Submetido a aprovação de ${emp.get(approverId)?.name}`));
      approvals.push({ id: `ap-${approvals.length + 1}`, documentId: d.id, processId: null, requestedById: headOf(d.unitId), approverId, requestedAt: iso(when), dueAt: iso(plusDays(when, rng.int(-1, 5))), status: "pendente", decidedAt: null, comment: "", forwardedToId: null });
    }
  };
  const afIds = getSubtreeIds(units, "af");
  const aoIds = getSubtreeIds(units, "ao");
  ensurePending("emp-pca", 9, () => true);
  ensurePending("emp-adm-af", 7, (d) => afIds.has(d.unitId));
  ensurePending("emp-adm-ao", 7, (d) => aoIds.has(d.unitId));
  ensurePending("emp-rh", 4, (d) => d.unitId === "rh");
  ensurePending("emp-ops", 4, (d) => d.unitId === "ops");
  ensurePending("emp-cmp", 2, (d) => d.unitId === "pat");

  /* ======================================================================
     PROCESSOS
     ====================================================================== */
  const workflows = WORKFLOWS_SEED.map((w) => ({ ...w, steps: w.steps.map((s) => ({ ...s, position: { ...s.position } })), edges: w.edges.map((e) => ({ ...e })) }));
  const wfById = new Map(workflows.map((w) => [w.id, w]));
  const processes: Process[] = [];

  const WF_ORIGINS: Record<string, string[]> = {
    "wf-compras": ["min", "lda", "log", "scop", "sgp", "ti", "cenf"],
    "wf-contratacao": ["ops", "tva", "cenf", "com", "fin"],
    "wf-contrato": ["com", "pat", "ops", "tva"],
    "wf-rel-op": ["min", "lda", "scop", "tv", "cal"],
    "wf-parecer-jur": ["rh", "com", "pat", "ops", "aud"],
    "wf-corresp": ["sec"],
    "wf-ocorrencia": ["scop", "min", "lda"],
    "wf-despesas": ["sgp", "pasf", "apf", "mkt", "log"],
  };
  const SUBJECTS: Record<string, string[]> = {
    "wf-compras": ["Aquisição de rádios portáteis para postos", "Aquisição de lanternas tácticas", "Aquisição de fardamento operacional", "Aquisição de computadores portáteis", "Aquisição de detectores de metais", "Aquisição de pneus para frota operacional"],
    "wf-contratacao": ["Contratação de vigilantes para novo posto", "Contratação de técnico de facturação", "Contratação de formador certificado", "Contratação de operador de central"],
    "wf-contrato": ["Contrato de prestação de serviços com cliente fictício", "Contrato de fornecimento de combustível", "Contrato de manutenção de viaturas", "Renovação de contrato de limpeza"],
    "wf-rel-op": ["Relatório operacional mensal", "Relatório de rondas e patrulhas", "Relatório de disponibilidade de alarmes", "Relatório trimestral de conformidade"],
    "wf-parecer-jur": ["Parecer sobre regulamento disciplinar", "Parecer sobre cláusulas contratuais", "Parecer sobre litígio laboral fictício", "Parecer sobre protecção de dados"],
    "wf-corresp": ["Resposta a ofício de entidade externa", "Pedido de informação de cliente", "Correspondência de fornecedor"],
    "wf-ocorrencia": ["Tratamento de ocorrência em posto", "Incidente com equipamento operacional", "Ocorrência de acesso não autorizado "],
    "wf-despesas": ["Despesa com deslocação em serviço", "Despesa de formação externa", "Despesa com evento institucional", "Despesa de manutenção de instalações"],
  };

  const instantiateSteps = (wf: Workflow, creatorId: string, originUnitId: string, value: number): ProcessStep[] => {
    // Linearização do circuito: ignora nós de divisão/condição e escolhe o ramo da condição.
    const out: ProcessStep[] = [];
    const visited = new Set<string>();
    let frontier = [wf.steps.find((s) => s.kind === "inicio")!.id];
    while (frontier.length) {
      const next: string[] = [];
      for (const id of frontier) {
        if (visited.has(id)) continue;
        visited.add(id);
        const s = wf.steps.find((x) => x.id === id)!;
        if (s.kind !== "paralelo" && s.kind !== "condicao") {
          let assignee: string;
          if (s.kind === "inicio" && !s.unitId) assignee = creatorId;
          else if (s.role === "Chefe de Departamento") assignee = headOf(deptOf(originUnitId).id);
          else if (s.role.startsWith("Administra")) assignee = adminHeadOf(originUnitId);
          else assignee = s.unitId ? headOf(s.unitId) : creatorId;
          out.push({ id: `${s.id}-${processes.length}`, name: s.label, kind: s.kind, unitId: s.kind === "inicio" && !s.unitId ? originUnitId : s.unitId, assigneeId: assignee, status: "pendente", startedAt: null, completedAt: null, dueAt: null, slaDays: s.slaDays, notes: "" });
        }
        const outs = wf.edges.filter((e) => e.source === id && e.kind !== "devolucao");
        if (s.kind === "condicao") {
          const yes = outs.find((e) => e.label === "Sim");
          const no = outs.find((e) => e.label === "Não");
          const chosen = value > 5_000_000 ? yes : no;
          if (chosen) next.push(chosen.target);
        } else outs.forEach((e) => next.push(e.target));
      }
      frontier = next;
    }
    return out;
  };

  const PROC_STATUS_W: [ProcessStatus, number][] = [["concluido", 14], ["arquivado", 9], ["em_execucao", 8], ["a_aguardar_aprovacao", 13], ["a_aguardar_parecer", 10], ["em_analise", 12], ["distribuido", 5], ["registado", 4], ["devolvido", 5], ["a_aguardar_assinatura", 3], ["rejeitado", 3], ["rascunho", 2], ["aprovado", 2]];

  const procCurrentIndex = (steps: ProcessStep[], status: ProcessStatus): number => {
    const idx = (k: ProcessStep["kind"]) => steps.findIndex((s) => s.kind === k);
    switch (status) {
      case "rascunho":
      case "registado": return 0;
      case "distribuido":
      case "em_analise": return Math.min(1, steps.length - 1);
      case "a_aguardar_parecer": return idx("parecer") > 0 ? idx("parecer") : 1;
      case "a_aguardar_aprovacao": {
        const all = steps.map((s, i) => (s.kind === "aprovacao" ? i : -1)).filter((i) => i > 0);
        return all.length ? rng.pick(all) : Math.max(1, steps.length - 2);
      }
      case "devolvido": return Math.max(1, Math.min(2, steps.length - 2));
      case "a_aguardar_assinatura": return idx("assinatura") > 0 ? idx("assinatura") : Math.max(1, steps.length - 2);
      case "aprovado":
      case "em_execucao": return idx("execucao") > 0 ? idx("execucao") : Math.max(1, steps.length - 2);
      case "rejeitado": {
        const a = steps.findIndex((s) => s.kind === "aprovacao");
        return a > 0 ? a : 1;
      }
      default: return steps.length - 1;
    }
  };

  const wfIds = Object.keys(WF_ORIGINS);
  const procSpecs: { wfId: string; origin: string; creator?: string; status?: ProcessStatus; daysAgo?: number; subject?: string; value?: number; id?: string }[] = [
    { id: "proc-compras-radios", wfId: "wf-compras", origin: "min", creator: "emp-min-tec", status: "a_aguardar_parecer", daysAgo: 6, subject: "Aquisição de equipamentos de comunicação para a Área Mineira", value: 3_850_000 },
    { id: "proc-rel-mineira", wfId: "wf-rel-op", origin: "min", creator: "emp-min-tec", status: "a_aguardar_aprovacao", daysAgo: 3, subject: "Aprovação do relatório mensal da Área Mineira" },
    { id: "proc-contrato-palanca", wfId: "wf-contrato", origin: "pat", creator: "emp-cmp", status: "a_aguardar_aprovacao", daysAgo: 12, subject: "Contrato de prestação de serviços com Palanca Tecnologia, S.A.", value: 18_500_000 },
    { id: "proc-ocorrencia-viana", wfId: "wf-ocorrencia", origin: "scop", status: "a_aguardar_parecer", daysAgo: 3, subject: "Tratamento de ocorrência operacional no Posto Viana Industrial" },
  ];
  for (let i = procSpecs.length; i < 80; i++) procSpecs.push({ wfId: wfIds[i % wfIds.length], origin: "" });

  for (const spec of procSpecs) {
    const wf = wfById.get(spec.wfId)!;
    const origin = spec.origin || rng.pick(WF_ORIGINS[spec.wfId]);
    const members = membersOf(origin);
    const creator = spec.creator ?? (members.length ? rng.pick(members).id : headOf(origin));
    const status = spec.status ?? rng.weighted(PROC_STATUS_W);
    const doneLike = ["concluido", "arquivado"].includes(status);
    const daysAgo = spec.daysAgo ?? (doneLike ? rng.int(20, 300) : rng.int(1, 45));
    const created = at(daysAgo);
    const value = spec.value ?? (["wf-compras", "wf-despesas", "wf-contrato"].includes(spec.wfId) ? rng.int(3, 160) * 250_000 : 0);
    const steps = instantiateSteps(wf, creator, origin, value);
    const cur = procCurrentIndex(steps, status);
    let t = new Date(created);
    const history: HistoryEntry[] = [h(t, creator, "criacao", "Processo iniciado", `Iniciado por ${emp.get(creator)?.name}`)];
    const decisions: Process["decisions"] = [];
    steps.forEach((s, i) => {
      if (i < cur || doneLike) {
        s.status = "concluida";
        s.startedAt = iso(t);
        const dur = Math.max(0.3, s.slaDays * (0.4 + rng.next() * 1.1));
        t = plusDays(t, dur);
        s.completedAt = iso(t);
        s.dueAt = iso(plusDays(s.startedAt, s.slaDays || 1));
        if (i > 0) {
          const kind: HistoryEntry["kind"] = s.kind === "aprovacao" ? "aprovacao" : s.kind === "parecer" ? "parecer" : s.kind === "assinatura" ? "assinatura" : "encaminhamento";
          history.push(h(t, s.assigneeId!, kind, s.name, s.kind === "parecer" ? "Parecer favorável emitido" : s.kind === "aprovacao" ? "Etapa aprovada" : "Etapa concluída"));
          if (s.kind === "aprovacao") decisions.push({ id: `dec-${processes.length}-${i}`, at: iso(t), actorId: s.assigneeId!, decision: rng.chance(0.8) ? "aprovado" : "aprovado_obs", text: "Aprovado nos termos propostos." });
          if (s.kind === "parecer") decisions.push({ id: `dec-${processes.length}-${i}`, at: iso(t), actorId: s.assigneeId!, decision: "parecer", text: "Parecer favorável." });
        }
      } else if (i === cur) {
        s.status = status === "devolvido" ? "devolvida" : "actual";
        s.startedAt = iso(t);
        s.dueAt = iso(plusDays(t, Math.max(1, s.slaDays)));
        if (status === "devolvido") {
          s.notes = "Devolvido para correcção: completar a fundamentação e os anexos.";
          history.push(h(plusDays(t, 0.5), s.assigneeId!, "devolucao", "Devolvido para correcção", s.notes));
          decisions.push({ id: `dec-${processes.length}-dev`, at: iso(plusDays(t, 0.5)), actorId: s.assigneeId!, decision: "devolvido", text: s.notes });
        }
        if (status === "rejeitado") {
          s.status = "concluida";
          s.completedAt = iso(plusDays(t, 1));
          history.push(h(plusDays(t, 1), s.assigneeId!, "rejeicao", "Processo rejeitado", "Não enquadrado nas prioridades do exercício."));
          decisions.push({ id: `dec-${processes.length}-rej`, at: iso(plusDays(t, 1)), actorId: s.assigneeId!, decision: "rejeitado", text: "Não enquadrado nas prioridades do exercício." });
        }
      }
    });
    if (status === "rejeitado") steps.forEach((s, i) => { if (i > cur) s.status = "ignorada"; });
    const totalSla = steps.reduce((a, s) => a + Math.max(1, s.slaDays), 0);
    const deadline = plusDays(created, totalSla + rng.int(-2, 4));
    const currentStep = steps[Math.min(cur, steps.length - 1)];
    const responsible = status === "devolvido" ? creator : currentStep.assigneeId ?? creator;
    if (status === "devolvido") currentStep.assigneeId = currentStep.assigneeId ?? creator;
    const ref = nextRef(`PRC/${refCode(origin)}`, year, 30);
    const deptId = deptOf(origin).id;
    // Documentos associados: preferencialmente da mesma unidade e ainda sem processo.
    const candidates = documents.filter((d) => d.unitId === deptId && !d.processId);
    const linked = rng.sample(candidates.length ? candidates : documents.filter((d) => d.unitId === deptId), rng.int(1, 3));
    const p: Process = {
      id: spec.id ?? `proc-${String(processes.length + 1).padStart(3, "0")}`,
      reference: ref,
      subject: spec.subject ?? rng.pick(SUBJECTS[spec.wfId]),
      type: wf.name,
      workflowId: wf.id,
      originUnitId: deptId,
      createdById: creator,
      createdAt: iso(created),
      currentResponsibleId: doneLike ? creator : responsible,
      participantIds: Array.from(new Set([creator, ...steps.map((s) => s.assigneeId).filter(Boolean) as string[]])),
      priority: rng.weighted([["baixa", 10], ["normal", 50], ["alta", 30], ["urgente", 10]] as const),
      deadline: iso(deadline),
      status,
      confidentiality: rng.weighted([[1, 30], [2, 40], [3, 25], [4, 5]] as const) as Confidentiality,
      documentIds: linked.map((d) => d.id),
      steps,
      currentStepIndex: Math.min(cur, steps.length - 1),
      history: doneLike ? [...history, h(t, creator, status === "arquivado" ? "arquivo" : "conclusao", status === "arquivado" ? "Processo arquivado" : "Processo concluído", "Tramitação encerrada")] : history,
      decisions,
      estimatedValue: value || null,
    };
    linked.forEach((d) => { d.processId = p.id; });
    processes.push(p);
  }
  // Ligar documentos dos cenários aos respectivos processos
  const link = (docId: string, procId: string) => {
    const d = documents.find((x) => x.id === docId);
    const p = processes.find((x) => x.id === procId);
    if (d && p) { d.processId = p.id; if (!p.documentIds.includes(d.id)) p.documentIds.unshift(d.id); }
  };
  link("doc-pat-req", "proc-compras-radios");
  link("doc-min-rel", "proc-rel-mineira");
  link("doc-jur-par", "proc-contrato-palanca");
  link("doc-scop-oc", "proc-ocorrencia-viana");

  /* ======================================================================
     CORRESPONDÊNCIA E PROTOCOLO
     ====================================================================== */
  const EXTERNAL = ["Entidade Reguladora Fictícia do Sector de Segurança", "Grupo Mineiro Kwanza Norte", "Banco Fictício Comercial", "Palanca Tecnologia, S.A.", "Kwanza Equipamentos, Lda.", "Administração Municipal Exemplo", "Instituto Nacional Fictício de Formação", "Complexo Logístico Exemplo", "Unidade Fabril Modelo", "Seguradora Horizonte, S.A."];
  const CORR_SUBJECTS = ["Pedido de informação sobre serviços contratados", "Convite para reunião de coordenação", "Notificação de renovação de licença (fictícia)", "Pedido de proposta de serviços de vigilância", "Remessa de factura para pagamento", "Comunicação de alteração de contactos", "Pedido de declaração de conformidade", "Solicitação de relatório trimestral", "Resposta a pedido de cotação", "Agradecimento institucional"];
  const registries: Registry[] = [];
  const distUnits = ["rh", "fin", "pat", "com", "ops", "tva", "cenf", "jur", "hsst"];
  const NATURE_CODE: Record<RegistryNature, string> = { protocolo_entrada: "SEC/PE", protocolo_saida: "SEC/PS", correspondencia_recebida: "COR/ENT", correspondencia_expedida: "COR/SAI" };

  for (let i = 0; i < 60; i++) {
    const nature: RegistryNature = i < 22 ? "correspondencia_recebida" : i < 34 ? "protocolo_entrada" : i < 50 ? "correspondencia_expedida" : "protocolo_saida";
    const direction = nature === "protocolo_entrada" || nature === "correspondencia_recebida" ? "entrada" : "saida";
    const daysAgo = i % 11 === 0 ? 0 : i % 7 === 0 ? rng.int(1, 3) : Math.floor(Math.pow(rng.next(), 1.4) * 120) + 1;
    const date = at(daysAgo, rng.int(8, 16));
    const unitId = rng.pick(distUnits);
    const ext = rng.pick(EXTERNAL);
    const subject = rng.pick(CORR_SUBJECTS);
    const typeId = rng.pick(["oficio", "oficio", "factura", "convocatoria", "declaracao"] as const);
    let status: RegistryStatus;
    if (direction === "entrada") {
      status = daysAgo <= 2 && rng.chance(0.55) ? "pendente_encaminhamento" : daysAgo > 40 ? rng.pick(["concluido", "arquivado", nature === "correspondencia_recebida" ? "respondido" : "concluido"] as const) : rng.weighted([["em_tratamento", 45], ["aguarda_resposta", 15], ["respondido", nature === "correspondencia_recebida" ? 15 : 0], ["concluido", 25]] as const);
    } else {
      status = daysAgo <= 2 ? "registado" : daysAgo > 40 ? rng.pick(["expedido", "arquivado"] as const) : rng.weighted([["registado", 15], ["expedido", 70], ["concluido", 15]] as const);
    }
    const forwarded = direction === "entrada" && status !== "pendente_encaminhamento";
    const responsibleId = direction === "saida" ? headOf(unitId) : forwarded ? headOf(unitId) : null;
    const registeredById = rng.chance(0.8) ? "emp-sec" : "emp-sec-ass";
    const mainFile = attachment(direction === "entrada" ? "Digitalizacao" : "Oficio_expedido", "emp-sec", date, "pdf");
    const extra = rng.chance(0.4) ? [attachment("Anexo", "emp-sec", date)] : [];
    const id = `cor-${String(i + 1).padStart(3, "0")}`;
    const docId = `doc-reg-${String(i + 1).padStart(3, "0")}`;
    const dep = unit.get(unitId)!;
    const reg: Registry = {
      id,
      protocolNumber: "",
      reference: nextRef(NATURE_CODE[nature], year, direction === "entrada" ? 300 : 140),
      nature,
      direction,
      subject,
      summary: `${subject}. ${direction === "entrada" ? `Comunicação recebida de ${ext}.` : `Comunicação dirigida a ${ext}.`}`,
      sender: direction === "entrada" ? ext : `ALFA 5, S.A. — ${dep.name}`,
      recipient: direction === "entrada" ? (forwarded ? dep.name : "Secretariado") : ext,
      entity: ext,
      typeId,
      externalReference: direction === "entrada" && rng.chance(0.7) ? `${ext.split(" ")[0].toUpperCase().slice(0, 4)}/${rng.int(100, 999)}/${year}` : null,
      documentDate: iso(plusDays(date, -rng.int(0, 3))),
      registeredAt: iso(date),
      registeredById,
      channel: rng.pick(["Correio físico", "E-mail institucional", "Entrega em mão"] as const),
      priority: rng.weighted([["baixa", 15], ["normal", 55], ["alta", 22], ["urgente", 8]] as const),
      confidentiality: rng.weighted([[1, 45], [2, 40], [3, 15]] as const) as Confidentiality,
      unitId: direction === "saida" || forwarded ? unitId : null,
      responsibleId,
      deadline: direction === "entrada" ? iso(plusDays(date, rng.int(3, 15))) : null,
      notes: "",
      mainFile,
      attachments: extra,
      status,
      receiptConfirmed: forwarded && status !== "em_tratamento" ? true : forwarded && rng.chance(0.5),
      forwardedAt: forwarded ? iso(plusDays(date, 0.1)) : null,
      documentId: docId,
      processId: null,
      replyToId: null,
      pages: rng.int(1, 8),
      validationCode: validationCode(rng.int(1, 1e9)),
      history: [h(date, registeredById, "registo", "Registo efectuado", "")],
    };
    reg.history[0].description = direction === "entrada" ? `Recebido por ${reg.channel.toLowerCase()} e digitalizado.` : "Saída registada para expedição.";
    if (forwarded) reg.history.push(h(reg.forwardedAt!, "emp-sec", "encaminhamento", "Encaminhado", `Para ${emp.get(responsibleId!)?.name} — ${dep.name}`));
    if (reg.receiptConfirmed && responsibleId) reg.history.push(h(plusDays(date, 0.3), responsibleId, "consulta", "Recepção confirmada", "Recepção confirmada pelo responsável."));
    if (status === "respondido") reg.history.push(h(plusDays(date, rng.int(2, 6)), "emp-sec", "conclusao", "Respondido", "Resposta expedida pelo Secretariado."));
    if (status === "expedido") reg.history.push(h(plusDays(date, 0.5), "emp-sec", "conclusao", "Expedido", `Expedido por ${reg.channel.toLowerCase()}.`));
    if (status === "concluido" || status === "arquivado") reg.history.push(h(plusDays(date, rng.int(2, 8)), "emp-sec", "conclusao", "Concluído", "Tratamento concluído."));
    if (status === "arquivado") reg.history.push(h(plusDays(date, rng.int(9, 15)), "emp-sec", "arquivo", "Arquivado", "Transferido para o Arquivo Digital."));

    const docStatus: Document["status"] = status === "pendente_encaminhamento" || status === "registado" ? "registado" : status === "em_tratamento" || status === "aguarda_resposta" ? "em_analise" : status === "arquivado" ? "arquivado" : "concluido";
    documents.push({
      id: docId, reference: reg.reference, title: subject, subject, description: reg.summary, typeId, category: "Protocolo e Correspondências",
      keywords: [direction === "entrada" ? "entrada" : "saída", ext], unitId: direction === "saida" || forwarded ? unitId : "sec", sectionId: null,
      authorId: direction === "saida" ? headOf(unitId) : registeredById, responsibleId: responsibleId ?? "emp-sec",
      recipient: reg.recipient, createdAt: reg.registeredAt, updatedAt: reg.history[reg.history.length - 1].at, deadline: reg.deadline,
      status: docStatus, priority: reg.priority, confidentiality: reg.confidentiality, processId: null, registryId: id,
      content: `<p><strong>Remetente:</strong> ${reg.sender}</p><p><strong>Destinatário:</strong> ${reg.recipient}</p><p><strong>Assunto:</strong> ${subject}</p><hr/><p>${reg.summary}</p>`,
      fileKind: "pdf", pages: reg.pages, attachments: [mainFile, ...extra],
      versions: [{ id: `v-reg-${i + 1}`, version: "1.0", authorId: registeredById, createdAt: reg.registeredAt, description: direction === "entrada" ? "Digitalização e registo" : "Versão expedida", status: docStatus, content: reg.summary, attachmentIds: [mainFile.id, ...extra.map((a) => a.id)] }],
      history: reg.history.map((x) => ({ ...x, id: `${x.id}-d` })),
      opinions: [], comments: [], signatures: [], relatedIds: [], favoriteOf: [], locked: ["concluido", "arquivado"].includes(docStatus), archivedAt: docStatus === "arquivado" ? reg.history[reg.history.length - 1].at : null, retentionYears: 10, isDemo: true,
    });
    registries.push(reg);
  }
  // Numeração de protocolo cronológica (repetida após os circuitos de referência).
  const numberRegistries = () => {
    const entSorted = registries.filter((p) => p.direction === "entrada").sort((a, b) => a.registeredAt.localeCompare(b.registeredAt));
    const saiSorted = registries.filter((p) => p.direction === "saida").sort((a, b) => a.registeredAt.localeCompare(b.registeredAt));
    const entStart = 243 - entSorted.length;
    const saiStart = 124 - saiSorted.length;
    entSorted.forEach((p, i) => (p.protocolNumber = `PROTO/ENT/${year}/${String(entStart + i + 1).padStart(6, "0")}`));
    saiSorted.forEach((p, i) => (p.protocolNumber = `PROTO/SAI/${year}/${String(saiStart + i + 1).padStart(6, "0")}`));
    sequences[`PROTO/ENT/${year}`] = 243;
    sequences[`PROTO/SAI/${year}`] = 124;
  };
  numberRegistries();

  /* ======================================================================
     CONTRATOS
     ====================================================================== */
  const CONTRACT_DEFS: [ContractType, string, string, string][] = [
    ["comercial", "Grupo Mineiro Kwanza Norte", "Prestação de serviços de segurança patrimonial em concessão mineira", "com"],
    ["comercial", "Complexo Logístico Exemplo", "Serviços de vigilância e controlo de acessos", "com"],
    ["comercial", "Unidade Fabril Modelo", "Segurança industrial e rondas preventivas", "com"],
    ["comercial", "Condomínio Residencial Talatona Sul", "Vigilância residencial 24 horas", "com"],
    ["comercial", "Banco Fictício Comercial", "Serviços de segurança de instalações (cenário fictício)", "com"],
    ["prestacao_servicos", "Palanca Tecnologia, S.A.", "Manutenção de sistemas de videovigilância", "pat"],
    ["prestacao_servicos", "Muxima Serviços Técnicos, Lda.", "Manutenção de instalações e climatização", "pat"],
    ["prestacao_servicos", "Seguradora Horizonte, S.A.", "Seguro de frota e responsabilidade civil", "fin"],
    ["fornecedor", "Imbondeiro Fardamentos, Lda.", "Fornecimento de fardamento operacional", "pat"],
    ["fornecedor", "Kwanza Equipamentos, Lda.", "Fornecimento de rádios e equipamento de comunicação", "pat"],
    ["fornecedor", "Mussulo Auto Peças, Lda.", "Fornecimento de peças para frota", "pat"],
    ["fornecedor", "Ngola Office Supply", "Fornecimento de material de escritório", "pat"],
    ["fornecedor", "Sol Nascente Comércio Geral", "Fornecimento de combustível", "ops"],
    ["operacional", "Cuanza Sul Logística", "Apoio logístico a operações na Área Mineira", "ops"],
    ["operacional", "Parceiro Técnico de Alarmes (fictício)", "Ligação de sistemas de alarme à central", "tva"],
    ["operacional", "Centro de Treino Exemplo", "Utilização de carreira de tiro para formação", "cenf"],
    ["protocolo", "Instituto Nacional Fictício de Formação", "Protocolo de cooperação em formação profissional", "cenf"],
    ["protocolo", "Universidade Exemplo de Luanda", "Protocolo de estágios profissionais", "rh"],
    ["confidencialidade", "Palanca Tecnologia, S.A.", "Acordo de confidencialidade sobre sistemas de segurança", "jur"],
    ["confidencialidade", "Consultora Atlântico, Lda.", "Acordo de confidencialidade em auditoria externa", "aud"],
    ["trabalho", "Colaborador fictício n.º A5-0144", "Contrato de trabalho a termo certo — vigilante", "rh"],
    ["trabalho", "Colaborador fictício n.º A5-0151", "Contrato de trabalho — técnico de facturação", "rh"],
    ["trabalho", "Colaborador fictício n.º A5-0156", "Contrato de trabalho — formador", "rh"],
    ["prestacao_servicos", "Clínica Bem-Estar", "Medicina no trabalho e exames periódicos", "hsst"],
    ["fornecedor", "Palanca Tecnologia, S.A.", "Licenças de software de gestão", "ti"],
  ];
  const contractStatusPlan: { status: ContractStatus; endIn: [number, number] }[] = [
    ...Array(5).fill({ status: "activo", endIn: [4, 29] }),
    ...Array(3).fill({ status: "expirado", endIn: [-60, -3] }),
    ...Array(2).fill({ status: "pendente_aprovacao", endIn: [300, 720] }),
    ...Array(2).fill({ status: "aguardar_assinatura", endIn: [300, 720] }),
    { status: "em_revisao", endIn: [300, 600] },
    { status: "encerrado", endIn: [-200, -90] },
    ...Array(11).fill({ status: "activo", endIn: [45, 700] }),
  ];
  const contracts: Contract[] = CONTRACT_DEFS.map(([type, entity, object, unitId], i) => {
    const plan = contractStatusPlan[i];
    const end = at(-rng.int(plan.endIn[0], plan.endIn[1]), 23, 59);
    const durationYears = rng.pick([1, 1, 2, 3]);
    const start = new Date(end.getTime() - durationYears * 365 * DAY);
    const responsibleId = type === "trabalho" ? "emp-rh" : headOf(unitId);
    const renewals = plan.status === "activo" && rng.chance(0.4) ? [{ id: `ren-${i}`, at: iso(plusDays(start, -10)), previousEnd: iso(start), newEnd: iso(end), byId: "emp-pca", note: "Renovação por igual período." }] : [];
    const c: Contract = {
      id: `ctr-${String(i + 1).padStart(3, "0")}`,
      number: `CTR/${refCode(unitId)}/${start.getFullYear()}/${String(10 + i).padStart(4, "0")}`,
      entity, object, type, unitId,
      startDate: iso(start),
      endDate: iso(end),
      value: type === "trabalho" || type === "confidencialidade" || type === "protocolo" ? 0 : rng.int(4, 240) * 500_000,
      responsibleId,
      status: plan.status,
      confidentiality: type === "trabalho" ? 4 : type === "confidencialidade" ? 4 : rng.pick([2, 3, 3] as const),
      documentIds: [],
      attachments: [attachment("Contrato_assinado", responsibleId, start, "pdf"), attachment("Anexo_tecnico", responsibleId, start, "pdf")],
      renewals,
      history: [
        h(plusDays(start, -30), responsibleId, "criacao", "Contrato registado", "Minuta registada na plataforma"),
        h(plusDays(start, -20), "emp-jur", "parecer", "Revisão jurídica", "Parecer jurídico favorável"),
        ...(["activo", "expirado", "encerrado"].includes(plan.status) ? [h(plusDays(start, -5), "emp-pca", "assinatura", "Assinado", "Assinatura das partes")] : []),
        ...renewals.map((r) => h(r.at, r.byId, "versao", "Renovação", r.note)),
      ],
    };
    return c;
  });
  // Relacionar o contrato Palanca ao processo e ao parecer jurídico
  contracts[5].documentIds = ["doc-jur-par"];

  /* ======================================================================
     REUNIÕES
     ====================================================================== */
  const boardIds = ["emp-pca", "emp-adm-af", "emp-adm-ao", "emp-ai1", "emp-ai2", "emp-sec"];
  const MEETING_DEFS: [Meeting["kind"], string, number, string[], string][] = [
    ["Conselho de Administração", "Reunião ordinária do Conselho de Administração", -40, boardIds, "Sala do Conselho — Sede"],
    ["Comissão Executiva", "Comissão Executiva — acompanhamento orçamental", -26, ["emp-pca", "emp-adm-af", "emp-adm-ao", "emp-fin", "emp-sec"], "Sala do Conselho — Sede"],
    ["Reunião de Direcção", "Reunião de Direcção — Área Operativa", -19, ["emp-adm-ao", "emp-ops", "emp-tva", "emp-cenf", "emp-head-scop"], "Sala de Reuniões Operativa"],
    ["Reunião Departamental", "Reunião do Departamento de Recursos Humanos", -12, ["emp-rh", "emp-head-sal", "emp-head-pes", "emp-head-pasf"], "Sala RH"],
    ["Conselho de Administração", "Reunião extraordinária do Conselho de Administração", -8, boardIds, "Sala do Conselho — Sede"],
    ["Reunião Operacional", "Ponto de situação da Área Mineira", -2, ["emp-ops", "emp-head-min", "emp-min-tec", "emp-head-log"], "Videoconferência"],
    ["Comissão Executiva", "Comissão Executiva — implementação da gestão documental", 1, ["emp-pca", "emp-adm-af", "emp-adm-ao", "emp-ti", "emp-gat", "emp-sec"], "Sala do Conselho — Sede"],
    ["Reunião de Direcção", "Reunião de Direcção — Administração e Finanças", 2, ["emp-adm-af", "emp-fin", "emp-rh", "emp-pat", "emp-com"], "Sala de Reuniões AF"],
    ["Reunião Departamental", "Planeamento de compras do 1.º trimestre", 4, ["emp-pat", "emp-cmp", "emp-head-sgp", "emp-fin"], "Sala Património"],
    ["Conselho de Administração", "Reunião ordinária do Conselho de Administração — fecho do exercício", 9, boardIds, "Sala do Conselho — Sede"],
    ["Reunião Operacional", "Coordenação de efectivos para a quadra festiva", 6, ["emp-adm-ao", "emp-ops", "emp-cenf", "emp-head-gie", "emp-head-lda"], "Sala de Reuniões Operativa"],
    ["Reunião Departamental", "Revisão do plano de formação CENFORSEG", 14, ["emp-cenf", "emp-head-apf", "emp-head-gie", "emp-rh"], "CENFORSEG"],
  ];
  const meetings: Meeting[] = MEETING_DEFS.map(([kind, title, offset, participantIds, location], i) => {
    const start = at(-offset, rng.pick([9, 10, 14, 15]), 0);
    const end = new Date(start.getTime() + rng.pick([60, 90, 120]) * 60000);
    const past = offset < 0;
    const status: Meeting["status"] = !past ? (offset <= 4 ? "convocada" : "agendada") : offset <= -12 ? "acta_publicada" : offset === -8 ? "acta_em_aprovacao" : "realizada";
    const participants = participantIds.filter((id) => emp.has(id));
    const organizerId = kind === "Conselho de Administração" || kind === "Comissão Executiva" ? "emp-sec" : participants[0];
    const agenda = [
      { id: `ag-${i}-1`, title: "Abertura e aprovação da ordem de trabalhos", presenterId: participants[0], durationMin: 10 },
      { id: `ag-${i}-2`, title: rng.pick(["Análise dos indicadores documentais", "Ponto de situação dos processos em curso", "Execução orçamental", "Plano de actividades"]), presenterId: rng.pick(participants), durationMin: 30 },
      { id: `ag-${i}-3`, title: rng.pick(["Aprovação de contratos", "Plano de formação", "Segurança no trabalho", "Recursos humanos"]), presenterId: rng.pick(participants), durationMin: 25 },
      { id: `ag-${i}-4`, title: "Assuntos diversos", presenterId: participants[0], durationMin: 15 },
    ];
    const deliberations = past
      ? [
          { id: `del-${i}-1`, text: "Elaborar plano de acção para redução de processos atrasados.", responsibleId: rng.pick(participants), deadline: iso(plusDays(start, 14)), taskId: null },
          { id: `del-${i}-2`, text: "Apresentar relatório de acompanhamento na próxima reunião.", responsibleId: rng.pick(participants), deadline: iso(plusDays(start, 21)), taskId: null },
        ]
      : [];
    return {
      id: `reu-${String(i + 1).padStart(3, "0")}`,
      title, kind, date: iso(start), endDate: iso(end), location, organizerId, participantIds: participants, agenda,
      supportDocIds: rng.sample(documents.filter((d) => d.confidentiality <= 3), 2).map((d) => d.id),
      status,
      minutes: {
        content: past ? `<p>Acta da ${title.toLowerCase()}, realizada em ${location}. </p><ol>${agenda.map((a) => `<li>${a.title}</li>`).join("")}</ol>` : "",
        status: status === "acta_publicada" ? "publicada" : status === "acta_em_aprovacao" ? "em_aprovacao" : status === "realizada" ? "rascunho" : "por_elaborar",
        approvedById: status === "acta_publicada" ? "emp-pca" : null,
        publishedAt: status === "acta_publicada" ? iso(plusDays(start, 3)) : null,
      },
      deliberations,
      confidentiality: kind === "Conselho de Administração" ? 4 : kind === "Comissão Executiva" ? 3 : 2,
    };
  });

  /* ======================================================================
     TAREFAS
     ====================================================================== */
  const TASK_TITLES = ["Rever minuta de contrato", "Preparar relatório mensal", "Actualizar mapa de efectivos", "Confirmar recepção de correspondência", "Elaborar parecer técnico", "Organizar documentos para auditoria", "Preparar apresentação para o Conselho", "Validar facturas pendentes", "Actualizar inventário de equipamentos", "Agendar formação de reciclagem", "Responder a ofício de cliente", "Rever procedimento interno", "Consolidar indicadores do trimestre", "Preparar convocatória da reunião", "Analisar proposta de fornecedor", "Arquivar processos concluídos"];
  const taskAssignees = [...demoEmpIds, ...demoEmpIds, "emp-fin", "emp-pat", "emp-com", "emp-tva", "emp-cenf", "emp-jur", "emp-hsst", "emp-head-scop", "emp-head-lda", "emp-head-pes"];
  const tasks: Task[] = Array.from({ length: 40 }, (_, i) => {
    const assigneeId = taskAssignees[i % taskAssignees.length];
    const a = emp.get(assigneeId)!;
    const start = at(rng.int(0, 20));
    const status: TaskStatus = rng.weighted([["por_iniciar", 22], ["em_execucao", 30], ["aguardar_terceiros", 13], ["em_revisao", 13], ["concluido", 22]] as const);
    const deadline = plusDays(now, rng.int(-6, 14));
    deadline.setHours(17, 0, 0, 0);
    const relatedDocs = documents.filter((d) => d.unitId === deptOf(a.unitId).id);
    const doc = relatedDocs.length && rng.chance(0.7) ? rng.pick(relatedDocs) : null;
    const items = rng.int(2, 5);
    const doneCount = status === "concluido" ? items : rng.int(0, items - 1);
    return {
      id: `tar-${String(i + 1).padStart(3, "0")}`,
      title: TASK_TITLES[i % TASK_TITLES.length],
      description: "Tarefa associada à actividade documental da unidade.",
      assigneeId,
      createdById: a.supervisorId ?? "emp-pca",
      unitId: deptOf(a.unitId).id,
      processId: doc?.processId ?? null,
      documentId: doc?.id ?? null,
      meetingId: null,
      priority: rng.weighted([["baixa", 15], ["normal", 50], ["alta", 25], ["urgente", 10]] as const),
      startDate: iso(start),
      deadline: iso(deadline),
      status,
      completedAt: status === "concluido" ? iso(plusDays(start, rng.int(1, 4))) : null,
      comments: rng.chance(0.5) ? [{ id: `tc-${i}`, authorId: a.supervisorId ?? "emp-pca", createdAt: iso(start), text: "Favor dar prioridade a esta tarefa." }] : [],
      checklist: Array.from({ length: items }, (_, k) => ({ id: `ck-${i}-${k}`, text: ["Recolher informação", "Elaborar rascunho", "Validar com a chefia", "Submeter na plataforma", "Arquivar evidências"][k], done: k < doneCount })),
    };
  });
  // Tarefas resultantes de deliberações
  meetings.forEach((m) => m.deliberations.forEach((d, k) => {
    if (k > 0) return;
    const t: Task = { ...tasks[0], id: `tar-del-${m.id}`, title: d.text.replace(/\.$/, ""), description: `Deliberação da reunião: ${m.title}.`, assigneeId: d.responsibleId, createdById: m.organizerId, unitId: deptOf(emp.get(d.responsibleId)!.unitId).id, processId: null, documentId: null, meetingId: m.id, startDate: m.date, deadline: d.deadline, status: new Date(d.deadline) < now ? "concluido" : "em_execucao", completedAt: new Date(d.deadline) < now ? d.deadline : null, comments: [], checklist: [{ id: `ck-${m.id}`, text: "Executar deliberação", done: new Date(d.deadline) < now }] };
    d.taskId = t.id;
    tasks.push(t);
  }));

  /* ======================================================================
     DESPACHOS
     ====================================================================== */
  const dispatches: Dispatch[] = documents
    .filter((d) => ["aprovado", "concluido", "arquivado"].includes(d.status) && rng.chance(0.18))
    .slice(0, 14)
    .map((d, i) => {
      const ap = approvals.find((a) => a.documentId === d.id);
      const authorId = ap?.approverId ?? "emp-pca";
      return {
        id: `desp-${i + 1}`,
        reference: nextRef(`${refCode(emp.get(authorId)!.unitId)}/DESP`, year, 21),
        documentId: d.id,
        processId: d.processId,
        text: rng.pick(["Autorizo, nos termos propostos. Dê-se conhecimento às unidades envolvidas.", "Concordo com o parecer. Prossiga-se.", "Autorizo, condicionado à confirmação da disponibilidade orçamental.", "Tomei conhecimento. Arquive-se."]),
        decision: rng.pick(["autorizado", "autorizado", "autorizado_condicionado", "para_conhecimento"] as const),
        authorId,
        position: emp.get(authorId)!.position,
        recipientId: d.authorId,
        date: ap?.decidedAt ?? d.updatedAt,
      };
    });

  /* ======================================================================
     CAIXA DE ENTRADA
     ====================================================================== */
  const inbox: InboxItem[] = [];
  let iid = 0;
  for (const a of approvals.filter((x) => x.status === "pendente")) {
    const d = documents.find((x) => x.id === a.documentId)!;
    inbox.push({ id: `inb-${++iid}`, recipientId: a.approverId, senderId: a.requestedById, entityType: "documento", entityId: d.id, kind: "aprovacao", receivedAt: a.requestedAt, deadline: a.dueAt, read: rng.chance(0.4), state: "a_tratar", note: "Solicita-se aprovação." });
  }
  for (const d of documents) {
    if (["registado", "em_analise", "a_aguardar_parecer"].includes(d.status) && d.responsibleId !== d.authorId && !d.registryId) {
      inbox.push({ id: `inb-${++iid}`, recipientId: d.responsibleId, senderId: d.authorId, entityType: "documento", entityId: d.id, kind: d.status === "a_aguardar_parecer" ? "parecer" : "encaminhamento", receivedAt: d.updatedAt, deadline: d.deadline, read: rng.chance(0.5), state: "a_tratar", note: d.status === "a_aguardar_parecer" ? "Solicita-se parecer." : "Para tratamento." });
    }
    if (d.status === "devolvido") inbox.push({ id: `inb-${++iid}`, recipientId: d.authorId, senderId: headOf(d.unitId), entityType: "documento", entityId: d.id, kind: "devolucao", receivedAt: d.updatedAt, deadline: d.deadline, read: false, state: "devolvido", note: "Devolvido para correcção." });
    if (["a_aguardar_aprovacao", "a_aguardar_parecer"].includes(d.status) && demoEmpIds.includes(d.authorId)) {
      inbox.push({ id: `inb-${++iid}`, recipientId: d.authorId, senderId: d.authorId, entityType: "documento", entityId: d.id, kind: "conhecimento", receivedAt: d.updatedAt, deadline: d.deadline, read: true, state: "aguardar_resposta", note: "A aguardar resposta da entidade competente." });
    }
    if (["concluido", "arquivado"].includes(d.status) && demoEmpIds.includes(d.responsibleId) && rng.chance(0.5)) {
      inbox.push({ id: `inb-${++iid}`, recipientId: d.responsibleId, senderId: d.authorId, entityType: "documento", entityId: d.id, kind: "encaminhamento", receivedAt: d.updatedAt, deadline: null, read: true, state: "concluido", note: "Tratamento concluído." });
    }
  }
  for (const p of processes.filter((x) => !["concluido", "arquivado", "rejeitado"].includes(x.status))) {
    if (demoEmpIds.includes(p.currentResponsibleId)) inbox.push({ id: `inb-${++iid}`, recipientId: p.currentResponsibleId, senderId: p.createdById, entityType: "processo", entityId: p.id, kind: p.status === "a_aguardar_aprovacao" ? "aprovacao" : p.status === "a_aguardar_parecer" ? "parecer" : p.status === "devolvido" ? "devolucao" : "encaminhamento", receivedAt: p.steps[p.currentStepIndex]?.startedAt ?? p.createdAt, deadline: p.steps[p.currentStepIndex]?.dueAt ?? p.deadline, read: rng.chance(0.5), state: p.status === "devolvido" ? "devolvido" : "a_tratar", note: `Etapa: ${p.steps[p.currentStepIndex]?.name}` });
  }
  for (const r of registries.filter((x) => x.direction === "entrada" && ["em_tratamento", "aguarda_resposta"].includes(x.status) && x.responsibleId)) {
    inbox.push({ id: `inb-${++iid}`, recipientId: r.responsibleId!, senderId: "emp-sec", entityType: "documento", entityId: r.documentId!, kind: "encaminhamento", receivedAt: r.forwardedAt ?? r.registeredAt, deadline: r.deadline, read: r.receiptConfirmed, state: r.status === "aguarda_resposta" ? "aguardar_resposta" : "a_tratar", note: `${r.nature === "protocolo_entrada" ? "Protocolo de entrada" : "Correspondência recebida"} ${r.protocolNumber} para tratamento.` });
  }

  /* ======================================================================
     COMUNICAÇÃO INTERNA
     ====================================================================== */
  const allIds = employees.map((e) => e.id);
  const ANN: [Announcement["type"], string, string, string, Announcement["audience"], boolean, boolean, number][] = [
    ["comunicado", "Entrada em funcionamento da plataforma ALFA 5 Gestão Documental", "A partir do próximo mês, todos os documentos institucionais passam a ser registados e tramitados na plataforma ALFA 5 Gestão Documental. Serão realizadas sessões de formação por departamento.", "emp-pca", { kind: "empresa", ids: [] }, true, true, 2],
    ["circular", "Circular sobre procedimentos internos de gestão documental", "Estabelece as regras de classificação, numeração e arquivo dos documentos institucionais. Leitura obrigatória para todas as chefias.", "emp-pca", { kind: "empresa", ids: [] }, true, false, 30],
    ["aviso", "Manutenção programada da plataforma", "No próximo sábado, entre as 22h00 e as 23h00, a plataforma poderá estar indisponível para manutenção técnica.", "emp-ti", { kind: "empresa", ids: [] }, false, false, 1],
    ["memorando", "Plano de férias — prazo de submissão", "Os pedidos de férias para o próximo ano devem ser submetidos até ao final do mês corrente.", "emp-rh", { kind: "administracao", ids: ["af"] }, false, false, 4],
    ["politica", "Política de segurança da informação", "Reforça as regras de confidencialidade e de utilização dos recursos de informação da ALFA 5.", "emp-gat", { kind: "empresa", ids: [] }, false, true, 45],
    ["noticia", "CENFORSEG certifica nova turma de vigilantes", "Foi concluída mais uma acção de formação inicial no CENFORSEG, com elevada taxa de aproveitamento (notícia fictícia).", "emp-cenf", { kind: "empresa", ids: [] }, false, false, 6],
    ["comunicado", "Reforço das medidas de segurança no trabalho", "Recorda-se a obrigatoriedade de utilização dos equipamentos de protecção individual em todos os postos operacionais.", "emp-hsst", { kind: "administracao", ids: ["ao"] }, true, false, 3],
    ["aviso", "Actualização de dados cadastrais", "Solicita-se a todos os colaboradores a confirmação dos seus dados cadastrais junto da Gestão de Pessoal.", "emp-head-pes", { kind: "empresa", ids: [] }, false, false, 9],
    ["noticia", "Resultados do inquérito interno de satisfação", "O inquérito interno registou uma participação de 78% dos colaboradores (dados fictícios).", "emp-rh", { kind: "empresa", ids: [] }, false, false, 15],
    ["comunicado", "Reunião geral do Departamento Operativo", "Convocam-se todos os supervisores para a reunião geral do Departamento Operativo.", "emp-ops", { kind: "departamento", ids: ["ops"] }, false, false, 5],
  ];
  const audienceIds = (a: Announcement["audience"]) => (a.kind === "empresa" ? allIds : employees.filter((e) => a.ids.some((u) => getSubtreeIds(units, u).has(e.unitId))).map((e) => e.id));
  const announcements: Announcement[] = ANN.map(([type, title, body, authorId, audience, priority, pinned, daysAgo], i) => {
    const ids = audienceIds(audience);
    const ratio = Math.min(0.96, 0.35 + daysAgo / 40 + rng.next() * 0.2);
    return { id: `com-${i + 1}`, type, title, body, authorId, audience, priority, pinned, publishedAt: iso(at(daysAgo)), readBy: rng.sample(ids, Math.floor(ids.length * ratio)) };
  });

  /* ======================================================================
     NOTIFICAÇÕES
     ====================================================================== */
  const notifications: Notification[] = [];
  const NT: [NotificationType, (x: number) => { title: string; message: string; link: string | null }][] = [
    ["aprovacao_solicitada", () => { const a = rng.pick(approvals.filter((x) => x.status === "pendente")); const d = documents.find((x) => x.id === a.documentId)!; return { title: "Aprovação solicitada", message: `${d.reference} — ${d.title}`, link: `/documentos/${d.id}` }; }],
    ["documento_encaminhado", () => { const d = rng.pick(documents.filter((x) => x.status === "em_analise")); return { title: "Documento encaminhado", message: `${d.reference} foi-lhe encaminhado para tratamento.`, link: `/documentos/${d.id}` }; }],
    ["contrato_a_vencer", () => { const c = rng.pick(contracts.filter((x) => x.status === "activo" && new Date(x.endDate).getTime() - now.getTime() < 30 * DAY)); return { title: "Contrato a vencer", message: `${c.number} — ${c.entity} vence em breve.`, link: `/contratos/${c.id}` }; }],
    ["processo_atrasado", () => { const p = rng.pick(processes.filter((x) => !["concluido", "arquivado"].includes(x.status))); return { title: "Processo com prazo ultrapassado", message: `${p.reference} — ${p.subject}`, link: `/processos/${p.id}` }; }],
    ["prazo_proximo", () => { const t = rng.pick(tasks); return { title: "Prazo próximo", message: `A tarefa "${t.title}" termina em breve.`, link: `/tarefas?tarefa=${t.id}` }; }],
    ["nova_tarefa", () => { const t = rng.pick(tasks); return { title: "Nova tarefa atribuída", message: t.title, link: `/tarefas?tarefa=${t.id}` }; }],
    ["nova_reuniao", () => { const m = rng.pick(meetings.filter((x) => new Date(x.date) > now)); return { title: "Nova reunião agendada", message: m.title, link: `/reunioes/${m.id}` }; }],
    ["documento_aprovado", () => { const d = rng.pick(documents.filter((x) => x.status === "aprovado")); return { title: "Documento aprovado", message: `${d.reference} — ${d.title}`, link: `/documentos/${d.id}` }; }],
    ["documento_devolvido", () => { const d = rng.pick(documents.filter((x) => x.status === "devolvido")); return { title: "Documento devolvido", message: `${d.reference} foi devolvido para correcção.`, link: `/documentos/${d.id}` }; }],
    ["comunicado", () => { const a = rng.pick(announcements); return { title: "Novo comunicado interno", message: a.title, link: `/comunicacao?id=${a.id}` }; }],
    ["novo_documento", () => { const d = rng.pick(documents.filter((x) => x.status === "registado")); return { title: "Novo documento registado", message: `${d.reference} — ${d.title}`, link: `/documentos/${d.id}` }; }],
  ];
  for (let i = 0; i < 50; i++) {
    const [type, gen] = NT[i % NT.length];
    const n = gen(i);
    notifications.push({ id: `not-${i + 1}`, recipientId: demoEmpIds[i % demoEmpIds.length], type, title: n.title, message: n.message, createdAt: iso(at(Math.floor(i / 12) + (i % 3 === 0 ? 0 : rng.int(0, 4)), rng.int(7, 18))), read: i > 14 && rng.chance(0.55), link: n.link });
  }
  // Notificações específicas dos cenários
  const pcaAppr = approvals.filter((a) => a.approverId === "emp-pca" && a.status === "pendente").length;
  notifications.push({ id: "not-pca-resumo", recipientId: "emp-pca", type: "aprovacao_solicitada", title: "Aprovações pendentes", message: `Tem ${pcaAppr} documentos a aguardar a sua aprovação.`, createdAt: iso(at(0, 8, 5)), read: false, link: "/aprovacoes" });
  const soon = contracts.filter((c) => c.status === "activo" && new Date(c.endDate).getTime() - now.getTime() < 30 * DAY).sort((a, b) => a.endDate.localeCompare(b.endDate));
  if (soon[0]) for (const r of ["emp-pca", "emp-adm-af", "emp-com", "emp-pat"]) notifications.push({ id: `not-ctr-${r}`, recipientId: r, type: "contrato_a_vencer", title: "Contrato a vencer", message: `${soon[0].number} — ${soon[0].entity} vence a breve prazo.`, createdAt: iso(at(0, 7, 45)), read: false, link: `/contratos/${soon[0].id}` });

  /* ======================================================================
     AUDITORIA
     ====================================================================== */
  const auditLogs: AuditLog[] = [];
  const AA: [AuditAction, AuditLog["entityType"], number][] = [["entrada", "sessao", 14], ["consulta", "documento", 22], ["criacao", "documento", 12], ["alteracao", "documento", 8], ["download", "documento", 8], ["encaminhamento", "documento", 10], ["aprovacao", "documento", 8], ["rejeicao", "documento", 2], ["devolucao", "processo", 3], ["arquivamento", "documento", 4], ["alteracao_permissoes", "perfil", 2], ["alteracao_utilizador", "utilizador", 3], ["acesso_negado", "documento", 3], ["assinatura", "documento", 3]];
  for (let i = 0; i < 100; i++) {
    const [action, entityType] = rng.weighted(AA.map(([a, e, w]) => [[a, e] as const, w] as const));
    const actor = action === "alteracao_permissoes" || action === "alteracao_utilizador" ? emp.get("emp-ti")! : rng.chance(0.6) ? emp.get(rng.pick(demoEmpIds))! : rng.pick(employees);
    const d = rng.pick(documents);
    const label = entityType === "sessao" ? "Início de sessão" : entityType === "perfil" ? `Perfil ${rng.pick(["Funcionário", "Chefe de Secção", "Secretariado"])}` : entityType === "utilizador" ? `Conta ${rng.pick(employees).email}` : entityType === "processo" ? rng.pick(processes).reference : `${d.reference} — ${d.title}`;
    auditLogs.push({
      id: `aud-${i + 1}`,
      at: iso(at(Math.floor(Math.pow(rng.next(), 1.3) * 21), rng.int(7, 19))),
      actorId: actor.id,
      roleId: actor.roleId,
      unitId: actor.unitId,
      action,
      entityType,
      entityId: entityType === "documento" ? d.id : null,
      entityLabel: label,
      result: action === "acesso_negado" ? "negado" : rng.chance(0.03) ? "falha" : "sucesso",
      ip: `10.20.${rng.int(1, 40)}.${rng.int(2, 250)}`,
      details: action === "acesso_negado" ? "Tentativa de consulta sem autorização." : "Operação registada.",
    });
  }
  auditLogs.sort((a, b) => b.at.localeCompare(a.at));

  const settings: AppSettings = {
    companyName: "ALFA 5, S.A.",
    platformName: "ALFA 5 Gestão Documental",
    slogan: "Segurança na informação. Eficiência na gestão.",
    language: "pt-AO",
    timezone: "Africa/Luanda",
    currency: "AOA",
    referenceFormat: "{UNIDADE}/{TIPO}/{ANO}/{SEQUENCIAL}",
    sequenceDigits: 6,
    defaultRetentionYears: 10,
    confidentialityLabels: { 1: "Interno", 2: "Departamental", 3: "Restrito", 4: "Confidencial", 5: "Altamente confidencial" },
    notificationPrefs: { novo_documento: true, documento_encaminhado: true, aprovacao_solicitada: true, documento_aprovado: true, documento_devolvido: true, processo_atrasado: true, prazo_proximo: true, contrato_a_vencer: true, nova_tarefa: true, nova_reuniao: true, comunicado: true, nova_mensagem: true, esclarecimento: true },
    escalationDays: 3,
    emailDigest: true,
    categories: ["Administrativo", "Financeiro", "Recursos Humanos", "Processamento Salarial", "Operacional", "Jurídico", "Comercial", "Património", "Formação", "Segurança no Trabalho", "Auditoria", "Tecnologias de Informação", "Institucional"],
    positions: Array.from(new Set(employees.map((e) => e.position))).sort(),
  };

  const userSignatures = seedUserSignatures(now);
  applySeedSignatureFlows(documents, approvals, employees, now, userSignatures);

  /* ======================================================================
     ESCLARECIMENTOS, MENSAGENS E CHAMADAS
     ====================================================================== */
  const clarifications: ClarificationRequest[] = [];
  const conversations: Conversation[] = [];
  const messages: ChatMessage[] = [];
  const calls: CallRecord[] = [];
  seedFlows({ now, year, employees, units, documents, approvals, inbox, registries, dispatches, clarifications, conversations, messages, calls, profileSignatures: userSignatures, nextRef });
  numberRegistries();
  inbox.sort((a, b) => b.receivedAt.localeCompare(a.receivedAt));

  return {
    userSignatures,
    units, employees, users, documents, inbox, registries, clarifications, conversations, messages, calls, activeCall: null, processes, workflows, approvals, dispatches, contracts, meetings, tasks,
    announcements, notifications, auditLogs, templates: TEMPLATES_SEED.map((t) => ({ ...t })), folders: [], settings, sequences, positions: settings.positions,
  };
}

/** Utilitário partilhado para referências futuras (consistente com o formato institucional). */
export function _rngForTests(seed = SEED): Rng {
  return createRng(seed);
}
