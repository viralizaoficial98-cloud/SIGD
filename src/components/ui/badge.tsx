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
  sky: "bg-sky-50 text-sky-700 ring-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:ring-sky-800",
  blue: "bg-blue-50 text-blue-700 ring-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:ring-blue-800",
  purple: "bg-violet-50 text-violet-700 ring-violet-200 dark:bg-violet-950/50 dark:text-violet-300 dark:ring-violet-800",
  orange: "bg-orange-50 text-orange-700 ring-orange-200 dark:bg-orange-950/50 dark:text-orange-300 dark:ring-orange-800",
  lime: "bg-[#ECF7EF] text-[#2F7D48] ring-[#BFE3CA] dark:bg-[#123322] dark:text-[#8FD3A6] dark:ring-[#235c3a]",
  green: "bg-[#168B55] text-white ring-[#168B55] dark:bg-[#168B55] dark:text-white",
  dark: "bg-slate-700 text-slate-50 ring-slate-700 dark:bg-slate-600 dark:ring-slate-500",
};

export const toneDot: Record<Tone, string> = {
  neutral: "bg-slate-400",
  muted: "bg-slate-300",
  brand: "bg-primary",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
  info: "bg-info",
  sky: "bg-sky-400",
  blue: "bg-blue-500",
  purple: "bg-violet-500",
  orange: "bg-orange-500",
  lime: "bg-[#43A263]",
  green: "bg-white",
  dark: "bg-slate-300",
};

export function Badge({ tone = "neutral", dot, className, children, ...props }: React.HTMLAttributes<HTMLSpanElement> & { tone?: Tone; dot?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-0.5 text-[11.5px] font-medium ring-1 ring-inset", toneClass[tone], className)} {...props}>
      {dot && <span className={cn("size-1.5 rounded-full", toneDot[tone])} aria-hidden />}
      {children}
    </span>
  );
}
