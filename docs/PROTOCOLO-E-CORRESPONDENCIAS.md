# Protocolo e Correspondências

Módulo único (`/protocolo-correspondencias`) que substitui os antigos «Protocolo» e «Correspondências». Cada comunicação é **uma única entidade** (`Registry`) com **um único histórico**, associada a **um único documento** (`Document.registryId`). Não existem dois documentos independentes para a mesma comunicação.

## Naturezas e numeração

| Natureza | Direcção | Código da referência | Numeração de protocolo |
| --- | --- | --- | --- |
| Protocolo de entrada | Entrada | `SEC/PE/AAAA/NNNNNN` | `PROTO/ENT/AAAA/NNNNNN` |
| Correspondência recebida | Entrada | `COR/ENT/AAAA/NNNNNN` | `PROTO/ENT/AAAA/NNNNNN` |
| Protocolo de saída | Saída | `SEC/PS/AAAA/NNNNNN` | `PROTO/SAI/AAAA/NNNNNN` |
| Correspondência expedida | Saída | `COR/SAI/AAAA/NNNNNN` | `PROTO/SAI/AAAA/NNNNNN` |

A numeração de protocolo é sequencial e cronológica por direcção.

## Separadores e pesquisa

*Todos os Registos · Entradas · Saídas · Correspondências Recebidas · Correspondências Expedidas · Pendentes de Encaminhamento · Concluídos*, com contadores actualizados em tempo real. A pesquisa abrange número de protocolo, referência, assunto, remetente, destinatário, entidade, referência externa, departamento, tipo, datas, estado e natureza. Filtros por departamento, tipo, estado e data.

## Estados

`pendente_encaminhamento` → `registado` → `em_tratamento` → `aguarda_resposta` → `respondido` / `expedido` → `concluido` → `arquivado`.

## Novo Registo (apenas Secretário autorizado)

Assistente em 3 passos:

1. **Natureza** do registo.
2. **Dados**: assunto, remetente, destinatário, entidade, tipo, referência externa, data, prioridade, confidencialidade, canal, departamento responsável, responsável, prazo, resumo, observações, ficheiro principal e anexos (ficheiros mantidos apenas na sessão do navegador).
3. **Confirmação**, com opção de encaminhamento imediato ao departamento.

Após o registo: comprovativo imprimível, abertura do documento associado e acesso ao registo. Uma saída pode ser registada em resposta a uma entrada (`?resposta=<id>`): a entrada passa a «Respondido».

## Quem faz o quê

| Acção | Quem |
| --- | --- |
| Registar, encaminhar, actualizar dados administrativos, marcar «a aguardar resposta», registar expedição, concluir, arquivar | Secretário autorizado |
| Confirmar a recepção | Responsável designado |
| Consultar | Responsável, registador, envolvidos no documento, Secretariado (até ao nível 3), PCA e Auditoria; restantes perfis segundo o âmbito hierárquico e a confidencialidade |
| Conversar com o responsável | Qualquer utilizador com acesso ao registo |

Todas as regras são aplicadas também no serviço (`src/services/mock/registry.ts`): a interface esconde as acções e o serviço recusa-as com `PermissionError`, registando o acesso negado na auditoria.

## Rotas antigas

`next.config.ts` redirecciona: `/protocolo` → separador Entradas; `/protocolo/entrada` e `/protocolo/saida` → `/protocolo-correspondencias/novo`; `/correspondencias` → módulo; `/correspondencias/recebidas` e `/expedidas` → separadores correspondentes; `/correspondencias/:id` → `/protocolo-correspondencias/:id`.
