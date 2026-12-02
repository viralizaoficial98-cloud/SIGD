"use client";
import * as React from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader } from "@/components/ui/dialog";
import { Field, Textarea } from "@/components/ui/input";

export function ConfirmDialog({
  open, onOpenChange, title, description, confirmLabel = "Confirmar", destructive, onConfirm, requireReason, reasonLabel = "Justificação", icon,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  title: string;
  description?: string;
  confirmLabel?: string;
  destructive?: boolean;
  onConfirm: (reason: string) => void;
  requireReason?: boolean;
  reasonLabel?: string;
  icon?: React.ReactNode;
}) {
  const [reason, setReason] = React.useState("");
  const [error, setError] = React.useState("");
  React.useEffect(() => { if (open) { setReason(""); setError(""); } }, [open]);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="sm">
        <DialogHeader title={title} description={description} icon={icon ?? <AlertTriangle />} />
        {requireReason && (
          <DialogBody>
            <Field label={reasonLabel} htmlFor="confirm-reason" error={error} required>
              <Textarea id="confirm-reason" value={reason} onChange={(e) => { setReason(e.target.value); setError(""); }} placeholder="Descreva o motivo…" aria-invalid={!!error} />
            </Field>
          </DialogBody>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button
            variant={destructive ? "destructive" : "default"}
            onClick={() => {
              if (requireReason && !reason.trim()) { setError("A justificação é obrigatória."); return; }
              onConfirm(reason.trim());
              onOpenChange(false);
            }}
          >
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
