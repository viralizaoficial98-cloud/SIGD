import type {
  ApprovalStatus, Confidentiality, ContractStatus, ContractType, DocumentStatus, RegistryNature, RegistryStatus,
  MeetingStatus, NotificationType, Priority, ProcessStatus, TaskStatus, AuditAction, AnnouncementType, InboxState, InboxItem,
} from "@/types";

export type Tone = "neutral" | "brand" | "success" | "warning" | "danger" | "info" | "muted" | "sky" | "blue" | "purple" | "orange" | "lime" | "green" | "dark";

export const DOCUMENT_STATUS: Record<DocumentStatus, { label: string; tone: Tone }> = {
  rascunho: { label: "Rascunho", tone: "muted" },
  registado: { label: "Recebido", tone: "sky" },
  em_analise: { label: "Em análise", tone: "blue" },
  a_aguardar_parecer: { label: "Aguarda parecer", tone: "blue" },
  a_aguardar_aprovacao: { label: "Aguarda aprovação", tone: "warning" },
  aguarda_esclarecimento: { label: "Aguarda esclarecimento", tone: "orange" },
  devolvido: { label: "Devolvido", tone: "orange" },
  a_aguardar_assinatura: { label: "Aguarda assinatura", tone: "purple" },
  aprovado: { label: "Aprovado", tone: "lime" },
  assinado: { label: "Assinado", tone: "green" },
  rejeitado: { label: "Rejeitado", tone: "danger" },
  concluido: { label: "Concluído", tone: "success" },
  arquivado: { label: "Arquivado", tone: "dark" },
};

export const PROCESS_STATUS: Record<ProcessStatus, { label: string; tone: Tone }> = {
  rascunho: { label: "Rascunho", tone: "muted" },
  registado: { label: "Registado", tone: "neutral" },
  distribuido: { label: "Distribuído", tone: "neutral" },
  em_analise: { label: "Em análise", tone: "info" },
  a_aguardar_parecer: { label: "A aguardar parecer", tone: "warning" },
  a_aguardar_aprovacao: { label: "A aguardar aprovação", tone: "warning" },
  devolvido: { label: "Devolvido para correcção", tone: "danger" },
  a_aguardar_assinatura: { label: "A aguardar assinatura", tone: "info" },
  aprovado: { label: "Aprovado", tone: "success" },
  rejeitado: { label: "Rejeitado", tone: "danger" },
  em_execucao: { label: "Em execução", tone: "brand" },
  concluido: { label: "Concluído", tone: "success" },
  arquivado: { label: "Arquivado", tone: "muted" },
};

export const PROCESS_STATUS_ORDER: ProcessStatus[] = [
  "rascunho", "registado", "distribuido", "em_analise", "a_aguardar_parecer", "a_aguardar_aprovacao",
  "devolvido", "a_aguardar_assinatura", "aprovado", "rejeitado", "em_execucao", "concluido", "arquivado",
];

export const PRIORITY: Record<Priority, { label: string; tone: Tone; weight: number }> = {
  baixa: { label: "Baixa", tone: "muted", weight: 0 },
  normal: { label: "Normal", tone: "neutral", weight: 1 },
  alta: { label: "Alta", tone: "warning", weight: 2 },
  urgente: { label: "Urgente", tone: "danger", weight: 3 },
};

export const CONFIDENTIALITY: Record<Confidentiality, { label: string; short: string; tone: Tone; description: string }> = {
  1: { label: "Interno", short: "N1", tone: "muted", description: "Acessível a todos os colaboradores autenticados." },
  2: { label: "Departamental", short: "N2", tone: "neutral", description: "Restrito à unidade de origem e à sua hierarquia." },
  3: { label: "Restrito", short: "N3", tone: "info", description: "Acesso apenas a intervenientes e chefias autorizadas." },
  4: { label: "Confidencial", short: "N4", tone: "warning", description: "Administração competente, intervenientes e auditoria autorizada." },
  5: { label: "Altamente confidencial", short: "N5", tone: "danger", description: "PCA e intervenientes designados." },
};

export const REGISTRY_STATUS: Record<RegistryStatus, { label: string; tone: Tone }> = {
  pendente_encaminhamento: { label: "Pendente de encaminhamento", tone: "warning" },
  registado: { label: "Registado", tone: "sky" },
  em_tratamento: { label: "Em tratamento", tone: "blue" },
  aguarda_resposta: { label: "Aguarda resposta", tone: "orange" },
  respondido: { label: "Respondido", tone: "brand" },
  expedido: { label: "Expedido", tone: "lime" },
  concluido: { label: "Concluído", tone: "success" },
  arquivado: { label: "Arquivado", tone: "dark" },
};

export const REGISTRY_NATURE: Record<RegistryNature, { label: string; short: string; direction: "entrada" | "saida" }> = {
  protocolo_entrada: { label: "Protocolo de Entrada", short: "Entrada", direction: "entrada" },
  protocolo_saida: { label: "Protocolo de Saída", short: "Saída", direction: "saida" },
  correspondencia_recebida: { label: "Correspondência Recebida", short: "Recebida", direction: "entrada" },
  correspondencia_expedida: { label: "Correspondência Expedida", short: "Expedida", direction: "saida" },
};

/** Estados considerados concluídos (tratamento terminado). */
export const REGISTRY_DONE: RegistryStatus[] = ["respondido", "expedido", "concluido", "arquivado"];

export const CONTRACT_STATUS: Record<ContractStatus, { label: string; tone: Tone }> = {
  rascunho: { label: "Rascunho", tone: "muted" },
  em_revisao: { label: "Em revisão", tone: "info" },
  pendente_aprovacao: { label: "Pendente de aprovação", tone: "warning" },
  aguardar_assinatura: { label: "A aguardar assinatura", tone: "info" },
  activo: { label: "Activo", tone: "success" },
  expirado: { label: "Expirado", tone: "danger" },
  encerrado: { label: "Encerrado", tone: "muted" },
};

export const CONTRACT_TYPE: Record<ContractType, string> = {
  trabalho: "Contrato de trabalho",
  comercial: "Contrato comercial",
  prestacao_servicos: "Prestação de serviços",
  fornecedor: "Contrato com fornecedor",
  operacional: "Contrato operacional",
  protocolo: "Protocolo",
  confidencialidade: "Acordo de confidencialidade",
};

export const TASK_STATUS: Record<TaskStatus, { label: string; tone: Tone }> = {
  por_iniciar: { label: "Por iniciar", tone: "muted" },
  em_execucao: { label: "Em execução", tone: "info" },
  aguardar_terceiros: { label: "A aguardar terceiros", tone: "warning" },
  em_revisao: { label: "Em revisão", tone: "brand" },
  concluido: { label: "Concluído", tone: "success" },
};
export const TASK_STATUS_ORDER: TaskStatus[] = ["por_iniciar", "em_execucao", "aguardar_terceiros", "em_revisao", "concluido"];

export const APPROVAL_STATUS: Record<ApprovalStatus, { label: string; tone: Tone }> = {
  pendente: { label: "Pendente", tone: "warning" },
  aprovado: { label: "Aprovado", tone: "success" },
  aprovado_obs: { label: "Aprovado c/ observações", tone: "success" },
  rejeitado: { label: "Rejeitado", tone: "danger" },
  devolvido: { label: "Devolvido", tone: "danger" },
  encaminhado: { label: "Encaminhado", tone: "info" },
};

export const MEETING_STATUS: Record<MeetingStatus, { label: string; tone: Tone }> = {
  agendada: { label: "Agendada", tone: "neutral" },
  convocada: { label: "Convocada", tone: "info" },
  realizada: { label: "Realizada", tone: "brand" },
  acta_em_aprovacao: { label: "Acta em aprovação", tone: "warning" },
  acta_publicada: { label: "Acta publicada", tone: "success" },
  cancelada: { label: "Cancelada", tone: "muted" },
};

/** Natureza do item da caixa de entrada e acção solicitada ao destinatário. */
export const INBOX_KIND: Record<InboxItem["kind"], { label: string; tone: Tone; action: string }> = {
  encaminhamento: { label: "Encaminhado", tone: "brand", action: "Tratar o documento" },
  aprovacao: { label: "Aprovação", tone: "warning", action: "Aprovar ou devolver" },
  assinatura: { label: "Assinatura", tone: "purple", action: "Assinar" },
  parecer: { label: "Parecer", tone: "info", action: "Emitir parecer" },
  esclarecimento: { label: "Esclarecimento", tone: "orange", action: "Responder ao esclarecimento" },
  despacho: { label: "Despacho", tone: "blue", action: "Cumprir o despacho" },
  conhecimento: { label: "Conhecimento", tone: "neutral", action: "Tomar conhecimento" },
  devolucao: { label: "Devolvido", tone: "danger", action: "Corrigir e reenviar" },
};

export const INBOX_STATE: Record<InboxState, { label: string; tone: Tone }> = {
  a_tratar: { label: "A tratar", tone: "warning" },
  aguardar_resposta: { label: "A aguardar resposta", tone: "info" },
  devolvido: { label: "Devolvido", tone: "danger" },
  concluido: { label: "Concluído", tone: "success" },
};

export const NOTIFICATION_TYPE: Record<NotificationType, { label: string; tone: Tone }> = {
  novo_documento: { label: "Novo documento", tone: "brand" },
  documento_encaminhado: { label: "Documento encaminhado", tone: "info" },
  aprovacao_solicitada: { label: "Aprovação solicitada", tone: "warning" },
  documento_aprovado: { label: "Documento aprovado", tone: "success" },
  documento_devolvido: { label: "Documento devolvido", tone: "danger" },
  processo_atrasado: { label: "Processo atrasado", tone: "danger" },
  prazo_proximo: { label: "Prazo próximo", tone: "warning" },
  contrato_a_vencer: { label: "Contrato a vencer", tone: "warning" },
  nova_tarefa: { label: "Nova tarefa", tone: "brand" },
  nova_reuniao: { label: "Nova reunião", tone: "info" },
  comunicado: { label: "Comunicado interno", tone: "neutral" },
  nova_mensagem: { label: "Nova mensagem", tone: "brand" },
  esclarecimento: { label: "Pedido de esclarecimento", tone: "orange" },
};

export const AUDIT_ACTION: Record<AuditAction, { label: string; tone: Tone }> = {
  entrada: { label: "Entrada no sistema", tone: "neutral" },
  saida: { label: "Saída do sistema", tone: "muted" },
  criacao: { label: "Criação", tone: "brand" },
  consulta: { label: "Consulta", tone: "neutral" },
  alteracao: { label: "Alteração", tone: "info" },
  download: { label: "Descarga", tone: "neutral" },
  encaminhamento: { label: "Encaminhamento", tone: "info" },
  aprovacao: { label: "Aprovação", tone: "success" },
  rejeicao: { label: "Rejeição", tone: "danger" },
  devolucao: { label: "Devolução", tone: "warning" },
  arquivamento: { label: "Arquivamento", tone: "muted" },
  assinatura: { label: "Assinatura", tone: "success" },
  alteracao_permissoes: { label: "Alteração de permissões", tone: "warning" },
  alteracao_utilizador: { label: "Alteração de utilizador", tone: "warning" },
  acesso_negado: { label: "Acesso negado", tone: "danger" },
};

export const ANNOUNCEMENT_TYPE: Record<AnnouncementType, string> = {
  comunicado: "Comunicado",
  circular: "Circular",
  memorando: "Memorando",
  aviso: "Aviso",
  politica: "Política interna",
  noticia: "Notícia institucional",
};

export const EMPLOYEE_STATUS: Record<import("@/types").EmployeeStatus, { label: string; tone: Tone }> = {
  activo: { label: "Activo", tone: "success" },
  ferias: { label: "Férias", tone: "info" },
  licenca: { label: "Licença", tone: "warning" },
  inactivo: { label: "Inactivo", tone: "muted" },
};
