"use client";
import * as React from "react";
import { QRCodeSVG } from "qrcode.react";
import { Printer, Stamp } from "lucide-react";
import { BRAND } from "@/config/brand";
import { DOCUMENT_TYPES } from "@/config/document-types";
import { PRIORITY, REGISTRY_NATURE } from "@/config/labels";
import { Alfa5Logo } from "@/components/common/brand";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader } from "@/components/ui/dialog";
import { useLookups } from "@/hooks/use-visible";
import { formatDate, formatDateTime } from "@/lib/utils/dates";
import { printArea } from "@/lib/utils/download";
import type { Registry } from "@/types";

/** Comprovativo de registo (imprimível), com código QR de validação interno. */
export function RegistryReceipt({ registry: r }: { registry: Registry }) {
  const { employee, unit } = useLookups();
  return (
    <div data-print-root className="mx-auto max-w-[560px] rounded-xl border border-border bg-white p-6 text-[#17251e] shadow-card">
      <div className="flex items-start justify-between gap-4 border-b-2 border-[#168B55] pb-3">
        <Alfa5Logo height={64} surface="light" />
        <div className="text-right text-[11px] text-slate-500"><p className="font-semibold text-[#17251e]">{BRAND.company}</p><p>Secretariado · Protocolo e Correspondências</p></div>
      </div>
      <div className="mt-4 flex items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#168B55]">{REGISTRY_NATURE[r.nature].label}</p>
          <p className="mt-1 font-mono text-lg font-semibold">{r.protocolNumber}</p>
          <p className="font-mono text-[12px] text-slate-600">Referência {r.reference}</p>
          <p className="text-[12px] text-slate-500">Registado em {formatDateTime(r.registeredAt)}</p>
        </div>
        <QRCodeSVG value={`ALFA5-REGISTO:${r.protocolNumber}:${r.validationCode}`} size={84} level="M" fgColor="#0B4F31" />
      </div>
      <dl className="mt-4 grid grid-cols-[130px_1fr] gap-y-1.5 text-[12.5px]">
        <dt className="text-slate-500">Remetente</dt><dd className="font-medium">{r.sender}</dd>
        <dt className="text-slate-500">Destinatário</dt><dd className="font-medium">{r.recipient}</dd>
        <dt className="text-slate-500">Assunto</dt><dd>{r.subject}</dd>
        <dt className="text-slate-500">Tipo</dt><dd>{DOCUMENT_TYPES[r.typeId].name}</dd>
        {r.externalReference && (<><dt className="text-slate-500">Referência externa</dt><dd className="font-mono">{r.externalReference}</dd></>)}
        <dt className="text-slate-500">Data do documento</dt><dd>{formatDate(r.documentDate)}</dd>
        <dt className="text-slate-500">Prioridade</dt><dd>{PRIORITY[r.priority].label}</dd>
        <dt className="text-slate-500">Páginas</dt><dd>{r.pages}{r.mainFile ? ` · ${r.mainFile.name}` : ""}</dd>
        {r.unitId && (<><dt className="text-slate-500">Departamento</dt><dd>{unit.get(r.unitId)?.name}</dd></>)}
        <dt className="text-slate-500">Registado por</dt><dd>{employee.get(r.registeredById)?.name}</dd>
        <dt className="text-slate-500">Código</dt><dd className="font-mono">{r.validationCode}</dd>
      </dl>
      <p className="mt-5 rounded-md bg-amber-50 px-3 py-2 text-[10.5px] text-amber-800">Comprovativo interno. Sem validade jurídica fora da plataforma.</p>
    </div>
  );
}

export function RegistryReceiptDialog({ registry, onOpenChange }: { registry: Registry | null; onOpenChange: (v: boolean) => void }) {
  return (
    <Dialog open={!!registry} onOpenChange={onOpenChange}>
      <DialogContent size="lg">
        <DialogHeader title="Comprovativo de registo" description={registry?.protocolNumber} icon={<Stamp />} />
        <DialogBody className="bg-muted/40">{registry && <RegistryReceipt registry={registry} />}</DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Fechar</Button>
          <Button onClick={() => printArea()}><Printer /> Imprimir comprovativo</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
