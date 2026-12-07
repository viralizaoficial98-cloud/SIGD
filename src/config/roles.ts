/* ==========================================================================
   Matriz de perfis, permissões e delegações.

   - O PERFIL corresponde à posição organizacional (hierarquia da ALFA 5).
   - As DELEGAÇÕES são responsabilidades técnicas atribuídas a pessoas
     concretas do Secretariado ou do Gabinete de Apoio Técnico.
   - As permissões efectivas = permissões do perfil + permissões das delegações.

   Estas regras orientam a interface e os serviços locais. Não constituem
   segurança de produção: o backend deverá aplicar a mesma matriz.
   ========================================================================== */
import type { Delegation, Permission, Role, RoleId } from "@/types";

export type PermissionGroup = "Documentos" | "Protocolo e Correspondências" | "Processos" | "Decisão" | "Comunicação" | "Arquivo" | "Organização" | "Administração" | "Supervisão";

export const ALL_PERMISSIONS: { id: Permission; label: string; description: string; group: PermissionGroup }[] = [
  { id: "documentos.consultar", group: "Documentos", label: "Consultar", description: "Consultar os documentos autorizados pelo âmbito e pela confidencialidade." },
  { id: "documentos.elaborar", group: "Documentos", label: "Elaborar conteúdo", description: "Elaborar documentos técnicos, pareceres, respostas e contribuições do próprio trabalho." },
  { id: "documentos.registar", group: "Documentos", label: "Registar administrativamente", description: "Criar registos administrativos institucionais e atribuir referências." },
  { id: "documentos.encaminhar", group: "Documentos", label: "Encaminhar", description: "Encaminhar documentos para tratamento, parecer ou decisão." },
  { id: "protocolo.registar", group: "Protocolo e Correspondências", label: "Registar protocolo", description: "Registar protocolos de entrada e de saída." },
  { id: "correspondencias.registar", group: "Protocolo e Correspondências", label: "Registar correspondência", description: "Registar a recepção e a expedição de correspondência." },
  { id: "processos.consultar", group: "Processos", label: "Consultar", description: "Consultar processos autorizados." },
  { id: "processos.iniciar", group: "Processos", label: "Iniciar", description: "Iniciar processos da própria área (requisições, pedidos)." },
  { id: "processos.administrar", group: "Processos", label: "Administrar", description: "Gerir administrativamente processos (arquivar, reatribuir)." },
  { id: "aprovacoes.decidir", group: "Decisão", label: "Decidir aprovações", description: "Aprovar, devolver ou rejeitar dentro das competências." },
  { id: "assinaturas.aplicar", group: "Decisão", label: "Aplicar assinatura", description: "Assinar documentos com a própria assinatura registada." },
  { id: "despachos.emitir", group: "Decisão", label: "Emitir despacho", description: "Emitir decisões e instruções sobre documentos submetidos." },
  { id: "despachos.formalizar", group: "Decisão", label: "Formalizar despacho", description: "Formalizar administrativamente as decisões da Presidência." },
  { id: "esclarecimentos.solicitar", group: "Comunicação", label: "Solicitar esclarecimento", description: "Pedir esclarecimento formal sobre um documento." },
  { id: "esclarecimentos.responder", group: "Comunicação", label: "Responder a esclarecimento", description: "Responder a pedidos formais de esclarecimento." },
  { id: "mensagens.comunicar", group: "Comunicação", label: "Mensagens", description: "Conversar com responsáveis e colaboradores autorizados." },
  { id: "chamadas.iniciar", group: "Comunicação", label: "Chamadas", description: "Iniciar chamadas de voz e videochamadas." },
  { id: "arquivo.consultar", group: "Arquivo", label: "Consultar arquivo", description: "Consultar o arquivo digital autorizado." },
  { id: "arquivo.administrar", group: "Arquivo", label: "Administrar arquivo", description: "Arquivar documentos e organizar pastas." },
  { id: "funcionarios.consultar", group: "Organização", label: "Consultar funcionários", description: "Consultar organograma, departamentos e funcionários." },
  { id: "funcionarios.cadastrar", group: "Organização", label: "Cadastrar funcionários", description: "Criar e alterar o cadastro de funcionários." },
  { id: "departamentos.administrar", group: "Organização", label: "Gerir estrutura", description: "Gerir departamentos, secções, cargos e responsáveis." },
  { id: "utilizadores.administrar", group: "Administração", label: "Gerir utilizadores", description: "Criar, activar e desactivar contas de acesso." },
  { id: "permissoes.administrar", group: "Administração", label: "Gerir permissões", description: "Atribuir perfis e delegações." },
  { id: "fluxos.configurar", group: "Administração", label: "Configurar fluxos", description: "Configurar fluxos de aprovação." },
  { id: "modelos.administrar", group: "Administração", label: "Gerir modelos", description: "Criar modelos de documentos e tipos documentais." },
  { id: "configuracoes.administrar", group: "Administração", label: "Configurações gerais", description: "Numeração, arquivo, notificações e parâmetros gerais." },
  { id: "relatorios.consultar", group: "Supervisão", label: "Relatórios", description: "Consultar e exportar relatórios da área." },
  { id: "auditoria.consultar", group: "Supervisão", label: "Auditoria", description: "Consultar o registo de auditoria." },
];

const BASE_COMMUNICATION: Permission[] = ["mensagens.comunicar", "chamadas.iniciar"];
const BASE_CONSULT: Permission[] = ["documentos.consultar", "processos.consultar", "arquivo.consultar", "funcionarios.consultar"];

export const ROLES: Record<RoleId, Role> = {
  pca: {
    id: "pca",
    name: "Presidente do Conselho de Administração",
    shortName: "PCA",
    description: "Perfil executivo: supervisão, análise, decisão, aprovação, autorização e assinatura.",
    permissions: [...BASE_CONSULT, ...BASE_COMMUNICATION, "documentos.encaminhar", "aprovacoes.decidir", "assinaturas.aplicar", "despachos.emitir", "esclarecimentos.solicitar", "relatorios.consultar"],
    maxConfidentiality: 5,
    responsibilities: ["Decisão final nos assuntos de maior relevância", "Aprovação, autorização e assinatura", "Emissão de despachos e instruções", "Supervisão do desempenho organizacional"],
  },
  admin_af: {
    id: "admin_af",
    name: "Administrador de Administração e Finanças",
    shortName: "Administrador AF",
    description: "Administração executiva do pelouro de Administração e Finanças.",
    permissions: [...BASE_CONSULT, ...BASE_COMMUNICATION, "documentos.encaminhar", "aprovacoes.decidir", "assinaturas.aplicar", "despachos.emitir", "esclarecimentos.solicitar", "esclarecimentos.responder", "relatorios.consultar"],
    maxConfidentiality: 4,
    responsibilities: ["Aprovação e autorização no pelouro", "Supervisão de Finanças, RH, Património e Comercial", "Encaminhamento à Presidência"],
  },
  admin_op: {
    id: "admin_op",
    name: "Administrador da Área Operativa",
    shortName: "Administrador AO",
    description: "Administração executiva do pelouro operativo.",
    permissions: [...BASE_CONSULT, ...BASE_COMMUNICATION, "documentos.encaminhar", "aprovacoes.decidir", "assinaturas.aplicar", "despachos.emitir", "esclarecimentos.solicitar", "esclarecimentos.responder", "relatorios.consultar"],
    maxConfidentiality: 4,
    responsibilities: ["Aprovação de relatórios e pedidos operacionais", "Supervisão de Operações, Valores e Alarmes e CENFORSEG", "Encaminhamento à Presidência"],
  },
  admin_indep: {
    id: "admin_indep",
    name: "Administrador Independente",
    shortName: "Adm. Independente",
    description: "Membro não executivo do Conselho: acompanhamento, consulta e recomendações.",
    permissions: [...BASE_CONSULT, ...BASE_COMMUNICATION, "esclarecimentos.solicitar", "esclarecimentos.responder", "relatorios.consultar"],
    maxConfidentiality: 3,
    responsibilities: ["Acompanhamento das deliberações do Conselho", "Consulta de relatórios de gestão", "Emissão de recomendações"],
  },
  chefe_dep: {
    id: "chefe_dep",
    name: "Chefe de Departamento",
    shortName: "Chefe de Departamento",
    description: "Análise técnica, pareceres, encaminhamento e decisão no âmbito do departamento.",
    permissions: [...BASE_CONSULT, ...BASE_COMMUNICATION, "documentos.elaborar", "documentos.encaminhar", "processos.iniciar", "aprovacoes.decidir", "assinaturas.aplicar", "esclarecimentos.solicitar", "esclarecimentos.responder", "relatorios.consultar"],
    maxConfidentiality: 4,
    responsibilities: ["Análise e parecer técnico", "Encaminhamento aos superiores", "Resposta a pedidos de esclarecimento", "Controlo de prazos do departamento"],
  },
  chefe_sec: {
    id: "chefe_sec",
    name: "Chefe de Secção",
    shortName: "Chefe de Secção",
    description: "Coordenação técnica da secção e encaminhamento para a chefia.",
    permissions: [...BASE_CONSULT, ...BASE_COMMUNICATION, "documentos.elaborar", "documentos.encaminhar", "processos.iniciar", "aprovacoes.decidir", "assinaturas.aplicar", "esclarecimentos.solicitar", "esclarecimentos.responder"],
    maxConfidentiality: 3,
    responsibilities: ["Tratamento técnico dos documentos da secção", "Acompanhamento da equipa", "Encaminhamento para a chefia"],
  },
  secretariado: {
    id: "secretariado",
    name: "Secretariado",
    shortName: "Secretariado",
    description: "Apoio directo à Presidência: agenda, expediente e acompanhamento documental.",
    permissions: [...BASE_CONSULT, ...BASE_COMMUNICATION, "documentos.elaborar", "documentos.encaminhar", "esclarecimentos.responder", "relatorios.consultar"],
    maxConfidentiality: 3,
    responsibilities: ["Apoio administrativo à Presidência", "Acompanhamento de respostas e prazos", "Organização documental"],
  },
  funcionario: {
    id: "funcionario",
    name: "Técnico / Funcionário",
    shortName: "Técnico",
    description: "Elaboração e tratamento dos documentos atribuídos.",
    permissions: [...BASE_CONSULT, ...BASE_COMMUNICATION, "documentos.elaborar", "documentos.encaminhar", "processos.iniciar", "esclarecimentos.responder"],
    maxConfidentiality: 2,
    responsibilities: ["Elaboração de documentos técnicos", "Tratamento das tarefas atribuídas", "Submissão de requisições"],
  },
  auditor: {
    id: "auditor",
    name: "Auditor Interno",
    shortName: "Auditor",
    description: "Gabinete de Apoio Técnico — consulta independente para efeitos de auditoria.",
    permissions: [...BASE_CONSULT, ...BASE_COMMUNICATION, "esclarecimentos.responder", "relatorios.consultar", "auditoria.consultar"],
    maxConfidentiality: 4,
    responsibilities: ["Consulta do histórico de operações", "Verificação de conformidade", "Relatórios de auditoria"],
  },
  apoio_tecnico: {
    id: "apoio_tecnico",
    name: "Técnico do Gabinete de Apoio Técnico",
    shortName: "Apoio Técnico",
    description: "Apoio técnico à Presidência. Sem acesso automático a conteúdos confidenciais.",
    permissions: ["documentos.consultar", "funcionarios.consultar", ...BASE_COMMUNICATION, "documentos.elaborar", "esclarecimentos.responder"],
    maxConfidentiality: 1,
    responsibilities: ["Apoio técnico especializado", "Suporte aos utilizadores"],
  },
};

export const ROLE_ORDER: RoleId[] = ["pca", "admin_af", "admin_op", "admin_indep", "chefe_dep", "chefe_sec", "secretariado", "auditor", "apoio_tecnico", "funcionario"];

/** Unidades onde as delegações técnicas podem ser atribuídas (apoio directo à Presidência). */
export const DELEGATION_UNITS = ["sec", "gat", "jur", "aud", "hsst", "ti"] as const;

export const DELEGATIONS: Record<Delegation, { id: Delegation; name: string; description: string; permissions: Permission[]; responsibilities: string[] }> = {
  secretario_autorizado: {
    id: "secretario_autorizado",
    name: "Secretário autorizado",
    description: "Registo oficial de protocolo e correspondência, referências, encaminhamento e formalização das decisões.",
    permissions: ["protocolo.registar", "correspondencias.registar", "documentos.registar", "documentos.encaminhar", "despachos.formalizar", "arquivo.administrar", "processos.administrar"],
    responsibilities: ["Registar protocolos e correspondências", "Digitalizar e carregar documentos institucionais", "Atribuir referências e encaminhar", "Formalizar decisões administrativas do PCA", "Acompanhar respostas", "Arquivo administrativo"],
  },
  administracao_plataforma: {
    id: "administracao_plataforma",
    name: "Administração da plataforma",
    description: "Administração operacional da plataforma. Não confere autoridade para aprovar documentos de outros responsáveis.",
    permissions: ["utilizadores.administrar", "permissoes.administrar", "funcionarios.cadastrar", "departamentos.administrar", "fluxos.configurar", "modelos.administrar", "configuracoes.administrar", "auditoria.consultar"],
    responsibilities: ["Utilizadores, perfis e permissões", "Funcionários, departamentos e cargos", "Fluxos de aprovação, modelos e tipos documentais", "Numeração, arquivo e notificações", "Consulta da auditoria"],
  },
};

/** Permissões efectivas de um utilizador (perfil + delegações). */
export function effectivePermissions(roleId: RoleId, delegations: readonly Delegation[] = []): Set<Permission> {
  const set = new Set<Permission>(ROLES[roleId].permissions);
  for (const d of delegations) DELEGATIONS[d].permissions.forEach((p) => set.add(p));
  return set;
}

/* ---------- Entrada rápida (ecrã de entrada e «Alternar utilizador») ---------- */

/** Funcionário do Departamento de Contabilidade e Finanças usado na entrada rápida
 *  (colaborador existente na estrutura: Técnico Financeiro da Secção de Finanças). */
export const FIN_TECH_EMPLOYEE_ID = "emp-054";

/** Os cinco utilizadores de entrada rápida, por ordem hierárquica. Os restantes
 *  utilizadores continuam a existir e disponíveis nos módulos internos. */
export const QUICK_ACCESS: { userId: string; title: string; description: string }[] = [
  { userId: "u-pca", title: "Presidente do Conselho de Administração (PCA)", description: "Decisões, autorizações, assinaturas e supervisão institucional." },
  { userId: "u-secretariado", title: "Secretário", description: "Protocolo, correspondências, formalização de despachos e administração da plataforma, conforme as permissões atribuídas." },
  { userId: "u-adm-af", title: "Administrador de Administração e Finanças", description: "Supervisão administrativa e financeira, análise e aprovação de documentos." },
  { userId: "u-chefe-fin", title: "Chefe do Departamento de Finanças", description: "Gestão documental do departamento, análise, elaboração de pareceres e encaminhamento de documentos." },
  { userId: "u-func-fin", title: "Funcionário", description: "Elaboração de documentos, execução de tarefas e acompanhamento de processos." },
];
