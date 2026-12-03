"use client";
import * as React from "react";
import Link from "next/link";
import { CalendarDays, ChevronLeft, ChevronRight, FileSignature, FileText, FolderKanban, ListChecks, Plus, Users } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/menu";
import { useAccess } from "@/hooks/use-access";
import { useVisibleContracts, useVisibleDocuments, useVisibleMeetings, useVisibleProcesses } from "@/hooks/use-visible";
import { formatLongDate, formatTime } from "@/lib/utils/dates";
import { cn } from "@/lib/utils/cn";
import { useData } from "@/stores/data-store";

type Kind = "reuniao" | "tarefa" | "documento" | "contrato" | "processo";
interface Ev { id: string; kind: Kind; title: string; start: Date; end?: Date; href: string; allDay: boolean }

const KIND: Record<Kind, { label: string; cls: string; dot: string; icon: React.ReactNode }> = {
  reuniao: { label: "Reuniões", cls: "bg-brand-100 text-brand-800 border-brand-300 dark:bg-brand-900/50 dark:text-brand-100 dark:border-brand-700", dot: "bg-primary", icon: <Users /> },
  tarefa: { label: "Tarefas", cls: "bg-info-soft text-info border-info/30", dot: "bg-info", icon: <ListChecks /> },
  documento: { label: "Prazos de documentos", cls: "bg-warning-soft text-[#92400e] border-warning/40 dark:text-warning", dot: "bg-warning", icon: <FileText /> },
  processo: { label: "Prazos de processos", cls: "bg-[#f1ecfb] text-[#5b3fa0] border-[#7c5cbf]/30 dark:bg-[#2a2140] dark:text-[#c8b6f0]", dot: "bg-[#7c5cbf]", icon: <FolderKanban /> },
  contrato: { label: "Fim de contratos", cls: "bg-danger-soft text-danger border-danger/30", dot: "bg-danger", icon: <FileSignature /> },
};

const WEEKDAYS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();
const startOfWeek = (d: Date) => { const x = new Date(d); const wd = (x.getDay() + 6) % 7; x.setDate(x.getDate() - wd); x.setHours(0, 0, 0, 0); return x; };
const addD = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

export default function CalendarPage() {
  const ctx = useAccess()!;
  const meetings = useVisibleMeetings();
  const docs = useVisibleDocuments();
  const procs = useVisibleProcesses();
  const contracts = useVisibleContracts();
  const tasks = useData((s) => s.tasks);
  const me = ctx.employee.id;
  const [view, setView] = React.useState<"mes" | "semana" | "dia" | "agenda">("mes");
  const [cursor, setCursor] = React.useState(() => new Date());
  const [hidden, setHidden] = React.useState<Set<Kind>>(new Set());
  const today = new Date();

  const events = React.useMemo<Ev[]>(() => {
    const ev: Ev[] = [];
    meetings.filter((m) => m.status !== "cancelada").forEach((m) => ev.push({ id: m.id, kind: "reuniao", title: m.title, start: new Date(m.date), end: new Date(m.endDate), href: `/reunioes/${m.id}`, allDay: false }));
    tasks.filter((t) => (t.assigneeId === me || t.createdById === me) && t.status !== "concluido").forEach((t) => ev.push({ id: t.id, kind: "tarefa", title: t.title, start: new Date(t.deadline), href: `/tarefas?tarefa=${t.id}`, allDay: true }));
    docs.filter((d) => d.deadline && d.responsibleId === me && !["concluido", "arquivado", "aprovado", "assinado", "rejeitado"].includes(d.status)).forEach((d) => ev.push({ id: d.id, kind: "documento", title: `${d.reference} — ${d.title}`, start: new Date(d.deadline!), href: `/documentos/${d.id}`, allDay: true }));
    procs.filter((p) => !["concluido", "arquivado", "rejeitado"].includes(p.status) && (p.currentResponsibleId === me || p.createdById === me || ctx.role.id === "pca")).forEach((p) => ev.push({ id: p.id, kind: "processo", title: `${p.reference} — ${p.subject}`, start: new Date(p.deadline), href: `/processos/${p.id}`, allDay: true }));
    contracts.filter((c) => c.status === "activo").forEach((c) => ev.push({ id: c.id, kind: "contrato", title: `Fim: ${c.entity}`, start: new Date(c.endDate), href: `/contratos/${c.id}`, allDay: true }));
    return ev.filter((e) => !hidden.has(e.kind)).sort((a, b) => a.start.getTime() - b.start.getTime());
  }, [meetings, tasks, docs, procs, contracts, me, ctx.role.id, hidden]);

  const on = (d: Date) => events.filter((e) => sameDay(e.start, d));
  const move = (dir: number) => setCursor((c) => view === "mes" ? new Date(c.getFullYear(), c.getMonth() + dir, 1) : addD(c, dir * (view === "semana" ? 7 : view === "dia" ? 1 : 14)));
  const title = view === "mes" ? cursor.toLocaleDateString("pt-PT", { month: "long", year: "numeric" }) : view === "semana" ? `Semana de ${startOfWeek(cursor).toLocaleDateString("pt-PT", { day: "numeric", month: "long" })}` : view === "dia" ? formatLongDate(cursor) : "Próximos eventos";

  return (
    <div className="space-y-4">
      <PageHeader eyebrow="Processos e actividades" title="Calendário" description="Reuniões, prazos de documentos, processos, tarefas e contratos numa única agenda." actions={<Button asChild><Link href="/reunioes?nova=1"><Plus /> Agendar reunião</Link></Button>} />
      <Card className="flex flex-wrap items-center gap-2 p-3">
        <div className="flex items-center gap-1">
          <Button variant="outline" size="icon-sm" aria-label="Anterior" onClick={() => move(-1)}><ChevronLeft /></Button>
          <Button variant="outline" size="sm" onClick={() => setCursor(new Date())}>Hoje</Button>
          <Button variant="outline" size="icon-sm" aria-label="Seguinte" onClick={() => move(1)}><ChevronRight /></Button>
        </div>
        <h2 className="ml-1 text-[15px] font-semibold capitalize">{title}</h2>
        <div className="ml-auto">
          <Tabs value={view} onValueChange={(v) => setView(v as typeof view)}><TabsList><TabsTrigger value="dia">Dia</TabsTrigger><TabsTrigger value="semana">Semana</TabsTrigger><TabsTrigger value="mes">Mês</TabsTrigger><TabsTrigger value="agenda">Agenda</TabsTrigger></TabsList></Tabs>
        </div>
        <div className="flex w-full flex-wrap gap-1.5 pt-1">
          {(Object.keys(KIND) as Kind[]).map((k) => (
            <button key={k} onClick={() => setHidden((h) => { const n = new Set(h); if (n.has(k)) n.delete(k); else n.add(k); return n; })} className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition", hidden.has(k) ? "border-border text-muted-foreground opacity-60" : "border-border bg-card")}>
              <span className={cn("size-2 rounded-full", KIND[k].dot, hidden.has(k) && "opacity-30")} />{KIND[k].label}
            </button>
          ))}
        </div>
      </Card>

      {view === "mes" && (() => {
        const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
        const start = startOfWeek(first);
        const days = Array.from({ length: 42 }, (_, i) => addD(start, i));
        return (
          <Card className="overflow-hidden">
            <div className="grid grid-cols-7 border-b border-border bg-muted/40 text-center text-xs font-medium text-muted-foreground">{WEEKDAYS.map((w) => <div key={w} className="py-2">{w}</div>)}</div>
            <div className="grid grid-cols-7">
              {days.map((d) => {
                const evs = on(d);
                const out = d.getMonth() !== cursor.getMonth();
                return (
                  <button key={d.toISOString()} onClick={() => { setCursor(d); setView("dia"); }} className={cn("min-h-[92px] border-b border-r border-border p-1.5 text-left align-top transition hover:bg-muted/40 sm:min-h-[112px]", out && "bg-muted/20 text-muted-foreground")}>
                    <span className={cn("inline-grid size-6 place-items-center rounded-full text-xs font-medium", sameDay(d, today) && "bg-primary text-primary-foreground")}>{d.getDate()}</span>
                    <div className="mt-1 space-y-0.5">
                      {evs.slice(0, 3).map((e) => <div key={e.kind + e.id} className={cn("truncate rounded border px-1 py-px text-[10.5px] font-medium", KIND[e.kind].cls)}>{!e.allDay && `${formatTime(e.start)} `}{e.title}</div>)}
                      {evs.length > 3 && <div className="px-1 text-[10.5px] text-muted-foreground">+{evs.length - 3} mais</div>}
                    </div>
                  </button>
                );
              })}
            </div>
          </Card>
        );
      })()}

      {(view === "semana" || view === "dia") && (() => {
        const days = view === "semana" ? Array.from({ length: 7 }, (_, i) => addD(startOfWeek(cursor), i)) : [cursor];
        const hours = Array.from({ length: 12 }, (_, i) => 7 + i);
        return (
          <Card className="overflow-x-auto">
            <div className={cn("grid", view === "semana" ? "min-w-[860px] grid-cols-[56px_repeat(7,1fr)]" : "grid-cols-[56px_1fr]")}>
              <div className="border-b border-border" />
              {days.map((d) => (
                <div key={d.toISOString()} className={cn("border-b border-l border-border px-2 py-2 text-center", sameDay(d, today) && "bg-accent/60")}>
                  <p className="text-xs text-muted-foreground">{WEEKDAYS[(d.getDay() + 6) % 7]}</p><p className="text-lg font-semibold leading-none">{d.getDate()}</p>
                  <div className="mt-1.5 space-y-0.5">{on(d).filter((e) => e.allDay).map((e) => <Link key={e.kind + e.id} href={e.href} className={cn("block truncate rounded border px-1 py-px text-left text-[10.5px] font-medium", KIND[e.kind].cls)}>{e.title}</Link>)}</div>
                </div>
              ))}
              {hours.map((h) => (
                <React.Fragment key={h}>
                  <div className="h-14 border-b border-border pr-2 pt-1 text-right text-[11px] text-muted-foreground">{String(h).padStart(2, "0")}:00</div>
                  {days.map((d) => (
                    <div key={d.toISOString() + h} className="relative h-14 border-b border-l border-border">
                      {on(d).filter((e) => !e.allDay && e.start.getHours() === h).map((e) => {
                        const dur = e.end ? (e.end.getTime() - e.start.getTime()) / 3600000 : 1;
                        return <Link key={e.id} href={e.href} className={cn("absolute inset-x-1 z-10 overflow-hidden rounded-md border px-1.5 py-1 text-[11px] font-medium shadow-card", KIND[e.kind].cls)} style={{ top: `${(e.start.getMinutes() / 60) * 56 + 2}px`, height: `${Math.max(24, dur * 56 - 4)}px` }}>{formatTime(e.start)} {e.title}</Link>;
                      })}
                    </div>
                  ))}
                </React.Fragment>
              ))}
            </div>
          </Card>
        );
      })()}

      {view === "agenda" && (() => {
        const from = new Date(new Date().setHours(0, 0, 0, 0));
        const upcoming = events.filter((e) => e.start >= from).slice(0, 60);
        const groups = new Map<string, Ev[]>();
        upcoming.forEach((e) => { const k = e.start.toDateString(); groups.set(k, [...(groups.get(k) ?? []), e]); });
        return (
          <Card className="divide-y divide-border">
            {upcoming.length === 0 && <p className="p-8 text-center text-sm text-muted-foreground">Sem eventos futuros.</p>}
            {Array.from(groups).map(([k, evs]) => (
              <div key={k} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:gap-6">
                <p className="w-44 shrink-0 text-[13px] font-semibold capitalize">{formatLongDate(new Date(k))}</p>
                <ul className="flex-1 space-y-1.5">
                  {evs.map((e) => <li key={e.kind + e.id}><Link href={e.href} className="flex items-center gap-2.5 rounded-md px-2 py-1 text-[13px] hover:bg-muted"><span className={cn("size-2 shrink-0 rounded-full", KIND[e.kind].dot)} /><span className="w-12 shrink-0 tabular-nums text-muted-foreground">{e.allDay ? "Dia" : formatTime(e.start)}</span><span className="truncate">{e.title}</span><span className="ml-auto hidden text-xs text-muted-foreground sm:inline">{KIND[e.kind].label}</span></Link></li>)}
                </ul>
              </div>
            ))}
          </Card>
        );
      })()}
      {view !== "agenda" && <p className="flex items-center gap-1.5 text-xs text-muted-foreground"><CalendarDays className="size-3.5" /> Clique num dia para ver o detalhe. Horas apresentadas no fuso de Luanda (WAT).</p>}
    </div>
  );
}
