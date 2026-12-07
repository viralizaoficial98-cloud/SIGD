import {
  Archive, BarChart3, FolderOpen, Bell, BookMarked, Building2, CalendarDays, CheckSquare, ClipboardList, FileSignature, FileText, FolderKanban,
  Inbox, LayoutDashboard, LayoutTemplate, ListChecks, Megaphone, MessageSquareText, Network, ScrollText, Settings, ShieldCheck, Star, Stamp, TrendingUp,
  Users, Workflow, type LucideIcon,
} from "lucide-react";
import type { RoleId } from "@/types";

export type BadgeKey = "inbox" | "notifications" | "approvals" | "tasks" | "registry" | "messages" | "processes" | "contracts";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  badge?: BadgeKey;
  /** Perfis para os quais a entrada não é apresentada no menu. */
  hideFor?: RoleId[];
  children?: { label: string; href: string }[];
}

export interface NavGroup {
  label: string;
  /** Designação alternativa do grupo para determinados perfis. */
  labelFor?: Partial<Record<RoleId, string>>;
  items: NavItem[];
  /** Perfis para os quais o grupo não é apresentado. */
  hideFor?: RoleId[];
}

/* Navegação principal simplificada. As funcionalidades secundárias (contratos,
   reuniões, actas, comunicação interna, calendário, tarefas, editor de fluxos,
   assistente, produtividade, auditoria, notificações, favoritos e modelos)
   mantêm as suas rotas e código, mas não figuram no menu principal: estão
   integradas noutros pontos (criação de documentos, processos, configurações,
   relatórios, sino de notificações). Ver SECONDARY_ROUTES. */
export const NAVIGATION: NavGroup[] = [
  {
    label: "Área de trabalho",
    labelFor: { pca: "Área executiva" },
    items: [
      { label: "Visão Geral", href: "/dashboard", icon: LayoutDashboard },
      { label: "Caixa de Entrada", href: "/caixa-de-entrada", icon: Inbox, badge: "inbox" },
      { label: "Meus Documentos", href: "/meus-documentos", icon: FolderOpen, hideFor: ["pca"] },
    ],
  },
  {
    label: "Gestão documental",
    items: [
      { label: "Documentos", href: "/documentos", icon: FileText },
      { label: "Protocolo e Correspondências", href: "/protocolo-correspondencias", icon: Stamp, badge: "registry" },
      { label: "Processos", href: "/processos", icon: FolderKanban, badge: "processes" },
      { label: "Aprovações e Despachos", href: "/aprovacoes", icon: CheckSquare, badge: "approvals", children: [{ label: "Aprovações", href: "/aprovacoes" }, { label: "Despachos", href: "/despachos" }] },
      { label: "Arquivo Digital", href: "/arquivo", icon: Archive },
    ],
  },
  {
    label: "Organização",
    items: [
      { label: "Organograma", href: "/organograma", icon: Network },
      { label: "Departamentos", href: "/departamentos", icon: Building2 },
      { label: "Funcionários", href: "/funcionarios", icon: Users },
    ],
  },
  {
    label: "Comunicação",
    items: [
      { label: "Mensagens", href: "/mensagens", icon: MessageSquareText, badge: "messages" },
    ],
  },
  {
    label: "Supervisão",
    items: [
      { label: "Relatórios", href: "/relatorios", icon: BarChart3 },
    ],
  },
  {
    label: "Administração",
    items: [
      { label: "Configurações", href: "/configuracoes", icon: Settings },
    ],
  },
];

/** Rotas mantidas fora do menu principal (acessíveis a partir de outros módulos). */
export const SECONDARY_ROUTES: { label: string; href: string; icon: LucideIcon; integratedIn: string }[] = [
  { label: "Contratos", href: "/contratos", icon: FileSignature, integratedIn: "Tipo de documento «Contrato»" },
  { label: "Reuniões", href: "/reunioes", icon: BookMarked, integratedIn: "Tipo de documento «Acta»" },
  { label: "Actas", href: "/actas", icon: ScrollText, integratedIn: "Tipo de documento «Acta»" },
  { label: "Comunicação Interna", href: "/comunicacao", icon: Megaphone, integratedIn: "Tipo de documento «Circular»" },
  { label: "Calendário", href: "/calendario", icon: CalendarDays, integratedIn: "Prazos nos documentos" },
  { label: "Tarefas", href: "/tarefas", icon: ListChecks, integratedIn: "Detalhe do processo" },
  { label: "Fluxos de Aprovação", href: "/processos/workflows", icon: Workflow, integratedIn: "Configurações" },
  { label: "Produtividade", href: "/produtividade", icon: TrendingUp, integratedIn: "Relatórios" },
  { label: "Auditoria", href: "/auditoria", icon: ShieldCheck, integratedIn: "Configurações e histórico do documento" },
  { label: "Notificações", href: "/notificacoes", icon: Bell, integratedIn: "Sino de notificações" },
  { label: "Favoritos", href: "/documentos/favoritos", icon: Star, integratedIn: "Meus Documentos" },
  { label: "Modelos", href: "/documentos/modelos", icon: LayoutTemplate, integratedIn: "Novo Documento" },
  { label: "Minha Área de Trabalho", href: "/minha-area", icon: ClipboardList, integratedIn: "Visão Geral" },
];

/** Nomes legíveis para os breadcrumbs. */
export const ROUTE_LABELS: Record<string, string> = {
  dashboard: "Visão Geral",
  "minha-area": "Minha Área de Trabalho",
  "meus-documentos": "Meus Documentos",
  "meu-perfil": "Meu Perfil",
  "caixa-de-entrada": "Caixa de Entrada",
  notificacoes: "Notificações",
  documentos: "Documentos",
  novo: "Novo",
  modelos: "Modelos",
  favoritos: "Favoritos",
  "protocolo-correspondencias": "Protocolo e Correspondências",
  mensagens: "Mensagens",
  processos: "Processos",
  workflows: "Fluxos de Aprovação",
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


