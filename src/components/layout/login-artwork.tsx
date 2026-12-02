"use client";
import { motion, useReducedMotion } from "motion/react";
import { CheckCircle2, FileText, Lock, ShieldCheck, Stamp, TrendingUp } from "lucide-react";
import { BRAND } from "@/config/brand";

const NODES = [
  { x: 50, y: 14, label: "PCA" },
  { x: 18, y: 38, label: "GAT" },
  { x: 40, y: 42, label: "AF" },
  { x: 64, y: 40, label: "AO" },
  { x: 86, y: 34, label: "SEC" },
  { x: 26, y: 64, label: "RH" },
  { x: 48, y: 68, label: "FIN" },
  { x: 70, y: 66, label: "OPS" },
  { x: 88, y: 60, label: "CENF" },
];
const LINKS: [number, number][] = [[0, 1], [0, 2], [0, 3], [0, 4], [2, 5], [2, 6], [3, 7], [3, 8], [1, 2], [6, 7]];

export function LoginArtwork() {
  const reduce = useReducedMotion();
  const float = (d: number) => (reduce ? {} : { animate: { y: [0, -10, 0] }, transition: { duration: 7, repeat: Infinity, ease: "easeInOut" as const, delay: d } });
  return (
    <div className="relative hidden flex-1 overflow-hidden bg-[#103B2B] lg:flex lg:flex-col">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_20%_10%,rgba(67,162,99,0.35),transparent_50%),radial-gradient(ellipse_at_90%_90%,rgba(22,139,85,0.35),transparent_45%)]" />
      <div className="absolute inset-0 bg-grid opacity-70 [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]" />

      {/* Rede de departamentos */}
      <svg className="absolute inset-x-0 top-[6%] h-[62%] w-full" viewBox="0 0 100 80" preserveAspectRatio="none" aria-hidden>
        {LINKS.map(([a, b], i) => (
          <motion.line key={i} x1={NODES[a].x} y1={NODES[a].y} x2={NODES[b].x} y2={NODES[b].y} stroke="rgba(166,216,184,0.4)" strokeWidth="0.35" vectorEffect="non-scaling-stroke"
            initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 1 }} transition={{ duration: 1.2, delay: 0.3 + i * 0.08 }} />
        ))}
      </svg>
      <div className="absolute inset-x-0 top-[6%] h-[62%]">
        {NODES.map((n, i) => (
          <motion.div key={n.label} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${n.x}%`, top: `${(n.y / 80) * 100}%` }} initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.5 + i * 0.07, type: "spring", stiffness: 260, damping: 18 }}>
            <span className="relative grid size-10 place-items-center rounded-xl border border-white/15 bg-white/[0.07] text-[10px] font-semibold tracking-wide text-[#d1ecdb] backdrop-blur-sm">
              {i === 0 && <span className="absolute inset-0 rounded-xl bg-[#43A263]/40 animate-pulse-ring" />}
              {n.label}
            </span>
          </motion.div>
        ))}
      </div>

      {/* Cartões flutuantes */}
      <motion.div {...float(0)} className="absolute left-[7%] top-[52%] w-64">
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 1 }} className="rounded-2xl border border-white/15 bg-white/95 p-4 shadow-2xl">
          <div className="flex items-start gap-3">
            <span className="grid size-9 place-items-center rounded-lg bg-[#E8F5ED] text-[#168B55]"><FileText className="size-4" /></span>
            <div className="min-w-0">
              <p className="text-[10px] font-medium text-slate-500">RH/MEM/2026/000080</p>
              <p className="truncate text-[13px] font-semibold text-[#17251e]">Memorando administrativo</p>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between">
            <span className="inline-flex items-center gap-1 rounded-md bg-[#dcfce7] px-2 py-0.5 text-[10.5px] font-medium text-[#16a34a]"><CheckCircle2 className="size-3" /> Aprovado</span>
            <span className="inline-flex items-center gap-1 text-[10.5px] text-slate-500"><Lock className="size-3" /> Departamental</span>
          </div>
        </motion.div>
      </motion.div>

      <motion.div {...float(1.2)} className="absolute right-[8%] top-[48%] w-72">
        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 1.2 }} className="rounded-2xl border border-white/15 bg-white/[0.08] p-4 text-white shadow-2xl backdrop-blur-md">
          <p className="mb-3 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-[#a6d8b8]"><Stamp className="size-3.5" /> Circuito de aprovação</p>
          <div className="flex items-center">
            {["Criação", "Chefia", "Parecer", "Administração"].map((s, i) => (
              <div key={s} className="flex flex-1 items-center last:flex-none">
                <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 1.5 + i * 0.25 }} className={`grid size-6 shrink-0 place-items-center rounded-full text-[10px] font-bold ${i < 3 ? "bg-[#43A263] text-white" : "bg-white text-[#103B2B] ring-4 ring-[#43A263]/40"}`}>{i < 3 ? "✓" : i + 1}</motion.span>
                {i < 3 && <motion.span initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 1.6 + i * 0.25 }} className="mx-1 h-0.5 flex-1 origin-left rounded bg-[#43A263]" />}
              </div>
            ))}
          </div>
          <div className="mt-2 flex justify-between text-[9.5px] text-[#a6d8b8]">{["Criação", "Chefia", "Parecer", "Admin."].map((s) => <span key={s}>{s}</span>)}</div>
        </motion.div>
      </motion.div>

      <motion.div {...float(2.2)} className="absolute left-[8%] top-[9%]">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.6 }} className="flex items-center gap-3 rounded-xl border border-white/15 bg-white/95 px-3.5 py-2.5 shadow-2xl">
          <span className="grid size-8 place-items-center rounded-lg bg-[#103B2B] text-[#74c092]"><TrendingUp className="size-4" /></span>
          <div>
            <p className="text-[10px] text-slate-500">Cumprimento de prazos</p>
            <p className="text-sm font-semibold text-[#17251e]">+18% em 6 meses</p>
          </div>
        </motion.div>
      </motion.div>

      {/* Mensagem principal */}
      <div className="relative mt-auto p-12 xl:p-16">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4, duration: 0.6 }}>
          <span className="mb-5 inline-grid size-11 place-items-center rounded-xl bg-white/10 ring-1 ring-white/20"><ShieldCheck className="size-5 text-[#74c092]" /></span>
          <h2 className="max-w-xl text-[34px] font-semibold leading-[1.15] tracking-tight text-white xl:text-[40px]">
            Segurança na informação.<br /><span className="text-[#74c092]">Eficiência na gestão.</span>
          </h2>
          <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-[#d1ecdb]/85">Uma plataforma integrada para transformar a gestão documental, simplificar processos e fortalecer o controlo institucional.</p>
          <p className="mt-8 text-xs text-[#8fb5a0]">{BRAND.company} · {BRAND.sector}</p>
        </motion.div>
      </div>
    </div>
  );
}
