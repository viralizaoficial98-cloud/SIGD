# Permissões e perfis

> As regras são aplicadas no navegador (`src/config/roles.ts`, `src/lib/permissions`) e **também nos serviços** (`src/services/mock/*`, através de `assertCan`). Esconder um botão nunca é a única protecção: o serviço recusa a operação com `PermissionError` e regista o acesso negado na auditoria. Em produção, as mesmas regras serão aplicadas no servidor.

## Matriz centralizada

Permissões efectivas = permissões do **perfil** ∪ permissões das **delegações** atribuídas ao utilizador (`effectivePermissions`). A matriz é a única fonte das regras aplicadas a menus, páginas, botões, formulários, serviços, rotas e acções.

| Permissão | PCA | Administrador AF | Administrador AO | Adm. Independente | Chefe de Departamento | Chefe de Secção | Secretariado | Auditor | Apoio Técnico | Técnico | Deleg.: Secretário autorizado | Deleg.: Administração da plataforma |
| --- | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: |
| Consultar (`documentos.consultar`) | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● |  |  |
| Elaborar conteúdo (`documentos.elaborar`) |  |  |  |  | ● | ● | ● |  | ● | ● |  |  |
| Registar administrativamente (`documentos.registar`) |  |  |  |  |  |  |  |  |  |  | ● |  |
| Encaminhar (`documentos.encaminhar`) | ● | ● | ● |  | ● | ● | ● |  |  | ● | ● |  |
| Registar protocolo (`protocolo.registar`) |  |  |  |  |  |  |  |  |  |  | ● |  |
| Registar correspondência (`correspondencias.registar`) |  |  |  |  |  |  |  |  |  |  | ● |  |
| Consultar (`processos.consultar`) | ● | ● | ● | ● | ● | ● | ● | ● |  | ● |  |  |
| Iniciar (`processos.iniciar`) |  |  |  |  | ● | ● |  |  |  | ● |  |  |
| Administrar (`processos.administrar`) |  |  |  |  |  |  |  |  |  |  | ● |  |
| Decidir aprovações (`aprovacoes.decidir`) | ● | ● | ● |  | ● | ● |  |  |  |  |  |  |
| Aplicar assinatura (`assinaturas.aplicar`) | ● | ● | ● |  | ● | ● |  |  |  |  |  |  |
| Emitir despacho (`despachos.emitir`) | ● | ● | ● |  |  |  |  |  |  |  |  |  |
| Formalizar despacho (`despachos.formalizar`) |  |  |  |  |  |  |  |  |  |  | ● |  |
| Solicitar esclarecimento (`esclarecimentos.solicitar`) | ● | ● | ● | ● | ● | ● |  |  |  |  |  |  |
| Responder a esclarecimento (`esclarecimentos.responder`) |  | ● | ● | ● | ● | ● | ● | ● | ● | ● |  |  |
| Mensagens (`mensagens.comunicar`) | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● |  |  |
| Chamadas (`chamadas.iniciar`) | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● |  |  |
| Consultar arquivo (`arquivo.consultar`) | ● | ● | ● | ● | ● | ● | ● | ● |  | ● |  |  |
| Administrar arquivo (`arquivo.administrar`) |  |  |  |  |  |  |  |  |  |  | ● |  |
| Consultar funcionários (`funcionarios.consultar`) | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● |  |  |
| Cadastrar funcionários (`funcionarios.cadastrar`) |  |  |  |  |  |  |  |  |  |  |  | ● |
| Gerir estrutura (`departamentos.administrar`) |  |  |  |  |  |  |  |  |  |  |  | ● |
| Gerir utilizadores (`utilizadores.administrar`) |  |  |  |  |  |  |  |  |  |  |  | ● |
| Gerir permissões (`permissoes.administrar`) |  |  |  |  |  |  |  |  |  |  |  | ● |
| Configurar fluxos (`fluxos.configurar`) |  |  |  |  |  |  |  |  |  |  |  | ● |
| Gerir modelos (`modelos.administrar`) |  |  |  |  |  |  |  |  |  |  |  | ● |
| Configurações gerais (`configuracoes.administrar`) |  |  |  |  |  |  |  |  |  |  |  | ● |
| Relatórios (`relatorios.consultar`) | ● | ● | ● | ● | ● |  | ● | ● |  |  |  |  |
| Auditoria (`auditoria.consultar`) |  |  |  |  |  |  |  | ● |  |  |  | ● |

A matriz está também disponível na aplicação em *Configurações → Matriz de permissões* (com as colunas das delegações).

## Âmbito e confidencialidade

1. **Âmbito hierárquico** (`scopeUnitIds`): PCA, Auditor e Administrador Independente — toda a empresa; Administradores AF/AO — o pelouro; Chefe de Departamento e Técnico — o departamento; Chefe de Secção — a secção; Secretariado — Secretariado e Presidência; Apoio Técnico — sem conteúdo de negócio.
2. **Confidencialidade** (1 Público interno → 5 Estritamente confidencial): nível máximo por perfil.
3. O autor, o responsável e os intervenientes (aprovadores, destinatários de encaminhamentos, pedidos de parecer ou de esclarecimento) vêem sempre o documento.
4. **Processamento salarial**: restrito às chefias de RH, Administração AF, PCA e Auditor.

## Regras de negócio aplicadas nos serviços

| Regra | Onde |
| --- | --- |
| O PCA não cria, não regista, não configura, não administra, não edita documentos de outros e não arquiva | `documents.create/duplicate/update`, `registry.*`, `administration.*`, `documents.archive`, `processes.create` |
| Só o autor/responsável (ou a chefia do departamento) edita; documentos assinados ou bloqueados não são editáveis | `assertEditor` em `src/services/mock/documents.ts` |
| Só o aprovador designado decide a sua aprovação; nada se aprova ou assina enquanto aguarda esclarecimento | `approvals.decide`, `signatures.approveAndSign` |
| Ninguém assina em nome de outro | `signatures.approveAndSign` (dono da assinatura = utilizador actual) |
| Registo oficial apenas pelo Secretário autorizado; confirmação de recepção apenas pelo responsável | `src/services/mock/registry.ts` |
| Formalização de despachos apenas pelo Secretário autorizado | `approvals.formalizeDispatch` |
| Delegações só para utilizadores das unidades autorizadas; a administração da plataforma não confere aprovação | `administration.setUserDelegations` |
| Só o destinatário responde a um esclarecimento; só quem pediu o retira | `clarifications.answer/cancel` |
| Só o destinatário atende ou recusa uma chamada | `calls.accept/decline` |

## Perfis

| Perfil | Âmbito | Conf. máx. | Papel |
| --- | --- | --- | --- |
| PCA | Empresa | 5 | Decisão, aprovação, assinatura e despacho. Sem criação, registo nem configuração. |
| Administrador AF | Pelouro AF | 4 | Verificação, aprovação no pelouro e encaminhamento à Presidência |
| Administrador AO | Pelouro AO | 4 | Idem, área operativa |
| Administrador Independente | Empresa (leitura) | 3 | Acompanhamento não executivo |
| Chefe de Departamento | Departamento | 4 | Elaboração, pareceres, aprovação departamental, esclarecimentos |
| Chefe de Secção | Secção | 3 | Tratamento e encaminhamento |
| Secretariado | Secretariado/Presidência | 3 | Apoio administrativo; registo oficial **só com delegação** |
| Auditor Interno | Empresa (leitura) | 4 | Auditoria e conformidade |
| Apoio Técnico (GAT) | — | 1 | Apoio técnico; administração da plataforma **só com delegação** |
| Técnico / Funcionário | Departamento | 2 | Elaboração e tratamento |

Ver também [HIERARQUIA.md](HIERARQUIA.md), [SECRETARIADO-E-ADMINISTRACAO.md](SECRETARIADO-E-ADMINISTRACAO.md) e [MATRIZ-DE-RESPONSABILIDADES.md](MATRIZ-DE-RESPONSABILIDADES.md).
