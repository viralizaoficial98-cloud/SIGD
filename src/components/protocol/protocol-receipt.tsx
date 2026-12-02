"use client";
import * as React from "react";
import { QRCodeSVG } from "qrcode.react";
import { Printer, Stamp } from "lucide-react";
import { BRAND } from "@/config/brand";
import { DOCUMENT_TYPES } from "@/config/document-types";
import { PRIORITY } from "@/config/labels";
import { BrandLogo } from "@/components/common/brand";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader } from "@/components/ui/dialog";
import { useLookups } from "@/hooks/use-visible";
import { formatDateTime } from "@/lib/utils/dates";
import { printArea } from "@/lib/utils/download";
import type { Protocol } from "@/types";

/** Comprovativo de registo de protocolo (imprimível), com código QR de validação fictício. */
export function ProtocolReceipt({ protocol }: { protocol: Protocol }) {
  const { employee, unit } = useLookups();
  return (
    <div data-print-root className="mx-auto max-w-[560px] rounded-xl border border-border bg-white p-6 text-[#17251e] shadow-card">
      <div className="flex items-start justify-between gap-4 border-b-2 border-[#168B55] pb-3">
        <BrandLogo height={38} light />
        <div className="text-right text-[11px] text-slate-500"><p className="font-semibold text-[#17251e]">{BRAND.company}</p><p>Secretariado · Protocolo Electrónico</p></div>
      </div>
      <div className="mt-4 flex items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#168B55]">Comprovativo de {protocol.direction === "entrada" ? "entrada" : "saída"}</p>
          <p className="mt-1 font-mono text-lg font-semibold">{protocol.number}</p>
          <p className="text-[12px] text-slate-500">Registado em {formatDateTime(protocol.registeredAt)}</p>
        </div>
        <QRCodeSVG value={`SIGD-DEMO:${protocol.number}:${protocol.validationCode}`} size={84} level="M" fgColor="#0B4F31" />
      </div>
      <dl className="mt-4 grid grid-cols-[120px_1fr] gap-y-1.5 text-[12.5px]">
        <dt className="text-slate-500">Remetente</dt><dd className="font-medium">{protocol.sender}</dd>
        <dt className="text-slate-500">Destinatário</dt><dd className="font-medium">{protocol.recipient}</dd>
        <dt className="text-slate-500">Assunto</dt><dd>{protocol.subject}</dd>
        <dt className="text-slate-500">Classificação</dt><dd>{DOCUMENT_TYPES[protocol.classification].name}</dd>
        <dt className="text-slate-500">Prioridade</dt><dd>{PRIORITY[protocol.priority].label}</dd>
        <dt className="text-slate-500">Páginas</dt><dd>{protocol.pages}{protocol.attachmentName ? ` · ${protocol.attachmentName}` : ""}</dd>
        {protocol.distributedToUnitId && (<><dt className="text-slate-500">Distribuído a</dt><dd>{unit.get(protocol.distributedToUnitId)?.name}</dd></>)}
        <dt className="text-slate-500">Registado por</dt><dd>{employee.get(protocol.registeredById)?.name}</dd>
        <dt className="text-slate-500">Código</dt><dd className="font-mono">{protocol.validationCode}</dd>
      </dl>
      <p className="mt-5 rounded-md bg-amber-50 px-3 py-2 text-[10.5px] text-amber-800">Comprovativo fictício emitido em ambiente de demonstração. O código QR não tem validade fora desta plataforma.</p>
    </div>
  );
}

export function ProtocolReceiptDialog({ protocol, onOpenChange }: { protocol: Protocol | null; onOpenChange: (v: boolean) => void }) {
  return (
    <Dialog open={!!protocol} onOpenChange={onOpenChange}>
      <DialogContent size="lg">
        <DialogHeader title="Comprovativo de protocolo" description={protocol?.number} icon={<Stamp />} />
        <DialogBody className="bg-muted/40">{protocol && <ProtocolReceipt protocol={protocol} />}</DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Fechar</Button>
          <Button onClick={() => printArea()}><Printer /> Imprimir comprovativo</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
