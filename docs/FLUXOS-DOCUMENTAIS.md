# Fluxos documentais

> Os circuitos descritos são **exemplos provisórios**. Não constituem procedimentos oficiais da ALFA 5 e devem ser validados com as áreas responsáveis. Todos podem ser alterados no editor visual (*Fluxos de Aprovação*).

## Ciclo de vida de um documento

Etapas apresentadas no detalhe do documento:

```
Recebido → Em análise → Parecer → Aprovação → Assinatura → Encaminhamento / Arquivo
```

| Estado | Cor |
| --- | --- |
| Rascunho | Cinzento |
| Recebido | Azul-claro |
| Aguarda esclarecimento | Laranja-claro |
| Em análise | Azul |
| Aguarda aprovação | Âmbar |
| Aguarda assinatura | Roxo |
| Devolvido | Laranja |
| Aprovado | Verde-claro |
| Assinado | Verde institucional |
| Rejeitado | Vermelho |
| Concluído | Verde |
| Arquivado | Cinzento-escuro |

- **Criação simplificada** (*+ Novo Documento*): tipo, assunto, destinatário, conteúdo, anexos, prioridade e prazo. Os restantes campos (aprovador, responsável, unidade, confidencialidade, categoria, palavras-chave, processo, signatários) estão em «Opções avançadas». Autor, departamento, cargo, data e referência provisória (`{UNIDADE}/{TIPO}/{ANO}/{SEQ}`) são preenchidos automaticamente. Acções: Guardar rascunho, Pré-visualizar, Enviar documento.
- **Acção principal contextual**: Assinar, Aprovar, Emitir parecer ou Enviar, conforme a etapa e o utilizador. A barra mostra apenas as acções permitidas (Encaminhar, Aprovar, Assinar, Imprimir, Descarregar, Arquivar); as restantes (Aprovar com observações, Emitir Despacho, Solicitar Parecer, Devolver, Rejeitar, Definir signatários, Nova versão, …) estão em «Mais».
- Devolver e rejeitar exigem justificação.
- Um documento que exige assinatura não pode ser concluído sem ela (ver [ASSINATURAS.md](ASSINATURAS.md)).
- Cada acção gera histórico, notificação, item na caixa de entrada do destinatário e registo de auditoria.

## Circuito institucional completo

```
Entidade externa
   │  ofício
   ▼
Secretário autorizado ── regista (PROTO/ENT) e encaminha ──► Chefe de Departamento
                                                              │ confirma recepção, elabora proposta
                                                              ▼
                                                   Administrador (AF/AO) ── parecer / verificação
                                                              │ submete à Presidência
                                                              ▼
                                                             PCA ── esclarecimento (opcional) ──► responsável
                                                              │ aprova e assina · emite despacho
                                                              ▼
Secretário autorizado ── formaliza o despacho, regista a saída (PROTO/SAI) em resposta e expede
                         a entrada passa a «Respondido» · o documento assinado fica bloqueado
```

Cada passo gera histórico (no registo e no documento associado), item na caixa de entrada do destinatário, notificação e registo de auditoria. A conversa contextual pode acompanhar qualquer passo, mas **nunca** substitui uma decisão.

### Circuitos de referência na semente (`src/mocks/seed/flows.ts`)

| Circuito | Situação inicial | Como experimentar |
| --- | --- | --- |
| A. Concessão Mineira Norte | Registo `cor-fluxo-a` encaminhado ao Departamento Operativo; proposta do Chefe com parecer do Administrador AO a aguardar aprovação e assinatura do PCA | Entrar como PCA → Caixa de Entrada → «Proposta de reforço…» → Aprovar e Assinar; depois, como Secretária Executiva, formalizar o despacho e registar a resposta |
| B. Entidade Reguladora | Concluído: entrada respondida, ofício assinado pelo PCA, despacho formalizado, saída expedida em resposta | Protocolo e Correspondências → registo `cor-fluxo-b` |
| C. Reforço orçamental | PCA pediu esclarecimento ao Chefe de Finanças; documento em «Aguarda Esclarecimento» | Entrar como Chefe de Finanças → Caixa de Entrada → Responder Esclarecimento |
| D. Formação CENFORSEG | Despacho do PCA a aguardar formalização | Entrar como Secretário → Caixa de Entrada ou Despachos → Formalizar |
| E1. Ronda nocturna | Técnico Operativo → Chefe do Departamento Operativo (aprovação pendente) | Entrar como Chefe — Operativo |
| E2. Plano de acolhimento | Chefe de RH → Administradora AF, aprovado e assinado, sem intervenção do PCA | Documentos → «Plano de acolhimento…» |
| E3. Proposta Centro Logístico | Técnica Comercial → Chefe Comercial → parecer jurídico pendente | Entrar como Chefe Comercial ou consultar o documento |
| E4. Reconciliação bancária | Técnico Financeiro (Funcionário da entrada rápida) → Chefe do Departamento de Finanças, aprovação pendente | Entrar como Chefe do Departamento de Finanças → Caixa de Entrada |

Os circuitos E não chegam ao PCA: a decisão cabe ao departamento ou ao pelouro.

## Protocolo e Correspondências

Ver [PROTOCOLO-E-CORRESPONDENCIAS.md](PROTOCOLO-E-CORRESPONDENCIAS.md).

## Processos (8 fluxos de exemplo)

| Fluxo | Área | Resumo |
| --- | --- | --- |
| Solicitação de compras | Aquisição de bens e serviços | Requisição → validação do chefe → Compras → parecer financeiro → condição de valor (> 5 000 000 Kz) → Administração ou PCA → execução da compra → arquivamento |
| Contratação de pessoal | Recursos Humanos | Pedido → Gestão de Pessoal → pareceres paralelos (RH e orçamental) → Administração AF → assinatura do contrato → arquivo do processo individual |
| Aprovação de contrato | Contratos | Minuta → revisão jurídica → validação financeira → Administração → PCA → assinatura → arquivo contratual |
| Aprovação de relatório operacional | Operações | Elaboração → validação da SCOP – Central → Chefe do Departamento Operativo → Administração AO → arquivamento |
| Solicitação de parecer jurídico | Jurídico | Pedido → distribuição pelo Gabinete → elaboração → homologação → comunicação ao requerente |
| Aprovação de correspondência | Secretariado | Registo em protocolo → distribuição → tratamento e parecer → Administração → resposta e conclusão → arquivamento |
| Tratamento de ocorrência operacional | Operações | Registo → análise operacional → pareceres paralelos (HSST e jurídico) → decisão da Administração AO → medidas correctivas → encerramento |
| Aprovação de despesas | Finanças | Pedido → cabimentação orçamental → validação contabilística → autorização da Administração AF → pagamento (simulado) → arquivo de comprovativos |

### Tipos de etapa

Início · Etapa (tratamento) · Parecer · Aprovação · Paralelo · Condição · Execução · Assinatura · Fim. As ligações podem ser normais, condicionais (com rótulo) ou de devolução.

### Regras no detalhe do processo

- Pode decidir a etapa o responsável actual, o PCA, ou a administração do pelouro da unidade da etapa.
- Avançar, devolver para correcção, rejeitar (com justificação), reenviar após correcção, arquivar.
- Prazos por etapa (SLA em dias); etapas fora do prazo são assinaladas.
- Vistas: tabela, Kanban por estado e cronograma.

## Editor visual

*Processos → Fluxos de Trabalho* (ou *Configurações → Fluxos*): seleccionar fluxo, adicionar etapas a partir da paleta, ligar, editar propriedades (nome, unidade, função responsável, SLA, condição), simular o percurso, validar (Início/Fim e ligações), guardar, activar/desactivar, copiar JSON, criar novo fluxo. As alterações vivem apenas em memória.

## Contratos, reuniões e tarefas

- **Contratos**: rascunho → revisão → aprovação → assinatura (simulada) → activo → renovação/expiração/encerramento, com alertas a 30 dias.
- **Reuniões**: agendamento → convocatória → realização → acta (editor) → aprovação → publicação → deliberações convertidas em tarefas.
- **Tarefas**: Por iniciar → Em execução → A aguardar terceiros → Em revisão → Concluído (Kanban com arrastar e largar).
