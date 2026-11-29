// Cenários e câmera da animação "Um Natal com Papai Noel".
// Tudo desenhado em Canvas2D num palco de 1080x1920 (vertical 9:16).
import { C2D, P2, TAU, rad, clamp, lerp, ss, sss, ruido, hash, elipse, suave, forma, pintado, traco, alpha, brilho, estrela, shade, blobPts } from "./util";
import { desenharNoel, pinheiro, presentinho, COR, NoelOpts } from "./santa";

export const LARG = 1080;
export const ALT = 1920;
export const FPS = 30;

// ------------------------------------------------------------------ câmera
export function camera(ctx: C2D, escala: number, cx: number, cy: number, fn: () => void) {
  ctx.save();
  ctx.translate(LARG / 2, ALT / 2);
  ctx.scale(escala, escala);
  ctx.translate(-cx, -cy);
  fn();
  ctx.restore();
}

// ------------------------------------------------------------------ céu
export function ceuNoite(ctx: C2D, t: number, brilhoLua = 1) {
  const g = ctx.createLinearGradient(0, -200, 0, ALT);
  g.addColorStop(0, "#070d26");
  g.addColorStop(0.42, "#12224d");
  g.addColorStop(0.75, "#25457a");
  g.addColorStop(1, "#41719f");
  ctx.fillStyle = g;
  ctx.fillRect(-400, -300, LARG + 800, ALT + 600);

  // estrelas
  for (let i = 0; i < 150; i++) {
    const x = hash(i * 3.1) * (LARG + 600) - 300;
    const y = hash(i * 7.7) * 1180 - 200;
    const cintila = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(t * 1.6 + i * 2.3), 3);
    const r = 1 + hash(i + 9) * 2.4;
    ctx.fillStyle = alpha("#ffffff", cintila * (0.35 + hash(i + 3) * 0.6));
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
    if (i % 17 === 0) estrela(ctx, x, y, 9 + hash(i) * 8, alpha("#fff6d8", cintila * 0.8));
  }

  // lua
  const lx = 790, ly = 330;
  brilho(ctx, lx, ly, 300, "#cfe4ff", 0.3 * brilhoLua);
  elipse(ctx, lx, ly, 108, 108, "#f3f7ff");
  elipse(ctx, lx - 26, ly - 18, 18, 16, alpha("#d8e3f5", 0.7));
  elipse(ctx, lx + 34, ly + 26, 12, 10, alpha("#d8e3f5", 0.6));
  elipse(ctx, lx + 10, ly - 44, 9, 8, alpha("#d8e3f5", 0.5));
}

/** cidade distante + colinas de neve */
export function cidade(ctx: C2D, t: number, y = 1380) {
  // colinas
  const c1: P2[] = [];
  for (let i = 0; i <= 12; i++) c1.push([-200 + i * 130, y + 120 + Math.sin(i * 1.3) * 50]);
  c1.push([LARG + 300, ALT + 400], [-400, ALT + 400]);
  pintado(ctx, c1, "#dfe9f7", "#b9c9de", [0, -1]);
  suave(ctx, c1, true);
  ctx.strokeStyle = alpha("#8fa5c0", 0.7); ctx.lineWidth = 3; ctx.stroke();

  // casas
  for (let i = 0; i < 11; i++) {
    const hx = -60 + i * 118 + (hash(i) - 0.5) * 40;
    const hw = 78 + hash(i + 4) * 50;
    const hh = 90 + hash(i + 8) * 130;
    const hy = y + 40 - Math.abs(Math.sin(i * 0.8)) * 40;
    // corpo
    const casa: P2[] = [[hx - hw / 2, hy - hh], [hx + hw / 2, hy - hh], [hx + hw / 2, hy + 30], [hx - hw / 2, hy + 30]];
    pintado(ctx, casa, "#1b2c4d", "#111e36", [-0.5, -0.9]);
    suave(ctx, casa, true);
    ctx.strokeStyle = alpha("#0a1224", 0.9); ctx.lineWidth = 3; ctx.stroke();
    // telhado de neve
    const tel: P2[] = [[hx - hw / 2 - 12, hy - hh + 6], [hx, hy - hh - 46 - hw * 0.18], [hx + hw / 2 + 12, hy - hh + 6]].map(([a, b]) => [a, b] as P2);
    pintado(ctx, tel, "#eef4ff", "#c3d2e6", [0, -1]);
    suave(ctx, tel, true);
    ctx.strokeStyle = alpha("#8fa5c0", 0.8); ctx.lineWidth = 3; ctx.stroke();
    // janelas acesas
    for (let j = 0; j < 3; j++) {
      if (hash(i * 9 + j) < 0.3) continue;
      const wx = hx - hw / 2 + 16 + j * (hw / 3);
      const wy = hy - hh + 26;
      const pisca = 0.75 + 0.25 * Math.sin(t * 2 + i + j);
      ctx.fillStyle = alpha("#ffd98a", pisca);
      ctx.fillRect(wx, wy, 13, 17);
      brilho(ctx, wx + 6, wy + 8, 34, "#ffcf70", 0.35 * pisca);
    }
  }
}

/** neve caindo */
export function neve(ctx: C2D, t: number, n = 70, forca = 1, seed = 0) {
  for (let i = 0; i < n; i++) {
    const vel = 60 + hash(i + seed * 17) * 130;
    const x0 = hash(i * 2.3 + seed) * (LARG + 400) - 200;
    const fase = hash(i * 5.9 + seed) * 2000;
    const y = ((fase + t * vel) % (ALT + 300)) - 150;
    const x = x0 + Math.sin(t * 1.1 + i * 1.7) * (18 + hash(i) * 40);
    const r = (2 + hash(i + 11) * 4.5) * forca;
    ctx.fillStyle = alpha("#ffffff", 0.55 + hash(i + 2) * 0.4);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }
}

/** varal de luzinhas */
export function luzinhas(ctx: C2D, pts: P2[], t: number, n = 14, cor = ["#ffd86b", "#ff7b6b", "#7fd8ff", "#8cf0a8"]) {
  ctx.strokeStyle = alpha("#20304d", 0.9); ctx.lineWidth = 4;
  suave(ctx, pts, false); ctx.stroke();
  for (let i = 1; i < n; i++) {
    const u = i / n;
    const idx = Math.floor(u * (pts.length - 1));
    const f = u * (pts.length - 1) - idx;
    const a = pts[idx], b = pts[Math.min(pts.length - 1, idx + 1)];
    const x = lerp(a[0], b[0], f), y = lerp(a[1], b[1], f) + 14;
    const c = cor[i % cor.length];
    const pisca = 0.5 + 0.5 * Math.sin(t * 3 + i * 1.3);
    ctx.strokeStyle = alpha(c, 0.9); ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(x, y - 10); ctx.lineTo(x, y); ctx.stroke();
    elipse(ctx, x, y + 4, 9, 12, c);
    brilho(ctx, x, y + 4, 40, c, 0.4 + 0.35 * pisca);
  }
}

/** telhado de neve em primeiro plano */
export function telhado(ctx: C2D, t: number, y = 1500) {
  // beiral
  const beiral: P2[] = [[-300, y + 190], [LARG + 300, y + 190], [LARG + 300, ALT + 500], [-300, ALT + 500]];
  pintado(ctx, beiral, "#8d1a23", "#5c0f16", [-0.4, -0.9]);
  suave(ctx, beiral, true);
  ctx.strokeStyle = "#3d0a0e"; ctx.lineWidth = 5; ctx.stroke();
  // ripas
  ctx.strokeStyle = alpha("#4a0b11", 0.55); ctx.lineWidth = 5;
  for (let i = 0; i < 18; i++) {
    const x = -200 + i * 90;
    ctx.beginPath(); ctx.moveTo(x, y + 200); ctx.lineTo(x + 40, ALT + 200); ctx.stroke();
  }
  // neve acumulada no telhado
  const neveTopo: P2[] = [];
  for (let i = 0; i <= 18; i++) {
    const x = -300 + (i / 18) * (LARG + 600);
    neveTopo.push([x, y + 150 - Math.sin(i * 0.9 + 1) * 26 - (i % 3) * 8]);
  }
  neveTopo.push([LARG + 300, y + 240], [-300, y + 240]);
  pintado(ctx, neveTopo, "#ffffff", "#c9d6e8", [0, -1]);
  suave(ctx, neveTopo, true);
  ctx.strokeStyle = alpha("#9fb2c9", 0.8); ctx.lineWidth = 4; ctx.stroke();
  // pingentes
  ctx.fillStyle = alpha("#dbe7f6", 0.9);
  for (let i = 0; i < 14; i++) {
    const x = -200 + i * 96 + (hash(i) - 0.5) * 30;
    const h = 18 + hash(i + 5) * 44;
    ctx.beginPath();
    ctx.moveTo(x - 7, y + 214);
    ctx.lineTo(x + 7, y + 214);
    ctx.lineTo(x, y + 214 + h);
    ctx.closePath();
    ctx.fill();
  }
  luzinhas(ctx, [[-300, y + 250], [180, y + 300], [520, y + 268], [900, y + 318], [LARG + 300, y + 262]], t, 18);
}

/** chaminé de tijolos com neve */
export function chamine(ctx: C2D, x: number, y: number, w: number, h: number) {
  const corpo: P2[] = [[x - w / 2, y - h], [x + w / 2, y - h], [x + w / 2, y], [x - w / 2, y]];
  pintado(ctx, corpo, "#a63b2e", "#6d231b", [-0.4, -0.9]);
  suave(ctx, corpo, true);
  ctx.strokeStyle = "#4a1712"; ctx.lineWidth = 4; ctx.stroke();
  ctx.strokeStyle = alpha("#4a1712", 0.5); ctx.lineWidth = 3;
  for (let r = 0; r < 5; r++) {
    const yy = y - h + 22 + r * 26;
    ctx.beginPath(); ctx.moveTo(x - w / 2, yy); ctx.lineTo(x + w / 2, yy); ctx.stroke();
    for (let cIdx = 0; cIdx < 3; cIdx++) {
      const cx = x - w / 2 + 18 + cIdx * 34 + (r % 2) * 17;
      ctx.beginPath(); ctx.moveTo(cx, yy); ctx.lineTo(cx, yy + 26); ctx.stroke();
    }
  }
  // topo
  const topo: P2[] = [[x - w / 2 - 16, y - h - 26], [x + w / 2 + 16, y - h - 26], [x + w / 2 + 16, y - h + 6], [x - w / 2 - 16, y - h + 6]];
  pintado(ctx, topo, "#8a2f24", "#5c1d16", [-0.4, -0.9]);
  suave(ctx, topo, true);
  ctx.strokeStyle = "#4a1712"; ctx.lineWidth = 4; ctx.stroke();
  const sno: P2[] = [[x - w / 2 - 22, y - h - 26], [x - w / 2 - 4, y - h - 56], [x + w / 2 + 10, y - h - 40], [x + w / 2 + 24, y - h - 22], [x + w / 2 + 8, y - h - 14], [x - w / 2 - 8, y - h - 12]];
  pintado(ctx, sno, "#ffffff", "#cfdcee", [0, -1]);
  suave(ctx, sno, true);
  ctx.strokeStyle = alpha("#a7b8ce", 0.9); ctx.lineWidth = 3.5; ctx.stroke();
}

/** árvore de natal grande + presentes */
export function arvoreGrande(ctx: C2D, x: number, y: number, s: number, t: number, aceso = 1) {
  // presentes na base
  presentinho(ctx, x - s * 0.42, y - s * 0.03, s * 0.13, 5, -0.1, "#c9433f");
  presentinho(ctx, x - s * 0.14, y - s * 0.02, s * 0.1, 5, 0.14, "#2f9e5e");
  presentinho(ctx, x + s * 0.18, y - s * 0.03, s * 0.115, 5, -0.08, "#3a6fd1");
  pinheiro(ctx, x, y, s, { enfeites: 22, t, aceso });
  // estrela grande no topo
  const ty = y - s * 0.12 - 3 * s * 0.2 - s * 0.34;
  brilho(ctx, x, ty, s * 0.42, "#ffe6a1", 0.5 * aceso);
  estrela(ctx, x, ty, s * 0.16, alpha("#fff3c4", 0.98), t * 0.4);
  estrela(ctx, x, ty, s * 0.1, "#ffffff", -t * 0.6);
}

/** texto com contorno (fonte genérica, funciona no Node e no navegador) */
export function textoForte(
  ctx: C2D, txt: string, x: number, y: number, tam: number, cor: string, contorno = "#3d2521",
  grossura = 0.22, align: CanvasTextAlign = "center"
) {
  ctx.save();
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.font = `900 ${tam}px "DejaVu Sans", "Trebuchet MS", Verdana, sans-serif`;
  ctx.lineJoin = "round";
  ctx.lineWidth = tam * grossura;
  ctx.strokeStyle = contorno;
  ctx.strokeText(txt, x, y);
  ctx.fillStyle = cor;
  ctx.fillText(txt, x, y);
  ctx.restore();
}

// ------------------------------------------------------------------ elenco / poses
export function noel(ctx: C2D, x: number, y: number, altura: number, o: NoelOpts) {
  desenharNoel(ctx, x, y, altura, o);
}

/** sombra suave no chão */
export function sombraChao(ctx: C2D, x: number, y: number, w: number, h = 34) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, w);
  g.addColorStop(0, "rgba(10,16,30,0.45)");
  g.addColorStop(1, "rgba(10,16,30,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(x, y, w, h, 0, 0, TAU);
  ctx.fill();
}
