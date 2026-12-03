"use client";
import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Bell, Building2, Hash, KeyRound, LayoutTemplate, Lock, Plus, RotateCcw, Save, Server, Settings2, ShieldCheck, Tags, UserCog, Workflow, Wrench, X } from "lucide-react";
import { ResetDemoDialog } from "@/components/layout/topbar";
import { CONFIDENTIALITY, NOTIFICATION_TYPE } from "@/config/labels";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/menu";
import { useAccess } from "@/hooks/use-access";
import { can } from "@/lib/permissions";
import { services } from "@/services";
import { useData } from "@/stores/data-store";
import type { NotificationType } from "@/types";

const HUB = [
  { href: "/configuracoes/utilizadores", label: "Utilizadores", text: "Contas, estado e perfil atribuído.", icon: UserCog, perm: "gerir_utilizadores" as const },
  { href: "/configuracoes/perfis", label: "Perfis de acesso", text: "Perfis, responsabilidades e níveis de confidencialidade.", icon: KeyRound, perm: "gerir_utilizadores" as const },
  { href: "/configuracoes/permissoes", label: "Matriz de permissões", text: "Permissões por perfil, em formato de matriz.", icon: Lock, perm: "gerir_utilizadores" as const },
  { href: "/configuracoes/departamentos", label: "Estrutura organizacional", text: "Unidades, responsáveis, hierarquia e estado.", icon: Building2, perm: "configurar_departamentos" as const },
  { href: "/configuracoes/workflows", label: "Fluxos de Aprovação", text: "Circuitos de tramitação e aprovação (editor avançado).", icon: Workflow, perm: "configurar_departamentos" as const },
  { href: "/configuracoes/modelos", label: "Modelos de documentos", text: "Modelos institucionais usados na criação de documentos.", icon: LayoutTemplate, perm: null },
  { href: "/auditoria", label: "Auditoria", text: "Registo das acções efectuadas na plataforma.", icon: ShieldCheck, perm: "consultar_auditoria" as const },
];

export default function ConfiguracoesPage() {
  const ctx = useAccess();
  const settings = useData((s) => s.settings);
  const [f, setF] = React.useState(settings);
  const [cat, setCat] = React.useState("");
  const [resetOpen, setResetOpen] = React.useState(false);
  React.useEffect(() => setF(settings), [settings]);
  const dirty = JSON.stringify(f) !== JSON.stringify(settings);
  const canEdit = can(ctx, "gerir_utilizadores") || can(ctx, "configurar_departamentos");

  const sample = f.referenceFormat.replace("{UNIDADE}", "RH").replace("{TIPO}", "OF").replace("{ANO}", String(new Date().getFullYear())).replace("{SEQ}", "7".padStart(f.sequenceDigits, "0"));
  const save = () => {
    if (!f.referenceFormat.includes("{SEQ}")) { toast.error("O formato de referência deve incluir {SEQ}."); return; }
    services.administration.updateSettings({ referenceFormat: f.referenceFormat, sequenceDigits: f.sequenceDigits, defaultRetentionYears: f.defaultRetentionYears, escalationDays: f.escalationDays, emailDigest: f.emailDigest, categories: f.categories, confidentialityLabels: f.confidentialityLabels });
    toast.success("Configurações guardadas", { description: "As alterações ficam activas durante a sessão." });
  };

  return (
    <div className="space-y-4">
      <PageHeader eyebrow="Administração" title="Configurações" description="Parâmetros gerais da plataforma." actions={canEdit ? <>
        <Button variant="outline" disabled={!dirty} onClick={() => setF(settings)}><RotateCcw /> Repor</Button>
        <Button disabled={!dirty} onClick={save}><Save /> Guardar alterações</Button>
      </> : null} />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {HUB.filter((h) => !h.perm || can(ctx, h.perm)).map((h) => (
          <Link key={h.href} href={h.href} className="group flex items-start gap-3 rounded-xl border border-border bg-card p-4 shadow-card transition hover:-translate-y-0.5 hover:shadow-pop">
            <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-accent text-primary"><h.icon className="size-5" /></span>
            <span><span className="block font-semibold group-hover:text-primary">{h.label}</span><span className="text-[13px] text-muted-foreground">{h.text}</span></span>
          </Link>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader title="Identidade e região" icon={<Settings2 />} />
          <div className="grid gap-3 p-4 pt-0 text-[13px] sm:grid-cols-2">
            {[["Empresa", settings.companyName], ["Plataforma", settings.platformName], ["Slogan", settings.slogan], ["Idioma", "Português (Angola)"], ["Fuso horário", "Africa/Luanda (WAT, UTC+1)"], ["Moeda", "Kwanza (Kz / AOA)"], ["Formato de data", "DD/MM/AAAA, 24 horas"]].map(([k, v]) => (
              <div key={k}><p className="text-xs text-muted-foreground">{k}</p><p className="font-medium">{v}</p></div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader title="Numeração de referências" icon={<Hash />} />
          <div className="grid gap-4 p-4 pt-0 sm:grid-cols-[1fr_140px]">
            <Field label="Formato" htmlFor="cf-ref" hint="Variáveis: {UNIDADE}, {TIPO}, {ANO}, {SEQ}"><Input id="cf-ref" value={f.referenceFormat} disabled={!canEdit} onChange={(e) => setF({ ...f, referenceFormat: e.target.value })} /></Field>
            <Field label="Dígitos sequenciais" htmlFor="cf-dig"><Input id="cf-dig" type="number" min={2} max={6} value={f.sequenceDigits} disabled={!canEdit} onChange={(e) => setF({ ...f, sequenceDigits: Math.max(2, Math.min(6, Number(e.target.value) || 2)) })} /></Field>
            <p className="rounded-lg bg-muted px-3 py-2 font-mono text-[13px] sm:col-span-2">Exemplo: {sample}</p>
          </div>
        </Card>

        <Card>
          <CardHeader title="Prazos e retenção" icon={<Server />} />
          <div className="grid gap-4 p-4 pt-0 sm:grid-cols-2">
            <Field label="Conservação por omissão (anos)" htmlFor="cf-ret"><Input id="cf-ret" type="number" min={1} max={100} value={f.defaultRetentionYears} disabled={!canEdit} onChange={(e) => setF({ ...f, defaultRetentionYears: Number(e.target.value) || 1 })} /></Field>
            <Field label="Escalonamento após atraso (dias)" htmlFor="cf-esc" hint="Alerta ao superior hierárquico"><Input id="cf-esc" type="number" min={1} max={30} value={f.escalationDays} disabled={!canEdit} onChange={(e) => setF({ ...f, escalationDays: Number(e.target.value) || 1 })} /></Field>
          </div>
        </Card>

        <Card>
          <CardHeader title="Níveis de confidencialidade" icon={<Lock />} />
          <div className="space-y-2 p-4 pt-0">
            {([1, 2, 3, 4, 5] as const).map((lvl) => (
              <div key={lvl} className="flex items-center gap-3">
                <span className="w-6 text-center font-mono text-xs text-muted-foreground">{lvl}</span>
                <Input aria-label={`Designação do nível ${lvl}`} value={f.confidentialityLabels[lvl]} disabled={!canEdit} onChange={(e) => setF({ ...f, confidentialityLabels: { ...f.confidentialityLabels, [lvl]: e.target.value } })} />
                <span className="hidden w-64 shrink-0 text-xs text-muted-foreground lg:block">{CONFIDENTIALITY[lvl].description}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader title="Categorias documentais" icon={<Tags />} />
          <div className="p-4 pt-0">
            <div className="flex flex-wrap gap-1.5">
              {f.categories.map((c) => <span key={c} className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/60 py-0.5 pl-2.5 pr-1 text-xs">{c}{canEdit && <button aria-label={`Remover ${c}`} onClick={() => setF({ ...f, categories: f.categories.filter((x) => x !== c) })} className="rounded-full p-0.5 hover:bg-muted"><X className="size-3" /></button>}</span>)}
            </div>
            {canEdit && <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); const v = cat.trim(); if (v.length < 3 || f.categories.includes(v)) return; setF({ ...f, categories: [...f.categories, v] }); setCat(""); }}><Input aria-label="Nova categoria" value={cat} onChange={(e) => setCat(e.target.value)} placeholder="Nova categoria…" /><Button type="submit" variant="outline" disabled={cat.trim().length < 3}><Plus /> Adicionar</Button></form>}
          </div>
        </Card>

        <Card>
          <CardHeader title="Notificações" description="Preferências do utilizador actual (aplicadas de imediato)." icon={<Bell />} />
          <div className="grid gap-2 p-4 pt-0 sm:grid-cols-2">
            {(Object.keys(NOTIFICATION_TYPE) as NotificationType[]).map((t) => (
              <label key={t} className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-[13px]">{NOTIFICATION_TYPE[t].label}<Switch checked={settings.notificationPrefs[t]} onCheckedChange={(v) => services.notifications.setPreference(t, v)} /></label>
            ))}
            <label className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-[13px] sm:col-span-2">Resumo diário por e-mail (indisponível nesta versão)<Switch checked={f.emailDigest} disabled={!canEdit} onCheckedChange={(v) => setF({ ...f, emailDigest: v })} /></label>
          </div>
        </Card>
      </div>
      {canEdit && (
        <Card>
          <CardHeader title="Área técnica" description="Operações de manutenção da sessão actual." icon={<Wrench />} />
          <div className="flex flex-col gap-3 p-4 pt-0 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[13px] text-muted-foreground">Repõe toda a informação no estado inicial. As alterações efectuadas nesta sessão serão perdidas.</p>
            <Button variant="outline" onClick={() => setResetOpen(true)} data-testid="repor-dados"><RotateCcw /> Repor dados iniciais</Button>
          </div>
        </Card>
      )}
      <ResetDemoDialog open={resetOpen} onOpenChange={setResetOpen} />
    </div>
  );
}
