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
| `src/mocks/seed/seed.test.ts` | Volumes da semente, determinismo, integridade referencial |
| `src/lib/permissions/permissions.test.ts` | Âmbito por perfil, Administrador de Sistema sem conteúdo confidencial, documentos salariais restritos, edição/eliminação, regras de rotas, desempenho só na hierarquia |
| `src/lib/metrics/metrics.test.ts` | Taxa de cumprimento, KPIs executivos, contratos a vencer, carga de trabalho, produtividade individual |
| `src/lib/utils/utils.test.ts` | Datas DD/MM/AAAA no fuso de Luanda, 24 horas, Kwanza, estados de prazo, normalização, CSV |
| `src/services/services.test.ts` | Criação com referência sequencial, circuito de aprovação, devolução, assinatura, rascunhos, avanço de processo até ao fim, registo de correspondência com protocolo, protecção contra ciclos na estrutura, reposição dos dados iniciais |
| `src/services/signatures.test.ts` | Confirmação expressa obrigatória, proibição de usar a assinatura de outro utilizador, ordem dos signatários, circuito com vários signatários, bloqueio da versão assinada (sem edição, renomeação, anexos ou novos signatários), conclusão impedida sem assinatura, nova versão reinicia o circuito, registar/substituir/remover a assinatura pessoal |
| `src/lib/navigation.test.ts` | Menu simplificado por perfil, funcionalidades secundárias fora do menu (rotas mantidas), Administrador de Sistema sem gestão documental |

## Integração contínua

O workflow `.github/workflows/ci.yml` corre em cada Pull Request para `main` (e em cada push para `main`): `npm ci`, verificação de tipos, lint, testes unitários e compilação de produção.

## Teste de fumo (Playwright)

Com a aplicação a correr (`npm run dev` na porta 3000, ou `npm run build && npm start` em `127.0.0.1:3003`, indicando então `BASE_URL=http://127.0.0.1:3003`):

```bash
npm run test:e2e
```

Opcionalmente, indicar outro endereço com `BASE_URL=http://localhost:3000`. O script `scripts/e2e-smoke.mjs`:

- percorre 41 rotas com os perfis PCA, Chefe de RH, Funcionário e Administrador de Sistema em desktop (1440×900);
- percorre as rotas principais em portátil (1280×800), tablet (iPad) e telemóvel (iPhone 13);
- falha se houver erros de execução, páginas sem título, título do separador com texto proibido, scroll horizontal ou texto visível proibido («SIGD», «demonstração», «protótipo», «simulado»);
- verifica a identidade (logótipo original e subtítulo no login), a visão geral (saudação, indicadores, acções rápidas, documentos que necessitam de atenção) e o menu por perfil;
- regista uma assinatura em Meu Perfil desenhando na tela e substitui-a por um ficheiro PNG carregado;
- executa o fluxo «Aprovar e Assinar» (posicionar por arrasto, confirmação obrigatória, sucesso) e confirma que o signatário seguinte recebe a etapa «Assinar».

Requer o pacote `playwright` e o Chromium (`npm i -D playwright && npx playwright install chromium`).

## Validação manual recomendada

- Os cenários de [GUIA-DE-DEMONSTRACAO.md](GUIA-DE-DEMONSTRACAO.md) com cada perfil indicado.
- Registar a assinatura em Meu Perfil (desenhar e carregar) e assinar um documento com posição personalizada.
- Tema escuro (botão de lua na barra superior) e mobile (barra lateral em gaveta, tabelas com scroll horizontal).
- Teclado: Tab/Shift+Tab, Ctrl+K (pesquisa), Esc nos diálogos.
- Impressão de comprovativos, documentos e relatórios.
- «Configurações → Área técnica → Repor dados iniciais» repõe os dados; recarregar a página também.

## Fora de âmbito (fase actual)

Testes de segurança, carga e integração com backend não se aplicam: não existe servidor. Ver [INTEGRACAO-FUTURA-BACKEND.md](INTEGRACAO-FUTURA-BACKEND.md).
