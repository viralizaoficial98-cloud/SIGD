"use client";
import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { CheckSquare, Columns3, FileText, FolderKanban, List, ListChecks, MessageSquare, Plus, Send, Square, Users } from "lucide-react";
import { TASK_STATUS, TASK_STATUS_ORDER, PRIORITY } from "@/config/labels";
import { EmployeeAvatar } from "@/components/common/avatar";
import { DeadlineBadge, PriorityBadge, StatusBadge } from "@/components/common/badges";
import { EmptyState } from "@/components/common/empty-state";
import { FilterSelect, ViewToggle } from "@/components/common/filters";
import { PageHeader } from "@/components/common/page-header";
import { PersonSelect } from "@/components/common/person-select";
import { SearchInput } from "@/components/common/search-input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, SheetContent } from "@/components/ui/dialog";
import { Field, Input, NativeSelect, Textarea } from "@/components/ui/input";
import { Progress } from "@/components/ui/misc";
import { useAccess } from "@/hooks/use-access";
import { useLookups } from "@/hooks/use-visible";
import { getSubtreeIds } from "@/lib/org";
import { isTaskOverdue } from "@/lib/metrics";
import { addDays, formatDate, formatRelative, fromInputDate, toInputDate } from "@/lib/utils/dates";
import { normalize } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import { services } from "@/services";
import { useData } from "@/stores/data-store";
import type { Priority, Task, TaskStatus } from "@/types";

export function TasksView() {
  const sp = useSearchParams();
  const ctx = useAccess()!;
  const tasks = useData((s) => s.tasks);
  const units = useData((s) => s.units);
  const { employee } = useLookups();
  const me = ctx.employee.id;
  const manager = ["pca", "admin_af", "admin_op", "chefe_dep", "chefe_sec"].includes(ctx.role.id);
  const [scope, setScope] = React.useState<"minhas" | "equipa" | "criadas">("minhas");
  const [view, setView] = React.useState<"kanban" | "lista">("kanban");
  const [q, setQ] = React.useState("");
  const [prio, setPrio] = React.useState("");
  const [open, setOpen] = React.useState<string | null>(sp.get("tarefa"));
  const [newOpen, setNewOpen] = React.useState(false);
  const [dragging, setDragging] = React.useState<string | null>(null);
  const [over, setOver] = React.useState<TaskStatus | null>(null);
  const now = new Date();

  const teamUnits = React.useMemo(() => {
    if (ctx.role.id === "pca") return null;
    const root = ctx.role.id === "admin_af" ? "af" : ctx.role.id === "admin_op" ? "ao" : ctx.employee.unitId;
    return new Set(getSubtreeIds(units, root));
  }, [ctx, units]);

  const list = tasks
    .filter((t) => scope === "minhas" ? t.assigneeId === me : scope === "criadas" ? t.createdById === me : (teamUnits ? teamUnits.has(t.unitId) : true))
    .filter((t) => !prio || t.priority === prio)
    .filter((t) => !q || normalize(`${t.title} ${t.description}`).includes(normalize(q)))
    .sort((a, b) => a.deadline.localeCompare(b.deadline));
  const current = tasks.find((t) => t.id === open) ?? null;

  const drop = (status: TaskStatus) => {
    if (!dragging) return;
    const t = tasks.find((x) => x.id === dragging);
    if (t && t.status !== status) { services.tasks.move(t.id, status); toast.success(`«${t.title.slice(0, 40)}» → ${TASK_STATUS[status].label}`); }
    setDragging(null); setOver(null);
  };

  return (
    <div className="space-y-4">
      <PageHeader eyebrow="Processos e actividades" title="Tarefas" description="Atribuição, acompanhamento e conclusão de tarefas com checklist e comentários." actions={<Button onClick={() => setNewOpen(true)}><Plus /> Nova tarefa</Button>} />
      <Card className="flex flex-wrap items-center gap-2 p-3">
        <div className="inline-flex rounded-lg border border-border bg-muted/60 p-0.5">
          {([["minhas", "As minhas"], ...(manager ? [["equipa", "Da equipa"]] : []), ["criadas", "Atribuídas por mim"]] as [typeof scope, string][]).map(([k, l]) => (
            <button key={k} onClick={() => setScope(k)} className={cn("h-8 rounded-md px-3 text-[13px] font-medium text-muted-foreground transition", scope === k && "bg-card text-foreground shadow-xs")}>{l}</button>
          ))}
        </div>
        <SearchInput value={q} onChange={setQ} placeholder="Pesquisar tarefas…" className="w-full sm:w-64" />
        <FilterSelect label="Prioridade" value={prio} onChange={setPrio} options={Object.entries(PRIORITY).map(([value, p]) => ({ value, label: p.label }))} />
        <div className="ml-auto"><ViewToggle value={view} onChange={setView} options={[{ value: "kanban", label: "Kanban", icon: <Columns3 /> }, { value: "lista", label: "Lista", icon: <List /> }]} /></div>
      </Card>

      {view === "kanban" ? (
        <div className="scrollbar-thin -mx-4 flex gap-3 overflow-x-auto px-4 pb-3">
          {TASK_STATUS_ORDER.map((s) => {
            const items = list.filter((t) => t.status === s);
            return (
              <div key={s} onDragOver={(e) => { e.preventDefault(); setOver(s); }} onDragLeave={() => setOver((o) => (o === s ? null : o))} onDrop={() => drop(s)}
                className={cn("flex w-72 shrink-0 flex-col rounded-xl border bg-muted/40 transition", over === s ? "border-primary bg-accent/60" : "border-border")}>
                <div className="flex items-center justify-between px-3 py-2.5"><StatusBadge kind="task" status={s} /><span className="rounded-full bg-card px-2 text-xs tabular-nums text-muted-foreground">{items.length}</span></div>
                <div className="min-h-[120px] max-h-[640px] space-y-2 overflow-y-auto px-2 pb-2 scrollbar-thin">
                  {items.map((t) => <TaskCard key={t.id} t={t} dragging={dragging === t.id} onDragStart={() => setDragging(t.id)} onDragEnd={() => { setDragging(null); setOver(null); }} onOpen={() => setOpen(t.id)} employeeName={employee.get(t.assigneeId)} now={now} />)}
                  {items.length === 0 && <p className="rounded-lg border border-dashed border-border py-6 text-center text-xs text-muted-foreground">Arraste tarefas para aqui</p>}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <Card className="divide-y divide-border">
          {list.length === 0 && <EmptyState icon={<ListChecks />} title="Sem tarefas" />}
          {list.map((t) => (
            <button key={t.id} onClick={() => setOpen(t.id)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-muted/50">
              <EmployeeAvatar employee={employee.get(t.assigneeId)} size="sm" />
              <div className="min-w-0 flex-1"><p className={cn("truncate text-[13.5px] font-medium", t.status === "concluido" && "text-muted-foreground line-through")}>{t.title}</p><p className="text-xs text-muted-foreground">{employee.get(t.assigneeId)?.name} · {t.checklist.filter((c) => c.done).length}/{t.checklist.length} itens</p></div>
              <StatusBadge kind="task" status={t.status} className="hidden sm:inline-flex" />
              <PriorityBadge priority={t.priority} compact />
              <DeadlineBadge deadline={t.deadline} done={t.status === "concluido"} />
            </button>
          ))}
        </Card>
      )}
      <p className="text-xs text-muted-foreground">Dica: arraste os cartões entre colunas para alterar o estado. Em ecrãs tácteis, abra a tarefa e altere o estado no painel.</p>
      <TaskSheet task={current} onClose={() => setOpen(null)} />
      <NewTaskDialog open={newOpen} onOpenChange={setNewOpen} />
    </div>
  );
}

function TaskCard({ t, dragging, onDragStart, onDragEnd, onOpen, employeeName, now }: { t: Task; dragging: boolean; onDragStart: () => void; onDragEnd: () => void; onOpen: () => void; employeeName?: { name: string; initials: string; avatarHue: number }; now: Date }) {
  const done = t.checklist.filter((c) => c.done).length;
  return (
    <div draggable onDragStart={(e) => { e.dataTransfer.effectAllowed = "move"; onDragStart(); }} onDragEnd={onDragEnd} onClick={onOpen} onKeyDown={(e) => e.key === "Enter" && onOpen()} role="button" tabIndex={0}
      className={cn("cursor-grab rounded-lg border bg-card p-3 shadow-card transition hover:shadow-pop active:cursor-grabbing", dragging && "rotate-1 opacity-50", isTaskOverdue(t, now) ? "border-danger/40" : "border-border")}>
      <div className="flex items-start justify-between gap-2"><p className="line-clamp-2 text-[13px] font-medium leading-snug">{t.title}</p><PriorityBadge priority={t.priority} compact /></div>
      {t.checklist.length > 0 && <div className="mt-2 flex items-center gap-2"><Progress value={(done / t.checklist.length) * 100} size="sm" tone={done === t.checklist.length ? "success" : "brand"} /><span className="text-[11px] tabular-nums text-muted-foreground">{done}/{t.checklist.length}</span></div>}
      <div className="mt-2.5 flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-[11.5px] text-muted-foreground"><EmployeeAvatar employee={employeeName} size="xs" />{employeeName?.name.split(" ")[0]}{t.comments.length > 0 && <span className="ml-1 inline-flex items-center gap-0.5"><MessageSquare className="size-3" />{t.comments.length}</span>}</span>
        <DeadlineBadge deadline={t.deadline} done={t.status === "concluido"} />
      </div>
    </div>
  );
}

function TaskSheet({ task, onClose }: { task: Task | null; onClose: () => void }) {
  const { employee, process, document } = useLookups();
  const meetings = useData((s) => s.meetings);
  const [c, setC] = React.useState("");
  return (
    <Dialog open={!!task} onOpenChange={(v) => !v && onClose()}>
      <SheetContent width="max-w-lg">
        {task && (
          <>
            <DialogHeader title={task.title} description={`Criada por ${employee.get(task.createdById)?.name} · ${formatDate(task.startDate)}`} icon={<ListChecks />} />
            <DialogBody className="flex-1 space-y-5 overflow-y-auto">
              <div className="grid grid-cols-2 gap-3 text-[13px]">
                <Field label="Estado" htmlFor="t-st"><NativeSelect id="t-st" value={task.status} onChange={(e) => { services.tasks.move(task.id, e.target.value as TaskStatus); toast.success("Estado actualizado"); }}>{TASK_STATUS_ORDER.map((s) => <option key={s} value={s}>{TASK_STATUS[s].label}</option>)}</NativeSelect></Field>
                <div><p className="mb-1.5 text-[13px] font-medium">Prazo</p><div className="flex items-center gap-2">{formatDate(task.deadline)} <DeadlineBadge deadline={task.deadline} done={task.status === "concluido"} /></div></div>
                <div><p className="mb-1.5 text-[13px] font-medium">Responsável</p><span className="flex items-center gap-1.5"><EmployeeAvatar employee={employee.get(task.assigneeId)} size="xs" />{employee.get(task.assigneeId)?.name}</span></div>
                <div><p className="mb-1.5 text-[13px] font-medium">Prioridade</p><PriorityBadge priority={task.priority} /></div>
              </div>
              {task.description && <p className="text-[13.5px] leading-relaxed text-muted-foreground">{task.description}</p>}
              {(task.processId || task.documentId || task.meetingId) && (
                <div className="space-y-1.5">
                  {task.processId && process.get(task.processId) && <Link href={`/processos/${task.processId}`} className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-[13px] hover:bg-muted"><FolderKanban className="size-4 text-primary" />{process.get(task.processId)?.reference}</Link>}
                  {task.documentId && document.get(task.documentId) && <Link href={`/documentos/${task.documentId}`} className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-[13px] hover:bg-muted"><FileText className="size-4 text-primary" />{document.get(task.documentId)?.reference}</Link>}
                  {task.meetingId && <Link href={`/reunioes/${task.meetingId}`} className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-[13px] hover:bg-muted"><Users className="size-4 text-primary" />{meetings.find((m) => m.id === task.meetingId)?.title}</Link>}
                </div>
              )}
              <div>
                <p className="mb-2 text-[13px] font-medium">Checklist ({task.checklist.filter((x) => x.done).length}/{task.checklist.length})</p>
                <ul className="space-y-1">
                  {task.checklist.map((i) => (
                    <li key={i.id}><button onClick={() => services.tasks.toggleChecklist(task.id, i.id)} className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[13px] hover:bg-muted">{i.done ? <CheckSquare className="size-4 text-primary" /> : <Square className="size-4 text-muted-foreground" />}<span className={cn(i.done && "text-muted-foreground line-through")}>{i.text}</span></button></li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="mb-2 text-[13px] font-medium">Comentários</p>
                <ul className="space-y-2.5">{task.comments.map((cm) => <li key={cm.id} className="flex gap-2"><EmployeeAvatar employee={employee.get(cm.authorId)} size="xs" /><div className="rounded-lg bg-muted/60 px-3 py-1.5"><p className="text-[12px] font-medium">{employee.get(cm.authorId)?.name} <span className="font-normal text-muted-foreground">· {formatRelative(cm.createdAt)}</span></p><p className="text-[13px]">{cm.text}</p></div></li>)}</ul>
                <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (!c.trim()) return; services.tasks.addComment(task.id, c.trim()); setC(""); }}><Input value={c} onChange={(e) => setC(e.target.value)} placeholder="Comentar…" aria-label="Comentário" /><Button size="icon" type="submit" aria-label="Enviar"><Send /></Button></form>
              </div>
            </DialogBody>
          </>
        )}
      </SheetContent>
    </Dialog>
  );
}

export function NewTaskDialog({ open, onOpenChange, defaults }: { open: boolean; onOpenChange: (v: boolean) => void; defaults?: Partial<{ title: string; processId: string; documentId: string; meetingId: string }> }) {
  const ctx = useAccess()!;
  const [title, setTitle] = React.useState("");
  const [desc, setDesc] = React.useState("");
  const [assignee, setAssignee] = React.useState(ctx.employee.id);
  const [prio, setPrio] = React.useState<Priority>("normal");
  const [deadline, setDeadline] = React.useState(toInputDate(addDays(new Date(), 5)));
  const [checklist, setChecklist] = React.useState("");
  const [err, setErr] = React.useState("");
  React.useEffect(() => { if (open) { setTitle(defaults?.title ?? ""); setDesc(""); setErr(""); setChecklist(""); } }, [open, defaults?.title]);
  const create = () => {
    if (title.trim().length < 4) { setErr("Indique o título (mínimo 4 caracteres)."); return; }
    services.tasks.create({ title: title.trim(), description: desc, assigneeId: assignee, priority: prio, deadline: fromInputDate(deadline), processId: defaults?.processId ?? null, documentId: defaults?.documentId ?? null, meetingId: defaults?.meetingId ?? null, checklist: checklist.split("\n").map((x) => x.trim()).filter(Boolean) });
    toast.success("Tarefa criada", { description: `Atribuída a ${assignee === ctx.employee.id ? "si" : "colaborador seleccionado"}` });
    onOpenChange(false);
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="md">
        <DialogHeader title="Nova tarefa" icon={<ListChecks />} />
        <DialogBody className="space-y-4">
          <Field label="Título" htmlFor="nt-title" error={err} required><Input id="nt-title" value={title} onChange={(e) => { setTitle(e.target.value); setErr(""); }} /></Field>
          <Field label="Descrição" htmlFor="nt-desc"><Textarea id="nt-desc" rows={2} value={desc} onChange={(e) => setDesc(e.target.value)} /></Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Responsável" htmlFor="nt-as" className="sm:col-span-3"><PersonSelect id="nt-as" value={assignee} onChange={setAssignee} preferred={[ctx.employee.id]} /></Field>
            <Field label="Prioridade" htmlFor="nt-pr"><NativeSelect id="nt-pr" value={prio} onChange={(e) => setPrio(e.target.value as Priority)}>{Object.entries(PRIORITY).map(([k, p]) => <option key={k} value={k}>{p.label}</option>)}</NativeSelect></Field>
            <Field label="Prazo" htmlFor="nt-dl" className="sm:col-span-2"><Input id="nt-dl" type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} /></Field>
          </div>
          <Field label="Checklist" htmlFor="nt-cl" hint="Um item por linha"><Textarea id="nt-cl" rows={3} value={checklist} onChange={(e) => setChecklist(e.target.value)} placeholder={"Recolher informação\nElaborar proposta\nSubmeter para validação"} /></Field>
        </DialogBody>
        <DialogFooter><Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button><Button onClick={create}><Plus /> Criar tarefa</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
