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

## Correspondência e protocolo

Registo de entrada/saída → número **PROTO/ENT** ou **PROTO/SAI** → comprovativo com QR → distribuição à unidade e responsável → confirmação de recepção → tratamento → resposta (ligada à original) → arquivo.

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
