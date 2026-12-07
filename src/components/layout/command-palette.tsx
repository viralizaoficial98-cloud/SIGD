"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { Command } from "cmdk";
import { Dialog as D } from "radix-ui";
import { Building2, CalendarDays, FileSignature, FileText, FolderKanban, History, ListChecks, Mail, Search, Users, CornerDownLeft, type LucideIcon } from "lucide-react";
import { NAVIGATION } from "@/config/navigation";
import { Highlight } from "@/components/common/search-input";
import { Kbd } from "@/components/ui/misc";
import { useAccess } from "@/hooks/use-access";
import { useVisibleContracts, useVisibleRegistries, useVisibleDocuments, useVisibleMeetings, useVisibleProcesses } from "@/hooks/use-visible";
import { canAccessRoute } from "@/lib/permissions";
import { cn } from "@/lib/utils/cn";
import { normalize } from "@/lib/utils/format";
import { useData } from "@/stores/data-store";
import { useSession } from "@/stores/session-store";

type Cat = "todos" | "documentos" | "processos" | "contratos" | "registos" | "funcionarios" | "departamentos" | "reunioes" | "tarefas";
const CATS: { id: Cat; label: string; icon: LucideIcon }[] = [
  { id: "todos", label: "Tudo", icon: Search },
  { id: "documentos", label: "Documentos", icon: FileText },
  { id: "processos", label: "Processos", icon: FolderKanban },
  { id: "contratos", label: "Contratos", icon: FileSignature },
  { id: "registos", label: "Protocolo e Correspondências", icon: Mail },
  { id: "funcionarios", label: "Funcionários", icon: Users },
  { id: "departamentos", label: "Departamentos", icon: Building2 },
  { id: "reunioes", label: "Reuniões", icon: CalendarDays },
  { id: "tarefas", label: "Tarefas", icon: ListChecks },
];

interface Result { id: string; cat: Cat; title: string; subtitle: string; href: string }

/** Pesquisa global (respeita as permissões simuladas). Exportada para testes. */
export function useGlobalSearch(query: string, cat: Cat) {
  const ctx = useAccess();
  const documents = useVisibleDocuments();
  const processes = useVisibleProcesses();
  const contracts = useVisibleContracts();
  const registries = useVisibleRegistries();
  const meetings = useVisibleMeetings();
  const employees = useData((s) => s.employees);
  const units = useData((s) => s.units);
  const tasks = useData((s) => s.tasks);
  return React.useMemo(() => {
    const q = normalize(query.trim());
    if (q.length < 2) return [] as Result[];
    const m = (...s: string[]) => s.some((x) => normalize(x).includes(q));
    const out: Result[] = [];
    const want = (c: Cat) => cat === "todos" || cat === c;
    if (want("documentos")) documents.filter((d) => m(d.reference, d.title, d.keywords.join(" "), d.category)).slice(0, 8).forEach((d) => out.push({ id: d.id, cat: "documentos", title: d.title, subtitle: d.reference, href: `/documentos/${d.id}` }));
    if (want("processos")) processes.filter((p) => m(p.reference, p.subject, p.type)).slice(0, 6).forEach((p) => out.push({ id: p.id, cat: "processos", title: p.subject, subtitle: `${p.reference} · ${p.type}`, href: `/processos/${p.id}` }));
    if (want("contratos") && canAccessRoute(ctx, "/contratos")) contracts.filter((c) => m(c.number, c.entity, c.object)).slice(0, 5).forEach((c) => out.push({ id: c.id, cat: "contratos", title: `${c.entity} — ${c.object}`, subtitle: c.number, href: `/contratos/${c.id}` }));
    if (want("registos") && canAccessRoute(ctx, "/protocolo-correspondencias")) registries.filter((c) => m(c.protocolNumber, c.reference, c.subject, c.sender, c.recipient)).slice(0, 5).forEach((c) => out.push({ id: c.id, cat: "registos", title: c.subject, subtitle: `${c.protocolNumber} · ${c.direction === "entrada" ? c.sender : c.recipient}`, href: `/protocolo-correspondencias/${c.id}` }));
    if (want("funcionarios")) employees.filter((e) => m(e.name, e.number, e.position)).slice(0, 5).forEach((e) => out.push({ id: e.id, cat: "funcionarios", title: e.name, subtitle: `${e.number} · ${e.position}`, href: `/funcionarios/${e.id}` }));
    if (want("departamentos")) units.filter((u) => m(u.name, u.code, u.shortName)).slice(0, 5).forEach((u) => out.push({ id: u.id, cat: "departamentos", title: u.name, subtitle: u.code, href: `/departamentos/${u.id}` }));
    if (want("reunioes") && canAccessRoute(ctx, "/reunioes")) meetings.filter((r) => m(r.title, r.kind)).slice(0, 4).forEach((r) => out.push({ id: r.id, cat: "reunioes", title: r.title, subtitle: r.kind, href: `/reunioes/${r.id}` }));
    if (want("tarefas")) tasks.filter((t) => (t.assigneeId === ctx?.employee.id || t.createdById === ctx?.employee.id || ["pca", "chefe_dep", "admin_af", "admin_op"].includes(ctx?.role.id ?? "")) && m(t.title)).slice(0, 4).forEach((t) => out.push({ id: t.id, cat: "tarefas", title: t.title, subtitle: "Tarefa", href: `/tarefas?tarefa=${t.id}` }));
    return out;
  }, [query, cat, ctx, documents, processes, contracts, registries, meetings, employees, units, tasks]);
}

export function CommandPalette() {
  const open = useSession((s) => s.commandOpen);
  const setOpen = useSession((s) => s.setCommandOpen);
  const history = useSession((s) => s.searchHistory);
  const pushSearch = useSession((s) => s.pushSearch);
  const router = useRouter();
  const ctx = useAccess();
  const [query, setQuery] = React.useState("");
  const [cat, setCat] = React.useState<Cat>("todos");
  const results = useGlobalSearch(query, cat);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(!useSession.getState().commandOpen);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setOpen]);
  React.useEffect(() => { if (!open) { setQuery(""); setCat("todos"); } }, [open]);

  const go = (href: string) => {
    if (query.trim().length >= 2) pushSearch(query.trim());
    setOpen(false);
    router.push(href);
  };

  const pages = NAVIGATION.flatMap((g) => g.items).filter((i) => canAccessRoute(ctx, i.href));
  const grouped = CATS.filter((c) => c.id !== "todos").map((c) => ({ ...c, items: results.filter((r) => r.cat === c.id) })).filter((g) => g.items.length);

  return (
    <D.Root open={open} onOpenChange={setOpen}>
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-50 bg-brand-900/40 backdrop-blur-[2px] data-[state=open]:animate-[fadeIn_120ms_ease-out]" />
        <D.Content className="fixed left-1/2 top-[12vh] z-50 w-[calc(100vw-1.5rem)] max-w-2xl -translate-x-1/2 overflow-hidden rounded-2xl border border-border bg-popover shadow-pop data-[state=open]:animate-[popIn_160ms_ease-out]" aria-label="Pesquisa global">
          <D.Title className="sr-only">Pesquisa global</D.Title>
          <D.Description className="sr-only">Pesquise documentos, processos, contratos, funcionários e mais.</D.Description>
          <Command shouldFilter={false} label="Pesquisa global" className="flex max-h-[70vh] flex-col">
            <div className="flex items-center gap-2 border-b border-border px-4">
              <Search className="size-4 text-muted-foreground" />
              <Command.Input value={query} onValueChange={setQuery} placeholder="Pesquisar por referência, título, nome…" className="h-13 flex-1 bg-transparent py-4 text-[15px] outline-none placeholder:text-muted-foreground" />
              <Kbd>Esc</Kbd>
            </div>
            <div className="flex gap-1 overflow-x-auto border-b border-border px-3 py-2 scrollbar-none" role="tablist" aria-label="Filtrar por categoria">
              {CATS.map((c) => (
                <button key={c.id} role="tab" aria-selected={cat === c.id} onClick={() => setCat(c.id)} className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition", cat === c.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>
                  <c.icon className="size-3.5" /> {c.label}
                </button>
              ))}
            </div>
            <Command.List className="min-h-0 flex-1 overflow-y-auto p-2 scrollbar-thin">
              {query.trim().length >= 2 && results.length === 0 && (
                <Command.Empty className="py-10 text-center text-sm text-muted-foreground">Nenhum resultado autorizado para “{query}”.</Command.Empty>
              )}
              {query.trim().length < 2 && (
                <>
                  {history.length > 0 && (
                    <Command.Group heading="Pesquisas recentes (sessão)" className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-muted-foreground">
                      {history.map((h) => (
                        <Command.Item key={h} value={`hist-${h}`} onSelect={() => setQuery(h)} className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm data-[selected=true]:bg-muted">
                          <History className="size-4 text-muted-foreground" /> {h}
                        </Command.Item>
                      ))}
                    </Command.Group>
                  )}
                  <Command.Group heading="Sugestões" className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-muted-foreground">
                    {["Relatório mensal", "Requisição", "Contrato", "Acta", "Parecer jurídico"].map((s) => (
                      <Command.Item key={s} value={`sug-${s}`} onSelect={() => setQuery(s)} className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm data-[selected=true]:bg-muted">
                        <Search className="size-4 text-muted-foreground" /> {s}
                      </Command.Item>
                    ))}
                  </Command.Group>
                  <Command.Group heading="Ir para" className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-muted-foreground">
                    {pages.map((p) => (
                      <Command.Item key={p.href} value={`page-${p.href}`} onSelect={() => go(p.href)} className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm data-[selected=true]:bg-muted">
                        <p.icon className="size-4 text-muted-foreground" /> {p.label}
                      </Command.Item>
                    ))}
                  </Command.Group>
                </>
              )}
              {grouped.map((g) => (
                <Command.Group key={g.id} heading={`${g.label} (${g.items.length})`} className="mb-1 [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-muted-foreground">
                  {g.items.map((r) => (
                    <Command.Item key={`${r.cat}-${r.id}`} value={`${r.cat}-${r.id}`} onSelect={() => go(r.href)} className="group flex cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2 data-[selected=true]:bg-accent">
                      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground group-data-[selected=true]:bg-card group-data-[selected=true]:text-primary"><g.icon className="size-4" /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium"><Highlight text={r.title} query={query} /></span>
                        <span className="block truncate text-xs text-muted-foreground"><Highlight text={r.subtitle} query={query} /></span>
                      </span>
                      <CornerDownLeft className="size-3.5 text-muted-foreground opacity-0 group-data-[selected=true]:opacity-100" />
                    </Command.Item>
                  ))}
                </Command.Group>
              ))}
            </Command.List>
            <div className="flex items-center justify-between border-t border-border bg-muted/40 px-4 py-2 text-[11px] text-muted-foreground">
              <span className="flex items-center gap-1.5"><Kbd>↑</Kbd><Kbd>↓</Kbd> navegar <Kbd>↵</Kbd> abrir</span>
              <span>Resultados filtrados pelas permissões do perfil activo</span>
            </div>
          </Command>
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}
