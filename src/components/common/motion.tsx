"use client";
import * as React from "react";
import { motion, useReducedMotion, animate, useInView } from "motion/react";

export function FadeIn({ children, delay = 0, className, y = 8 }: { children: React.ReactNode; delay?: number; className?: string; y?: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.div className={className} initial={reduce ? false : { opacity: 0, y }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay, ease: [0.16, 1, 0.3, 1] }}>
      {children}
    </motion.div>
  );
}

/** Entrada sequencial dos filhos (cards). */
export function Stagger({ children, className, step = 0.045, ...rest }: { children: React.ReactNode; className?: string; step?: number; "data-testid"?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div {...rest} className={className} initial="hidden" animate="show" variants={{ hidden: {}, show: { transition: { staggerChildren: reduce ? 0 : step } } }}>
      {children}
    </motion.div>
  );
}

export function StaggerItem({ children, className }: { children: React.ReactNode; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div className={className} variants={{ hidden: reduce ? { opacity: 1 } : { opacity: 0, y: 10 }, show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.16, 1, 0.3, 1] } } }}>
      {children}
    </motion.div>
  );
}

/** Contador animado. */
export function AnimatedNumber({ value, decimals = 0, suffix = "", className }: { value: number; decimals?: number; suffix?: string; className?: string }) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduce = useReducedMotion();
  const prev = React.useRef(0);
  React.useEffect(() => {
    const el = ref.current;
    if (!el || !inView) return;
    const fmt = (v: number) => v.toLocaleString("pt-PT", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + suffix;
    if (reduce) { el.textContent = fmt(value); prev.current = value; return; }
    const controls = animate(prev.current, value, { duration: 0.9, ease: [0.16, 1, 0.3, 1], onUpdate: (v) => { el.textContent = fmt(v); } });
    prev.current = value;
    return () => controls.stop();
  }, [value, decimals, suffix, inView, reduce]);
  return <span ref={ref} className={className}>{(0).toLocaleString("pt-PT", { minimumFractionDigits: decimals }) + suffix}</span>;
}
