import type { Confidentiality, DocumentTypeId } from "@/types";

/*
 * Catálogo de títulos fictícios por unidade. Nenhum conteúdo corresponde a
 * informação operacional, comercial ou pessoal real da ALFA 5.
 */
export interface CatalogEntry {
  unitId: string;
  typeId: DocumentTypeId;
  category: string;
  title: string; // {mes} {ano} {n} {local}
  conf: [Confidentiality, Confidentiality];
  keywords: string[];
}

export const MONTHS = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
export const LOCAIS = ["Posto Alfa-12", "Posto Kilamba", "Posto Viana Industrial", "Posto Cacuaco", "Concessão Mineira Norte", "Concessão Mineira Leste", "Base Logística de Viana", "Posto Talatona"];
export const FORNECEDORES = ["Kwanza Equipamentos, Lda.", "Muxima Serviços Técnicos, Lda.", "Sol Nascente Comércio Geral", "Palanca Tecnologia, S.A.", "Imbondeiro Fardamentos, Lda.", "Mussulo Auto Peças, Lda.", "Cuanza Sul Logística", "Ngola Office Supply"];
export const CLIENTES = ["Empresa Industrial Fictícia A", "Grupo Mineiro Kwanza Norte", "Complexo Logístico Exemplo", "Banco Fictício Comercial", "Unidade Fabril Modelo", "Condomínio Residencial Talatona Sul"];

export const CATALOG: CatalogEntry[] = [
  // Presidência / Secretariado / GAT
  { unitId: "pca", typeId: "despacho", category: "Institucional", title: "Despacho sobre {tema}", conf: [2, 4], keywords: ["despacho", "presidência"] },
  { unitId: "pca", typeId: "circular", category: "Institucional", title: "Circular sobre procedimentos internos de {tema}", conf: [1, 1], keywords: ["circular", "procedimentos"] },
  { unitId: "sec", typeId: "convocatoria", category: "Institucional", title: "Convocatória para reunião do Conselho de Administração — {mes}", conf: [2, 3], keywords: ["convocatória", "conselho"] },
  { unitId: "sec", typeId: "oficio", category: "Administrativo", title: "Ofício de resposta a entidade externa n.º {n}", conf: [1, 2], keywords: ["ofício", "expedição"] },
  { unitId: "sec", typeId: "acta", category: "Institucional", title: "Acta da reunião de Direcção — {mes} {ano}", conf: [3, 4], keywords: ["acta", "direcção"] },
  { unitId: "jur", typeId: "parecer", category: "Jurídico", title: "Parecer jurídico sobre contrato de prestação de serviços com {fornecedor}", conf: [3, 4], keywords: ["parecer", "contrato", "jurídico"] },
  { unitId: "jur", typeId: "parecer", category: "Jurídico", title: "Parecer sobre revisão do regulamento interno de {tema}", conf: [2, 3], keywords: ["parecer", "regulamento"] },
  { unitId: "aud", typeId: "relatorio", category: "Auditoria", title: "Relatório de auditoria interna — {tema}", conf: [3, 4], keywords: ["auditoria", "conformidade"] },
  { unitId: "aud", typeId: "memorando", category: "Auditoria", title: "Memorando de recomendações de controlo interno — {mes}", conf: [3, 3], keywords: ["auditoria", "recomendações"] },
  { unitId: "hsst", typeId: "relatorio", category: "Segurança no Trabalho", title: "Relatório de segurança no trabalho — {mes} {ano}", conf: [1, 2], keywords: ["HSST", "segurança", "inspecção"] },
  { unitId: "hsst", typeId: "procedimento", category: "Segurança no Trabalho", title: "Procedimento de utilização de equipamentos de protecção individual", conf: [1, 1], keywords: ["EPI", "procedimento"] },
  { unitId: "ti", typeId: "relatorio", category: "Tecnologias de Informação", title: "Relatório de manutenção de equipamentos informáticos — {mes}", conf: [1, 2], keywords: ["TI", "manutenção"] },
  { unitId: "ti", typeId: "procedimento", category: "Tecnologias de Informação", title: "Política de utilização de recursos informáticos", conf: [1, 1], keywords: ["política", "TI"] },

  // Finanças
  { unitId: "fin", typeId: "relatorio", category: "Financeiro", title: "Relatório financeiro mensal — {mes} {ano}", conf: [3, 4], keywords: ["finanças", "mensal"] },
  { unitId: "cont", typeId: "mapa", category: "Financeiro", title: "Mapa de reconciliação bancária — {mes}", conf: [3, 4], keywords: ["reconciliação", "contabilidade"] },
  { unitId: "fins", typeId: "comprovativo", category: "Financeiro", title: "Comprovativo de pagamento a {fornecedor}", conf: [2, 3], keywords: ["pagamento", "tesouraria"] },
  { unitId: "plan", typeId: "relatorio", category: "Financeiro", title: "Relatório de execução orçamental — {trimestre}", conf: [3, 4], keywords: ["orçamento", "planeamento"] },
  { unitId: "fins", typeId: "factura", category: "Financeiro", title: "Factura de fornecedor — {fornecedor}", conf: [2, 2], keywords: ["factura", "fornecedor"] },

  // RH
  { unitId: "rh", typeId: "memorando", category: "Recursos Humanos", title: "Memorando sobre {tema_rh}", conf: [1, 2], keywords: ["memorando", "RH"] },
  { unitId: "sal", typeId: "mapa", category: "Processamento Salarial", title: "Mapa de processamento salarial — {mes} {ano}", conf: [4, 4], keywords: ["salários", "processamento"] },
  { unitId: "sal", typeId: "relatorio", category: "Processamento Salarial", title: "Relatório de avaliação de desempenho — {semestre}", conf: [4, 4], keywords: ["avaliação", "desempenho"] },
  { unitId: "pes", typeId: "declaracao", category: "Recursos Humanos", title: "Declaração de serviço — colaborador n.º {n}", conf: [2, 2], keywords: ["declaração", "pessoal"] },
  { unitId: "pes", typeId: "requisicao", category: "Recursos Humanos", title: "Pedido de contratação de pessoal — {area}", conf: [2, 3], keywords: ["recrutamento", "contratação"] },
  { unitId: "pasf", typeId: "relatorio", category: "Formação", title: "Plano de acção social — {ano}", conf: [1, 2], keywords: ["acção social", "benefícios"] },

  // Património
  { unitId: "cmp", typeId: "requisicao", category: "Património", title: "Requisição de material de escritório — {mes}", conf: [1, 1], keywords: ["requisição", "material"] },
  { unitId: "cmp", typeId: "requisicao", category: "Património", title: "Solicitação de aquisição de equipamentos de comunicação", conf: [2, 2], keywords: ["aquisição", "equipamentos"] },
  { unitId: "sgp", typeId: "requisicao", category: "Património", title: "Pedido de manutenção de viatura {matricula}", conf: [1, 2], keywords: ["viatura", "manutenção"] },
  { unitId: "sgp", typeId: "auto_entrega", category: "Património", title: "Auto de entrega de equipamentos — {local}", conf: [1, 2], keywords: ["auto de entrega", "inventário"] },
  { unitId: "pat", typeId: "relatorio", category: "Património", title: "Relatório de inventário patrimonial — {trimestre}", conf: [2, 3], keywords: ["inventário", "património"] },

  // Comercial
  { unitId: "mkt", typeId: "proposta", category: "Comercial", title: "Proposta comercial de serviços de segurança — {cliente}", conf: [2, 3], keywords: ["proposta", "cliente"] },
  { unitId: "fact", typeId: "relatorio", category: "Comercial", title: "Relatório de facturação e cobranças — {mes}", conf: [3, 3], keywords: ["facturação", "cobranças"] },
  { unitId: "com", typeId: "memorando", category: "Comercial", title: "Memorando sobre carteira de clientes — {trimestre}", conf: [2, 3], keywords: ["carteira", "comercial"] },

  // Operativo
  { unitId: "min", typeId: "relatorio_operacional", category: "Operacional", title: "Relatório mensal da Área Mineira — {mes} {ano}", conf: [2, 3], keywords: ["área mineira", "relatório mensal"] },
  { unitId: "lda", typeId: "mapa", category: "Operacional", title: "Mapa de efectivos da Área Luanda — {mes}", conf: [2, 3], keywords: ["efectivos", "Luanda"] },
  { unitId: "scop", typeId: "relatorio_operacional", category: "Operacional", title: "Relatório fictício de ocorrência operacional — {local}", conf: [3, 3], keywords: ["ocorrência", "SCOP"] },
  { unitId: "ops", typeId: "ordem_servico", category: "Operacional", title: "Ordem de serviço — reforço de vigilância no {local}", conf: [2, 3], keywords: ["ordem de serviço", "vigilância"] },
  { unitId: "log", typeId: "requisicao", category: "Operacional", title: "Requisição de fardamento e equipamento operacional", conf: [1, 2], keywords: ["fardamento", "logística"] },
  { unitId: "log", typeId: "relatorio", category: "Operacional", title: "Relatório de manutenção de equipamentos — frota operacional", conf: [2, 2], keywords: ["frota", "manutenção"] },
  { unitId: "tv", typeId: "relatorio_operacional", category: "Operacional", title: "Relatório documental de conformidade de serviços de valores — {mes}", conf: [3, 4], keywords: ["valores", "conformidade"] },
  { unitId: "cal", typeId: "relatorio", category: "Operacional", title: "Relatório de disponibilidade da central de alarmes — {mes}", conf: [2, 3], keywords: ["alarmes", "disponibilidade"] },

  // CENFORSEG
  { unitId: "cenf", typeId: "relatorio", category: "Formação", title: "Plano de formação CENFORSEG — {semestre}", conf: [1, 2], keywords: ["formação", "CENFORSEG"] },
  { unitId: "apf", typeId: "convocatoria", category: "Formação", title: "Convocatória para curso de reciclagem de vigilantes — turma {n}", conf: [1, 1], keywords: ["reciclagem", "formação"] },
  { unitId: "gie", typeId: "mapa", category: "Operacional", title: "Mapa de instalação de efectivos — {local}", conf: [2, 3], keywords: ["efectivos", "instalação"] },
];

export const TEMAS = ["controlo de acessos às instalações", "gestão documental", "utilização de viaturas", "horário de funcionamento", "segurança da informação", "atendimento ao cliente", "aquisição de bens", "assiduidade e pontualidade", "uso de fardamento", "prevenção de incêndios"];
export const TEMAS_RH = ["actualização de dados cadastrais", "plano de férias", "processo de avaliação de desempenho", "seguro de saúde dos colaboradores", "mobilidade interna", "regime de turnos"];
export const AREAS = ["Área Mineira", "Área Luanda", "SCOP – Central", "Logística e Transporte", "Facturação e Cobranças", "Tecnologias de Informação"];
export const TRIMESTRES = ["1.º trimestre", "2.º trimestre", "3.º trimestre", "4.º trimestre"];
export const SEMESTRES = ["1.º semestre", "2.º semestre"];
