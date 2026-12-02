import type { Workflow, WorkflowEdge, WorkflowNodeKind, WorkflowStep } from "@/types";

/*
 * Circuitos de aprovação de DEMONSTRAÇÃO.
 * São exemplos provisórios e NÃO correspondem a procedimentos oficiais aprovados pela ALFA 5.
 * unitId === null em etapas do tipo "inicio" significa "o requerente".
 */

type S = [id: string, kind: WorkflowNodeKind, label: string, unitId: string | null, role: string, sla: number, x: number, y: number, condition?: string];

function build(
  id: string,
  name: string,
  processType: string,
  description: string,
  steps: S[],
  edges: [string, string, WorkflowEdge["kind"]?, string?][],
): Workflow {
  const ws: WorkflowStep[] = steps.map(([sid, kind, label, unitId, role, slaDays, x, y, condition]) => ({ id: `${id}-${sid}`, kind, label, unitId, role, slaDays, position: { x, y }, condition }));
  const we: WorkflowEdge[] = edges.map(([s, t, kind = "normal", label], i) => ({ id: `${id}-e${i}`, source: `${id}-${s}`, target: `${id}-${t}`, kind, label }));
  const unitIds = Array.from(new Set(ws.map((s) => s.unitId).filter(Boolean) as string[]));
  return { id, name, processType, description, unitIds, steps: ws, edges: we, active: true, version: "1.0", updatedAt: new Date(2026, 9, 14).toISOString(), provisional: true };
}

const X = 250;

export const WORKFLOWS_SEED: Workflow[] = [
  build("wf-compras", "Solicitação de compras", "Aquisição de bens e serviços", "Circuito de requisição, validação, consulta ao mercado, parecer financeiro e aprovação da administração competente.", [
    ["s0", "inicio", "Criação da requisição", null, "Requerente", 0, 0, 0],
    ["s1", "aprovacao", "Validação do Chefe de Departamento", "ops", "Chefe de Departamento", 2, X, 0],
    ["s2", "etapa", "Património e Compras", "cmp", "Chefe de Secção de Compras", 3, X * 2, 0],
    ["s3", "parecer", "Parecer financeiro", "fin", "Chefe de Contabilidade e Finanças", 2, X * 3, 0],
    ["s4", "condicao", "Valor > 5 000 000 Kz?", null, "Regra automática", 0, X * 4, 0, "Valor estimado superior a 5 000 000 Kz"],
    ["s5", "aprovacao", "Aprovação da Administração", "ao", "Administrador competente", 3, X * 5, -90],
    ["s6", "aprovacao", "Aprovação do PCA", "pca", "PCA", 3, X * 5, 90],
    ["s7", "execucao", "Execução da compra", "cmp", "Secção de Compras", 10, X * 6, 0],
    ["s8", "fim", "Arquivamento", "sgp", "Serviços Gerais", 1, X * 7, 0],
  ], [["s0", "s1"], ["s1", "s2"], ["s2", "s3"], ["s3", "s4"], ["s4", "s5", "condicional", "Não"], ["s4", "s6", "condicional", "Sim"], ["s5", "s7"], ["s6", "s7"], ["s7", "s8"], ["s1", "s0", "devolucao", "Devolver"], ["s3", "s2", "devolucao", "Devolver"]]),

  build("wf-contratacao", "Contratação de pessoal", "Recursos Humanos", "Pedido de admissão com pareceres paralelos de RH e Finanças e aprovação da administração.", [
    ["s0", "inicio", "Pedido de contratação", null, "Chefe requerente", 0, 0, 0],
    ["s1", "etapa", "Análise de Gestão de Pessoal", "pes", "Chefe de Secção de Gestão de Pessoal", 3, X, 0],
    ["s2", "paralelo", "Pareceres paralelos", null, "Divisão paralela", 0, X * 2, 0],
    ["s3", "parecer", "Parecer de Recursos Humanos", "rh", "Chefe de RH", 3, X * 3, -90],
    ["s4", "parecer", "Parecer orçamental", "fin", "Chefe de Finanças", 3, X * 3, 90],
    ["s5", "aprovacao", "Aprovação da Administração AF", "af", "Administradora AF", 3, X * 4, 0],
    ["s6", "assinatura", "Assinatura do contrato", "rh", "Chefe de RH", 2, X * 5, 0],
    ["s7", "fim", "Arquivo do processo individual", "pes", "Gestão de Pessoal", 1, X * 6, 0],
  ], [["s0", "s1"], ["s1", "s2"], ["s2", "s3"], ["s2", "s4"], ["s3", "s5"], ["s4", "s5"], ["s5", "s6"], ["s6", "s7"], ["s5", "s1", "devolucao", "Devolver"]]),

  build("wf-contrato", "Aprovação de contrato", "Contratos", "Revisão jurídica, validação financeira e aprovação pelo PCA com assinatura.", [
    ["s0", "inicio", "Minuta do contrato", null, "Departamento proponente", 0, 0, 0],
    ["s1", "parecer", "Revisão jurídica", "jur", "Assessoria Jurídica", 5, X, 0],
    ["s2", "parecer", "Validação financeira", "fin", "Contabilidade e Finanças", 3, X * 2, 0],
    ["s3", "aprovacao", "Aprovação da Administração", "af", "Administração competente", 3, X * 3, 0],
    ["s4", "aprovacao", "Aprovação do PCA", "pca", "PCA", 3, X * 4, 0],
    ["s5", "assinatura", "Assinatura", "pca", "PCA", 2, X * 5, 0],
    ["s6", "fim", "Arquivo contratual", "jur", "Assessoria Jurídica", 1, X * 6, 0],
  ], [["s0", "s1"], ["s1", "s2"], ["s2", "s3"], ["s3", "s4"], ["s4", "s5"], ["s5", "s6"], ["s1", "s0", "devolucao", "Correcções"], ["s4", "s3", "devolucao", "Devolver"]]),

  build("wf-rel-op", "Aprovação de relatório operacional", "Operações", "Validação hierárquica de relatórios operacionais periódicos.", [
    ["s0", "inicio", "Elaboração do relatório", null, "Supervisor", 0, 0, 0],
    ["s1", "etapa", "Validação da SCOP – Central", "scop", "Coordenador SCOP", 1, X, 0],
    ["s2", "aprovacao", "Chefe do Departamento Operativo", "ops", "Chefe de Departamento", 2, X * 2, 0],
    ["s3", "aprovacao", "Administração da Área Operativa", "ao", "Administrador AO", 3, X * 3, 0],
    ["s4", "fim", "Arquivamento", "ops", "Departamento Operativo", 1, X * 4, 0],
  ], [["s0", "s1"], ["s1", "s2"], ["s2", "s3"], ["s3", "s4"], ["s2", "s0", "devolucao", "Devolver"]]),

  build("wf-parecer-jur", "Solicitação de parecer jurídico", "Jurídico", "Pedido de parecer à Assessoria Jurídica com validação do Gabinete de Apoio Técnico.", [
    ["s0", "inicio", "Pedido de parecer", null, "Unidade requerente", 0, 0, 0],
    ["s1", "etapa", "Distribuição pelo Gabinete", "gat", "Coordenador do GAT", 1, X, 0],
    ["s2", "parecer", "Elaboração do parecer", "jur", "Assessora Jurídica", 7, X * 2, 0],
    ["s3", "aprovacao", "Homologação", "pca", "PCA", 3, X * 3, 0],
    ["s4", "fim", "Comunicação ao requerente", "sec", "Secretariado", 1, X * 4, 0],
  ], [["s0", "s1"], ["s1", "s2"], ["s2", "s3"], ["s3", "s4"]]),

  build("wf-corresp", "Aprovação de correspondência", "Correspondência", "Registo em protocolo, distribuição, tratamento, parecer e aprovação da resposta.", [
    ["s0", "inicio", "Registo em protocolo", "sec", "Secretariado", 0, 0, 0],
    ["s1", "etapa", "Distribuição", "sec", "Secretariado", 1, X, 0],
    ["s2", "parecer", "Tratamento e parecer", "rh", "Departamento destinatário", 3, X * 2, 0],
    ["s3", "aprovacao", "Aprovação da Administração", "af", "Administração competente", 2, X * 3, 0],
    ["s4", "execucao", "Resposta e conclusão", "sec", "Secretariado", 2, X * 4, 0],
    ["s5", "fim", "Arquivamento", "sec", "Secretariado", 1, X * 5, 0],
  ], [["s0", "s1"], ["s1", "s2"], ["s2", "s3"], ["s3", "s4"], ["s4", "s5"], ["s3", "s2", "devolucao", "Devolver"]]),

  build("wf-ocorrencia", "Tratamento de ocorrência operacional", "Operações", "Registo, análise e tratamento de ocorrências operacionais fictícias, com envolvimento de HSST.", [
    ["s0", "inicio", "Registo da ocorrência", "scop", "SCOP – Central", 0, 0, 0],
    ["s1", "etapa", "Análise operacional", "ops", "Chefe do Departamento Operativo", 1, X, 0],
    ["s2", "paralelo", "Análise paralela", null, "Divisão paralela", 0, X * 2, 0],
    ["s3", "parecer", "Parecer de HSST", "hsst", "Responsável de HSST", 2, X * 3, -90],
    ["s4", "parecer", "Parecer jurídico", "jur", "Assessoria Jurídica", 3, X * 3, 90],
    ["s5", "aprovacao", "Decisão da Administração AO", "ao", "Administrador AO", 2, X * 4, 0],
    ["s6", "execucao", "Medidas correctivas", "ops", "Departamento Operativo", 7, X * 5, 0],
    ["s7", "fim", "Encerramento", "ops", "Departamento Operativo", 1, X * 6, 0],
  ], [["s0", "s1"], ["s1", "s2"], ["s2", "s3"], ["s2", "s4"], ["s3", "s5"], ["s4", "s5"], ["s5", "s6"], ["s6", "s7"]]),

  build("wf-despesas", "Aprovação de despesas", "Financeiro", "Cabimentação orçamental, validação e autorização de pagamento.", [
    ["s0", "inicio", "Pedido de despesa", null, "Unidade requerente", 0, 0, 0],
    ["s1", "etapa", "Cabimentação orçamental", "plan", "Planeamento", 2, X, 0],
    ["s2", "parecer", "Validação contabilística", "cont", "Contabilidade", 2, X * 2, 0],
    ["s3", "aprovacao", "Autorização da Administração AF", "af", "Administradora AF", 2, X * 3, 0],
    ["s4", "execucao", "Pagamento", "fins", "Tesouraria", 3, X * 4, 0],
    ["s5", "fim", "Arquivo de comprovativos", "cont", "Contabilidade", 1, X * 5, 0],
  ], [["s0", "s1"], ["s1", "s2"], ["s2", "s3"], ["s3", "s4"], ["s4", "s5"], ["s3", "s1", "devolucao", "Devolver"]]),
];
