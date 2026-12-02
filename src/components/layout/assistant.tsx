"use client";
import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUp, Bot, ExternalLink, Sparkles } from "lucide-react";
import { DOCUMENT_STATUS, PROCESS_STATUS } from "@/config/labels";
import { DOCUMENT_TYPES } from "@/config/document-types";
import { Button } from "@/components/ui/button";
import { Dialog, SheetContent } from "@/components/ui/dialog";
import { useAccess } from "@/hooks/use-access";
import { useLookups, useMyPendingApprovals, useVisibleContracts, useVisibleDocuments, useVisibleProcesses } from "@/hooks/use-visible";
import { byDepartment, contractsExpiring, isDocOpen, isProcActive, isProcOverdue, isTaskOverdue } from "@/lib/metrics";
import { canViewDocument } from "@/lib/permissions";
import { cn } from "@/lib/utils/cn";
import { formatDate, deadlineLabel } from "@/lib/utils/dates";
import { normalize, stripHtml } from "@/lib/utils/format";
import { useData } from "@/stores/data-store";
import { useSession } from "@/stores/session-store";

interface Msg { id: number; role: "user" | "bot"; text: string; links?: { label: string; sub?: string; href: string }[] }

export const ASSISTANT_SUGGESTIONS = [
  "Quais documentos aguardam aprovação?",
  "Quais contratos vencem nos próximos 30 dias?",
  "Quais processos estão atrasados?",
  "Resume este documento.",
  "Apresenta os relatórios da Área Mineira.",
  "Quais departamentos têm mais processos pendentes?",
  "Que documentos estão sob a minha responsabilidade?",
  "Quais tarefas precisam de atenção imediata?",
];

function useAnswer() {
  const ctx = useAccess();
  const docs = useVisibleDocuments();
  const procs = useVisibleProcesses();
  const contracts = useVisibleContracts();
  const approvals = useMyPendingApprovals();
  const tasks = useData((s) => s.tasks);
  const units = useData((s) => s.units);
  const allDocs = useData((s) => s.documents);
  const { document: docMap } = useLookups();
  const pathname = usePathname();

  return React.useCallback((question: string): Omit<Msg, "id" | "role"> => {
    const q = normalize(question);
    const me = ctx?.employee.id;
    const has = (...w: string[]) => w.some((x) => q.includes(x));

    if (has("resum")) {
      const m = pathname.match(/^\/documentos\/([^/]+)$/);
      const doc = m ? allDocs.find((d) => d.id === m[1]) : undefined;
      if (!doc) return { text: "Abra um documento e volte a pedir o resumo — analiso o documento que estiver aberto no ecrã." };
      if (!canViewDocument(ctx, doc)) return { text: "Não tem autorização para consultar este documento no perfil actual, pelo que não posso resumi-lo." };
      const words = stripHtml(doc.content).split(" ");
      return {
        text: `Resumo de ${doc.reference} (${DOCUMENT_TYPES[doc.typeId].name}):\n• Assunto: ${doc.title}.\n• Estado: ${DOCUMENT_STATUS[doc.status].label}${doc.deadline ? ` — ${deadlineLabel(doc.deadline)}` : ""}.\n• ${doc.opinions.length} parecer(es), ${doc.versions.length} versão(ões) e ${doc.attachments.length} anexo(s).\n• Conteúdo: ${words.slice(0, 38).join(" ")}…`,
        links: [{ label: doc.title, sub: doc.reference, href: `/documentos/${doc.id}` }],
      };
    }
    if (has("contrat") && has("venc", "expir", "30")) {
      const list = contractsExpiring(contracts, 30);
      if (!list.length) return { text: "Não encontrei contratos autorizados a vencer nos próximos 30 dias." };
      return { text: `Encontrei ${list.length} contrato(s) com vencimento nos próximos 30 dias:`, links: list.map((c) => ({ label: `${c.entity}`, sub: `${c.number} · termina a ${formatDate(c.endDate)}`, href: `/contratos/${c.id}` })) };
    }
    if (has("aprova")) {
      if (approvals.length) {
        return { text: `Tem ${approvals.length} documento(s) a aguardar a sua aprovação:`, links: approvals.slice(0, 8).map((a) => { const d = docMap.get(a.documentId)!; return { label: d.title, sub: `${d.reference} · ${deadlineLabel(a.dueAt)}`, href: `/documentos/${d.id}` }; }) };
      }
      const list = docs.filter((d) => d.status === "a_aguardar_aprovacao");
      return { text: list.length ? `Não tem aprovações pendentes. Na sua área de visibilidade existem ${list.length} documento(s) a aguardar aprovação:` : "Não existem documentos a aguardar aprovação na sua área de visibilidade.", links: list.slice(0, 6).map((d) => ({ label: d.title, sub: d.reference, href: `/documentos/${d.id}` })) };
    }
    if (has("process") && has("atras")) {
      const list = procs.filter((p) => isProcOverdue(p)).sort((a, b) => a.deadline.localeCompare(b.deadline));
      return { text: list.length ? `Existem ${list.length} processo(s) com prazo ultrapassado:` : "Não existem processos atrasados na sua área de visibilidade.", links: list.slice(0, 8).map((p) => ({ label: p.subject, sub: `${p.reference} · ${deadlineLabel(p.deadline)} · ${PROCESS_STATUS[p.status].label}`, href: `/processos/${p.id}` })) };
    }
    if (has("mineira", "mineiro")) {
      const list = docs.filter((d) => (d.sectionId === "min" || normalize(d.title).includes("mineira")) && ["relatorio", "relatorio_operacional"].includes(d.typeId));
      return { text: list.length ? `Encontrei ${list.length} relatório(s) da Área Mineira autorizados para o seu perfil:` : "Não encontrei relatórios da Área Mineira autorizados para o seu perfil.", links: list.slice(0, 8).map((d) => ({ label: d.title, sub: `${d.reference} · ${DOCUMENT_STATUS[d.status].label}`, href: `/documentos/${d.id}` })) };
    }
    if (has("departament") && has("pendent", "mais")) {
      const list = byDepartment(procs.filter(isProcActive), (p) => p.originUnitId, units).slice(0, 5);
      return { text: `Departamentos com mais processos pendentes:\n${list.map((d, i) => `${i + 1}. ${d.name} — ${d.value} processo(s)`).join("\n")}`, links: list.map((d) => ({ label: d.name, sub: `${d.value} processos activos`, href: `/departamentos/${d.id}` })) };
    }
    if (has("responsabilidade", "sob a minha", "meus documentos")) {
      const list = docs.filter((d) => d.responsibleId === me && isDocOpen(d));
      return { text: list.length ? `Tem ${list.length} documento(s) sob a sua responsabilidade:` : "Não tem documentos em aberto sob a sua responsabilidade.", links: list.slice(0, 8).map((d) => ({ label: d.title, sub: `${d.reference} · ${deadlineLabel(d.deadline)}`, href: `/documentos/${d.id}` })) };
    }
    if (has("tarefa")) {
      const soon = Date.now() + 2 * 86_400_000;
      const list = tasks.filter((t) => t.assigneeId === me && t.status !== "concluido" && (isTaskOverdue(t) || new Date(t.deadline).getTime() < soon || t.priority === "urgente"));
      return { text: list.length ? `${list.length} tarefa(s) precisam de atenção imediata (atrasadas, urgentes ou a terminar em 48 h):` : "Não tem tarefas a precisar de atenção imediata.", links: list.slice(0, 8).map((t) => ({ label: t.title, sub: deadlineLabel(t.deadline), href: `/tarefas?tarefa=${t.id}` })) };
    }
    const terms = q.split(/\s+/).filter((w) => w.length > 3);
    const found = docs.filter((d) => terms.some((t) => normalize(`${d.title} ${d.reference} ${d.keywords.join(" ")}`).includes(t))).slice(0, 6);
    if (found.length) return { text: `Encontrei ${found.length} documento(s) relacionados com a sua pergunta:`, links: found.map((d) => ({ label: d.title, sub: d.reference, href: `/documentos/${d.id}` })) };
    return { text: "Nesta demonstração consigo responder a perguntas sobre aprovações, contratos, processos atrasados, tarefas, relatórios e documentos sob a sua responsabilidade. Experimente uma das sugestões." };
  }, [ctx, docs, procs, contracts, approvals, tasks, units, allDocs, docMap, pathname]);
}

export function Assistant() {
  const open = useSession((s) => s.assistantOpen);
  const setOpen = useSession((s) => s.setAssistantOpen);
  const ctx = useAccess();
  const answer = useAnswer();
  const [msgs, setMsgs] = React.useState<Msg[]>([]);
  const [input, setInput] = React.useState("");
  const [thinking, setThinking] = React.useState(false);
  const endRef = React.useRef<HTMLDivElement>(null);
  const idRef = React.useRef(0);
  React.useEffect(() => { setMsgs([]); }, [ctx?.user.id]);
  React.useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs, thinking]);

  const ask = (text: string) => {
    if (!text.trim() || thinking) return;
    setMsgs((m) => [...m, { id: ++idRef.current, role: "user", text }]);
    setInput("");
    setThinking(true);
    setTimeout(() => {
      setMsgs((m) => [...m, { id: ++idRef.current, role: "bot", ...answer(text) }]);
      setThinking(false);
    }, 650);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <SheetContent width="max-w-[440px]" aria-describedby={undefined}>
        <div className="relative overflow-hidden border-b border-border bg-brand-800 px-5 py-4 pr-12 text-white">
          <div className="pointer-events-none absolute -right-10 -top-10 size-40 rounded-full bg-brand-400/20 blur-2xl" />
          <div className="relative flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-white/10 ring-1 ring-white/20"><Sparkles className="size-5 text-brand-200" /></span>
            <div>
              <h2 className="text-base font-semibold">ALFA Assistente</h2>
              <p className="text-xs text-brand-100/80">Funcionalidade de demonstração — respostas geradas a partir dos dados fictícios, sem IA real.</p>
            </div>
          </div>
        </div>
        <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4 scrollbar-thin">
          {msgs.length === 0 && (
            <div>
              <p className="mb-3 text-sm text-muted-foreground">Olá{ctx ? `, ${ctx.employee.name.split(" ")[0]}` : ""}. Como posso ajudar? As respostas respeitam as permissões do seu perfil.</p>
              <div className="grid gap-1.5">
                {ASSISTANT_SUGGESTIONS.map((s) => (
                  <button key={s} onClick={() => ask(s)} className="rounded-lg border border-border bg-card px-3 py-2 text-left text-[13px] transition hover:border-brand-300 hover:bg-accent/40">{s}</button>
                ))}
              </div>
            </div>
          )}
          <AnimatePresence initial={false}>
            {msgs.map((m) => (
              <motion.div key={m.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={cn("flex gap-2.5", m.role === "user" && "justify-end")}>
                {m.role === "bot" && <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-accent text-primary"><Bot className="size-4" /></span>}
                <div className={cn("max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[13px]", m.role === "user" ? "rounded-br-md bg-primary text-primary-foreground" : "rounded-bl-md bg-muted")}>
                  <p className="whitespace-pre-line leading-relaxed">{m.text}</p>
                  {m.links && m.links.length > 0 && (
                    <ul className="mt-2 space-y-1">
                      {m.links.map((l) => (
                        <li key={l.href}>
                          <Link href={l.href} onClick={() => setOpen(false)} className="flex items-start gap-2 rounded-lg border border-border bg-card px-2.5 py-2 transition hover:border-brand-300">
                            <span className="min-w-0 flex-1"><span className="block truncate text-[12.5px] font-medium text-foreground">{l.label}</span>{l.sub && <span className="block truncate text-[11px] text-muted-foreground">{l.sub}</span>}</span>
                            <ExternalLink className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          {thinking && (
            <div className="flex items-center gap-2.5 text-xs text-muted-foreground">
              <span className="grid size-7 place-items-center rounded-lg bg-accent text-primary"><Bot className="size-4" /></span>
              <span className="flex gap-1">{[0, 1, 2].map((i) => <motion.span key={i} className="size-1.5 rounded-full bg-primary" animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 1, delay: i * 0.15 }} />)}</span>
              A analisar os dados autorizados…
            </div>
          )}
          <div ref={endRef} />
        </div>
        <form onSubmit={(e) => { e.preventDefault(); ask(input); }} className="border-t border-border p-3">
          <div className="flex items-center gap-2 rounded-xl border border-input bg-card px-3 py-1.5 focus-within:border-ring">
            <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Escreva uma pergunta…" className="h-8 flex-1 bg-transparent text-sm outline-none" aria-label="Pergunta ao assistente" />
            <Button type="submit" size="icon-sm" disabled={!input.trim() || thinking} aria-label="Enviar"><ArrowUp /></Button>
          </div>
          <p className="mt-1.5 text-center text-[10.5px] text-muted-foreground">Demonstração: nenhuma informação é enviada para serviços externos.</p>
        </form>
      </SheetContent>
    </Dialog>
  );
}
