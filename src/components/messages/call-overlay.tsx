"use client";
import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { Mic, MicOff, Phone, PhoneOff, Video, VideoOff } from "lucide-react";
import { EmployeeAvatar } from "@/components/common/avatar";
import { Button } from "@/components/ui/button";
import { useAccess } from "@/hooks/use-access";
import { useLookups } from "@/hooks/use-visible";
import { cn } from "@/lib/utils/cn";
import { services } from "@/services";
import { CALL_RING_TIMEOUT } from "@/services/mock/messages";
import { useData } from "@/stores/data-store";

const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

/**
 * Interface de chamada de voz/vídeo. Nesta fase a sinalização é local e não há
 * captação nem transmissão de áudio ou vídeo (não é pedido acesso à câmara nem ao microfone).
 */
export function CallOverlay() {
  const ctx = useAccess();
  const call = useData((s) => s.activeCall);
  const { employee, unit } = useLookups();
  const [mic, setMic] = React.useState(true);
  const [cam, setCam] = React.useState(true);
  const [now, setNow] = React.useState(() => Date.now());
  const me = ctx?.employee.id;
  const involved = !!call && !!me && (call.callerId === me || call.calleeId === me);

  React.useEffect(() => { if (!call) { setMic(true); setCam(true); } }, [call]);
  React.useEffect(() => {
    if (!involved) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [involved]);
  React.useEffect(() => {
    if (!call || call.state !== "a_chamar") return;
    const left = Date.parse(call.createdAt) + CALL_RING_TIMEOUT - Date.now();
    const t = setTimeout(() => { services.calls.expire(call.id); toast.info("Chamada sem resposta"); }, Math.max(0, left));
    return () => clearTimeout(t);
  }, [call]);

  if (!call || !involved) return null;
  const incoming = call.calleeId === me && call.state === "a_chamar";
  const otherId = call.callerId === me ? call.calleeId : call.callerId;
  const other = employee.get(otherId);
  const seconds = call.connectedAt ? Math.max(0, Math.floor((now - Date.parse(call.connectedAt)) / 1000)) : 0;
  const isVideo = call.mode === "video";
  const run = (fn: () => void) => { try { fn(); } catch (e) { toast.error((e as Error).message); } };

  return (
    <AnimatePresence>
      <motion.div key={call.id} role="dialog" aria-modal="true" aria-label={incoming ? "Chamada recebida" : "Chamada"} data-testid="chamada" data-state={incoming ? "recebida" : call.state}
        initial={{ opacity: 0, y: 24, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 24 }} transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        className="fixed bottom-4 right-4 z-[70] w-[calc(100%-2rem)] max-w-sm overflow-hidden rounded-2xl border border-border bg-card shadow-pop">
        <div className={cn("relative flex flex-col items-center gap-2 px-5 pb-4 pt-6 text-center", isVideo && call.state === "em_curso" ? "bg-brand-900 text-white" : "bg-gradient-to-b from-accent/70 to-card")}>
          {isVideo && call.state === "em_curso" && (
            <span className="absolute right-3 top-3 grid h-20 w-14 place-items-center rounded-lg border border-white/20 bg-brand-800 text-[10px] text-white/70">{cam ? "Eu" : <VideoOff className="size-4" />}</span>
          )}
          <span className={cn("relative", call.state === "a_chamar" && "animate-pulse")}><EmployeeAvatar employee={other} size="xl" /></span>
          <p className="text-[15px] font-semibold">{other?.name}</p>
          <p className={cn("text-xs", isVideo && call.state === "em_curso" ? "text-white/70" : "text-muted-foreground")}>{other?.position} · {unit.get(other?.unitId ?? "")?.shortName}</p>
          <p className="text-[13px] font-medium" data-testid="estado-chamada">
            {incoming ? `${isVideo ? "Chamada de vídeo" : "Chamada de voz"} recebida` : call.state === "a_chamar" ? "A chamar…" : <span className="tabular-nums">{fmt(seconds)}</span>}
          </p>
        </div>
        <div className="flex items-center justify-center gap-3 border-t border-border px-4 py-3">
          {incoming ? (
            <>
              <Button variant="destructive" onClick={() => run(() => services.calls.decline(call.id))}><PhoneOff /> Recusar</Button>
              <Button onClick={() => run(() => services.calls.accept(call.id))}>{isVideo ? <Video /> : <Phone />} Atender</Button>
            </>
          ) : (
            <>
              {call.state === "em_curso" && <Button size="icon" variant={mic ? "outline" : "secondary"} aria-pressed={!mic} aria-label={mic ? "Desligar microfone" : "Ligar microfone"} onClick={() => setMic((v) => !v)}>{mic ? <Mic /> : <MicOff />}</Button>}
              {call.state === "em_curso" && isVideo && <Button size="icon" variant={cam ? "outline" : "secondary"} aria-pressed={!cam} aria-label={cam ? "Desligar câmara" : "Ligar câmara"} onClick={() => setCam((v) => !v)}>{cam ? <Video /> : <VideoOff />}</Button>}
              <Button variant="destructive" onClick={() => run(() => services.calls.end(call.id))}><PhoneOff /> {call.state === "a_chamar" ? "Cancelar" : "Terminar"}</Button>
            </>
          )}
        </div>
        <p className="border-t border-border bg-muted/40 px-4 py-1.5 text-center text-[10.5px] text-muted-foreground">As chamadas não substituem aprovações ou decisões formais.</p>
      </motion.div>
    </AnimatePresence>
  );
}
