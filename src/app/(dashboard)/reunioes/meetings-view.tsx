"use client";
import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { CalendarClock, MapPin, Plus, Users, X } from "lucide-react";
import { CONFIDENTIALITY } from "@/config/labels";
import { AvatarStack } from "@/components/common/avatar";
import { StatusBadge } from "@/components/common/badges";
import { EmptyState } from "@/components/common/empty-state";
import { FilterSelect } from "@/components/common/filters";
import { PageHeader } from "@/components/common/page-header";
import { PersonSelect } from "@/components/common/person-select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader } from "@/components/ui/dialog";
import { Field, Input, NativeSelect, Textarea } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/menu";
import { useAccess } from "@/hooks/use-access";
import { useLookups, useVisibleMeetings } from "@/hooks/use-visible";
import { formatLongDate, formatTime, toInputDate } from "@/lib/utils/dates";
import { cn } from "@/lib/utils/cn";
import { services } from "@/services";
import type { Confidentiality, Meeting } from "@/types";

const KINDS: Meeting["kind"][] = ["Conselho de Administração", "Comissão Executiva", "Reunião de Direcção", "Reunião Departamental", "Reunião Operacional"];

export function MeetingsView() {
  const sp = useSearchParams();
  const ctx = useAccess()!;
  const meetings = useVisibleMeetings();
  const { employee } = useLookups();
  const [tab, setTab] = React.useState<"proximas" | "realizadas" | "todas">("proximas");
  const [kind, setKind] = React.useState("");
  const [open, setOpen] = React.useState(sp.get("nova") === "1");
  const now = new Date();
  const canCreate = !["funcionario", "auditor", "apoio_tecnico"].includes(ctx.role.id);

  const list = meetings
    .filter((m) => tab === "todas" || (tab === "proximas" ? new Date(m.endDate) >= now && m.status !== "cancelada" : new Date(m.endDate) < now || ["realizada", "acta_em_aprovacao", "acta_publicada"].includes(m.status)))
    .filter((m) => !kind || m.kind === kind)
    .sort((a, b) => (tab === "proximas" ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date)));

  return (
    <div className="space-y-4">
      <PageHeader eyebrow="Gestão institucional" title="Reuniões" description="Agendamento, convocatória, ordem de trabalhos, actas e deliberações." actions={<>
        <Button variant="outline" asChild><Link href="/actas">Actas</Link></Button>
        {canCreate && <Button onClick={() => setOpen(true)}><Plus /> Agendar reunião</Button>}
      </>} />
      <Card className="flex flex-wrap items-center gap-2 p-3">
        <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)}><TabsList><TabsTrigger value="proximas">Próximas</TabsTrigger><TabsTrigger value="realizadas">Realizadas</TabsTrigger><TabsTrigger value="todas">Todas</TabsTrigger></TabsList></Tabs>
        <FilterSelect label="Tipo" value={kind} onChange={setKind} options={KINDS.map((k) => ({ value: k, label: k }))} />
      </Card>
      {list.length === 0 && <Card><EmptyState icon={<CalendarClock />} title="Sem reuniões" /></Card>}
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {list.map((m) => {
          const d = new Date(m.date);
          return (
            <Link key={m.id} href={`/reunioes/${m.id}`} className="group flex flex-col rounded-xl border border-border bg-card p-4 shadow-card transition hover:-translate-y-0.5 hover:shadow-pop">
              <div className="flex items-start gap-3">
                <div className="grid w-14 shrink-0 place-items-center rounded-lg border border-border bg-accent/50 py-2 text-center">
                  <span className="text-[10px] font-semibold uppercase text-primary">{d.toLocaleDateString("pt-PT", { month: "short" }).replace(".", "")}</span>
                  <span className="text-xl font-semibold leading-none">{d.getDate()}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[11.5px] font-medium text-muted-foreground">{m.kind}</p>
                  <p className="line-clamp-2 text-[14.5px] font-semibold leading-snug group-hover:text-primary">{m.title}</p>
                </div>
              </div>
              <div className="mt-3 space-y-1 text-[12.5px] text-muted-foreground">
                <p className="flex items-center gap-1.5"><CalendarClock className="size-3.5" />{formatLongDate(m.date)}, {formatTime(m.date)}–{formatTime(m.endDate)}</p>
                <p className="flex items-center gap-1.5"><MapPin className="size-3.5" />{m.location}</p>
              </div>
              <div className="mt-auto flex items-center justify-between pt-4">
                <AvatarStack employees={m.participantIds.map((id) => employee.get(id))} max={5} />
                <div className="flex items-center gap-1.5">{m.minutes.status === "publicada" && <Badge tone="brand">Acta</Badge>}<StatusBadge kind="meeting" status={m.status} /></div>
              </div>
            </Link>
          );
        })}
      </div>
      <NewMeetingDialog open={open} onOpenChange={setOpen} />
    </div>
  );
}

function NewMeetingDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const ctx = useAccess()!;
  const { employee } = useLookups();
  const tomorrow = new Date(Date.now() + 86400000);
  const [f, setF] = React.useState({ title: "", kind: "Reunião Departamental" as Meeting["kind"], date: toInputDate(tomorrow), start: "10:00", end: "11:00", location: "Sala de Reuniões — Sede", confidentiality: 2 as Confidentiality, agenda: "" });
  const [people, setPeople] = React.useState<string[]>([ctx.employee.id]);
  const [pick, setPick] = React.useState("");
  const [err, setErr] = React.useState("");
  const submit = () => {
    if (f.title.trim().length < 5) { setErr("Indique o título (mínimo 5 caracteres)."); return; }
    if (f.end <= f.start) { setErr("A hora de fim deve ser posterior à de início."); return; }
    const [y, mo, da] = f.date.split("-").map(Number);
    const mk = (t: string) => { const [h, mi] = t.split(":").map(Number); return new Date(y, mo - 1, da, h, mi).toISOString(); };
    const m = services.meetings.create({ title: f.title.trim(), kind: f.kind, date: mk(f.start), endDate: mk(f.end), location: f.location, participantIds: people, confidentiality: f.confidentiality, agenda: f.agenda.split("\n").map((x) => x.trim()).filter(Boolean) });
    toast.success("Reunião agendada", { description: `${m.title} — convoque os participantes no detalhe.` });
    onOpenChange(false);
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="lg">
        <DialogHeader title="Agendar reunião" icon={<CalendarClock />} />
        <DialogBody className="max-h-[70vh] space-y-4 overflow-y-auto">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Título" htmlFor="m-title" error={err} required className="sm:col-span-2"><Input id="m-title" value={f.title} onChange={(e) => { setF({ ...f, title: e.target.value }); setErr(""); }} placeholder="Ex.: Reunião de acompanhamento operacional" /></Field>
            <Field label="Tipo" htmlFor="m-kind"><NativeSelect id="m-kind" value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value as Meeting["kind"] })}>{KINDS.map((k) => <option key={k}>{k}</option>)}</NativeSelect></Field>
            <Field label="Local" htmlFor="m-loc"><Input id="m-loc" value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} /></Field>
            <Field label="Data" htmlFor="m-date"><Input id="m-date" type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
            <div className="grid grid-cols-2 gap-2"><Field label="Início" htmlFor="m-s"><Input id="m-s" type="time" value={f.start} onChange={(e) => setF({ ...f, start: e.target.value })} /></Field><Field label="Fim" htmlFor="m-e"><Input id="m-e" type="time" value={f.end} onChange={(e) => setF({ ...f, end: e.target.value })} /></Field></div>
            <Field label="Confidencialidade" htmlFor="m-conf"><NativeSelect id="m-conf" value={f.confidentiality} onChange={(e) => setF({ ...f, confidentiality: Number(e.target.value) as Confidentiality })}>{([1, 2, 3, 4, 5] as const).filter((c) => c <= ctx.role.maxConfidentiality).map((c) => <option key={c} value={c}>{CONFIDENTIALITY[c].label}</option>)}</NativeSelect></Field>
          </div>
          <div>
            <p className="mb-1.5 text-[13px] font-medium">Participantes</p>
            <div className="flex gap-2"><PersonSelect value={pick} onChange={setPick} placeholder="Adicionar participante…" /><Button type="button" variant="outline" disabled={!pick} onClick={() => { if (!people.includes(pick)) setPeople([...people, pick]); setPick(""); }}><Users /> Adicionar</Button></div>
            <div className="mt-2 flex flex-wrap gap-1.5">{people.map((id) => <span key={id} className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/60 py-0.5 pl-2.5 pr-1 text-xs">{employee.get(id)?.name}<button type="button" aria-label="Remover" onClick={() => setPeople(people.filter((x) => x !== id))} className={cn("rounded-full p-0.5 hover:bg-muted", id === ctx.employee.id && "hidden")}><X className="size-3" /></button></span>)}</div>
          </div>
          <Field label="Ordem de trabalhos" htmlFor="m-ag" hint="Um ponto por linha"><Textarea id="m-ag" rows={4} value={f.agenda} onChange={(e) => setF({ ...f, agenda: e.target.value })} placeholder={"Abertura e aprovação da ordem de trabalhos\nPonto de situação\nDiversos"} /></Field>
        </DialogBody>
        <DialogFooter><Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button><Button onClick={submit}><Plus /> Agendar</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

