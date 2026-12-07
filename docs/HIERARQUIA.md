# Hierarquia organizacional

A estrutura abaixo é a de referência da ALFA 5, S.A. e está definida em `src/mocks/departments/organization.ts`. A plataforma **não** altera a estrutura organizacional. Não existe nenhum perfil hierarquicamente superior ao PCA: a administração da plataforma é uma delegação técnica, sem autoridade de decisão.

```
Presidência do Conselho de Administração (PCA)
├── Secretariado
├── Gabinete de Apoio Técnico (GAT)
│   ├── Assuntos Jurídicos
│   ├── Auditoria Interna
│   ├── Higiene, Segurança e Saúde no Trabalho
│   └── Tecnologias de Informação
├── Administradores Independentes
├── Administração e Finanças (Administrador AF)
│   ├── Departamento de Contabilidade e Finanças (Contabilidade · Finanças · Planeamento)
│   ├── Departamento de Recursos Humanos (Avaliação e Processamento Salarial · Gestão de Pessoal · Políticas, Acção Social e Formação)
│   ├── Departamento de Património e Serviços Gerais (Serviços Gerais e Património · Compras de Bens e Serviços)
│   └── Departamento Comercial (Facturação e Cobranças · Marketing e Vendas)
└── Administração da Área Operativa (Administrador AO)
    ├── Departamento Operativo e Asseguramento Técnico (Área Mineira · Área Luanda · SCOP – Central · Logística e Transporte)
    ├── Departamento de Transporte de Valores e Centralização de Alarmes (Transporte de Valores · Centralização de Alarmes)
    └── Departamento de Formação — CENFORSEG (Gestão e Instalação de Efectivos · Apoio à Formação)
```

## Níveis e circuito

| Nível | Quem | Papel no circuito documental |
| --- | --- | --- |
| 1 | PCA | Decisão final, aprovação, assinatura e despacho. Não cria, não regista, não configura. |
| 2 | Administradores executivos (AF e AO) | Verificação, parecer, aprovação no pelouro e encaminhamento à Presidência. |
| 2 | Administradores independentes | Acompanhamento e consulta, sem decisão executiva. |
| 3 | Secretariado e GAT | Apoio à Presidência. Registo oficial e administração da plataforma **apenas por delegação** (ver [SECRETARIADO-E-ADMINISTRACAO.md](SECRETARIADO-E-ADMINISTRACAO.md)). |
| 3 | Chefes de departamento | Análise técnica, elaboração, pareceres, aprovação departamental e resposta a esclarecimentos. |
| 4 | Chefes de secção | Tratamento técnico na secção e encaminhamento à chefia. |
| 5 | Técnicos / funcionários | Elaboração e tratamento dos documentos atribuídos. |

O âmbito de consulta segue a hierarquia: cada perfil vê a sua unidade e as unidades subordinadas, com os limites de confidencialidade definidos em [PERMISSOES-E-PERFIS.md](PERMISSOES-E-PERFIS.md).
