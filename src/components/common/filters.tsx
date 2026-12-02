"use client";
import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { X } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export interface FilterOption { value: string; label: string }

/** Selector compacto para barras de filtro. */
export function FilterSelect({ label, value, onChange, options, className }: { label: string; value: string; onChange: (v: string) => void; options: FilterOption[]; className?: string }) {
  return (
    <label className={cn("relative inline-flex h-9 items-center rounded-lg border border-input bg-card text-[13px] shadow-xs transition focus-within:ring-2 focus-within:ring-ring/40", value && "border-brand-300 bg-accent/60 dark:border-brand-700", className)}>
      <span className="pointer-events-none pl-3 pr-1 text-muted-foreground">{label}:</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="h-full max-w-[180px] cursor-pointer appearance-none truncate bg-transparent pr-7 font-medium outline-none" aria-label={label}>
        <option value="">Todos</option>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      <svg aria-hidden className="pointer-events-none absolute right-2 size-3.5 text-muted-foreground" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m6 9 6 6 6-6" /></svg>
    </label>
  );
}

export function ClearFilters({ onClick, show }: { onClick: () => void; show: boolean }) {
  if (!show) return null;
  return (
    <button onClick={onClick} className="inline-flex h-9 items-center gap-1 rounded-lg px-2.5 text-[13px] font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground">
      <X className="size-3.5" /> Limpar filtros
    </button>
  );
}

/** Estado de filtros sincronizado com a URL (permite links a partir dos painéis). */
export function useUrlFilters<K extends string>(keys: readonly K[]) {
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const values = React.useMemo(() => Object.fromEntries(keys.map((k) => [k, sp.get(k) ?? ""])) as Record<K, string>, [sp, keys]);
  const set = React.useCallback((k: K, v: string) => {
    const next = new URLSearchParams(sp.toString());
    if (v) next.set(k, v); else next.delete(k);
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [sp, router, pathname]);
  const clear = React.useCallback(() => router.replace(pathname, { scroll: false }), [router, pathname]);
  const active = keys.some((k) => !!values[k]);
  return { values, set, clear, active };
}

export function ViewToggle<V extends string>({ value, onChange, options }: { value: V; onChange: (v: V) => void; options: { value: V; label: string; icon: React.ReactNode }[] }) {
  return (
    <div role="tablist" aria-label="Modo de visualização" className="inline-flex h-9 items-center rounded-lg border border-border bg-muted/60 p-0.5">
      {options.map((o) => (
        <button key={o.value} role="tab" aria-selected={value === o.value} title={o.label} onClick={() => onChange(o.value)} className={cn("inline-flex h-full items-center gap-1.5 rounded-md px-2.5 text-[13px] font-medium text-muted-foreground transition [&_svg]:size-4", value === o.value && "bg-card text-foreground shadow-xs")}>
          {o.icon}<span className="hidden lg:inline">{o.label}</span>
        </button>
      ))}
    </div>
  );
}
