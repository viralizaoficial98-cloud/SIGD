/* ==========================================================================
   ALFA 5 | SIGD — Modelo de domínio (contratos tipados partilhados)
   Estes tipos são o contrato entre a interface e a camada de serviços.
   Quando o backend existir, as APIs devem devolver estruturas compatíveis.
   ========================================================================== */

export type ID = string;
export type ISODate = string;

/* ---------- Organização ---------- */

export type OrgUnitKind =
  | "presidencia"
  | "orgao" // Secretariado, Administradores Independentes
  | "gabinete" // Gabinete de Apoio Técnico
  | "administracao" // Administração e Finanças / Área Operativa
  | "departamento"
  | "seccao";

export interface OrganizationalUnit {
  id: ID;
  code: string; // usado nas referências (ex.: RH, FIN, OPS)
  name: string;
  shortName: string;
  kind: OrgUnitKind;
  parentId: ID | null;
  headId: ID | null;
  active: boolean;
  description: string;
  order: number;
}

/** Alias semântico pedido na especificação. */
export type Department = OrganizationalUnit;

export type EmployeeStatus = "activo" | "ferias" | "licenca" | "inactivo";

export interface Employee {
  id: ID;
  number: string;
  name: string;
  initials: string;
  email: string;
  phone: string;
  position: string;
  unitId: ID; // unidade directa (secção, departamento, gabinete…)
  supervisorId: ID | null;
  admissionDate: ISODate;
  status: EmployeeStatus;
  roleId: RoleId;
  avatarHue: number;
}

/* ---------- Perfis e permissões ---------- */

export type RoleId =
  | "pca"
  | "admin_af"
  | "admin_op"
  | "admin_indep"
  | "chefe_dep"
  | "chefe_sec"
  | "secretariado"
  | "funcionario"
  | "auditor"
  /** Técnico do Gabinete de Apoio Técnico (posição organizacional, sem poderes administrativos próprios). */
  | "apoio_tecnico";

/** Matriz funcional de permissões (regras do frontend; a segurança real será aplicada no servidor). */
export type Permission =
  | "documentos.consultar"
  | "documentos.elaborar"
  | "documentos.registar"
  | "documentos.encaminhar"
  | "protocolo.registar"
  | "correspondencias.registar"
  | "processos.consultar"
  | "processos.iniciar"
  | "processos.administrar"
  | "aprovacoes.decidir"
  | "assinaturas.aplicar"
  | "despachos.emitir"
  | "despachos.formalizar"
  | "esclarecimentos.solicitar"
  | "esclarecimentos.responder"
  | "mensagens.comunicar"
  | "chamadas.iniciar"
  | "arquivo.consultar"
  | "arquivo.administrar"
  | "funcionarios.consultar"
  | "funcionarios.cadastrar"
  | "departamentos.administrar"
  | "utilizadores.administrar"
  | "permissoes.administrar"
  | "fluxos.configurar"
  | "modelos.administrar"
  | "relatorios.consultar"
  | "auditoria.consultar"
  | "configuracoes.administrar";

/**
 * Delegações técnicas: responsabilidades atribuídas a utilizadores concretos do
 * Secretariado ou do Gabinete de Apoio Técnico. Não alteram a posição hierárquica
 * e podem ser acumuladas pela mesma pessoa.
 */
export type Delegation = "secretario_autorizado" | "administracao_plataforma";

export interface Role {
  id: RoleId;
  name: string;
  shortName: string;
  description: string;
  permissions: Permission[];
  /** Nível máximo de confidencialidade consultável no âmbito do perfil. */
  maxConfidentiality: Confidentiality;
  responsibilities: string[];
}

/** Conta de acesso (não é uma credencial real). */
export interface User {
  id: ID;
  employeeId: ID;
  roleId: RoleId;
  /** Delegações técnicas (Secretário autorizado, administração da plataforma). */
  delegations: Delegation[];
  email: string;
  label: string;
  description: string;
  active: boolean;
  lastAccess: ISODate;
}

/* ---------- Classificação ---------- */

export type Priority = "baixa" | "normal" | "alta" | "urgente";
export type Confidentiality = 1 | 2 | 3 | 4 | 5;

export type DocumentTypeId =
  | "oficio"
  | "memorando"
  | "circular"
  | "despacho"
  | "acta"
  | "relatorio"
  | "contrato"
  | "requisicao"
  | "declaracao"
  | "ordem_servico"
  | "convocatoria"
  | "parecer"
  | "factura"
  | "comprovativo"
  | "auto_entrega"
  | "procedimento"
  | "relatorio_operacional"
  | "administrativo"
  | "proposta"
  | "mapa";

export interface DocumentType {
  id: DocumentTypeId;
  name: string;
  code: string; // ex.: MEM, OF, REL
  defaultDeadlineDays: number;
  active: boolean;
}

export type DocumentStatus =
  | "rascunho"
  | "registado"
  | "assinado"
  | "em_analise"
  | "a_aguardar_parecer"
  | "a_aguardar_aprovacao"
  | "aguarda_esclarecimento"
  | "devolvido"
  | "a_aguardar_assinatura"
  | "aprovado"
  | "rejeitado"
  | "concluido"
  | "arquivado";

export type FileKind = "pdf" | "docx" | "xlsx" | "jpg" | "png" | "zip";

export interface Attachment {
  id: ID;
  name: string;
  size: number; // bytes
  kind: FileKind;
  uploadedAt: ISODate;
  uploadedById: ID;
  /** URL de objecto em memória (apenas ficheiros carregados durante a sessão). */
  objectUrl?: string;
}

export interface HistoryEntry {
  id: ID;
  at: ISODate;
  actorId: ID;
  action: string;
  description: string;
  kind: "criacao" | "edicao" | "encaminhamento" | "parecer" | "aprovacao" | "rejeicao" | "devolucao" | "assinatura" | "arquivo" | "versao" | "consulta" | "conclusao" | "comentario" | "despacho" | "esclarecimento" | "registo";
}

export interface DocumentVersion {
  id: ID;
  version: string; // "1.0", "1.1", "2.0"
  authorId: ID;
  createdAt: ISODate;
  description: string;
  status: DocumentStatus;
  content: string;
  attachmentIds: ID[];
}

export interface Opinion {
  id: ID;
  authorId: ID;
  unitId: ID;
  createdAt: ISODate;
  verdict: "favoravel" | "favoravel_condicionado" | "desfavoravel";
  text: string;
}

export interface Comment {
  id: ID;
  authorId: ID;
  createdAt: ISODate;
  text: string;
}

/** Posição da assinatura no documento (percentagens relativas à página). */
export interface SignaturePlacement {
  page: number;
  /** Canto superior esquerdo, em % da largura/altura da página. */
  x: number;
  y: number;
  /** Largura da imagem em % da largura da página. */
  width: number;
}

/**
 * Assinatura aplicada a uma versão de um documento.
 * NOTA: a imagem é apenas uma representação visual — não constitui assinatura
 * digital certificada. A validação jurídica exigirá um serviço próprio no servidor.
 */
export interface Signature {
  id: ID;
  signerId: ID;
  position: string;
  signedAt: ISODate;
  validationCode: string;
  status: "valida_simulada";
  /** Imagem (data URL) da assinatura registada do signatário no momento da assinatura. */
  imageDataUrl?: string | null;
  unitId?: ID;
  /** Versão do documento assinada. */
  version?: string;
  /** Etapa do circuito (ex.: "Aprovado por"). */
  stepLabel?: string;
  placement?: SignaturePlacement | null;
  comment?: string;
  /** Assinatura de uma versão anterior, substituída por rectificação. */
  superseded?: boolean;
}

/** Assinatura pessoal registada no perfil (mantida apenas em memória). */
export interface UserSignature {
  employeeId: ID;
  dataUrl: string;
  source: "carregada" | "desenhada";
  updatedAt: ISODate;
}

export type SignatureStepStatus = "pendente" | "assinado";

/** Etapa de um circuito de assinaturas múltiplas. */
export interface SignatureStep {
  id: ID;
  /** Ex.: Elaborado por, Verificado por, Aprovado por, Autorizado por. */
  label: string;
  signerId: ID;
  status: SignatureStepStatus;
  signedAt: ISODate | null;
  signatureId: ID | null;
}

export interface Document {
  id: ID;
  reference: string;
  title: string;
  subject: string;
  description: string;
  typeId: DocumentTypeId;
  category: string;
  keywords: string[];
  unitId: ID; // unidade de origem (departamento ou órgão)
  sectionId: ID | null;
  authorId: ID;
  responsibleId: ID;
  recipient: string;
  createdAt: ISODate;
  updatedAt: ISODate;
  deadline: ISODate | null;
  status: DocumentStatus;
  priority: Priority;
  confidentiality: Confidentiality;
  processId: ID | null;
  /** Registo de Protocolo e Correspondências que deu origem ao documento (se existir). */
  registryId?: ID | null;
  content: string;
  fileKind: FileKind;
  pages: number;
  attachments: Attachment[];
  versions: DocumentVersion[];
  history: HistoryEntry[];
  opinions: Opinion[];
  comments: Comment[];
  signatures: Signature[];
  /** Exige assinatura antes de poder ser concluído. */
  requiresSignature?: boolean;
  /** Circuito de assinaturas (por ordem). */
  signatureFlow?: SignatureStep[];
  relatedIds: ID[];
  favoriteOf: ID[]; // ids de funcionários
  locked: boolean;
  archivedAt: ISODate | null;
  retentionYears: number;
  isDemo: true;
}

/* ---------- Caixa de entrada ---------- */

export type InboxState = "a_tratar" | "aguardar_resposta" | "devolvido" | "concluido";

export interface InboxItem {
  id: ID;
  recipientId: ID;
  senderId: ID;
  entityType: "documento" | "processo";
  entityId: ID;
  kind: "encaminhamento" | "aprovacao" | "parecer" | "conhecimento" | "devolucao" | "assinatura" | "esclarecimento" | "despacho";
  receivedAt: ISODate;
  deadline: ISODate | null;
  read: boolean;
  state: InboxState;
  note: string;
}

/* ---------- Correspondência e protocolo ---------- */

/* ---------- Protocolo e Correspondências (entidade única) ---------- */

export type RegistryNature = "protocolo_entrada" | "protocolo_saida" | "correspondencia_recebida" | "correspondencia_expedida";
export type RegistryStatus = "pendente_encaminhamento" | "registado" | "em_tratamento" | "aguarda_resposta" | "respondido" | "expedido" | "concluido" | "arquivado";
export type RegistryChannel = "Correio físico" | "E-mail institucional" | "Entrega em mão" | "Plataforma interna";

/**
 * Registo oficial de uma comunicação (protocolo ou correspondência).
 * Uma comunicação corresponde a um único registo com um único histórico;
 * o conteúdo digitalizado fica no documento associado (documentId).
 */
export interface Registry {
  id: ID;
  protocolNumber: string;
  reference: string;
  nature: RegistryNature;
  direction: "entrada" | "saida";
  subject: string;
  summary: string;
  sender: string;
  recipient: string;
  /** Entidade externa envolvida. */
  entity: string;
  typeId: DocumentTypeId;
  externalReference: string | null;
  documentDate: ISODate;
  registeredAt: ISODate;
  registeredById: ID;
  channel: RegistryChannel;
  priority: Priority;
  confidentiality: Confidentiality;
  /** Departamento responsável pelo tratamento. */
  unitId: ID | null;
  responsibleId: ID | null;
  deadline: ISODate | null;
  notes: string;
  mainFile: Attachment | null;
  attachments: Attachment[];
  status: RegistryStatus;
  receiptConfirmed: boolean;
  forwardedAt: ISODate | null;
  documentId: ID | null;
  processId: ID | null;
  /** Registo a que este responde (saídas em resposta a entradas). */
  replyToId: ID | null;
  pages: number;
  validationCode: string;
  history: HistoryEntry[];
}

/* ---------- Pedidos de esclarecimento ---------- */

export interface ClarificationRequest {
  id: ID;
  documentId: ID;
  processId: ID | null;
  requestedById: ID;
  responsibleId: ID;
  question: string;
  deadline: ISODate | null;
  createdAt: ISODate;
  status: "pendente" | "respondido" | "cancelado";
  answer: string | null;
  answeredAt: ISODate | null;
  /** Estado do documento antes do pedido (reposto após a resposta). */
  previousStatus: DocumentStatus;
}

/* ---------- Mensagens e chamadas ---------- */

/** Chamada em curso (simulação local de sinalização; interface preparada para WebRTC). */
export interface ActiveCall {
  id: ID;
  conversationId: ID;
  callerId: ID;
  calleeId: ID;
  mode: "voz" | "video";
  state: "a_chamar" | "em_curso";
  createdAt: ISODate;
  connectedAt: ISODate | null;
}

export interface Conversation {
  id: ID;
  participantIds: ID[];
  /** Documento e processo de contexto (quando aberta a partir de um documento). */
  documentId: ID | null;
  processId: ID | null;
  createdAt: ISODate;
  updatedAt: ISODate;
}

export interface ChatMessage {
  id: ID;
  conversationId: ID;
  senderId: ID;
  text: string;
  sentAt: ISODate;
  /** Data de leitura por participante. */
  readBy: Record<ID, ISODate>;
  replyToId: ID | null;
  attachments: Attachment[];
  documentId: ID | null;
  kind: "texto" | "sistema" | "chamada";
}

export interface CallRecord {
  id: ID;
  conversationId: ID;
  callerId: ID;
  calleeId: ID;
  mode: "voz" | "video";
  startedAt: ISODate;
  endedAt: ISODate | null;
  status: "atendida" | "recusada" | "perdida" | "cancelada";
  durationSec: number;
}


/* ---------- Processos e workflows ---------- */

export type ProcessStatus =
  | "rascunho"
  | "registado"
  | "distribuido"
  | "em_analise"
  | "a_aguardar_parecer"
  | "a_aguardar_aprovacao"
  | "devolvido"
  | "a_aguardar_assinatura"
  | "aprovado"
  | "rejeitado"
  | "em_execucao"
  | "concluido"
  | "arquivado";

export type StepStatus = "concluida" | "actual" | "pendente" | "devolvida" | "ignorada";

export interface ProcessStep {
  id: ID;
  name: string;
  kind: WorkflowNodeKind;
  unitId: ID | null;
  assigneeId: ID | null;
  status: StepStatus;
  startedAt: ISODate | null;
  completedAt: ISODate | null;
  dueAt: ISODate | null;
  slaDays: number;
  notes: string;
}

export interface ProcessDecision {
  id: ID;
  at: ISODate;
  actorId: ID;
  decision: "aprovado" | "aprovado_obs" | "rejeitado" | "devolvido" | "encaminhado" | "parecer" | "despacho" | "execucao" | "conclusao";
  text: string;
}

export interface Process {
  id: ID;
  reference: string;
  subject: string;
  type: string;
  workflowId: ID;
  originUnitId: ID;
  createdById: ID;
  createdAt: ISODate;
  currentResponsibleId: ID;
  participantIds: ID[];
  priority: Priority;
  deadline: ISODate;
  status: ProcessStatus;
  confidentiality: Confidentiality;
  documentIds: ID[];
  steps: ProcessStep[];
  currentStepIndex: number;
  history: HistoryEntry[];
  decisions: ProcessDecision[];
  estimatedValue: number | null; // Kz
}

export type WorkflowNodeKind = "inicio" | "etapa" | "parecer" | "aprovacao" | "paralelo" | "condicao" | "execucao" | "assinatura" | "fim";

export interface WorkflowStep {
  id: ID;
  kind: WorkflowNodeKind;
  label: string;
  unitId: ID | null;
  role: string;
  slaDays: number;
  position: { x: number; y: number };
  condition?: string;
}

export interface WorkflowEdge {
  id: ID;
  source: ID;
  target: ID;
  label?: string;
  kind: "normal" | "devolucao" | "condicional";
}

export interface Workflow {
  id: ID;
  name: string;
  processType: string;
  description: string;
  unitIds: ID[];
  steps: WorkflowStep[];
  edges: WorkflowEdge[];
  active: boolean;
  version: string;
  updatedAt: ISODate;
  provisional: true;
}

/* ---------- Aprovações, despachos ---------- */

export type ApprovalStatus = "pendente" | "aprovado" | "aprovado_obs" | "rejeitado" | "devolvido" | "encaminhado";

export interface Approval {
  id: ID;
  documentId: ID;
  processId: ID | null;
  requestedById: ID;
  approverId: ID;
  requestedAt: ISODate;
  dueAt: ISODate | null;
  status: ApprovalStatus;
  decidedAt: ISODate | null;
  comment: string;
  forwardedToId: ID | null;
}

export interface Dispatch {
  id: ID;
  reference: string;
  documentId: ID;
  processId: ID | null;
  text: string;
  decision: "autorizado" | "autorizado_condicionado" | "indeferido" | "para_parecer" | "para_conhecimento" | "devolvido";
  authorId: ID;
  position: string;
  recipientId: ID;
  date: ISODate;
  /** Formalização administrativa pelo Secretário autorizado (despachos da Presidência). */
  formalizedAt?: ISODate | null;
  formalizedById?: ID | null;
}

/* ---------- Contratos ---------- */

export type ContractType = "trabalho" | "comercial" | "prestacao_servicos" | "fornecedor" | "operacional" | "protocolo" | "confidencialidade";
export type ContractStatus = "rascunho" | "em_revisao" | "pendente_aprovacao" | "aguardar_assinatura" | "activo" | "expirado" | "encerrado";

export interface ContractRenewal {
  id: ID;
  at: ISODate;
  previousEnd: ISODate;
  newEnd: ISODate;
  byId: ID;
  note: string;
}

export interface Contract {
  id: ID;
  number: string;
  entity: string;
  object: string;
  type: ContractType;
  unitId: ID;
  startDate: ISODate;
  endDate: ISODate;
  value: number;
  responsibleId: ID;
  status: ContractStatus;
  confidentiality: Confidentiality;
  documentIds: ID[];
  attachments: Attachment[];
  renewals: ContractRenewal[];
  history: HistoryEntry[];
}

/* ---------- Reuniões ---------- */

export type MeetingStatus = "agendada" | "convocada" | "realizada" | "acta_em_aprovacao" | "acta_publicada" | "cancelada";

export interface AgendaItem {
  id: ID;
  title: string;
  presenterId: ID;
  durationMin: number;
}

export interface Deliberation {
  id: ID;
  text: string;
  responsibleId: ID;
  deadline: ISODate;
  taskId: ID | null;
}

export interface Meeting {
  id: ID;
  title: string;
  kind: "Conselho de Administração" | "Comissão Executiva" | "Reunião de Direcção" | "Reunião Departamental" | "Reunião Operacional";
  date: ISODate; // início
  endDate: ISODate;
  location: string;
  organizerId: ID;
  participantIds: ID[];
  agenda: AgendaItem[];
  supportDocIds: ID[];
  status: MeetingStatus;
  minutes: { content: string; status: "por_elaborar" | "rascunho" | "em_aprovacao" | "publicada"; approvedById: ID | null; publishedAt: ISODate | null };
  deliberations: Deliberation[];
  confidentiality: Confidentiality;
}

/* ---------- Tarefas ---------- */

export type TaskStatus = "por_iniciar" | "em_execucao" | "aguardar_terceiros" | "em_revisao" | "concluido";

export interface Task {
  id: ID;
  title: string;
  description: string;
  assigneeId: ID;
  createdById: ID;
  unitId: ID;
  processId: ID | null;
  documentId: ID | null;
  meetingId: ID | null;
  priority: Priority;
  startDate: ISODate;
  deadline: ISODate;
  status: TaskStatus;
  completedAt: ISODate | null;
  comments: Comment[];
  checklist: { id: ID; text: string; done: boolean }[];
}

/* ---------- Comunicação interna ---------- */

export type AnnouncementType = "comunicado" | "circular" | "memorando" | "aviso" | "politica" | "noticia";

export interface Announcement {
  id: ID;
  type: AnnouncementType;
  title: string;
  body: string;
  authorId: ID;
  audience: { kind: "empresa" | "administracao" | "departamento" | "seccao" | "funcionario"; ids: ID[] };
  priority: boolean;
  pinned: boolean;
  publishedAt: ISODate;
  readBy: ID[];
}

/* ---------- Notificações e auditoria ---------- */

export type NotificationType =
  | "novo_documento"
  | "documento_encaminhado"
  | "aprovacao_solicitada"
  | "documento_aprovado"
  | "documento_devolvido"
  | "processo_atrasado"
  | "prazo_proximo"
  | "contrato_a_vencer"
  | "nova_tarefa"
  | "nova_reuniao"
  | "comunicado"
  | "nova_mensagem"
  | "esclarecimento";

export interface Notification {
  id: ID;
  recipientId: ID;
  type: NotificationType;
  title: string;
  message: string;
  createdAt: ISODate;
  read: boolean;
  link: string | null;
}

export type AuditAction =
  | "entrada"
  | "saida"
  | "criacao"
  | "consulta"
  | "alteracao"
  | "download"
  | "encaminhamento"
  | "aprovacao"
  | "rejeicao"
  | "devolucao"
  | "arquivamento"
  | "assinatura"
  | "alteracao_permissoes"
  | "alteracao_utilizador"
  | "acesso_negado";

export interface AuditLog {
  id: ID;
  at: ISODate;
  actorId: ID;
  roleId: RoleId;
  unitId: ID;
  action: AuditAction;
  entityType: "documento" | "processo" | "contrato" | "correspondencia" | "protocolo" | "registo" | "mensagem" | "esclarecimento" | "utilizador" | "perfil" | "departamento" | "sessao" | "reuniao" | "tarefa" | "relatorio";
  entityId: ID | null;
  entityLabel: string;
  result: "sucesso" | "negado" | "falha";
  ip: string;
  details: string;
}

/* ---------- Modelos e arquivo ---------- */

export interface DocumentTemplate {
  id: ID;
  name: string;
  typeId: DocumentTypeId;
  description: string;
  unitId: ID | null;
  content: string;
  usageCount: number;
  updatedAt: ISODate;
}

export interface ArchiveFolder {
  id: ID;
  name: string;
  parentId: ID | null;
  createdById: ID;
  createdAt: ISODate;
}

/* ---------- Configurações ---------- */

export interface AppSettings {
  companyName: string;
  platformName: string;
  slogan: string;
  language: "pt-AO";
  timezone: "Africa/Luanda";
  currency: "AOA";
  referenceFormat: string; // ex.: {UNIDADE}/{TIPO}/{ANO}/{SEQ}
  sequenceDigits: number;
  defaultRetentionYears: number;
  confidentialityLabels: Record<Confidentiality, string>;
  notificationPrefs: Record<NotificationType, boolean>;
  escalationDays: number;
  emailDigest: boolean;
  categories: string[];
  positions: string[];
}
