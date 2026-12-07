"use client";
import * as React from "react";
import { toast } from "sonner";
import { Share2 } from "lucide-react";
import { PersonSelect } from "@/components/common/person-select";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader } from "@/components/ui/dialog";
import { Field, NativeSelect, Textarea } from "@/components/ui/input";
import { getSubtreeIds } from "@/lib/org";
import { services } from "@/services";
import { useData } from "@/stores/data-store";
import type { Registry } from "@/types";

/** Encaminhamento administrativo de um registo a um departamento (exclusivo do Secretário autorizado). */
export function ForwardRegistryDialog({ registry, onClose }: { registry: Registry | null; onClose: () => void }) {
  const units = useData((s) => s.units);
  const employees = useData((s) => s.employees);
  const targets = units.filter((u) => u.active && u.kind !== "seccao" && u.id !== "sec");
  const [unitId, setUnitId] = React.useState("");
  const [resp, setResp] = React.useState("");
  const [note, setNote] = React.useState("");
  React.useEffect(() => { setUnitId(registry?.unitId ?? ""); setResp(registry?.responsibleId ?? ""); setNote(""); }, [registry]);
  React.useEffect(() => { const h = units.find((u) => u.id === unitId)?.headId; if (h && (!resp || !registry?.responsibleId)) setResp(h); }, [unitId]); // eslint-disable-line react-hooks/exhaustive-deps
  const inUnit = React.useMemo(() => (unitId ? getSubtreeIds(units, unitId) : null), [units, unitId]);
  const name = (id: string) => employees.find((e) => e.id === id)?.name ?? "";
  return (
    <Dialog open={!!registry} onOpenChange={(v) => !v && onClose()}>
      <DialogContent size="md">
        <DialogHeader title="Encaminhar ao departamento" description={registry ? `${registry.protocolNumber} — ${registry.subject}` : ""} icon={<Share2 />} />
        <DialogBody className="space-y-4">
          <Field label="Departamento responsável" htmlFor="fw-unit" required>
            <NativeSelect id="fw-unit" value={unitId} onChange={(e) => { setUnitId(e.target.value); setResp(""); }}>
              <option value="">Seleccionar…</option>
              {targets.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
            </NativeSelect>
          </Field>
          <Field label="Responsável pelo tratamento" htmlFor="fw-resp" hint={resp ? `${name(resp)}` : "Por omissão, a chefia do departamento."} required>
            <PersonSelect id="fw-resp" value={resp} onChange={setResp} filter={inUnit ? (id) => inUnit.has(employees.find((e) => e.id === id)?.unitId ?? "") : undefined} />
          </Field>
          <Field label="Instruções" htmlFor="fw-note"><Textarea id="fw-note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ex.: Para tratamento e resposta até ao prazo indicado." /></Field>
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button disabled={!unitId || !resp} onClick={() => {
            if (!registry) return;
            try {
              services.registry.forward(registry.id, unitId, resp, note);
              toast.success("Registo encaminhado", { description: `Para ${name(resp)}` });
              onClose();
            } catch (e) { toast.error((e as Error).message); }
          }}><Share2 /> Encaminhar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
