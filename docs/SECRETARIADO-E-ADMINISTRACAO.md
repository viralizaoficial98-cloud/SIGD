# Secretariado, Gabinete de Apoio Técnico e administração da plataforma

O Secretariado e o Gabinete de Apoio Técnico (GAT) apoiam a Presidência. As competências de **registo oficial** e de **administração da plataforma** não decorrem automaticamente de pertencer a estas unidades: são **delegações** atribuídas a utilizadores concretos.

## Delegações

| Delegação | Quem pode receber | O que permite | O que não permite |
| --- | --- | --- | --- |
| **Secretário autorizado** | Utilizadores do Secretariado, GAT, Jurídico, Auditoria, HSST e TI | Registar protocolos e correspondências; digitalizar e carregar documentos; atribuir referências; encaminhar; formalizar despachos do PCA; acompanhar respostas; arquivo administrativo | Aprovar ou assinar em nome do PCA; alterar o conteúdo de documentos de outros autores |
| **Administração da plataforma** | As mesmas unidades | Utilizadores, perfis e permissões; funcionários, departamentos e cargos; fluxos, modelos e tipos documentais; numeração, arquivo e notificações; consulta da auditoria | Qualquer autoridade de aprovação, assinatura ou despacho; acesso a conteúdos confidenciais |

As delegações são definidas em `src/config/roles.ts` (`DELEGATIONS`, `DELEGATION_UNITS`) e somam-se às permissões do perfil (`effectivePermissions`). O serviço `setUserDelegations` recusa delegações a utilizadores fora das unidades autorizadas.

Na semente:

| Utilizador | Perfil | Delegações |
| --- | --- | --- |
| Teresa Kiala Domingos (Secretária Executiva — «Secretário» na entrada rápida) | Secretariado | Secretário autorizado · Administração da plataforma |
| Graça Muhongo Tavares (Assistente Administrativa) | Secretariado | — (consulta e apoio, sem registo) |
| Nelson Kapinga Lopes (Responsável de Tecnologias de Informação) | Apoio Técnico | Administração da plataforma |

As duas delegações continuam separadas: a Assistente Administrativa demonstra o perfil sem delegações e o Responsável de TI a administração da plataforma sem registo oficial. Nenhuma delas confere poderes de aprovação ou de assinatura.

## Atribuir ou retirar uma delegação

*Configurações → Utilizadores → Perfil e delegações* (requer a delegação «Administração da plataforma»). A alteração fica registada na auditoria e aplica-se de imediato a menus, páginas, botões, formulários e serviços.

## Painel do Secretariado e do GAT

A Visão Geral adapta-se às delegações:

- **Secretário autorizado:** correspondência recebida, pendentes de encaminhamento, a aguardar resposta, saídas por expedir, prontos para arquivo, processos a acompanhar e mensagens não lidas. Acções rápidas: *Novo Registo*, *Novo Documento Administrativo*, *Encaminhar Documentos*, *Consultar Pendências*.
- **Administração da plataforma:** utilizadores activos, unidades, utilizadores com delegações, acessos negados. Acções rápidas: *Gerir Utilizadores*, *Configurar Fluxos* (consoante as permissões).

## Formalização de despachos

Os despachos emitidos pelo PCA ficam «a aguardar formalização» e chegam à caixa de entrada dos secretários autorizados. Em *Aprovações e Despachos → Despachos*, o secretário formaliza o despacho; o destinatário é notificado e o histórico do documento regista a formalização (`services.approvals.formalizeDispatch`).
