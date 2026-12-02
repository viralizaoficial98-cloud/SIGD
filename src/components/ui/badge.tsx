import * as React from "react";
import { cn } from "@/lib/utils/cn";
import type { Tone } from "@/config/labels";

export const toneClass: Record<Tone, string> = {
  neutral: "bg-muted text-foreground/80 ring-border",
  muted: "bg-muted text-muted-foreground ring-border",
  brand: "bg-accent text-accent-foreground ring-brand-200 dark:ring-brand-700",
  success: "bg-success-soft text-success ring-success/25",
  warning: "bg-warning-soft text-[#a16207] dark:text-warning ring-warning/30",
  danger: "bg-danger-soft text-danger ring-danger/25",
  info: "bg-info-soft text-info ring-info/25",
};

export const toneDot: Record<Tone, string> = {
  neutral: "bg-slate-400",
  muted: "bg-slate-300",
  brand: "bg-primary",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
  info: "bg-info",
};

export function Badge({ tone = "neutral", dot, className, children, ...props }: React.HTMLAttributes<HTMLSpanElement> & { tone?: Tone; dot?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-0.5 text-[11.5px] font-medium ring-1 ring-inset", toneClass[tone], className)} {...props}>
      {dot && <span className={cn("size-1.5 rounded-full", toneDot[tone])} aria-hidden />}
      {children}
    </span>
  );
}
