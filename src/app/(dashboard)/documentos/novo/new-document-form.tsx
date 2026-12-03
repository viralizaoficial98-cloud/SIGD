"use client";
/* Criação simplificada de documentos (uma única página).
   O assistente em cinco passos (new-document-wizard.tsx) mantém-se no código. */
import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { ArrowLeft, ChevronDown, Eye, FileSignature, Info, LayoutTemplate, Plus, Save, Send, Settings2, Trash2 } from "lucide-react";
import { DOCUMENT_CATEGORIES, DOCUMENT_TYPES } from "@/config/document-types";
import { CONFIDENTIALITY, PRIORITY } from "@/config/labels";
import { FileUploader } from "@/components/common/file-uploader";
import { PageHeader } from "@/components/common/page-header";
import { PersonSelect } from "@/components/common/person-select";
import { DocumentPaper } from "@/components/documents/document-paper";
import { RichEditor } from "@/components/editor/rich-editor";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader } from "@/components/ui/dialog";
import { Field, Input, NativeSelect } from "@/components/ui/input";
import { Switch } from "@/components/ui/menu";
import { useAccess } from "@/hooks/use-access";
import { useLookups, useVisibleProcesses } from "@/hooks/use-visible";
import { getDepartmentOf } from "@/lib/org";
import { addDays, formatDate, fromInputDate, toInputDate } from "@/lib/utils/dates";
import { cn } from "@/lib/utils/cn";
import { services, type DocumentSubmitMode } from "@/services";
import { mutate, useData } from "@/stores/data-store";
import type { Attachment, Confidentiality, DocumentTypeId, Priority } from "@/types";

const COMMON_TYPES: DocumentTypeId[] = ["oficio", "memorando", "circular", "despacho", "acta", "relatorio", "requisicao", "contrato", "parecer"];
const STEP_LABELS = ["Elaborado por", "Verificado por", "Aprovado por", "Autorizado por"];

export function NewDocumentForm() {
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
  const initialTpl = templates.find((t) => t.id === sp.get("modelo"));
  const initialType = (initialTpl?.typeId ?? (sp.get("tipo") as DocumentTypeId)) || "memorando";

  const [typeId, setTypeId] = React.useState<DocumentTypeId>(DOCUMENT_TYPES[initialType] ? initialType : "memorando");
  const [templateId, setTemplateId] = React.useState(initialTpl?.id ?? "");
  const [subject, setSubject] = React.useState("");
  const [recipient, setRecipient] = React.useState("");
  const [content, setContent] = React.useState(initialTpl?.content ?? "");
  const [attachments, setAttachments] = React.useState<Attachment[]>([]);
  const [priority, setPriority] = React.useState<Priority>("normal");
  const [deadline, setDeadline] = React.useState(() => (DOCUMENT_TYPES[initialType]?.defaultDeadlineDays ? toInputDate(addDays(new Date(), DOCUMENT_TYPES[initialType].defaultDeadlineDays!)) : ""));
  // Opções avançadas
  const [advanced, setAdvanced] = React.useState(false);
  const [title, setTitle] = React.useState("");
  const [unitId, setUnitId] = React.useState(myDept?.id ?? ctx.employee.unitId);
  const [category, setCategory] = React.useState("Administrativo");
  const [keywords, setKeywords] = React.useState("");
  const [confidentiality, setConfidentiality] = React.useState<Confidentiality>(2);
  const [responsibleId, setResponsibleId] = React.useState(ctx.employee.id);
  const [processId, setProcessId] = React.useState(sp.get("processo") ?? "");
  const [approverId, setApproverId] = React.useState("");
  const [needsSignature, setNeedsSignature] = React.useState(false);
  const [signers, setSigners] = React.useState<{ label: string; signerId: string }[]>([{ label: "Elaborado por", signerId: ctx.employee.id }, { label: "Aprovado por", signerId: "" }]);

  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [preview, setPreview] = React.useState(false);
  const [confirmSend, setConfirmSend] = React.useState(false);
  const [busy, setBusy] = React.useState(false);

  const deptCode = getDepartmentOf(units, unitId)?.code ?? "GER";
  const key = `${deptCode}/${DOCUMENT_TYPES[typeId].code}/${new Date().getFullYear()}`;
  const previewRef = `${key}/${String((sequences[key] ?? 0) + 1).padStart(settings.sequenceDigits, "0")}`;
  const originUnits = React.useMemo(() => units.filter((u) => u.active && ["presidencia", "orgao", "gabinete", "administracao", "departamento", "seccao"].includes(u.kind)), [units]);
  const typeTemplates = templates.filter((t) => t.typeId === typeId);
  const finalTitle = (title.trim() || subject.trim());

  const changeType = (t: DocumentTypeId) => {
    setTypeId(t);
    if (templateId && templates.find((x) => x.id === templateId)?.typeId !== t) setTemplateId("");
    const days = DOCUMENT_TYPES[t].defaultDeadlineDays;
    if (days) setDeadline(toInputDate(addDays(new Date(), days)));
  };
  const applyTemplate = (id: string) => {
    setTemplateId(id);
    const t = templates.find((x) => x.id === id);
    if (t) { setContent(t.content); toast.success("Modelo aplicado", { description: t.name }); }
  };

  const validate = (forDraft: boolean) => {
    const e: Record<string, string> = {};
    if (subject.trim().length < 5) e.subject = "Escreva o assunto (pelo menos 5 caracteres).";
    if (!forDraft) {
      if (recipient.trim().length < 2) e.recipient = "Indique o destinatário.";
      if (content.replace(/<[^>]+>/g, "").trim().length < 20) e.content = "Escreva o conteúdo do documento (pelo menos 20 caracteres).";
      if (deadline && new Date(deadline) < new Date(new Date().toDateString())) e.deadline = "O prazo não pode ser anterior a hoje.";
      if (confidentiality > ctx.role.maxConfidentiality) e.confidentiality = `O seu perfil permite classificar até ao nível ${ctx.role.maxConfidentiality}.`;
      if (needsSignature && signers.some((s) => !s.signerId)) e.signers = "Indique todos os signatários.";
    }
    setErrors(e);
    if (Object.keys(e).length) {
      if (e.confidentiality || e.signers) setAdvanced(true);
      toast.error("Verifique os campos assinalados.");
      return false;
    }
    return true;
  };

  const submit = (mode: DocumentSubmitMode) => {
    setBusy(true);
    try {
      const doc = services.documents.create({
        typeId, title: finalTitle, subject: subject.trim(), description: "", unitId, recipient: recipient.trim(), category,
        keywords: keywords.split(",").map((k) => k.trim()).filter(Boolean), priority, confidentiality, deadline: deadline ? fromInputDate(deadline) : null,
        responsibleId: responsibleId || ctx.employee.id, processId: processId || null, content, attachments,
      }, mode, mode === "aprovacao" ? approverId : undefined);
      if (needsSignature) services.signatures.setFlow(doc.id, signers.filter((s) => s.signerId));
      if (templateId) mutate((d) => { const t = d.templates.find((x) => x.id === templateId); if (t) t.usageCount += 1; });
      toast.success(mode === "rascunho" ? "Rascunho guardado" : mode === "aprovacao" ? "Documento enviado para aprovação" : "Documento enviado", { description: `Referência ${doc.reference}` });
      router.push(`/documentos/${doc.id}`);
    } catch (e) {
      toast.error("Não foi possível guardar o documento", { description: (e as Error).message });
      setBusy(false);
    }
  };

  const sendMode: DocumentSubmitMode = approverId ? "aprovacao" : "registar";

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Gestão documental" title="Novo Documento" description="Preencha os campos principais. Os restantes dados são preenchidos automaticamente." actions={<Button variant="outline" asChild><Link href="/documentos"><ArrowLeft /> Voltar</Link></Button>} />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <Card className="space-y-5 p-4 sm:p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Tipo de documento" htmlFor="nd-type" required>
              <NativeSelect id="nd-type" value={typeId} onChange={(e) => changeType(e.target.value as DocumentTypeId)}>
                <optgroup label="Mais utilizados">{COMMON_TYPES.filter((t) => DOCUMENT_TYPES[t]?.active).map((t) => <option key={t} value={t}>{DOCUMENT_TYPES[t].name}</option>)}</optgroup>
                <optgroup label="Outros">{Object.values(DOCUMENT_TYPES).filter((t) => t.active && !COMMON_TYPES.includes(t.id)).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</optgroup>
              </NativeSelect>
            </Field>
            <Field label="Modelo" htmlFor="nd-tpl" hint={typeTemplates.length ? "Opcional: começa com a estrutura preenchida" : "Sem modelos para este tipo"}>
              <NativeSelect id="nd-tpl" value={templateId} onChange={(e) => (e.target.value ? applyTemplate(e.target.value) : setTemplateId(""))} disabled={!typeTemplates.length}>
                <option value="">Documento em branco</option>
                {typeTemplates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </NativeSelect>
            </Field>
            <Field label="Assunto" htmlFor="nd-subject" error={errors.subject} required className="sm:col-span-2">
              <Input id="nd-subject" value={subject} onChange={(e) => { setSubject(e.target.value); setErrors((x) => ({ ...x, subject: "" })); }} placeholder="Ex.: Pedido de reforço de vigilância no posto da Mutamba" maxLength={160} />
            </Field>
            <Field label="Destinatário" htmlFor="nd-rec" error={errors.recipient} required className="sm:col-span-2">
              <Input id="nd-rec" list="nd-recipients" value={recipient} onChange={(e) => { setRecipient(e.target.value); setErrors((x) => ({ ...x, recipient: "" })); }} placeholder="Departamento, pessoa ou entidade" />
              <datalist id="nd-recipients">{units.filter((u) => u.kind !== "seccao").map((u) => <option key={u.id} value={u.name} />)}</datalist>
            </Field>
          </div>

          <div>
            <p className="mb-2 text-[13px] font-medium">Conteúdo <span className="text-danger">*</span></p>
            {errors.content && <p className="mb-2 text-[13px] text-danger">{errors.content}</p>}
            <RichEditor value={content} onChange={(v) => { setContent(v); setErrors((x) => ({ ...x, content: "" })); }} minHeight={300} />
          </div>

          <div>
            <p className="mb-2 text-[13px] font-medium">Anexos</p>
            <FileUploader value={attachments} onChange={setAttachments} uploadedById={ctx.employee.id} />
          </div>

          <div className="grid gap-4 sm:grid-cols-[1fr_220px]">
            <div>
              <p className="mb-2 text-[13px] font-medium">Prioridade</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="radiogroup" aria-label="Prioridade">
                {(Object.keys(PRIORITY) as Priority[]).map((p) => (
                  <button key={p} type="button" role="radio" aria-checked={priority === p} onClick={() => setPriority(p)} className={cn("rounded-xl border px-3 py-2 text-[13px] font-medium transition", priority === p ? "border-primary bg-accent text-accent-foreground ring-1 ring-primary" : "border-border hover:bg-muted/50")}>{PRIORITY[p].label}</button>
                ))}
              </div>
            </div>
            <Field label="Prazo" htmlFor="nd-dl" error={errors.deadline}><Input id="nd-dl" type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} /></Field>
          </div>

          {/* Opções avançadas */}
          <div className="rounded-xl border border-border">
            <button type="button" onClick={() => setAdvanced((v) => !v)} aria-expanded={advanced} className="flex w-full items-center gap-2 px-4 py-3 text-left text-[14px] font-medium">
              <Settings2 className="size-4 text-primary" /> Opções avançadas
              <span className="text-xs font-normal text-muted-foreground">aprovador, assinaturas, confidencialidade, categoria…</span>
              <ChevronDown className={cn("ml-auto size-4 transition-transform", advanced && "rotate-180")} />
            </button>
            <AnimatePresence initial={false}>
              {advanced && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }} className="overflow-hidden">
                  <div className="grid gap-4 border-t border-border p-4 sm:grid-cols-2">
                    <Field label="Aprovador" htmlFor="nd-appr" hint="Se indicar, o documento é enviado para aprovação">
                      <PersonSelect id="nd-appr" value={approverId} onChange={setApproverId} placeholder="Sem aprovação" filter={(id) => { const e = employee.get(id); return !!e && ["pca", "admin_af", "admin_op", "chefe_dep"].includes(e.roleId) && id !== ctx.employee.id; }} />
                    </Field>
                    <Field label="Responsável pelo tratamento" htmlFor="nd-resp"><PersonSelect id="nd-resp" value={responsibleId} onChange={setResponsibleId} preferred={[ctx.employee.id]} /></Field>
                    <Field label="Título (se diferente do assunto)" htmlFor="nd-title" className="sm:col-span-2"><Input id="nd-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={subject || "Igual ao assunto"} maxLength={160} /></Field>
                    <Field label="Unidade de origem" htmlFor="nd-unit"><NativeSelect id="nd-unit" value={unitId} onChange={(e) => setUnitId(e.target.value)}>{originUnits.map((u) => <option key={u.id} value={u.id}>{u.kind === "seccao" ? "— " : ""}{u.name}</option>)}</NativeSelect></Field>
                    <Field label="Confidencialidade" htmlFor="nd-conf" error={errors.confidentiality}><NativeSelect id="nd-conf" value={confidentiality} onChange={(e) => setConfidentiality(Number(e.target.value) as Confidentiality)}>{([1, 2, 3, 4, 5] as Confidentiality[]).map((c) => <option key={c} value={c} disabled={c > ctx.role.maxConfidentiality}>{c} — {CONFIDENTIALITY[c].label}</option>)}</NativeSelect></Field>
                    <Field label="Categoria" htmlFor="nd-cat"><NativeSelect id="nd-cat" value={category} onChange={(e) => setCategory(e.target.value)}>{DOCUMENT_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</NativeSelect></Field>
                    <Field label="Palavras-chave" htmlFor="nd-kw" hint="Separadas por vírgulas"><Input id="nd-kw" value={keywords} onChange={(e) => setKeywords(e.target.value)} placeholder="vigilância, reforço" /></Field>
                    <Field label="Processo associado" htmlFor="nd-proc" className="sm:col-span-2"><NativeSelect id="nd-proc" value={processId} onChange={(e) => setProcessId(e.target.value)}><option value="">Nenhum</option>{processes.filter((p) => !["concluido", "arquivado", "rejeitado"].includes(p.status)).map((p) => <option key={p.id} value={p.id}>{p.reference} — {p.subject.slice(0, 60)}</option>)}</NativeSelect></Field>
                    <div className="space-y-3 rounded-xl bg-muted/40 p-3 sm:col-span-2">
                      <label className="flex items-center justify-between gap-3 text-[13.5px] font-medium"><span className="flex items-center gap-2"><FileSignature className="size-4 text-primary" /> Exige assinatura</span><Switch checked={needsSignature} onCheckedChange={(v) => { setNeedsSignature(v); if (v && approverId) setSigners((s) => s.map((x) => (x.label === "Aprovado por" && !x.signerId ? { ...x, signerId: approverId } : x))); }} aria-label="Exige assinatura" /></label>
                      {needsSignature && (
                        <div className="space-y-2">
                          {errors.signers && <p className="text-[13px] text-danger">{errors.signers}</p>}
                          {signers.map((s, i) => (
                            <div key={i} className="grid gap-2 sm:grid-cols-[170px_1fr_auto]">
                              <NativeSelect aria-label={`Etapa ${i + 1}`} value={s.label} onChange={(e) => setSigners((x) => x.map((y, j) => (j === i ? { ...y, label: e.target.value } : y)))}>{STEP_LABELS.map((l) => <option key={l}>{l}</option>)}</NativeSelect>
                              <PersonSelect value={s.signerId} onChange={(v) => setSigners((x) => x.map((y, j) => (j === i ? { ...y, signerId: v } : y)))} />
                              <Button type="button" variant="ghost" size="icon" aria-label="Remover signatário" disabled={signers.length === 1} onClick={() => setSigners((x) => x.filter((_, j) => j !== i))}><Trash2 /></Button>
                            </div>
                          ))}
                          {signers.length < 4 && <Button type="button" variant="outline" size="sm" onClick={() => setSigners((x) => [...x, { label: STEP_LABELS[Math.min(x.length, 3)], signerId: "" }])}><Plus /> Adicionar signatário</Button>}
                          <p className="text-xs text-muted-foreground">O documento só pode ser concluído depois de todas as assinaturas.</p>
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-end">
            <Button variant="ghost" disabled={busy} onClick={() => validate(true) && submit("rascunho")}><Save /> Guardar rascunho</Button>
            <Button variant="outline" onClick={() => setPreview(true)}><Eye /> Pré-visualizar</Button>
            <Button disabled={busy} onClick={() => validate(false) && setConfirmSend(true)} data-testid="enviar-documento"><Send /> Enviar documento</Button>
          </div>
        </Card>

        {/* Dados preenchidos automaticamente */}
        <Card className="h-fit p-4 xl:sticky xl:top-20">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground"><Info className="size-3.5" /> Preenchido automaticamente</p>
          <dl className="mt-3 space-y-2.5 text-[13px]">
            <div><dt className="text-xs text-muted-foreground">Referência</dt><dd className="font-mono text-primary">{previewRef}</dd><dd className="text-[11px] text-muted-foreground">Confirmada ao guardar</dd></div>
            <div><dt className="text-xs text-muted-foreground">Autor</dt><dd className="font-medium">{ctx.employee.name}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Cargo</dt><dd>{ctx.employee.position}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Departamento</dt><dd>{unit.get(unitId)?.name}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Data</dt><dd>{formatDate(new Date())}</dd></div>
          </dl>
          {templateId && <p className="mt-4 flex items-center gap-1.5 rounded-lg bg-accent px-3 py-2 text-xs text-accent-foreground"><LayoutTemplate className="size-3.5" /> Modelo: {templates.find((t) => t.id === templateId)?.name}</p>}
        </Card>
      </div>

      <Dialog open={preview} onOpenChange={setPreview}>
        <DialogContent size="full">
          <DialogHeader title="Pré-visualização" description="Assim ficará o documento depois de guardado." icon={<Eye />} />
          <DialogBody className="bg-[#e9eeeb] dark:bg-[#0c1511]">
            <DocumentPaper reference={`${previewRef} (provisória)`} title={finalTitle || "Sem assunto"} typeId={typeId} unitName={unit.get(unitId)?.name ?? ""} date={new Date().toISOString()} recipient={recipient} confidentiality={confidentiality} content={content} draft
              signatureFlow={needsSignature ? signers.filter((s) => s.signerId).map((s, i) => ({ id: `p${i}`, label: s.label, signerId: s.signerId, status: "pendente", signedAt: null, signatureId: null })) : undefined} employees={employee} units={unit} />
          </DialogBody>
          <DialogFooter><Button variant="outline" onClick={() => setPreview(false)}>Fechar</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={confirmSend} onOpenChange={setConfirmSend}>
        <DialogContent size="sm">
          <DialogHeader title="Enviar documento?" description={finalTitle} icon={<Send />} />
          <DialogBody className="space-y-2 text-[13.5px]">
            <p>{sendMode === "aprovacao" ? <>O documento será enviado para aprovação de <strong>{employee.get(approverId)?.name}</strong>.</> : <>O documento será registado e enviado para tratamento de <strong>{employee.get(responsibleId)?.name}</strong>.</>}</p>
            <p className="text-muted-foreground">Destinatário: {recipient}{needsSignature ? ` · ${signers.length} assinatura(s) necessária(s)` : ""}</p>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmSend(false)}>Cancelar</Button>
            <Button disabled={busy} onClick={() => { setConfirmSend(false); submit(sendMode); }} data-testid="confirmar-envio"><Send /> Enviar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
