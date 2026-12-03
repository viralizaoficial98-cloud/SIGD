"use client";
import * as React from "react";
import { BRAND } from "@/config/brand";
import { cn } from "@/lib/utils/cn";

/* Logótipo oficial da ALFA 5, S.A. (ficheiro original em public/branding).
   O logótipo nunca é redesenhado: é apresentado tal como foi fornecido,
   sem deformação (largura automática). Como o original tem fundo branco,
   em superfícies escuras é colocado sobre uma área branca. */

export const LOGO_SRC = "/branding/alfa5-logo.jpg";
/** Símbolo isolado do logótipo original (recorte, sem redesenho). */
export const SYMBOL_SRC = "/branding/alfa5-simbolo.png";
const LOGO_RATIO = 299 / 251;

interface BrandAssets { logoSrc: string | null; symbolSrc: string | null }
const BrandContext = React.createContext<BrandAssets>({ logoSrc: LOGO_SRC, symbolSrc: SYMBOL_SRC });

export function BrandProvider({ value, children }: { value?: BrandAssets; children: React.ReactNode }) {
  return <BrandContext.Provider value={value ?? { logoSrc: LOGO_SRC, symbolSrc: SYMBOL_SRC }}>{children}</BrandContext.Provider>;
}

export function useBrand() {
  return React.useContext(BrandContext);
}

/**
 * Logótipo completo.
 * - `surface="light"`: papel, recibos e impressões (sempre fundo branco).
 * - `surface="dark"`: sobre fundos escuros (aplica uma área branca).
 * - `surface="auto"` (padrão): área branca apenas no tema escuro.
 */
export function Alfa5Logo({ height = 56, surface = "auto", className }: { height?: number; surface?: "auto" | "light" | "dark"; className?: string }) {
  const img = (
    <img src={LOGO_SRC} alt={`${BRAND.company} — ${BRAND.sector}`} width={Math.round(height * LOGO_RATIO)} height={height} style={{ height, width: "auto" }} className="block max-w-none select-none object-contain" draggable={false} />
  );
  return (
    <span className={cn("inline-flex shrink-0 items-center", surface === "dark" && "rounded-xl bg-white p-1.5 shadow-sm", surface === "auto" && "dark:rounded-xl dark:bg-white dark:p-1.5", className)}>
      {img}
    </span>
  );
}

/** Símbolo original isolado (barra lateral recolhida, ícones). */
export function Alfa5Symbol({ size = 36, className }: { size?: number; className?: string }) {
  return (
    <span className={cn("inline-grid shrink-0 place-items-center overflow-hidden rounded-lg bg-white p-0.5 ring-1 ring-black/5", className)} style={{ width: size, height: size }}>
      <img src={SYMBOL_SRC} alt={BRAND.company} className="h-full w-full object-contain" draggable={false} />
    </span>
  );
}

/** Compatibilidade com o código existente. */
export function BrandLogo({ className, height = 40, onDark = false, light = false }: { className?: string; height?: number; onDark?: boolean; light?: boolean }) {
  return <Alfa5Logo height={height} className={className} surface={light ? "light" : onDark ? "dark" : "auto"} />;
}
export function BrandSymbol({ className, size = 32 }: { className?: string; size?: number }) {
  return <Alfa5Symbol size={size} className={className} />;
}
