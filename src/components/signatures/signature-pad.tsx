"use client";
import * as React from "react";
import { Check, Eraser, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { resizeCanvas, trimCanvas } from "@/lib/signatures/image";
import { cn } from "@/lib/utils/cn";

interface Point { x: number; y: number; p: number }
type Stroke = Point[];

const INK = "#0F2A5C";

/** Área de desenho da assinatura: rato, touchpad, ecrã táctil e caneta. */
export function SignaturePad({ onConfirm, confirmLabel = "Confirmar assinatura", className }: { onConfirm: (dataUrl: string) => void; confirmLabel?: string; className?: string }) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const [strokes, setStrokes] = React.useState<Stroke[]>([]);
  const current = React.useRef<Stroke | null>(null);
  const [preview, setPreview] = React.useState<string | null>(null);

  const redraw = React.useCallback((all: Stroke[]) => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext("2d")!;
    const dpr = c.width / c.clientWidth || 1;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = INK;
    for (const s of all) {
      if (s.length === 1) {
        ctx.beginPath();
        ctx.fillStyle = INK;
        ctx.arc(s[0].x, s[0].y, 1.4, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }
      for (let i = 1; i < s.length; i++) {
        const a = s[i - 1], b = s[i];
        ctx.beginPath();
        ctx.lineWidth = 1.4 + b.p * 2.2;
        ctx.moveTo(a.x, a.y);
        ctx.quadraticCurveTo(a.x, a.y, (a.x + b.x) / 2, (a.y + b.y) / 2);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }
  }, []);

  React.useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const fit = () => {
      const dpr = window.devicePixelRatio || 1;
      c.width = Math.round(c.clientWidth * dpr);
      c.height = Math.round(c.clientHeight * dpr);
      redraw(strokes);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(c);
    return () => ro.disconnect();
  }, [redraw, strokes]);

  const point = (e: React.PointerEvent<HTMLCanvasElement>): Point => {
    const r = e.currentTarget.getBoundingClientRect();
    const p = e.pointerType === "pen" && e.pressure > 0 ? e.pressure : 0.5;
    return { x: e.clientX - r.left, y: e.clientY - r.top, p };
  };

  const down = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    current.current = [point(e)];
    redraw([...strokes, current.current]);
  };
  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!current.current) return;
    e.preventDefault();
    current.current.push(point(e));
    redraw([...strokes, current.current]);
  };
  const up = () => {
    if (!current.current) return;
    const s = current.current;
    current.current = null;
    setStrokes((prev) => [...prev, s]);
    setPreview(null);
  };

  const exportImage = () => {
    const c = canvasRef.current;
    if (!c || !strokes.length) return;
    const trimmed = trimCanvas(c, 10);
    const url = resizeCanvas(trimmed, Math.min(600, trimmed.width)).toDataURL("image/png");
    setPreview(url);
    onConfirm(url);
  };

  return (
    <div className={cn("space-y-3", className)}>
      <div className="relative overflow-hidden rounded-xl border-2 border-dashed border-border bg-white">
        <canvas
          ref={canvasRef}
          data-testid="signature-canvas"
          aria-label="Área para desenhar a assinatura"
          className="block h-[180px] w-full cursor-crosshair touch-none"
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          onPointerLeave={(e) => { if (e.buttons === 0) up(); }}
        />
        <div className="pointer-events-none absolute inset-x-8 bottom-10 border-b border-slate-300" aria-hidden />
        {!strokes.length && <p className="pointer-events-none absolute inset-0 grid place-items-center text-sm text-slate-400">Assine aqui com o rato, o dedo ou a caneta</p>}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="outline" size="sm" onClick={() => { setStrokes((s) => s.slice(0, -1)); setPreview(null); }} disabled={!strokes.length}><Undo2 /> Desfazer último traço</Button>
        <Button type="button" variant="outline" size="sm" onClick={() => { setStrokes([]); setPreview(null); }} disabled={!strokes.length}><Eraser /> Limpar</Button>
        <div className="flex-1" />
        <Button type="button" size="sm" onClick={exportImage} disabled={!strokes.length} data-testid="confirmar-desenho"><Check /> {confirmLabel}</Button>
      </div>
      {preview && (
        <div className="flex items-center gap-3 rounded-lg border border-border bg-muted/40 p-2 text-xs text-muted-foreground">
          <img src={preview} alt="Pré-visualização da assinatura desenhada" className="h-12 w-auto rounded bg-white px-2" />
          Pré-visualização da assinatura desenhada.
        </div>
      )}
    </div>
  );
}
