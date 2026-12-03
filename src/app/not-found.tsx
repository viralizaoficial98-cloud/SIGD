import Link from "next/link";
import type { Metadata } from "next";
import { FileQuestion } from "lucide-react";
import { BRAND } from "@/config/brand";

export const metadata: Metadata = { title: "Página não encontrada" };

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center bg-background px-4">
      <div className="max-w-md text-center">
        <img src="/branding/alfa5-logo.jpg" alt={`${BRAND.company} — ${BRAND.sector}`} width={95} height={80} className="mx-auto mb-6 h-20 w-auto rounded-xl bg-white p-1" />
        <span className="mx-auto mb-4 grid size-12 place-items-center rounded-2xl bg-accent text-primary"><FileQuestion className="size-6" /></span>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">Erro 404</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">Página não encontrada</h1>
        <p className="mt-2 text-sm text-muted-foreground">O endereço solicitado não existe ou foi movido. Verifique a ligação ou regresse à visão geral.</p>
        <div className="mt-6 flex justify-center gap-2">
          <Link href="/dashboard" className="inline-flex h-9 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary-hover">Ir para a Visão Geral</Link>
          <Link href="/login" className="inline-flex h-9 items-center rounded-lg border border-border bg-card px-4 text-sm font-medium hover:bg-muted">Entrar</Link>
        </div>
        <p className="mt-8 text-[11px] text-muted-foreground">{BRAND.platform} · {BRAND.company}</p>
      </div>
    </main>
  );
}
