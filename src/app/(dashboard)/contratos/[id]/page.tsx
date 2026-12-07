"use client";
import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { AlertTriangle, ArrowLeft, CalendarPlus, CheckCircle2, FileSignature, FileText, FileX2, Lock, PenLine, Search, Send } from "lucide-react";
import { CONTRACT_TYPE } from "@/config/labels";
import { AccessDenied } from "@/components/layout/access-denied";
import { EmployeeAvatar } from "@/components/common/avatar";
import { ConfidentialityBadge, StatusBadge } from "@/components/common/badges";
import { EmptyState } from "@/components/common/empty-state";
import { FileIcon } from "@/components/common/file-icon";
import { PersonSelect } from "@/components/common/person-select";
import { ActivityTimeline } from "@/components/common/timeline";
import { TextPromptDialog } from "@/components/documents/workflow-dialogs";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader } from "@/components/ui/dialog";
import { Field, Input, Textarea } from "@/components/ui/input";
import { useAccess } from "@/hooks/use-access";
import { useLookups } from "@/hooks/use-visible";
import { can, canViewContract } from "@/lib/permissions";
import { daysBetween, formatDate, fromInputDate, toInputDate, addDays } from "@/lib/utils/dates";
import { formatBytes, formatKz } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import { services } from "@/services";
import { useData } from "@/stores/data-store";
import type { Contract } from "@/types";

export default function ContractPage() {
  const { id } = useParams<{ id: string }>();
  const ctx = useAccess();
  const c = useData((s) => s.contracts.find((x) => x.id === id));
  if (!c) return <Card className="mx-auto mt-10 max-w-lg"><EmptyState icon={<FileX2 />} title="Contrato não encontrado" action={<Button asChild variant="outline"><Link href="/contratos"><ArrowLeft /> Voltar</Link></Button>} /></Card>;
  if (!canViewContract(ctx, c)) return <AccessDenied resource={`Contrato ${c.number}`} />;
  return <Detail c={c} />;
}

const STAGES: { key: Contract["status"][]; label: string }[] = [
  { key: ["rascunho"], label: "Rascunho" },
  { key: ["em_revisao"], label: "Revisão" },
  { key: ["pendente_aprovacao"], label: "Aprovação" },
  { key: ["aguardar_assinatura"], label: "Assinatura" },
  { key: ["activo", "expirado", "encerrado"], label: "Em vigor / encerrado" },
];

function Detail({ c }: { c: Contract }) {
  const router = useRouter();
  const ctx = useAccess()!;
  const { employee, unit, document } = useLookups();
  const [dlg, setDlg] = React.useState<null | "rever" | "aprovacao" | "renovar" | "encerrar">(null);
  const [approver, setApprover] = React.useState("");
  const [newEnd, setNewEnd] = React.useState(toInputDate(addDays(c.endDate, 365)));
  const [note, setNote] = React.useState("");
  const now = new Date();
  const total = new Date(c.endDate).getTime() - new Date(c.startDate).getTime();
  const elapsed = Math.min(100, Math.max(0, ((now.getTime() - new Date(c.startDate).getTime()) / total) * 100));
  const daysLeft = daysBetween(now, c.endDate);
  const stageIdx = STAGES.findIndex((s) => s.key.includes(c.status));
  const manage = c.responsibleId === ctx.employee.id || ["pca", "admin_af", "admin_op", "chefe_dep"].includes(ctx.role.id);
  const act = (fn: () => void, msg: string) => { try { fn(); toast.success(msg); return true; } catch (e) { toast.error(String(e)); return false; } };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <button onClick={() => router.back()} className="mb-2 inline-flex items-center gap-1 text-[13px] text-muted-foreground hover:text-foreground"><ArrowLeft className="size-3.5" /> Voltar</button>
          <div className="flex flex-wrap items-center gap-2"><span className="font-mono text-[13px] text-muted-foreground">{c.number}</span><StatusBadge kind="contract" status={c.status} /><ConfidentialityBadge level={c.confidentiality} /></div>
          <h1 className="mt-1.5 text-xl font-semibold tracking-tight sm:text-2xl">{c.entity}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{c.object} · {CONTRACT_TYPE[c.type]}</p>
        </div>
        {manage && (
          <div className="flex flex-wrap gap-2">
            {c.status === "rascunho" && <Button onClick={() => setDlg("rever")}><Search /> Enviar para revisão</Button>}
            {c.status === "em_revisao" && <Button onClick={() => setDlg("aprovacao")}><Send /> Submeter a aprovação</Button>}
            {c.status === "pendente_aprovacao" && can(ctx, "aprovacoes.decidir") && <Button onClick={() => act(() => services.contracts.approve(c.id), "Contrato aprovado")}><CheckCircle2 /> Aprovar</Button>}
            {c.status === "aguardar_assinatura" && can(ctx, "aprovacoes.decidir") && <Button onClick={() => act(() => services.contracts.sign(c.id), "Contrato assinado (simulação — sem validade jurídica)")}><PenLine /> Assinar (simulação)</Button>}
            {["activo", "expirado"].includes(c.status) && <Button variant="outline" onClick={() => setDlg("renovar")}><CalendarPlus /> Renovar</Button>}
            {["activo", "expirado"].includes(c.status) && <Button variant="destructive-outline" onClick={() => setDlg("encerrar")}><Lock /> Encerrar</Button>}
          </div>
        )}
      </div>

      {c.status === "activo" && daysLeft <= 30 && daysLeft >= 0 && <div className="flex items-center gap-3 rounded-xl border border-warning/40 bg-warning-soft/70 px-4 py-3 text-[13.5px]"><AlertTriangle className="size-4 text-[#b45309]" /><span><strong>Alerta de vencimento:</strong> o contrato termina em {daysLeft} dias ({formatDate(c.endDate)}). Avalie a renovação ou encerramento.</span></div>}
      {c.status === "expirado" && <div className="flex items-center gap-3 rounded-xl border border-danger/30 bg-danger-soft/70 px-4 py-3 text-[13.5px]"><AlertTriangle className="size-4 text-danger" /><span><strong>Contrato expirado</strong> há {Math.abs(daysLeft)} dias. Regularize através de renovação ou encerramento formal.</span></div>}

      <Card className="p-5">
        <p className="mb-4 text-[13.5px] font-semibold">Ciclo de vida</p>
        <ol className="grid grid-cols-5 gap-1">
          {STAGES.map((s, i) => (
            <li key={s.label} className="text-center">
              <div className={cn("h-1.5 rounded-full", i < stageIdx ? "bg-primary" : i === stageIdx ? "bg-primary/60" : "bg-muted")} />
              <p className={cn("mt-2 text-[11.5px] sm:text-[12.5px]", i <= stageIdx ? "font-medium" : "text-muted-foreground")}>{s.label}</p>
            </li>
          ))}
        </ol>
        <div className="mt-6">
          <div className="mb-1.5 flex justify-between text-xs text-muted-foreground"><span>Início {formatDate(c.startDate)}</span><span>{c.status === "activo" ? `${daysLeft} dias restantes` : ""}</span><span>Fim {formatDate(c.endDate)}</span></div>
          <div className="relative h-3 overflow-hidden rounded-full bg-muted">
            <div className={cn("h-full rounded-full transition-[width] duration-700", daysLeft < 0 ? "bg-danger/70" : daysLeft <= 30 ? "bg-warning" : "bg-primary")} style={{ width: `${elapsed}%` }} />
          </div>
          <p className="mt-1.5 text-xs text-muted-foreground">Vigência decorrida: {Math.round(elapsed)}%</p>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-4">
          <Card>
            <CardHeader title="Dados contratuais" />
            <dl className="grid gap-x-6 gap-y-3 border-t border-border p-5 text-[13px] sm:grid-cols-2">
              <div><dt className="text-muted-foreground">Entidade</dt><dd className="font-medium">{c.entity}</dd></div>
              <div><dt className="text-muted-foreground">Tipo</dt><dd>{CONTRACT_TYPE[c.type]}</dd></div>
              <div><dt className="text-muted-foreground">Valor</dt><dd className="font-medium tabular-nums">{c.value ? formatKz(c.value) : "Sem valor associado"}</dd></div>
              <div><dt className="text-muted-foreground">Departamento</dt><dd>{unit.get(c.unitId)?.name}</dd></div>
              <div><dt className="text-muted-foreground">Responsável</dt><dd className="flex items-center gap-1.5"><EmployeeAvatar employee={employee.get(c.responsibleId)} size="xs" />{employee.get(c.responsibleId)?.name}</dd></div>
              <div><dt className="text-muted-foreground">Renovações</dt><dd>{c.renewals.length}</dd></div>
              <div className="sm:col-span-2"><dt className="text-muted-foreground">Objecto</dt><dd>{c.object}</dd></div>
            </dl>
          </Card>
          <Card>
            <CardHeader title="Documentos e anexos" />
            <div className="space-y-2 border-t border-border p-4">
              {c.documentIds.map((id) => { const d = document.get(id); return d ? <Link key={id} href={`/documentos/${id}`} className="flex items-center gap-3 rounded-lg border border-border px-3 py-2.5 hover:bg-muted"><FileText className="size-5 text-primary" /><span className="min-w-0 flex-1"><span className="block truncate text-[13.5px] font-medium">{d.title}</span><span className="font-mono text-xs text-muted-foreground">{d.reference}</span></span><StatusBadge status={d.status} /></Link> : null; })}
              {c.attachments.map((a) => <div key={a.id} className="flex items-center gap-3 rounded-lg border border-border px-3 py-2"><FileIcon kind={a.kind} size="sm" /><span className="min-w-0 flex-1 truncate text-[13px]">{a.name}</span><span className="text-xs text-muted-foreground">{formatBytes(a.size)}</span></div>)}
              {c.documentIds.length === 0 && c.attachments.length === 0 && <p className="text-[13px] text-muted-foreground">Sem documentos associados.</p>}
            </div>
          </Card>
          {c.renewals.length > 0 && (
            <Card>
              <CardHeader title="Renovações" />
              <ul className="divide-y divide-border border-t border-border">{c.renewals.map((r) => <li key={r.id} className="px-5 py-3 text-[13px]"><p><strong>{formatDate(r.previousEnd)}</strong> → <strong>{formatDate(r.newEnd)}</strong></p><p className="text-xs text-muted-foreground">{employee.get(r.byId)?.name} · {formatDate(r.at)}{r.note ? ` · ${r.note}` : ""}</p></li>)}</ul>
            </Card>
          )}
        </div>
        <Card>
          <CardHeader title="Histórico" icon={<FileSignature />} />
          <div className="border-t border-border p-4"><ActivityTimeline items={[...c.history].reverse()} employees={employee} /></div>
        </Card>
      </div>

      <TextPromptDialog open={dlg === "rever"} onOpenChange={(v) => !v && setDlg(null)} title="Enviar para revisão" label="Nota para o revisor" confirm="Enviar" icon={<Search />} onConfirm={(t) => act(() => services.contracts.review(c.id, t), "Contrato em revisão")} />
      <TextPromptDialog open={dlg === "encerrar"} onOpenChange={(v) => !v && setDlg(null)} destructive title="Encerrar contrato" label="Motivo do encerramento" minLength={5} confirm="Encerrar" icon={<Lock />} onConfirm={(t) => act(() => services.contracts.close(c.id, t), "Contrato encerrado")} />
      <Dialog open={dlg === "aprovacao"} onOpenChange={(v) => !v && setDlg(null)}>
        <DialogContent size="sm">
          <DialogHeader title="Submeter a aprovação" icon={<Send />} />
          <DialogBody><Field label="Aprovador" htmlFor="ca-ap" required><PersonSelect id="ca-ap" value={approver} onChange={setApprover} /></Field></DialogBody>
          <DialogFooter><Button variant="outline" onClick={() => setDlg(null)}>Cancelar</Button><Button disabled={!approver} onClick={() => { if (act(() => services.contracts.sendForApproval(c.id, approver), "Submetido a aprovação")) setDlg(null); }}>Submeter</Button></DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={dlg === "renovar"} onOpenChange={(v) => !v && setDlg(null)}>
        <DialogContent size="sm">
          <DialogHeader title="Renovar contrato" description="A renovação fica pendente de aprovação." icon={<CalendarPlus />} />
          <DialogBody className="space-y-3">
            <Field label="Nova data de término" htmlFor="cr-end" required><Input id="cr-end" type="date" value={newEnd} onChange={(e) => setNewEnd(e.target.value)} /></Field>
            <Field label="Observações" htmlFor="cr-note"><Textarea id="cr-note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
          </DialogBody>
          <DialogFooter><Button variant="outline" onClick={() => setDlg(null)}>Cancelar</Button><Button onClick={() => { if (new Date(newEnd) <= new Date(c.endDate)) { toast.error("A nova data deve ser posterior ao término actual."); return; } if (act(() => services.contracts.renew(c.id, fromInputDate(newEnd), note), "Renovação registada — pendente de aprovação")) setDlg(null); }}>Renovar</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
