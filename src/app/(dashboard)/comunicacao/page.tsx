"use client";
import * as React from "react";
import { toast } from "sonner";
import { Check, Eye, Megaphone, Pin, PinOff, Plus, Send } from "lucide-react";
import { ANNOUNCEMENT_TYPE } from "@/config/labels";
import { EmployeeAvatar } from "@/components/common/avatar";
import { EmptyState } from "@/components/common/empty-state";
import { FilterSelect } from "@/components/common/filters";
import { PageHeader } from "@/components/common/page-header";
import { RichEditor } from "@/components/editor/rich-editor";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader } from "@/components/ui/dialog";
import { Field, Input, NativeSelect } from "@/components/ui/input";
import { Switch } from "@/components/ui/menu";
import { Progress } from "@/components/ui/misc";
import { useAccess } from "@/hooks/use-access";
import { useLookups } from "@/hooks/use-visible";
import { getAncestors } from "@/lib/org";
import { formatDateTime, formatRelative } from "@/lib/utils/dates";
import { stripHtml } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import { services } from "@/services";
import { useData } from "@/stores/data-store";
import type { Announcement, AnnouncementType } from "@/types";

export default function ComunicacaoPage() {
  const ctx = useAccess()!;
  const announcements = useData((s) => s.announcements);
  const employees = useData((s) => s.employees);
  const units = useData((s) => s.units);
  const { employee, unit } = useLookups();
  const me = ctx.employee.id;
  const myUnits = React.useMemo(() => new Set([ctx.employee.unitId, ...getAncestors(units, ctx.employee.unitId).map((u) => u.id)]), [units, ctx.employee.unitId]);
  const [type, setType] = React.useState("");
  const [expanded, setExpanded] = React.useState<string | null>(null);
  const [newOpen, setNewOpen] = React.useState(false);
  const canPublish = !["funcionario", "auditor", "apoio_tecnico"].includes(ctx.role.id);

  const audienceSize = React.useCallback((a: Announcement) => {
    if (a.audience.kind === "empresa") return employees.length;
    if (a.audience.kind === "funcionario") return a.audience.ids.length;
    return employees.filter((e) => [e.unitId, ...getAncestors(units, e.unitId).map((u) => u.id)].some((u) => a.audience.ids.includes(u))).length;
  }, [employees, units]);

  const forMe = (a: Announcement) => a.authorId === me || a.audience.kind === "empresa" || (a.audience.kind === "funcionario" ? a.audience.ids.includes(me) : a.audience.ids.some((u) => myUnits.has(u))) || ctx.role.id === "pca";
  const list = announcements.filter(forMe).filter((a) => !type || a.type === type).sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.publishedAt.localeCompare(a.publishedAt));
  const unread = list.filter((a) => !a.readBy.includes(me)).length;

  const audienceLabel = (a: Announcement) => a.audience.kind === "empresa" ? "Toda a empresa" : a.audience.kind === "funcionario" ? `${a.audience.ids.length} colaboradores` : a.audience.ids.map((u) => unit.get(u)?.shortName).join(", ");

  return (
    <div className="space-y-4">
      <PageHeader eyebrow="Gestão institucional" title="Comunicação interna" description={`Comunicados, circulares, avisos e notícias institucionais · ${unread} por ler.`} actions={canPublish ? <Button onClick={() => setNewOpen(true)}><Plus /> Publicar comunicado</Button> : null} />
      <Card className="flex flex-wrap items-center gap-2 p-3">
        <FilterSelect label="Tipo" value={type} onChange={setType} options={Object.entries(ANNOUNCEMENT_TYPE).map(([value, label]) => ({ value, label }))} />
        {unread > 0 && <Button variant="ghost" size="sm" onClick={() => { list.filter((a) => !a.readBy.includes(me)).forEach((a) => services.communication.markRead(a.id)); toast.success("Todos marcados como lidos"); }}><Check /> Marcar todos como lidos</Button>}
      </Card>
      {list.length === 0 && <Card><EmptyState icon={<Megaphone />} title="Sem comunicados" /></Card>}
      <div className="space-y-3">
        {list.map((a) => {
          const read = a.readBy.includes(me);
          const size = audienceSize(a);
          const pct = size ? Math.min(100, (a.readBy.length / size) * 100) : 0;
          const isOpen = expanded === a.id;
          const showStats = a.authorId === me || ["pca", "admin_af", "admin_op", "chefe_dep", "secretariado"].includes(ctx.role.id);
          return (
            <Card key={a.id} className={cn("overflow-hidden transition", !read && "border-l-4 border-l-primary", a.priority && "ring-1 ring-warning/40")}>
              <div className="p-4 sm:p-5">
                <div className="flex flex-wrap items-center gap-2">
                  {a.pinned && <Badge tone="brand"><Pin className="size-3" /> Fixado</Badge>}
                  <Badge tone="neutral">{ANNOUNCEMENT_TYPE[a.type]}</Badge>
                  {a.priority && <Badge tone="warning" dot>Prioritário</Badge>}
                  {!read && <Badge tone="info" dot>Novo</Badge>}
                  <span className="ml-auto text-xs text-muted-foreground">{formatRelative(a.publishedAt)}</span>
                </div>
                <button className="mt-2 block text-left" onClick={() => { setExpanded(isOpen ? null : a.id); if (!read) services.communication.markRead(a.id); }}>
                  <h2 className="text-[16px] font-semibold leading-snug hover:text-primary">{a.title}</h2>
                </button>
                {isOpen ? <div className="doc-content mt-2 text-foreground" dangerouslySetInnerHTML={{ __html: a.body }} /> : <p className="mt-1 line-clamp-2 text-[13.5px] text-muted-foreground">{stripHtml(a.body)}</p>}
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1.5"><EmployeeAvatar employee={employee.get(a.authorId)} size="xs" />{employee.get(a.authorId)?.name}</span>
                  <span>Destinatários: {audienceLabel(a)}</span>
                  <span>{formatDateTime(a.publishedAt)}</span>
                  {showStats && <span className="flex w-44 items-center gap-2"><Eye className="size-3.5" /><Progress value={pct} size="sm" /><span className="tabular-nums">{Math.round(pct)}%</span></span>}
                  <div className="ml-auto flex gap-1">
                    {!isOpen && <Button variant="ghost" size="sm" onClick={() => { setExpanded(a.id); if (!read) services.communication.markRead(a.id); }}>Ler mais</Button>}
                    {(a.authorId === me || ctx.role.id === "pca") && <Button variant="ghost" size="sm" onClick={() => { services.communication.togglePin(a.id); toast.success(a.pinned ? "Desafixado" : "Fixado no topo"); }}>{a.pinned ? <PinOff /> : <Pin />}{a.pinned ? "Desafixar" : "Fixar"}</Button>}
                  </div>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
      <PublishDialog open={newOpen} onOpenChange={setNewOpen} />
    </div>
  );
}

function PublishDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const units = useData((s) => s.units);
  const [f, setF] = React.useState({ type: "comunicado" as AnnouncementType, title: "", body: "", audience: "empresa" as "empresa" | "administracao" | "departamento", unitId: "", priority: false, pinned: false });
  const targetUnits = units.filter((u) => (f.audience === "administracao" ? u.kind === "administracao" || u.kind === "presidencia" : u.kind === "departamento"));
  const submit = () => {
    if (f.title.trim().length < 5) { toast.error("Indique o título."); return; }
    if (stripHtml(f.body).trim().length < 10) { toast.error("Escreva o conteúdo do comunicado."); return; }
    if (f.audience !== "empresa" && !f.unitId) { toast.error("Seleccione a unidade destinatária."); return; }
    services.communication.publish({ type: f.type, title: f.title.trim(), body: f.body, audience: { kind: f.audience, ids: f.audience === "empresa" ? [] : [f.unitId] }, priority: f.priority, pinned: f.pinned });
    toast.success("Comunicado publicado", { description: "Os destinatários foram notificados (simulação)." });
    onOpenChange(false);
    setF({ ...f, title: "", body: "" });
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="xl">
        <DialogHeader title="Publicar comunicado" icon={<Megaphone />} />
        <DialogBody className="max-h-[72vh] space-y-4 overflow-y-auto">
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Tipo" htmlFor="an-type"><NativeSelect id="an-type" value={f.type} onChange={(e) => setF({ ...f, type: e.target.value as AnnouncementType })}>{Object.entries(ANNOUNCEMENT_TYPE).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</NativeSelect></Field>
            <Field label="Destinatários" htmlFor="an-aud"><NativeSelect id="an-aud" value={f.audience} onChange={(e) => setF({ ...f, audience: e.target.value as typeof f.audience, unitId: "" })}><option value="empresa">Toda a empresa</option><option value="administracao">Administração</option><option value="departamento">Departamento</option></NativeSelect></Field>
            {f.audience !== "empresa" && <Field label="Unidade" htmlFor="an-unit"><NativeSelect id="an-unit" value={f.unitId} onChange={(e) => setF({ ...f, unitId: e.target.value })}><option value="">Seleccionar…</option>{targetUnits.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</NativeSelect></Field>}
          </div>
          <Field label="Título" htmlFor="an-title" required><Input id="an-title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
          <RichEditor value={f.body} onChange={(v) => setF((p) => ({ ...p, body: v }))} minHeight={220} placeholder="Conteúdo do comunicado…" />
          <div className="flex flex-wrap gap-6">
            <label className="flex items-center gap-2 text-[13px]"><Switch checked={f.priority} onCheckedChange={(v) => setF({ ...f, priority: v })} /> Prioritário</label>
            <label className="flex items-center gap-2 text-[13px]"><Switch checked={f.pinned} onCheckedChange={(v) => setF({ ...f, pinned: v })} /> Fixar no topo</label>
          </div>
        </DialogBody>
        <DialogFooter><Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button><Button onClick={submit}><Send /> Publicar</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
