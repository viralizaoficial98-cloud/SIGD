/* Formatação de datas — Português de Angola, 24h, fuso Africa/Luanda. */
export const TIMEZONE = "Africa/Luanda";
export const LOCALE = "pt-AO";

const DAY = 86_400_000;

const dateFmt = new Intl.DateTimeFormat("pt-PT", { timeZone: TIMEZONE, day: "2-digit", month: "2-digit", year: "numeric" });
const timeFmt = new Intl.DateTimeFormat("pt-PT", { timeZone: TIMEZONE, hour: "2-digit", minute: "2-digit", hour12: false });
const longFmt = new Intl.DateTimeFormat("pt-PT", { timeZone: TIMEZONE, weekday: "long", day: "numeric", month: "long", year: "numeric" });
const monthFmt = new Intl.DateTimeFormat("pt-PT", { timeZone: TIMEZONE, month: "short" });
const monthLongFmt = new Intl.DateTimeFormat("pt-PT", { timeZone: TIMEZONE, month: "long", year: "numeric" });
const hourFmt = new Intl.DateTimeFormat("pt-PT", { timeZone: TIMEZONE, hour: "numeric", hour12: false });

export function toDate(d: string | Date | number): Date {
  return d instanceof Date ? d : new Date(d);
}

/** DD/MM/AAAA */
export function formatDate(d: string | Date | null | undefined): string {
  if (!d) return "—";
  return dateFmt.format(toDate(d));
}

/** HH:MM (24h) */
export function formatTime(d: string | Date | null | undefined): string {
  if (!d) return "—";
  return timeFmt.format(toDate(d));
}

/** DD/MM/AAAA HH:MM */
export function formatDateTime(d: string | Date | null | undefined): string {
  if (!d) return "—";
  return `${formatDate(d)} ${formatTime(d)}`;
}

export function formatLongDate(d: string | Date): string {
  const s = longFmt.format(toDate(d));
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function formatMonthShort(d: string | Date): string {
  return monthFmt.format(toDate(d)).replace(".", "");
}

export function formatMonthYear(d: string | Date): string {
  const s = monthLongFmt.format(toDate(d));
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function hourInLuanda(d: Date = new Date()): number {
  return Number(hourFmt.format(d));
}

export function greeting(d: Date = new Date()): string {
  const h = hourInLuanda(d);
  if (h < 12) return "Bom dia";
  if (h < 19) return "Boa tarde";
  return "Boa noite";
}

export function addDays(d: string | Date, days: number): Date {
  return new Date(toDate(d).getTime() + days * DAY);
}

export function daysBetween(a: string | Date, b: string | Date): number {
  return Math.round((toDate(b).getTime() - toDate(a).getTime()) / DAY);
}

export function startOfDay(d: Date = new Date()): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

export function isSameDay(a: string | Date, b: string | Date): boolean {
  return formatDate(a) === formatDate(b);
}

/** Texto relativo curto: "há 5 min", "há 2 h", "ontem", "há 3 dias", "em 4 dias". */
export function formatRelative(d: string | Date | null | undefined, now: Date = new Date()): string {
  if (!d) return "—";
  const diff = toDate(d).getTime() - now.getTime();
  const abs = Math.abs(diff);
  const future = diff > 0;
  const min = Math.round(abs / 60000);
  if (min < 1) return "agora mesmo";
  if (min < 60) return future ? `em ${min} min` : `há ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return future ? `em ${h} h` : `há ${h} h`;
  const days = Math.round(h / 24);
  if (days === 1) return future ? "amanhã" : "ontem";
  if (days < 30) return future ? `em ${days} dias` : `há ${days} dias`;
  const months = Math.round(days / 30);
  return future ? `em ${months} ${months === 1 ? "mês" : "meses"}` : `há ${months} ${months === 1 ? "mês" : "meses"}`;
}

export type DeadlineState = "sem_prazo" | "atrasado" | "hoje" | "proximo" | "no_prazo";

export function deadlineState(deadline: string | null | undefined, now: Date = new Date(), done = false): DeadlineState {
  if (!deadline || done) return "sem_prazo";
  const d = daysBetween(startOfDay(now), startOfDay(toDate(deadline)));
  if (d < 0) return "atrasado";
  if (d === 0) return "hoje";
  if (d <= 3) return "proximo";
  return "no_prazo";
}

export function deadlineLabel(deadline: string | null | undefined, now: Date = new Date()): string {
  if (!deadline) return "Sem prazo";
  const d = daysBetween(startOfDay(now), startOfDay(toDate(deadline)));
  if (d < -1) return `Atrasado ${-d} dias`;
  if (d === -1) return "Atrasado 1 dia";
  if (d === 0) return "Termina hoje";
  if (d === 1) return "Termina amanhã";
  return `Faltam ${d} dias`;
}

export function toInputDate(d: string | Date | null | undefined): string {
  if (!d) return "";
  const x = toDate(d);
  const y = x.getFullYear();
  const m = String(x.getMonth() + 1).padStart(2, "0");
  const day = String(x.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function fromInputDate(s: string, hour = 17): string {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1, hour, 0, 0).toISOString();
}

/** Data e hora da assinatura: "02/12/2026 — 14h35". */
export function formatSignatureDate(d: string | Date | null | undefined): string {
  if (!d) return "—";
  return `${formatDate(d)} — ${formatTime(d).replace(":", "h")}`;
}
