"use client";
import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Archive, ChevronRight, Folder, FolderPlus, HardDrive, Home, LayoutGrid, List, ShieldCheck } from "lucide-react";
import { DOCUMENT_TYPES } from "@/config/document-types";
import { ConfidentialityBadge, StatusBadge } from "@/components/common/badges";
import { EmptyState } from "@/components/common/empty-state";
import { FileIcon } from "@/components/common/file-icon";
import { ViewToggle } from "@/components/common/filters";
import { MetricCard } from "@/components/common/metric-card";
import { PageHeader } from "@/components/common/page-header";
import { SearchInput } from "@/components/common/search-input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/input";
import { useAccess } from "@/hooks/use-access";
import { useLookups, useVisibleDocuments } from "@/hooks/use-visible";
import { can } from "@/lib/permissions";
import { getDepartmentOf } from "@/lib/org";
import { formatDate } from "@/lib/utils/dates";
import { formatBytes, normalize } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import { services } from "@/services";
import { useData } from "@/stores/data-store";
import type { Document } from "@/types";

export default function ArquivoPage() {
  const ctx = useAccess();
  const docs = useVisibleDocuments();
  const units = useData((s) => s.units);
  const folders = useData((s) => s.folders);
  const { unit } = useLookups();
  const [path, setPath] = React.useState<string[]>([]);
  const [q, setQ] = React.useState("");
  const [view, setView] = React.useState<"grelha" | "lista">("grelha");
  const [newOpen, setNewOpen] = React.useState(false);
  const [name, setName] = React.useState("");

  const archived = React.useMemo(() => docs.filter((d) => ["arquivado", "concluido", "aprovado", "assinado"].includes(d.status)), [docs]);
  const yearOf = (d: Document) => String(new Date(d.archivedAt ?? d.updatedAt).getFullYear());
  const depOf = React.useCallback((d: Document) => getDepartmentOf(units, d.unitId)?.id ?? d.unitId, [units]);

  const level = path.length;
  const inPath = archived.filter((d) => (level < 1 || yearOf(d) === path[0]) && (level < 2 || depOf(d) === path[1]) && (level < 3 || d.typeId === path[2]));
  const group = (key: (d: Document) => string, label: (k: string) => string) => {
    const m = new Map<string, number>();
    inPath.forEach((d) => m.set(key(d), (m.get(key(d)) ?? 0) + 1));
    return Array.from(m, ([k, n]) => ({ key: k, label: label(k), count: n })).sort((a, b) => (level === 0 ? b.key.localeCompare(a.key) : a.label.localeCompare(b.label)));
  };
  const sub = level === 0 ? group(yearOf, (k) => `Ano ${k}`) : level === 1 ? group(depOf, (k) => unit.get(k)?.name ?? k) : level === 2 ? group((d) => d.typeId, (k) => DOCUMENT_TYPES[k as keyof typeof DOCUMENT_TYPES].name) : [];
  const custom = folders.filter((f) => f.parentId === path.join("/"));
  const crumbLabel = (i: number) => i === 0 ? path[0] : i === 1 ? unit.get(path[1])?.shortName ?? path[1] : DOCUMENT_TYPES[path[2] as keyof typeof DOCUMENT_TYPES]?.name ?? path[i];
  const searchResults = q ? archived.filter((d) => normalize(`${d.reference} ${d.title} ${d.keywords.join(" ")}`).includes(normalize(q))) : null;
  const filesHere = searchResults ?? (level >= 3 ? inPath : []);
  const totalSize = archived.reduce((a, d) => a + d.pages * 180_000 + d.attachments.reduce((x, y) => x + y.size, 0), 0);

  return (
    <div className="space-y-4">
      <PageHeader eyebrow="Gestão documental" title="Arquivo digital" description="Documentos aprovados, concluídos e arquivados, organizados por ano, departamento e tipo." actions={can(ctx, "arquivar") || ctx?.role.id === "secretariado" ? <Button variant="outline" onClick={() => setNewOpen(true)}><FolderPlus /> Nova pasta</Button> : null} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricCard label="Documentos no arquivo" value={archived.length} icon={<Archive />} />
        <MetricCard label="Arquivados formalmente" value={archived.filter((d) => d.status === "arquivado").length} icon={<ShieldCheck />} />
        <MetricCard label="Volume estimado" value={totalSize / 1_048_576} decimals={1} suffix=" MB" icon={<HardDrive />} hint="estimativa fictícia" />
        <MetricCard label="Pastas personalizadas" value={folders.length} icon={<Folder />} />
      </div>
      <Card className="flex flex-wrap items-center gap-2 p-3">
        <nav aria-label="Caminho" className="flex min-w-0 flex-1 flex-wrap items-center gap-1 text-[13px]">
          <button onClick={() => setPath([])} className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 font-medium hover:bg-muted"><Home className="size-3.5" /> Arquivo</button>
          {path.map((p, i) => (
            <React.Fragment key={i}><ChevronRight className="size-3.5 text-muted-foreground" /><button onClick={() => setPath(path.slice(0, i + 1))} className="rounded-md px-1.5 py-1 hover:bg-muted">{crumbLabel(i)}</button></React.Fragment>
          ))}
        </nav>
        <SearchInput value={q} onChange={setQ} placeholder="Pesquisar no arquivo…" className="w-full sm:w-64" />
        <ViewToggle value={view} onChange={setView} options={[{ value: "grelha", label: "Grelha", icon: <LayoutGrid /> }, { value: "lista", label: "Lista", icon: <List /> }]} />
      </Card>

      {!searchResults && (sub.length > 0 || custom.length > 0) && (
        <div className={cn(view === "grelha" ? "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6" : "space-y-1")}>
          {sub.map((s) => (
            <button key={s.key} onClick={() => setPath([...path, s.key])} className={cn("group text-left transition", view === "grelha" ? "rounded-xl border border-border bg-card p-4 shadow-card hover:-translate-y-0.5 hover:shadow-pop" : "flex w-full items-center gap-3 rounded-lg px-3 py-2 hover:bg-muted")}>
              <Folder className={cn("fill-[#f5e3a3] text-[#d4a017] dark:fill-[#4a3d12]", view === "grelha" ? "size-10" : "size-5")} />
              <span className={cn(view === "grelha" ? "mt-2 block" : "flex-1")}><span className="line-clamp-2 text-[13.5px] font-medium">{s.label}</span><span className="text-xs text-muted-foreground">{s.count} documentos</span></span>
            </button>
          ))}
          {custom.map((f) => (
            <div key={f.id} className={cn(view === "grelha" ? "rounded-xl border border-dashed border-border bg-card p-4" : "flex items-center gap-3 rounded-lg px-3 py-2")}>
              <Folder className={cn("text-primary", view === "grelha" ? "size-10" : "size-5")} />
              <p className={cn("text-[13.5px] font-medium", view === "grelha" && "mt-2")}>{f.name}</p>
              <p className="text-xs text-muted-foreground">Pasta vazia · criada a {formatDate(f.createdAt)}</p>
            </div>
          ))}
        </div>
      )}

      {(searchResults || level >= 3) && (
        filesHere.length === 0 ? <Card><EmptyState icon={<Archive />} title="Sem documentos" description={q ? "Nenhum documento arquivado corresponde à pesquisa." : undefined} /></Card> : (
          <Card className="divide-y divide-border">
            {filesHere.map((d) => (
              <Link key={d.id} href={`/documentos/${d.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-muted/40">
                <FileIcon kind={d.fileKind} size="sm" />
                <div className="min-w-0 flex-1"><p className="truncate text-[13.5px] font-medium">{d.title}</p><p className="truncate font-mono text-[11.5px] text-muted-foreground">{d.reference} · {unit.get(d.unitId)?.shortName} · {formatBytes(d.pages * 180_000)}</p></div>
                <span className="hidden text-xs text-muted-foreground md:block">Conservação: {d.retentionYears} anos{d.archivedAt ? ` · desde ${formatDate(d.archivedAt)}` : ""}</span>
                <ConfidentialityBadge level={d.confidentiality} compact />
                <StatusBadge status={d.status} />
              </Link>
            ))}
          </Card>
        )
      )}
      {!searchResults && level < 3 && sub.length === 0 && custom.length === 0 && <Card><EmptyState icon={<Folder />} title="Pasta vazia" /></Card>}
      <p className="text-xs text-muted-foreground">O arquivo apresenta apenas documentos acessíveis ao seu perfil. Os prazos de conservação são indicativos e configuráveis nas definições.</p>

      <Dialog open={newOpen} onOpenChange={setNewOpen}>
        <DialogContent size="sm">
          <DialogHeader title="Nova pasta" description={`Em: Arquivo${path.length ? " / " + path.map((_, i) => crumbLabel(i)).join(" / ") : ""}`} icon={<FolderPlus />} />
          <DialogBody><Field label="Nome da pasta" htmlFor="fd-name" required><Input id="fd-name" value={name} onChange={(e) => setName(e.target.value)} /></Field></DialogBody>
          <DialogFooter><Button variant="outline" onClick={() => setNewOpen(false)}>Cancelar</Button><Button disabled={name.trim().length < 2} onClick={() => { services.administration.createFolder(name.trim(), path.join("/")); toast.success("Pasta criada"); setName(""); setNewOpen(false); }}>Criar</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
