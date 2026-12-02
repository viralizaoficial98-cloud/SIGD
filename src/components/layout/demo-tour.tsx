"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Archive, ArrowLeft, ArrowRight, CheckSquare, FilePlus2, FolderKanban, LayoutDashboard, Network, Sparkles, Stamp, TrendingUp, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { cn } from "@/lib/utils/cn";
import { useData } from "@/stores/data-store";
import { useSession } from "@/stores/session-store";

interface Step { title: string; text: string; href: string; userId?: string; icon: LucideIcon; bullets: string[]; assistant?: boolean }

export const TOUR_STEPS: Step[] = [
  { title: "Dashboard executivo", text: "Visão consolidada da actividade documental da ALFA 5, calculada em tempo real a partir dos dados.", href: "/dashboard", userId: "u-pca", icon: LayoutDashboard, bullets: ["Indicadores clicáveis com filtros", "Gráficos de evolução e eficiência", "Aprovações pendentes do PCA"] },
  { title: "Organograma interactivo", text: "Estrutura orgânica completa com zoom, pesquisa e painel de indicadores por unidade.", href: "/organograma", icon: Network, bullets: ["Expandir e recolher níveis", "Painel lateral por departamento", "Vistas: organograma, lista e grelha"] },
  { title: "Criação de documentos", text: "Assistente em 5 etapas com editor de texto, modelo institucional, anexos e referência automática.", href: "/documentos/novo", icon: FilePlus2, bullets: ["Classificação e confidencialidade", "Editor com tabelas e listas", "Pré-visualização com o logótipo"] },
  { title: "Protocolo electrónico", text: "Registo de entradas e saídas com número de protocolo, código QR e comprovativo imprimível.", href: "/protocolo", userId: "u-secretariado", icon: Stamp, bullets: ["Numeração PROTO/ENT e PROTO/SAI", "Distribuição às unidades", "Comprovativo de demonstração"] },
  { title: "Tramitação de processos", text: "Percurso visual de cada processo, com etapas, responsáveis, prazos e decisões.", href: "/processos", icon: FolderKanban, bullets: ["Tabela, Kanban e timeline", "Avanço, devolução e rejeição", "Histórico completo"] },
  { title: "Aprovações e despachos", text: "Central de decisão com justificação obrigatória, despacho institucional e assinatura simulada.", href: "/aprovacoes", userId: "u-pca", icon: CheckSquare, bullets: ["Aprovar, devolver ou rejeitar", "Despacho com cargo e data", "Actualização imediata dos indicadores"] },
  { title: "Produtividade documental", text: "Indicadores de apoio à gestão por administração, departamento e funcionário.", href: "/produtividade", userId: "u-pca", icon: TrendingUp, bullets: ["Comparação entre departamentos", "Carga e complexidade", "Não constitui avaliação de desempenho"] },
  { title: "Arquivo digital", text: "Explorador por ano, administração e departamento, com prazos de conservação e versões.", href: "/arquivo", icon: Archive, bullets: ["Navegação por pastas", "Acesso restrito assinalado", "Pré-visualização e descarga"] },
  { title: "ALFA Assistente", text: "Assistente documental de demonstração que responde com base nos dados autorizados.", href: "/dashboard", icon: Sparkles, bullets: ["Contratos a vencer", "Processos atrasados", "Respeita as permissões"], assistant: true },
];

export function DemoTour() {
  const open = useSession((s) => s.tourOpen);
  const setOpen = useSession((s) => s.setTourOpen);
  const switchUser = useSession((s) => s.switchUser);
  const setAssistantOpen = useSession((s) => s.setAssistantOpen);
  const users = useData((s) => s.users);
  const router = useRouter();
  const [i, setI] = React.useState(0);
  const step = TOUR_STEPS[i];
  const go = () => {
    if (step.userId && users.some((u) => u.id === step.userId)) switchUser(step.userId);
    router.push(step.href);
    setOpen(false);
    if (step.assistant) setTimeout(() => setAssistantOpen(true), 350);
  };
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent size="lg" aria-describedby={undefined}>
        <div className="grid md:grid-cols-[230px_1fr]">
          <aside className="hidden border-r border-border bg-muted/40 p-4 md:block">
            <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Demonstração guiada</p>
            <ol className="space-y-0.5">
              {TOUR_STEPS.map((s, k) => (
                <li key={s.title}>
                  <button onClick={() => setI(k)} className={cn("flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[13px] transition", k === i ? "bg-card font-medium text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}>
                    <span className={cn("grid size-5 place-items-center rounded-full text-[10px] font-semibold", k <= i ? "bg-primary text-white" : "bg-border text-muted-foreground")}>{k + 1}</span>
                    {s.title}
                  </button>
                </li>
              ))}
            </ol>
          </aside>
          <div className="flex min-h-[380px] flex-col p-6">
            <AnimatePresence mode="wait">
              <motion.div key={i} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.22 }} className="flex-1">
                <div className="mb-4 grid size-12 place-items-center rounded-2xl bg-brand-800 text-brand-200 shadow-card"><step.icon className="size-6" /></div>
                <p className="text-xs font-medium text-primary">Passo {i + 1} de {TOUR_STEPS.length}</p>
                <h2 className="mt-1 text-xl font-semibold tracking-tight">{step.title}</h2>
                <p className="mt-2 text-sm text-muted-foreground">{step.text}</p>
                <ul className="mt-4 space-y-2">
                  {step.bullets.map((b) => <li key={b} className="flex items-center gap-2 text-sm"><span className="size-1.5 rounded-full bg-primary" />{b}</li>)}
                </ul>
                {step.userId && <p className="mt-4 rounded-lg bg-accent/60 px-3 py-2 text-xs text-accent-foreground">Este passo alterna automaticamente para o perfil adequado.</p>}
              </motion.div>
            </AnimatePresence>
            <div className="mt-6 flex items-center justify-between gap-2">
              <Button variant="ghost" onClick={() => setI((x) => Math.max(0, x - 1))} disabled={i === 0}><ArrowLeft /> Anterior</Button>
              <div className="flex gap-2">
                <Button variant="outline" onClick={go}>Abrir módulo</Button>
                {i < TOUR_STEPS.length - 1 ? <Button onClick={() => setI(i + 1)}>Seguinte <ArrowRight /></Button> : <Button onClick={() => { setOpen(false); setI(0); }}>Concluir</Button>}
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
