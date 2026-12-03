# ALFA 5 — Gestão Documental

**Plataforma de Gestão Documental**
ALFA 5, S.A. — Segurança Industrial e Patrimonial · *Segurança na informação. Eficiência na gestão.*
Desenvolvido pela **VIRALIZA**.

> **Aplicação exclusivamente frontend (fase actual).**
> Não existe backend, base de dados, autenticação real, envio de e-mails nem serviços de assinatura digital certificada.
> Todos os dados são **fictícios**, vivem **apenas em memória** e são repostos ao recarregar a página.
> As permissões e a auditoria são aplicadas no navegador; a segurança real será aplicada no servidor numa fase posterior.
> As assinaturas são **imagens** apostas pelo próprio signatário — **sem validade jurídica**.

---

## Arranque rápido

Requisitos: Node.js 20 ou superior (testado com Node 22) e npm.

```bash
npm install
```

```bash
npm run dev
```

Abrir <http://localhost:3000> e seleccionar um utilizador no ecrã de entrada (não é necessária palavra-passe real).

Compilação de produção:

```bash
npm run build && npm start
```

Em produção, `npm start` escuta em `127.0.0.1` e na porta `PORT` (por omissão 3003). Para escutar em todas as interfaces durante testes locais, usar `npm run start:local` (porta 3000).

## Publicação no VPS

Publicação com PM2 (`ecosystem.config.cjs`, processo `alfa5-demo`) atrás do Apache do cPanel/WHM, com SSL por AutoSSL, protecção de acesso por autenticação HTTP e sem indexação: ver [docs/DEPLOY-VPS.md](docs/DEPLOY-VPS.md). Variáveis de execução em [`.env.example`](.env.example) (sem credenciais).

### Scripts

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Compilação de produção |
| `npm start` | Servir a compilação de produção em `127.0.0.1:${PORT:-3003}` |
| `npm run start:local` | Servir a compilação de produção em todas as interfaces (porta 3000) |
| `npm run lint` | ESLint |
| `npm run typecheck` | Verificação de tipos TypeScript |
| `npm test` | Testes unitários (Vitest) |
| `npm run test:e2e` | Teste de ponta a ponta (Playwright; requer a aplicação a correr) |
| `npm run validate` | Tipos + lint + testes + compilação |

## Identidade visual

- Logótipo oficial original em `public/branding/alfa5-logo.jpg`, apresentado sempre através do componente `<Alfa5Logo />` (`src/components/common/brand.tsx`), sem redesenho nem deformação.
- Símbolo isolado (recorte do original) em `public/branding/alfa5-simbolo.png`, usado na barra lateral recolhida e como ícone do separador (`src/app/icon.png`, `src/app/apple-icon.png`).
- Cores institucionais: `#168B55` (principal), `#43A263` (secundária), `#103B2B` (escura), `#F5F7F6` (fundo), `#E2E8E4` (contornos), `#17251E` (texto).

## Navegação simplificada

| Grupo | Entradas |
| --- | --- |
| Área de trabalho | Visão Geral · Caixa de Entrada · Meus Documentos |
| Gestão documental | Documentos · Protocolo · Correspondências · Processos · Aprovações e Despachos · Arquivo Digital |
| Organização | Organograma · Departamentos · Funcionários |
| Administração | Relatórios · Configurações |

- Botão destacado **+ Novo Documento** no topo da barra lateral.
- Contadores apenas quando existem pendências.
- O menu adapta-se ao perfil: o Administrador de Sistema não vê a gestão documental.
- Funcionalidades secundárias (contratos, reuniões, actas, comunicação interna, calendário, tarefas, editor de fluxos, assistente, produtividade, auditoria, notificações, favoritos e modelos) **mantêm o código e as rotas**, mas saíram do menu principal: estão integradas nos tipos de documento, nas Configurações, nos Relatórios, no sino de notificações e em «Meus Documentos». Ver `SECONDARY_ROUTES` em `src/config/navigation.ts`.

## Utilizadores de teste

Em **Alternar utilizador** (barra superior) é possível mudar de perfil a qualquer momento.

| Conta | Perfil |
| --- | --- |
| PCA | Presidente do Conselho de Administração |
| Administradora AF | Administração e Finanças |
| Administrador AO | Área Operativa |
| Administrador Independente | Consulta não executiva |
| Chefe de RH / Operativo | Chefe de Departamento |
| Chefe de Secção — Compras | Chefe de Secção |
| Secretariado | Protocolo e correspondência |
| Funcionário — Área Mineira / Comercial | Funcionário |
| Auditor Interno | Auditoria (leitura) |
| Administrador de Sistema | Utilizadores e configurações, **sem acesso a conteúdo confidencial** |

A reposição dos dados iniciais está em **Configurações → Área técnica → Repor dados iniciais**.

## Assinaturas

Resumo (detalhe em [docs/ASSINATURAS.md](docs/ASSINATURAS.md)):

1. Cada utilizador regista a sua assinatura em **Meu Perfil → Minha Assinatura** (desenhar com rato, toque ou caneta, ou carregar PNG/JPEG/WEBP com recorte, redimensionamento e remoção automática de margens).
2. A imagem fica **apenas na memória do navegador** (sem base de dados, `localStorage`, IndexedDB ou serviços externos) e só pode ser utilizada pelo próprio.
3. Em **Aprovar e Assinar**, o signatário revê os dados, escolhe a assinatura registada (ou desenha/carrega uma nova), posiciona-a na pré-visualização e confirma expressamente.
4. Circuitos com vários signatários (Elaborado / Verificado / Aprovado / Autorizado por) seguem por ordem; um documento que exige assinatura não pode ser concluído sem ela.
5. A versão assinada fica bloqueada; alterações criam nova versão, que exige nova aprovação e nova assinatura.

## Documentação

- [Arquitectura frontend](docs/ARQUITECTURA-FRONTEND.md)
- [Publicação no VPS](docs/DEPLOY-VPS.md)
- [Assinaturas](docs/ASSINATURAS.md)
- [Fluxos documentais e estados](docs/FLUXOS-DOCUMENTAIS.md)
- [Guia de apresentação](docs/GUIA-DE-DEMONSTRACAO.md)
- [Design system](docs/DESIGN-SYSTEM.md)
- [Integração futura com backend](docs/INTEGRACAO-FUTURA-BACKEND.md)
- [Permissões e perfis](docs/PERMISSOES-E-PERFIS.md)
- [Testes e validação](docs/TESTES-E-VALIDACAO.md)

## Limitações conhecidas

- Sem persistência: recarregar a página repõe os dados (por desenho). Apenas o utilizador activo é mantido em `sessionStorage`.
- Controlo de acesso, auditoria e assinaturas são aplicados no navegador e **não oferecem segurança real**.
- As assinaturas são imagens sem certificado digital e **sem validade jurídica**; as assinaturas dos dados iniciais são traços fictícios gerados automaticamente.
- Ficheiros carregados não são enviados para nenhum servidor.
- O "PDF" de relatórios utiliza a impressão do navegador ("Guardar como PDF").
- Os circuitos de tramitação e o organograma são exemplos a validar com a ALFA 5.
- Os campos de data nativos seguem o idioma do navegador; a aplicação apresenta todas as datas em DD/MM/AAAA.
