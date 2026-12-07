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

Em produção, `npm start` escuta em `127.0.0.1` e na porta `PORT` (por omissão 3015). Para escutar em todas as interfaces durante testes locais, usar `npm run start:local` (porta 3000).

## Publicação no VPS

Publicação com PM2 (`ecosystem.config.cjs`, processo `alfa5-demo`) atrás do Apache do cPanel/WHM, com SSL por AutoSSL, protecção de acesso por autenticação HTTP e sem indexação: ver [docs/DEPLOY-VPS.md](docs/DEPLOY-VPS.md). Variáveis de execução em [`.env.example`](.env.example) (sem credenciais).

### Scripts

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Compilação de produção |
| `npm start` | Servir a compilação de produção em `127.0.0.1:${PORT:-3015}` |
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

## Navegação por perfil

| Grupo | Entradas |
| --- | --- |
| Área de trabalho (PCA: «Área executiva») | Visão Geral · Caixa de Entrada · Meus Documentos (excepto PCA) |
| Gestão documental | Documentos · Protocolo e Correspondências · Processos · Aprovações e Despachos · Arquivo Digital |
| Organização | Organograma · Departamentos · Funcionários |
| Comunicação | Mensagens |
| Supervisão | Relatórios |
| Administração | Configurações (apenas com a delegação «Administração da plataforma») |

- **PCA:** perfil executivo — consulta, decide, aprova, assina e emite despachos. Não cria, não regista, não configura nem arquiva (bloqueado também nos serviços). Visão Geral mínima, sem excesso de gráficos.
- **+ Novo Documento** apenas para quem elabora ou regista documentos.
- **Caixa de Entrada:** cada item mostra título, referência, remetente e cargo, departamento de origem, tipo, data, prioridade, prazo, estado, processo e acção solicitada; o documento abre num painel lateral sem sair da caixa; itens de processo listam os documentos do processo.
- **Protocolo e Correspondências:** módulo único com registo pelo Secretário autorizado (ver [docs/PROTOCOLO-E-CORRESPONDENCIAS.md](docs/PROTOCOLO-E-CORRESPONDENCIAS.md)). As rotas antigas `/protocolo` e `/correspondencias` redireccionam.
- **Mensagens e chamadas:** conversas contextuais por documento, painel rápido e chamadas com estados locais, sem acesso à câmara ou microfone (ver [docs/COMUNICACAO-INTERNA.md](docs/COMUNICACAO-INTERNA.md)).
- **Esclarecimentos:** pedido formal que coloca o documento em «Aguarda Esclarecimento» (ver [docs/ESCLARECIMENTOS.md](docs/ESCLARECIMENTOS.md)).
- Funcionalidades secundárias (contratos, reuniões, actas, comunicação interna, calendário, tarefas, editor de fluxos, produtividade, auditoria, notificações, favoritos e modelos) mantêm o código e as rotas fora do menu principal (`SECONDARY_ROUTES` em `src/config/navigation.ts`).

## Entrada e utilizadores de teste

O ecrã de entrada apresenta directamente **cinco utilizadores**, por ordem hierárquica: seleccionar um deles preenche o e-mail e **Entrar** abre a respectiva área de trabalho (duplo clique entra de imediato). A lista é definida em `QUICK_ACCESS` (`src/config/roles.ts`).

| N.º | Utilizador | Pessoa (fictícia) |
| --- | --- | --- |
| 01 | Presidente do Conselho de Administração (PCA) | Augusto Manuel Fernandes |
| 02 | Secretário — **Secretário autorizado** e **Administração da plataforma** | Teresa Kiala Domingos, Secretária Executiva |
| 03 | Administrador de Administração e Finanças | Isabel Cristina Sambo |
| 04 | Chefe do Departamento de Finanças | Manuel Kiluange Dias |
| 05 | Funcionário | Carlos Santos Kussumua, Técnico Financeiro (Secção de Finanças) |

Os cinco permitem percorrer um circuito completo, do nível operacional ao PCA, no Departamento de Contabilidade e Finanças. Os restantes utilizadores (outros administradores, chefes de departamento, GAT, auditoria e funcionários) **continuam a existir** e estão disponíveis em **Alternar utilizador → Outros utilizadores** (barra superior), que apresenta primeiro os mesmos cinco. A alternância mantém os dados em memória e limpa a conversa seleccionada do utilizador anterior.

Os circuitos de referência (completo até ao PCA, concluído, esclarecimento, despacho por formalizar e circuitos departamentais) estão descritos em [docs/FLUXOS-DOCUMENTAIS.md](docs/FLUXOS-DOCUMENTAIS.md).

A reposição dos dados iniciais está em **Configurações → Área técnica → Repor dados iniciais**.

## Assinaturas

Resumo (detalhe em [docs/ASSINATURAS.md](docs/ASSINATURAS.md)):

1. Cada utilizador regista a sua assinatura em **Meu Perfil → Minha Assinatura** (desenhar com rato, toque ou caneta, ou carregar PNG/JPEG/WEBP com recorte, redimensionamento e remoção automática de margens).
2. A imagem fica **apenas na memória do navegador** (sem base de dados, `localStorage`, IndexedDB ou serviços externos) e só pode ser utilizada pelo próprio.
3. Em **Aprovar e Assinar**, o signatário revê os dados, escolhe a assinatura registada (ou desenha/carrega uma nova), posiciona-a na pré-visualização e confirma expressamente.
4. Circuitos com vários signatários (Elaborado / Verificado / Aprovado / Autorizado por) seguem por ordem; um documento que exige assinatura não pode ser concluído sem ela.
5. A versão assinada fica bloqueada; alterações criam nova versão, que exige nova aprovação e nova assinatura.

## Documentação

- [Hierarquia organizacional](docs/HIERARQUIA.md)
- [Permissões e perfis (matriz centralizada)](docs/PERMISSOES-E-PERFIS.md)
- [Matriz de responsabilidades](docs/MATRIZ-DE-RESPONSABILIDADES.md)
- [Secretariado, GAT e administração da plataforma](docs/SECRETARIADO-E-ADMINISTRACAO.md)
- [Protocolo e Correspondências](docs/PROTOCOLO-E-CORRESPONDENCIAS.md)
- [Fluxos documentais e circuitos de referência](docs/FLUXOS-DOCUMENTAIS.md)
- [Comunicação interna: mensagens e chamadas](docs/COMUNICACAO-INTERNA.md)
- [Pedidos de esclarecimento](docs/ESCLARECIMENTOS.md)
- [Assinaturas](docs/ASSINATURAS.md)
- [Testes e validação](docs/TESTES-E-VALIDACAO.md)
- [Publicação no VPS](docs/DEPLOY-VPS.md)
- [Guia de apresentação](docs/GUIA-DE-APRESENTACAO.md)
- [Arquitectura frontend](docs/ARQUITECTURA-FRONTEND.md)
- [Design system](docs/DESIGN-SYSTEM.md)
- [Integração futura com backend](docs/INTEGRACAO-FUTURA-BACKEND.md)

## Limitações conhecidas

- Sem persistência: recarregar a página repõe os dados (por desenho). Apenas o utilizador activo é mantido em `sessionStorage`.
- Controlo de acesso, auditoria e assinaturas são aplicados no navegador e **não oferecem segurança real**.
- As assinaturas são imagens sem certificado digital e **sem validade jurídica**; as assinaturas dos dados iniciais são traços fictícios gerados automaticamente.
- Ficheiros carregados não são enviados para nenhum servidor.
- O "PDF" de relatórios utiliza a impressão do navegador ("Guardar como PDF").
- Os circuitos de tramitação são exemplos a validar com a ALFA 5; a hierarquia segue a estrutura de referência.
- As chamadas são locais (sem áudio nem vídeo reais) e a disponibilidade é indicativa.
- Os campos de data nativos seguem o idioma do navegador; a aplicação apresenta todas as datas em DD/MM/AAAA.
