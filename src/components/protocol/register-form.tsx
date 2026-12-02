"use client";
import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { toast } from "sonner";
import { Check, Inbox, Send, Stamp } from "lucide-react";
import { DOCUMENT_TYPES } from "@/config/document-types";
import { CONFIDENTIALITY, PRIORITY } from "@/config/labels";
import { FileUploader } from "@/components/common/file-uploader";
import { PersonSelect } from "@/components/common/person-select";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input, NativeSelect, Textarea } from "@/components/ui/input";
import { Switch } from "@/components/ui/menu";
import { useAccess } from "@/hooks/use-access";
import { correspondenceSchema } from "@/lib/validation/schemas";
import { fromInputDate } from "@/lib/utils/dates";
import { printArea } from "@/lib/utils/download";
import { services } from "@/services";
import { useData } from "@/stores/data-store";
import type { Attachment, Confidentiality, CorrespondenceDirection, DocumentTypeId, Priority, Protocol, Correspondence } from "@/types";
import { ProtocolReceipt } from "./protocol-receipt";

type Values = z.input<typeof correspondenceSchema>;

const CHANNELS = ["Correio físico", "E-mail institucional", "Entrega em mão", "Plataforma interna"] as const;

export function RegisterCorrespondenceForm({ direction, onDone, compact }: { direction: CorrespondenceDirection; onDone?: (r: { protocol: Protocol | null; correspondence: Correspondence }) => void; compact?: boolean }) {
  const ctx = useAccess()!;
  const units = useData((s) => s.units);
  const [files, setFiles] = React.useState<Attachment[]>([]);
  const [distribute, setDistribute] = React.useState(direction === "recebida");
  const [result, setResult] = React.useState<Protocol | null>(null);
  const isIn = direction === "recebida";
  const { register, handleSubmit, formState: { errors }, watch, setValue, reset, setError } = useForm<Values>({
    resolver: zodResolver(correspondenceSchema),
    defaultValues: {
      sender: isIn ? "" : "ALFA 5, S.A.", recipient: isIn ? "ALFA 5, S.A." : "", subject: "", summary: "", classification: "oficio", priority: "normal", confidentiality: 2,
      unitId: isIn ? "" : (units.find((u) => u.id === ctx.employee.unitId)?.id ?? ""), responsibleId: "", responseDeadline: "", channel: isIn ? "Correio físico" : "E-mail institucional",
    },
  });
  const unitId = watch("unitId");
  const responsibleId = watch("responsibleId");
  const targetUnits = units.filter((u) => u.active && u.kind !== "seccao");

  React.useEffect(() => {
    const head = units.find((u) => u.id === unitId)?.headId;
    if (head && distribute) setValue("responsibleId", head);
  }, [unitId, units, distribute, setValue]);

  const onSubmit = (v: Values) => {
    if (distribute && !v.responsibleId) { setError("responsibleId", { message: "Seleccione o responsável pelo tratamento." }); return; }
    const r = services.correspondence.register({
      direction, sender: v.sender, recipient: v.recipient, subject: v.subject, summary: v.summary ?? "", classification: v.classification as DocumentTypeId,
      priority: v.priority as Priority, confidentiality: Number(v.confidentiality) as Confidentiality, unitId: v.unitId, responsibleId: v.responsibleId || ctx.employee.id,
      responseDeadline: v.responseDeadline ? fromInputDate(v.responseDeadline) : null, channel: v.channel, attachments: files, distribute,
    });
    toast.success(r.protocol ? `Registado com o número ${r.protocol.number}` : "Correspondência registada", { description: distribute ? "Distribuída à unidade de destino." : undefined });
    setResult(r.protocol);
    onDone?.(r);
  };

  if (result) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-3 rounded-xl border border-success/40 bg-success-soft px-4 py-3 text-success"><span className="grid size-8 place-items-center rounded-full bg-success text-white"><Check className="size-4" /></span><div><p className="font-semibold">Registo efectuado com sucesso</p><p className="text-[13px] opacity-90">Número de protocolo atribuído automaticamente e comprovativo disponível para impressão.</p></div></div>
        <ProtocolReceipt protocol={result} />
        <div className="flex justify-center gap-2" data-print-hide>
          <Button variant="outline" onClick={() => { setResult(null); reset(); setFiles([]); }}>Registar outro</Button>
          <Button onClick={() => printArea()}><Stamp /> Imprimir comprovativo</Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Remetente" htmlFor="c-sender" error={errors.sender?.message} required><Input id="c-sender" {...register("sender")} placeholder={isIn ? "Entidade ou pessoa remetente" : ""} /></Field>
        <Field label="Destinatário" htmlFor="c-rec" error={errors.recipient?.message} required><Input id="c-rec" {...register("recipient")} placeholder={isIn ? "" : "Entidade destinatária"} /></Field>
        <Field label="Assunto" htmlFor="c-subj" error={errors.subject?.message} required className="sm:col-span-2"><Input id="c-subj" {...register("subject")} placeholder="Assunto da correspondência" /></Field>
        <Field label="Resumo" htmlFor="c-sum" className="sm:col-span-2"><Textarea id="c-sum" rows={3} {...register("summary")} placeholder="Breve resumo do conteúdo" /></Field>
        <Field label="Classificação" htmlFor="c-class"><NativeSelect id="c-class" {...register("classification")}>{Object.values(DOCUMENT_TYPES).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</NativeSelect></Field>
        <Field label="Canal" htmlFor="c-chan"><NativeSelect id="c-chan" {...register("channel")}>{CHANNELS.map((c) => <option key={c}>{c}</option>)}</NativeSelect></Field>
        <Field label="Prioridade" htmlFor="c-prio"><NativeSelect id="c-prio" {...register("priority")}>{Object.entries(PRIORITY).map(([k, p]) => <option key={k} value={k}>{p.label}</option>)}</NativeSelect></Field>
        <Field label="Confidencialidade" htmlFor="c-conf"><NativeSelect id="c-conf" {...register("confidentiality")}>{([1, 2, 3, 4, 5] as const).filter((c) => c <= ctx.role.maxConfidentiality).map((c) => <option key={c} value={c}>{CONFIDENTIALITY[c].label}</option>)}</NativeSelect></Field>
        <Field label={isIn ? "Unidade de destino" : "Unidade de origem"} htmlFor="c-unit" error={errors.unitId?.message} required>
          <NativeSelect id="c-unit" {...register("unitId")}><option value="">Seleccionar…</option>{targetUnits.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</NativeSelect>
        </Field>
        <Field label="Prazo de resposta" htmlFor="c-dl"><Input id="c-dl" type="date" {...register("responseDeadline")} /></Field>
      </div>

      <Card className="space-y-3 bg-muted/30 p-4">
        <label className="flex items-center justify-between gap-3">
          <span><span className="block text-[13.5px] font-medium">Distribuir imediatamente</span><span className="text-xs text-muted-foreground">Encaminha para a caixa de entrada do responsável da unidade.</span></span>
          <Switch checked={distribute} onCheckedChange={setDistribute} aria-label="Distribuir imediatamente" />
        </label>
        {distribute && (
          <Field label="Responsável pelo tratamento" htmlFor="c-resp" error={errors.responsibleId?.message}>
            <PersonSelect id="c-resp" value={responsibleId ?? ""} onChange={(v) => setValue("responsibleId", v, { shouldValidate: true })} />
          </Field>
        )}
      </Card>

      <div>
        <p className="mb-2 text-[13px] font-medium">Documento digitalizado / anexos</p>
        <FileUploader value={files} onChange={setFiles} uploadedById={ctx.employee.id} />
      </div>

      <div className={compact ? "flex justify-end" : "flex justify-end border-t border-border pt-4"}>
        <Button type="submit">{isIn ? <Inbox /> : <Send />}{isIn ? "Registar entrada" : direction === "expedida" ? "Registar saída" : "Registar"}</Button>
      </div>
    </form>
  );
}
