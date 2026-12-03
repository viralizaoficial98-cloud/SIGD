/* Geração de assinaturas FICTÍCIAS (traços aleatórios determinísticos).
   Não reproduzem nenhuma assinatura real: são rabiscos gerados a partir de
   uma semente, apenas para ilustrar o circuito de assinaturas. */

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function rng(seed: number) {
  let s = seed || 1;
  return () => {
    s ^= s << 13; s ^= s >>> 17; s ^= s << 5;
    return ((s >>> 0) % 10000) / 10000;
  };
}

/** Devolve um data URL SVG com um rabisco fictício, determinístico para a semente. */
export function fictitiousSignature(seedText: string, color = "#0F2A5C"): string {
  const r = rng(hash(seedText));
  const W = 360, H = 120;
  let x = 18 + r() * 14;
  let y = 70 + r() * 10;
  const parts = [`M${x.toFixed(1)} ${y.toFixed(1)}`];
  const loops = 6 + Math.floor(r() * 4);
  for (let i = 0; i < loops; i++) {
    const dx = 22 + r() * 22;
    const up = 28 + r() * 34;
    const c1x = x + dx * 0.2, c1y = y - up;
    const c2x = x + dx * 0.9, c2y = y - up * (0.4 + r() * 0.6);
    x += dx;
    y = 62 + r() * 22;
    parts.push(`C${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`);
    if (r() > 0.55) {
      const lx = x - 6 - r() * 8;
      parts.push(`C${(x + 4).toFixed(1)} ${(y + 14).toFixed(1)} ${(lx - 4).toFixed(1)} ${(y + 16).toFixed(1)} ${lx.toFixed(1)} ${(y + 2).toFixed(1)}`);
      x = lx + 2;
    }
  }
  const sx = 24 + r() * 30, sy = 92 + r() * 8;
  const flourish = `M${sx.toFixed(1)} ${sy.toFixed(1)} C${(W * 0.4).toFixed(1)} ${(sy + 10).toFixed(1)} ${(W * 0.7).toFixed(1)} ${(sy - 14).toFixed(1)} ${(Math.min(x + 20, W - 12)).toFixed(1)} ${(sy - 6).toFixed(1)}`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><g fill="none" stroke="${color}" stroke-linecap="round" stroke-linejoin="round"><path d="${parts.join(" ")}" stroke-width="2.6"/><path d="${flourish}" stroke-width="2"/></g></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
