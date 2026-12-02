/* Descargas geradas exclusivamente no frontend (ficheiros de demonstração). */
import { BRAND } from "@/config/brand";

export function downloadBlob(content: BlobPart, filename: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function safeFilename(s: string) {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-zA-Z0-9-_]+/g, "_").replace(/_+/g, "_").slice(0, 80);
}

/** CSV com separador ";" (convenção regional) e BOM para o Excel. */
export function toCsv(rows: Record<string, string | number | null | undefined>[]): string {
  if (!rows.length) return "";
  const headers = Object.keys(rows[0]);
  const esc = (v: unknown) => {
    const s = v === null || v === undefined ? "" : String(v);
    return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return "﻿" + [headers.join(";"), ...rows.map((r) => headers.map((h) => esc(r[h])).join(";"))].join("\n");
}

export function downloadCsv(rows: Record<string, string | number | null | undefined>[], name: string) {
  downloadBlob(toCsv(rows), `${safeFilename(name)}.csv`, "text/csv;charset=utf-8");
}

/** Documento HTML autónomo, identificado como demonstração. */
export function downloadDemoDocument(opts: { reference: string; title: string; unit: string; date: string; contentHtml: string }) {
  const html = `<!doctype html><html lang="pt"><head><meta charset="utf-8"><title>${opts.reference}</title>
<style>body{font-family:Arial,Helvetica,sans-serif;color:#17251e;max-width:760px;margin:40px auto;padding:0 24px;line-height:1.6}header{border-bottom:3px solid #168b55;padding-bottom:12px;margin-bottom:24px;display:flex;justify-content:space-between}h1{font-size:18px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #dbe3de;padding:6px}th{background:#e8f5ed}.demo{margin-top:40px;padding:10px;border:1px dashed #f59e0b;color:#92400e;font-size:12px}</style></head>
<body><header><div><strong>${BRAND.company}</strong><br><small>${BRAND.sector}</small><br><small>${opts.unit}</small></div><div style="text-align:right"><small>Ref.: ${opts.reference}</small><br><small>Data: ${opts.date}</small></div></header>
<h1>${opts.title}</h1>${opts.contentHtml}
<p class="demo">DOCUMENTO DE DEMONSTRAÇÃO — conteúdo fictício gerado pela plataforma ${BRAND.platform} (protótipo desenvolvido pela ${BRAND.developer}). Sem validade institucional.</p></body></html>`;
  downloadBlob(html, `${safeFilename(opts.reference)}.html`, "text/html;charset=utf-8");
}

/** Imprime apenas o elemento marcado com data-print-root. */
export function printArea() {
  document.body.classList.add("printing");
  const done = () => { document.body.classList.remove("printing"); window.removeEventListener("afterprint", done); };
  window.addEventListener("afterprint", done);
  setTimeout(() => { window.print(); setTimeout(done, 500); }, 50);
}
