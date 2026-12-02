"use client";
/* Gráficos reutilizáveis (Recharts) — cores a partir dos tokens validados. */
import * as React from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ChartTooltip, useChartColors } from "@/components/common/chart-card";

const axisProps = (color: string) => ({ tick: { fill: color, fontSize: 11 }, axisLine: false, tickLine: false });

function LegendRow({ items }: { items: { name: string; color: string }[] }) {
  return (
    <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 pt-1 text-[11.5px] text-muted-foreground">
      {items.map((i) => <span key={i.name} className="inline-flex items-center gap-1.5"><span className="size-2 rounded-sm" style={{ background: i.color }} />{i.name}</span>)}
    </div>
  );
}

export interface SeriesDef { key: string; name: string; colorIndex?: number }

export function TrendAreaChart({ data, xKey, series, formatter }: { data: Record<string, unknown>[]; xKey: string; series: SeriesDef[]; formatter?: (v: number) => string }) {
  const c = useChartColors();
  const id = React.useId().replace(/:/g, "");
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
        <defs>
          {series.map((s, i) => (
            <linearGradient key={s.key} id={`${id}-${s.key}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={c.series[s.colorIndex ?? i]} stopOpacity={0.22} />
              <stop offset="100%" stopColor={c.series[s.colorIndex ?? i]} stopOpacity={0} />
            </linearGradient>
          ))}
        </defs>
        <CartesianGrid vertical={false} stroke={c.grid} />
        <XAxis dataKey={xKey} {...axisProps(c.axis)} />
        <YAxis {...axisProps(c.axis)} allowDecimals={false} />
        <Tooltip content={<ChartTooltip formatter={formatter} />} cursor={{ stroke: c.border }} />
        {series.map((s, i) => (
          <Area key={s.key} type="monotone" dataKey={s.key} name={s.name} stroke={c.series[s.colorIndex ?? i]} strokeWidth={2} fill={`url(#${id}-${s.key})`} activeDot={{ r: 4, strokeWidth: 2, stroke: c.card }} animationDuration={900} />
        ))}
        {series.length > 1 && <Legend content={() => <LegendRow items={series.map((s, i) => ({ name: s.name, color: c.series[s.colorIndex ?? i] }))} />} />}
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function GroupedBarChart({ data, xKey, series, layout, formatter, stacked }: { data: Record<string, unknown>[]; xKey: string; series: SeriesDef[]; layout?: "horizontal" | "vertical"; formatter?: (v: number) => string; stacked?: boolean }) {
  const c = useChartColors();
  // Muitas categorias: barras horizontais (rótulos no eixo Y) para evitar sobreposição.
  const vertical = (layout ?? (data.length > 7 ? "vertical" : "horizontal")) === "vertical";
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} layout={vertical ? "vertical" : "horizontal"} margin={{ top: 8, right: 12, left: vertical ? 8 : -18, bottom: 0 }} barGap={2} barCategoryGap={vertical ? "22%" : "28%"}>
        <CartesianGrid vertical={vertical} horizontal={!vertical} stroke={c.grid} />
        {vertical ? <XAxis type="number" {...axisProps(c.axis)} allowDecimals={false} /> : <XAxis dataKey={xKey} {...axisProps(c.axis)} interval={0} tickFormatter={(v: string) => (String(v).length > 14 ? String(v).slice(0, 13) + "…" : String(v))} />}
        {vertical ? <YAxis type="category" dataKey={xKey} {...axisProps(c.axis)} interval={0} width={128} tickFormatter={(v: string) => (String(v).length > 20 ? String(v).slice(0, 19) + "…" : String(v))} /> : <YAxis {...axisProps(c.axis)} allowDecimals={false} />}
        <Tooltip content={<ChartTooltip formatter={formatter} />} cursor={{ fill: c.grid, opacity: 0.6 }} />
        {series.map((s, i) => (
          <Bar key={s.key} dataKey={s.key} name={s.name} stackId={stacked ? "a" : undefined} fill={c.series[s.colorIndex ?? i]} stroke={stacked ? c.card : undefined} strokeWidth={stacked ? 1 : 0} radius={stacked ? (i === series.length - 1 ? (vertical ? [0, 4, 4, 0] : [4, 4, 0, 0]) : 0) : vertical ? [0, 4, 4, 0] : [4, 4, 0, 0]} maxBarSize={vertical ? 16 : 22} animationDuration={800} />
        ))}
        {series.length > 1 && <Legend content={() => <LegendRow items={series.map((s, i) => ({ name: s.name, color: c.series[s.colorIndex ?? i] }))} />} />}
      </BarChart>
    </ResponsiveContainer>
  );
}

export function DonutChart({ data, centerLabel, centerValue }: { data: { name: string; value: number }[]; centerLabel?: string; centerValue?: string | number }) {
  const c = useChartColors();
  // Máximo de 5 categorias; o restante agrega em "Outros" (cor neutra).
  const sorted = [...data].sort((a, b) => b.value - a.value);
  const top = sorted.slice(0, 5);
  const rest = sorted.slice(5).reduce((a, b) => a + b.value, 0);
  const items = rest > 0 ? [...top, { name: "Outros", value: rest }] : top;
  const total = items.reduce((a, b) => a + b.value, 0);
  return (
    <div className="flex h-full flex-col items-center gap-3 sm:flex-row">
      <div className="relative h-full min-h-[180px] w-full sm:w-1/2">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Tooltip content={<ChartTooltip />} />
            <Pie data={items} dataKey="value" nameKey="name" innerRadius="62%" outerRadius="92%" paddingAngle={1.5} stroke={c.card} strokeWidth={2} animationDuration={900}>
              {items.map((it, i) => <Cell key={it.name} fill={it.name === "Outros" ? c.series[5] : c.series[i]} />)}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
          <div>
            <p className="text-xl font-semibold tabular-nums">{centerValue ?? total}</p>
            {centerLabel && <p className="text-[11px] text-muted-foreground">{centerLabel}</p>}
          </div>
        </div>
      </div>
      <ul className="w-full space-y-1.5 sm:w-1/2">
        {items.map((it, i) => (
          <li key={it.name} className="flex items-center gap-2 text-[12.5px]">
            <span className="size-2.5 shrink-0 rounded-sm" style={{ background: it.name === "Outros" ? c.series[5] : c.series[i] }} />
            <span className="min-w-0 flex-1 truncate text-muted-foreground">{it.name}</span>
            <span className="font-medium tabular-nums">{it.value}</span>
            <span className="w-9 text-right text-[11px] tabular-nums text-muted-foreground">{total ? Math.round((it.value / total) * 100) : 0}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function TrendLineChart({ data, xKey, series, domain, formatter }: { data: Record<string, unknown>[]; xKey: string; series: SeriesDef[]; domain?: [number, number]; formatter?: (v: number) => string }) {
  const c = useChartColors();
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke={c.grid} />
        <XAxis dataKey={xKey} {...axisProps(c.axis)} />
        <YAxis {...axisProps(c.axis)} domain={domain} />
        <Tooltip content={<ChartTooltip formatter={formatter} />} cursor={{ stroke: c.border }} />
        {series.map((s, i) => (
          <Line key={s.key} type="monotone" dataKey={s.key} name={s.name} stroke={c.series[s.colorIndex ?? i]} strokeWidth={2} dot={false} activeDot={{ r: 4, strokeWidth: 2, stroke: c.card }} animationDuration={900} />
        ))}
        {series.length > 1 && <Legend content={() => <LegendRow items={series.map((s, i) => ({ name: s.name, color: c.series[s.colorIndex ?? i] }))} />} />}
      </LineChart>
    </ResponsiveContainer>
  );
}

/** Mini sparkline para cartões. */
export function Sparkline({ values, colorIndex = 0 }: { values: number[]; colorIndex?: number }) {
  const c = useChartColors();
  const data = values.map((v, i) => ({ i, v }));
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 2, right: 0, left: 0, bottom: 0 }}>
        <Area type="monotone" dataKey="v" stroke={c.series[colorIndex]} strokeWidth={1.5} fill={c.series[colorIndex]} fillOpacity={0.12} isAnimationActive={false} />
      </AreaChart>
    </ResponsiveContainer>
  );
}
