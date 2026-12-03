"use client";
import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { Bell, BriefcaseBusiness, Info, Monitor, Moon, PenLine, RefreshCw, Settings2, ShieldCheck, Sun, Trash2, UserRound } from "lucide-react";
import { NOTIFICATION_TYPE } from "@/config/labels";
import { ROLES } from "@/config/roles";
import { EmployeeAvatar } from "@/components/common/avatar";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { PageHeader } from "@/components/common/page-header";
import { SignatureEditor, SignatureImage } from "@/components/signatures/signature-editor";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Switch } from "@/components/ui/menu";
import { useCurrentUser } from "@/hooks/use-access";
import { useLookups } from "@/hooks/use-visible";
import { formatDate, formatSignatureDate } from "@/lib/utils/dates";
import { cn } from "@/lib/utils/cn";
import { services } from "@/services";
import { useData } from "@/stores/data-store";
import type { NotificationType } from "@/types";

const SECTIONS = [
  { id: "pessoais", label: "Informações pessoais", icon: UserRound },
  { id: "profissionais", label: "Informações profissionais", icon: BriefcaseBusiness },
  { id: "preferencias", label: "Preferências", icon: Settings2 },
  { id: "assinatura", label: "Minha Assinatura", icon: PenLine },
] as const;
type Section = (typeof SECTIONS)[number]["id"];

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="grid gap-0.5 border-b border-border py-2.5 last:border-0 sm:grid-cols-[200px_1fr]">
      <dt className="text-[13px] text-muted-foreground">{label}</dt>
      <dd className="text-[14px] font-medium">{value}</dd>
    </div>
  );
}

export function ProfileView() {
  const params = useSearchParams();
  const router = useRouter();
  const current = useCurrentUser();
  const { unit, employee } = useLookups();
  const initial = (params.get("seccao") as Section) || "pessoais";
  const [section, setSection] = React.useState<Section>(SECTIONS.some((s) => s.id === initial) ? initial : "pessoais");
  React.useEffect(() => { const s = params.get("seccao") as Section; if (s && SECTIONS.some((x) => x.id === s)) setSection(s); }, [params]);

  const go = (s: Section) => { setSection(s); router.replace(`/meu-perfil?seccao=${s}`, { scroll: false }); };
  if (!current) return null;
  const e = current.employee;

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Área pessoal" title="Meu Perfil" description="Os seus dados, preferências e assinatura." />
      <Card className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
        <EmployeeAvatar employee={e} size="lg" />
        <div className="min-w-0">
          <p className="text-lg font-semibold">{e.name}</p>
          <p className="text-sm text-muted-foreground">{e.position} · {unit.get(e.unitId)?.name}</p>
          <p className="mt-1 text-xs text-muted-foreground">{ROLES[current.user.roleId].name}</p>
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-[240px_1fr]">
        <nav aria-label="Secções do perfil" className="flex gap-1 overflow-x-auto lg:flex-col">
          {SECTIONS.map((s) => (
            <button key={s.id} onClick={() => go(s.id)} aria-current={section === s.id ? "page" : undefined} className={cn("flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[14px] font-medium transition", section === s.id ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>
              <s.icon className="size-4" /> {s.label}
            </button>
          ))}
        </nav>

        <div>
          {section === "pessoais" && (
            <Card>
              <CardHeader title="Informações pessoais" icon={<UserRound />} />
              <dl className="px-5 pb-3">
                <Row label="Nome completo" value={e.name} />
                <Row label="E-mail institucional" value={e.email} />
                <Row label="Telefone" value={e.phone} />
                <Row label="Número de funcionário" value={<span className="font-mono">{e.number}</span>} />
              </dl>
            </Card>
          )}
          {section === "profissionais" && (
            <Card>
              <CardHeader title="Informações profissionais" icon={<BriefcaseBusiness />} />
              <dl className="px-5 pb-3">
                <Row label="Cargo" value={e.position} />
                <Row label="Unidade" value={unit.get(e.unitId)?.name} />
                <Row label="Superior hierárquico" value={employee.get(e.supervisorId ?? "")?.name ?? "—"} />
                <Row label="Perfil de acesso" value={ROLES[current.user.roleId].name} />
                <Row label="Data de admissão" value={formatDate(e.admissionDate)} />
              </dl>
            </Card>
          )}
          {section === "preferencias" && <Preferences />}
          {section === "assinatura" && <MySignature />}
        </div>
      </div>
    </div>
  );
}

function Preferences() {
  const { theme, setTheme } = useTheme();
  const prefs = useData((s) => s.settings.notificationPrefs);
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader title="Aparência" icon={<Monitor />} />
        <div className="grid gap-2 p-5 pt-0 sm:grid-cols-3">
          {[{ v: "light", l: "Claro", i: Sun }, { v: "dark", l: "Escuro", i: Moon }, { v: "system", l: "Automático", i: Monitor }].map((o) => (
            <button key={o.v} onClick={() => { setTheme(o.v); toast.success(`Tema ${o.l.toLowerCase()} activado`); }} className={cn("flex items-center gap-2 rounded-xl border px-3 py-3 text-sm font-medium transition", theme === o.v ? "border-primary bg-accent text-accent-foreground" : "border-border hover:bg-muted")}>
              <o.i className="size-4" /> {o.l}
            </button>
          ))}
        </div>
      </Card>
      <Card>
        <CardHeader title="Notificações" description="Escolha os avisos que pretende receber." icon={<Bell />} />
        <div className="grid gap-2 p-5 pt-0 sm:grid-cols-2">
          {(Object.keys(NOTIFICATION_TYPE) as NotificationType[]).map((t) => (
            <label key={t} className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2.5 text-[13px]">{NOTIFICATION_TYPE[t].label}<Switch checked={prefs[t]} onCheckedChange={(v) => { services.notifications.setPreference(t, v); toast.success("Preferência guardada"); }} /></label>
          ))}
        </div>
      </Card>
    </div>
  );
}

function MySignature() {
  const current = useCurrentUser();
  const mine = useData((s) => (current ? s.userSignatures[current.employee.id] : undefined));
  const [editing, setEditing] = React.useState(false);
  const [removeOpen, setRemoveOpen] = React.useState(false);
  const save = (url: string, source: "carregada" | "desenhada") => {
    try {
      services.signatures.saveMine(url, source);
      setEditing(false);
      toast.success(mine ? "Assinatura substituída" : "Assinatura registada", { description: "Disponível apenas para si, durante esta sessão." });
    } catch (err) {
      toast.error((err as Error).message);
    }
  };
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader title="Minha Assinatura" description="Utilizada quando aprova e assina documentos." icon={<PenLine />} />
        <div className="space-y-4 p-5 pt-0">
          {mine && !editing ? (
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <div className="grid h-32 flex-1 place-items-center rounded-xl border border-border bg-white p-3" data-testid="minha-assinatura">
                <SignatureImage src={mine.dataUrl} alt="A sua assinatura registada" className="max-h-24 w-auto max-w-full object-contain" />
              </div>
              <div className="space-y-2 sm:w-56">
                <p className="text-xs text-muted-foreground">{mine.source === "desenhada" ? "Desenhada" : "Carregada"} em {formatSignatureDate(mine.updatedAt)}</p>
                <Button variant="outline" className="w-full" onClick={() => setEditing(true)}><RefreshCw /> Substituir</Button>
                <Button variant="outline" className="w-full text-danger hover:text-danger" onClick={() => setRemoveOpen(true)}><Trash2 /> Remover</Button>
              </div>
            </div>
          ) : (
            <>
              {!mine && <p className="rounded-lg bg-muted/60 px-3 py-2 text-[13px] text-muted-foreground">Ainda não tem assinatura registada. Desenhe-a ou carregue uma imagem.</p>}
              <SignatureEditor onConfirm={save} confirmLabel="Guardar assinatura" />
              {mine && <Button variant="ghost" size="sm" onClick={() => setEditing(false)}>Cancelar</Button>}
            </>
          )}
        </div>
      </Card>
      <div className="flex items-start gap-2.5 rounded-xl border border-border bg-card p-4 text-[13px] text-muted-foreground">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" />
        <p>A sua assinatura fica guardada apenas na memória desta sessão e só pode ser utilizada por si. Ao recarregar a página deixa de estar disponível. A imagem não constitui assinatura digital certificada.</p>
      </div>
      <div className="flex items-start gap-2.5 text-xs text-muted-foreground"><Info className="mt-0.5 size-3.5 shrink-0" /> Recomenda-se uma imagem PNG com fundo transparente.</div>
      <ConfirmDialog open={removeOpen} onOpenChange={setRemoveOpen} title="Remover assinatura?" description="Deixará de poder assinar documentos até registar uma nova assinatura." confirmLabel="Remover" destructive icon={<Trash2 />} onConfirm={() => { services.signatures.removeMine(); toast.success("Assinatura removida"); }} />
    </div>
  );
}
