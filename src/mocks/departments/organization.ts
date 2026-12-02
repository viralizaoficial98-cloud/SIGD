import type { OrganizationalUnit } from "@/types";

/**
 * Estrutura orgânica da ALFA 5, S.A. (conforme organograma institucional).
 * Os componentes visuais NÃO codificam esta hierarquia: consomem estes dados
 * através do estado global, o que permite criar, reorganizar e desactivar
 * unidades durante a demonstração.
 *
 * headId é preenchido na geração da semente (ver mocks/seed).
 */
type UnitSeed = Omit<OrganizationalUnit, "headId" | "active" | "order"> & { order?: number };

const units: UnitSeed[] = [
  { id: "pca", code: "PCA", name: "Presidência do Conselho de Administração", shortName: "PCA", kind: "presidencia", parentId: null, description: "Órgão máximo de gestão executiva da ALFA 5, S.A., responsável pela orientação estratégica e pela decisão final nos assuntos de maior relevância institucional." },

  { id: "sec", code: "SEC", name: "Secretariado", shortName: "Secretariado", kind: "orgao", parentId: "pca", description: "Apoio administrativo à Presidência, gestão da agenda executiva, recepção e expedição de correspondência e protocolo." },

  { id: "gat", code: "GAT", name: "Gabinete de Apoio Técnico", shortName: "Apoio Técnico", kind: "gabinete", parentId: "pca", description: "Assessoria técnica especializada à Presidência nas áreas jurídica, de auditoria, de segurança e saúde no trabalho e de tecnologias de informação." },
  { id: "jur", code: "JUR", name: "Assuntos Jurídicos", shortName: "Jurídico", kind: "departamento", parentId: "gat", description: "Assessoria jurídica, elaboração de pareceres e acompanhamento contratual e contencioso." },
  { id: "aud", code: "AUD", name: "Auditoria Interna", shortName: "Auditoria", kind: "departamento", parentId: "gat", description: "Avaliação independente do controlo interno, conformidade de procedimentos e gestão do risco." },
  { id: "hsst", code: "HSST", name: "Higiene, Saúde e Segurança no Trabalho", shortName: "HSST", kind: "departamento", parentId: "gat", description: "Prevenção de riscos profissionais, inspecções de segurança e promoção da saúde ocupacional." },
  { id: "ti", code: "TI", name: "Tecnologias de Informação", shortName: "TI", kind: "departamento", parentId: "gat", description: "Gestão dos sistemas de informação, infra-estrutura tecnológica e suporte aos utilizadores." },

  { id: "ai", code: "AI", name: "Administradores Independentes", shortName: "Adm. Independentes", kind: "orgao", parentId: "pca", description: "Membros não executivos do Conselho de Administração com funções de fiscalização e aconselhamento." },

  { id: "af", code: "AF", name: "Administração e Finanças", shortName: "Adm. e Finanças", kind: "administracao", parentId: "pca", description: "Pelouro responsável pela gestão financeira, recursos humanos, património e área comercial." },
  { id: "fin", code: "FIN", name: "Departamento de Contabilidade e Finanças", shortName: "Contabilidade e Finanças", kind: "departamento", parentId: "af", description: "Gestão contabilística, tesouraria, orçamento e planeamento financeiro." },
  { id: "cont", code: "CONT", name: "Contabilidade", shortName: "Contabilidade", kind: "seccao", parentId: "fin", description: "Registos contabilísticos, reconciliações e prestação de contas." },
  { id: "fins", code: "FINS", name: "Finanças", shortName: "Finanças", kind: "seccao", parentId: "fin", description: "Tesouraria, pagamentos e relação com instituições bancárias." },
  { id: "plan", code: "PLAN", name: "Planeamento", shortName: "Planeamento", kind: "seccao", parentId: "fin", description: "Orçamento anual, controlo de gestão e indicadores financeiros." },

  { id: "rh", code: "RH", name: "Departamento de Recursos Humanos", shortName: "Recursos Humanos", kind: "departamento", parentId: "af", description: "Gestão do capital humano, processamento salarial, acção social e formação." },
  { id: "sal", code: "SAL", name: "Avaliação e Processamento Salarial", shortName: "Processamento Salarial", kind: "seccao", parentId: "rh", description: "Avaliação de desempenho e processamento de remunerações." },
  { id: "pes", code: "PES", name: "Gestão de Pessoal", shortName: "Gestão de Pessoal", kind: "seccao", parentId: "rh", description: "Recrutamento, cadastro, assiduidade e mobilidade interna." },
  { id: "pasf", code: "PASF", name: "Políticas, Acção Social e Formação", shortName: "Acção Social e Formação", kind: "seccao", parentId: "rh", description: "Políticas internas, benefícios sociais e plano de formação corporativa." },

  { id: "pat", code: "PAT", name: "Departamento de Património e Serviços Gerais", shortName: "Património e Serv. Gerais", kind: "departamento", parentId: "af", description: "Gestão do património, manutenção de instalações e aquisição de bens e serviços." },
  { id: "sgp", code: "SGP", name: "Serviços Gerais e Património", shortName: "Serviços Gerais", kind: "seccao", parentId: "pat", description: "Inventário, manutenção, frota administrativa e instalações." },
  { id: "cmp", code: "CMP", name: "Compras de Bens e Serviços", shortName: "Compras", kind: "seccao", parentId: "pat", description: "Procedimentos de aquisição, consulta ao mercado e gestão de fornecedores." },

  { id: "com", code: "COM", name: "Departamento Comercial", shortName: "Comercial", kind: "departamento", parentId: "af", description: "Relação com clientes, propostas comerciais, facturação e cobranças." },
  { id: "fact", code: "FACT", name: "Facturação e Cobranças", shortName: "Facturação", kind: "seccao", parentId: "com", description: "Emissão de facturas, controlo de recebimentos e cobranças." },
  { id: "mkt", code: "MKT", name: "Marketing e Vendas", shortName: "Marketing e Vendas", kind: "seccao", parentId: "com", description: "Prospecção, propostas comerciais e comunicação institucional." },

  { id: "ao", code: "AO", name: "Administração da Área Operativa", shortName: "Adm. Operativa", kind: "administracao", parentId: "pca", description: "Pelouro responsável pelas operações de segurança, transporte de valores, alarmes e formação." },
  { id: "ops", code: "OPS", name: "Departamento Operativo e Asseguramento Técnico", shortName: "Operativo", kind: "departamento", parentId: "ao", description: "Planeamento e execução dos serviços de segurança e asseguramento técnico." },
  { id: "min", code: "MIN", name: "Área Mineira", shortName: "Área Mineira", kind: "seccao", parentId: "ops", description: "Coordenação dos postos de segurança em concessões mineiras." },
  { id: "lda", code: "LDA", name: "Área Luanda", shortName: "Área Luanda", kind: "seccao", parentId: "ops", description: "Coordenação dos postos de segurança na província de Luanda." },
  { id: "scop", code: "SCOP", name: "SCOP – Central", shortName: "SCOP Central", kind: "seccao", parentId: "ops", description: "Sala Central de Operações: monitorização e coordenação operacional." },
  { id: "log", code: "LOG", name: "Logística e Transporte", shortName: "Logística", kind: "seccao", parentId: "ops", description: "Fardamento, equipamentos, viaturas operacionais e abastecimento." },

  { id: "tva", code: "TVA", name: "Departamento de Transporte de Valores e Centralização de Alarmes", shortName: "Valores e Alarmes", kind: "departamento", parentId: "ao", description: "Gestão dos serviços de transporte de valores e da central de alarmes." },
  { id: "tv", code: "TV", name: "Transporte de Valores", shortName: "Transporte de Valores", kind: "seccao", parentId: "tva", description: "Planeamento e controlo documental dos serviços de transporte de valores." },
  { id: "cal", code: "CAL", name: "Centralização de Alarmes", shortName: "Central de Alarmes", kind: "seccao", parentId: "tva", description: "Gestão documental das ligações e ocorrências da central de alarmes." },

  { id: "cenf", code: "CENF", name: "Departamento de Formação — CENFORSEG", shortName: "CENFORSEG", kind: "departamento", parentId: "ao", description: "Centro de formação em segurança: formação inicial, reciclagem e certificação de efectivos." },
  { id: "gie", code: "GIE", name: "Gestão e Instalação de Efectivos", shortName: "Gestão de Efectivos", kind: "seccao", parentId: "cenf", description: "Afectação, instalação e rotação de efectivos nos postos." },
  { id: "apf", code: "APF", name: "Apoio à Formação", shortName: "Apoio à Formação", kind: "seccao", parentId: "cenf", description: "Logística formativa, salas, materiais e registos de formação." },
];

export const ORGANIZATION_SEED: OrganizationalUnit[] = units.map((u, i) => ({
  ...u,
  headId: null,
  active: true,
  order: u.order ?? i,
}));
