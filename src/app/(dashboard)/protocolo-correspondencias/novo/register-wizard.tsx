"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { ArrowDownToLine, ArrowLeft, ArrowRight, ArrowUpFromLine, Check, FileText, Inbox, Mail, Printer, Send, Stamp } from "lucide-react";
import { DOCUMENT_TYPES } from "@/config/document-types";
import { CONFIDENTIALITY, PRIORITY, REGISTRY_NATURE } from "@/config/labels";
import { FileUploader } from "@/components/common/file-uploader";
import { PageHeader } from "@/components/common/page-header";
import { PersonSelect } from "@/components/common/person-select";
import { RegistryReceipt } from "@/components/registry/registry-receipt";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input, NativeSelect, Textarea } from "@/components/ui/input";
import { Switch } from "@/components/ui/menu";
import { useAccess } from "@/hooks/use-access";
import { useLookups } from "@/hooks/use-visible";
import { getSubtreeIds } from "@/lib/org";
import { cn } from "@/lib/utils/cn";
import { formatDate, fromInputDate, toInputDate } from "@/lib/utils/dates";
import { printArea } from "@/lib/utils/download";
import { services } from "@/services";
import { useData } from "@/stores/data-store";
import type { Attachment, Confidentiality, DocumentTypeId, Priority, Registry, RegistryChannel, RegistryNature } from "@/types";

const NATURES: { id: RegistryNature; icon: React.ComponentType<{ className?: string }>; text: string }[] = [
  { id: "protocolo_entrada", icon: ArrowDownToLine, text: "Documento entregue à empresa e registado no livro de entradas." },
  { id: "protocolo_saida", icon: ArrowUpFromLine, text: "Documento emitido pela empresa e registado no livro de saídas." },
  { id: "correspondencia_recebida", icon: Inbox, text: "Ofício, carta ou e-mail recebido de entidade externa." },
  { id: "correspondencia_expedida", icon: Send, text: "Ofício, carta ou e-mail enviado a entidade externa." },
];
const CHANNELS: RegistryChannel[] = ["Correio físico", "E-mail institucional", "Entrega em mão", "Plataforma interna"];
const STEPS = ["Natureza", "Dados do registo", "Revisão e confirmação"];

interface Form {
  subject: string; summary: string; sender: string; recipient: string; entity: string; typeId: DocumentTypeId; externalReference: string; documentDate: string;
  priority: Priority; confidentiality: Confidentiality; unitId: string; responsibleId: string; deadline: string; notes: string; channel: RegistryChannel; documentId: string;
}

export function RegisterWizard() {
  const ctx = useAccess()!;
  const router = useRouter();
  const sp = useSearchParams();
  const registries = useData((s) => s.registries);
  const documents = useData((s) => s.documents);
  const units = useData((s) => s.units);
  const employees = useData((s) => s.employees);
  const { unit, employee } = useLookups();
  const replyTo = registries.find((r) => r.id === sp.get("resposta"));
  const [step, setStep] = React.useState(replyTo ? 1 : 0);
  const [nature, setNature] = React.useState<RegistryNature | null>(replyTo ? "correspondencia_expedida" : null);
  const [mainFile, setMainFile] = React.useState<Attachment[]>([]);
  const [attachments, setAttachments] = React.useState<Attachment[]>([]);
  const [forward, setForward] = React.useState(true);
  const [errors, setErrors] = React.useState<Partial<Record<keyof Form, string>>>({});
  const [done, setDone] = React.useState<Registry | null>(null);
  const [f, setF] = React.useState<Form>(() => ({
    subject: replyTo ? `Resposta: ${replyTo.subject}` : "", summary: "", sender: replyTo ? "ALFA 5, S.A." : "", recipient: replyTo ? replyTo.sender : "", entity: replyTo?.entity ?? "",
    typeId: "oficio", externalReference: replyTo?.externalReference ?? "", documentDate: toInputDate(new Date()), priority: replyTo?.priority ?? "normal", confidentiality: 2,
    unitId: replyTo?.unitId ?? "", responsibleId: replyTo?.responsibleId ?? "", deadline: "", notes: "", channel: "Correio físico", documentId: "",
  }));
  const direction = nature ? REGISTRY_NATURE[nature].direction : "entrada";
  const set = <K extends keyof Form>(k: K, v: Form[K]) => { setF((x) => ({ ...x, [k]: v })); setErrors((e) => ({ ...e, [k]: undefined })); };

  const inUnit = React.useMemo(() => (f.unitId ? getSubtreeIds(units, f.unitId) : null), [units, f.unitId]);

  React.useEffect(() => {
    if (!nature || replyTo) return;
    setF((x) => direction === "entrada"
      ? { ...x, sender: x.sender === "ALFA 5, S.A." ? "" : x.sender, recipient: x.recipient || "ALFA 5, S.A." }
      : { ...x, sender: "ALFA 5, S.A.", recipient: x.recipient === "ALFA 5, S.A." ? "" : x.recipient });
  }, [nature]); // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => {
    const head = units.find((u) => u.id === f.unitId)?.headId;
    if (head && !(f.responsibleId && inUnit?.has(employees.find((e) => e.id === f.responsibleId)?.unitId ?? ""))) set("responsibleId", head);
  }, [f.unitId]); // eslint-disable-line react-hooks/exhaustive-deps

  const targets = units.filter((u) => u.active && u.kind !== "seccao" && u.id !== "sec");
  const outgoingDocs = documents.filter((d) => !d.registryId && ["aprovado", "assinado", "concluido"].includes(d.status) && d.confidentiality <= 3).slice(0, 60);

  const validate = () => {
    const e: Partial<Record<keyof Form, string>> = {};
    if (f.subject.trim().length < 5) e.subject = "Indique o assunto (mínimo 5 caracteres).";
    if (!f.sender.trim()) e.sender = "Indique o remetente.";
    if (!f.recipient.trim()) e.recipient = "Indique o destinatário.";
    if (!f.documentDate) e.documentDate = "Indique a data do documento.";
    if (direction === "entrada" && forward && !f.unitId) e.unitId = "Seleccione o departamento responsável.";
    if (direction === "saida" && !f.unitId) e.unitId = "Seleccione o departamento de origem.";
    if (f.unitId && !f.responsibleId) e.responsibleId = "Seleccione o responsável.";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = () => {
    if (!nature) return;
    try {
      const r = services.registry.register({
        nature, subject: f.subject, summary: f.summary, sender: f.sender, recipient: f.recipient, entity: f.entity, typeId: f.typeId, externalReference: f.externalReference || null,
        documentDate: fromInputDate(f.documentDate, 9), priority: f.priority, confidentiality: f.confidentiality, unitId: f.unitId || null, responsibleId: f.responsibleId || null,
        deadline: f.deadline ? fromInputDate(f.deadline) : null, notes: f.notes, channel: f.channel, mainFile: mainFile[0] ?? null, attachments,
        forward: direction === "entrada" && forward, documentId: direction === "saida" && f.documentId ? f.documentId : null, replyToId: replyTo?.id ?? null, processId: replyTo?.processId ?? null,
      });
      setDone(r.registry);
      toast.success(`Registado com o número ${r.registry.protocolNumber}`, { description: r.registry.status === "em_tratamento" ? `Encaminhado para ${employee.get(r.registry.responsibleId ?? "")?.name}` : undefined });
    } catch (e) {
      toast.error("Não foi possível registar", { description: (e as Error).message });
    }
  };

  if (done) {
    return (
      <div className="space-y-4">
        <PageHeader eyebrow="Protocolo e Correspondências" title="Registo efectuado" />
        <div className="flex items-center gap-3 rounded-xl border border-success/40 bg-success-soft px-4 py-3 text-success"><span className="grid size-8 place-items-center rounded-full bg-success text-white"><Check className="size-4" /></span><div><p className="font-semibold">{done.protocolNumber} · {done.reference}</p><p className="text-[13px] opacity-90">Número de protocolo e referência atribuídos automaticamente.</p></div></div>
        <RegistryReceipt registry={done} />
        <div className="flex flex-wrap justify-center gap-2" data-print-hide>
          <Button variant="outline" onClick={() => printArea()}><Printer /> Imprimir comprovativo</Button>
          <Button variant="outline" onClick={() => router.push(`/documentos/${done.documentId}`)}><FileText /> Abrir documento</Button>
          <Button onClick={() => router.push(`/protocolo-correspondencias/${done.id}`)}><Stamp /> Ver registo</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <PageHeader eyebrow="Protocolo e Correspondências" title="Novo Registo" description={replyTo ? `Resposta a ${replyTo.protocolNumber} — ${replyTo.subject}` : "Registo oficial guiado em três passos."}
        actions={<Button variant="outline" asChild><Link href="/protocolo-correspondencias"><ArrowLeft /> Voltar</Link></Button>} />
      <ol className="flex items-center gap-2" aria-label="Passos">
        {STEPS.map((s, i) => (
          <li key={s} className="flex flex-1 items-center gap-2">
            <span className={cn("grid size-7 shrink-0 place-items-center rounded-full text-xs font-semibold transition-colors", i < step ? "bg-primary text-primary-foreground" : i === step ? "bg-accent text-primary ring-2 ring-primary" : "bg-muted text-muted-foreground")}>{i < step ? <Check className="size-3.5" /> : i + 1}</span>
            <span className={cn("hidden text-[13px] sm:block", i === step ? "font-semibold" : "text-muted-foreground")} aria-current={i === step ? "step" : undefined}>{s}</span>
            {i < STEPS.length - 1 && <span className="h-px flex-1 bg-border" />}
          </li>
        ))}
      </ol>

      <AnimatePresence mode="wait">
        <motion.div key={step} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.22 }}>
          {step === 0 && (
            <Card className="p-5">
              <p className="mb-3 text-sm font-semibold">Seleccione a natureza do registo</p>
              <div role="radiogroup" aria-label="Natureza" className="grid gap-3 sm:grid-cols-2">
                {NATURES.map((n) => (
                  <button key={n.id} type="button" role="radio" aria-checked={nature === n.id} data-nature={n.id} onClick={() => setNature(n.id)}
                    className={cn("flex items-start gap-3 rounded-xl border p-4 text-left transition", nature === n.id ? "border-primary bg-accent shadow-[0_0_0_3px_rgba(22,139,85,0.12)]" : "border-border hover:border-primary/50 hover:bg-muted/40")}>
                    <span className={cn("grid size-10 shrink-0 place-items-center rounded-lg", nature === n.id ? "bg-primary text-primary-foreground" : "bg-accent text-primary")}><n.icon className="size-5" /></span>
                    <span><span className="block font-semibold">{REGISTRY_NATURE[n.id].label}</span><span className="mt-0.5 block text-[13px] text-muted-foreground">{n.text}</span></span>
                  </button>
                ))}
              </div>
            </Card>
          )}

          {step === 1 && nature && (
            <Card className="space-y-5 p-5">
              <p className="flex items-center gap-2 text-sm font-semibold"><Mail className="size-4 text-primary" /> {REGISTRY_NATURE[nature].label}</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Assunto" htmlFor="r-subject" error={errors.subject} required className="sm:col-span-2"><Input id="r-subject" value={f.subject} onChange={(e) => set("subject", e.target.value)} /></Field>
                <Field label="Remetente" htmlFor="r-sender" error={errors.sender} required><Input id="r-sender" value={f.sender} onChange={(e) => set("sender", e.target.value)} placeholder={direction === "entrada" ? "Entidade ou pessoa remetente" : ""} /></Field>
                <Field label="Destinatário" htmlFor="r-recipient" error={errors.recipient} required><Input id="r-recipient" value={f.recipient} onChange={(e) => set("recipient", e.target.value)} /></Field>
                <Field label="Entidade" htmlFor="r-entity" hint="Entidade externa envolvida"><Input id="r-entity" value={f.entity} onChange={(e) => set("entity", e.target.value)} /></Field>
                <Field label="Tipo de documento" htmlFor="r-type"><NativeSelect id="r-type" value={f.typeId} onChange={(e) => set("typeId", e.target.value as DocumentTypeId)}>{Object.values(DOCUMENT_TYPES).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</NativeSelect></Field>
                <Field label="Referência externa" htmlFor="r-ext"><Input id="r-ext" value={f.externalReference} onChange={(e) => set("externalReference", e.target.value)} placeholder="Referência do remetente" /></Field>
                <Field label="Data do documento" htmlFor="r-date" error={errors.documentDate} required><Input id="r-date" type="date" value={f.documentDate} onChange={(e) => set("documentDate", e.target.value)} /></Field>
                <Field label="Prioridade" htmlFor="r-prio"><NativeSelect id="r-prio" value={f.priority} onChange={(e) => set("priority", e.target.value as Priority)}>{Object.entries(PRIORITY).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</NativeSelect></Field>
                <Field label="Confidencialidade" htmlFor="r-conf"><NativeSelect id="r-conf" value={f.confidentiality} onChange={(e) => set("confidentiality", Number(e.target.value) as Confidentiality)}>{([1, 2, 3] as Confidentiality[]).map((c) => <option key={c} value={c}>{CONFIDENTIALITY[c].label}</option>)}</NativeSelect></Field>
                <Field label="Canal" htmlFor="r-channel"><NativeSelect id="r-channel" value={f.channel} onChange={(e) => set("channel", e.target.value as RegistryChannel)}>{CHANNELS.map((c) => <option key={c}>{c}</option>)}</NativeSelect></Field>
                <Field label={direction === "entrada" ? "Departamento responsável" : "Departamento de origem"} htmlFor="r-unit" error={errors.unitId} required={direction === "saida" || forward}>
                  <NativeSelect id="r-unit" value={f.unitId} onChange={(e) => { set("unitId", e.target.value); set("responsibleId", ""); }}><option value="">Seleccionar…</option>{targets.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</NativeSelect>
                </Field>
                <Field label="Responsável" htmlFor="r-resp" error={errors.responsibleId} hint="Por omissão, a chefia do departamento."><PersonSelect id="r-resp" value={f.responsibleId} onChange={(v) => set("responsibleId", v)} filter={inUnit ? (id) => inUnit.has(employees.find((e) => e.id === id)?.unitId ?? "") : undefined} /></Field>
                {direction === "entrada" && <Field label="Prazo de resposta" htmlFor="r-deadline"><Input id="r-deadline" type="date" value={f.deadline} onChange={(e) => set("deadline", e.target.value)} /></Field>}
                {direction === "saida" && (
                  <Field label="Documento a expedir (opcional)" htmlFor="r-doc" hint="Associa um documento aprovado ou assinado a este registo de saída." className="sm:col-span-2">
                    <NativeSelect id="r-doc" value={f.documentId} onChange={(e) => set("documentId", e.target.value)}><option value="">Digitalizar novo documento</option>{outgoingDocs.map((d) => <option key={d.id} value={d.id}>{d.reference} — {d.title}</option>)}</NativeSelect>
                  </Field>
                )}
                <Field label="Resumo" htmlFor="r-summary" className="sm:col-span-2"><Textarea id="r-summary" rows={3} value={f.summary} onChange={(e) => set("summary", e.target.value)} /></Field>
                <Field label="Observações" htmlFor="r-notes" className="sm:col-span-2"><Textarea id="r-notes" rows={2} value={f.notes} onChange={(e) => set("notes", e.target.value)} /></Field>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div><p className="mb-1.5 text-[13px] font-medium">Ficheiro principal</p><FileUploader value={mainFile} onChange={(v) => setMainFile(v.slice(-1))} uploadedById={ctx.employee.id} /></div>
                <div><p className="mb-1.5 text-[13px] font-medium">Anexos</p><FileUploader value={attachments} onChange={setAttachments} uploadedById={ctx.employee.id} /></div>
              </div>
            </Card>
          )}

          {step === 2 && nature && (
            <Card className="space-y-4 p-5">
              <p className="text-sm font-semibold">Confirme os dados antes de registar</p>
              <dl className="grid gap-x-6 gap-y-2.5 rounded-xl border border-border bg-muted/30 p-4 text-[13px] sm:grid-cols-2">
                <R k="Natureza" v={REGISTRY_NATURE[nature].label} />
                <R k="Assunto" v={f.subject} />
                <R k="Remetente" v={f.sender} />
                <R k="Destinatário" v={f.recipient} />
                <R k="Entidade" v={f.entity || "—"} />
                <R k="Tipo" v={DOCUMENT_TYPES[f.typeId].name} />
                <R k="Referência externa" v={f.externalReference || "—"} />
                <R k="Data do documento" v={formatDate(fromInputDate(f.documentDate, 9))} />
                <R k="Prioridade" v={PRIORITY[f.priority].label} />
                <R k="Departamento" v={unit.get(f.unitId)?.name ?? "—"} />
                <R k="Responsável" v={employee.get(f.responsibleId)?.name ?? "—"} />
                <R k="Prazo" v={f.deadline ? formatDate(fromInputDate(f.deadline)) : "—"} />
                <R k="Ficheiros" v={`${mainFile.length + attachments.length}`} />
                <R k="Referência" v="Atribuída automaticamente ao confirmar" />
              </dl>
              {direction === "entrada" && (
                <label className="flex items-center justify-between gap-3 rounded-xl border border-border p-3 text-[13px]">
                  <span><span className="block font-medium">Encaminhar de imediato ao departamento</span><span className="text-muted-foreground">{f.unitId ? `${unit.get(f.unitId)?.name} · ${employee.get(f.responsibleId)?.name ?? "—"}` : "Seleccione o departamento no passo anterior."}</span></span>
                  <Switch checked={forward && !!f.unitId} disabled={!f.unitId} onCheckedChange={(v) => setForward(!!v)} aria-label="Encaminhar de imediato" />
                </label>
              )}
            </Card>
          )}
        </motion.div>
      </AnimatePresence>

      <div className="flex justify-between gap-2">
        <Button variant="outline" disabled={step === 0 || (!!replyTo && step === 1)} onClick={() => setStep((s) => s - 1)}><ArrowLeft /> Anterior</Button>
        {step < 2 ? (
          <Button disabled={step === 0 && !nature} onClick={() => { if (step === 1 && !validate()) return; setStep((s) => s + 1); }}>Seguinte <ArrowRight /></Button>
        ) : (
          <Button onClick={submit} data-testid="confirmar-registo"><Stamp /> Confirmar e registar</Button>
        )}
      </div>
    </div>
  );
}

function R({ k, v }: { k: string; v: React.ReactNode }) {
  return <div><dt className="text-xs text-muted-foreground">{k}</dt><dd className="font-medium">{v}</dd></div>;
}
