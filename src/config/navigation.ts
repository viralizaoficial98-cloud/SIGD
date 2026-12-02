import {
  Archive, BarChart3, Bell, BookMarked, Building2, CalendarDays, CheckSquare, ClipboardList, FileSignature, FileStack, FileText, FolderKanban,
  GitBranch, Inbox, LayoutDashboard, LayoutTemplate, ListChecks, Mail, Megaphone, Network, ScrollText, Settings, ShieldCheck, Star, Stamp, TrendingUp,
  UserCog, Users, Workflow, type LucideIcon,
} from "lucide-react";

export type BadgeKey = "inbox" | "notifications" | "approvals" | "tasks" | "protocol" | "correspondence" | "processes" | "contracts";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  badge?: BadgeKey;
  children?: { label: string; href: string }[];
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const NAVIGATION: NavGroup[] = [
  {
    label: "Área de trabalho",
    items: [
      { label: "Visão Geral", href: "/dashboard", icon: LayoutDashboard },
      { label: "Minha Área de Trabalho", href: "/minha-area", icon: ClipboardList },
      { label: "Caixa de Entrada", href: "/caixa-de-entrada", icon: Inbox, badge: "inbox" },
      { label: "Notificações", href: "/notificacoes", icon: Bell, badge: "notifications" },
    ],
  },
  {
    label: "Gestão documental",
    items: [
      { label: "Documentos", href: "/documentos", icon: FileText, children: [{ label: "Todos os documentos", href: "/documentos" }, { label: "Novo documento", href: "/documentos/novo" }] },
      { label: "Protocolo Electrónico", href: "/protocolo", icon: Stamp, badge: "protocol", children: [{ label: "Livro de protocolo", href: "/protocolo" }, { label: "Registar entrada", href: "/protocolo/entrada" }, { label: "Registar saída", href: "/protocolo/saida" }] },
      { label: "Correspondências", href: "/correspondencias", icon: Mail, badge: "correspondence", children: [{ label: "Todas", href: "/correspondencias" }, { label: "Recebidas", href: "/correspondencias/recebidas" }, { label: "Expedidas", href: "/correspondencias/expedidas" }] },
      { label: "Arquivo Digital", href: "/arquivo", icon: Archive },
      { label: "Modelos de Documentos", href: "/documentos/modelos", icon: LayoutTemplate },
      { label: "Favoritos", href: "/documentos/favoritos", icon: Star },
    ],
  },
  {
    label: "Processos e actividades",
    items: [
      { label: "Processos", href: "/processos", icon: FolderKanban, badge: "processes", children: [{ label: "Todos os processos", href: "/processos" }, { label: "Iniciar processo", href: "/processos/novo" }] },
      { label: "Fluxos de Trabalho", href: "/processos/workflows", icon: Workflow },
      { label: "Aprovações e Despachos", href: "/aprovacoes", icon: CheckSquare, badge: "approvals", children: [{ label: "Aprovações", href: "/aprovacoes" }, { label: "Despachos", href: "/despachos" }] },
      { label: "Tarefas", href: "/tarefas", icon: ListChecks, badge: "tasks" },
      { label: "Calendário", href: "/calendario", icon: CalendarDays },
    ],
  },
  {
    label: "Gestão institucional",
    items: [
      { label: "Contratos", href: "/contratos", icon: FileSignature, badge: "contracts" },
      { label: "Reuniões e Actas", href: "/reunioes", icon: BookMarked, children: [{ label: "Reuniões", href: "/reunioes" }, { label: "Actas", href: "/actas" }] },
      { label: "Comunicação Interna", href: "/comunicacao", icon: Megaphone },
      { label: "Organograma", href: "/organograma", icon: Network },
      { label: "Departamentos", href: "/departamentos", icon: Building2 },
      { label: "Funcionários", href: "/funcionarios", icon: Users },
    ],
  },
  {
    label: "Monitorização",
    items: [
      { label: "Produtividade", href: "/produtividade", icon: TrendingUp },
      { label: "Relatórios", href: "/relatorios", icon: BarChart3 },
      { label: "Auditoria", href: "/auditoria", icon: ShieldCheck },
    ],
  },
  {
    label: "Administração",
    items: [
      { label: "Utilizadores", href: "/configuracoes/utilizadores", icon: UserCog },
      { label: "Perfis e Permissões", href: "/configuracoes/perfis", icon: FileStack },
      { label: "Configurações", href: "/configuracoes", icon: Settings },
    ],
  },
];

/** Nomes legíveis para os breadcrumbs. */
export const ROUTE_LABELS: Record<string, string> = {
  dashboard: "Visão Geral",
  "minha-area": "Minha Área de Trabalho",
  "caixa-de-entrada": "Caixa de Entrada",
  notificacoes: "Notificações",
  documentos: "Documentos",
  novo: "Novo",
  modelos: "Modelos",
  favoritos: "Favoritos",
  protocolo: "Protocolo Electrónico",
  entrada: "Entrada",
  saida: "Saída",
  correspondencias: "Correspondências",
  recebidas: "Recebidas",
  expedidas: "Expedidas",
  processos: "Processos",
  workflows: "Fluxos de Trabalho",
  aprovacoes: "Aprovações",
  despachos: "Despachos",
  tarefas: "Tarefas",
  calendario: "Calendário",
  contratos: "Contratos",
  reunioes: "Reuniões",
  actas: "Actas",
  comunicacao: "Comunicação Interna",
  arquivo: "Arquivo Digital",
  organograma: "Organograma",
  departamentos: "Departamentos",
  funcionarios: "Funcionários",
  produtividade: "Produtividade",
  relatorios: "Relatórios",
  auditoria: "Auditoria",
  configuracoes: "Configurações",
  utilizadores: "Utilizadores",
  perfis: "Perfis",
  permissoes: "Permissões",
  "acesso-negado": "Acesso negado",
};

export const ICON_FOR_GROUP: Record<string, LucideIcon> = { Network, GitBranch, ScrollText };
