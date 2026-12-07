# Arquitectura frontend

## Tecnologias

| Área | Biblioteca |
| --- | --- |
| Framework | Next.js 15 (App Router), React 19, TypeScript estrito |
| Estilos | Tailwind CSS v4 (tokens em `src/styles/globals.css`), tema claro e escuro (`next-themes`) |
| Componentes base | Radix UI (diálogos, menus, separadores, tooltips, popovers, interruptores) |
| Animação | Motion |
| Ícones | Lucide |
| Gráficos | Recharts (paleta categórica validada para daltonismo e contraste) |
| Tabelas | TanStack Table |
| Estado | Zustand + Immer |
| Formulários | React Hook Form + Zod |
| Fluxos visuais | React Flow (`@xyflow/react`) |
| Editor de texto | TipTap |
| Notificações | Sonner |
| QR | qrcode.react |
| Testes | Vitest + Testing Library (unitários), Playwright (fumo) |

## Estrutura de pastas

```
src/
  app/
    (auth)/login/            Ecrã de entrada e selecção de perfil
    (dashboard)/             Todas as páginas autenticadas (AppShell)
      <módulo>/page.tsx      Página; quando usa useSearchParams, um *-view.tsx cliente envolto em <Suspense>
      <módulo>/layout.tsx    Metadados (título) para páginas cliente
    not-found.tsx, error.tsx Páginas de erro
  components/
    ui/                      Primitivas (Button, Card, Dialog/Sheet, Input, Menu, Tabs…)
    common/                  Componentes partilhados (DataTable, MetricCard, ChartCard, filtros, badges, avatar…)
    charts/                  Gráficos Recharts reutilizáveis
    layout/                  AppShell, Sidebar, Topbar, paleta de comandos, alternador de utilizador, painel de chamadasda
    dashboard/               Painéis por perfil e widgets
    documents/               Papel A4, diálogos de tramitação, editor de modelos
    protocol/                Formulário de registo e comprovativo
    workflow/                Editor visual de fluxos
    organization/            Diálogos de unidades e funcionários
    editor/                  Editor TipTap
  config/                    Marca, perfis, rótulos, tipos documentais, navegação
  hooks/                     useAccess, useCurrentUser, useVisible*, useLookups
  lib/
    permissions/             Motor de permissões (simulado)
    metrics/                 Cálculo de indicadores
    org.ts                   Utilitários de hierarquia organizacional
    utils/                   Datas (Africa/Luanda), formatação (Kz), exportação/impressão
    validation/              Esquemas Zod
  mocks/                     Geração determinística dos dados fictícios
  services/
    contracts/               Interfaces dos serviços (contratos para o futuro backend)
    mock/                    Implementações Mock* que alteram o estado em memória
    index.ts                 Registo de serviços (ponto único de substituição)
  stores/
    data-store.ts            Estado global em memória (reposto ao recarregar)
    session-store.ts         Perfil activo (apenas o identificador, em sessionStorage)
  types/                     Modelo de domínio
```

## Fluxo de dados

1. `createSeed(now)` gera, de forma determinística, toda a semente (100 funcionários, 250 documentos, 80 processos, 60 correspondências, 25 contratos, 12 reuniões, 8 fluxos, 15 modelos, 100 registos de auditoria, notificações e tarefas).
2. `useData` (Zustand + Immer) guarda a semente em memória. **Não há `localStorage` nem IndexedDB para dados empresariais.**
3. As páginas **lêem** através de hooks (`useVisibleDocuments`, `useVisibleProcesses`…), que já aplicam o motor de permissões.
4. As páginas **escrevem** exclusivamente através de `services.*` (`services.documents.create`, `services.approvals.decide`…). Cada serviço actualiza o estado via `mutate()`, gera histórico, notificações, itens de caixa de entrada e registos de auditoria simulados.
5. Os indicadores (`lib/metrics`) são calculados a partir do estado actual, pelo que qualquer acção se reflecte de imediato nos painéis.
6. "Repor dados iniciais" chama `useData.getState().reset()`.

## Convenções

- Páginas cliente (`"use client"`) não exportam `metadata`; os títulos vêm de um `layout.tsx` do segmento.
- Páginas que usam `useSearchParams` delegam num componente `*-view.tsx` envolto em `<Suspense>`.
- Filtros relevantes são sincronizados com o URL (`useUrlFilters`), permitindo que os cartões do painel abram listas já filtradas (ex.: `/documentos?filtro=atrasados`).
- Toda a interface está em português de Angola; datas DD/MM/AAAA, 24 horas, fuso Africa/Luanda, moeda Kz.
- Impressão: `printArea()` imprime apenas o elemento `[data-print-root]`.
