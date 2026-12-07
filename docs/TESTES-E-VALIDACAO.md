# Testes e validação

## Comandos

```bash
npm run typecheck
```

```bash
npm run lint
```

```bash
npm test
```

```bash
npm run build
```

Ou tudo de uma vez:

```bash
npm run validate
```

## Testes unitários (Vitest)

| Ficheiro | Cobertura |
| --- | --- |
| `src/mocks/seed/seed.test.ts` | Volumes da semente, determinismo, integridade referencial, um item activo por destinatário na caixa de entrada, circuitos de referência A–E coerentes, cinco utilizadores de entrada rápida (ordem, funcionário de Finanças, sem duplicados, restantes preservados) |
| `src/lib/permissions/permissions.test.ts` | Âmbito por perfil, Apoio Técnico sem conteúdo confidencial, documentos salariais restritos, edição/eliminação, regras de rotas, desempenho só na hierarquia |
| `src/lib/metrics/metrics.test.ts` | Taxa de cumprimento, KPIs executivos, contratos a vencer, carga de trabalho, produtividade individual |
| `src/lib/utils/utils.test.ts` | Datas DD/MM/AAAA no fuso de Luanda, 24 horas, Kwanza, estados de prazo, normalização, CSV |
| `src/services/services.test.ts` | Criação com referência sequencial, circuito de aprovação, devolução, assinatura, rascunhos, avanço de processo até ao fim, registo de correspondência com protocolo, protecção contra ciclos na estrutura, reposição dos dados iniciais |
| `src/services/signatures.test.ts` | Confirmação expressa obrigatória, proibição de usar a assinatura de outro utilizador, ordem dos signatários, circuito com vários signatários, bloqueio da versão assinada (sem edição, renomeação, anexos ou novos signatários), conclusão impedida sem assinatura, nova versão reinicia o circuito, registar/substituir/remover a assinatura pessoal |
| `src/lib/navigation.test.ts` | Menu exacto do PCA (sem Configurações nem Meus Documentos), funcionalidades secundárias fora do menu, Configurações apenas com a delegação de administração, todas as entradas visíveis acessíveis |
| `src/services/flows.test.ts` | PCA bloqueado nos serviços (criar, registar, delegar, arquivar, iniciar processos), aprovação e assinatura com bloqueio, ninguém assina por outro, registo só pelo Secretário autorizado e confirmação só pelo responsável, ciclo de esclarecimento, formalização de despachos, mensagens com resposta e leitura, estados de chamada, delegações |
| `src/config/ecosystem.test.ts` | Argumentos do PM2 sem duplicação (`127.0.0.1:3015`), substituição por variáveis de ambiente, porta inválida |

## Integração contínua

O workflow `.github/workflows/ci.yml` corre em cada Pull Request para `main` (e em cada push para `main`): `npm ci`, verificação de tipos, lint, testes unitários e compilação de produção.

## Testes de ponta a ponta (Playwright)

Com a compilação de produção a correr (`npm run build && npm start`, em `127.0.0.1:3015`):

```bash
npm run test:e2e
```

Outro endereço: `BASE_URL=http://localhost:3000 npm run test:e2e`. O script `scripts/e2e-smoke.mjs` executa os 20 cenários do pedido (os cenários encadeados partilham os dados em memória, trocando de utilizador pelo alternador):

| N.º | Cenário |
| --- | --- |
| 1 | Login com exactamente cinco utilizadores, selecção directa, entrada de cada um na sua área de trabalho e os mesmos cinco em «Alternar utilizador» |
| 2 | PCA sem acções de criação, registo ou configuração |
| 3 | Rotas administrativas bloqueadas ao PCA (acesso directo) |
| 4 | Abrir todos os documentos da caixa de entrada (sem ligações fictícias) |
| 5 | Documento ligado a processo aberto sem sair da caixa; «Consultar Processo» |
| 6 | Secretário autorizado regista correspondência |
| 7 | Outros perfis não registam |
| 8 | Encaminhamento ao departamento e recepção na caixa de entrada |
| 9–15 | Circuito chefe → administração → PCA, conversa contextual, pedido e resposta de esclarecimento, chamada (a chamar → em curso → terminada), aprovação e assinatura pelo PCA, documento bloqueado |
| 16 | Permissões do Secretariado e da administração da plataforma (delegações) |
| 17 | Menus, botões e rotas por perfil |
| 18 | Responsividade (portátil, tablet e telemóvel, sem scroll horizontal), incluindo o ecrã de entrada |
| 19 | Tema claro e escuro, incluindo o ecrã de entrada |
| 20 | Sem erros de consola, ligações quebradas ou texto proibido («SIGD», «demonstração», «protótipo», «simulação») |

Requer o pacote `playwright` e o Chromium (`npx playwright install chromium`).

## Validação manual recomendada

- Os cenários de [GUIA-DE-APRESENTACAO.md](GUIA-DE-APRESENTACAO.md) com cada perfil indicado.
- Registar a assinatura em Meu Perfil (desenhar e carregar) e assinar um documento com posição personalizada.
- Tema escuro (botão de lua na barra superior) e mobile (barra lateral em gaveta, tabelas com scroll horizontal).
- Teclado: Tab/Shift+Tab, Ctrl+K (pesquisa), Esc nos diálogos.
- Impressão de comprovativos, documentos e relatórios.
- «Configurações → Área técnica → Repor dados iniciais» repõe os dados; recarregar a página também.

## Fora de âmbito (fase actual)

Testes de segurança, carga e integração com backend não se aplicam: não existe servidor. Ver [INTEGRACAO-FUTURA-BACKEND.md](INTEGRACAO-FUTURA-BACKEND.md).
