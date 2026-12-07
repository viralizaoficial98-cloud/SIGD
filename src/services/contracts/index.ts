/* ==========================================================================
   Contratos tipados da camada de dados.
   A interface depende APENAS destes contratos. Na próxima fase, cada
   implementação Mock* será substituída por uma implementação Api* que
   comunique com o backend (ver docs/INTEGRACAO-FUTURA-BACKEND.md).
   ========================================================================== */
import type {
  Announcement, ApprovalStatus, Attachment, Confidentiality, Contract, Dispatch, Document,
  DocumentTypeId, Employee, Meeting, NotificationType, Opinion, OrganizationalUnit, Priority, Process, Registry, RegistryChannel, RegistryNature, RoleId, Signature, SignaturePlacement, Task, TaskStatus, UserSignature,
  Workflow, AppSettings, ArchiveFolder, Delegation, DocumentTemplate, ActiveCall, ChatMessage, ClarificationRequest, Conversation,
} from "@/types";

export interface NewDocumentInput {
  typeId: DocumentTypeId;
  title: string;
  subject: string;
  description: string;
  unitId: string;
  recipient: string;
  category: string;
  keywords: string[];
  priority: Priority;
  confidentiality: Confidentiality;
  deadline: string | null;
  responsibleId: string;
  processId: string | null;
  content: string;
  attachments: Attachment[];
}

export type DocumentSubmitMode = "rascunho" | "registar" | "aprovacao";

export interface DocumentService {
  create(input: NewDocumentInput, mode: DocumentSubmitMode, approverId?: string): Document;
  update(id: string, patch: Partial<Pick<Document, "title" | "subject" | "description" | "content" | "priority" | "confidentiality" | "deadline" | "keywords" | "category" | "recipient" | "responsibleId">>): void;
  rename(id: string, title: string): void;
  duplicate(id: string): Document;
  forward(id: string, toEmployeeId: string, note: string): void;
  requestOpinion(id: string, toEmployeeId: string, note: string): void;
  issueOpinion(id: string, verdict: Opinion["verdict"], text: string): void;
  requestApproval(id: string, approverId: string, note: string): void;
  addComment(id: string, text: string): void;
  toggleFavorite(id: string): boolean;
  addAttachments(id: string, files: Attachment[]): void;
  removeAttachment(id: string, attachmentId: string): void;
  newVersion(id: string, description: string, content?: string): void;
  sign(id: string): Signature;
  conclude(id: string, note?: string): void;
  archive(id: string): void;
  deleteDraft(id: string): void;
  registerAccess(id: string, kind: "consulta" | "download" | "acesso_negado"): void;
}

export interface ApprovalService {
  decide(approvalId: string, decision: Exclude<ApprovalStatus, "pendente" | "encaminhado">, comment: string): void;
  forward(approvalId: string, toEmployeeId: string, comment: string): void;
  issueDispatch(input: Omit<Dispatch, "id" | "reference" | "date" | "authorId" | "position" | "formalizedAt" | "formalizedById">): Dispatch;
  /** Formalização administrativa de um despacho da Presidência (Secretário autorizado). */
  formalizeDispatch(id: string, note: string): void;
}

export interface NewProcessInput {
  workflowId: string;
  subject: string;
  originUnitId: string;
  priority: Priority;
  confidentiality: Confidentiality;
  deadline: string | null;
  documentIds: string[];
  estimatedValue: number | null;
  note: string;
}

export interface ProcessService {
  create(input: NewProcessInput): Process;
  advance(id: string, text: string, opts?: { withObservations?: boolean }): void;
  returnForCorrection(id: string, reason: string): void;
  reject(id: string, reason: string): void;
  resubmit(id: string, note: string): void;
  archive(id: string): void;
  addComment(id: string, text: string): void;
}

export interface WorkflowService {
  save(workflow: Workflow): void;
  create(name: string, processType: string): Workflow;
  toggleActive(id: string): void;
}

export interface DepartmentService {
  create(input: Pick<OrganizationalUnit, "name" | "shortName" | "code" | "kind" | "parentId" | "description"> & { headId: string | null }): OrganizationalUnit;
  update(id: string, patch: Partial<Pick<OrganizationalUnit, "name" | "shortName" | "code" | "description">>): void;
  setHead(id: string, employeeId: string | null): void;
  move(id: string, newParentId: string): void;
  toggleActive(id: string): void;
}

export interface EmployeeService {
  create(input: Pick<Employee, "name" | "position" | "unitId" | "roleId" | "supervisorId" | "email">): Employee;
  update(id: string, patch: Partial<Pick<Employee, "position" | "unitId" | "supervisorId" | "status" | "roleId">>): void;
  addPosition(title: string): void;
}

export interface ContractService {
  register(input: Pick<Contract, "entity" | "object" | "type" | "unitId" | "startDate" | "endDate" | "value" | "responsibleId" | "confidentiality">): Contract;
  review(id: string, note: string): void;
  sendForApproval(id: string, approverId: string): void;
  approve(id: string): void;
  sign(id: string): void;
  renew(id: string, newEnd: string, note: string): void;
  close(id: string, note: string): void;
}

export interface RegisterInput {
  nature: RegistryNature;
  subject: string;
  summary: string;
  sender: string;
  recipient: string;
  entity: string;
  typeId: DocumentTypeId;
  externalReference: string | null;
  documentDate: string;
  priority: Priority;
  confidentiality: Confidentiality;
  unitId: string | null;
  responsibleId: string | null;
  deadline: string | null;
  notes: string;
  channel: RegistryChannel;
  mainFile: Attachment | null;
  attachments: Attachment[];
  /** Encaminhar de imediato ao departamento responsável (entradas). */
  forward: boolean;
  /** Documento existente a expedir (saídas). */
  documentId?: string | null;
  /** Registo de entrada a que esta saída responde. */
  replyToId?: string | null;
  processId?: string | null;
}

export type RegistryAdminPatch = Partial<Pick<Registry, "subject" | "summary" | "sender" | "recipient" | "entity" | "externalReference" | "priority" | "deadline" | "notes" | "channel" | "typeId">>;

/** Mensagens internas 1:1, com contexto documental. Uma conversa nunca aprova nem rejeita documentos. */
export interface MessageService {
  openConversation(withEmployeeId: string, context?: { documentId?: string | null; processId?: string | null }): Conversation;
  send(conversationId: string, text: string, opts?: { replyToId?: string | null; attachments?: Attachment[]; documentId?: string | null }): ChatMessage;
  markRead(conversationId: string): void;
}

/**
 * Chamadas de voz e vídeo. Nesta fase a sinalização é local (no navegador) e não
 * existe transmissão de áudio ou vídeo; a implementação futura substitui este
 * serviço por um transporte WebRTC com servidor de sinalização, sem alterar a interface.
 */
export interface CallService {
  start(conversationId: string, mode: "voz" | "video"): ActiveCall;
  accept(callId: string): void;
  decline(callId: string): void;
  end(callId: string): void;
  /** Termina chamadas sem resposta após o tempo limite. */
  expire(callId: string): void;
}

/** Pedidos formais de esclarecimento sobre documentos. */
export interface ClarificationService {
  request(documentId: string, input: { responsibleId: string; question: string; deadline: string | null }): ClarificationRequest;
  answer(id: string, answer: string): void;
  cancel(id: string, reason: string): void;
}

/** Protocolo e Correspondências: entidade central única com histórico único. */
export interface RegistryService {
  register(input: RegisterInput): { registry: Registry; document: Document };
  forward(id: string, unitId: string, responsibleId: string, note: string): void;
  confirmReceipt(id: string): void;
  updateAdministrative(id: string, patch: RegistryAdminPatch): void;
  markAwaitingResponse(id: string, note: string): void;
  recordDispatch(id: string, note: string): void;
  conclude(id: string, note: string): void;
  archive(id: string): void;
}

export interface TaskService {
  create(input: Pick<Task, "title" | "description" | "assigneeId" | "priority" | "deadline" | "processId" | "documentId" | "meetingId"> & { checklist?: string[] }): Task;
  move(id: string, status: TaskStatus): void;
  toggleChecklist(id: string, itemId: string): void;
  addComment(id: string, text: string): void;
}

export interface MeetingService {
  create(input: Pick<Meeting, "title" | "kind" | "date" | "endDate" | "location" | "participantIds" | "confidentiality"> & { agenda: string[] }): Meeting;
  convoke(id: string): void;
  addParticipants(id: string, ids: string[]): void;
  addAgendaItem(id: string, title: string): void;
  markHeld(id: string): void;
  addDeliberation(id: string, text: string, responsibleId: string, deadline: string): void;
  saveMinutes(id: string, content: string): void;
  requestMinutesApproval(id: string): void;
  publishMinutes(id: string): void;
  createTaskFromDeliberation(meetingId: string, deliberationId: string): void;
}

export interface CommunicationService {
  publish(input: Pick<Announcement, "type" | "title" | "body" | "audience" | "priority" | "pinned">): Announcement;
  markRead(id: string): void;
  togglePin(id: string): void;
}

export interface NotificationService {
  markRead(id: string): void;
  markAllRead(): void;
  setPreference(type: NotificationType, enabled: boolean): void;
}

export interface AdministrationService {
  toggleUserActive(userId: string): void;
  changeUserRole(userId: string, roleId: RoleId): void;
  /** Delegações técnicas (Secretário autorizado, Administração da plataforma). */
  setUserDelegations(userId: string, delegations: Delegation[]): void;
  saveTemplate(template: DocumentTemplate): void;
  updateSettings(patch: Partial<AppSettings>): void;
  createFolder(name: string, parentPath: string): ArchiveFolder;
  logReport(name: string, format: "pdf" | "csv" | "impressao"): void;
}

export interface ApproveAndSignInput {
  /** Aprovação pendente a decidir em conjunto (opcional). */
  approvalId?: string | null;
  /** Observações ou despacho (opcional). */
  comment?: string;
  /** Posição escolhida; null = área de assinaturas do modelo. */
  placement?: SignaturePlacement | null;
  /** Dono da assinatura que se pretende usar — tem de ser o próprio utilizador. */
  signatureOwnerId: string;
  /** Confirmação expressa do utilizador (obrigatória). */
  confirmed: boolean;
}

export interface SignatureService {
  /** Assinatura registada do utilizador actual (nunca a de outro utilizador). */
  getMine(): UserSignature | null;
  saveMine(dataUrl: string, source: UserSignature["source"]): UserSignature;
  removeMine(): void;
  /** Define o circuito de assinaturas de um documento. */
  setFlow(documentId: string, steps: { label: string; signerId: string }[]): void;
  /** Aprova (se houver aprovação pendente) e assina a etapa actual. */
  approveAndSign(documentId: string, input: ApproveAndSignInput): Signature;
}
