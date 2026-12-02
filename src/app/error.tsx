"use client";
import { useEffect } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <main className="grid min-h-[70vh] place-items-center px-4">
      <div className="max-w-md text-center">
        <span className="mx-auto mb-6 grid size-16 place-items-center rounded-2xl bg-danger-soft text-danger shadow-card"><AlertTriangle className="size-8" /></span>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-danger">Ocorreu um erro</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">Não foi possível apresentar esta página</h1>
        <p className="mt-2 text-sm text-muted-foreground">Ocorreu um erro inesperado no protótipo. Pode tentar novamente; os dados de demonstração em memória mantêm-se.</p>
        {error.digest && <p className="mt-2 font-mono text-xs text-muted-foreground">Código: {error.digest}</p>}
        <div className="mt-6 flex justify-center gap-2">
          <button onClick={reset} className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary-hover"><RotateCcw className="size-4" /> Tentar novamente</button>
          <a href="/dashboard" className="inline-flex h-9 items-center rounded-lg border border-border bg-card px-4 text-sm font-medium hover:bg-muted">Visão Geral</a>
        </div>
      </div>
    </main>
  );
}
