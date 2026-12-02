# ALFA 5 | SIGD

**Sistema Integrado de Gestão Documental e Tramitação Electrónica de Processos**
ALFA 5, S.A. — Segurança Industrial e Patrimonial · *Segurança na informação. Eficiência na gestão.*
Protótipo desenvolvido pela **VIRALIZA**.

> **Protótipo funcional de alta fidelidade, exclusivamente frontend.**
> Não existe backend, base de dados, autenticação real, envio de e-mails, IA real nem assinaturas digitais válidas.
> Todos os dados são **fictícios**, vivem **apenas em memória** e são repostos ao recarregar a página.
> As permissões, a auditoria e as assinaturas são **simulações** — a segurança real será aplicada no servidor numa fase posterior.

---

## Arranque rápido

Requisitos: Node.js 20 ou superior (testado com Node 22) e npm.

```bash
npm install
```

```bash
npm run dev
```

Abrir <http://localhost:3000> e escolher um perfil de demonstração no ecrã de entrada (não é necessária palavra-passe real).

Compilação de produção:

```bash
npm run build && npm start
```

### Scripts

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Compilação de produção |
| `npm start` | Servir a compilação de produção |
| `npm run lint` | ESLint |
| `npm run typecheck` | Verificação de tipos TypeScript |
| `npm test` | Testes unitários (Vitest) |
| `npm run test:e2e` | Teste de fumo de ponta a ponta (Playwright; requer a aplicação a correr) |
| `npm run validate` | Tipos + lint + testes + compilação |

## Logótipo oficial

O logótipo **não foi incluído** no pedido inicial. A aplicação procura automaticamente o ficheiro oficial em:

```
public/branding/alfa5-logo.webp   (também aceita .png, .svg, .jpg)
public/branding/alfa5-simbolo.webp (opcional, para a barra lateral recolhida)
```

Enquanto o ficheiro não existir, é apresentada uma **marca provisória** (texto "ALFA 5"), claramente identificada. O logótipo nunca é redesenhado nem gerado. Depois de colocar o ficheiro, reinicie o servidor (ou volte a compilar).

## Perfis de demonstração

| Conta | Perfil | O que demonstra |
| --- | --- | --- |
| PCA | Presidente do Conselho de Administração | Painel executivo, aprovações finais, despachos |
| Administradora AF | Administração e Finanças | Pelouro AF, aprovações, documentos salariais |
| Administrador AO | Área Operativa | Pelouro operativo |
| Administrador Independente | Consulta não executiva | Indicadores globais, leitura |
| Chefe de RH | Chefe de Departamento | Gestão documental do departamento |
| Chefe Operativo | Chefe de Departamento | Validação de requisições |
| Chefe de Secção — Compras | Chefe de Secção | Procedimentos de compras |
| Secretariado | Secretariado | Protocolo, correspondência, agenda |
| Funcionário — Área Mineira / Comercial | Funcionário | Requisições, controlo de acesso |
| Auditor Interno | Auditor | Auditoria e conformidade (leitura) |
| Administrador de Sistema | Administração técnica | Utilizadores e configurações, **sem acesso a conteúdo confidencial** |

O selector **"Demonstração"** na barra superior permite alternar de perfil a qualquer momento. O menu do utilizador inclui **Reiniciar demonstração** (repõe os dados iniciais, com confirmação) e a **Demonstração guiada**.

## Módulos

Visão geral por perfil · Minha área · Caixa de entrada · Notificações · Documentos (assistente em 5 etapas, editor, versões, pareceres, aprovações, assinatura simulada) · Modelos · Favoritos · Protocolo electrónico (entrada/saída, comprovativo com QR) · Correspondências · Arquivo digital · Processos (tabela, Kanban, cronograma) · Editor visual de fluxos · Aprovações e despachos · Tarefas (Kanban) · Calendário · Contratos · Reuniões e actas · Comunicação interna · Organograma interactivo · Departamentos · Funcionários · Produtividade · Relatórios (impressão, PDF via impressão, CSV) · Auditoria · Configurações (utilizadores, perfis, matriz de permissões, estrutura, fluxos, modelos) · ALFA Assistente (simulado, baseado em regras sobre os dados autorizados).

## Documentação

- [Arquitectura frontend](docs/ARQUITECTURA-FRONTEND.md)
- [Guia de demonstração](docs/GUIA-DE-DEMONSTRACAO.md) — os 8 cenários para apresentação ao cliente
- [Design system](docs/DESIGN-SYSTEM.md)
- [Integração futura com backend](docs/INTEGRACAO-FUTURA-BACKEND.md)
- [Permissões e perfis](docs/PERMISSOES-E-PERFIS.md)
- [Fluxos documentais](docs/FLUXOS-DOCUMENTAIS.md)
- [Testes e validação](docs/TESTES-E-VALIDACAO.md)

## Limitações conhecidas

- Sem persistência: recarregar a página repõe os dados (por desenho). Apenas o perfil activo é mantido em `sessionStorage`.
- Controlo de acesso, auditoria e assinaturas são simulados no navegador e **não oferecem segurança real**.
- Ficheiros carregados não são enviados para nenhum servidor; descargas geram documentos de demonstração.
- O "PDF" de relatórios utiliza a impressão do navegador ("Guardar como PDF").
- Os circuitos de tramitação e o organograma são exemplos provisórios a validar com a ALFA 5; não constituem procedimentos oficiais.
- Os indicadores de produtividade são apoio à gestão e não constituem avaliação de desempenho.
- Os campos de data nativos seguem o idioma do navegador; a aplicação apresenta todas as datas em DD/MM/AAAA.
