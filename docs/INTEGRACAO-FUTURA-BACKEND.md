# Integração futura com backend

O protótipo foi estruturado para que a passagem a produção substitua a camada de dados **sem reescrever as páginas**.

## Ponto de substituição

`src/services/index.ts` regista um objecto `services` que implementa as interfaces de `src/services/contracts`:

```ts
export const services: ServiceRegistry = {
  documents: new MockDocumentService(),
  approvals: new MockApprovalService(),
  // …
};
```

Para integrar, criar implementações `Api*` (ex.: `ApiDocumentService`) que chamem a API REST/GraphQL e respeitem os mesmos contratos. As páginas usam apenas `services.*` para escrita.

## Leitura de dados

Hoje as páginas lêem o estado em memória (`useData`) através de hooks (`useVisibleDocuments`…). Na integração:

1. Substituir os hooks por consultas com cache (ex.: TanStack Query) que chamem endpoints já filtrados pelo servidor.
2. Manter a mesma forma dos tipos (`src/types`) ou adaptar com mapeadores.
3. Paginação, pesquisa e filtros passam para o servidor (os parâmetros já estão no URL).

## Segurança (obrigatória no servidor)

O motor `src/lib/permissions` serve apenas para **simular a experiência**. Em produção:

- **Autenticação** real (SSO/Active Directory/OIDC), sessões seguras, MFA para perfis administrativos.
- **Autorização** aplicada no servidor em cada pedido (perfil + âmbito hierárquico + nível de confidencialidade + categorias restritas, ex.: processamento salarial). O frontend nunca deve receber dados não autorizados.
- **Segregação de funções**: a administração da plataforma (delegação do GAT) gere contas mas não acede a conteúdo confidencial nem confere poderes de aprovação.
- **Auditoria** gerada no servidor, imutável (append-only), com carimbo temporal fiável e retenção definida. O registo actual vive no navegador e não tem valor probatório.
- **Assinaturas** com certificados qualificados e validação; as assinaturas actuais são imagens sem validade jurídica.
- **Ficheiros**: armazenamento seguro, antivírus, cifra em repouso, URLs temporários, controlo de versões.
- **Notificações e e-mail** por serviço próprio; actualmente nada é enviado.

## Endpoints sugeridos (indicativos)

| Recurso | Operações |
| --- | --- |
| `/documentos` | listar, criar, obter, actualizar, versões, anexos, encaminhar, parecer, pedir aprovação, assinar, concluir, arquivar |
| `/aprovacoes` | listar pendentes, decidir, reencaminhar |
| `/despachos` | emitir, listar |
| `/processos` | iniciar, avançar, devolver, rejeitar, reenviar, arquivar |
| `/fluxos` | listar, guardar, activar/desactivar |
| `/correspondencias`, `/protocolos` | registar, distribuir, confirmar recepção, responder |
| `/contratos` | registar, rever, aprovar, assinar, renovar, encerrar |
| `/reunioes` | agendar, convocar, acta, deliberações |
| `/tarefas`, `/comunicados`, `/notificacoes` | CRUD e marcação de leitura |
| `/unidades`, `/funcionarios`, `/utilizadores`, `/perfis` | gestão organizacional e de acessos |
| `/auditoria` | consulta filtrada (só leitura) |
| `/relatorios` | geração no servidor (PDF/CSV) |

## Numeração

As referências (`{UNIDADE}/{TIPO}/{ANO}/{SEQ}`) e os números de protocolo devem ser atribuídos pelo servidor de forma transaccional, para evitar duplicações.

## Mensagens e chamadas

`MessageService` e `CallService` (`src/services/contracts.ts`) mantêm conversas e estados de chamada apenas em memória. Numa fase posterior:

- mensagens entregues por WebSocket/SSE a partir do servidor, com persistência e controlo de acesso por documento/processo;
- chamadas de voz e vídeo com WebRTC, sinalização própria e servidor TURN institucional; o acesso à câmara e ao microfone só será pedido quando existirem chamadas reais;
- presença calculada no servidor.
