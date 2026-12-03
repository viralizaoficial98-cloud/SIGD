import { BRAND } from "@/config/brand";
import { Alfa5Logo } from "@/components/common/brand";

/** Página de carregamento institucional. */
export function LoadingScreen({ label = "A preparar o ambiente de trabalho…" }: { label?: string }) {
  return (
    <div className="grid min-h-dvh place-items-center bg-background" role="status" aria-live="polite">
      <div className="flex flex-col items-center">
        <div className="relative">
          <span className="absolute inset-0 -m-4 rounded-full bg-brand-400/20 animate-pulse-ring" aria-hidden />
          <div className="relative rounded-2xl border border-border bg-white p-4 shadow-card">
            <Alfa5Logo height={64} surface="light" />
          </div>
        </div>
        <p className="mt-6 text-sm font-semibold tracking-tight text-foreground">{BRAND.companyShort} · {BRAND.platformShort}</p>
        <p className="mt-1 text-xs text-muted-foreground">{label}</p>
        <div className="mt-4 h-1 w-40 overflow-hidden rounded-full bg-muted">
          <div className="h-full w-1/3 animate-[loadbar_1.1s_ease-in-out_infinite] rounded-full bg-primary" />
        </div>
      </div>
    </div>
  );
}
