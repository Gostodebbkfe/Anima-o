// Utilitários de desenho (Canvas2D puro: roda no navegador e no Node).
export const TAU = Math.PI * 2;
export const rad = (d: number) => (d * Math.PI) / 180;
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** smoothstep 0..1 entre a e b */
export const ss = (a: number, b: number, t: number) => {
  const u = clamp((t - a) / (b - a || 1e-6));
  return u * u * (3 - 2 * u);
};
export const sss = (a: number, b: number, t: number) => {
  const u = clamp((t - a) / (b - a || 1e-6));
  return u * u * u * (u * (u * 6 - 15) + 10);
};
/** sobe rápido e volta (pulso) */
export const pulso = (t0: number, d: number, t: number) => {
  const u = clamp((t - t0) / d);
  return Math.sin(u * Math.PI);
};
export const easeOutBack = (u: number, k = 1.70158) => {
  const x = u - 1;
  return 1 + (k + 1) * x * x * x + k * x * x;
};
export const easeOut = (u: number) => 1 - Math.pow(1 - u, 3);
export const easeIn = (u: number) => u * u * u;

/** hash determinístico 0..1 */
export const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
/** ruído suave 1D determinístico (para tremeliques, neve, luzes) */
export const ruido = (x: number, seed = 0) => {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  return lerp(hash(i + seed * 101.3), hash(i + 1 + seed * 101.3), u);
};

// ---------------------------------------------------------------- cores
const rgb = (h: string): [number, number, number] => {
  const s = h.replace("#", "");
  const n = parseInt(s.length === 3 ? s.split("").map((c) => c + c).join("") : s, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const hx = (v: number) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, "0");
export const shade = (c: string, k: number) => {
  const [r, g, b] = rgb(c);
  return `#${hx(r * k)}${hx(g * k)}${hx(b * k)}`;
};
export const mixC = (a: string, b: string, t: number) => {
  const A = rgb(a), B = rgb(b);
  return `#${hx(lerp(A[0], B[0], t))}${hx(lerp(A[1], B[1], t))}${hx(lerp(A[2], B[2], t))}`;
};
export const alpha = (c: string, a: number) => {
  const [r, g, b] = rgb(c);
  return `rgba(${r},${g},${b},${a})`;
};

export type C2D = CanvasRenderingContext2D;

// ---------------------------------------------------------------- formas
export type P2 = [number, number];

/** pontos de um "feijão" (superelipse) — base de quase tudo neste desenho */
export function blobPts(cx: number, cy: number, rx: number, ry: number, o: {
  nTop?: number; nBot?: number; egg?: number; wob?: number; seed?: number; rot?: number; n?: number;
} = {}): P2[] {
  const { nTop = 2.2, nBot = 2.4, egg = 0, wob = 0, seed = 1, rot = 0, n = 56 } = o;
  const pts: P2[] = [];
  const ph = [hash(seed) * TAU, hash(seed + 7) * TAU, hash(seed + 13) * TAU];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * TAU, c = Math.cos(t), s = Math.sin(t);
    const e = 2 / (s < 0 ? nTop : nBot);
    const X = Math.sign(c) * Math.pow(Math.abs(c), e);
    const Y = Math.sign(s) * Math.pow(Math.abs(s), e);
    const rr = 1 + wob * (Math.cos(2 * t + ph[0]) + 0.6 * Math.cos(3 * t + ph[1]) + 0.4 * Math.cos(5 * t + ph[2]));
    const x = rx * X * (1 + egg * Y) * rr, y = ry * Y * rr;
    pts.push([cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]);
  }
  return pts;
}

/** fecha um caminho suave (Catmull-Rom) pelos pontos */
export function suave(ctx: C2D, pts: P2[], fechar = true) {
  const n = pts.length;
  if (n < 3) return;
  const at = (i: number) => pts[((i % n) + n) % n];
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  const m = fechar ? n : n - 1;
  for (let i = 0; i < m; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    const c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
    ctx.bezierCurveTo(c1x, c1y, c2x, c2y, p2[0], p2[1]);
  }
  if (fechar) ctx.closePath();
}

export const pathBlob = (ctx: C2D, pts: P2[]) => suave(ctx, pts, true);

/** preenche um polígono suave com tinta + contorno */
export function forma(ctx: C2D, pts: P2[], fill: string | null, ink = 0, inkCor = "#3a2320") {
  suave(ctx, pts, true);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (ink > 0) {
    ctx.strokeStyle = inkCor;
    ctx.lineWidth = ink;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.stroke();
  }
}

/** elipse suave preenchida */
export function elipse(ctx: C2D, cx: number, cy: number, rx: number, ry: number, fill: string, ink = 0, rot = 0, inkCor = "#3a2320") {
  ctx.beginPath();
  ctx.ellipse(cx, cy, Math.max(0.01, rx), Math.max(0.01, ry), rot, 0, TAU);
  ctx.fillStyle = fill;
  ctx.fill();
  if (ink > 0) {
    ctx.strokeStyle = inkCor;
    ctx.lineWidth = ink;
    ctx.stroke();
  }
}

/** traço redondo (membros, curvas) com contorno opcional */
export function traco(ctx: C2D, pts: P2[], w: number, cor: string, ink = 0, inkCor = "#3a2320") {
  suave(ctx, pts, false);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (ink > 0) {
    ctx.strokeStyle = inkCor;
    ctx.lineWidth = w + ink * 2;
    ctx.stroke();
  }
  ctx.strokeStyle = cor;
  ctx.lineWidth = w;
  ctx.stroke();
}

/** gradiente "pintado": base perto da luz, sombra do lado oposto */
export function pintado(ctx: C2D, pts: P2[], base: string, sombra: string, luz: P2 = [-0.55, -0.83], k = 1) {
  const n = pts.length;
  let cx = 0, cy = 0;
  for (const [x, y] of pts) { cx += x / n; cy += y / n; }
  let R = 0;
  for (const [x, y] of pts) R = Math.max(R, Math.hypot(x - cx, y - cy));
  const gx = cx + luz[0] * R * 0.45, gy = cy + luz[1] * R * 0.45;
  const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, R * 1.32 * k);
  g.addColorStop(0, base);
  g.addColorStop(0.62, base);
  g.addColorStop(1, sombra);
  suave(ctx, pts, true);
  ctx.fillStyle = g;
  ctx.fill();
}

/** brilho radial em volta de um ponto */
export function brilho(ctx: C2D, x: number, y: number, r: number, cor: string, a = 0.5) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, alpha(cor, a));
  g.addColorStop(0.5, alpha(cor, a * 0.35));
  g.addColorStop(1, alpha(cor, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

/** estrela / brilho de 4 pontas */
export function estrela(ctx: C2D, x: number, y: number, r: number, cor: string, rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    const rr = i % 2 === 0 ? r : r * 0.22;
    const px = Math.cos(a) * rr, py = Math.sin(a) * rr;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = cor;
  ctx.fill();
  ctx.restore();
}

/** arredonda e assa números para cache de desenho (usado no Remotion) */
export const q = (v: number) => Math.round(v * 30) / 30;
