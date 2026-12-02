# Fluxos documentais

> Os circuitos descritos são **exemplos provisórios** para demonstração. Não constituem procedimentos oficiais da ALFA 5 e devem ser validados com as áreas responsáveis. Todos podem ser alterados no editor visual (*Fluxos de Trabalho*).

## Ciclo de vida de um documento

```
Rascunho → Registado → Em análise → A aguardar parecer → A aguardar aprovação → A aguardar assinatura → Aprovado → Concluído → Arquivado
                                   ↘ Devolvido (correcção) ↗          ↘ Rejeitado
```

- **Criação** em 5 etapas: tipo/modelo → dados gerais → classificação (prioridade, confidencialidade, prazo, responsável) → conteúdo e anexos → revisão. A referência provisória segue `{UNIDADE}/{TIPO}/{ANO}/{SEQ}` (configurável).
- **Acções**: encaminhar, pedir parecer, emitir parecer (favorável/desfavorável/com reservas), pedir aprovação, aprovar, aprovar com observações, devolver, rejeitar (justificação obrigatória nas três últimas), emitir despacho, assinar (simulado), nova versão, anexos, comentários, concluir, arquivar, duplicar, favorito, descarregar (documento de demonstração).
- Cada acção gera histórico, notificação, item na caixa de entrada do destinatário e registo de auditoria simulado.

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
