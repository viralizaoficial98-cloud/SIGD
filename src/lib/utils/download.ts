/* Descargas geradas exclusivamente no frontend. */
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

export interface ExportSignature { label: string; name: string; position: string; unit: string; when: string; version?: string; imageDataUrl?: string | null; pending?: boolean }

function esc(t: string) {
  return t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
}

async function logoDataUrl(): Promise<string | null> {
  try {
    const blob = await (await fetch("/branding/alfa5-logo.jpg")).blob();
    return await new Promise((resolve) => { const r = new FileReader(); r.onload = () => resolve(String(r.result)); r.onerror = () => resolve(null); r.readAsDataURL(blob); });
  } catch {
    return null;
  }
}

/** Documento HTML autónomo com o logótipo oficial e as assinaturas apostas. */
export async function downloadDocumentHtml(opts: { reference: string; title: string; type?: string; unit: string; date: string; recipient?: string; contentHtml: string; signatures?: ExportSignature[] }) {
  const logo = await logoDataUrl();
  const sigs = opts.signatures ?? [];
  const sigHtml = sigs.length
    ? `<section class="sigs">${sigs.map((s) => `<div class="sig"><p class="lbl">${esc(s.label)}</p>${s.pending ? '<div class="blank"></div>' : s.imageDataUrl ? `<img src="${s.imageDataUrl}" alt="Assinatura">` : '<div class="blank"></div>'}<p class="nm">${esc(s.name)}</p><p>${esc(s.position)}${s.unit ? ` · ${esc(s.unit)}` : ""}</p><p class="mt">${s.pending ? "Assinatura pendente" : `${esc(s.when)}${s.version ? ` · versão ${esc(s.version)}` : ""}`}</p></div>`).join("")}</section>`
    : "";
  const html = `<!doctype html><html lang="pt"><head><meta charset="utf-8"><title>${esc(opts.reference)}</title>
<style>body{font-family:Arial,Helvetica,sans-serif;color:#17251e;max-width:760px;margin:40px auto;padding:0 24px;line-height:1.6}header{border-bottom:3px solid #168b55;padding-bottom:12px;margin-bottom:24px;display:flex;justify-content:space-between;align-items:flex-start;gap:16px}header img{height:80px;width:auto}h1{font-size:18px}.meta{font-size:12px;color:#55645c}.type{color:#168b55;font-weight:bold;text-transform:uppercase;font-size:12px;letter-spacing:.05em}table{border-collapse:collapse;width:100%}td,th{border:1px solid #dbe3de;padding:6px}th{background:#e8f5ed}.sigs{display:grid;grid-template-columns:1fr 1fr;gap:24px;margin-top:40px}.sig p{margin:0;font-size:11px;color:#55645c}.sig .lbl{color:#168b55;font-weight:bold;text-transform:uppercase;font-size:10px;margin-bottom:4px}.sig img{height:56px;width:auto;display:block}.sig .blank{height:56px;border-bottom:1px dashed #b8c4bd}.sig .nm{color:#17251e;font-weight:bold;border-top:1px solid #8a968f;padding-top:4px}.sig .mt{color:#8a968f}footer{margin-top:40px;padding-top:8px;border-top:1px solid #e2e8e4;font-size:10px;color:#8a968f;display:flex;justify-content:space-between}</style></head>
<body><header>${logo ? `<img src="${logo}" alt="${esc(BRAND.company)}">` : `<strong>${esc(BRAND.company)}</strong>`}<div class="meta" style="text-align:right"><strong>${esc(BRAND.company)}</strong><br>${esc(BRAND.sector)}<br>${esc(opts.unit)}<br>Ref.ª ${esc(opts.reference)}<br>Luanda, ${esc(opts.date)}</div></header>
${opts.type ? `<p class="type">${esc(opts.type)}</p>` : ""}${opts.recipient ? `<p class="meta">Para: <strong>${esc(opts.recipient)}</strong></p>` : ""}<h1>${esc(opts.title)}</h1>${opts.contentHtml}${sigHtml}
<footer><span>${esc(BRAND.company)} · ${esc(BRAND.platformShort)}</span>${sigs.some((s) => !s.pending) ? "<span>Assinaturas apostas por imagem · Sem validade jurídica</span>" : ""}<span>${esc(opts.reference)}</span></footer></body></html>`;
  downloadBlob(html, `${safeFilename(opts.reference)}.html`, "text/html;charset=utf-8");
}

/** Compatibilidade: descarga simples sem assinaturas. */
export function downloadDemoDocument(opts: { reference: string; title: string; unit: string; date: string; contentHtml: string }) {
  void downloadDocumentHtml(opts);
}

/** Imprime apenas o elemento marcado com data-print-root. */
export function printArea() {
  document.body.classList.add("printing");
  const done = () => { document.body.classList.remove("printing"); window.removeEventListener("afterprint", done); };
  window.addEventListener("afterprint", done);
  setTimeout(() => { window.print(); setTimeout(done, 500); }, 50);
}
