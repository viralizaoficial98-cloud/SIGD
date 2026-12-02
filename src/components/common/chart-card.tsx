"use client";
import * as React from "react";
import { useTheme } from "next-themes";
import { Card, CardHeader } from "@/components/ui/card";
import { cn } from "@/lib/utils/cn";

export function ChartCard({ title, description, action, children, className, height = 260, icon }: { title: string; description?: string; action?: React.ReactNode; children: React.ReactNode; className?: string; height?: number; icon?: React.ReactNode }) {
  return (
    <Card className={cn("flex flex-col", className)}>
      <CardHeader title={title} description={description} action={action} icon={icon} />
      <div className="min-w-0 flex-1 px-3 pb-4" style={{ height, minHeight: height }}>{children}</div>
    </Card>
  );
}

const VARS = ["--chart-1", "--chart-2", "--chart-3", "--chart-4", "--chart-5", "--chart-6", "--chart-grid", "--muted-foreground", "--card", "--border", "--foreground", "--danger", "--warning", "--success"] as const;

/** Lê as cores dos tokens CSS (reage à alternância de tema). */
export function useChartColors() {
  const { resolvedTheme } = useTheme();
  const [c, setC] = React.useState<Record<string, string>>({});
  React.useEffect(() => {
    const cs = getComputedStyle(document.documentElement);
    const out: Record<string, string> = {};
    VARS.forEach((v) => (out[v] = cs.getPropertyValue(v).trim()));
    setC(out);
  }, [resolvedTheme]);
  return {
    series: [c["--chart-1"], c["--chart-2"], c["--chart-3"], c["--chart-4"], c["--chart-5"], c["--chart-6"]].map((x, i) => x || ["#168b55", "#2563a8", "#d4a017", "#7c5cbf", "#c2410c", "#94a3b8"][i]),
    grid: c["--chart-grid"] || "#e7ece9",
    axis: c["--muted-foreground"] || "#64748b",
    card: c["--card"] || "#fff",
    border: c["--border"] || "#e2e8e4",
    text: c["--foreground"] || "#17251e",
    danger: c["--danger"] || "#dc2626",
    warning: c["--warning"] || "#f59e0b",
    success: c["--success"] || "#16a34a",
  };
}

export function ChartTooltip({ active, payload, label, formatter }: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string; formatter?: (v: number) => string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-border bg-popover px-3 py-2 text-xs shadow-pop">
      {label && <p className="mb-1 font-medium text-foreground">{label}</p>}
      {payload.map((p) => (
        <p key={p.name} className="flex items-center gap-2 text-muted-foreground">
          <span className="size-2 rounded-full" style={{ background: p.color }} />
          {p.name}: <strong className="ml-auto pl-3 tabular-nums text-foreground">{formatter ? formatter(p.value) : p.value.toLocaleString("pt-PT")}</strong>
        </p>
      ))}
    </div>
  );
}
