"use client";
import Link from "next/link";
import { CheckCircle2, KeyRound, Lock, Users } from "lucide-react";
import { ALL_PERMISSIONS, ROLES, ROLE_ORDER } from "@/config/roles";
import { CONFIDENTIALITY } from "@/config/labels";
import { PageHeader } from "@/components/common/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useData } from "@/stores/data-store";

export default function PerfisPage() {
  const users = useData((s) => s.users);
  return (
    <div className="space-y-4">
      <PageHeader eyebrow="Administração" title="Perfis de acesso" description="Dez perfis de demonstração. As regras são simuladas no navegador; a autorização real será aplicada no servidor." actions={<Button variant="outline" asChild><Link href="/configuracoes/permissoes"><KeyRound /> Ver matriz</Link></Button>} />
      <div className="grid gap-3 lg:grid-cols-2">
        {ROLE_ORDER.map((id) => {
          const r = ROLES[id];
          const n = users.filter((u) => u.roleId === id).length;
          return (
            <Card key={id} className="flex flex-col p-4">
              <div className="flex items-start justify-between gap-2">
                <div><Badge tone="brand">{r.shortName}</Badge><h2 className="mt-1.5 font-semibold">{r.name}</h2><p className="text-[13px] text-muted-foreground">{r.description}</p></div>
                <span className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground"><Users className="size-3.5" />{n}</span>
              </div>
              <ul className="mt-3 space-y-1 text-[13px]">{r.responsibilities.map((x) => <li key={x} className="flex gap-2"><CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-primary" />{x}</li>)}</ul>
              <div className="mt-3 flex flex-wrap gap-1">{ALL_PERMISSIONS.filter((p) => r.permissions.includes(p.id)).map((p) => <Badge key={p.id} tone="neutral">{p.label}</Badge>)}</div>
              <p className="mt-auto flex items-center gap-1.5 pt-3 text-xs text-muted-foreground"><Lock className="size-3.5" />Confidencialidade máxima: <strong className="text-foreground">{CONFIDENTIALITY[r.maxConfidentiality].label}</strong>{id === "admin_sistema" && " · sem acesso automático a conteúdo confidencial"}</p>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
