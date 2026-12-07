"use client";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowLeft, LockKeyhole, ShieldX } from "lucide-react";
import { ROLES } from "@/config/roles";
import { Button } from "@/components/ui/button";
import { useCurrentUser } from "@/hooks/use-access";

export function AccessDenied({ resource }: { resource?: string }) {
  const current = useCurrentUser();
  return (
    <div className="grid min-h-[70vh] place-items-center px-4" data-testid="acesso-negado">
      <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="max-w-md text-center">
        <div className="relative mx-auto mb-6 grid size-20 place-items-center">
          <span className="absolute inset-0 rounded-full bg-danger/10 animate-pulse-ring" />
          <span className="relative grid size-16 place-items-center rounded-2xl bg-danger-soft text-danger shadow-card"><ShieldX className="size-8" /></span>
        </div>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-danger">Acesso não autorizado</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">Não tem permissão para consultar este conteúdo</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {resource ? `${resource} ` : "O recurso solicitado "}não está abrangido pelas permissões do perfil <strong className="text-foreground">{current ? ROLES[current.user.roleId].name : "actual"}</strong>. A tentativa foi registada na auditoria.
        </p>
        <div className="mt-4 inline-flex items-center gap-2 rounded-lg bg-muted px-3 py-2 text-xs text-muted-foreground"><LockKeyhole className="size-3.5" /> O acesso é definido de acordo com o seu perfil e departamento.</div>
        <div className="mt-6 flex justify-center gap-2">
          <Button variant="outline" onClick={() => history.back()}><ArrowLeft /> Voltar</Button>
          <Button asChild><Link href="/dashboard">Ir para a Visão Geral</Link></Button>
        </div>
      </motion.div>
    </div>
  );
}
