"use client";
import * as React from "react";
import { BRAND } from "@/config/brand";
import { cn } from "@/lib/utils/cn";

/* O logótipo oficial é detectado em public/branding (ver app/layout.tsx).
   Se o ficheiro não existir, é mostrada uma marca tipográfica PROVISÓRIA,
   claramente distinta do logótipo oficial, até à colocação do ficheiro. */

interface BrandAssets { logoSrc: string | null; symbolSrc: string | null }
const BrandContext = React.createContext<BrandAssets>({ logoSrc: null, symbolSrc: null });

export function BrandProvider({ value, children }: { value: BrandAssets; children: React.ReactNode }) {
  return <BrandContext.Provider value={value}>{children}</BrandContext.Provider>;
}

export function useBrand() {
  return React.useContext(BrandContext);
}

/** Logótipo completo. `onDark` aplica um fundo branco para preservar a legibilidade. */
/** `light`: superfície sempre clara (papel, recibo) — não aplica variantes do tema escuro. */
export function BrandLogo({ className, height = 40, onDark = false, light = false }: { className?: string; height?: number; onDark?: boolean; light?: boolean }) {
  const { logoSrc } = useBrand();
  if (logoSrc) {
    const img = <img src={logoSrc} alt={`Logótipo ${BRAND.company}`} style={{ height }} className="w-auto max-w-none object-contain" />;
    return onDark ? <span className={cn("inline-flex rounded-lg bg-white px-2.5 py-1.5", className)}>{img}</span> : <span className={cn("inline-flex", !light && "dark:rounded-lg dark:bg-white dark:px-2 dark:py-1", className)}>{img}</span>;
  }
  return <ProvisionalWordmark className={className} height={height} onDark={onDark} light={light} />;
}

/** Símbolo para a sidebar recolhida. */
export function BrandSymbol({ className, size = 32 }: { className?: string; size?: number }) {
  const { symbolSrc, logoSrc } = useBrand();
  if (symbolSrc) return <span className={cn("inline-grid place-items-center rounded-lg bg-white p-1", className)} style={{ width: size, height: size }}><img src={symbolSrc} alt={BRAND.companyShort} className="h-full w-full object-contain" /></span>;
  if (logoSrc) return <span className={cn("inline-grid place-items-center overflow-hidden rounded-lg bg-white p-1", className)} style={{ width: size, height: size }}><img src={logoSrc} alt={BRAND.companyShort} className="h-full w-full object-contain object-left" /></span>;
  return (
    <span className={cn("inline-grid place-items-center rounded-lg bg-white font-bold text-brand-600 ring-1 ring-black/5", className)} style={{ width: size, height: size, fontSize: size * 0.38 }} aria-label={BRAND.companyShort}>
      A5
    </span>
  );
}

function ProvisionalWordmark({ className, height, onDark, light }: { className?: string; height: number; onDark: boolean; light: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2", onDark && "rounded-lg bg-white px-2.5 py-1.5", className)} title="Marca provisória — coloque o logótipo oficial em public/branding/alfa5-logo.webp">
      <span className="grid place-items-center rounded-md bg-brand-500 font-extrabold text-white" style={{ width: height, height, fontSize: height * 0.36 }}>A5</span>
      <span className="leading-none">
        <span className={cn("block font-extrabold tracking-tight text-brand-800", !onDark && !light && "dark:text-white")} style={{ fontSize: height * 0.42 }}>ALFA 5</span>
        <span className={cn("mt-0.5 block font-medium uppercase tracking-[0.14em] text-brand-500", !onDark && !light && "dark:text-brand-300")} style={{ fontSize: Math.max(7, height * 0.17) }}>Segurança</span>
      </span>
    </span>
  );
}
