# Pedidos de esclarecimento

Mecanismo formal para obter informação adicional antes de decidir, distinto da conversa (que é informal e nunca aprova).

## Ciclo

1. **Pedido** — quem tem `esclarecimentos.solicitar` (PCA, administradores, chefias) usa «Solicitar Esclarecimento» no documento, na caixa de entrada ou em Aprovações. Indica o destinatário (por omissão, o responsável ou o autor), a questão e o prazo.
2. O documento passa ao estado **Aguarda Esclarecimento**. O estado anterior é guardado. Enquanto aguarda, **não é possível aprovar nem assinar** (bloqueio na interface e nos serviços). O item do requerente passa a «A aguardar resposta».
3. **Resposta** — apenas o destinatário indicado (com `esclarecimentos.responder`) responde, no documento ou na caixa de entrada.
4. O documento **retoma o estado anterior**; o requerente recebe a resposta na caixa de entrada e por notificação; a decisão prossegue no circuito formal.
5. O requerente pode **retirar o pedido**; o documento retoma igualmente o estado anterior.

Tudo fica no histórico do documento e na auditoria. Implementação: `MockClarificationService` (`src/services/mock/messages.ts`) e `src/components/documents/clarification-dialogs.tsx`.

## Na semente

O documento «Pedido de reforço orçamental para manutenção da frota» aguarda o esclarecimento pedido pelo PCA ao Chefe de Contabilidade e Finanças.
