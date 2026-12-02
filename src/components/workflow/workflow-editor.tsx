"use client";
import * as React from "react";
import {
  addEdge, Background, BackgroundVariant, Controls, Handle, MarkerType, MiniMap, Position, ReactFlow, ReactFlowProvider, useEdgesState, useNodesState,
  type Connection, type Edge, type Node, type NodeProps,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  CheckSquare, CircleDot, CircleStop, Copy, GitFork, Lock, MessageSquareText, PenLine, Play, Plus, Save, Split, Trash2, Undo2, Wrench, Workflow as WfIcon, ArrowRightLeft,
} from "lucide-react";
import { useTheme } from "next-themes";
import { PageHeader } from "@/components/common/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader } from "@/components/ui/dialog";
import { Field, Input, NativeSelect, Textarea } from "@/components/ui/input";
import { Switch, Tooltip } from "@/components/ui/menu";
import { useAccess } from "@/hooks/use-access";
import { formatDate } from "@/lib/utils/dates";
import { uid } from "@/lib/utils/random";
import { cn } from "@/lib/utils/cn";
import { services } from "@/services";
import { useData } from "@/stores/data-store";
import type { OrganizationalUnit, Workflow, WorkflowEdge, WorkflowNodeKind, WorkflowStep } from "@/types";

const KINDS: Record<WorkflowNodeKind, { label: string; icon: React.ReactNode; cls: string }> = {
  inicio: { label: "Início", icon: <Play />, cls: "border-brand-500 bg-brand-600 text-white" },
  etapa: { label: "Etapa", icon: <CircleDot />, cls: "border-border bg-card" },
  parecer: { label: "Parecer", icon: <MessageSquareText />, cls: "border-info/50 bg-info-soft" },
  aprovacao: { label: "Aprovação", icon: <CheckSquare />, cls: "border-primary/50 bg-accent" },
  paralelo: { label: "Paralelo", icon: <Split />, cls: "border-[#7c5cbf]/50 bg-[#f1ecfb] dark:bg-[#2a2140]" },
  condicao: { label: "Condição", icon: <GitFork />, cls: "border-warning/60 bg-warning-soft" },
  execucao: { label: "Execução", icon: <Wrench />, cls: "border-border bg-card" },
  assinatura: { label: "Assinatura", icon: <PenLine />, cls: "border-[#c2410c]/40 bg-[#fdf0e8] dark:bg-[#3a2116]" },
  fim: { label: "Fim", icon: <CircleStop />, cls: "border-slate-500 bg-slate-700 text-white" },
};

type StepData = { step: WorkflowStep; unitName: string; selected?: boolean };

function StepNode({ data, selected }: NodeProps<Node<StepData>>) {
  const k = KINDS[data.step.kind];
  const terminal = data.step.kind === "inicio" || data.step.kind === "fim";
  return (
    <div className={cn("w-[190px] rounded-xl border-2 px-3 py-2.5 shadow-card transition", k.cls, selected && "ring-2 ring-ring ring-offset-2 ring-offset-background", data.step.kind === "condicao" && "rounded-[18px]")}>
      <Handle type="target" position={Position.Left} className="!size-2.5 !border-2 !border-card !bg-primary" />
      <div className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-wide opacity-80 [&_svg]:size-3.5">{k.icon}{k.label}{data.step.slaDays > 0 && <span className="ml-auto font-medium normal-case tracking-normal">{data.step.slaDays} d</span>}</div>
      <p className="mt-1 text-[13px] font-semibold leading-snug">{data.step.label}</p>
      {!terminal && <p className="mt-0.5 truncate text-[11px] opacity-75">{data.unitName || data.step.role}</p>}
      {data.step.condition && <p className="mt-1 rounded bg-black/5 px-1.5 py-0.5 text-[10.5px] dark:bg-white/10">{data.step.condition}</p>}
      <Handle type="source" position={Position.Right} className="!size-2.5 !border-2 !border-card !bg-primary" />
    </div>
  );
}

const nodeTypes = { step: StepNode };

function toNodes(wf: Workflow, units: Map<string, OrganizationalUnit>): Node<StepData>[] {
  return wf.steps.map((s) => ({ id: s.id, type: "step", position: s.position, data: { step: s, unitName: s.unitId ? units.get(s.unitId)?.shortName ?? "" : "" } }));
}

function toEdges(wf: Workflow): Edge[] {
  return wf.edges.map((e) => ({
    id: e.id, source: e.source, target: e.target, label: e.label, type: e.kind === "devolucao" ? "smoothstep" : "default", animated: e.kind === "normal",
    data: { kind: e.kind },
    style: e.kind === "devolucao" ? { strokeDasharray: "6 4", stroke: "var(--warning)" } : e.kind === "condicional" ? { stroke: "var(--chart-3)" } : { stroke: "var(--primary)" },
    markerEnd: { type: MarkerType.ArrowClosed, color: e.kind === "devolucao" ? "var(--warning)" : "var(--primary)" },
    labelStyle: { fontSize: 11, fontWeight: 600 }, labelBgPadding: [4, 2] as [number, number], labelBgBorderRadius: 4,
  }));
}

export function WorkflowStudio() {
  const sp = useSearchParams();
  const ctx = useAccess();
  const workflows = useData((s) => s.workflows);
  const [selectedId, setSelectedId] = React.useState<string>(sp.get("id") ?? workflows[0]?.id ?? "");
  const [newOpen, setNewOpen] = React.useState(false);
  const [name, setName] = React.useState("");
  const [type, setType] = React.useState("");
  const editable = !!ctx && (ctx.role.permissions.includes("configurar_departamentos") || ctx.role.id === "pca");
  const wf = workflows.find((w) => w.id === selectedId) ?? workflows[0];

  return (
    <div className="space-y-4">
      <PageHeader eyebrow="Processos e actividades" title="Fluxos de trabalho" description="Editor visual dos circuitos de tramitação. Todos os fluxos são exemplos provisórios, a validar pela ALFA 5."
        actions={editable ? <Button onClick={() => setNewOpen(true)}><Plus /> Novo fluxo</Button> : <Badge tone="muted"><Lock className="size-3" /> Apenas consulta</Badge>} />
      <div className="grid gap-4 2xl:grid-cols-[260px_minmax(0,1fr)]">
        <NativeSelect aria-label="Seleccionar fluxo" className="2xl:hidden" value={wf?.id} onChange={(e) => setSelectedId(e.target.value)}>{workflows.map((w) => <option key={w.id} value={w.id}>{w.name} — v{w.version}{w.active ? "" : " (inactivo)"}</option>)}</NativeSelect>
        <Card className="hidden h-fit p-2 2xl:block">
          {workflows.map((w) => (
            <button key={w.id} onClick={() => setSelectedId(w.id)} className={cn("flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2.5 text-left transition hover:bg-muted", wf?.id === w.id && "bg-accent hover:bg-accent")}>
              <WfIcon className={cn("mt-0.5 size-4 shrink-0", w.active ? "text-primary" : "text-muted-foreground")} />
              <span className="min-w-0 flex-1"><span className="block truncate text-[13px] font-medium">{w.name}</span><span className="block truncate text-[11.5px] text-muted-foreground">{w.processType} · v{w.version}</span></span>
              {!w.active && <Badge tone="muted">Inactivo</Badge>}
            </button>
          ))}
        </Card>
        {wf && <ReactFlowProvider key={wf.id + wf.version}><Canvas wf={wf} editable={editable} /></ReactFlowProvider>}
      </div>
      <Dialog open={newOpen} onOpenChange={setNewOpen}>
        <DialogContent size="sm">
          <DialogHeader title="Novo fluxo" description="Começa com Início → Aprovação → Arquivamento." icon={<WfIcon />} />
          <DialogBody className="space-y-3">
            <Field label="Nome" htmlFor="wf-name" required><Input id="wf-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex.: Pedido de formação" /></Field>
            <Field label="Tipo de processo" htmlFor="wf-type" required><Input id="wf-type" value={type} onChange={(e) => setType(e.target.value)} placeholder="Ex.: Formação" /></Field>
          </DialogBody>
          <DialogFooter><Button variant="outline" onClick={() => setNewOpen(false)}>Cancelar</Button><Button disabled={name.trim().length < 3 || type.trim().length < 3} onClick={() => { const w = services.workflows.create(name.trim(), type.trim()); setSelectedId(w.id); setNewOpen(false); setName(""); setType(""); toast.success("Fluxo criado"); }}>Criar</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Canvas({ wf, editable }: { wf: Workflow; editable: boolean }) {
  const units = useData((s) => s.units);
  const unitMap = React.useMemo(() => new Map(units.map((u) => [u.id, u])), [units]);
  const { resolvedTheme } = useTheme();
  const [nodes, setNodes, onNodesChange] = useNodesState<Node<StepData>>(toNodes(wf, unitMap));
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(toEdges(wf));
  const [sel, setSel] = React.useState<string | null>(null);
  const [selEdge, setSelEdge] = React.useState<string | null>(null);
  const [dirty, setDirty] = React.useState(false);
  const [meta, setMeta] = React.useState({ name: wf.name, description: wf.description });
  const [simIndex, setSimIndex] = React.useState<number | null>(null);
  const selected = nodes.find((n) => n.id === sel);

  const markDirty = () => setDirty(true);

  const onConnect = React.useCallback((c: Connection) => {
    if (!editable) return;
    setEdges((eds) => addEdge({ ...c, id: uid("e"), animated: true, data: { kind: "normal" }, style: { stroke: "var(--primary)" }, markerEnd: { type: MarkerType.ArrowClosed, color: "var(--primary)" } }, eds));
    markDirty();
  }, [editable, setEdges]);

  const addNode = (kind: WorkflowNodeKind) => {
    const id = `${wf.id}-${uid("n")}`;
    const maxX = Math.max(0, ...nodes.map((n) => n.position.x));
    const step: WorkflowStep = { id, kind, label: KINDS[kind].label, unitId: null, role: "A definir", slaDays: kind === "inicio" || kind === "fim" || kind === "condicao" || kind === "paralelo" ? 0 : 2, position: { x: maxX + 250, y: 120 } };
    setNodes((ns) => [...ns, { id, type: "step", position: step.position, data: { step, unitName: "" } }]);
    setSel(id);
    markDirty();
  };

  const updateStep = (patch: Partial<WorkflowStep>) => {
    if (!sel) return;
    setNodes((ns) => ns.map((n) => (n.id === sel ? { ...n, data: { ...n.data, step: { ...n.data.step, ...patch }, unitName: (patch.unitId !== undefined ? (patch.unitId ? unitMap.get(patch.unitId)?.shortName : "") : n.data.unitName) ?? "" } } : n)));
    markDirty();
  };

  const removeSelected = () => {
    if (sel) { setNodes((ns) => ns.filter((n) => n.id !== sel)); setEdges((es) => es.filter((e) => e.source !== sel && e.target !== sel)); setSel(null); markDirty(); }
    else if (selEdge) { setEdges((es) => es.filter((e) => e.id !== selEdge)); setSelEdge(null); markDirty(); }
  };

  const save = () => {
    const steps = nodes.map((n) => ({ ...n.data.step, position: { x: Math.round(n.position.x), y: Math.round(n.position.y) } }));
    if (!steps.some((s) => s.kind === "inicio") || !steps.some((s) => s.kind === "fim")) { toast.error("O fluxo deve ter um nó de Início e um nó de Fim."); return; }
    const orphan = steps.find((s) => s.kind !== "inicio" && !edges.some((e) => e.target === s.id));
    if (orphan) { toast.error(`A etapa «${orphan.label}» não tem ligação de entrada.`); return; }
    const es: WorkflowEdge[] = edges.map((e) => ({ id: e.id, source: e.source, target: e.target, label: typeof e.label === "string" ? e.label : undefined, kind: ((e.data as { kind?: WorkflowEdge["kind"] })?.kind ?? "normal") }));
    services.workflows.save({ ...wf, ...meta, steps, edges: es });
    setDirty(false);
    toast.success("Fluxo guardado", { description: "Nova versão registada (demonstração). Processos em curso mantêm a versão anterior." });
  };

  const order = React.useMemo(() => {
    // Ordenação simples por posição horizontal para a simulação.
    return [...nodes].sort((a, b) => a.position.x - b.position.x || a.position.y - b.position.y).map((n) => n.id);
  }, [nodes]);

  React.useEffect(() => {
    if (simIndex === null) return;
    if (simIndex >= order.length) { const t = setTimeout(() => setSimIndex(null), 900); return () => clearTimeout(t); }
    const t = setTimeout(() => setSimIndex((i) => (i === null ? null : i + 1)), 650);
    return () => clearTimeout(t);
  }, [simIndex, order.length]);

  const displayNodes = simIndex === null ? nodes : nodes.map((n) => ({ ...n, style: { opacity: order.indexOf(n.id) <= simIndex ? 1 : 0.3, transition: "opacity .3s" } }));

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_290px]">
      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 border-b border-border px-3 py-2">
          <div className="min-w-0 flex-1">
            <p className="truncate text-[14px] font-semibold">{meta.name} <span className="font-normal text-muted-foreground">· v{wf.version}</span>{dirty && <Badge tone="warning" className="ml-2">Alterações por guardar</Badge>}</p>
            <p className="truncate text-xs text-muted-foreground">Actualizado a {formatDate(wf.updatedAt)} · {nodes.length} nós · {edges.length} ligações</p>
          </div>
          <Tooltip content="Simular percurso"><Button variant="outline" size="sm" onClick={() => setSimIndex(0)}><Play /> Simular</Button></Tooltip>
          {editable && (
            <>
              <Button variant="outline" size="sm" disabled={!sel && !selEdge} onClick={removeSelected}><Trash2 /> Remover</Button>
              <Button variant="outline" size="sm" disabled={!dirty} onClick={() => { setNodes(toNodes(wf, unitMap)); setEdges(toEdges(wf)); setMeta({ name: wf.name, description: wf.description }); setDirty(false); }}><Undo2 /> Repor</Button>
              <Button size="sm" disabled={!dirty} onClick={save}><Save /> Guardar</Button>
            </>
          )}
        </div>
        {editable && (
          <div className="scrollbar-none flex gap-1.5 overflow-x-auto border-b border-border bg-muted/30 px-3 py-2">
            <span className="self-center whitespace-nowrap pr-1 text-xs text-muted-foreground">Adicionar:</span>
            {(Object.keys(KINDS) as WorkflowNodeKind[]).map((k) => (
              <button key={k} onClick={() => addNode(k)} className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-border bg-card px-2 py-1 text-xs font-medium transition hover:border-primary hover:text-primary [&_svg]:size-3.5">{KINDS[k].icon}{KINDS[k].label}</button>
            ))}
          </div>
        )}
        <div className="h-[560px]">
          <ReactFlow
            nodes={displayNodes} edges={edges} nodeTypes={nodeTypes} onNodesChange={(c) => { onNodesChange(c); if (c.some((x) => x.type === "position" && x.dragging === false)) markDirty(); }} onEdgesChange={onEdgesChange}
            onConnect={onConnect} onNodeClick={(_, n) => { setSel(n.id); setSelEdge(null); }} onEdgeClick={(_, e) => { setSelEdge(e.id); setSel(null); }} onPaneClick={() => { setSel(null); setSelEdge(null); }}
            nodesDraggable={editable} nodesConnectable={editable} elementsSelectable fitView fitViewOptions={{ padding: 0.12 }} minZoom={0.3} maxZoom={1.6} proOptions={{ hideAttribution: true }}
            colorMode={resolvedTheme === "dark" ? "dark" : "light"} deleteKeyCode={editable ? ["Delete", "Backspace"] : null} onNodesDelete={markDirty} onEdgesDelete={markDirty}
          >
            <Background variant={BackgroundVariant.Dots} gap={18} size={1.2} />
            <MiniMap pannable zoomable className="!hidden sm:!block" nodeStrokeWidth={2} />
            <Controls showInteractive={false} />
          </ReactFlow>
        </div>
        <div className="flex flex-wrap gap-4 border-t border-border px-4 py-2 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5"><span className="h-0.5 w-6 bg-primary" /> Fluxo normal</span>
          <span className="flex items-center gap-1.5"><span className="h-0.5 w-6" style={{ background: "var(--chart-3)" }} /> Ramo condicional</span>
          <span className="flex items-center gap-1.5"><span className="h-0.5 w-6 border-t-2 border-dashed border-warning" /> Devolução</span>
          <span className="ml-auto">Arraste nós para reposicionar · ligue as alças para criar transições</span>
        </div>
      </Card>

      <Card className="h-fit space-y-4 p-4">
        {selected && editable ? (
          <>
            <p className="text-[13.5px] font-semibold">Propriedades da etapa</p>
            <Field label="Nome" htmlFor="st-label"><Input id="st-label" value={selected.data.step.label} onChange={(e) => updateStep({ label: e.target.value })} /></Field>
            <Field label="Tipo" htmlFor="st-kind"><NativeSelect id="st-kind" value={selected.data.step.kind} onChange={(e) => updateStep({ kind: e.target.value as WorkflowNodeKind })}>{(Object.keys(KINDS) as WorkflowNodeKind[]).map((k) => <option key={k} value={k}>{KINDS[k].label}</option>)}</NativeSelect></Field>
            <Field label="Unidade responsável" htmlFor="st-unit"><NativeSelect id="st-unit" value={selected.data.step.unitId ?? ""} onChange={(e) => updateStep({ unitId: e.target.value || null })}><option value="">Requerente / automático</option>{units.filter((u) => u.active).map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</NativeSelect></Field>
            <Field label="Função" htmlFor="st-role"><Input id="st-role" value={selected.data.step.role} onChange={(e) => updateStep({ role: e.target.value })} /></Field>
            <Field label="SLA (dias)" htmlFor="st-sla"><Input id="st-sla" type="number" min={0} max={60} value={selected.data.step.slaDays} onChange={(e) => updateStep({ slaDays: Math.max(0, Number(e.target.value)) })} /></Field>
            {selected.data.step.kind === "condicao" && <Field label="Condição" htmlFor="st-cond"><Textarea id="st-cond" rows={2} value={selected.data.step.condition ?? ""} onChange={(e) => updateStep({ condition: e.target.value })} /></Field>}
          </>
        ) : selEdge && editable ? (
          <EdgePanel edge={edges.find((e) => e.id === selEdge)} onChange={(patch) => { setEdges((es) => es.map((e) => (e.id === selEdge ? { ...e, ...patch } : e))); markDirty(); }} />
        ) : (
          <>
            <p className="text-[13.5px] font-semibold">Fluxo</p>
            {editable ? (
              <>
                <Field label="Nome" htmlFor="wf-n"><Input id="wf-n" value={meta.name} onChange={(e) => { setMeta({ ...meta, name: e.target.value }); markDirty(); }} /></Field>
                <Field label="Descrição" htmlFor="wf-d"><Textarea id="wf-d" rows={3} value={meta.description} onChange={(e) => { setMeta({ ...meta, description: e.target.value }); markDirty(); }} /></Field>
                <label className="flex items-center justify-between gap-3 text-[13px]">Fluxo activo<Switch checked={wf.active} onCheckedChange={() => { services.workflows.toggleActive(wf.id); toast.success(wf.active ? "Fluxo desactivado" : "Fluxo activado"); }} /></label>
              </>
            ) : <p className="text-[13px] text-muted-foreground">{wf.description}</p>}
            <dl className="space-y-1.5 text-[13px]">
              <div className="flex justify-between"><dt className="text-muted-foreground">Tipo</dt><dd>{wf.processType}</dd></div>
              <div className="flex justify-between"><dt className="text-muted-foreground">SLA total</dt><dd>{wf.steps.reduce((a, s) => a + s.slaDays, 0)} dias</dd></div>
              <div className="flex justify-between"><dt className="text-muted-foreground">Estado</dt><dd>{wf.active ? "Activo" : "Inactivo"}</dd></div>
            </dl>
            <p className="rounded-lg bg-warning-soft/70 px-3 py-2 text-[11.5px] text-[#92400e] dark:text-warning">Fluxo provisório de demonstração — não constitui procedimento oficial da ALFA 5.</p>
            {editable && <p className="text-xs text-muted-foreground">Seleccione um nó ou ligação para editar as propriedades.</p>}
            <Button variant="ghost" size="sm" onClick={() => { navigator.clipboard?.writeText(JSON.stringify({ ...wf, steps: nodes.map((n) => n.data.step) }, null, 2)).then(() => toast.success("Definição JSON copiada")).catch(() => toast.error("Não foi possível copiar")); }}><Copy /> Copiar definição (JSON)</Button>
          </>
        )}
      </Card>
    </div>
  );
}

function EdgePanel({ edge, onChange }: { edge?: Edge; onChange: (p: Partial<Edge>) => void }) {
  if (!edge) return null;
  const kind = ((edge.data as { kind?: string })?.kind ?? "normal") as WorkflowEdge["kind"];
  const setKind = (k: WorkflowEdge["kind"]) => onChange({
    data: { kind: k }, animated: k === "normal", type: k === "devolucao" ? "smoothstep" : "default",
    style: k === "devolucao" ? { strokeDasharray: "6 4", stroke: "var(--warning)" } : k === "condicional" ? { stroke: "var(--chart-3)" } : { stroke: "var(--primary)" },
    markerEnd: { type: MarkerType.ArrowClosed, color: k === "devolucao" ? "var(--warning)" : "var(--primary)" },
  });
  return (
    <>
      <p className="flex items-center gap-2 text-[13.5px] font-semibold"><ArrowRightLeft className="size-4" /> Ligação</p>
      <Field label="Tipo de transição" htmlFor="ed-kind"><NativeSelect id="ed-kind" value={kind} onChange={(e) => setKind(e.target.value as WorkflowEdge["kind"])}><option value="normal">Normal</option><option value="condicional">Condicional</option><option value="devolucao">Devolução</option></NativeSelect></Field>
      <Field label="Rótulo" htmlFor="ed-label"><Input id="ed-label" value={typeof edge.label === "string" ? edge.label : ""} onChange={(e) => onChange({ label: e.target.value })} placeholder="Ex.: Sim / Não / Devolver" /></Field>
    </>
  );
}
