"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, Check, CheckCircle2, ClipboardList, Eye, FileText, LayoutTemplate, Paperclip, Save, Send, ShieldCheck, Tags } from "lucide-react";
import { DOCUMENT_CATEGORIES, DOCUMENT_TYPES } from "@/config/document-types";
import { CONFIDENTIALITY, PRIORITY } from "@/config/labels";
import { ROLES } from "@/config/roles";
import { PageHeader } from "@/components/common/page-header";
import { FileUploader } from "@/components/common/file-uploader";
import { PersonSelect } from "@/components/common/person-select";
import { ConfidentialityBadge, PriorityBadge } from "@/components/common/badges";
import { DocumentPaper } from "@/components/documents/document-paper";
import { RichEditor } from "@/components/editor/rich-editor";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input, NativeSelect, Textarea } from "@/components/ui/input";
import { useAccess } from "@/hooks/use-access";
import { useLookups, useVisibleProcesses } from "@/hooks/use-visible";
import { getDepartmentOf } from "@/lib/org";
import { documentClassificationSchema, documentGeneralSchema } from "@/lib/validation/schemas";
import { addDays, toInputDate, fromInputDate } from "@/lib/utils/dates";
import { cn } from "@/lib/utils/cn";
import { services, type DocumentSubmitMode } from "@/services";
import { mutate, useData } from "@/stores/data-store";
import type { Attachment, Confidentiality, DocumentTypeId, Priority } from "@/types";

const STEPS = [
  { id: 1, label: "Tipo e modelo", icon: <LayoutTemplate /> },
  { id: 2, label: "Informação geral", icon: <FileText /> },
  { id: 3, label: "Classificação", icon: <Tags /> },
  { id: 4, label: "Conteúdo e anexos", icon: <Paperclip /> },
  { id: 5, label: "Revisão e submissão", icon: <Eye /> },
];

interface FormState {
  typeId: DocumentTypeId | "";
  templateId: string;
  title: string;
  subject: string;
  description: string;
  unitId: string;
  recipient: string;
  category: string;
  keywords: string;
  priority: Priority;
  confidentiality: Confidentiality;
  deadline: string;
  responsibleId: string;
  processId: string;
  content: string;
  attachments: Attachment[];
}

export function NewDocumentWizard() {
  const router = useRouter();
  const sp = useSearchParams();
  const ctx = useAccess()!;
  const templates = useData((s) => s.templates);
  const units = useData((s) => s.units);
  const sequences = useData((s) => s.sequences);
  const settings = useData((s) => s.settings);
  const processes = useVisibleProcesses();
  const { employee, unit } = useLookups();
  const myDept = getDepartmentOf(units, ctx.employee.unitId);
  const [step, setStep] = React.useState(1);
  const [dir, setDir] = React.useState(1);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [mode, setMode] = React.useState<DocumentSubmitMode>("registar");
  const [approver, setApprover] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  const initialTpl = templates.find((t) => t.id === sp.get("modelo"));
  const [f, setF] = React.useState<FormState>(() => ({
    typeId: initialTpl?.typeId ?? ((sp.get("tipo") as DocumentTypeId) || ""),
    templateId: initialTpl?.id ?? "",
    title: "", subject: "", description: "",
    unitId: myDept?.id ?? ctx.employee.unitId,
    recipient: "", category: "Administrativo", keywords: "",
    priority: "normal", confidentiality: 2, deadline: "", responsibleId: ctx.employee.id, processId: sp.get("processo") ?? "",
    content: initialTpl?.content ?? "", attachments: [],
  }));
  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => { setF((p) => ({ ...p, [k]: v })); setErrors((e) => ({ ...e, [k]: "" })); };

  const originUnits = React.useMemo(() => units.filter((u) => u.active && ["presidencia", "orgao", "gabinete", "administracao", "departamento", "seccao"].includes(u.kind)), [units]);
  const deptCode = getDepartmentOf(units, f.unitId)?.code ?? "GER";
  const previewRef = f.typeId ? (() => {
    const key = `${deptCode}/${DOCUMENT_TYPES[f.typeId].code}/${new Date().getFullYear()}`;
    return `${key}/${String((sequences[key] ?? 0) + 1).padStart(settings.sequenceDigits, "0")}`;
  })() : "—";

  const applyTemplate = (id: string) => {
    const t = templates.find((x) => x.id === id);
    if (!t) { set("templateId", ""); return; }
    setF((p) => ({ ...p, templateId: id, typeId: t.typeId, content: t.content, title: p.title || t.name }));
    toast.success("Modelo aplicado", { description: t.name });
  };

  const validate = (s: number) => {
    const errs: Record<string, string> = {};
    if (s === 1 && !f.typeId) errs.typeId = "Seleccione o tipo de documento.";
    if (s === 2) {
      const r = documentGeneralSchema.safeParse(f);
      if (!r.success) r.error.issues.forEach((i) => { errs[String(i.path[0])] = i.message; });
    }
    if (s === 3) {
      const r = documentClassificationSchema.safeParse(f);
      if (!r.success) r.error.issues.forEach((i) => { errs[String(i.path[0])] = i.message; });
      if (f.confidentiality > ctx.role.maxConfidentiality) errs.confidentiality = `O seu perfil permite classificar até ao nível ${ctx.role.maxConfidentiality}.`;
      if (f.deadline && new Date(f.deadline) < new Date(new Date().toDateString())) errs.deadline = "O prazo não pode ser anterior a hoje.";
    }
    if (s === 4 && f.content.replace(/<[^>]+>/g, "").trim().length < 20) errs.content = "O conteúdo deve ter pelo menos 20 caracteres.";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const go = (to: number) => {
    if (to > step) { for (let s = step; s < to; s++) if (!validate(s)) { setStep(s); toast.error("Verifique os campos assinalados."); return; } }
    setDir(to > step ? 1 : -1);
    setStep(to);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const submit = (m: DocumentSubmitMode) => {
    if (m !== "rascunho") { for (let s = 1; s <= 4; s++) if (!validate(s)) { setStep(s); toast.error("Existem campos por preencher."); return; } }
    else if (!f.typeId || f.title.trim().length < 3) { setStep(f.typeId ? 2 : 1); setErrors({ typeId: f.typeId ? "" : "Seleccione o tipo.", title: "Indique pelo menos um título." }); return; }
    if (m === "aprovacao" && !approver) { setErrors({ approver: "Seleccione o aprovador." }); return; }
    setSubmitting(true);
    setTimeout(() => {
      try {
        const doc = services.documents.create({
          typeId: f.typeId as DocumentTypeId, title: f.title.trim(), subject: f.subject.trim() || f.title.trim(), description: f.description, unitId: f.unitId,
          recipient: f.recipient, category: f.category, keywords: f.keywords.split(",").map((k) => k.trim()).filter(Boolean), priority: f.priority,
          confidentiality: f.confidentiality, deadline: f.deadline ? fromInputDate(f.deadline) : null, responsibleId: f.responsibleId || ctx.employee.id,
          processId: f.processId || null, content: f.content, attachments: f.attachments,
        }, m, approver || undefined);
        if (f.templateId) mutate((d) => { const t = d.templates.find((x) => x.id === f.templateId); if (t) t.usageCount += 1; });
        toast.success(m === "rascunho" ? "Rascunho guardado" : m === "aprovacao" ? "Documento submetido para aprovação" : "Documento registado", { description: `Referência ${doc.reference}` });
        router.push(`/documentos/${doc.id}`);
      } catch (e) {
        toast.error("Não foi possível criar o documento", { description: String(e) });
        setSubmitting(false);
      }
    }, 500);
  };

  const typeTemplates = templates.filter((t) => !f.typeId || t.typeId === f.typeId);

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Gestão documental" title="Novo documento" description="Crie, classifique e submeta um documento em cinco passos." actions={<Button variant="outline" asChild><Link href="/documentos"><ArrowLeft /> Cancelar</Link></Button>} />

      {/* Indicador de passos */}
      <Card className="p-3 sm:p-4">
        <ol className="flex items-center gap-1 sm:gap-2">
          {STEPS.map((s, i) => {
            const done = step > s.id;
            const active = step === s.id;
            return (
              <li key={s.id} className="flex flex-1 items-center gap-1 sm:gap-2">
                <button onClick={() => go(s.id)} className={cn("flex min-w-0 items-center gap-2 rounded-lg px-1.5 py-1 text-left transition sm:px-2", active && "bg-accent")} aria-current={active ? "step" : undefined}>
                  <span className={cn("grid size-8 shrink-0 place-items-center rounded-full border text-[13px] font-semibold transition [&_svg]:size-4", done ? "border-primary bg-primary text-primary-foreground" : active ? "border-primary text-primary" : "border-border text-muted-foreground")}>{done ? <Check /> : s.id}</span>
                  <span className={cn("hidden truncate text-[13px] font-medium md:block", !active && !done && "text-muted-foreground")}>{s.label}</span>
                </button>
                {i < STEPS.length - 1 && <span className={cn("h-px flex-1 transition-colors", done ? "bg-primary" : "bg-border")} />}
              </li>
            );
          })}
        </ol>
      </Card>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Card className="overflow-hidden p-4 sm:p-6">
          <AnimatePresence mode="wait" initial={false} custom={dir}>
            <motion.div key={step} custom={dir} initial={{ opacity: 0, x: dir * 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: dir * -24 }} transition={{ duration: 0.22 }}>
              {step === 1 && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-base font-semibold">Tipo de documento</h2>
                    <p className="text-sm text-muted-foreground">O tipo define o código na referência e o prazo de tratamento predefinido.</p>
                    {errors.typeId && <p className="mt-2 text-[13px] text-danger">{errors.typeId}</p>}
                    <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                      {Object.values(DOCUMENT_TYPES).filter((t) => t.active).map((t) => (
                        <button key={t.id} type="button" onClick={() => { set("typeId", t.id); if (!f.deadline && t.defaultDeadlineDays) set("deadline", toInputDate(addDays(new Date(), t.defaultDeadlineDays))); if (f.templateId && templates.find((x) => x.id === f.templateId)?.typeId !== t.id) set("templateId", ""); }}
                          className={cn("rounded-lg border px-3 py-2.5 text-left transition", f.typeId === t.id ? "border-primary bg-accent ring-1 ring-primary" : "border-border hover:border-brand-200 hover:bg-muted/50")}>
                          <span className="block text-[13px] font-medium">{t.name}</span>
                          <span className="font-mono text-[11px] text-muted-foreground">{t.code}{t.defaultDeadlineDays ? ` · ${t.defaultDeadlineDays} dias` : ""}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <h2 className="text-base font-semibold">Modelo (opcional)</h2>
                    <p className="text-sm text-muted-foreground">Comece a partir de um modelo institucional com a estrutura pré-preenchida.</p>
                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      <button type="button" onClick={() => setF((p) => ({ ...p, templateId: "", content: p.templateId ? "" : p.content }))} className={cn("rounded-lg border border-dashed px-3 py-3 text-left text-[13px] transition", !f.templateId ? "border-primary bg-accent" : "border-border hover:bg-muted/50")}>
                        <span className="font-medium">Documento em branco</span><span className="block text-xs text-muted-foreground">Sem estrutura pré-definida</span>
                      </button>
                      {typeTemplates.map((t) => (
                        <button key={t.id} type="button" onClick={() => applyTemplate(t.id)} className={cn("rounded-lg border px-3 py-3 text-left text-[13px] transition", f.templateId === t.id ? "border-primary bg-accent ring-1 ring-primary" : "border-border hover:bg-muted/50")}>
                          <span className="flex items-center gap-2 font-medium"><LayoutTemplate className="size-3.5 text-primary" />{t.name}</span>
                          <span className="line-clamp-1 block text-xs text-muted-foreground">{t.description}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Título" htmlFor="f-title" error={errors.title} required className="sm:col-span-2"><Input id="f-title" value={f.title} onChange={(e) => set("title", e.target.value)} placeholder="Ex.: Memorando sobre actualização do plano de férias" maxLength={160} /></Field>
                  <Field label="Assunto" htmlFor="f-subject" error={errors.subject} required className="sm:col-span-2"><Input id="f-subject" value={f.subject} onChange={(e) => set("subject", e.target.value)} placeholder="Resumo do assunto tratado" /></Field>
                  <Field label="Descrição" htmlFor="f-desc" error={errors.description} hint={`${f.description.length}/600`} className="sm:col-span-2"><Textarea id="f-desc" rows={3} value={f.description} onChange={(e) => set("description", e.target.value)} placeholder="Contexto adicional (opcional)" /></Field>
                  <Field label="Unidade de origem" htmlFor="f-unit" error={errors.unitId} required>
                    <NativeSelect id="f-unit" value={f.unitId} onChange={(e) => set("unitId", e.target.value)}>
                      {originUnits.map((u) => <option key={u.id} value={u.id}>{u.kind === "seccao" ? "— " : ""}{u.name}</option>)}
                    </NativeSelect>
                  </Field>
                  <Field label="Destinatário" htmlFor="f-rec" error={errors.recipient} required><Input id="f-rec" list="recipients" value={f.recipient} onChange={(e) => set("recipient", e.target.value)} placeholder="Unidade, pessoa ou entidade" /><datalist id="recipients">{units.filter((u) => u.kind !== "seccao").map((u) => <option key={u.id} value={u.name} />)}</datalist></Field>
                  <Field label="Categoria" htmlFor="f-cat" error={errors.category} required><NativeSelect id="f-cat" value={f.category} onChange={(e) => set("category", e.target.value)}>{DOCUMENT_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</NativeSelect></Field>
                  <Field label="Palavras-chave" htmlFor="f-kw" hint="Separadas por vírgulas"><Input id="f-kw" value={f.keywords} onChange={(e) => set("keywords", e.target.value)} placeholder="férias, planeamento, 2027" /></Field>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-5">
                  <div>
                    <p className="mb-2 text-[13px] font-medium">Prioridade</p>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {(Object.keys(PRIORITY) as Priority[]).map((p) => (
                        <button key={p} type="button" onClick={() => set("priority", p)} className={cn("rounded-lg border px-3 py-2.5 text-left transition", f.priority === p ? "border-primary bg-accent ring-1 ring-primary" : "border-border hover:bg-muted/50")}><PriorityBadge priority={p} /></button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="mb-2 text-[13px] font-medium">Nível de confidencialidade</p>
                    {errors.confidentiality && <p className="mb-2 text-[13px] text-danger">{errors.confidentiality}</p>}
                    <div className="grid gap-2 sm:grid-cols-5">
                      {([1, 2, 3, 4, 5] as Confidentiality[]).map((c) => (
                        <button key={c} type="button" disabled={c > ctx.role.maxConfidentiality} onClick={() => set("confidentiality", c)} className={cn("rounded-lg border px-3 py-2.5 text-left transition disabled:cursor-not-allowed disabled:opacity-40", f.confidentiality === c ? "border-primary bg-accent ring-1 ring-primary" : "border-border hover:bg-muted/50")}>
                          <ConfidentialityBadge level={c} />
                          <span className="mt-1.5 block text-[11.5px] leading-snug text-muted-foreground">{CONFIDENTIALITY[c].description}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-3">
                    <Field label="Prazo de tratamento" htmlFor="f-dl" error={errors.deadline}><Input id="f-dl" type="date" value={f.deadline} onChange={(e) => set("deadline", e.target.value)} /></Field>
                    <Field label="Responsável" htmlFor="f-resp" error={errors.responsibleId} required><PersonSelect id="f-resp" value={f.responsibleId} onChange={(v) => set("responsibleId", v)} preferred={[ctx.employee.id]} /></Field>
                    <Field label="Processo associado" htmlFor="f-proc"><NativeSelect id="f-proc" value={f.processId} onChange={(e) => set("processId", e.target.value)}><option value="">Nenhum</option>{processes.filter((p) => !["concluido", "arquivado", "rejeitado"].includes(p.status)).map((p) => <option key={p.id} value={p.id}>{p.reference} — {p.subject.slice(0, 50)}</option>)}</NativeSelect></Field>
                  </div>
                </div>
              )}

              {step === 4 && (
                <div className="space-y-4">
                  <div>
                    <p className="mb-2 text-[13px] font-medium">Conteúdo do documento <span className="text-danger">*</span></p>
                    {errors.content && <p className="mb-2 text-[13px] text-danger">{errors.content}</p>}
                    <RichEditor value={f.content} onChange={(v) => set("content", v)} minHeight={340} />
                  </div>
                  <div>
                    <p className="mb-2 text-[13px] font-medium">Anexos</p>
                    <FileUploader value={f.attachments} onChange={(v) => set("attachments", v)} uploadedById={ctx.employee.id} />
                    <p className="mt-1.5 text-xs text-muted-foreground">Os ficheiros ficam apenas na memória do navegador durante a sessão de demonstração — não são enviados para nenhum servidor.</p>
                  </div>
                </div>
              )}

              {step === 5 && (
                <div className="space-y-5">
                  <div className="grid gap-2 sm:grid-cols-3">
                    {([
                      { m: "rascunho", t: "Guardar como rascunho", d: "Pode continuar a editar mais tarde.", i: <Save /> },
                      { m: "registar", t: "Registar documento", d: "Atribui referência e inicia a tramitação.", i: <ClipboardList /> },
                      { m: "aprovacao", t: "Submeter para aprovação", d: "Regista e envia ao aprovador.", i: <ShieldCheck /> },
                    ] as const).map((o) => (
                      <button key={o.m} type="button" onClick={() => setMode(o.m)} className={cn("rounded-lg border p-3 text-left transition [&_svg]:size-4", mode === o.m ? "border-primary bg-accent ring-1 ring-primary" : "border-border hover:bg-muted/50")}>
                        <span className="flex items-center gap-2 text-[13.5px] font-medium text-foreground [&_svg]:text-primary">{o.i}{o.t}</span>
                        <span className="mt-0.5 block text-xs text-muted-foreground">{o.d}</span>
                      </button>
                    ))}
                  </div>
                  {mode === "aprovacao" && (
                    <Field label="Aprovador" htmlFor="f-appr" error={errors.approver} required><PersonSelect id="f-appr" value={approver} onChange={(v) => { setApprover(v); setErrors({}); }} filter={(id) => { const e = employee.get(id); return !!e && ["pca", "admin_af", "admin_op", "chefe_dep"].includes(e.roleId); }} /></Field>
                  )}
                  <div className="overflow-auto rounded-xl bg-[#e9eeeb] p-3 sm:p-5 dark:bg-[#0c1511]" style={{ maxHeight: 640 }}>
                    <DocumentPaper reference={`${previewRef} (provisória)`} title={f.title || "Sem título"} typeId={(f.typeId || "memorando") as DocumentTypeId} unitName={unit.get(f.unitId)?.name ?? ""} date={new Date().toISOString()} recipient={f.recipient} confidentiality={f.confidentiality} content={f.content} draft={mode === "rascunho"} zoom={0.85} />
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          <div className="mt-6 flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
            <Button variant="ghost" onClick={() => submit("rascunho")} disabled={submitting}><Save /> Guardar rascunho</Button>
            <div className="flex gap-2">
              {step > 1 && <Button variant="outline" onClick={() => go(step - 1)}><ArrowLeft /> Anterior</Button>}
              {step < 5 ? <Button onClick={() => go(step + 1)}>Seguinte <ArrowRight /></Button> : (
                <Button onClick={() => submit(mode)} disabled={submitting}>{submitting ? "A processar…" : <>{mode === "aprovacao" ? <Send /> : <CheckCircle2 />}{mode === "rascunho" ? "Guardar rascunho" : mode === "aprovacao" ? "Submeter" : "Registar documento"}</>}</Button>
              )}
            </div>
          </div>
        </Card>

        {/* Resumo lateral */}
        <Card className="h-fit p-4 xl:sticky xl:top-20">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Resumo</p>
          <p className="mt-2 font-mono text-[13px] text-primary">{previewRef}</p>
          <p className="text-[11px] text-muted-foreground">Referência provisória — atribuída no registo ({settings.referenceFormat}).</p>
          <dl className="mt-4 space-y-2.5 text-[13px]">
            <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Tipo</dt><dd className="text-right font-medium">{f.typeId ? DOCUMENT_TYPES[f.typeId].name : "—"}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Modelo</dt><dd className="truncate text-right">{templates.find((t) => t.id === f.templateId)?.name ?? "Em branco"}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Título</dt><dd className="line-clamp-2 text-right">{f.title || "—"}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Origem</dt><dd className="text-right">{unit.get(f.unitId)?.shortName}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Prioridade</dt><dd><PriorityBadge priority={f.priority} /></dd></div>
            <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Confidencialidade</dt><dd><ConfidentialityBadge level={f.confidentiality} compact /></dd></div>
            <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Responsável</dt><dd className="text-right">{employee.get(f.responsibleId)?.name ?? "—"}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Anexos</dt><dd>{f.attachments.length}</dd></div>
          </dl>
          <p className="mt-4 rounded-lg bg-muted/60 px-3 py-2 text-[11.5px] text-muted-foreground">Perfil: {ROLES[ctx.role.id].name}. Classificação máxima permitida: nível {ctx.role.maxConfidentiality}.</p>
        </Card>
      </div>
    </div>
  );
}
