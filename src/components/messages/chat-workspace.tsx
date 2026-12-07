"use client";
import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import {
  ArrowLeft, Check, CheckCheck, CornerUpLeft, ExternalLink, FileText, FolderKanban, Info, MessageSquarePlus, MessageSquareText, Paperclip, Phone, PhoneIncoming,
  PhoneMissed, PhoneOutgoing, Send, Video, X,
} from "lucide-react";
import { EmployeeAvatar } from "@/components/common/avatar";
import { EmptyState } from "@/components/common/empty-state";
import { FileIcon } from "@/components/common/file-icon";
import { filesToAttachments } from "@/components/common/file-uploader";
import { PersonSelect } from "@/components/common/person-select";
import { SearchInput } from "@/components/common/search-input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { Tooltip } from "@/components/ui/menu";
import { useAccess } from "@/hooks/use-access";
import { useMyConversations, type ConversationSummary } from "@/hooks/use-messages";
import { useLookups } from "@/hooks/use-visible";
import { canViewDocument } from "@/lib/permissions";
import { AVAILABILITY, availabilityOf } from "@/lib/presence";
import { cn } from "@/lib/utils/cn";
import { formatDate, formatDateTime, formatRelative, formatTime, isSameDay } from "@/lib/utils/dates";
import { formatBytes, normalize } from "@/lib/utils/format";
import { services } from "@/services";
import { useChatUi } from "@/stores/chat-store";
import { useData } from "@/stores/data-store";
import type { Attachment, ChatMessage, Employee } from "@/types";
import { openChatWith } from "./start-chat-button";

export function PresenceDot({ employeeId, className }: { employeeId: string; className?: string }) {
  const a = availabilityOf(employeeId);
  return <span title={AVAILABILITY[a].label} className={cn("absolute bottom-0 right-0 size-2.5 rounded-full ring-2 ring-card", AVAILABILITY[a].dot, className)} />;
}

function AvatarWithPresence({ employee, size = "md" }: { employee?: Employee; size?: "sm" | "md" | "lg" }) {
  return <span className="relative inline-flex shrink-0"><EmployeeAvatar employee={employee} size={size} />{employee && <PresenceDot employeeId={employee.id} />}</span>;
}

/** Área de mensagens: lista de conversas e conversa activa. Usada na página e no painel lateral. */
export function ChatWorkspace({ mode }: { mode: "page" | "panel" }) {
  const conversationId = useChatUi((s) => s.conversationId);
  const select = useChatUi((s) => s.select);
  const list = useMyConversations();
  const current = list.find((c) => c.conversation.id === conversationId);
  const single = mode === "panel";
  return (
    <div className={cn("flex min-h-0 flex-1", mode === "page" && "h-[calc(100dvh-12.5rem)] min-h-[520px] overflow-hidden rounded-xl border border-border bg-card shadow-card")}>
      <div className={cn("flex min-h-0 w-full flex-col border-border", mode === "page" && "md:w-[340px] md:shrink-0 md:border-r", (single || mode === "page") && current && "hidden", mode === "page" && current && "md:flex")}>
        <ConversationList list={list} activeId={conversationId} onSelect={select} />
      </div>
      {current ? (
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <Thread summary={current} onBack={() => select(null)} showBack={single || mode === "page"} mode={mode} />
        </div>
      ) : mode === "page" ? (
        <div className="hidden flex-1 items-center justify-center md:flex"><EmptyState icon={<MessageSquareText />} title="Seleccione uma conversa" description="Ou inicie uma nova conversa com um colega." /></div>
      ) : null}
    </div>
  );
}

function ConversationList({ list, activeId, onSelect }: { list: ConversationSummary[]; activeId: string | null; onSelect: (id: string) => void }) {
  const { employee, unit, document } = useLookups();
  const calls = useData((s) => s.calls);
  const ctx = useAccess();
  const [q, setQ] = React.useState("");
  const [tab, setTab] = React.useState<"conversas" | "chamadas">("conversas");
  const [newOpen, setNewOpen] = React.useState(false);
  const [person, setPerson] = React.useState("");
  const me = ctx?.employee.id ?? "";
  const filtered = list.filter((c) => {
    if (!q) return true;
    const e = employee.get(c.otherId);
    const d = c.conversation.documentId ? document.get(c.conversation.documentId) : undefined;
    return normalize(`${e?.name} ${e?.position} ${unit.get(e?.unitId ?? "")?.name} ${d?.reference ?? ""} ${d?.title ?? ""} ${c.last?.text ?? ""}`).includes(normalize(q));
  });
  const myCalls = calls.filter((c) => c.callerId === me || c.calleeId === me);
  return (
    <>
      <div className="space-y-2 border-b border-border p-3">
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex rounded-lg bg-muted p-0.5 text-[13px]" role="tablist">
            {(["conversas", "chamadas"] as const).map((t) => <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={cn("rounded-md px-3 py-1 font-medium transition", tab === t ? "bg-card shadow-sm" : "text-muted-foreground")}>{t === "conversas" ? "Conversas" : "Chamadas"}</button>)}
          </div>
          <Tooltip content="Nova conversa"><Button size="icon" variant="ghost" aria-label="Nova conversa" onClick={() => setNewOpen((v) => !v)}><MessageSquarePlus /></Button></Tooltip>
        </div>
        <AnimatePresence>
          {newOpen && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              <div className="flex gap-2 pb-1">
                <PersonSelect value={person} onChange={setPerson} filter={(id) => id !== me} className="min-w-0 flex-1" placeholder="Seleccionar colega…" />
                <Button size="sm" disabled={!person} onClick={() => { const c = openChatWith(person); if (c) { onSelect(c.id); setNewOpen(false); setPerson(""); } }}>Iniciar</Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        {tab === "conversas" && <SearchInput value={q} onChange={setQ} placeholder="Pesquisar conversas…" className="w-full" />}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto scrollbar-thin">
        {tab === "conversas" ? (
          filtered.length ? (
            <ul>
              {filtered.map((c) => {
                const e = employee.get(c.otherId);
                const d = c.conversation.documentId ? document.get(c.conversation.documentId) : undefined;
                return (
                  <li key={c.conversation.id}>
                    <button onClick={() => onSelect(c.conversation.id)} data-conversation={c.conversation.id} className={cn("flex w-full items-start gap-3 border-b border-border/60 px-3 py-2.5 text-left transition hover:bg-muted/50", activeId === c.conversation.id && "bg-accent/60")}>
                      <AvatarWithPresence employee={e} />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline justify-between gap-2"><span className={cn("truncate text-[13.5px]", c.unread ? "font-semibold" : "font-medium")}>{e?.name}</span>{c.last && <time className="shrink-0 text-[11px] text-muted-foreground">{formatRelative(c.last.sentAt)}</time>}</span>
                        <span className="block truncate text-[11.5px] text-muted-foreground">{e?.position}</span>
                        {d && <span className="mt-0.5 flex items-center gap-1 truncate text-[11.5px] text-primary"><FileText className="size-3 shrink-0" />{d.reference}</span>}
                        <span className="mt-0.5 flex items-center justify-between gap-2"><span className={cn("truncate text-[12.5px]", c.unread ? "text-foreground" : "text-muted-foreground")}>{c.last ? `${c.last.senderId === me ? "Eu: " : ""}${c.last.text || "Ficheiro anexado"}` : "Sem mensagens"}</span>{c.unread > 0 && <span className="grid min-w-5 place-items-center rounded-full bg-primary px-1.5 text-[11px] font-semibold text-primary-foreground">{c.unread}</span>}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : <EmptyState compact icon={<MessageSquareText />} title={q ? "Sem resultados" : "Sem conversas"} description={q ? undefined : "Inicie uma conversa a partir de um documento ou com o botão +."} />
        ) : (
          myCalls.length ? (
            <ul>
              {myCalls.map((c) => {
                const outgoing = c.callerId === me;
                const other = employee.get(outgoing ? c.calleeId : c.callerId);
                const Icon = c.status === "atendida" ? (outgoing ? PhoneOutgoing : PhoneIncoming) : PhoneMissed;
                return (
                  <li key={c.id} className="flex items-center gap-3 border-b border-border/60 px-3 py-2.5">
                    <AvatarWithPresence employee={other} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13.5px] font-medium">{other?.name}</span>
                      <span className={cn("flex items-center gap-1 text-[12px]", c.status === "atendida" ? "text-muted-foreground" : "text-danger")}><Icon className="size-3.5" />{c.mode === "video" ? "Vídeo" : "Voz"} · {c.status === "atendida" ? `${Math.floor(c.durationSec / 60)}m ${c.durationSec % 60}s` : c.status === "recusada" ? "Recusada" : c.status === "perdida" ? "Sem resposta" : "Cancelada"} · {formatDateTime(c.startedAt)}</span>
                    </span>
                    <Button size="icon" variant="ghost" aria-label="Abrir conversa" onClick={() => onSelect(c.conversationId)}><MessageSquareText /></Button>
                  </li>
                );
              })}
            </ul>
          ) : <EmptyState compact icon={<Phone />} title="Sem chamadas" description="O histórico de chamadas de voz e vídeo aparece aqui." />
        )}
      </div>
    </>
  );
}

function Thread({ summary, onBack, showBack, mode }: { summary: ConversationSummary; onBack: () => void; showBack: boolean; mode: "page" | "panel" }) {
  const ctx = useAccess()!;
  const me = ctx.employee.id;
  const { employee, unit, document, process } = useLookups();
  const all = useData((s) => s.messages);
  const activeCall = useData((s) => s.activeCall);
  const conv = summary.conversation;
  const other = employee.get(summary.otherId);
  const msgs = React.useMemo(() => all.filter((m) => m.conversationId === conv.id), [all, conv.id]);
  const doc = conv.documentId ? document.get(conv.documentId) : undefined;
  const proc = conv.processId ? process.get(conv.processId) : doc?.processId ? process.get(doc.processId) : undefined;
  const canOpenDoc = !!doc && canViewDocument(ctx, doc);
  const forwarder = doc ? [...doc.history].reverse().find((h) => h.kind === "encaminhamento")?.actorId : undefined;
  const [text, setText] = React.useState("");
  const [replyTo, setReplyTo] = React.useState<ChatMessage | null>(null);
  const [files, setFiles] = React.useState<Attachment[]>([]);
  const fileRef = React.useRef<HTMLInputElement>(null);
  const endRef = React.useRef<HTMLDivElement>(null);
  const avail = availabilityOf(summary.otherId);

  React.useEffect(() => { services.messages.markRead(conv.id); }, [conv.id, msgs.length]);
  React.useEffect(() => { endRef.current?.scrollIntoView({ block: "end" }); }, [msgs.length, conv.id]);
  React.useEffect(() => { setText(""); setReplyTo(null); setFiles([]); }, [conv.id]);

  const send = () => {
    try {
      services.messages.send(conv.id, text, { replyToId: replyTo?.id ?? null, attachments: files, documentId: null });
      setText(""); setReplyTo(null); setFiles([]);
    } catch (e) { toast.error((e as Error).message); }
  };
  const call = (m: "voz" | "video") => {
    try { services.calls.start(conv.id, m); } catch (e) { toast.error((e as Error).message); }
  };

  return (
    <>
      <div className="flex items-center gap-3 border-b border-border px-3 py-2.5">
        {showBack && <Button size="icon" variant="ghost" className={cn(mode === "page" && "md:hidden")} aria-label="Voltar às conversas" onClick={onBack}><ArrowLeft /></Button>}
        <AvatarWithPresence employee={other} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14px] font-semibold" data-testid="chat-interlocutor">{other?.name}</p>
          <p className="truncate text-[11.5px] text-muted-foreground">{other?.position} · {unit.get(other?.unitId ?? "")?.shortName} · <span className="text-foreground/80">{AVAILABILITY[avail].label}</span></p>
        </div>
        <Tooltip content="Chamada de voz"><Button size="icon" variant="ghost" aria-label="Chamada de voz" disabled={!!activeCall} onClick={() => call("voz")}><Phone /></Button></Tooltip>
        <Tooltip content="Chamada de vídeo"><Button size="icon" variant="ghost" aria-label="Chamada de vídeo" disabled={!!activeCall} onClick={() => call("video")}><Video /></Button></Tooltip>
        {mode === "panel" && <Tooltip content="Abrir em Mensagens"><Button size="icon" variant="ghost" asChild aria-label="Abrir em Mensagens"><Link href={`/mensagens?c=${conv.id}`} onClick={() => useChatUi.getState().closePanel()}><ExternalLink /></Link></Button></Tooltip>}
      </div>

      {doc && (
        <div className="border-b border-border bg-muted/30 px-3 py-2 text-[12px]" data-testid="chat-contexto">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="inline-flex items-center gap-1.5 font-medium"><FileText className="size-3.5 text-primary" />{doc.reference}</span>
            <span className="min-w-0 flex-1 truncate text-muted-foreground">{doc.title}</span>
            {canOpenDoc && <Link href={`/documentos/${doc.id}`} className="font-medium text-primary hover:underline">Abrir documento</Link>}
            {proc && <Link href={`/processos/${proc.id}`} className="inline-flex items-center gap-1 font-medium text-primary hover:underline"><FolderKanban className="size-3" />{proc.reference}</Link>}
          </div>
          <p className="mt-1 text-muted-foreground">Autor original: <span className="text-foreground">{employee.get(doc.authorId)?.name}</span>{forwarder && forwarder !== doc.authorId && <> · Encaminhado por: <span className="text-foreground">{employee.get(forwarder)?.name}</span></>}</p>
        </div>
      )}

      <div className="min-h-0 flex-1 space-y-1 overflow-y-auto px-3 py-3 scrollbar-thin" aria-live="polite">
        {msgs.map((m, i) => {
          const prev = msgs[i - 1];
          const newDay = !prev || !isSameDay(prev.sentAt, m.sentAt);
          return (
            <React.Fragment key={m.id}>
              {newDay && <p className="py-2 text-center text-[11px] font-medium text-muted-foreground">{formatDate(m.sentAt)}</p>}
              <Bubble m={m} mine={m.senderId === me} reply={m.replyToId ? msgs.find((x) => x.id === m.replyToId) : undefined} otherId={summary.otherId} onReply={() => setReplyTo(m)} senderName={employee.get(m.senderId)?.name ?? ""} />
            </React.Fragment>
          );
        })}
        {!msgs.length && <p className="py-8 text-center text-[13px] text-muted-foreground">Escreva a primeira mensagem.</p>}
        <div ref={endRef} />
      </div>

      <div className="border-t border-border p-2.5">
        {replyTo && (
          <div className="mb-2 flex items-start gap-2 rounded-lg border-l-2 border-primary bg-muted/50 px-2.5 py-1.5 text-[12px]">
            <CornerUpLeft className="mt-0.5 size-3.5 shrink-0 text-primary" />
            <span className="min-w-0 flex-1"><span className="font-medium">{employee.get(replyTo.senderId)?.name}</span><span className="block truncate text-muted-foreground">{replyTo.text}</span></span>
            <button onClick={() => setReplyTo(null)} aria-label="Cancelar resposta"><X className="size-3.5" /></button>
          </div>
        )}
        {files.length > 0 && (
          <ul className="mb-2 flex flex-wrap gap-1.5">
            {files.map((f) => <li key={f.id} className="inline-flex items-center gap-1.5 rounded-md border border-border px-2 py-1 text-[12px]"><FileIcon kind={f.kind} size="sm" />{f.name}<button aria-label={`Remover ${f.name}`} onClick={() => setFiles((x) => x.filter((y) => y.id !== f.id))}><X className="size-3" /></button></li>)}
          </ul>
        )}
        <div className="flex items-end gap-1.5">
          <Tooltip content="Anexar ficheiro"><Button size="icon" variant="ghost" aria-label="Anexar ficheiro" onClick={() => fileRef.current?.click()}><Paperclip /></Button></Tooltip>
          <input ref={fileRef} type="file" multiple className="sr-only" aria-label="Seleccionar ficheiros" onChange={(e) => { if (e.target.files?.length) setFiles((x) => [...x, ...filesToAttachments(e.target.files!, me)]); e.target.value = ""; }} />
          <Textarea value={text} onChange={(e) => setText(e.target.value)} rows={1} placeholder="Escrever mensagem…" aria-label="Mensagem" className="max-h-32 min-h-[38px] flex-1 resize-none py-2"
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); if (text.trim() || files.length) send(); } }} />
          <Button size="icon" aria-label="Enviar" disabled={!text.trim() && !files.length} onClick={send}><Send /></Button>
        </div>
        <p className="mt-1.5 flex items-center gap-1 text-[10.5px] text-muted-foreground"><Info className="size-3" />As mensagens não substituem aprovações, pareceres ou despachos formais.</p>
      </div>
    </>
  );
}

function Bubble({ m, mine, reply, otherId, onReply, senderName }: { m: ChatMessage; mine: boolean; reply?: ChatMessage; otherId: string; onReply: () => void; senderName: string }) {
  if (m.kind === "sistema") return <p className="mx-auto my-2 max-w-[85%] rounded-lg bg-accent/60 px-3 py-1.5 text-center text-[12px] text-accent-foreground">{m.text}</p>;
  if (m.kind === "chamada") return <p className="my-1.5 flex items-center justify-center gap-1.5 text-[12px] text-muted-foreground"><Phone className="size-3.5" />{m.text} · {formatTime(m.sentAt)}</p>;
  const readAt = m.readBy[otherId];
  return (
    <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className={cn("group flex", mine ? "justify-end" : "justify-start")}>
      <div className={cn("relative max-w-[82%] rounded-2xl px-3 py-2 text-[13.5px] shadow-sm", mine ? "rounded-br-md bg-primary text-primary-foreground" : "rounded-bl-md bg-muted")} data-message={m.id}>
        {reply && <div className={cn("mb-1.5 rounded-md border-l-2 px-2 py-1 text-[12px]", mine ? "border-white/60 bg-white/15" : "border-primary bg-card/70")}><span className="font-medium">{reply.senderId === m.senderId ? senderName : "Resposta"}</span><span className="block truncate opacity-80">{reply.text}</span></div>}
        {m.text && <p className="whitespace-pre-wrap break-words">{m.text}</p>}
        {m.attachments.length > 0 && (
          <ul className="mt-1.5 space-y-1">
            {m.attachments.map((a) => <li key={a.id} className={cn("flex items-center gap-2 rounded-md px-2 py-1 text-[12px]", mine ? "bg-white/15" : "bg-card")}><FileIcon kind={a.kind} size="sm" /><span className="min-w-0 truncate">{a.name}</span><span className="shrink-0 opacity-70">{formatBytes(a.size)}</span></li>)}
          </ul>
        )}
        <p className={cn("mt-1 flex items-center justify-end gap-1 text-[10.5px]", mine ? "text-primary-foreground/80" : "text-muted-foreground")}>
          {formatTime(m.sentAt)}
          {mine && (readAt ? <span title={`Lida em ${formatDateTime(readAt)}`} className="inline-flex"><CheckCheck className="size-3.5" aria-label="Lida" /></span> : <span title="Enviada" className="inline-flex"><Check className="size-3.5" aria-label="Enviada" /></span>)}
        </p>
        <button onClick={onReply} aria-label="Responder" className={cn("absolute top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-full bg-card text-muted-foreground opacity-0 shadow transition group-hover:opacity-100 focus:opacity-100", mine ? "-left-9" : "-right-9")}><CornerUpLeft className="size-3.5" /></button>
      </div>
    </motion.div>
  );
}

