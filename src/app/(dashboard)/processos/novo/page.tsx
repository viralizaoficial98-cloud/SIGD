"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, Check, FolderPlus, Workflow as WfIcon } from "lucide-react";
import { CONFIDENTIALITY, PRIORITY } from "@/config/labels";
import { PageHeader } from "@/components/common/page-header";
import { SearchInput } from "@/components/common/search-input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Field, Input, NativeSelect, Textarea } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/menu";
import { useAccess } from "@/hooks/use-access";
import { useLookups, useVisibleDocuments } from "@/hooks/use-visible";
import { getDepartmentOf } from "@/lib/org";
import { processSchema } from "@/lib/validation/schemas";
import { fromInputDate } from "@/lib/utils/dates";
import { normalize } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import { services } from "@/services";
import { useData } from "@/stores/data-store";
import type { Confidentiality, Priority } from "@/types";

type Values = z.input<typeof processSchema>;

export default function NovoProcessoPage() {
  const router = useRouter();
  const ctx = useAccess()!;
  const workflows = useData((s) => s.workflows).filter((w) => w.active);
  const units = useData((s) => s.units);
  const docs = useVisibleDocuments();
  const { unit } = useLookups();
  const [docIds, setDocIds] = React.useState<string[]>([]);
  const [dq, setDq] = React.useState("");
  const myDept = getDepartmentOf(units, ctx.employee.unitId);
  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<Values>({
    resolver: zodResolver(processSchema),
    defaultValues: { workflowId: "", subject: "", originUnitId: myDept?.id ?? ctx.employee.unitId, priority: "normal", confidentiality: 2, deadline: "", estimatedValue: "", note: "" },
  });
  const wfId = watch("workflowId");
  const wf = workflows.find((w) => w.id === wfId);
  const hasCondition = wf?.steps.some((s) => s.kind === "condicao");

  const onSubmit = (v: Values) => {
    try {
      const p = services.processes.create({
        workflowId: v.workflowId, subject: v.subject, originUnitId: v.originUnitId, priority: v.priority as Priority, confidentiality: Number(v.confidentiality) as Confidentiality,
        deadline: v.deadline ? fromInputDate(v.deadline) : null, documentIds: docIds, estimatedValue: v.estimatedValue ? Number(String(v.estimatedValue).replace(/\D/g, "")) : null, note: v.note ?? "",
      });
      toast.success("Processo iniciado", { description: `${p.reference} — a primeira etapa foi activada.` });
      router.push(`/processos/${p.id}`);
    } catch (e) { toast.error("Não foi possível criar o processo", { description: String(e) }); }
  };

  const candidates = docs.filter((d) => !d.processId && !["arquivado", "rejeitado"].includes(d.status) && (!dq || normalize(`${d.reference} ${d.title}`).includes(normalize(dq)))).slice(0, 30);

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <PageHeader eyebrow="Processos e actividades" title="Novo processo" description="Escolha o circuito de tramitação; as etapas e responsáveis são atribuídos automaticamente." actions={<Button variant="outline" asChild><Link href="/processos"><ArrowLeft /> Cancelar</Link></Button>} />
      <Card>
        <CardHeader title="1. Circuito de tramitação" description="Fluxos provisórios configurados no editor de workflows." icon={<WfIcon />} />
        <div className="grid gap-2 border-t border-border p-4 sm:grid-cols-2 xl:grid-cols-4">
          {workflows.map((w) => (
            <button type="button" key={w.id} onClick={() => setValue("workflowId", w.id, { shouldValidate: true })} className={cn("rounded-lg border p-3 text-left transition", wfId === w.id ? "border-primary bg-accent ring-1 ring-primary" : "border-border hover:bg-muted/50")}>
              <p className="flex items-center justify-between gap-2 text-[13.5px] font-medium">{w.processType}{wfId === w.id && <Check className="size-4 text-primary" />}</p>
              <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{w.description}</p>
              <p className="mt-1.5 text-[11px] text-muted-foreground">{w.steps.filter((s) => s.kind !== "inicio").length} etapas · v{w.version}</p>
            </button>
          ))}
        </div>
        {errors.workflowId && <p className="px-5 pb-3 text-[13px] text-danger">{errors.workflowId.message}</p>}
        {wf && (
          <div className="scrollbar-thin flex items-center gap-1.5 overflow-x-auto border-t border-border px-4 py-3">
            {wf.steps.map((s, i) => (
              <React.Fragment key={s.id}>
                <span className={cn("whitespace-nowrap rounded-full border px-2.5 py-1 text-xs", s.kind === "condicao" ? "border-warning/50 bg-warning-soft" : s.kind === "inicio" || s.kind === "fim" ? "border-primary/40 bg-accent" : "border-border bg-card")}>{s.label}</span>
                {i < wf.steps.length - 1 && <ArrowRight className="size-3 shrink-0 text-muted-foreground" />}
              </React.Fragment>
            ))}
          </div>
        )}
      </Card>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader title="2. Dados do processo" />
          <div className="grid gap-4 border-t border-border p-4 sm:grid-cols-2">
            <Field label="Assunto" htmlFor="p-subj" error={errors.subject?.message} required className="sm:col-span-2"><Input id="p-subj" {...register("subject")} placeholder="Ex.: Aquisição de equipamento de comunicação para a Região Norte" /></Field>
            <Field label="Unidade de origem" htmlFor="p-unit" error={errors.originUnitId?.message} required><NativeSelect id="p-unit" {...register("originUnitId")}>{units.filter((u) => u.active && u.kind !== "seccao").map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</NativeSelect></Field>
            <Field label="Prazo global" htmlFor="p-dl" hint="Se vazio, é calculado pela soma dos SLA"><Input id="p-dl" type="date" {...register("deadline")} /></Field>
            <Field label="Prioridade" htmlFor="p-prio"><NativeSelect id="p-prio" {...register("priority")}>{Object.entries(PRIORITY).map(([k, p]) => <option key={k} value={k}>{p.label}</option>)}</NativeSelect></Field>
            <Field label="Confidencialidade" htmlFor="p-conf"><NativeSelect id="p-conf" {...register("confidentiality")}>{([1, 2, 3, 4, 5] as const).filter((c) => c <= ctx.role.maxConfidentiality).map((c) => <option key={c} value={c}>{CONFIDENTIALITY[c].label}</option>)}</NativeSelect></Field>
            {(hasCondition || wfId === "wf-despesas") && <Field label="Valor estimado (Kz)" htmlFor="p-val" hint={hasCondition ? "Determina o ramo condicional do fluxo (ex.: > 5 000 000 Kz requer aprovação do PCA)" : undefined} className="sm:col-span-2"><Input id="p-val" inputMode="numeric" {...register("estimatedValue")} placeholder="Ex.: 7500000" /></Field>}
            <Field label="Nota de abertura" htmlFor="p-note" className="sm:col-span-2"><Textarea id="p-note" rows={3} {...register("note")} placeholder="Enquadramento e instruções para a primeira etapa" /></Field>
          </div>
        </Card>
        <Card>
          <CardHeader title="3. Documentos associados" description={`${docIds.length} seleccionados`} />
          <div className="space-y-2 border-t border-border p-4">
            <SearchInput value={dq} onChange={setDq} placeholder="Pesquisar documentos…" />
            <ul className="max-h-[340px] space-y-1 overflow-y-auto scrollbar-thin">
              {candidates.map((d) => (
                <li key={d.id}>
                  <label className={cn("flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2 transition hover:bg-muted", docIds.includes(d.id) && "bg-accent")}>
                    <Checkbox checked={docIds.includes(d.id)} onCheckedChange={(v) => setDocIds((p) => (v ? [...p, d.id] : p.filter((x) => x !== d.id)))} />
                    <span className="min-w-0 flex-1"><span className="block truncate text-[13px] font-medium">{d.title}</span><span className="font-mono text-[11px] text-muted-foreground">{d.reference} · {unit.get(d.unitId)?.shortName}</span></span>
                    <Badge tone="neutral">{d.typeId}</Badge>
                  </label>
                </li>
              ))}
            </ul>
          </div>
        </Card>
      </div>
      <div className="flex justify-end gap-2"><Button variant="outline" asChild><Link href="/processos">Cancelar</Link></Button><Button type="submit"><FolderPlus /> Iniciar processo</Button></div>
    </form>
  );
}
