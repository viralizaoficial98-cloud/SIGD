"use client";
import * as React from "react";
import { Check, Info, Minus } from "lucide-react";
import { ALL_PERMISSIONS, ROLES, ROLE_ORDER } from "@/config/roles";
import { CONFIDENTIALITY } from "@/config/labels";
import { PageHeader } from "@/components/common/page-header";
import { Card } from "@/components/ui/card";
import { Tooltip } from "@/components/ui/menu";
import { cn } from "@/lib/utils/cn";

export default function PermissoesPage() {
  const [hover, setHover] = React.useState<string | null>(null);
  return (
    <div className="space-y-4">
      <PageHeader eyebrow="Administração" title="Matriz de permissões" description="Permissões funcionais por perfil, complementadas por regras de âmbito hierárquico e de confidencialidade." />
      <div className="flex items-start gap-2.5 rounded-xl border border-info/30 bg-info-soft/40 p-3.5 text-[13px]"><Info className="mt-0.5 size-4 shrink-0 text-info" /><p>Matriz de referência para validação com a ALFA 5. No protótipo, as permissões são verificadas apenas no navegador (src/lib/permissions) e não constituem segurança real. O âmbito (departamento, administração ou empresa) e o nível de confidencialidade também condicionam o acesso.</p></div>
      <Card className="overflow-x-auto scrollbar-thin">
        <table className="w-full min-w-[980px] border-collapse text-[13px]">
          <thead>
            <tr className="border-b border-border bg-muted/50">
              <th scope="col" className="sticky left-0 z-10 bg-muted/95 px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">Permissão</th>
              {ROLE_ORDER.map((r) => <th key={r} scope="col" className={cn("px-2 py-2.5 text-center text-xs font-semibold", hover === r && "bg-accent")}><Tooltip content={ROLES[r].name}><span className="cursor-help">{ROLES[r].shortName}</span></Tooltip></th>)}
            </tr>
          </thead>
          <tbody>
            {ALL_PERMISSIONS.map((p) => (
              <tr key={p.id} className="border-b border-border/70 hover:bg-muted/30">
                <th scope="row" className="sticky left-0 z-10 bg-card px-4 py-2 text-left font-normal"><p className="font-medium">{p.label}</p><p className="text-xs text-muted-foreground">{p.description}</p></th>
                {ROLE_ORDER.map((r) => {
                  const has = ROLES[r].permissions.includes(p.id);
                  return (
                    <td key={r} className={cn("text-center", hover === r && "bg-accent/40")} onMouseEnter={() => setHover(r)} onMouseLeave={() => setHover(null)}>
                      {has ? <span className="inline-grid size-6 place-items-center rounded-full bg-success-soft text-success" aria-label="Permitido"><Check className="size-3.5" /></span> : <span className="inline-grid size-6 place-items-center text-muted-foreground/50" aria-label="Não permitido"><Minus className="size-3.5" /></span>}
                    </td>
                  );
                })}
              </tr>
            ))}
            <tr className="bg-muted/30">
              <th scope="row" className="sticky left-0 z-10 bg-muted/95 px-4 py-2 text-left font-medium">Confidencialidade máxima</th>
              {ROLE_ORDER.map((r) => <td key={r} className="px-1 py-2 text-center text-xs">{CONFIDENTIALITY[ROLES[r].maxConfidentiality].short}</td>)}
            </tr>
          </tbody>
        </table>
      </Card>
      <div className="grid gap-3 md:grid-cols-3">
        {[
          ["Âmbito hierárquico", "Chefias vêem a sua unidade; administradores o seu pelouro; o PCA e o Auditor Interno toda a empresa."],
          ["Administrador de Sistema", "Gere utilizadores e configurações, mas não acede automaticamente a conteúdo confidencial."],
          ["Processamento salarial", "Documentos desta categoria restringidos às chefias de RH, à Administração AF, ao PCA e ao Auditor Interno."],
        ].map(([t, d]) => <Card key={t} className="p-4"><p className="font-semibold">{t}</p><p className="mt-1 text-[13px] text-muted-foreground">{d}</p></Card>)}
      </div>
    </div>
  );
}
