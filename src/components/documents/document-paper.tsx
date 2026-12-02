"use client";
import * as React from "react";
import { QRCodeSVG } from "qrcode.react";
import { BRAND } from "@/config/brand";
import { DOCUMENT_TYPES } from "@/config/document-types";
import { CONFIDENTIALITY } from "@/config/labels";
import { BrandLogo } from "@/components/common/brand";
import { formatDate, formatDateTime } from "@/lib/utils/dates";
import type { Confidentiality, DocumentTypeId, Employee, Signature } from "@/types";

export interface PaperProps {
  reference: string;
  title: string;
  typeId: DocumentTypeId;
  unitName: string;
  date: string;
  recipient?: string;
  confidentiality: Confidentiality;
  content: string;
  signatures?: Signature[];
  employees?: Map<string, Employee>;
  draft?: boolean;
  className?: string;
  zoom?: number;
}

/** Pré-visualização em formato de folha A4 com identidade institucional. */
export function DocumentPaper({ reference, title, typeId, unitName, date, recipient, confidentiality, content, signatures = [], employees, draft, className, zoom = 1 }: PaperProps) {
  return (
    <div className={className} style={{ zoom }}>
      <article className="doc-paper relative mx-auto w-full max-w-[794px] overflow-hidden rounded-sm bg-white px-8 py-9 text-[#1b2620] shadow-pop sm:px-14 sm:py-12" style={{ minHeight: 900 }}>
        {draft && <div aria-hidden className="pointer-events-none absolute inset-0 grid place-items-center"><span className="-rotate-[28deg] select-none text-[90px] font-black uppercase tracking-widest text-[#168B55]/[0.06]">Rascunho</span></div>}
        <div aria-hidden className="pointer-events-none absolute inset-0 grid place-items-center"><span className="translate-y-48 -rotate-[28deg] select-none text-[40px] font-black uppercase tracking-[0.3em] text-slate-900/[0.035]">Demonstração</span></div>
        <header className="flex items-start justify-between gap-6 border-b-2 border-[#168B55] pb-4">
          <BrandLogo height={46} light />
          <div className="text-right text-[11px] leading-relaxed text-slate-500">
            <p className="font-semibold text-[#17251e]">{BRAND.company}</p>
            <p>{BRAND.sector}</p>
            <p>{unitName}</p>
          </div>
        </header>
        <div className="mt-5 flex flex-wrap items-start justify-between gap-3 text-[12px]">
          <div>
            <p className="font-semibold uppercase tracking-wide text-[#168B55]">{DOCUMENT_TYPES[typeId].name}</p>
            <p className="font-mono text-slate-600">Ref.ª {reference}</p>
          </div>
          <div className="text-right text-slate-600">
            <p>Luanda, {formatDate(date)}</p>
            {confidentiality >= 3 && <p className="mt-0.5 inline-block rounded border border-red-300 px-1.5 text-[10px] font-semibold uppercase tracking-wide text-red-700">{CONFIDENTIALITY[confidentiality].label}</p>}
          </div>
        </div>
        {recipient && <p className="mt-4 text-[13px]"><span className="text-slate-500">Para:</span> <strong className="font-semibold">{recipient}</strong></p>}
        <h1 className="mt-4 text-[17px] font-semibold leading-snug">{title}</h1>
        <div className="doc-content mt-3" dangerouslySetInnerHTML={{ __html: content || "<p><em>Sem conteúdo.</em></p>" }} />
        {signatures.length > 0 && (
          <div className="mt-10 grid gap-6 sm:grid-cols-2">
            {signatures.map((s) => (
              <div key={s.id} className="rounded-lg border border-dashed border-[#168B55]/50 bg-[#f3faf6] p-3 text-[11.5px]">
                <div className="flex items-start gap-3">
                  <QRCodeSVG value={`SIGD-DEMO:${reference}:${s.validationCode}`} size={58} level="M" fgColor="#0B4F31" />
                  <div className="min-w-0">
                    <p className="font-[cursive] text-[17px] leading-tight text-[#0B4F31]">{employees?.get(s.signerId)?.name}</p>
                    <p className="text-slate-600">{s.position}</p>
                    <p className="text-slate-500">{formatDateTime(s.signedAt)}</p>
                    <p className="font-mono text-[10.5px] text-slate-500">Cód. {s.validationCode}</p>
                  </div>
                </div>
                <p className="mt-2 border-t border-[#168B55]/20 pt-1.5 text-[10.5px] font-semibold text-amber-700">Assinatura simulada — sem validade jurídica.</p>
              </div>
            ))}
          </div>
        )}
        <footer className="mt-12 flex items-center justify-between border-t border-slate-200 pt-3 text-[10px] text-slate-400">
          <span>{BRAND.fullName}</span>
          <span>Documento fictício de demonstração · {reference}</span>
        </footer>
      </article>
    </div>
  );
}
