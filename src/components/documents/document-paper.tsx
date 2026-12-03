"use client";
import * as React from "react";
import { BRAND } from "@/config/brand";
import { DOCUMENT_TYPES } from "@/config/document-types";
import { CONFIDENTIALITY } from "@/config/labels";
import { Alfa5Logo } from "@/components/common/brand";
import { formatDate, formatSignatureDate } from "@/lib/utils/dates";
import type { Confidentiality, DocumentTypeId, Employee, OrganizationalUnit, Signature, SignaturePlacement, SignatureStep } from "@/types";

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
  /** Circuito de assinaturas (etapas assinadas e pendentes). */
  signatureFlow?: SignatureStep[];
  employees?: Map<string, Employee>;
  units?: Map<string, OrganizationalUnit>;
  /** Número de páginas (para posicionamento personalizado das assinaturas). */
  pages?: number;
  /** Camada adicional sobre a folha (ex.: editor de posição da assinatura). */
  overlay?: React.ReactNode;
  draft?: boolean;
  className?: string;
  zoom?: number;
}

/** Converte uma posição (página + % da página) em % da folha completa. */
export function placementToSheet(pl: SignaturePlacement, pages: number) {
  const n = Math.max(1, pages);
  const page = Math.min(Math.max(1, pl.page), n);
  return { left: pl.x, top: (((page - 1) + pl.y / 100) / n) * 100, width: pl.width };
}

function SignatureMark({ sig, employees, units, compact }: { sig: Signature; employees?: Map<string, Employee>; units?: Map<string, OrganizationalUnit>; compact?: boolean }) {
  const emp = employees?.get(sig.signerId);
  const unit = units?.get(sig.unitId ?? emp?.unitId ?? "");
  return (
    <div className={compact ? "text-[9.5px] leading-tight" : "text-[11px] leading-snug"}>
      {sig.imageDataUrl ? (
        <img src={sig.imageDataUrl} alt={`Assinatura de ${emp?.name ?? ""}`} className={compact ? "h-auto w-full object-contain" : "h-14 w-auto max-w-[220px] object-contain"} draggable={false} />
      ) : (
        <p className="font-[cursive] text-[17px] leading-tight text-[#0B4F31]">{emp?.name}</p>
      )}
      <div className="mt-1 border-t border-slate-400 pt-1">
        <p className="font-semibold text-[#17251e]">{emp?.name}</p>
        <p className="text-slate-600">{sig.position}{unit ? ` · ${unit.shortName}` : ""}</p>
        <p className="text-slate-500">{formatSignatureDate(sig.signedAt)}{sig.version ? ` · v${sig.version}` : ""}</p>
      </div>
    </div>
  );
}

/** Pré-visualização em formato de folha A4 com identidade institucional. */
export function DocumentPaper({ reference, title, typeId, unitName, date, recipient, confidentiality, content, signatures = [], signatureFlow, employees, units, pages = 1, overlay, draft, className, zoom = 1 }: PaperProps) {
  const active = signatures.filter((x) => !x.superseded);
  const byId = new Map(active.map((x) => [x.id, x]));
  const placed = active.filter((x) => x.placement);
  const flow = signatureFlow ?? [];
  const blockItems = flow.length
    ? flow.map((st) => ({ key: st.id, label: st.label, signerId: st.signerId, sig: st.signatureId ? byId.get(st.signatureId) : undefined }))
    : active.map((x) => ({ key: x.id, label: x.stepLabel ?? "Assinado por", signerId: x.signerId, sig: x as Signature | undefined }));
  const n = Math.max(1, pages);
  return (
    <div className={className} style={{ zoom }}>
      <article className="doc-paper relative mx-auto w-full max-w-[794px] overflow-hidden rounded-sm bg-white px-8 py-9 text-[#1b2620] shadow-pop sm:px-14 sm:py-12" style={{ minHeight: 900 }} data-testid="document-paper">
        {draft && <div aria-hidden className="pointer-events-none absolute inset-0 grid place-items-center"><span className="-rotate-[28deg] select-none text-[90px] font-black uppercase tracking-widest text-[#168B55]/[0.06]">Rascunho</span></div>}
        {n > 1 && Array.from({ length: n - 1 }, (_, i) => (
          <div key={i} aria-hidden className="pointer-events-none absolute inset-x-0 border-t border-dashed border-slate-200" style={{ top: `${((i + 1) / n) * 100}%` }}>
            <span className="absolute right-2 -top-2.5 bg-white px-1 text-[9px] uppercase tracking-wide text-slate-300">Página {i + 2}</span>
          </div>
        ))}
        <header className="flex items-start justify-between gap-6 border-b-2 border-[#168B55] pb-4">
          <Alfa5Logo height={72} surface="light" />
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
        {blockItems.length > 0 && (
          <section className="mt-10 grid gap-x-8 gap-y-6 sm:grid-cols-2" aria-label="Assinaturas" data-signature-area>
            {blockItems.map((it) => (
              <div key={it.key} className="min-h-[118px]">
                <p className="mb-1 text-[10.5px] font-semibold uppercase tracking-wide text-[#168B55]">{it.label}</p>
                {it.sig && !it.sig.placement ? (
                  <SignatureMark sig={it.sig} employees={employees} units={units} />
                ) : it.sig ? (
                  <p className="text-[11px] text-slate-500">{employees?.get(it.signerId)?.name} — assinatura na página {it.sig.placement!.page}, {formatSignatureDate(it.sig.signedAt)}</p>
                ) : (
                  <div className="text-[11px]">
                    <div className="h-14" />
                    <div className="border-t border-dashed border-slate-300 pt-1">
                      <p className="font-semibold text-slate-500">{employees?.get(it.signerId)?.name}</p>
                      <p className="text-slate-400">{employees?.get(it.signerId)?.position} · assinatura pendente</p>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </section>
        )}
        {placed.map((x) => {
          const pos = placementToSheet(x.placement!, n);
          return (
            <div key={x.id} className="absolute" style={{ left: `${pos.left}%`, top: `${pos.top}%`, width: `${pos.width}%` }} data-placed-signature>
              <SignatureMark sig={x} employees={employees} units={units} compact />
            </div>
          );
        })}
        {overlay}
        <footer className="mt-12 flex items-center justify-between gap-3 border-t border-slate-200 pt-3 text-[10px] text-slate-400">
          <span>{BRAND.company} · {BRAND.platformShort}</span>
          {active.length > 0 && <span>Assinaturas apostas por imagem · Sem validade jurídica</span>}
          <span>{reference}</span>
        </footer>
      </article>
    </div>
  );
}
