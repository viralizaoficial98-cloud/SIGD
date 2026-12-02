"use client";
import * as React from "react";
import Link from "next/link";
import { ArrowUpRight, TrendingDown, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { AnimatedNumber } from "./motion";

export interface MetricCardProps {
  label: string;
  value: number;
  decimals?: number;
  suffix?: string;
  icon?: React.ReactNode;
  hint?: React.ReactNode;
  trend?: { value: number; positiveIsGood?: boolean } | null;
  href?: string;
  tone?: "default" | "warning" | "danger" | "success";
  className?: string;
}

export function MetricCard({ label, value, decimals = 0, suffix, icon, hint, trend, href, tone = "default", className }: MetricCardProps) {
  const toneIcon = { default: "bg-accent text-primary", warning: "bg-warning-soft text-[#b45309] dark:text-warning", danger: "bg-danger-soft text-danger", success: "bg-success-soft text-success" }[tone];
  const good = trend ? (trend.positiveIsGood ?? true) === trend.value >= 0 : true;
  const body = (
    <div className={cn("group relative h-full rounded-xl border border-border bg-card p-4 shadow-card transition-all duration-200", href && "hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-pop dark:hover:border-brand-700", className)}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-[13px] font-medium text-muted-foreground">{label}</p>
        {icon && <div className={cn("grid size-8 shrink-0 place-items-center rounded-lg [&_svg]:size-4", toneIcon)}>{icon}</div>}
      </div>
      <div className="mt-2 flex items-baseline gap-2">
        <AnimatedNumber value={value} decimals={decimals} suffix={suffix} className="text-[26px] font-semibold tabular-nums tracking-tight" />
        {trend && (
          <span className={cn("inline-flex items-center gap-0.5 text-xs font-medium", good ? "text-success" : "text-danger")}>
            {trend.value >= 0 ? <TrendingUp className="size-3.5" /> : <TrendingDown className="size-3.5" />}
            {Math.abs(trend.value).toFixed(0)}%
          </span>
        )}
      </div>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
      {href && <ArrowUpRight className="absolute bottom-3 right-3 size-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" aria-hidden />}
    </div>
  );
  return href ? <Link href={href} className="block h-full rounded-xl focus-visible:outline-2 focus-visible:outline-ring" aria-label={`${label}: ${value}`}>{body}</Link> : body;
}
