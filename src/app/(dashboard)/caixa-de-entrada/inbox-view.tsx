"use client";
import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, CheckCircle2, Clock, CornerUpLeft, ExternalLink, Inbox, Mail, MailOpen, MessageSquareText, Send, ShieldCheck } from "lucide-react";
import { INBOX_STATE } from "@/config/labels";
import { EmployeeAvatar } from "@/components/common/avatar";
import { ConfidentialityBadge, DeadlineBadge, PriorityBadge, StatusBadge } from "@/components/common/badges";
import { EmptyState } from "@/components/common/empty-state";
import { FilterSelect } from "@/components/common/filters";
import { PageHeader } from "@/components/common/page-header";
import { SearchInput } from "@/components/common/search-input";
import { DecisionDialog, OpinionDialog, RouteDialog } from "@/components/documents/workflow-dialogs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/menu";
import { useAccess } from "@/hooks/use-access";
import { useLookups, useMyInbox } from "@/hooks/use-visible";
import { formatDateTime, formatRelative } from "@/lib/utils/dates";
import { normalize, stripHtml } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import { markInboxRead, setInboxState } from "@/services";
import { useData } from "@/stores/data-store";
import type { InboxItem, InboxState } from "@/types";

const KIND = { encaminhamento: { l: "Encaminhado", t: "brand" }, aprovacao: { l: "Aprovação", t: "warning" }, parecer: { l: "Parecer", t: "info" }, conhecimento: { l: "Conhecimento", t: "neutral" }, devolucao: { l: "Devolvido", t: "danger" } } as const;

export function InboxView() {
  const sp = useSearchParams();
  const items = useMyInbox();
  const { document, process, employee } = useLookups();
  const correspondences = useData((s) => s.correspondences);
  const [state, setState] = React.useState<InboxState | "todos">("a_tratar");
  const [kind, setKind] = React.useState("");
  const [q, setQ] = React.useState("");
  const [onlyUnread, setOnlyUnread] = React.useState(false);
  const [selected, setSelected] = React.useState<string | null>(sp.get("item"));

  const entity = React.useCallback((i: InboxItem) => {
    if (i.entityType === "documento") { const d = document.get(i.entityId); return d ? { title: d.title, ref: d.reference, href: `/documentos/${d.id}` } : null; }
    if (i.entityType === "processo") { const p = process.get(i.entityId); return p ? { title: p.subject, ref: p.reference, href: `/processos/${p.id}` } : null; }
    const c = correspondences.find((x) => x.id === i.entityId); return c ? { title: c.subject, ref: c.reference, href: `/correspondencias/${c.id}` } : null;
  }, [document, process, correspondences]);

  const list = items
    .filter((i) => state === "todos" || i.state === state)
    .filter((i) => !kind || i.kind === kind)
    .filter((i) => !onlyUnread || !i.read)
    .filter((i) => { if (!q) return true; const e = entity(i); return normalize(`${e?.title} ${e?.ref} ${employee.get(i.senderId)?.name} ${i.note}`).includes(normalize(q)); });
  const counts = Object.fromEntries((Object.keys(INBOX_STATE) as InboxState[]).map((s) => [s, items.filter((i) => i.state === s).length]));
  const current = items.find((i) => i.id === selected) ?? null;

  React.useEffect(() => { if (current && !current.read) markInboxRead(current.id); }, [current]);

  return (
    <div className="space-y-4">
      <PageHeader eyebrow="Área de trabalho" title="Caixa de entrada" description={`${items.filter((i) => !i.read).length} itens não lidos · documentos, processos e correspondência encaminhados para si.`} />
      <Card className="flex flex-wrap items-center gap-2 p-3">
        <Tabs value={state} onValueChange={(v) => setState(v as typeof state)}>
          <TabsList className="flex-wrap">
            {(Object.keys(INBOX_STATE) as InboxState[]).map((s) => <TabsTrigger key={s} value={s}>{INBOX_STATE[s].label} <span className="ml-1 text-[11px] text-muted-foreground">{counts[s]}</span></TabsTrigger>)}
            <TabsTrigger value="todos">Todos</TabsTrigger>
          </TabsList>
        </Tabs>
        <SearchInput value={q} onChange={setQ} placeholder="Pesquisar na caixa…" className="w-full sm:w-64" />
        <FilterSelect label="Tipo" value={kind} onChange={setKind} options={Object.entries(KIND).map(([value, k]) => ({ value, label: k.l }))} />
        <button onClick={() => setOnlyUnread((v) => !v)} className={cn("h-9 rounded-lg border px-3 text-[13px] font-medium transition", onlyUnread ? "border-primary bg-accent text-primary" : "border-border text-muted-foreground hover:text-foreground")}>Apenas não lidos</button>
      </Card>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,420px)_1fr]">
        <Card className={cn("overflow-hidden", current && "hidden lg:block")}>
          {list.length === 0 ? <EmptyState icon={<Inbox />} title="Nada por aqui" description="Não existem itens com estes critérios." /> : (
            <ul className="max-h-[calc(100dvh-280px)] divide-y divide-border overflow-y-auto scrollbar-thin">
              {list.map((i) => {
                const e = entity(i);
                return (
                  <li key={i.id}>
                    <button onClick={() => setSelected(i.id)} className={cn("flex w-full gap-3 px-4 py-3 text-left transition hover:bg-muted/50", selected === i.id && "bg-accent/70 hover:bg-accent/70")}>
                      <span className={cn("mt-2 size-2 shrink-0 rounded-full", i.read ? "bg-transparent" : "bg-primary")} />
                      <EmployeeAvatar employee={employee.get(i.senderId)} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2"><p className={cn("truncate text-[13px]", !i.read ? "font-semibold" : "text-muted-foreground")}>{employee.get(i.senderId)?.name}</p><time className="shrink-0 text-[11px] text-muted-foreground">{formatRelative(i.receivedAt)}</time></div>
                        <p className={cn("truncate text-[13.5px]", !i.read && "font-semibold")}>{e?.title ?? "Item indisponível"}</p>
                        <div className="mt-1 flex items-center gap-1.5"><Badge tone={KIND[i.kind].t}>{KIND[i.kind].l}</Badge><span className="truncate font-mono text-[11px] text-muted-foreground">{e?.ref}</span>{i.deadline && <DeadlineBadge deadline={i.deadline} done={i.state === "concluido"} className="ml-auto" />}</div>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
        <div className={cn(!current && "hidden lg:block")}>
          {current ? <InboxDetail item={current} onBack={() => setSelected(null)} /> : <Card className="grid h-full min-h-[400px] place-items-center"><EmptyState icon={<Mail />} title="Seleccione um item" description="Escolha um item da lista para ver os detalhes e agir." /></Card>}
        </div>
      </div>
    </div>
  );
}

function InboxDetail({ item, onBack }: { item: InboxItem; onBack: () => void }) {
  const ctx = useAccess()!;
  const { document, process, employee } = useLookups();
  const approvals = useData((s) => s.approvals);
  const correspondences = useData((s) => s.correspondences);
  const [dlg, setDlg] = React.useState<null | "encaminhar" | "decisao" | "parecer">(null);
  const doc = item.entityType === "documento" ? document.get(item.entityId) : undefined;
  const proc = item.entityType === "processo" ? process.get(item.entityId) : undefined;
  const cor = item.entityType === "correspondencia" ? correspondences.find((c) => c.id === item.entityId) : undefined;
  const approval = doc ? approvals.find((a) => a.documentId === doc.id && a.approverId === ctx.employee.id && a.status === "pendente") : undefined;
  const href = doc ? `/documentos/${doc.id}` : proc ? `/processos/${proc.id}` : cor ? `/correspondencias/${cor.id}` : "#";
  const move = (s: InboxState, msg: string) => { setInboxState(item.id, s); toast.success(msg); };

  return (
    <Card className="overflow-hidden">
      <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-2.5">
        <Button variant="ghost" size="sm" className="lg:hidden" onClick={onBack}><ArrowLeft /> Voltar</Button>
        <Badge tone={INBOX_STATE[item.state].tone} dot>{INBOX_STATE[item.state].label}</Badge>
        <div className="ml-auto flex gap-1">
          <Button variant="ghost" size="sm" onClick={() => { markInboxRead(item.id, !item.read); }}>{item.read ? <><Mail /> Marcar não lido</> : <><MailOpen /> Marcar lido</>}</Button>
        </div>
      </div>
      <div className="space-y-5 p-5">
        <div className="flex items-start gap-3">
          <EmployeeAvatar employee={employee.get(item.senderId)} size="md" />
          <div className="min-w-0">
            <p className="text-[13.5px]"><strong>{employee.get(item.senderId)?.name}</strong> <span className="text-muted-foreground">· {employee.get(item.senderId)?.position}</span></p>
            <p className="text-xs text-muted-foreground">{formatDateTime(item.receivedAt)} · {KIND[item.kind].l}</p>
          </div>
          {item.deadline && <div className="ml-auto"><DeadlineBadge deadline={item.deadline} done={item.state === "concluido"} /></div>}
        </div>
        {item.note && <blockquote className="rounded-lg border-l-4 border-primary bg-accent/50 px-4 py-2.5 text-[13.5px]">{item.note}</blockquote>}

        <div className="rounded-xl border border-border p-4">
          <p className="font-mono text-xs text-muted-foreground">{doc?.reference ?? proc?.reference ?? cor?.reference}</p>
          <h2 className="mt-0.5 text-lg font-semibold">{doc?.title ?? proc?.subject ?? cor?.subject}</h2>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {doc && <><StatusBadge status={doc.status} /><PriorityBadge priority={doc.priority} /><ConfidentialityBadge level={doc.confidentiality} compact /></>}
            {proc && <><StatusBadge kind="process" status={proc.status} /><PriorityBadge priority={proc.priority} /></>}
            {cor && <StatusBadge kind="correspondence" status={cor.status} />}
          </div>
          {doc && <p className="mt-3 line-clamp-4 text-[13px] leading-relaxed text-muted-foreground">{stripHtml(doc.content).slice(0, 420)}…</p>}
          {proc && <p className="mt-3 text-[13px] text-muted-foreground">Etapa actual: <strong className="text-foreground">{proc.steps[proc.currentStepIndex]?.name}</strong> · {proc.steps.filter((s) => s.status === "concluida").length}/{proc.steps.length} etapas concluídas</p>}
          {cor && <p className="mt-3 text-[13px] text-muted-foreground">{cor.summary}</p>}
          <Button asChild variant="link" className="mt-2 h-auto px-0"><Link href={href}>Abrir {item.entityType} <ExternalLink /></Link></Button>
        </div>

        <div className="flex flex-wrap gap-2">
          {approval && <Button onClick={() => setDlg("decisao")}><ShieldCheck /> Decidir</Button>}
          {doc && item.kind === "parecer" && item.state !== "concluido" && <Button onClick={() => setDlg("parecer")}><MessageSquareText /> Emitir parecer</Button>}
          {doc && <Button variant="outline" onClick={() => setDlg("encaminhar")}><Send /> Encaminhar</Button>}
          {item.state !== "aguardar_resposta" && item.state !== "concluido" && <Button variant="outline" onClick={() => move("aguardar_resposta", "Movido para «A aguardar resposta»")}><Clock /> Aguardar resposta</Button>}
          {item.state !== "concluido" ? <Button variant="outline" onClick={() => move("concluido", "Item concluído")}><CheckCircle2 /> Marcar como concluído</Button> : <Button variant="outline" onClick={() => move("a_tratar", "Item reaberto")}><CornerUpLeft /> Reabrir</Button>}
        </div>
      </div>
      {doc && <RouteDialog open={dlg === "encaminhar"} onOpenChange={(v) => !v && setDlg(null)} doc={doc} kind="encaminhar" />}
      {doc && <OpinionDialog open={dlg === "parecer"} onOpenChange={(v) => !v && setDlg(null)} doc={doc} />}
      {doc && approval && <DecisionDialog open={dlg === "decisao"} onOpenChange={(v) => !v && setDlg(null)} approvalId={approval.id} doc={doc} />}
    </Card>
  );
}
