# Design system

Interface institucional, sóbria e moderna, com verde como cor de marca. Não reproduz a interface de nenhum produto de referência.

## Cores (tokens em `src/styles/globals.css`)

| Token | Claro | Uso |
| --- | --- | --- |
| `--brand-500` / `--primary` | `#168B55` | Acções primárias, destaques |
| `--brand-800` / `--sidebar` | `#103B2B` | Barra lateral, cabeçalhos escuros |
| `--brand-50` / `--accent` | `#E8F5ED` | Fundos de selecção |
| `--success` | `#16A34A` | Estados concluídos |
| `--warning` | `#F59E0B` | Prazos próximos, alertas |
| `--danger` | `#DC2626` | Atrasos, rejeições, acesso negado |
| `--info` | `#0F766E` | Informação, avisos de simulação |

O tema escuro redefine os mesmos tokens em `.dark` (não é uma inversão automática). Todas as cores são usadas através de utilitários Tailwind (`bg-primary`, `text-muted-foreground`, `bg-warning-soft`…).

### Gráficos

Paleta categórica em ordem fixa (`--chart-1` … `--chart-6`), validada para separação em daltonismo e contraste em ambos os temas: verde, azul, ocre, violeta, laranja-queimado; `--chart-6` (cinzento) reservado a "Outros". As cores seguem a entidade, nunca a posição. Gráficos com mais de 7 categorias passam automaticamente a barras horizontais. Os estados (sucesso/aviso/perigo) nunca são usados como série.

## Tipografia

Geist Sans (interface) e Geist Mono (referências, códigos, números de protocolo). Tamanhos base de 13–14 px nas listas, 26 px nos indicadores, `tabular-nums` em valores.

## Componentes

- **Primitivas** (`components/ui`): Button (default, secondary, outline, ghost, destructive, link), Card, Dialog e Sheet, Input/Textarea/NativeSelect/Field, DropdownMenu, Tabs, Tooltip, Popover, Switch, Checkbox, Progress, Skeleton, Badge (tons neutral/brand/success/warning/danger/info/muted).
- **Comuns** (`components/common`): PageHeader, MetricCard (com tendência e ligação), ChartCard, DataTable (ordenação, paginação, estados vazio e de carregamento), FilterSelect/ClearFilters/ViewToggle, SearchInput com realce, StatusBadge/PriorityBadge/ConfidentialityBadge/DeadlineBadge, EmployeeAvatar/AvatarStack, ActivityTimeline, FileUploader, ConfirmDialog, EmptyState.
- **Documento** (`DocumentPaper`): pré-visualização A4 com logótipo, referência, carimbo de confidencialidade, marca de água "Demonstração", bloco de assinaturas com QR e a menção **"Assinatura simulada — sem validade jurídica."**

## Marca

`BrandLogo` usa o ficheiro oficial em `public/branding/` quando existe; caso contrário, apresenta uma marca provisória de texto, identificada como tal. Em superfícies escuras (`onDark`) o logótipo é colocado sobre fundo branco para preservar a legibilidade; em papel e recibos (`light`) mantém sempre as cores claras.

## Acessibilidade

Contraste AA nos textos, foco visível (`outline` com `--ring`), ligação "Saltar para o conteúdo", rótulos em todos os campos, `aria-label` em botões só com ícone, navegação por teclado (Radix), indicação de estado nunca apenas por cor (ícone + texto), tabelas com `scope` e `aria-sort`.

## Responsividade

Barra lateral recolhível no desktop e gaveta no mobile, grelhas que colapsam, tabelas com scroll horizontal controlado, diálogos em ecrã inteiro em telemóveis, organograma com arrastamento por toque.
