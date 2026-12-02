"use client";
import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Building2, ChevronDown, ChevronRight, FileText, FolderKanban, LayoutGrid, ListTree, Maximize, Minus, Network, PenLine, Plus, RotateCcw, Users, X } from "lucide-react";
import { EmployeeAvatar } from "@/components/common/avatar";
import { ViewToggle } from "@/components/common/filters";
import { PageHeader } from "@/components/common/page-header";
import { SearchInput } from "@/components/common/search-input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tooltip } from "@/components/ui/menu";
import { useAccess } from "@/hooks/use-access";
import { isDocOpen, isProcActive } from "@/lib/metrics";
import { getAncestors, getChildren, getSubtreeIds, UNIT_KIND_LABEL } from "@/lib/org";
import { can } from "@/lib/permissions";
import { normalize } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import { useData } from "@/stores/data-store";
import type { Employee, OrganizationalUnit } from "@/types";

const KIND_STYLE: Record<OrganizationalUnit["kind"], string> = {
  presidencia: "border-t-[#0B4F31] bg-[linear-gradient(180deg,#0f5c38,#0B4F31)] text-white",
  orgao: "border-t-[#7c5cbf]",
  gabinete: "border-t-[#2563a8]",
  administracao: "border-t-[#168B55]",
  departamento: "border-t-[#d4a017]",
  seccao: "border-t-slate-400",
};

export function OrgChart() {
  const sp = useSearchParams();
  const units = useData((s) => s.units).filter((u) => u.active);
  const employees = useData((s) => s.employees);
  const [view, setView] = React.useState<"arvore" | "lista" | "grelha">("arvore");
  const [expanded, setExpanded] = React.useState<Set<string>>(() => new Set(units.filter((u) => ["presidencia", "administracao", "gabinete"].includes(u.kind)).map((u) => u.id)));
  const [selected, setSelected] = React.useState<string | null>(sp.get("unidade"));
  const [q, setQ] = React.useState("");
  const [zoom, setZoom] = React.useState(0.8);
  const [pan, setPan] = React.useState({ x: 0, y: 0 });
  const drag = React.useRef<{ x: number; y: number; px: number; py: number } | null>(null);
  const viewport = React.useRef<HTMLDivElement>(null);
  const inner = React.useRef<HTMLDivElement>(null);
  const root = units.find((u) => u.parentId === null);
  const empMap = React.useMemo(() => new Map(employees.map((e) => [e.id, e])), [employees]);
  const counts = React.useMemo(() => {
    const m = new Map<string, number>();
    units.forEach((u) => { const ids = getSubtreeIds(units, u.id); m.set(u.id, employees.filter((e) => ids.has(e.unitId)).length); });
    return m;
  }, [units, employees]);

  const matches = React.useMemo(() => {
    if (!q.trim()) return new Set<string>();
    const n = normalize(q);
    const hits = new Set<string>();
    units.forEach((u) => { if (normalize(`${u.name} ${u.shortName} ${u.code} ${empMap.get(u.headId ?? "")?.name ?? ""}`).includes(n)) hits.add(u.id); });
    employees.forEach((e) => { if (normalize(e.name).includes(n)) hits.add(e.unitId); });
    return hits;
  }, [q, units, employees, empMap]);

  // Expande o caminho até aos resultados da pesquisa.
  React.useEffect(() => {
    if (!matches.size) return;
    setExpanded((prev) => { const n = new Set(prev); matches.forEach((id) => getAncestors(units, id).forEach((a) => n.add(a.id))); return n; });
  }, [matches, units]);

  /** Ajusta ao ecrã; com `readable`, nunca reduz abaixo de 75% e centra no topo da árvore. */
  const fit = React.useCallback((readable = false) => {
    if (!viewport.current || !inner.current) return;
    const vw = viewport.current.clientWidth, vh = viewport.current.clientHeight;
    const iw = inner.current.scrollWidth, ih = inner.current.scrollHeight;
    const full = Math.max(0.3, Math.min(1.1, Math.min((vw - 40) / iw, (vh - 40) / ih)));
    const z = readable ? Math.max(full, Math.min(0.85, vw < 700 ? 0.6 : 0.85)) : full;
    setZoom(z);
    setPan({ x: (vw - iw * z) / 2, y: 20 });
  }, []);
  const didFit = React.useRef(false);
  React.useEffect(() => {
    if (view !== "arvore") { didFit.current = false; return; }
    if (didFit.current) return;
    const t = setTimeout(() => { fit(true); didFit.current = true; }, 60);
    return () => clearTimeout(t);
  }, [view, fit]);

  const toggle = (id: string) => setExpanded((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const expandAll = () => { setExpanded(new Set(units.map((u) => u.id))); setTimeout(() => fit(), 60); };
  const collapse = () => setExpanded(new Set(root ? [root.id] : []));

  const renderNode = (u: OrganizationalUnit): React.ReactNode => {
    const children = getChildren(units, u.id);
    const open = expanded.has(u.id);
    const head = empMap.get(u.headId ?? "");
    const hit = matches.has(u.id);
    const pres = u.kind === "presidencia";
    return (
      <li key={u.id}>
        <div className="org-node relative">
          <button onClick={(e) => { e.stopPropagation(); setSelected(u.id); }} onPointerDown={(e) => e.stopPropagation()}
            className={cn("block w-[200px] rounded-xl border border-border border-t-4 bg-card px-3 py-2.5 text-left shadow-card transition hover:-translate-y-0.5 hover:shadow-pop", KIND_STYLE[u.kind], selected === u.id && "ring-2 ring-primary ring-offset-2 ring-offset-background", hit && "ring-2 ring-[#d4a017] ring-offset-2 ring-offset-background")}>
            <p className={cn("text-[10px] font-semibold uppercase tracking-wide", pres ? "text-white/70" : "text-muted-foreground")}>{UNIT_KIND_LABEL[u.kind]} · {u.code}</p>
            <p className="mt-0.5 line-clamp-2 text-[13px] font-semibold leading-snug">{u.name}</p>
            <div className="mt-2 flex items-center gap-2">
              <EmployeeAvatar employee={head} size="xs" />
              <span className={cn("min-w-0 flex-1 truncate text-[11.5px]", pres ? "text-white/85" : "text-muted-foreground")}>{head?.name ?? "Responsável por designar"}</span>
              <span className={cn("flex items-center gap-0.5 text-[11px] tabular-nums", pres ? "text-white/80" : "text-muted-foreground")}><Users className="size-3" />{counts.get(u.id)}</span>
            </div>
          </button>
          {children.length > 0 && (
            <button onClick={(e) => { e.stopPropagation(); toggle(u.id); }} onPointerDown={(e) => e.stopPropagation()} aria-label={open ? "Recolher" : "Expandir"} className="absolute -bottom-3 left-1/2 z-10 grid h-6 min-w-6 -translate-x-1/2 place-items-center rounded-full border border-border bg-card px-1.5 text-[11px] font-medium text-muted-foreground shadow-card hover:text-primary">
              {open ? <Minus className="size-3" /> : <span className="flex items-center gap-0.5"><Plus className="size-3" />{children.length}</span>}
            </button>
          )}
        </div>
        {open && children.length > 0 && <ul>{children.map(renderNode)}</ul>}
      </li>
    );
  };

  return (
    <div className="space-y-4">
      <PageHeader eyebrow="Estrutura" title="Organograma" description="Estrutura orgânica da ALFA 5, S.A. — dados de demonstração, editáveis em memória." />
      <Card className="flex flex-wrap items-center gap-2 p-3">
        <SearchInput value={q} onChange={setQ} placeholder="Pesquisar unidade ou pessoa…" className="w-full sm:w-72" />
        {q && <span className="text-xs text-muted-foreground">{matches.size} unidade(s) encontrada(s)</span>}
        {view === "arvore" && (
          <div className="flex items-center gap-1">
            <Button variant="outline" size="sm" onClick={expandAll}>Expandir tudo</Button>
            <Button variant="outline" size="sm" onClick={collapse}>Recolher</Button>
          </div>
        )}
        <div className="ml-auto"><ViewToggle value={view} onChange={setView} options={[{ value: "arvore", label: "Árvore", icon: <Network /> }, { value: "lista", label: "Lista", icon: <ListTree /> }, { value: "grelha", label: "Grelha", icon: <LayoutGrid /> }]} /></div>
      </Card>

      <div className={cn("grid gap-4", selected && "xl:grid-cols-[minmax(0,1fr)_360px]")}>
        {view === "arvore" && (
          <Card className="relative overflow-hidden">
            <div ref={viewport} className="bg-dots relative h-[640px] cursor-grab touch-none select-none active:cursor-grabbing"
              onPointerDown={(e) => { (e.target as HTMLElement).setPointerCapture?.(e.pointerId); drag.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y }; }}
              onPointerMove={(e) => { if (!drag.current) return; setPan({ x: drag.current.px + e.clientX - drag.current.x, y: drag.current.py + e.clientY - drag.current.y }); }}
              onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}
              onWheel={(e) => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); setZoom((z) => Math.max(0.3, Math.min(1.6, z - e.deltaY * 0.0015))); }}>
              <div ref={inner} className="org-tree absolute left-0 top-0 w-max origin-top-left px-6 pb-10 pt-2 transition-transform duration-150" style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}>
                {root && <ul>{renderNode(root)}</ul>}
              </div>
            </div>
            <div className="absolute bottom-3 left-3 flex flex-col gap-1 rounded-lg border border-border bg-card p-1 shadow-card">
              <Tooltip content="Ampliar" side="right"><Button variant="ghost" size="icon-sm" aria-label="Ampliar" onClick={() => setZoom((z) => Math.min(1.6, z + 0.1))}><Plus /></Button></Tooltip>
              <Tooltip content="Reduzir" side="right"><Button variant="ghost" size="icon-sm" aria-label="Reduzir" onClick={() => setZoom((z) => Math.max(0.3, z - 0.1))}><Minus /></Button></Tooltip>
              <Tooltip content="Ajustar ao ecrã" side="right"><Button variant="ghost" size="icon-sm" aria-label="Ajustar" onClick={() => fit()}><Maximize /></Button></Tooltip>
              <Tooltip content="Repor" side="right"><Button variant="ghost" size="icon-sm" aria-label="Repor" onClick={() => { setZoom(1); setPan({ x: 20, y: 20 }); }}><RotateCcw /></Button></Tooltip>
            </div>
            <div className="absolute bottom-3 right-3 hidden flex-wrap gap-2 rounded-lg border border-border bg-card/95 px-3 py-1.5 text-[11px] text-muted-foreground shadow-card md:flex">
              {(["presidencia", "orgao", "gabinete", "administracao", "departamento", "seccao"] as const).map((k) => <span key={k} className="flex items-center gap-1"><span className={cn("size-2.5 rounded-sm border-t-4", KIND_STYLE[k].split(" ")[0])} />{UNIT_KIND_LABEL[k]}</span>)}
              <span className="border-l border-border pl-2">Arraste para mover · Ctrl + roda para zoom</span>
            </div>
          </Card>
        )}

        {view === "lista" && (
          <Card className="divide-y divide-border">
            {root && <ListRow u={root} depth={0} units={units} empMap={empMap} counts={counts} selected={selected} onSelect={setSelected} expanded={expanded} toggle={toggle} matches={matches} />}
          </Card>
        )}

        {view === "grelha" && (
          <div className="space-y-5">
            {units.filter((u) => ["presidencia", "administracao", "gabinete", "orgao"].includes(u.kind)).map((top) => {
              const deps = getChildren(units, top.id).filter((c) => c.kind === "departamento");
              return (
                <div key={top.id}>
                  <button onClick={() => setSelected(top.id)} className="mb-2 flex items-center gap-2 text-[14px] font-semibold hover:text-primary"><Building2 className="size-4 text-primary" />{top.name}<span className="text-xs font-normal text-muted-foreground">{counts.get(top.id)} colaboradores</span></button>
                  {deps.length > 0 ? (
                    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                      {deps.map((d) => { const head = empMap.get(d.headId ?? ""); const secs = getChildren(units, d.id); return (
                        <button key={d.id} onClick={() => setSelected(d.id)} className={cn("rounded-xl border border-border border-t-4 bg-card p-4 text-left shadow-card transition hover:-translate-y-0.5 hover:shadow-pop", KIND_STYLE.departamento, selected === d.id && "ring-2 ring-primary", matches.has(d.id) && "ring-2 ring-[#d4a017]")}>
                          <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{d.code}</p>
                          <p className="font-semibold leading-snug">{d.name}</p>
                          <p className="mt-2 flex items-center gap-2 text-[12.5px] text-muted-foreground"><EmployeeAvatar employee={head} size="xs" />{head?.name}</p>
                          <p className="mt-2 text-xs text-muted-foreground">{secs.length} secções · {counts.get(d.id)} colaboradores</p>
                        </button>
                      ); })}
                    </div>
                  ) : <p className="text-[13px] text-muted-foreground">Órgão sem departamentos subordinados.</p>}
                </div>
              );
            })}
          </div>
        )}

        {selected && <UnitPanel unitId={selected} onClose={() => setSelected(null)} onSelect={setSelected} />}
      </div>
    </div>
  );
}

function ListRow({ u, depth, units, empMap, counts, selected, onSelect, expanded, toggle, matches }: { u: OrganizationalUnit; depth: number; units: OrganizationalUnit[]; empMap: Map<string, Employee>; counts: Map<string, number>; selected: string | null; onSelect: (id: string) => void; expanded: Set<string>; toggle: (id: string) => void; matches: Set<string> }) {
  const children = getChildren(units, u.id);
  const open = expanded.has(u.id);
  const head = empMap.get(u.headId ?? "");
  return (
    <>
      <div className={cn("flex items-center gap-2 py-2 pr-4 transition hover:bg-muted/40", selected === u.id && "bg-accent/60", matches.has(u.id) && "bg-warning-soft/40")} style={{ paddingLeft: 12 + depth * 22 }}>
        {children.length ? <button onClick={() => toggle(u.id)} aria-label={open ? "Recolher" : "Expandir"} className="grid size-6 place-items-center rounded hover:bg-muted">{open ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}</button> : <span className="size-6" />}
        <button onClick={() => onSelect(u.id)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
          <span className="min-w-0 flex-1"><span className="block truncate text-[13.5px] font-medium">{u.name}</span><span className="text-xs text-muted-foreground">{UNIT_KIND_LABEL[u.kind]} · {u.code}</span></span>
          <span className="hidden items-center gap-1.5 text-xs text-muted-foreground sm:flex"><EmployeeAvatar employee={head} size="xs" />{head?.name}</span>
          <Badge tone="neutral"><Users className="size-3" />{counts.get(u.id)}</Badge>
        </button>
      </div>
      {open && children.map((c) => <ListRow key={c.id} u={c} depth={depth + 1} units={units} empMap={empMap} counts={counts} selected={selected} onSelect={onSelect} expanded={expanded} toggle={toggle} matches={matches} />)}
    </>
  );
}

export function UnitPanel({ unitId, onClose, onSelect }: { unitId: string; onClose: () => void; onSelect: (id: string) => void }) {
  const ctx = useAccess();
  const units = useData((s) => s.units);
  const employees = useData((s) => s.employees);
  const documents = useData((s) => s.documents);
  const processes = useData((s) => s.processes);
  const u = units.find((x) => x.id === unitId);
  if (!u) return null;
  const ids = getSubtreeIds(units, u.id);
  const head = employees.find((e) => e.id === u.headId);
  const members = employees.filter((e) => e.unitId === u.id);
  const total = employees.filter((e) => ids.has(e.unitId)).length;
  const children = getChildren(units, u.id);
  const path = getAncestors(units, u.id).reverse();
  const openDocs = documents.filter((d) => ids.has(d.unitId) && isDocOpen(d)).length;
  const procs = processes.filter((p) => ids.has(p.originUnitId) && isProcActive(p)).length;
  return (
    <Card className="h-fit overflow-hidden xl:sticky xl:top-20">
      <div className="flex items-start justify-between gap-2 border-b border-border p-4">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{UNIT_KIND_LABEL[u.kind]} · {u.code}</p>
          <h2 className="text-[16px] font-semibold leading-snug">{u.name}</h2>
          {path.length > 0 && <p className="mt-0.5 text-xs text-muted-foreground">{path.map((p) => p.shortName).join(" › ")}</p>}
        </div>
        <Button variant="ghost" size="icon-sm" aria-label="Fechar painel" onClick={onClose}><X /></Button>
      </div>
      <div className="space-y-4 p-4">
        {u.description && <p className="text-[13px] leading-relaxed text-muted-foreground">{u.description}</p>}
        <div className="flex items-center gap-3 rounded-lg border border-border p-3">
          <EmployeeAvatar employee={head} size="md" />
          <div className="min-w-0"><p className="text-xs text-muted-foreground">Responsável</p>{head ? <Link href={`/funcionarios/${head.id}`} className="block truncate text-[13.5px] font-medium hover:text-primary">{head.name}</Link> : <p className="text-[13.5px]">Por designar</p>}<p className="truncate text-xs text-muted-foreground">{head?.position}</p></div>
        </div>
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-lg bg-muted/60 p-2"><p className="text-lg font-semibold tabular-nums">{total}</p><p className="text-[11px] text-muted-foreground">Colaboradores</p></div>
          <div className="rounded-lg bg-muted/60 p-2"><p className="text-lg font-semibold tabular-nums">{openDocs}</p><p className="text-[11px] text-muted-foreground">Docs. em aberto</p></div>
          <div className="rounded-lg bg-muted/60 p-2"><p className="text-lg font-semibold tabular-nums">{procs}</p><p className="text-[11px] text-muted-foreground">Processos</p></div>
        </div>
        {children.length > 0 && (
          <div>
            <p className="mb-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">Unidades subordinadas</p>
            <ul className="space-y-1">{children.map((c) => <li key={c.id}><button onClick={() => onSelect(c.id)} className="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-[13px] hover:bg-muted"><span className="truncate">{c.name}</span><ChevronRight className="size-3.5 text-muted-foreground" /></button></li>)}</ul>
          </div>
        )}
        {members.length > 0 && (
          <div>
            <p className="mb-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">Colaboradores directos ({members.length})</p>
            <ul className="max-h-56 space-y-1 overflow-y-auto scrollbar-thin">{members.slice(0, 20).map((e) => <li key={e.id}><Link href={`/funcionarios/${e.id}`} className="flex items-center gap-2 rounded-md px-2 py-1.5 text-[13px] hover:bg-muted"><EmployeeAvatar employee={e} size="xs" /><span className="min-w-0 flex-1 truncate">{e.name}</span><span className="truncate text-[11px] text-muted-foreground">{e.position.split(" ").slice(0, 3).join(" ")}</span></Link></li>)}</ul>
          </div>
        )}
        <div className="flex flex-wrap gap-2 border-t border-border pt-3">
          <Button size="sm" variant="outline" asChild><Link href={`/departamentos/${u.id}`}><Building2 /> Ficha da unidade</Link></Button>
          <Button size="sm" variant="outline" asChild><Link href={`/documentos?departamento=${u.id}`}><FileText /> Documentos</Link></Button>
          <Button size="sm" variant="outline" asChild><Link href={`/processos?departamento=${u.id}`}><FolderKanban /> Processos</Link></Button>
          {can(ctx, "configurar_departamentos") && <Button size="sm" asChild><Link href={`/configuracoes/departamentos?id=${u.id}`}><PenLine /> Editar</Link></Button>}
        </div>
      </div>
    </Card>
  );
}
