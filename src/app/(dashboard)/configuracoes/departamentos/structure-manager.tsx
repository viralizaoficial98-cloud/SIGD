"use client";
import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { ChevronDown, ChevronRight, ExternalLink, MoveRight, Network, PenLine, Plus, Power, UserCheck } from "lucide-react";
import { EmployeeAvatar } from "@/components/common/avatar";
import { PageHeader } from "@/components/common/page-header";
import { SearchInput } from "@/components/common/search-input";
import { MoveUnitDialog, SetHeadDialog, UnitFormDialog } from "@/components/organization/unit-dialogs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/menu";
import { useAccess } from "@/hooks/use-access";
import { getAncestors, getChildren, getSubtreeIds, UNIT_KIND_LABEL } from "@/lib/org";
import { can } from "@/lib/permissions";
import { normalize } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import { services } from "@/services";
import { useData } from "@/stores/data-store";
import type { OrganizationalUnit } from "@/types";

export function StructureManager() {
  const sp = useSearchParams();
  const ctx = useAccess();
  const units = useData((s) => s.units);
  const employees = useData((s) => s.employees);
  const focus = sp.get("id");
  const [expanded, setExpanded] = React.useState<Set<string>>(() => {
    const s = new Set(units.filter((u) => u.kind !== "departamento" && u.kind !== "seccao").map((u) => u.id));
    if (focus) getAncestors(units, focus).forEach((a) => s.add(a.id));
    return s;
  });
  const [q, setQ] = React.useState("");
  const [dlg, setDlg] = React.useState<{ kind: "editar" | "mover" | "chefe" | "nova"; unit: OrganizationalUnit | null; parent?: string } | null>(null);
  const editable = can(ctx, "departamentos.administrar");
  const root = units.find((u) => u.parentId === null);
  const n = normalize(q);
  const matchIds = React.useMemo(() => {
    if (!n) return null;
    const s = new Set<string>();
    units.forEach((u) => { if (normalize(`${u.name} ${u.code}`).includes(n)) { s.add(u.id); getAncestors(units, u.id).forEach((a) => s.add(a.id)); } });
    return s;
  }, [n, units]);

  React.useEffect(() => { if (focus) document.getElementById(`unit-${focus}`)?.scrollIntoView({ block: "center" }); }, [focus]);

  const Row = ({ u, depth }: { u: OrganizationalUnit; depth: number }) => {
    if (matchIds && !matchIds.has(u.id)) return null;
    const kids = getChildren(units, u.id);
    const open = expanded.has(u.id) || !!matchIds;
    const head = employees.find((e) => e.id === u.headId);
    const count = employees.filter((e) => getSubtreeIds(units, u.id).has(e.unitId)).length;
    return (
      <>
        <div id={`unit-${u.id}`} className={cn("flex items-center gap-2 py-2 pr-3 transition hover:bg-muted/40", !u.active && "opacity-60", focus === u.id && "bg-accent/60")} style={{ paddingLeft: 10 + depth * 22 }}>
          {kids.length ? <button aria-label={open ? "Recolher" : "Expandir"} onClick={() => setExpanded((p) => { const s = new Set(p); if (s.has(u.id)) s.delete(u.id); else s.add(u.id); return s; })} className="grid size-6 place-items-center rounded hover:bg-muted">{open ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}</button> : <span className="size-6" />}
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13.5px] font-medium">{u.name} {!u.active && <Badge tone="muted" className="ml-1">Inactiva</Badge>}</p>
            <p className="text-xs text-muted-foreground">{UNIT_KIND_LABEL[u.kind]} · <span className="font-mono">{u.code}</span> · {count} pessoas</p>
          </div>
          <span className="hidden w-56 items-center gap-1.5 truncate text-xs text-muted-foreground md:flex"><EmployeeAvatar employee={head} size="xs" />{head?.name ?? "Por designar"}</span>
          <DropdownMenu>
            <DropdownMenuTrigger asChild><Button variant="ghost" size="sm">Acções <ChevronDown /></Button></DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem asChild><Link href={`/departamentos/${u.id}`}><ExternalLink /> Abrir ficha</Link></DropdownMenuItem>
              {editable && <>
                <DropdownMenuItem onSelect={() => setDlg({ kind: "editar", unit: u })}><PenLine /> Editar</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => setDlg({ kind: "chefe", unit: u })}><UserCheck /> Designar responsável</DropdownMenuItem>
                {u.kind !== "seccao" && <DropdownMenuItem onSelect={() => setDlg({ kind: "nova", unit: null, parent: u.id })}><Plus /> Criar subunidade</DropdownMenuItem>}
                {u.parentId && <>
                  <DropdownMenuItem onSelect={() => setDlg({ kind: "mover", unit: u })}><MoveRight /> Mover</DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem destructive={u.active} onSelect={() => { services.departments.toggleActive(u.id); toast.success(u.active ? "Unidade desactivada" : "Unidade activada"); }}><Power /> {u.active ? "Desactivar" : "Activar"}</DropdownMenuItem>
                </>}
              </>}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        {open && kids.map((k) => <Row key={k.id} u={k} depth={depth + 1} />)}
      </>
    );
  };

  return (
    <div className="space-y-4">
      <PageHeader eyebrow="Administração" title="Estrutura organizacional" description="Criar, editar, mover e desactivar unidades orgânicas. Alterações reflectidas de imediato no organograma (em memória)." actions={<>
        <Button variant="outline" asChild><Link href="/organograma"><Network /> Organograma</Link></Button>
        {editable && <Button onClick={() => setDlg({ kind: "nova", unit: null })}><Plus /> Nova unidade</Button>}
      </>} />
      <Card className="flex flex-wrap items-center gap-2 p-3">
        <SearchInput value={q} onChange={setQ} placeholder="Pesquisar unidade ou código…" className="w-full sm:w-80" />
        <Button variant="ghost" size="sm" onClick={() => setExpanded(new Set(units.map((u) => u.id)))}>Expandir tudo</Button>
        <Button variant="ghost" size="sm" onClick={() => setExpanded(new Set(root ? [root.id] : []))}>Recolher</Button>
        <span className="ml-auto text-xs text-muted-foreground">{units.filter((u) => u.active).length} unidades activas · {units.length} no total</span>
      </Card>
      <Card className="divide-y divide-border/60">{root && <Row u={root} depth={0} />}</Card>

      <UnitFormDialog open={dlg?.kind === "editar" || dlg?.kind === "nova"} onOpenChange={(v) => !v && setDlg(null)} unit={dlg?.kind === "editar" ? dlg.unit : null} defaultParentId={dlg?.parent} />
      <MoveUnitDialog open={dlg?.kind === "mover"} onOpenChange={(v) => !v && setDlg(null)} unit={dlg?.kind === "mover" ? dlg.unit : null} />
      <SetHeadDialog open={dlg?.kind === "chefe"} onOpenChange={(v) => !v && setDlg(null)} unit={dlg?.kind === "chefe" ? dlg.unit : null} />
    </div>
  );
}
