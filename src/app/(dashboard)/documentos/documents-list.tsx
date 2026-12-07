"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "sonner";
import { Copy, Download, FileDown, FilePlus2, Folder, FolderOpen, LayoutGrid, List, MoreHorizontal, Paperclip, Star, Archive, Eye, Clock } from "lucide-react";
import { DOCUMENT_TYPES } from "@/config/document-types";
import { CONFIDENTIALITY, DOCUMENT_STATUS, PRIORITY } from "@/config/labels";
import { EmployeeAvatar } from "@/components/common/avatar";
import { ConfidentialityBadge, DeadlineBadge, PriorityBadge, StatusBadge } from "@/components/common/badges";
import { DataTable } from "@/components/common/data-table";
import { EmptyState } from "@/components/common/empty-state";
import { FileIcon } from "@/components/common/file-icon";
import { ClearFilters, FilterSelect, useUrlFilters, ViewToggle } from "@/components/common/filters";
import { PageHeader } from "@/components/common/page-header";
import { Highlight, SearchInput } from "@/components/common/search-input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/menu";
import { useAccess } from "@/hooks/use-access";
import { useSimulatedLoading } from "@/hooks/use-mounted";
import { useLookups, useVisibleDocuments } from "@/hooks/use-visible";
import { getDepartmentOf } from "@/lib/org";
import { can } from "@/lib/permissions";
import { isDocOpen, isDocOverdue } from "@/lib/metrics";
import { formatDate } from "@/lib/utils/dates";
import { downloadCsv, downloadDemoDocument } from "@/lib/utils/download";
import { normalize } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import { services } from "@/services";
import { useData } from "@/stores/data-store";
import type { Document } from "@/types";

const FILTER_KEYS = ["estado", "tipo", "departamento", "prioridade", "confidencialidade", "filtro", "q", "aba"] as const;

const MY_TABS = [
  { key: "", label: "Criados por mim" },
  { key: "enviados", label: "Enviados" },
  { key: "recebidos", label: "Recebidos" },
  { key: "favoritos", label: "Favoritos" },
] as const;
type View = "tabela" | "grelha" | "pastas";

export function DocumentActionsMenu({ doc, align = "end" }: { doc: Document; align?: "end" | "start" }) {
  const router = useRouter();
  const ctx = useAccess();
  const { unit } = useLookups();
  const me = ctx?.employee.id ?? "";
  const fav = doc.favoriteOf.includes(me);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label="Acções do documento" onClick={(e) => e.stopPropagation()}><MoreHorizontal /></Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align={align} onClick={(e) => e.stopPropagation()}>
        <DropdownMenuItem onSelect={() => router.push(`/documentos/${doc.id}`)}><Eye /> Abrir documento</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => { const on = services.documents.toggleFavorite(doc.id); toast.success(on ? "Adicionado aos favoritos" : "Removido dos favoritos"); }}><Star className={cn(fav && "fill-current text-[#d4a017]")} /> {fav ? "Remover dos favoritos" : "Adicionar aos favoritos"}</DropdownMenuItem>
        {can(ctx, "documentos.elaborar") && <DropdownMenuItem onSelect={() => { const c = services.documents.duplicate(doc.id); toast.success("Documento duplicado como rascunho", { description: c.reference }); router.push(`/documentos/${c.id}`); }}><Copy /> Duplicar</DropdownMenuItem>}
        <DropdownMenuItem onSelect={() => { downloadDemoDocument({ reference: doc.reference, title: doc.title, unit: unit.get(doc.unitId)?.name ?? "", date: formatDate(doc.createdAt), contentHtml: doc.content }); services.documents.registerAccess(doc.id, "download"); toast.success("Descarga iniciada"); }}><Download /> Descarregar cópia</DropdownMenuItem>
        {can(ctx, "arquivo.administrar") && !["arquivado", "rascunho"].includes(doc.status) && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => { services.documents.archive(doc.id); toast.success("Documento arquivado", { description: doc.reference }); }}><Archive /> Arquivar</DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function DocumentsList({ mode = "todos" }: { mode?: "todos" | "favoritos" | "meus" }) {
  const router = useRouter();
  const ctx = useAccess();
  const all = useVisibleDocuments();
  const units = useData((s) => s.units);
  const { employee, unit } = useLookups();
  const { values: f, set, clear, active } = useUrlFilters(FILTER_KEYS);
  const [view, setView] = React.useState<View>("tabela");
  const [folder, setFolder] = React.useState<string | null>(null);
  const loading = useSimulatedLoading(350);
  const me = ctx?.employee.id ?? "";
  const now = React.useMemo(() => new Date(), []);

  const inbox = useData((s) => s.inbox);
  const receivedIds = React.useMemo(() => new Set(inbox.filter((i) => i.recipientId === me && i.senderId !== me && i.entityType === "documento").map((i) => i.entityId)), [inbox, me]);
  const deptOf = React.useCallback((d: Document) => getDepartmentOf(units, d.unitId)?.id ?? d.unitId, [units]);

  const filtered = React.useMemo(() => {
    const q = normalize(f.q);
    return all
      .filter((d) => mode !== "favoritos" || d.favoriteOf.includes(me))
      .filter((d) => {
        if (mode !== "meus") return true;
        if (f.aba === "favoritos") return d.favoriteOf.includes(me);
        if (f.aba === "enviados") return d.status !== "rascunho" && (d.authorId === me || d.history.some((h) => h.actorId === me && h.kind === "encaminhamento"));
        if (f.aba === "recebidos") return d.authorId !== me && (d.responsibleId === me || receivedIds.has(d.id));
        return d.authorId === me;
      })
      .filter((d) => !f.estado || d.status === f.estado)
      .filter((d) => !f.tipo || d.typeId === f.tipo)
      .filter((d) => !f.departamento || deptOf(d) === f.departamento || d.unitId === f.departamento)
      .filter((d) => !f.prioridade || d.priority === f.prioridade)
      .filter((d) => !f.confidencialidade || String(d.confidentiality) === f.confidencialidade)
      .filter((d) => {
        if (!f.filtro) return true;
        if (f.filtro === "atrasados") return isDocOverdue(d, now);
        if (f.filtro === "abertos") return isDocOpen(d);
        if (f.filtro === "meus") return d.authorId === me || d.responsibleId === me;
        if (f.filtro === "recentes") return now.getTime() - new Date(d.updatedAt).getTime() < 7 * 86400000;
        return true;
      })
      .filter((d) => !q || normalize(`${d.reference} ${d.title} ${d.subject} ${d.keywords.join(" ")} ${employee.get(d.responsibleId)?.name ?? ""}`).includes(q))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [all, f, mode, me, deptOf, employee, now, receivedIds]);

  const deptOptions = React.useMemo(() => {
    const ids = Array.from(new Set(all.map(deptOf)));
    return ids.map((id) => ({ value: id, label: unit.get(id)?.shortName ?? id })).sort((a, b) => a.label.localeCompare(b.label));
  }, [all, deptOf, unit]);

  const columns = React.useMemo<ColumnDef<Document, unknown>[]>(() => [
    {
      id: "titulo", header: "Documento", accessorFn: (d) => d.title,
      cell: ({ row: { original: d } }) => (
        <div className="flex min-w-[260px] items-center gap-3">
          <FileIcon kind={d.fileKind} size="sm" />
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 truncate font-medium">
              {d.favoriteOf.includes(me) && <Star className="size-3 shrink-0 fill-[#d4a017] text-[#d4a017]" />}
              <span className="truncate"><Highlight text={d.title} query={f.q} /></span>
            </p>
            <p className="truncate font-mono text-[11.5px] text-muted-foreground"><Highlight text={d.reference} query={f.q} />{d.attachments.length > 0 && <span className="ml-2 inline-flex items-center gap-0.5 font-sans"><Paperclip className="size-3" />{d.attachments.length}</span>}</p>
          </div>
        </div>
      ),
    },
    { id: "tipo", header: "Tipo", accessorFn: (d) => DOCUMENT_TYPES[d.typeId].name, cell: (c) => <span className="whitespace-nowrap text-muted-foreground">{c.getValue() as string}</span> },
    { id: "unidade", header: "Departamento", accessorFn: (d) => unit.get(deptOf(d))?.shortName, cell: (c) => <span className="whitespace-nowrap">{c.getValue() as string}</span> },
    { id: "resp", header: "Responsável", accessorFn: (d) => employee.get(d.responsibleId)?.name, cell: ({ row: { original: d } }) => <span className="flex items-center gap-2 whitespace-nowrap"><EmployeeAvatar employee={employee.get(d.responsibleId)} size="xs" />{employee.get(d.responsibleId)?.name.split(" ").slice(0, 2).join(" ")}</span> },
    { id: "estado", header: "Estado", accessorFn: (d) => d.status, cell: ({ row: { original: d } }) => <StatusBadge status={d.status} /> },
    { id: "prioridade", header: "Prioridade", accessorFn: (d) => PRIORITY[d.priority].weight, cell: ({ row: { original: d } }) => <PriorityBadge priority={d.priority} /> },
    { id: "prazo", header: "Prazo", accessorFn: (d) => d.deadline ?? "9999", cell: ({ row: { original: d } }) => <DeadlineBadge deadline={d.deadline} done={!isDocOpen(d)} /> },
    { id: "data", header: "Actualizado", accessorFn: (d) => d.updatedAt, cell: (c) => <span className="whitespace-nowrap text-muted-foreground">{formatDate(c.getValue() as string)}</span> },
    { id: "accoes", header: "", enableSorting: false, cell: ({ row: { original: d } }) => <DocumentActionsMenu doc={d} /> },
  ], [me, f.q, unit, employee, deptOf]);

  const exportCsv = () => {
    downloadCsv(filtered.map((d) => ({ Referência: d.reference, Título: d.title, Tipo: DOCUMENT_TYPES[d.typeId].name, Departamento: unit.get(deptOf(d))?.name, Responsável: employee.get(d.responsibleId)?.name, Estado: DOCUMENT_STATUS[d.status].label, Prioridade: PRIORITY[d.priority].label, Confidencialidade: CONFIDENTIALITY[d.confidentiality].label, Prazo: d.deadline ? formatDate(d.deadline) : "", Criado: formatDate(d.createdAt) })), "documentos");
    services.administration.logReport("Listagem de documentos", "csv");
    toast.success(`${filtered.length} documentos exportados (CSV)`);
  };

  const folders = React.useMemo(() => {
    const m = new Map<string, Document[]>();
    filtered.forEach((d) => { const k = deptOf(d); m.set(k, [...(m.get(k) ?? []), d]); });
    return Array.from(m, ([id, docs]) => ({ id, name: unit.get(id)?.name ?? id, docs })).sort((a, b) => a.name.localeCompare(b.name));
  }, [filtered, deptOf, unit]);

  const quick: { key: string; label: string }[] = [
    { key: "", label: "Todos" }, { key: "recentes", label: "Recentes" }, { key: "abertos", label: "Em tratamento" }, { key: "atrasados", label: "Em atraso" }, { key: "meus", label: "Os meus" },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow={mode === "meus" ? "Área de trabalho" : "Gestão documental"}
        title={mode === "favoritos" ? "Favoritos" : mode === "meus" ? "Meus Documentos" : "Documentos"}
        description={mode === "favoritos" ? "Documentos que marcou para acesso rápido." : mode === "meus" ? "Documentos que criou, enviou, recebeu ou marcou como favoritos." : `${all.length} documentos a que tem acesso.`}
        actions={
          <>
            {can(ctx, "relatorios.consultar") && <Button variant="outline" onClick={exportCsv}><FileDown /> Exportar CSV</Button>}
            {can(ctx, "documentos.elaborar") && <Button asChild><Link href="/documentos/novo"><FilePlus2 /> Novo documento</Link></Button>}
          </>
        }
      />

      {mode === "meus" && (
        <div className="scrollbar-none -mx-1 flex gap-1 overflow-x-auto px-1" role="tablist" aria-label="Meus documentos">
          {MY_TABS.map((t) => (
            <button key={t.key} role="tab" aria-selected={f.aba === t.key} onClick={() => set("aba", t.key)} className={cn("whitespace-nowrap rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition", f.aba === t.key ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground hover:text-foreground")}>{t.label}</button>
          ))}
        </div>
      )}
      {mode === "todos" && (
        <div className="scrollbar-none -mx-1 flex gap-1 overflow-x-auto px-1">
          {quick.map((q) => (
            <button key={q.key} onClick={() => set("filtro", q.key)} className={cn("whitespace-nowrap rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition", f.filtro === q.key ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground hover:text-foreground")}>{q.label}</button>
          ))}
        </div>
      )}

      <Card className="p-3">
        <div className="flex flex-wrap items-center gap-2">
          <SearchInput value={f.q} onChange={(v) => set("q", v)} placeholder="Pesquisar por referência, título, assunto, palavra-chave…" className="w-full md:w-80" />
          <FilterSelect label="Estado" value={f.estado} onChange={(v) => set("estado", v)} options={Object.entries(DOCUMENT_STATUS).map(([value, s]) => ({ value, label: s.label }))} />
          <FilterSelect label="Tipo" value={f.tipo} onChange={(v) => set("tipo", v)} options={Object.values(DOCUMENT_TYPES).map((t) => ({ value: t.id, label: t.name }))} />
          <FilterSelect label="Departamento" value={f.departamento} onChange={(v) => set("departamento", v)} options={deptOptions} />
          <FilterSelect label="Prioridade" value={f.prioridade} onChange={(v) => set("prioridade", v)} options={Object.entries(PRIORITY).map(([value, s]) => ({ value, label: s.label }))} />
          <ClearFilters show={active} onClick={clear} />
          <div className="ml-auto flex items-center gap-2">
            <span className="hidden text-xs text-muted-foreground sm:inline">{filtered.length} resultados</span>
            <ViewToggle<View> value={view} onChange={setView} options={[{ value: "tabela", label: "Tabela", icon: <List /> }, { value: "grelha", label: "Grelha", icon: <LayoutGrid /> }, { value: "pastas", label: "Pastas", icon: <Folder /> }]} />
          </div>
        </div>
      </Card>

      {view === "tabela" && (
        <Card className="overflow-hidden">
          <DataTable data={filtered} columns={columns} loading={loading} onRowClick={(d) => router.push(`/documentos/${d.id}`)} getRowId={(d) => d.id} emptyTitle="Nenhum documento encontrado" />
        </Card>
      )}

      {view === "grelha" && (filtered.length ? <DocGrid docs={filtered.slice(0, 60)} /> : <Card><EmptyState title="Nenhum documento encontrado" description="Ajuste os filtros ou a pesquisa." /></Card>)}

      {view === "pastas" && (
        <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
          <Card className="h-fit p-2">
            <p className="px-2 pb-1 pt-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">Pastas por departamento</p>
            {folders.map((fo) => (
              <button key={fo.id} onClick={() => setFolder(fo.id)} className={cn("flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-[13px] transition hover:bg-muted", folder === fo.id && "bg-accent text-accent-foreground")}>
                {folder === fo.id ? <FolderOpen className="size-4 text-primary" /> : <Folder className="size-4 text-[#d4a017]" />}
                <span className="min-w-0 flex-1 truncate">{fo.name}</span>
                <span className="text-xs tabular-nums text-muted-foreground">{fo.docs.length}</span>
              </button>
            ))}
          </Card>
          <div>
            {folder ? <DocGrid docs={folders.find((x) => x.id === folder)?.docs ?? []} /> : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
                {folders.map((fo) => (
                  <button key={fo.id} onClick={() => setFolder(fo.id)} className="group rounded-xl border border-border bg-card p-4 text-left shadow-card transition hover:-translate-y-0.5 hover:shadow-pop">
                    <Folder className="size-9 fill-[#f5e3a3] text-[#d4a017] transition group-hover:scale-105 dark:fill-[#4a3d12]" />
                    <p className="mt-2 line-clamp-2 text-[13.5px] font-medium">{fo.name}</p>
                    <p className="text-xs text-muted-foreground">{fo.docs.length} documentos</p>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function DocGrid({ docs }: { docs: Document[] }) {
  const { employee } = useLookups();
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
      {docs.map((d) => (
        <Link key={d.id} href={`/documentos/${d.id}`} className="group relative flex flex-col rounded-xl border border-border bg-card p-4 shadow-card transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-pop dark:hover:border-brand-700">
          <div className="flex items-start justify-between gap-2">
            <FileIcon kind={d.fileKind} />
            <div className="flex items-center gap-1" onClick={(e) => e.preventDefault()}><ConfidentialityBadge level={d.confidentiality} compact /><DocumentActionsMenu doc={d} /></div>
          </div>
          <p className="mt-3 line-clamp-2 min-h-[2.6em] text-[14px] font-medium leading-snug">{d.title}</p>
          <p className="mt-1 font-mono text-[11.5px] text-muted-foreground">{d.reference}</p>
          <div className="mt-3 flex flex-wrap items-center gap-1.5"><StatusBadge status={d.status} /><PriorityBadge priority={d.priority} /></div>
          <div className="mt-auto flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground" style={{ marginTop: 12 }}>
            <span className="flex items-center gap-1.5"><EmployeeAvatar employee={employee.get(d.responsibleId)} size="xs" />{employee.get(d.responsibleId)?.name.split(" ")[0]}</span>
            <span className="flex items-center gap-1"><Clock className="size-3" />{formatDate(d.updatedAt)}</span>
          </div>
        </Link>
      ))}
    </div>
  );
}
