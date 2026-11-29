/**
 * Papai Noel v2 — layout "Layout de Natal do Papai Noel"
 * Estilo: cartoon 3D macio, volumes com gradiente, acabamento festivo.
 * Espaço local: altura 1000, pés em y=1000.
 */
import {
  C2D, P2, TAU, alpha, clamp, lerp, mixC, pintado, shade, suave, elipse, traco, brilho, forma, rad,
} from "../../natal/engine/util";

export const COR2 = {
  vermelho: "#d3242c",
  vermelhoEsc: "#8f1118",
  vermelhoClaro: "#f04a4a",
  branco: "#fdfaf4",
  brancoSombra: "#d9dbe4",
  pele: "#f7c9a6",
  peleSombra: "#e0a179",
  peleRubor: "#ef8a76",
  preto: "#241f20",
  pretoClaro: "#3b3436",
  bota: "#2a2426",
  dourado: "#f3bb43",
  douradoEsc: "#b8832a",
  luva: "#cf2028",
  barba: "#fbf8f2",
  barbaSombra: "#d5d8e2",
  lente: "#bfe0ef",
  tinta: "#3a2320",
};

export interface Noel2Opts {
  t?: number;
  expr?: "feliz" | "surpresa" | "piscando" | "triste";
  vista?: "frente" | "3q" | "lado" | "costas";
  perfil?: number;
  bracoE?: number; anteE?: number;
  bracoD?: number; anteD?: number;
  abreE?: number; abreD?: number;
  polegar?: number;
  saco?: number;
  seguraSaco?: boolean;
  passo?: number;
  pulo?: number;
  inclina?: number;
  ajoelhado?: number;
  boca?: number;
  olhar?: number;
  piscada?: number;
  headTilt?: number;
  respira?: number;
  semDetalhes?: boolean;
  cor?: string;
}

const G2 = {
  headY: 265,
  headR: 146,
  ombroY: 442,
  ombroX: 198,
  cintoY: 672,
  cintoH: 96,
  quadrilY: 800,
  meiaLarg: 258,
  pe: 232,
};

const sombraSuave = (ctx: C2D, blur: number, dy: number, cor = "rgba(20,10,12,0.30)") => {
  ctx.shadowColor = cor;
  ctx.shadowBlur = blur;
  ctx.shadowOffsetY = dy;
};
const semSombra = (ctx: C2D) => {
  ctx.shadowColor = "transparent";
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
};

/** volume: preenche o caminho atual com gradiente radial suave (luz no alto-esquerda) */
function volume(ctx: C2D, base: string, x: number, y: number, r: number, luz = 0.34, sombra = 0.3) {
  const g = ctx.createRadialGradient(x, y, r * 0.06, x, y, r);
  g.addColorStop(0, mixC(base, "#ffffff", luz));
  g.addColorStop(0.55, base);
  g.addColorStop(1, mixC(base, "#150c10", sombra));
  ctx.fillStyle = g;
  ctx.fill();
}

function blob(ctx: C2D, cx: number, cy: number, rx: number, ry: number, n = 18, mex = 0.04) {
  const pts: P2[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    const k = 1 + Math.sin(a * 3 + cx) * mex + Math.cos(a * 5 + cy) * mex * 0.6;
    pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
  }
  suave(ctx, pts, true);
  return pts;
}

/** tubo com volume (membro grosso, ponta arredondada) */
function tubo(ctx: C2D, pts: P2[], w: number, cor: string, contorno = true) {
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (contorno) {
    ctx.strokeStyle = alpha(COR2.tinta, 0.9);
    ctx.lineWidth = w + Math.max(4, w * 0.10);
    suave(ctx, pts, false);
    ctx.stroke();
  }
  ctx.strokeStyle = cor;
  ctx.lineWidth = w;
  suave(ctx, pts, false);
  ctx.stroke();
  // brilho
  const off: P2[] = pts.map(([x, y]) => [x - w * 0.16, y - w * 0.2]);
  ctx.strokeStyle = alpha(mixC(cor, "#ffffff", 0.34), 0.85);
  ctx.lineWidth = w * 0.42;
  suave(ctx, off, false);
  ctx.stroke();
  // sombra inferior
  const off2: P2[] = pts.map(([x, y]) => [x + w * 0.14, y + w * 0.2]);
  ctx.strokeStyle = alpha(mixC(cor, "#1a0d10", 0.35), 0.5);
  ctx.lineWidth = w * 0.22;
  suave(ctx, off2, false);
  ctx.stroke();
}

/** faixa de pelo: borda ondulada estilo "nuvem" */
function pelo(ctx: C2D, pts: P2[], cor = COR2.branco, ink = 5) {
  ctx.beginPath();
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const p = pts[i], q = pts[(i + 1) % n];
    if (i === 0) ctx.moveTo(p[0], p[1]);
    const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
    const curv = 0.18;
    const cx = mx + (p[1] - q[1]) * curv, cy = my + (q[0] - p[0]) * curv;
    ctx.quadraticCurveTo(cx, cy, q[0], q[1]);
  }
  ctx.closePath();
  volume(ctx, cor, pts[0][0], pts[0][1] - 40, 240, 0.4, 0.26);
  if (ink > 0) {
    ctx.strokeStyle = alpha(COR2.tinta, 0.55);
    ctx.lineWidth = ink;
    ctx.stroke();
  }
}

/* ---------------------------------- pernas --------------------------------- */
function bota(ctx: C2D, x: number, y: number, s: number, esc = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(esc, esc);
  // sola
  ctx.beginPath();
  ctx.ellipse(s * 12, -8, 96, 30, 0, 0, TAU);
  ctx.fillStyle = "#191416";
  ctx.fill();
  // botina
  ctx.beginPath();
  const pts: P2[] = [
    [-84, -78], [-40, -104], [40, -102], [86, -78], [104, -44], [100, -16],
    [46, 2], [-56, 2], [-96, -20], [-92, -54],
  ];
  suave(ctx, pts, true);
  volume(ctx, COR2.bota, -20, -70, 150, 0.22, 0.34);
  ctx.strokeStyle = alpha(COR2.tinta, 0.65);
  ctx.lineWidth = 5;
  ctx.stroke();
  // bico
  elipse(ctx, s * 74, -40, 34, 30, mixC(COR2.bota, "#000000", 0.15), 0);
  // fivela dourada
  ctx.save();
  ctx.translate(-6, -58);
  ctx.rotate(-0.04);
  ctx.fillStyle = COR2.dourado;
  ctx.strokeStyle = COR2.douradoEsc;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(-24, -18, 48, 36, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = alpha("#2a1c0c", 0.55);
  ctx.beginPath();
  ctx.roundRect(-15, -10, 30, 20, 5);
  ctx.fill();
  ctx.restore();
  // brilho
  elipse(ctx, -30, -84, 40, 12, alpha("#ffffff", 0.2), 0, -0.2);
  ctx.restore();
}

function perna(ctx: C2D, s: number, o: { passo: number; ajoelhado: number; cor: string }) {
  const { passo, ajoelhado } = o;
  const vm = o.cor;
  const fy = 1000;
  const x0 = s * 112;
  const x1 = x0 + s * 10 + passo * s * 24;
  const x2 = x0 + s * 14 + passo * s * 36;
  if (ajoelhado > 0.02 && s === -1) {
    tubo(ctx, [[x0 * 0.92, 760], [x0 * 1.04, 930], [x0 * 1.0 + 8, fy - 70]], 172, vm);
    bota(ctx, x0 + 12, fy, s, 1.06);
    return;
  }
  tubo(ctx, [[x0, 760], [lerp(x0, x1, 0.5), 830], [x1, 892 - (ajoelhado ? 0 : 0)]], 186, vm);
  // cano de pelo da bota
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(x2, fy - 118, 100, 44, 0, 0, TAU);
  volume(ctx, COR2.branco, x2 - 18, fy - 140, 126, 0.5, 0.18);
  ctx.strokeStyle = alpha(COR2.tinta, 0.42);
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();
  bota(ctx, x2, fy, s, 1.06);
}

/* --------------------------------- tronco ---------------------------------- */
function tronco(ctx: C2D, ml: number, cor: string) {
  const topo = 372, baixo = 792;
  ctx.save();
  sombraSuave(ctx, 26, 14);
  const pts: P2[] = [
    [-ml * 0.52, topo - 10], [-ml * 0.9, topo + 46], [-ml * 1.0, topo + 150],
    [-ml * 0.98, 590], [-ml * 0.94, baixo - 80], [-ml * 0.66, baixo - 16],
    [0, baixo + 6], [ml * 0.66, baixo - 16], [ml * 0.94, baixo - 80],
    [ml * 0.98, 590], [ml * 1.0, topo + 150], [ml * 0.9, topo + 46], [ml * 0.52, topo - 10],
  ];
  suave(ctx, pts, true);
  semSombra(ctx);
  const g = ctx.createRadialGradient(-ml * 0.34, topo + 90, 40, 0, 620, ml * 1.7);
  g.addColorStop(0, mixC(cor, "#ffffff", 0.3));
  g.addColorStop(0.45, cor);
  g.addColorStop(1, mixC(cor, "#4a0508", 0.42));
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = alpha(COR2.tinta, 0.5);
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.restore();
  return { pts, topo, baixo };
}

function cinto(ctx: C2D, ml: number) {
  const y = G2.cintoY;
  ctx.save();
  const pts: P2[] = [
    [-ml * 1.01, y - 6], [0, y + 8], [ml * 1.01, y - 6],
    [ml * 1.0, y + G2.cintoH], [0, y + G2.cintoH + 14], [-ml * 1.0, y + G2.cintoH],
  ];
  suave(ctx, pts, true);
  const g = ctx.createLinearGradient(0, y, 0, y + G2.cintoH + 10);
  g.addColorStop(0, "#3b3436");
  g.addColorStop(0.4, COR2.preto);
  g.addColorStop(1, "#151112");
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = alpha(COR2.tinta, 0.6);
  ctx.lineWidth = 5;
  ctx.stroke();
  // fivela
  const bx = 0, by = y + G2.cintoH * 0.48;
  ctx.save();
  ctx.translate(bx, by);
  ctx.shadowColor = "rgba(0,0,0,.45)";
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 5;
  const ouro = ctx.createLinearGradient(-50, -40, 50, 40);
  ouro.addColorStop(0, "#ffe08a");
  ouro.addColorStop(0.45, COR2.dourado);
  ouro.addColorStop(1, COR2.douradoEsc);
  ctx.fillStyle = ouro;
  ctx.strokeStyle = "#8a5c14";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(-62, -44, 124, 88, 18);
  ctx.fill();
  ctx.stroke();
  semSombra(ctx);
  ctx.fillStyle = "rgba(40,26,8,.62)";
  ctx.beginPath();
  ctx.roundRect(-40, -26, 80, 52, 10);
  ctx.fill();
  // pino
  ctx.strokeStyle = "#ffe9a8";
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(-40, 0);
  ctx.lineTo(38, 0);
  ctx.stroke();
  ctx.restore();
  ctx.restore();
}

/* ---------------------------------- cabeça --------------------------------- */
function olho(ctx: C2D, x: number, y: number, r: number, expr: string, olhar: number, piscada: number) {
  const fechado = piscada > 0.5 || expr === "piscando";
  if (fechado) {
    ctx.strokeStyle = COR2.tinta;
    ctx.lineWidth = r * 0.3;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(x, y + r * 0.16, r * 0.78, rad(200), rad(340));
    ctx.stroke();
    return;
  }
  const aberto = expr === "surpresa" ? 1.24 : 1;
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(x, y, r * 0.92, r * 1.03 * aberto, 0, 0, TAU);
  ctx.fillStyle = "#fdfbf6";
  ctx.fill();
  ctx.strokeStyle = alpha(COR2.tinta, 0.35);
  ctx.lineWidth = r * 0.14;
  ctx.stroke();
  ctx.clip();
  const px = x + olhar * r * 0.24, py = y + (expr === "triste" ? r * 0.14 : 0);
  ctx.beginPath();
  ctx.arc(px, py, r * 0.62 * (expr === "surpresa" ? 0.82 : 1), 0, TAU);
  const iris = ctx.createRadialGradient(px - r * 0.2, py - r * 0.24, r * 0.06, px, py, r * 0.66);
  iris.addColorStop(0, "#7a6350");
  iris.addColorStop(0.55, "#3d2a1b");
  iris.addColorStop(1, "#17100b");
  ctx.fillStyle = iris;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(px, py, r * 0.3, 0, TAU);
  ctx.fillStyle = "#15100d";
  ctx.fill();
  elipse(ctx, px - r * 0.26, py - r * 0.34, r * 0.22, r * 0.19, alpha("#ffffff", 0.95));
  elipse(ctx, px + r * 0.24, py + r * 0.3, r * 0.1, r * 0.09, alpha("#ffffff", 0.5));
  ctx.restore();
}

function sobrancelha(ctx: C2D, x: number, y: number, w: number, lado: number, expr: string) {
  const lift = expr === "surpresa" ? -16 : expr === "triste" ? -2 : 0;
  const tilt = expr === "triste" ? -0.26 * lado : expr === "surpresa" ? 0.1 * lado : 0.03 * lado;
  ctx.save();
  ctx.translate(x, y + lift);
  ctx.rotate(tilt);
  // tufo fofo (não um traço fino)
  const pts: P2[] = [[-w * 0.5, 8], [-w * 0.18, -6], [w * 0.18, -7], [w * 0.5, 6], [w * 0.1, 10], [-w * 0.22, 12]];
  suave(ctx, pts, true);
  const g = ctx.createLinearGradient(0, -10, 0, 12);
  g.addColorStop(0, "#ffffff");
  g.addColorStop(1, COR2.barbaSombra);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = alpha(COR2.tinta, 0.16);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
}

/** cabeça de perfil, mirando para a direita (dir = 1) */
function cabecaPerfil(
  ctx: C2D,
  o: { expr: string; boca: number; olhar: number; piscada: number; t: number; cor: string; dir: number },
) {
  const R = G2.headR * 0.9;
  const cx = 0, cy = R * 0.02;
  ctx.save();
  ctx.scale(o.dir, 1);

  // (o pescoço é escondido pela gola de pelo do tronco)

  // ---- barba lateral (atrás do rosto, volume grande)
  ctx.save();
  sombraSuave(ctx, 16, 8);
  const barba: P2[] = [
    [-R * 0.5, -R * 0.1], [-R * 0.4, R * 0.62], [-R * 0.12, R * 1.06], [R * 0.3, R * 1.12],
    [R * 0.62, R * 0.98], [R * 0.66, R * 0.56], [R * 0.5, R * 0.42], [-R * 0.1, R * 0.38], [-R * 0.5, R * 0.24],
  ];
  suave(ctx, barba, true);
  semSombra(ctx);
  const gb = ctx.createLinearGradient(-R * 0.5, R * 0.2, R * 0.5, R * 1.0);
  gb.addColorStop(0, "#ffffff");
  gb.addColorStop(0.5, COR2.barba);
  gb.addColorStop(1, COR2.barbaSombra);
  ctx.fillStyle = gb;
  ctx.fill();
  ctx.strokeStyle = alpha(COR2.tinta, 0.24);
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();

  // ---- crânio + face de perfil (testa → nariz → lábio → queixo)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-R * 0.18, -R * 0.9);
  ctx.bezierCurveTo(R * 0.36, -R * 0.98, R * 0.72, -R * 0.62, R * 0.62, -R * 0.18);
  // nariz
  ctx.bezierCurveTo(R * 0.68, -R * 0.06, R * 0.96, R * 0.02, R * 0.9, R * 0.12);
  ctx.bezierCurveTo(R * 0.86, R * 0.2, R * 0.66, R * 0.18, R * 0.6, R * 0.24);
  // lábio superior e queixo
  ctx.bezierCurveTo(R * 0.62, R * 0.4, R * 0.5, R * 0.52, R * 0.34, R * 0.54);
  ctx.bezierCurveTo(R * 0.2, R * 0.56, R * 0.1, R * 0.46, R * 0.02, R * 0.4);
  // nuca
  ctx.bezierCurveTo(-R * 0.3, R * 0.34, -R * 0.5, R * 0.06, -R * 0.46, -R * 0.44);
  ctx.bezierCurveTo(-R * 0.44, -R * 0.72, -R * 0.34, -R * 0.86, -R * 0.18, -R * 0.9);
  ctx.closePath();
  const gf = ctx.createLinearGradient(-R * 0.3, -R * 0.6, R * 0.8, R * 0.4);
  gf.addColorStop(0, "#ffdcc0");
  gf.addColorStop(0.55, COR2.pele);
  gf.addColorStop(1, COR2.peleSombra);
  ctx.fillStyle = gf;
  ctx.fill();
  ctx.strokeStyle = alpha(COR2.tinta, 0.22);
  ctx.lineWidth = 3;
  ctx.stroke();
  // orelha
  ctx.save();
  ctx.translate(-R * 0.1, R * 0.02);
  ctx.beginPath();
  ctx.ellipse(0, 0, R * 0.115, R * 0.155, -0.15, 0, TAU);
  ctx.fillStyle = COR2.pele;
  ctx.fill();
  ctx.strokeStyle = alpha(COR2.tinta, 0.26);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(R * 0.01, 0, R * 0.052, -1.1, 1.7);
  ctx.stroke();
  ctx.restore();
  // rubor na bochecha
  elipse(ctx, R * 0.34, R * 0.16, 20, 13, alpha(COR2.peleRubor, 0.3));
  ctx.restore();

  // ---- olho
  const ey = -R * 0.14;
  if (o.piscada > 0.5 || o.expr === "piscando") {
    ctx.strokeStyle = COR2.tinta;
    ctx.lineWidth = R * 0.045;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(R * 0.3, ey + R * 0.03, R * 0.09, rad(200), rad(340));
    ctx.stroke();
  } else {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(R * 0.3, ey, R * 0.095, R * 0.11, 0, 0, TAU);
    ctx.fillStyle = "#fdfbf6";
    ctx.fill();
    ctx.strokeStyle = alpha(COR2.tinta, 0.3);
    ctx.lineWidth = R * 0.018;
    ctx.stroke();
    ctx.clip();
    const px = R * (0.34 + o.olhar * 0.04);
    ctx.beginPath();
    ctx.arc(px, ey + (o.expr === "triste" ? R * 0.025 : 0), R * 0.065, 0, TAU);
    ctx.fillStyle = "#3a2a1d";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px, ey + (o.expr === "triste" ? R * 0.025 : 0), R * 0.032, 0, TAU);
    ctx.fillStyle = "#120d0a";
    ctx.fill();
    elipse(ctx, px - R * 0.022, ey - R * 0.03, R * 0.022, R * 0.02, alpha("#ffffff", 0.95));
    ctx.restore();
  }
  // sobrancelha acima dos óculos
  sobrancelha(ctx, R * 0.28, ey - R * 0.3, R * 0.26, 1, o.expr);

  // ---- bigode de perfil (tufo curto para a frente)
  ctx.save();
  ctx.translate(R * 0.46, R * 0.3);
  const pts: P2[] = [[-R * 0.16, -R * 0.02], [R * 0.02, -R * 0.16], [R * 0.22, -R * 0.1], [R * 0.26, R * 0.06], [R * 0.1, R * 0.14], [-R * 0.08, R * 0.1]];
  suave(ctx, pts, true);
  const gm = ctx.createLinearGradient(0, -R * 0.16, 0, R * 0.14);
  gm.addColorStop(0, "#ffffff");
  gm.addColorStop(1, COR2.barbaSombra);
  ctx.fillStyle = gm;
  ctx.fill();
  ctx.strokeStyle = alpha(COR2.tinta, 0.2);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();

  // ---- boca
  const ab = Math.max(o.boca, o.expr === "surpresa" ? 0.8 : 0);
  ctx.save();
  ctx.translate(R * 0.5, R * 0.42);
  if (ab > 0.1) {
    ctx.beginPath();
    ctx.ellipse(0, 0, R * 0.08, R * 0.04 + ab * R * 0.08, 0, 0, TAU);
    ctx.fillStyle = "#5d1a1c";
    ctx.fill();
  } else if (o.expr === "triste") {
    ctx.strokeStyle = "#8a4a3c";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(0, R * 0.04, R * 0.07, rad(200), rad(340));
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.ellipse(0, 0, R * 0.075, R * 0.04, 0, 0, Math.PI);
    ctx.fillStyle = "#6d2226";
    ctx.fill();
  }
  ctx.restore();

  // ---- óculos de perfil: aro + haste até a orelha
  ctx.save();
  ctx.lineWidth = 8;
  ctx.strokeStyle = "#e5b352";
  ctx.beginPath();
  ctx.ellipse(R * 0.3, ey, R * 0.155, R * 0.18, 0, 0, TAU);
  ctx.fillStyle = alpha(COR2.lente, 0.22);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = "#c99135";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(R * 0.15, ey - R * 0.04);
  ctx.lineTo(-R * 0.04, ey - R * 0.12);
  ctx.stroke();
  ctx.strokeStyle = alpha("#ffffff", 0.65);
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(R * 0.28, ey - R * 0.03, R * 0.11, rad(200), rad(262));
  ctx.stroke();
  ctx.restore();

  // ---- touca de perfil (aba e ponta caída para trás)
  ctx.save();
  sombraSuave(ctx, 14, 7);
  ctx.beginPath();
  ctx.moveTo(-R * 0.66, -R * 0.44);
  ctx.bezierCurveTo(-R * 0.52, -R * 1.22, R * 0.32, -R * 1.24, R * 0.64, -R * 0.6);
  ctx.bezierCurveTo(R * 0.42, -R * 0.86, -R * 0.24, -R * 0.84, -R * 0.66, -R * 0.44);
  ctx.closePath();
  const gh = ctx.createLinearGradient(-R * 0.4, -R * 1.0, R * 0.5, -R * 0.5);
  gh.addColorStop(0, mixC(o.cor, "#ffffff", 0.3));
  gh.addColorStop(0.55, o.cor);
  gh.addColorStop(1, mixC(o.cor, "#4a0508", 0.4));
  ctx.fillStyle = gh;
  ctx.fill();
  semSombra(ctx);
  ctx.strokeStyle = alpha(COR2.tinta, 0.3);
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();

  // pompom caindo atrás
  ctx.save();
  sombraSuave(ctx, 12, 6);
  ctx.beginPath();
  ctx.arc(-R * 0.68, -R * 0.34, R * 0.2, 0, TAU);
  const gp = ctx.createRadialGradient(-R * 0.74, -R * 0.42, 3, -R * 0.68, -R * 0.34, R * 0.22);
  gp.addColorStop(0, "#ffffff");
  gp.addColorStop(1, COR2.brancoSombra);
  ctx.fillStyle = gp;
  ctx.fill();
  semSombra(ctx);
  ctx.strokeStyle = alpha(COR2.tinta, 0.24);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();

  // barra de pelo da touca
  const bf: P2[] = [
    [-R * 0.7, -R * 0.4], [-R * 0.22, -R * 0.66], [R * 0.3, -R * 0.68], [R * 0.68, -R * 0.42],
    [R * 0.62, -R * 0.26], [R * 0.1, -R * 0.44], [-R * 0.36, -R * 0.4], [-R * 0.68, -R * 0.24],
  ];
  ctx.save();
  sombraSuave(ctx, 10, 5);
  pelo(ctx, bf, COR2.branco, 4);
  semSombra(ctx);
  ctx.restore();

  ctx.restore(); // dir
}

/** cabeça completa (frente / 3q / lado / costas) */
export function cabecaNoel(
  ctx: C2D,
  o: { expr: string; vista: string; perfil: number; boca: number; olhar: number; piscada: number; t: number; cor: string },
) {
  const R = G2.headR;
  const costas = o.vista === "costas";
  const lado = o.vista === "lado";
  const pf = costas ? 0 : o.perfil;

  // pescoço
  ctx.save();
  elipse(ctx, 0, R * 0.86, R * 0.34, R * 0.3, COR2.peleSombra);
  ctx.restore();

  // barba: começa abaixo do bigode e desce em volume (não cobre boca/nariz)
  const barbaY = R * 0.52;
  ctx.save();
  sombraSuave(ctx, 18, 8);
  const barba: P2[] = [[-R * 0.82 + pf * R * 0.14, barbaY]];
  const nb = 20;
  for (let i = 0; i <= nb; i++) {
    const u = i / nb;
    const a = Math.PI * 0.06 + u * Math.PI * 0.88;
    const rx = R * 1.06 * (1 + 0.05 * Math.sin(i * 1.9));
    const ry = R * 1.14 * (1 + 0.07 * Math.cos(i * 2.3));
    barba.push([Math.cos(a) * -rx + pf * R * 0.14, barbaY + Math.sin(a) * ry * 1.02]);
  }
  barba.push([R * 0.9 + pf * R * 0.14, barbaY - R * 0.06]);
  // topo da barba acompanha as bochechas
  barba.push([R * 0.8 + pf * R * 0.1, barbaY - R * 0.26]);
  barba.push([R * 0.3 + pf * R * 0.1, barbaY - R * 0.12]);
  barba.push([0, barbaY - R * 0.2]);
  barba.push([-R * 0.3 + pf * R * 0.1, barbaY - R * 0.12]);
  barba.push([-R * 0.8 + pf * R * 0.1, barbaY - R * 0.26]);
  suave(ctx, barba, true);
  semSombra(ctx);
  const gb = ctx.createLinearGradient(0, barbaY - R * 0.3, 0, barbaY + R * 1.25);
  gb.addColorStop(0, "#ffffff");
  gb.addColorStop(0.42, COR2.barba);
  gb.addColorStop(1, COR2.barbaSombra);
  ctx.fillStyle = gb;
  ctx.fill();
  ctx.strokeStyle = alpha(COR2.tinta, 0.24);
  ctx.lineWidth = 4;
  ctx.stroke();
  // mechas
  ctx.strokeStyle = alpha(COR2.barbaSombra, 0.75);
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  for (let i = 1; i < 7; i++) {
    const u = i / 7;
    const bx = -R * 0.7 + u * R * 1.4;
    ctx.beginPath();
    ctx.moveTo(bx, barbaY + R * 0.12);
    ctx.quadraticCurveTo(bx + R * 0.06, barbaY + R * 0.5, bx * 0.9, barbaY + R * 0.86);
    ctx.stroke();
  }
  ctx.restore();

  // rosto
  ctx.save();
  ctx.translate(pf * R * 0.1, 0);
  const fx = R * (0.78 - Math.abs(pf) * 0.06);
  const fy = R * 0.66;
  ctx.beginPath();
  ctx.ellipse(0, 0, fx, fy, 0, 0, TAU);
  const gf = ctx.createRadialGradient(-fx * 0.3, -fy * 0.35, 10, 0, 0, fx * 1.25);
  gf.addColorStop(0, "#ffdcc0");
  gf.addColorStop(0.6, COR2.pele);
  gf.addColorStop(1, COR2.peleSombra);
  ctx.fillStyle = gf;
  ctx.fill();
  ctx.strokeStyle = alpha(COR2.tinta, 0.25);
  ctx.lineWidth = 3;
  ctx.stroke();
  // rubor
  elipse(ctx, -fx * 0.62, fy * 0.2, 26, 17, alpha(COR2.peleRubor, 0.34));
  elipse(ctx, fx * 0.62, fy * 0.2, 26, 17, alpha(COR2.peleRubor, 0.34));
  ctx.restore();

  if (!costas) {
    const olhar = o.olhar;
    const ex = R * 0.34 * (1 - Math.abs(pf) * 0.45);
    const ey = -R * 0.05 + Math.sin(o.t * 0.9) * 1.4;
    const rr = R * 0.17 * (1 - Math.abs(pf) * 0.12);
    if (lado) {
      olho(ctx, pf * R * 0.16, ey, rr, o.expr, olhar, o.piscada);
      sobrancelha(ctx, pf * R * 0.16, ey - R * 0.33, R * 0.3, 1, o.expr);
    } else {
      olho(ctx, -ex + pf * R * 0.12, ey, rr, o.expr, olhar, o.piscada);
      olho(ctx, ex + pf * R * 0.12, ey, rr, o.expr, olhar, o.piscada);
      sobrancelha(ctx, -ex + pf * R * 0.12, ey - R * 0.32, R * 0.3, -1, o.expr);
      sobrancelha(ctx, ex + pf * R * 0.12, ey - R * 0.32, R * 0.3, 1, o.expr);
    }

    // nariz
    const nx = pf * R * 0.34, ny = R * 0.16;
    ctx.save();
    sombraSuave(ctx, 12, 6);
    ctx.beginPath();
    ctx.ellipse(nx, ny, R * 0.145, R * 0.125, 0, 0, TAU);
    const gn = ctx.createRadialGradient(nx - 10, ny - 12, 3, nx, ny, R * 0.2);
    gn.addColorStop(0, "#ffd0b4");
    gn.addColorStop(0.6, "#f0a184");
    gn.addColorStop(1, "#d97d63");
    ctx.fillStyle = gn;
    ctx.fill();
    semSombra(ctx);
    ctx.strokeStyle = alpha(COR2.tinta, 0.22);
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();

    // bigode (tufos grandes, cobrindo o lábio superior)
    const my = R * 0.4;
    for (const s2 of [-1, 1]) {
      ctx.save();
      ctx.translate(pf * R * 0.1 + s2 * R * 0.28, my);
      ctx.rotate(s2 * (0.1 - o.boca * 0.1));
      const pts: P2[] = [
        [-R * 0.3, 0], [-R * 0.16, -R * 0.26], [R * 0.12, -R * 0.24], [R * 0.4, -R * 0.06],
        [R * 0.34, R * 0.16], [R * 0.06, R * 0.24], [-R * 0.2, R * 0.2],
      ];
      suave(ctx, pts, true);
      const gm = ctx.createLinearGradient(0, -R * 0.26, 0, R * 0.26);
      gm.addColorStop(0, "#ffffff");
      gm.addColorStop(0.6, "#f4f3ef");
      gm.addColorStop(1, COR2.barbaSombra);
      ctx.fillStyle = gm;
      ctx.fill();
      ctx.strokeStyle = alpha(COR2.tinta, 0.22);
      ctx.lineWidth = 3;
      ctx.stroke();
      // mecha central
      ctx.strokeStyle = alpha(COR2.barbaSombra, 0.7);
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-R * 0.06, -R * 0.16);
      ctx.quadraticCurveTo(R * 0.1, 0, R * 0.24, R * 0.1);
      ctx.stroke();
      ctx.restore();
    }

    // boca
    const by = R * 0.62;
    ctx.save();
    ctx.translate(pf * R * 0.1, by);
    const ab = Math.max(o.boca, o.expr === "surpresa" ? 0.85 : 0);
    if (ab > 0.1) {
      ctx.beginPath();
      ctx.ellipse(0, 0, R * 0.15, R * 0.07 + ab * R * 0.12, 0, 0, TAU);
      ctx.fillStyle = "#5d1a1c";
      ctx.fill();
      ctx.strokeStyle = alpha(COR2.tinta, 0.35);
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, R * 0.055 + ab * R * 0.06, R * 0.085, R * 0.035 + ab * R * 0.035, 0, 0, TAU);
      ctx.fillStyle = "#d4626a";
      ctx.fill();
      // dentes
      ctx.fillStyle = "#fffdf7";
      ctx.beginPath();
      ctx.roundRect(-R * 0.11, -R * 0.055 - ab * R * 0.03, R * 0.22, R * 0.05, 4);
      ctx.fill();
    } else if (o.expr === "triste") {
      ctx.strokeStyle = "#8a4a3c";
      ctx.lineWidth = 4.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(0, R * 0.08, R * 0.13, rad(200), rad(340));
      ctx.stroke();
    } else {
      // sorriso com dentes
      ctx.beginPath();
      ctx.ellipse(0, 0, R * 0.15, R * 0.075, 0, 0, Math.PI);
      ctx.fillStyle = "#5d1a1c";
      ctx.fill();
      ctx.fillStyle = "#fffdf7";
      ctx.beginPath();
      ctx.roundRect(-R * 0.11, -R * 0.01, R * 0.22, R * 0.045, 3);
      ctx.fill();
      ctx.strokeStyle = alpha(COR2.tinta, 0.3);
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, R * 0.15, R * 0.075, 0, 0, Math.PI);
      ctx.stroke();
    }
    ctx.restore();

    // óculos
    const gy = -R * 0.05 + sinT(o.t) * 1.4;
    const gx = R * 0.34 * (1 - Math.abs(pf) * 0.5);
    const rx = R * 0.31, ry = R * 0.28;
    ctx.save();
    ctx.lineWidth = 9;
    ctx.strokeStyle = "#c99135";
    const lentes: P2[] = lado ? [[pf * R * 0.2, gy]] : [[-gx + pf * R * 0.1, gy], [gx + pf * R * 0.1, gy]];
    if (!lado) {
      ctx.beginPath();
      ctx.moveTo(lentes[0][0] + rx * 0.4, gy - ry * 0.35);
      ctx.quadraticCurveTo(pf * R * 0.1, gy - ry * 0.6, lentes[1][0] - rx * 0.4, gy - ry * 0.35);
      ctx.stroke();
    }
    for (const [lx, ly] of lentes) {
      ctx.beginPath();
      ctx.ellipse(lx, ly, rx, ry, 0, 0, TAU);
      ctx.fillStyle = alpha(COR2.lente, 0.28);
      ctx.fill();
      ctx.strokeStyle = "#e5b352";
      ctx.lineWidth = 8;
      ctx.stroke();
      ctx.strokeStyle = alpha("#ffffff", 0.75);
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(lx - rx * 0.25, ly - ry * 0.2, rx * 0.62, rad(200), rad(258));
      ctx.stroke();
      // haste
      ctx.strokeStyle = "#c99135";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(lx + (lado ? -rx : rx) * (lado ? 1 : 1) * (lx < 0 ? -1 : 1), ly - ry * 0.2);
      ctx.lineTo((lx < 0 ? -1 : 1) * R * 0.86, ly - ry * 0.5);
      ctx.stroke();
    }
    ctx.restore();
  }

  // touca
  const hatY = -R * 0.62;
  ctx.save();
  sombraSuave(ctx, 16, 8);
  // cone da touca
  ctx.beginPath();
  const tipX = pf * R * 0.5 + R * 0.36, tipY = hatY - R * 0.9;
  ctx.moveTo(-R * 0.86, hatY + R * 0.1);
  ctx.quadraticCurveTo(-R * 0.5, hatY - R * 0.72, tipX, tipY);
  ctx.quadraticCurveTo(R * 0.5, hatY - R * 0.5, R * 0.88, hatY + R * 0.1);
  ctx.closePath();
  const gh = ctx.createLinearGradient(-R * 0.6, hatY - R * 0.8, R * 0.5, hatY + R * 0.2);
  gh.addColorStop(0, mixC(o.cor, "#ffffff", 0.28));
  gh.addColorStop(0.5, o.cor);
  gh.addColorStop(1, mixC(o.cor, "#4a0508", 0.45));
  ctx.fillStyle = gh;
  ctx.fill();
  semSombra(ctx);
  ctx.strokeStyle = alpha(COR2.tinta, 0.35);
  ctx.lineWidth = 4;
  ctx.stroke();
  // pompom
  ctx.save();
  sombraSuave(ctx, 14, 6);
  ctx.beginPath();
  ctx.arc(tipX, tipY - 4, R * 0.24, 0, TAU);
  const gp = ctx.createRadialGradient(tipX - 14, tipY - 18, 4, tipX, tipY - 4, R * 0.26);
  gp.addColorStop(0, "#ffffff");
  gp.addColorStop(1, COR2.brancoSombra);
  ctx.fillStyle = gp;
  ctx.fill();
  semSombra(ctx);
  ctx.strokeStyle = alpha(COR2.tinta, 0.28);
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();
  ctx.restore();

  // barra de pelo da touca
  const bf: P2[] = [
    [-R * 0.95, hatY + R * 0.02], [-R * 0.4, hatY - R * 0.2], [R * 0.2, hatY - R * 0.16],
    [R * 0.92, hatY + R * 0.08], [R * 0.86, hatY + R * 0.42], [0, hatY + R * 0.52], [-R * 0.88, hatY + R * 0.42],
  ];
  ctx.save();
  sombraSuave(ctx, 12, 6);
  pelo(ctx, bf, COR2.branco, 4);
  semSombra(ctx);
  ctx.restore();
}

const sinT = (t: number) => Math.sin(t * 1.7);

/* ------------------------------- corpo inteiro ------------------------------ */
export function desenharNoel2(ctx: C2D, x: number, y: number, altura: number, o: Noel2Opts = {}) {
  const vistaEfetiva = o.vista ?? "frente";
  const perfilEfetivo = vistaEfetiva === "costas" ? 0 : (o.perfil ?? (vistaEfetiva === "3q" ? 0.5 : 0));
  const perfilAbs = Math.abs(perfilEfetivo);
  const costas = vistaEfetiva === "costas";
  const lado = perfilAbs > 0.72;
  const k = altura / 1000;
  const t = o.t ?? 0;
  const vista = o.vista ?? "frente";
  const cor = o.cor ?? COR2.vermelho;
  const expr = o.expr ?? "feliz";
  const perfil = vista === "costas" ? 0 : (o.perfil ?? (vista === "3q" ? 0.5 : 0));
  const resp = (o.respira ?? 0) * 7;
  const ajoelhado = o.ajoelhado ?? 0;
  const saco = o.saco ?? 0;

  ctx.save();
  ctx.translate(x, y - altura);
  ctx.scale(k, k);
  if (o.pulo) ctx.translate(0, -o.pulo * 980);
  if (o.inclina) {
    ctx.translate(0, 960);
    ctx.rotate(rad(o.inclina));
    ctx.translate(0, -960);
  }

  const ml = G2.meiaLarg + resp * 0.5;

  // sombra no chão
  ctx.save();
  ctx.globalAlpha = 0.22;
  elipse(ctx, 0, 1004, ml * 0.86, 30, "#0b1320");
  ctx.restore();

  // saco nas costas
  if (saco > 0.01) sacoDePresentes(ctx, saco, cor);

  // pernas (de perfil, a de trás fica levemente oculta)
  perna(ctx, -1, { passo: o.passo ?? 0, ajoelhado, cor });
  if (!lado) perna(ctx, 1, { passo: o.passo ?? 0, ajoelhado, cor });
  else perna(ctx, 1, { passo: (o.passo ?? 0) + 0.22, ajoelhado, cor });

  // braços: pontos
  const ombroY = G2.ombroY - ajoelhado * 90;
  const ombroX = G2.ombroX;
  const braco = (s: number, ang: number, ante: number) => {
    const a1 = rad(ang), a2 = rad(ang + ante);
    const E: P2 = [s * ombroX + s * Math.sin(a1) * 140, ombroY + Math.cos(a1) * 140];
    const M: P2 = [E[0] + s * Math.sin(a2) * 132, E[1] + Math.cos(a2) * 132];
    return { E, M, a2 };
  };
  const pE = braco(-1, o.bracoE ?? 22, o.anteE ?? 12);
  const pD = braco(1, o.bracoD ?? 22, o.anteD ?? 12);

  // braços atrás do tronco
  for (const [s, P, abre, pol] of [[-1, pE, o.abreE ?? 0.25, 0], [1, pD, o.abreD ?? 0.25, o.polegar ?? 0]] as [number, any, number, number][]) {
    if (s === -1 && saco > 0.01 && !o.seguraSaco) continue;
    if (lado && s === 1) continue;
    const ombro: P2 = [s * ombroX, ombroY];
    tubo(ctx, [[s * 96, ombroY + 26], [lerp(ombro[0], P.E[0], 0.5), lerp(ombro[1], P.E[1], 0.5)], P.E, P.M], 152, cor);
    // punho de pelo
    const dir = Math.atan2(P.M[1] - P.E[1], P.M[0] - P.E[0]);
    ctx.save();
    ctx.translate(P.M[0], P.M[1]);
    ctx.rotate(dir);
    ctx.beginPath();
    ctx.ellipse(0, 0, 58, 50, 0, 0, TAU);
    volume(ctx, COR2.branco, -8, -12, 70, 0.5, 0.2);
    ctx.strokeStyle = alpha(COR2.tinta, 0.45);
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
  }

  // tronco
  const { baixo } = tronco(ctx, ml, cor);

  // barra de pelo da cintura
  const by = baixo - 6;
  const barra: P2[] = [
    [-ml * 0.9, by - 18], [-ml * 0.46, by - 2], [0, by + 6], [ml * 0.46, by - 2], [ml * 0.9, by - 18],
    [ml * 0.84, by + 26], [0, by + 46], [-ml * 0.84, by + 26],
  ];
  ctx.save();
  sombraSuave(ctx, 14, 6);
  pelo(ctx, barra, COR2.branco, 4);
  semSombra(ctx);
  ctx.restore();

  // gola de pelo sob o queixo
  if (vista !== "costas") {
    const gy2 = 352;
    const gola: P2[] = [
      [perfil * 14 - 96, gy2 + 10], [perfil * 14 - 40, gy2 - 18], [perfil * 14 + 40, gy2 - 18],
      [perfil * 14 + 96, gy2 + 10], [perfil * 14 + 84, gy2 + 92], [0, gy2 + 128], [perfil * 14 - 84, gy2 + 92],
    ];
    ctx.save();
    sombraSuave(ctx, 12, 5);
    pelo(ctx, gola, COR2.branco, 4);
    semSombra(ctx);
    ctx.restore();
  } else {
    // costura das costas
    ctx.save();
    ctx.strokeStyle = alpha(mixC(cor, "#000000", 0.35), 0.6);
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 400);
    ctx.lineTo(0, 800);
    ctx.stroke();
    ctx.restore();
  }

  cinto(ctx, ml);

  // cabeça
  ctx.save();
  ctx.translate(0, G2.headY - ajoelhado * 90);
  ctx.rotate(rad(o.headTilt ?? 0));
  if (Math.abs(perfil) > 0.72) {
    cabecaPerfil(ctx, { expr, boca: o.boca ?? 0, olhar: o.olhar ?? 0, piscada: o.piscada ?? 0, t, cor, dir: perfil > 0 ? 1 : -1 });
  } else {
    cabecaNoel(ctx, {
      expr, vista, perfil, boca: o.boca ?? 0, olhar: o.olhar ?? 0,
      piscada: o.piscada ?? 0, t, cor,
    });
  }
  ctx.restore();

  // luvas na frente
  for (const [s, P, abre, pol] of [[-1, pE, o.abreE ?? 0.25, 0], [1, pD, o.abreD ?? 0.25, o.polegar ?? 0]] as [number, any, number, number][]) {
    if (s === -1 && saco > 0.01 && !o.seguraSaco) continue;
    if (lado && s === 1) continue;
    luva(ctx, P.M[0], P.M[1], 132, s, P.a2, abre, pol);
  }

  ctx.restore();
}

/** luva vermelha com punho branco */
function luva(ctx: C2D, x: number, y: number, tam: number, s: number, ang: number, abre: number, polegar: number) {
  const dir = Math.atan2(Math.cos(ang) * s * 0 + Math.cos(ang), Math.sin(ang) * s);
  ctx.save();
  ctx.translate(x + Math.sin(ang) * s * tam * 0.42, y + Math.cos(ang) * tam * 0.42);
  ctx.rotate(ang * s * 0.9);
  sombraSuave(ctx, 12, 6);
  const pts: P2[] = [];
  const rr = tam * 0.42;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU;
    const w = i < 8 ? 1 : 1 + abre * 0.1;
    pts.push([Math.cos(a) * rr * w, Math.sin(a) * rr * 0.92]);
  }
  suave(ctx, pts, true);
  volume(ctx, COR2.luva, -rr * 0.3, -rr * 0.4, rr * 1.5, 0.3, 0.35);
  semSombra(ctx);
  ctx.strokeStyle = alpha(COR2.tinta, 0.5);
  ctx.lineWidth = 4;
  ctx.stroke();
  // polegar
  ctx.save();
  ctx.rotate(-0.5 + polegar * 0.25);
  ctx.beginPath();
  ctx.ellipse(-rr * 0.72, rr * 0.34, rr * 0.42, rr * 0.3, -0.4, 0, TAU);
  volume(ctx, COR2.luva, -rr, 0, rr, 0.28, 0.3);
  ctx.strokeStyle = alpha(COR2.tinta, 0.45);
  ctx.lineWidth = 3.5;
  ctx.stroke();
  ctx.restore();
  ctx.restore();
}

function sacoDePresentes(ctx: C2D, k: number, cor: string) {
  ctx.save();
  const w = 300 * k, h = 340 * k;
  ctx.translate(-340 - 40 * k, 760 - h * 0.5);
  sombraSuave(ctx, 25, 14);
  ctx.beginPath();
  ctx.moveTo(-w * 0.34, -h * 0.5);
  ctx.bezierCurveTo(-w * 0.62, -h * 0.1, -w * 0.55, h * 0.45, 0, h * 0.5);
  ctx.bezierCurveTo(w * 0.55, h * 0.45, w * 0.62, -h * 0.1, w * 0.34, -h * 0.5);
  ctx.closePath();
  const g = ctx.createLinearGradient(-w * 0.4, -h * 0.4, w * 0.4, h * 0.5);
  g.addColorStop(0, "#c8792f");
  g.addColorStop(0.5, "#a4571d");
  g.addColorStop(1, "#6f3510");
  ctx.fillStyle = g;
  ctx.fill();
  semSombra(ctx);
  ctx.strokeStyle = "#4a2208";
  ctx.lineWidth = 6;
  ctx.stroke();
  // boca do saco
  ctx.beginPath();
  ctx.ellipse(0, -h * 0.5, w * 0.3, h * 0.07, 0, 0, TAU);
  ctx.fillStyle = "#8a4312";
  ctx.fill();
  ctx.strokeStyle = "#4a2208";
  ctx.lineWidth = 5;
  ctx.stroke();
  // corda
  traco(ctx, [[-w * 0.33, -h * 0.44], [0, -h * 0.36], [w * 0.33, -h * 0.44]], 16, "#e8c98a");
  ctx.restore();
}

/* ------------------------------- cenário: casa ----------------------------- */
export function casaNoite(
  ctx: C2D,
  o: { t: number; portaAberta: number; janelaAcesa: number; largura: number; altura: number },
) {
  const { t } = o;
  const W = o.largura, H = o.altura;
  // céu
  const ceu = ctx.createLinearGradient(0, 0, 0, H * 0.72);
  ceu.addColorStop(0, "#0a1d3f");
  ceu.addColorStop(0.45, "#173a6b");
  ceu.addColorStop(0.78, "#2f5f96");
  ceu.addColorStop(1, "#4b7fb4");
  ctx.fillStyle = ceu;
  ctx.fillRect(0, 0, W, H);
  // estrelas
  for (let i = 0; i < 90; i++) {
    const x = ((i * 137.5) % W), y = ((i * 89.7) % (H * 0.55));
    const a = 0.35 + 0.5 * Math.abs(Math.sin(t * 1.3 + i));
    ctx.fillStyle = alpha("#ffffff", a * 0.8);
    ctx.beginPath();
    ctx.arc(x, y, (i % 5 === 0 ? 2.6 : 1.5), 0, TAU);
    ctx.fill();
  }
  // lua
  const mx = W * 0.78, my = H * 0.16;
  brilho(ctx, mx, my, 260, "#ffeec4", 0.3);
  ctx.beginPath();
  ctx.arc(mx, my, 76, 0, TAU);
  const gm = ctx.createRadialGradient(mx - 20, my - 24, 8, mx, my, 80);
  gm.addColorStop(0, "#fffdf2");
  gm.addColorStop(0.7, "#f6eccb");
  gm.addColorStop(1, "#e2cfa0");
  ctx.fillStyle = gm;
  ctx.fill();
  // crateras
  elipse(ctx, mx - 22, my + 12, 14, 11, alpha("#e6d5ac", 0.8));
  elipse(ctx, mx + 18, my - 20, 10, 8, alpha("#e6d5ac", 0.7));

  // pinheiros ao fundo
  for (let i = 0; i < 12; i++) {
    const x = (i * 137) % (W + 120) - 60;
    const h = 130 + ((i * 53) % 150);
    const y = H * 0.66 + ((i * 37) % 40);
    pinheiroNeve(ctx, x, y, h, 0.55 + (i % 3) * 0.16);
  }

  // casas da vila
  for (let i = 0; i < 6; i++) {
    const x = 40 + i * ((W - 80) / 5.4);
    const y = H * 0.63 + ((i * 23) % 26);
    const bw = 150 + ((i * 31) % 60), bh = 110 + ((i * 17) % 60);
    ctx.fillStyle = i % 2 ? "#5b3a2c" : "#4a2f24";
    ctx.fillRect(x, y - bh, bw, bh);
    // telhado
    ctx.beginPath();
    ctx.moveTo(x - 14, y - bh);
    ctx.lineTo(x + bw / 2, y - bh - 56);
    ctx.lineTo(x + bw + 14, y - bh);
    ctx.closePath();
    ctx.fillStyle = "#2b1d18";
    ctx.fill();
    // neve no telhado
    ctx.beginPath();
    ctx.moveTo(x - 18, y - bh + 2);
    ctx.quadraticCurveTo(x + bw / 2, y - bh - 62, x + bw + 18, y - bh + 2);
    ctx.quadraticCurveTo(x + bw / 2, y - bh - 30, x - 18, y - bh + 2);
    ctx.fillStyle = "#f2f7ff";
    ctx.fill();
    // janelas acesas
    for (let j = 0; j < 2; j++) {
      const wx = x + 22 + j * (bw - 54);
      ctx.fillStyle = alpha("#ffcf76", 0.9);
      ctx.fillRect(wx, y - bh + 26, 26, 24);
      brilho(ctx, wx + 13, y - bh + 38, 42, "#ffcf76", 0.35);
    }
  }

  // chão de neve
  const chaoY = H * 0.68;
  ctx.beginPath();
  ctx.moveTo(0, chaoY + 30);
  for (let i = 0; i <= 10; i++) {
    ctx.quadraticCurveTo(i * (W / 10) + W / 20, chaoY + 30 - (i % 2 ? 26 : 6), (i + 1) * (W / 10), chaoY + 22);
  }
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  const gn = ctx.createLinearGradient(0, chaoY, 0, H);
  gn.addColorStop(0, "#e8f2ff");
  gn.addColorStop(0.5, "#cfe0f6");
  gn.addColorStop(1, "#a8c0de");
  ctx.fillStyle = gn;
  ctx.fill();

  // caminho de pedra
  for (let i = 0; i < 5; i++) {
    const py = chaoY + 120 + i * 82;
    const pw = 210 + i * 46;
    elipse(ctx, W * 0.52, py, pw / 2, 26 + i * 4, alpha("#b9c9dd", 0.75));
  }

  // casa da frente (porta, janela, guirlanda, lanternas)
  const hx = W * 0.16, hy = H * 0.24, hw = W * 0.5, hh = H * 0.44;
  ctx.save();
  // parede
  ctx.beginPath();
  ctx.roundRect(hx, hy, hw, hh, 10);
  const gw = ctx.createLinearGradient(hx, hy, hx + hw, hy + hh);
  gw.addColorStop(0, "#c98b57");
  gw.addColorStop(0.5, "#a96f40");
  gw.addColorStop(1, "#7d4f2b");
  ctx.fillStyle = gw;
  ctx.fill();
  // tábuas
  ctx.strokeStyle = alpha("#5c3a1e", 0.35);
  ctx.lineWidth = 3;
  for (let i = 1; i < 9; i++) {
    ctx.beginPath();
    ctx.moveTo(hx + (i * hw) / 9, hy);
    ctx.lineTo(hx + (i * hw) / 9, hy + hh);
    ctx.stroke();
  }
  // telhado saliente com neve
  ctx.beginPath();
  ctx.moveTo(hx - 60, hy + 6);
  ctx.quadraticCurveTo(hx + hw / 2, hy - 150, hx + hw + 60, hy + 6);
  ctx.quadraticCurveTo(hx + hw / 2, hy - 60, hx - 60, hy + 6);
  ctx.fillStyle = "#f4f9ff";
  ctx.fill();
  ctx.strokeStyle = "#c9d8ec";
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();

  // porta de madeira
  const dx = hx + hw * 0.18, dy = hy + hh * 0.34, dw = hw * 0.3, dh = hh * 0.66;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(dx, dy, dw, dh, [dw / 2, dw / 2, 6, 6]);
  const gd = ctx.createLinearGradient(dx, dy, dx + dw, dy + dh);
  gd.addColorStop(0, "#b5713a");
  gd.addColorStop(0.55, "#8d5227");
  gd.addColorStop(1, "#5f3417");
  ctx.fillStyle = gd;
  ctx.fill();
  ctx.strokeStyle = "#3c1f0d";
  ctx.lineWidth = 6;
  ctx.stroke();
  // almofadas
  ctx.strokeStyle = alpha("#3c1f0d", 0.5);
  ctx.lineWidth = 4;
  for (let i = 0; i < 2; i++) {
    ctx.beginPath();
    ctx.roundRect(dx + dw * 0.16, dy + dh * (0.22 + i * 0.34), dw * 0.68, dh * 0.22, 12);
    ctx.stroke();
  }
  // vidro/abertura iluminada
  if (o.portaAberta > 0.02) {
    ctx.save();
    ctx.globalAlpha = o.portaAberta;
    ctx.fillStyle = "#ffcf7a";
    ctx.fillRect(dx + 10, dy + 10, dw - 20, dh - 20);
    const gl = ctx.createLinearGradient(dx, dy + dh, dx + dw, dy);
    gl.addColorStop(0, alpha("#fff3cf", 0.2));
    gl.addColorStop(1, alpha("#ffd98f", 0.9));
    ctx.fillStyle = gl;
    ctx.fillRect(dx + 10, dy + 10, dw - 20, dh - 20);
    brilho(ctx, dx + dw / 2, dy + dh * 0.5, dw * 1.9, "#ffcf7a", 0.55);
    ctx.restore();
  }
  // maçaneta
  elipse(ctx, dx + dw * 0.82, dy + dh * 0.55, 11, 11, COR2.dourado, 3);
  ctx.restore();

  // guirlanda na porta
  const wx = dx + dw / 2, wy = dy + dh * 0.3, wr = dw * 0.36;
  ctx.save();
  ctx.beginPath();
  ctx.arc(wx, wy, wr, 0, TAU);
  ctx.strokeStyle = "#1f5b32";
  ctx.lineWidth = wr * 0.6;
  ctx.stroke();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU;
    const px = wx + Math.cos(a) * wr, py = wy + Math.sin(a) * wr;
    elipse(ctx, px, py, wr * 0.3, wr * 0.16, i % 2 ? "#2b7a44" : "#1c5931", 0, a);
    if (i % 4 === 0) elipse(ctx, px, py - 2, 6, 6, "#d81f2a");
  }
  // laço
  elipse(ctx, wx - wr * 0.5, wy - wr * 0.95, wr * 0.44, wr * 0.3, "#c8102e", 0, -0.6);
  elipse(ctx, wx + wr * 0.5, wy - wr * 0.95, wr * 0.44, wr * 0.3, "#c8102e", 0, 0.6);
  elipse(ctx, wx, wy - wr * 0.8, wr * 0.24, wr * 0.2, "#9c0b22");
  ctx.restore();

  // janela iluminada
  const jx = hx + hw * 0.66, jy = hy + hh * 0.22, jw = hw * 0.24, jh = hh * 0.28;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(jx, jy, jw, jh, 8);
  const gj = ctx.createLinearGradient(jx, jy, jx, jy + jh);
  gj.addColorStop(0, alpha("#ffd98f", 0.4 + o.janelaAcesa * 0.6));
  gj.addColorStop(1, alpha("#ffb454", 0.35 + o.janelaAcesa * 0.6));
  ctx.fillStyle = gj;
  ctx.fill();
  ctx.strokeStyle = "#4a2a12";
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(jx + jw / 2, jy);
  ctx.lineTo(jx + jw / 2, jy + jh);
  ctx.moveTo(jx, jy + jh / 2);
  ctx.lineTo(jx + jw, jy + jh / 2);
  ctx.stroke();
  brilho(ctx, jx + jw / 2, jy + jh / 2, jw * 1.7, "#ffcf76", 0.3 * o.janelaAcesa);
  ctx.restore();

  // lanternas
  for (const [lx, ly] of [[hx + hw * 0.62, hy + hh * 0.06], [hx + hw * 0.13, hy + hh * 0.1]] as P2[]) {
    ctx.save();
    ctx.strokeStyle = "#2b2018";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.lineTo(lx, ly + 34);
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(lx - 22, ly + 34, 44, 58, 8);
    ctx.fillStyle = "#3a2a1c";
    ctx.fill();
    ctx.fillStyle = alpha("#ffd27a", 0.95);
    ctx.fillRect(lx - 15, ly + 42, 30, 42);
    brilho(ctx, lx, ly + 62, 130, "#ffcf76", 0.45);
    ctx.restore();
  }

  // fio de luzes no beiral
  const pts: P2[] = [];
  for (let i = 0; i <= 14; i++) {
    const u = i / 14;
    pts.push([hx - 40 + u * (hw + 80), hy + 10 + Math.sin(u * Math.PI) * 22]);
  }
  ctx.save();
  ctx.strokeStyle = "#173a24";
  ctx.lineWidth = 4;
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
  const cores = ["#ffd86b", "#ff8a6b", "#7fd8ff", "#8cf0a8", "#ff9ad5"];
  pts.forEach(([x, y], i) => {
    const p = 0.55 + 0.45 * Math.sin(t * 3 + i * 0.9);
    elipse(ctx, x, y + 14, 7, 10, alpha(cores[i % cores.length], 0.45 + p * 0.55));
    brilho(ctx, x, y + 14, 30, cores[i % cores.length], 0.4 * p);
  });
  ctx.restore();
}

function pinheiroNeve(ctx: C2D, x: number, y: number, h: number, esc: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(esc, esc);
  const camadas = 4;
  for (let i = 0; i < camadas; i++) {
    const u = i / camadas;
    const lh = h / camadas * 1.5;
    const ly = -i * (h / camadas) * 0.62;
    const lw = (h * 0.34) * (1 - u * 0.5);
    ctx.beginPath();
    ctx.moveTo(0, ly - lh);
    ctx.lineTo(lw, ly);
    ctx.lineTo(-lw, ly);
    ctx.closePath();
    ctx.fillStyle = i % 2 ? "#1c4a3a" : "#174234";
    ctx.fill();
    // neve
    ctx.beginPath();
    ctx.moveTo(0, ly - lh);
    ctx.lineTo(lw * 1.02, ly);
    ctx.quadraticCurveTo(0, ly - lh * 0.28, -lw * 1.02, ly);
    ctx.closePath();
    ctx.fillStyle = alpha("#eef6ff", 0.9);
    ctx.fill();
  }
  ctx.restore();
}

/** placa de madeira FELIZ NATAL */
export function placaNatal(ctx: C2D, x: number, y: number, w: number, t: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.05);
  ctx.save();
  sombraSuave(ctx, 22, 12);
  ctx.beginPath();
  ctx.roundRect(-w / 2, -w * 0.34, w, w * 0.68, 16);
  const g = ctx.createLinearGradient(-w / 2, -w * 0.34, w / 2, w * 0.34);
  g.addColorStop(0, "#b98455");
  g.addColorStop(0.5, "#96603a");
  g.addColorStop(1, "#6a3f22");
  ctx.fillStyle = g;
  ctx.fill();
  semSombra(ctx);
  ctx.strokeStyle = "#4a2a14";
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.restore();
  // texto
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.font = `900 ${w * 0.2}px "DejaVu Sans", Verdana, sans-serif`;
  ctx.lineWidth = w * 0.05;
  ctx.strokeStyle = "#3d2412";
  ctx.strokeText("Feliz", 0, -w * 0.11);
  ctx.fillStyle = "#fff4d6";
  ctx.fillText("Feliz", 0, -w * 0.11);
  ctx.strokeText("Natal!", 0, w * 0.13);
  ctx.fillStyle = w > 0 ? "#ffe9a8" : "#fff";
  ctx.fillText("Natal!", 0, w * 0.13);
  // enfeites
  for (let i = 0; i < 4; i++) {
    const a = t * 1.5 + i * 1.6;
    elipse(ctx, -w * 0.42 + i * (w * 0.28), -w * 0.3, 5, 5, alpha("#ffd86b", 0.7 + 0.3 * Math.sin(a)));
  }
  ctx.restore();
}

/** trenó com presentes */
export function treno(ctx: C2D, x: number, y: number, s: number, t: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  // esqui
  ctx.strokeStyle = "#f0b93f";
  ctx.lineWidth = 16;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-160, 10);
  ctx.quadraticCurveTo(60, 34, 186, -14);
  ctx.stroke();
  // corpo
  ctx.beginPath();
  ctx.moveTo(-150, 0);
  ctx.lineTo(150, -18);
  ctx.quadraticCurveTo(196, -26, 178, -70);
  ctx.lineTo(120, -84);
  ctx.quadraticCurveTo(0, -120, -140, -78);
  ctx.quadraticCurveTo(-186, -40, -150, 0);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, -120, 0, 20);
  g.addColorStop(0, "#e8434b");
  g.addColorStop(0.55, COR2.vermelho);
  g.addColorStop(1, "#7d0f16");
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = "#5a0a10";
  ctx.lineWidth = 6;
  ctx.stroke();
  // voluta dourada
  ctx.strokeStyle = COR2.dourado;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(-120, -22);
  ctx.quadraticCurveTo(-40, -56, 40, -34);
  ctx.quadraticCurveTo(110, -16, 158, -44);
  ctx.stroke();
  ctx.restore();
}

/* ---------------------------------- menino --------------------------------- */
export function menino(ctx: C2D, x: number, y: number, altura: number, o: { t: number; boca?: number; olhar?: number; braco?: number; feliz?: number }) {
  const k = altura / 1000;
  ctx.save();
  ctx.translate(x, y - altura);
  ctx.scale(k, k);
  ctx.save();
  ctx.globalAlpha = 0.2;
  elipse(ctx, 0, 1006, 150, 26, "#0b1320");
  ctx.restore();
  // pernas (jeans)
  for (const s of [-1, 1]) {
    tubo(ctx, [[s * 54, 700], [s * 60, 800], [s * 58, 900]], 96, "#3f5f8f");
    // tênis
    ctx.beginPath();
    ctx.ellipse(s * 62, 946, 78, 38, 0, 0, TAU);
    const gt = ctx.createLinearGradient(s * 40, 920, s * 80, 980);
    gt.addColorStop(0, "#f2f5fa");
    gt.addColorStop(1, "#c3cbdb");
    ctx.fillStyle = gt;
    ctx.fill();
    ctx.strokeStyle = alpha(COR2.tinta, 0.4);
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.fillStyle = "#d3242c";
    ctx.fillRect(s * 62 - 60, 966, 120, 12);
  }
  // casaco de tricô
  ctx.beginPath();
  const pts: P2[] = [
    [-120, 470], [-150, 560], [-140, 700], [-90, 748], [0, 758], [90, 748], [140, 700], [150, 560], [120, 470],
  ];
  suave(ctx, pts, true);
  const gc = ctx.createLinearGradient(0, 460, 0, 760);
  gc.addColorStop(0, "#f04a4a");
  gc.addColorStop(0.6, "#d3242c");
  gc.addColorStop(1, "#8f1118");
  ctx.fillStyle = gc;
  ctx.fill();
  ctx.strokeStyle = alpha(COR2.tinta, 0.45);
  ctx.lineWidth = 5;
  ctx.stroke();
  // tricô: zig-zag branco
  ctx.strokeStyle = alpha("#ffffff", 0.85);
  ctx.lineWidth = 6;
  ctx.beginPath();
  for (let i = 0; i <= 10; i++) {
    const px = -100 + i * 20;
    const py = 560 + Math.sin(i * 1.2) * 14;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
  // gola
  pelo(ctx, [[-100, 462], [0, 440], [100, 462], [88, 512], [0, 528], [-88, 512]], COR2.branco, 4);
  // braços
  const ba = o.braco ?? 0.4;
  for (const s of [-1, 1]) {
    const ang = s === -1 ? 0.55 * ba : 0.6 * ba;
    tubo(ctx, [[s * 128, 520], [s * (150 + 20 * ba), 620], [s * (120 + 70 * ba), 680 - 90 * ba]], 84, "#d3242c");
    // luvas
    elipse(ctx, s * (120 + 74 * ba), 676 - 92 * ba, 42, 40, "#c8102e", 4);
  }
  // cabeça
  ctx.save();
  ctx.translate(0, 372);
  // cabelo (volume com cachos)
  ctx.beginPath();
  ctx.ellipse(0, -26, 134, 126, 0, 0, TAU);
  ctx.fillStyle = "#4a2f1f";
  ctx.fill();
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * (1.04 + (i / 8) * 0.92);
    elipse(ctx, Math.cos(a) * 112, -30 + Math.sin(a) * 104, 38, 34, "#4a2f1f");
  }
  // franja lateral
  ctx.beginPath();
  ctx.moveTo(-112, -40);
  ctx.quadraticCurveTo(-30, -118, 58, -92);
  ctx.quadraticCurveTo(108, -74, 120, -30);
  ctx.quadraticCurveTo(60, -70, -10, -62);
  ctx.quadraticCurveTo(-70, -56, -112, -40);
  ctx.fillStyle = "#4a2f1f";
  ctx.fill();
  // rosto
  ctx.beginPath();
  ctx.ellipse(0, 8, 110, 106, 0, 0, TAU);
  const gf = ctx.createRadialGradient(-30, -20, 8, 0, 6, 120);
  gf.addColorStop(0, "#ffe0c8");
  gf.addColorStop(0.65, "#f9cda8");
  gf.addColorStop(1, "#e2a87e");
  ctx.fillStyle = gf;
  ctx.fill();
  // cabelo franja
  ctx.beginPath();
  ctx.moveTo(-116, -14);
  ctx.quadraticCurveTo(-60, -96, 10, -84);
  ctx.quadraticCurveTo(80, -74, 118, -22);
  ctx.quadraticCurveTo(40, -52, -20, -30);
  ctx.quadraticCurveTo(-70, -24, -116, -14);
  ctx.fillStyle = "#3f2718";
  ctx.fill();
  // olhos
  for (const s of [-1, 1]) {
    const olhar = o.olhar ?? 0;
    const ex = s * 46 + olhar * 8;
    ctx.beginPath();
    ctx.ellipse(ex, 6, 22, 26, 0, 0, TAU);
    ctx.fillStyle = "#fdfbf6";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ex + olhar * 6, 10, 14, 0, TAU);
    ctx.fillStyle = "#4a2f1f";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ex + olhar * 6, 10, 7, 0, TAU);
    ctx.fillStyle = "#1b120c";
    ctx.fill();
    elipse(ctx, ex - 5, 1, 5, 4.5, "#ffffff");
    // sobrancelha
    ctx.strokeStyle = "#5a3a22";
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(ex - 20, -30 + (o.feliz ? -4 : 0));
    ctx.quadraticCurveTo(ex, -40, ex + 20, -30);
    ctx.stroke();
  }
  // bochechas
  elipse(ctx, -64, 46, 20, 13, alpha("#ef8a76", 0.4));
  elipse(ctx, 64, 46, 20, 13, alpha("#ef8a76", 0.4));
  // nariz
  elipse(ctx, 0, 34, 13, 11, "#eda183", 3);
  // boca
  const boca = o.boca ?? 0;
  if (boca > 0.1) {
    ctx.beginPath();
    ctx.ellipse(0, 74, 26, 12 + boca * 14, 0, 0, TAU);
    ctx.fillStyle = "#6d2226";
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, 82 + boca * 6, 15, 6 + boca * 4, 0, 0, TAU);
    ctx.fillStyle = "#d4626a";
    ctx.fill();
    // dentes
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-18, 64, 36, 7);
  } else {
    ctx.strokeStyle = "#8a4a3c";
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(0, 58, 28, rad(20), rad(160));
    ctx.stroke();
  }
  ctx.restore();
  ctx.restore();
}
