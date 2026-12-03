/* Processamento de imagem da assinatura no navegador (sem envio a servidores). */

export const ACCEPTED_SIGNATURE_TYPES = ["image/png", "image/jpeg", "image/webp"];
export const MAX_SIGNATURE_FILE = 4 * 1024 * 1024;

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error("Não foi possível ler o ficheiro."));
    r.readAsDataURL(file);
  });
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Imagem inválida."));
    img.src = src;
  });
}

export interface ProcessOptions {
  /** Recorte manual em % de cada lado. */
  crop: { top: number; right: number; bottom: number; left: number };
  /** Remove o fundo claro e recorta automaticamente as margens vazias. */
  autoTrim: boolean;
  /** Largura final em píxeis. */
  width: number;
}

/** Recorta, limpa o fundo e redimensiona; devolve PNG transparente. */
export async function processSignatureImage(src: string, opts: ProcessOptions): Promise<string> {
  const img = await loadImage(src);
  const sx = (img.naturalWidth * opts.crop.left) / 100;
  const sy = (img.naturalHeight * opts.crop.top) / 100;
  const sw = Math.max(1, img.naturalWidth * (1 - (opts.crop.left + opts.crop.right) / 100));
  const sh = Math.max(1, img.naturalHeight * (1 - (opts.crop.top + opts.crop.bottom) / 100));
  const c = document.createElement("canvas");
  c.width = Math.round(sw);
  c.height = Math.round(sh);
  const ctx = c.getContext("2d")!;
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
  let out: HTMLCanvasElement = c;
  if (opts.autoTrim) {
    removeLightBackground(c);
    out = trimCanvas(c, 8);
  }
  return resizeCanvas(out, opts.width).toDataURL("image/png");
}

/** Torna transparentes os píxeis quase brancos (fundo do papel). */
export function removeLightBackground(c: HTMLCanvasElement, threshold = 225) {
  const ctx = c.getContext("2d")!;
  const data = ctx.getImageData(0, 0, c.width, c.height);
  const p = data.data;
  for (let i = 0; i < p.length; i += 4) {
    const lum = 0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2];
    if (lum >= threshold) p[i + 3] = 0;
    else if (lum > threshold - 40) p[i + 3] = Math.min(p[i + 3], Math.round(((threshold - lum) / 40) * 255));
  }
  ctx.putImageData(data, 0, 0);
}

/** Recorta as margens transparentes. */
export function trimCanvas(c: HTMLCanvasElement, padding = 6): HTMLCanvasElement {
  const ctx = c.getContext("2d")!;
  const { data, width, height } = ctx.getImageData(0, 0, c.width, c.height);
  let minX = width, minY = height, maxX = -1, maxY = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > 12) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return c;
  minX = Math.max(0, minX - padding); minY = Math.max(0, minY - padding);
  maxX = Math.min(width - 1, maxX + padding); maxY = Math.min(height - 1, maxY + padding);
  const out = document.createElement("canvas");
  out.width = maxX - minX + 1;
  out.height = maxY - minY + 1;
  out.getContext("2d")!.drawImage(c, minX, minY, out.width, out.height, 0, 0, out.width, out.height);
  return out;
}

export function resizeCanvas(c: HTMLCanvasElement, width: number): HTMLCanvasElement {
  const w = Math.max(40, Math.round(width));
  const h = Math.max(1, Math.round((c.height / c.width) * w));
  const out = document.createElement("canvas");
  out.width = w;
  out.height = h;
  const ctx = out.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(c, 0, 0, w, h);
  return out;
}

/** Verifica se o canvas tem algum traço. */
export function isCanvasBlank(c: HTMLCanvasElement): boolean {
  const { data } = c.getContext("2d")!.getImageData(0, 0, c.width, c.height);
  for (let i = 3; i < data.length; i += 4) if (data[i] > 0) return false;
  return true;
}
