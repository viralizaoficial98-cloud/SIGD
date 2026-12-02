const numberFmt = new Intl.NumberFormat("pt-PT");
const kzFmt = new Intl.NumberFormat("pt-PT", { maximumFractionDigits: 0 });

export function formatNumber(n: number): string {
  return numberFmt.format(n);
}

/** Moeda angolana: 1 250 000 Kz */
export function formatKz(n: number): string {
  return `${kzFmt.format(n)} Kz`;
}

export function formatCompactKz(n: number): string {
  if (n >= 1e9) return `${(n / 1e9).toFixed(1).replace(".", ",")} mil M Kz`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(1).replace(".", ",")} M Kz`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(0)} mil Kz`;
  return formatKz(n);
}

export function formatPercent(n: number, digits = 0): string {
  return `${n.toFixed(digits).replace(".", ",")}%`;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`;
}

export function pluralize(n: number, singular: string, plural: string): string {
  return `${formatNumber(n)} ${n === 1 ? singular : plural}`;
}

export function initialsOf(name: string): string {
  const parts = name.split(" ").filter((p) => p.length > 2 || /^[A-Z]/.test(p));
  return ((parts[0]?.[0] ?? "") + (parts[parts.length - 1]?.[0] ?? "")).toUpperCase();
}

export function normalize(s: string): string {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

export function stripHtml(html: string): string {
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}
