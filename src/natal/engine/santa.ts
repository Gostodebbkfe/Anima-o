// Papai Noel do "layout fixado" (ficha de personagem) — desenho vetorial Canvas2D.
//
// PROPORÇÕES MEDIDAS NA FICHA (altura total = 1000 unidades, topo da touca = 0, chão = 1000):
//   aba da touca 26..71 · olhos 143 · nariz 173 · boca 220 · fim da barba 345 · ombros 330
//   cinto 500..595 · fivela (0,533) 137x89 · barra do casaco 640..700 · bota 855..1000
//   crânio 190 de largura · barba 333 de largura · corpo 460 de largura · luva centro y≈714
//   pés em x = ±146
import {
  C2D, P2, TAU, rad, clamp, lerp, blobPts, suave, elipse, traco, pintado,
  alpha, shade, hash, brilho, estrela, forma,
} from "./util";

export type Expr = "feliz" | "piscando" | "opa" | "bravo" | "triste" | "rindo";
export type Vista = "frente" | "3q" | "lado" | "costas";

export const COR = {
  vermelho: "#cf222d",
  vermelhoSombra: "#8e1018",
  luva: "#c41d29",
  pele: "#f6c9a2",
  peleSombra: "#dfa27a",
  branco: "#fbf6ed",
  brancoSombra: "#d8d0c2",
  preto: "#2e2523",
  bota: "#3c2e23",
  botaSombra: "#1d1611",
  dourado: "#f0b93f",
  douradoSombra: "#b57c1a",
  boca: "#571a20",
  lingua: "#e26a6c",
  olho: "#2a1a14",
  ink: "#3d2521",
  lens: "#e6f4f8",
};
const INK = COR.ink;

/** altura do centro dos olhos no corpo */
export const OLHOS_Y = 143;
/** largura do crânio */
export const CABECA_W = 190;

// =====================================================================================
// CABEÇA — origem local no centro dos olhos, w = largura do crânio
// =====================================================================================
export type CabOpts = {
  expr: Expr;
  t: number;
  olhar?: number;
  boca?: number;
  piscada?: number;
  rubor?: number;
  semTouca?: boolean;
  ladoTouca?: -1 | 1;
  perfil?: number; // -1..1 desloca traços (3/4)
};

export function desenharCabeca(ctx: C2D, w: number, o: CabOpts) {
  const ink = Math.max(1.8, w * 0.013);
  const t = o.t;
  const pf = o.perfil ?? 0;
  const pe = COR.pele, peS = COR.peleSombra, br = COR.branco, brS = COR.brancoSombra;

  // =============================== barba (massa grande, atrás do rosto)
  const barbaW: P2[] = [
    [-0.5, -0.2], [-0.7, 0.0], [-0.84, 0.3], [-0.86, 0.52], [-0.78, 0.74], [-0.62, 0.92], [-0.44, 1.0],
    [-0.3, 1.12], [-0.16, 1.06], [0, 1.16], [0.16, 1.06], [0.3, 1.12], [0.44, 1.0], [0.62, 0.92],
    [0.78, 0.74], [0.86, 0.52], [0.84, 0.3], [0.7, 0.0], [0.5, -0.2], [0.3, -0.34], [0, -0.38], [-0.3, -0.34],
  ].map(([x, y]) => [(x + pf * 0.04) * w, y * w + Math.sin(t * 1.4) * w * 0.002] as P2);
  pintado(ctx, barbaW, br, brS, [-0.45, -0.86]);
  suave(ctx, barbaW, true);
  ctx.strokeStyle = INK; ctx.lineWidth = ink; ctx.stroke();

  // clumps (cachos) internos, estilo esculpido da ficha
  ctx.save();
  suave(ctx, barbaW, true); ctx.clip();
  ctx.lineCap = "round";
  for (let i = 0; i < 16; i++) {
    const a = rad(-92 + i * 12.3);
    const r0 = 0.34 + 0.05 * Math.sin(i * 2.1);
    const x0 = Math.cos(a) * r0 * w, y0 = 0.42 * w + Math.sin(a) * r0 * w * 0.96;
    const x1 = Math.cos(a) * 0.66 * w, y1 = 0.42 * w + Math.sin(a) * 0.72 * w;
    ctx.strokeStyle = alpha(brS, 0.34); ctx.lineWidth = w * 0.026;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo((x0 + x1) / 2 + 10, (y0 + y1) / 2 + 12, x1, y1); ctx.stroke();
    ctx.strokeStyle = alpha("#ffffff", 0.34); ctx.lineWidth = w * 0.018;
    ctx.beginPath(); ctx.moveTo(x0 + 8, y0 - 6); ctx.quadraticCurveTo((x0 + x1) / 2 + 12, (y0 + y1) / 2 + 4, x1 + 4, y1 - 4); ctx.stroke();
  }
  // ondulação do contorno inferior
  ctx.strokeStyle = alpha(brS, 0.4); ctx.lineWidth = ink * 1.4;
  for (let i = 0; i < 7; i++) {
    ctx.beginPath();
    ctx.arc((-0.42 + i * 0.14) * w, 0.9 * w, 0.085 * w, rad(238), rad(302));
    ctx.stroke();
  }
  ctx.restore();

  // =============================== rosto
  const rosto = blobPts(pf * 0.03 * w, 0.1 * w, 0.5 * w, 0.58 * w, { nTop: 1.95, nBot: 2.15, egg: 0.02, seed: 5 });
  pintado(ctx, rosto, pe, peS, [-0.5, -0.85]);
  suave(ctx, rosto, true);
  ctx.strokeStyle = INK; ctx.lineWidth = ink; ctx.stroke();

  // rubor
  const rub = clamp(o.rubor ?? 0.5);
  for (const s2 of [-1, 1]) elipse(ctx, (s2 * 0.35 + pf * 0.05) * w, 0.33 * w, 0.14 * w, 0.08 * w, alpha("#e9836a", 0.42 * rub));

  // =============================== sobrancelhas de algodão (expressivas)
  const sb: [number, number] = {
    feliz: [-0.035, -0.005], piscando: [-0.028, 0.0], opa: [-0.085, -0.062],
    bravo: [0.062, -0.05], triste: [-0.07, 0.055], rindo: [-0.048, -0.016],
  }[o.expr];
  turno(ctx, w, -0.208, 0.255, sb, 1 - Math.abs(pf) * 0.25, br, ink, pf);

  // =============================== olhos + óculos
  const olhar = clamp(o.olhar ?? 0, -1, 1);
  const pisc = clamp(o.piscada ?? 0);
  const olhoK = { feliz: "aberto", piscando: "aberto", opa: "arregalado", bravo: "bravo", triste: "triste", rindo: "alegre" }[o.expr];
  const RX = 0.155 * w;
  for (const s2 of [-1, 1]) {
    const x = (s2 * 0.265 + pf * 0.06) * w;
    const y = 0;
    const fechado = o.expr === "piscando" && s2 === 1 ? 1 : pisc;
    // branco do olho
    if (olhoK === "alegre" || fechado > 0.55) {
      ctx.beginPath();
      ctx.arc(x, y + 0.06 * w, 0.115 * w, rad(203), rad(337));
      ctx.strokeStyle = INK; ctx.lineWidth = ink * 2.6; ctx.lineCap = "round"; ctx.stroke();
    } else {
      const ab = 1 - fechado * 0.92;
      const rxo = 0.115 * w, ryo = (olhoK === "arregalado" ? 0.145 : 0.132) * w * ab;
      elipse(ctx, x, y, rxo, ryo, "#fdf9f0");
      if (fechado < 0.5) {
        if (olhoK === "bravo") {
          elipse(ctx, x, y + 0.02 * w, 0.055 * w, 0.062 * w, COR.olho);
          // pálpebra pesada
          traco(ctx, [[x - s2 * 0.115 * w, y - 0.075 * w], [x + s2 * 0.1 * w, y + 0.03 * w]], ink * 1.5, INK);
          traco(ctx, [[x - s2 * 0.11 * w, y - 0.058 * w], [x + s2 * 0.095 * w, y + 0.014 * w]], ink * 2.6, alpha("#f5c9a2", 1));
        } else {
          const ir = olhoK === "arregalado" ? 0.068 : 0.054;
          elipse(ctx, x + olhar * 0.035 * w, y + (olhoK === "triste" ? -0.02 : 0.02) * w, ir * w, ir * 1.1 * w, COR.olho);
          elipse(ctx, x + olhar * 0.035 * w + 0.02 * w, y - 0.028 * w, 0.018 * w, 0.02 * w, "#ffffff");
          elipse(ctx, x + olhar * 0.035 * w - 0.02 * w, y + 0.045 * w, 0.009 * w, 0.01 * w, alpha("#ffffff", 0.7));
          if (olhoK === "triste") {
            ctx.beginPath();
            ctx.moveTo(x - 0.1 * w, y - 0.055 * w);
            ctx.quadraticCurveTo(x, y - 0.012 * w, x + 0.1 * w, y - 0.09 * w);
            ctx.strokeStyle = pe; ctx.lineWidth = ink * 2.2; ctx.stroke();
          }
        }
      }
      if (fechado > 0.05) {
        // pálpebra fechando
        ctx.beginPath();
        ctx.ellipse(x, y, rxo * 1.05, ryo + ink, 0, 0, TAU);
        ctx.strokeStyle = INK; ctx.lineWidth = ink * 0.9; ctx.stroke();
      }
    }
    // ---- óculos redondos
    ctx.beginPath();
    ctx.ellipse(x, y, RX, RX * 0.92, 0, 0, TAU);
    ctx.fillStyle = alpha(COR.lens, 0.3); ctx.fill();
    ctx.strokeStyle = "#a9adb2"; ctx.lineWidth = ink * 2.6; ctx.stroke();
    ctx.strokeStyle = "#5f6266"; ctx.lineWidth = ink * 0.7; ctx.stroke();
    // reflexo na lente
    ctx.beginPath();
    ctx.arc(x - 0.05 * w, y - 0.05 * w, RX * 0.62, rad(200), rad(250));
    ctx.strokeStyle = alpha("#ffffff", 0.75); ctx.lineWidth = ink * 1.1; ctx.stroke();
  }
  // ponte e hastes
  ctx.beginPath();
  ctx.moveTo((-0.115 + pf * 0.06) * w, -0.005 * w);
  ctx.quadraticCurveTo(pf * 0.06 * w, -0.05 * w, (0.115 + pf * 0.06) * w, -0.005 * w);
  ctx.strokeStyle = "#a9adb2"; ctx.lineWidth = ink * 1.8; ctx.lineCap = "round"; ctx.stroke();
  for (const s2 of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo((s2 * 0.415 + pf * 0.06) * w, 0.0);
    ctx.quadraticCurveTo((s2 * 0.49 + pf * 0.06) * w, -0.06 * w, (s2 * 0.5 + pf * 0.06) * w, -0.14 * w);
    ctx.strokeStyle = "#a2a6aa"; ctx.lineWidth = ink * 1.6; ctx.stroke();
  }

  // =============================== nariz
  const nx = pf * 0.06 * w, ny = 0.155 * w;
  const nariz = blobPts(nx, ny, 0.125 * w, 0.105 * w, { seed: 9 });
  pintado(ctx, nariz, "#fabfa6", "#e08b76", [-0.4, -0.85]);
  suave(ctx, nariz, true);
  ctx.strokeStyle = INK; ctx.lineWidth = ink * 0.85; ctx.stroke();
  elipse(ctx, nx - 0.045 * w, ny - 0.035 * w, 0.028 * w, 0.019 * w, alpha("#ffffff", 0.55), 0, 0);

  // =============================== boca
  const abre = clamp(o.boca ?? 0);
  const bocaK = { feliz: "sorriso", piscando: "sorriso", opa: "O", bravo: "franzida", triste: "triste", rindo: "aberta" }[o.expr];
  const my = 0.44 * w;
  if (bocaK === "aberta" || bocaK === "O" || abre > 0.06) {
    const rx = (bocaK === "O" ? 0.085 : 0.145 + abre * 0.045) * w;
    const ry = (bocaK === "O" ? 0.105 : 0.075 + abre * 0.06) * w;
    const cyy = my + 0.04 * w;
    elipse(ctx, nx * 0.4, cyy, rx, ry, COR.boca, ink * 1.05);
    ctx.save();
    ctx.beginPath(); ctx.ellipse(nx * 0.4, cyy, rx, ry, 0, 0, TAU); ctx.clip();
    elipse(ctx, nx * 0.4, cyy - ry * 0.66, rx * 1.1, ry * 0.5, "#fffdf6");
    elipse(ctx, nx * 0.4, cyy + ry * 0.56, rx * 0.62, ry * 0.42, COR.lingua);
    ctx.restore();
  } else if (bocaK === "triste") {
    ctx.beginPath(); ctx.arc(0, my + 0.1 * w, 0.11 * w, rad(203), rad(337));
    ctx.strokeStyle = COR.boca; ctx.lineWidth = ink * 2.2; ctx.lineCap = "round"; ctx.stroke();
  } else if (bocaK === "franzida") {
    traco(ctx, [[-0.15 * w, my + 0.05 * w], [0, my + 0.01 * w], [0.15 * w, my + 0.05 * w]], ink * 2.1, COR.boca);
  } else {
    const rx = 0.125 * w, ry = 0.105 * w, cyy = my + 0.02 * w;
    elipse(ctx, 0, cyy, rx, ry, "#5a1218", ink * 1.0);
    ctx.save();
    ctx.beginPath(); ctx.ellipse(0, cyy, rx, ry, 0, 0, TAU); ctx.clip();
    elipse(ctx, 0, cyy - ry * 0.72, rx * 1.08, ry * 0.72, "#fffdf6"); // dentes
    elipse(ctx, 0, cyy + ry * 0.7, rx * 0.62, ry * 0.45, COR.lingua);
    ctx.restore();
  }

  // =============================== bigode (dois tufos grandes estilo ficha)
  for (const s2 of [-1, 1]) {
    const big: P2[] = [
      [s2 * 0.012 * w + pf * 0.04 * w, 0.245 * w],
      [s2 * 0.14 * w + pf * 0.04 * w, 0.222 * w],
      [s2 * 0.3 * w + pf * 0.03 * w, 0.232 * w],
      [s2 * 0.44 * w + pf * 0.02 * w, 0.272 * w],
      [s2 * 0.5 * w + pf * 0.02 * w, 0.34 * w],
      [s2 * 0.44 * w, 0.375 * w],
      [s2 * 0.3 * w, 0.37 * w],
      [s2 * 0.15 * w, 0.35 * w],
      [s2 * 0.045 * w, 0.33 * w],
      [s2 * 0.004 * w + pf * 0.04 * w, 0.3 * w],
    ];
    pintado(ctx, big, br, brS, [-0.5 * s2, -0.7]);
    suave(ctx, big, true);
    ctx.strokeStyle = INK; ctx.lineWidth = ink * 0.85; ctx.stroke();
    // fio do bigode
    ctx.strokeStyle = alpha(brS, 0.55); ctx.lineWidth = ink * 0.7;
    ctx.beginPath();
    ctx.moveTo(s2 * 0.09 * w, 0.32 * w);
    ctx.quadraticCurveTo(s2 * 0.28 * w, 0.3 * w, s2 * 0.47 * w, 0.35 * w);
    ctx.stroke();
  }

  // =============================== touca
  if (!o.semTouca) desenharTouca(ctx, w, {
    lado: o.ladoTouca ?? 1,
    balanco: Math.sin(t * 2.2) * 0.4,
    aba: o.expr === "bravo" ? 0.8 : 0,
    pf,
  });
}

/** touca vermelha: aba de pelo, cúpula e ponta caída com pompom */
export function desenharTouca(ctx: C2D, w: number, o: { lado: -1 | 1; balanco: number; aba: number; tilt?: number; pf?: number }) {
  const ink = Math.max(1.8, w * 0.013);
  const br = COR.branco, brS = COR.brancoSombra, vm = COR.vermelho, vmS = COR.vermelhoSombra;
  const pf = o.pf ?? 0;
  const lx = o.lado;
  ctx.save();

  // cúpula (macia, inclinada)
  const cup: P2[] = [
    [-0.5 * w, -0.42 * w], [-0.46 * w, -0.58 * w], [-0.3 * w, -0.72 * w], [-0.06 * w, -0.76 * w],
    [0.2 * w, -0.72 * w], [0.4 * w, -0.6 * w], [0.5 * w, -0.42 * w],
    [0.3 * w, -0.48 * w], [0, -0.5 * w], [-0.3 * w, -0.48 * w],
  ];
  pintado(ctx, cup, vm, vmS, [-0.5, -0.85]);
  suave(ctx, cup, true);
  ctx.strokeStyle = INK; ctx.lineWidth = ink; ctx.stroke();

  // ponta caída + pompom
  const sway = o.balanco * 0.06 * w;
  const ponta: P2[] = [
    [0.3 * w * lx, -0.72 * w], [0.56 * w * lx + sway, -0.72 * w], [0.78 * w * lx + sway, -0.6 * w],
    [0.8 * w * lx + sway, -0.42 * w], [0.6 * w * lx, -0.38 * w], [0.42 * w * lx, -0.5 * w],
  ];
  pintado(ctx, ponta, vm, vmS, [-0.4 * lx, -0.8]);
  suave(ctx, ponta, true);
  ctx.strokeStyle = INK; ctx.lineWidth = ink; ctx.stroke();

  const px = 0.86 * w * lx + sway, py = -0.36 * w;
  const pompom = blobPts(px, py, 0.2 * w, 0.195 * w, { seed: 21, wob: 0.08 });
  pintado(ctx, pompom, br, brS, [-0.4, -0.85]);
  suave(ctx, pompom, true);
  ctx.strokeStyle = INK; ctx.lineWidth = ink; ctx.stroke();
  ctx.strokeStyle = alpha(brS, 0.75); ctx.lineWidth = ink * 0.55;
  for (let i = 0; i < 7; i++) {
    const a = rad(i * 51 + 12);
    ctx.beginPath();
    ctx.moveTo(px + Math.cos(a) * 0.05 * w, py + Math.sin(a) * 0.05 * w);
    ctx.lineTo(px + Math.cos(a) * 0.16 * w, py + Math.sin(a) * 0.16 * w);
    ctx.stroke();
  }

  // aba de pelo: faixa com as pontas descendo (tapa-orelhas curto, como na ficha)
  const yb = -0.42 * w + o.aba * 0.05 * w;
  const aba: P2[] = [
    [-0.6 * w, yb + 0.1 * w], [-0.55 * w, yb - 0.07 * w], [-0.3 * w, yb - 0.14 * w], [0, yb - 0.15 * w],
    [0.3 * w, yb - 0.14 * w], [0.55 * w, yb - 0.07 * w], [0.6 * w, yb + 0.1 * w],
    [0.52 * w, yb + 0.2 * w], [0.38 * w, yb + 0.14 * w], [0.2 * w, yb + 0.1 * w], [0, yb + 0.12 * w],
    [-0.2 * w, yb + 0.1 * w], [-0.38 * w, yb + 0.14 * w], [-0.52 * w, yb + 0.2 * w],
  ];
  pintado(ctx, aba, br, brS, [pf * 0.3, -1]);
  suave(ctx, aba, true);
  ctx.strokeStyle = INK; ctx.lineWidth = ink; ctx.stroke();
  ctx.save();
  suave(ctx, aba, true); ctx.clip();
  ctx.strokeStyle = alpha(brS, 0.68); ctx.lineWidth = ink * 0.5;
  for (let i = 0; i < 14; i++) {
    ctx.beginPath();
    ctx.arc((-0.54 + i * 0.084) * w, yb - 0.07 * w, 0.05 * w, rad(246), rad(294));
    ctx.stroke();
  }
  ctx.restore();
  ctx.restore();
}

/** sobrancelha de algodão: dois lóbulos achatados com contorno */
function turno(ctx: C2D, w: number, y: number, xc: number, sb: [number, number], k: number, br: string, ink: number, pf: number) {
  for (const s2 of [-1, 1]) {
    const x = (s2 * xc + pf * 0.05) * w;
    const yy = y * w;
    const iy = yy + sb[0] * w, oy = yy + sb[1] * w;
    const esp = 0.058 * w * k, comp = 0.13 * w * k;
    // lóbulos (esquerdo perto do nariz, direito na ponta)
    const lobes: [number, number, number, number, number][] = [
      [x - s2 * comp * 0.5, iy, comp * 0.62, esp, -0.22 * s2],
      [x + s2 * comp * 0.5, oy, comp * 0.6, esp * 0.92, 0.26 * s2],
    ];
    const pts: P2[] = [];
    for (const [cx2, cy2, rx, ry, rot] of lobes) {
      for (let i = 0; i < 14; i++) {
        const a = rad((i / 14) * 360);
        const ex = Math.cos(a) * rx, ey = Math.sin(a) * ry;
        pts.push([cx2 + ex * Math.cos(rot) - ey * Math.sin(rot), cy2 + ex * Math.sin(rot) + ey * Math.cos(rot)]);
      }
    }
    ctx.beginPath();
    pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
    ctx.closePath();
    ctx.fillStyle = br; ctx.fill();
    ctx.strokeStyle = alpha(br, 1); ctx.lineWidth = ink * 2.4; ctx.stroke(); // une os lóbulos
    ctx.strokeStyle = INK; ctx.lineWidth = ink * 0.8; ctx.stroke();
    // fios
    ctx.strokeStyle = alpha("#cfc7b8", 0.5); ctx.lineWidth = ink * 0.55;
    ctx.beginPath();
    ctx.moveTo(x - s2 * comp * 0.8, iy + esp * 0.3);
    ctx.quadraticCurveTo(x, Math.min(iy, oy) - esp * 0.35, x + s2 * comp * 0.85, oy + esp * 0.2);
    ctx.stroke();
  }
}

// =====================================================================================
// CORPO
// =====================================================================================
export type NoelOpts = {
  expr?: Expr;
  t?: number;
  vista?: Vista;
  /** braço: 0 = caído, 90 = horizontal, 160 = para cima */
  bracoE?: number;
  bracoD?: number;
  /** dobra do cotovelo (graus, positivo = antebraço sobe) */
  anteE?: number;
  anteD?: number;
  abreE?: number;
  abreD?: number;
  polegar?: number;
  saco?: number;
  /** desenha o braço esquerdo por cima do saco (carregando) */
  seguraSaco?: boolean;
  passo?: number;
  pulo?: number;
  inclina?: number;
  headTilt?: number;
  respira?: number;
  olhar?: number;
  boca?: number;
  piscada?: number;
  rubor?: number;
  ladoTouca?: -1 | 1;
  perfil?: number;
  semDetalhes?: boolean;
  cor?: string;
};

const G = {
  chao: 1000,
  ombroY: 372,
  ombroX: 198,
  topoTorso: 312,
  cinto: 500,
  cintoH: 95,
  barra: 640,
  quadrilY: 700,
  botaTopo: 855,
  pe: 146,
  meiaLarg: 232,
  meiaLargOmbro: 206,
};

function troncoPts(topo: number, baixo: number, ml: number, mlo: number): P2[] {
  return [
    [-mlo * 0.6, topo + 6], [-mlo * 0.93, topo + 70], [-ml * 0.99, topo + 180], [-ml, topo + 250],
    [-ml * 0.96, baixo - 24], [-ml * 0.8, baixo + 14], [-ml * 0.4, baixo + 30], [0, baixo + 34],
    [ml * 0.4, baixo + 30], [ml * 0.8, baixo + 14], [ml * 0.96, baixo - 24], [ml, topo + 250],
    [ml * 0.99, topo + 180], [ml * 0.93, topo + 70], [mlo * 0.6, topo + 6],
  ];
}

export function desenharNoel(ctx: C2D, x: number, y: number, altura: number, o: NoelOpts = {}) {
  const k = altura / 1000;
  const ink = Math.max(2, k * 2.0);
  const vista = o.vista ?? "frente";
  const t = o.t ?? 0;
  const expr = o.expr ?? "feliz";
  const resp = (o.respira ?? 0) * 8;
  const chapado = o.cor;
  const vm = chapado ?? COR.vermelho;
  const vmS = shade(chapado ?? COR.vermelho, 0.72);
  const br = COR.branco, brS = COR.brancoSombra;
  const costas = vista === "costas";
  const det = !o.semDetalhes && !chapado;
  const pf = costas ? 0 : (o.perfil ?? (vista === "3q" ? 0.5 : 0));

  ctx.save();
  ctx.translate(x, y - altura);
  ctx.scale(k, k);
  if (o.pulo) ctx.translate(0, -o.pulo * 1000);
  if (o.inclina) { ctx.translate(0, G.chao); ctx.rotate(rad(o.inclina)); ctx.translate(0, -G.chao); }

  const passo = o.passo ?? 0;
  const ml = G.meiaLarg + resp * 0.6;

  // ---------------- saco nas costas
  if ((o.saco ?? 0) > 0.01) desenharSaco(ctx, o.saco ?? 0, ink, chapado);

  // ---------------- pernas + botas
  for (const [s, fr] of [[-1, -passo], [1, passo]] as [number, number][]) {
    const fx = (G.pe - 10) * s + fr * 30;
    const fy = G.chao - 2 - Math.max(0, fr) * 24;
    membro(ctx, [[s * 84, G.quadrilY - 50], [s * (92 + fr * 12), G.botaTopo - 40], [fx, fy - 92]], 156, 140, vm, ink);
    // punho de pelo da bota
    elipse(ctx, fx, fy - 88, 106, 50, chapado ? shade(chapado, 0.55) : br, ink * 0.95);
    desenharBota(ctx, fx, fy, ink, s === 1, chapado, fx > 0 ? 1 : -1);
  }

  // ---------------- pontos dos braços (membros desenhados atrás do tronco)
  const ombroE: P2 = [-G.ombroX, G.ombroY];
  const ombroD: P2 = [G.ombroX, G.ombroY];
  const pE = bracoPts(-1, ombroE, o.bracoE ?? 20, o.anteE ?? 12);
  const pD = bracoPts(1, ombroD, o.bracoD ?? 20, o.anteD ?? 12);
  const desMembro = (sB: number, P: { E: P2; M: P2; a2: number }) => {
    const om = sB === -1 ? ombroE : ombroD;
    const dirX = sB * Math.sin(P.a2), dirY = Math.cos(P.a2);
    membro(ctx, [[om[0] - sB * 96, om[1] + 26], [om[0] + sB * 10, om[1] + 34], P.E, [P.M[0] - dirX * 12, P.M[1] - dirY * 12]], 122, 88, vm, ink);
  };
  desMembro(-1, pE);
  desMembro(1, pD);

  // ---------------- tronco
  const topo = G.topoTorso - resp * 0.5;
  const baixo = G.barra;
  const tronco = troncoPts(topo, baixo, ml, G.meiaLargOmbro + pf * 8);
  pintado(ctx, tronco, vm, vmS, [-0.45, -0.9]);
  suave(ctx, tronco, true);
  ctx.strokeStyle = INK; ctx.lineWidth = ink; ctx.stroke();

  if (costas && det) traco(ctx, [[0, topo + 40], [6, topo + 200], [0, baixo - 70]], ink, alpha(vmS, 0.7));

  // barra de pelo
  if (det) {
    const by = G.barra - 4;
    const barra: P2[] = [
      [-ml * 0.96, by - 26], [-ml * 0.5, by - 14], [0, by - 6], [ml * 0.5, by - 14], [ml * 0.96, by - 26],
      [ml * 0.98, by + 34], [ml * 0.55, by + 54], [0, by + 62], [-ml * 0.55, by + 54], [-ml * 0.98, by + 34],
    ];
    pintado(ctx, barra, br, brS, [0, -1]);
    suave(ctx, barra, true);
    ctx.strokeStyle = INK; ctx.lineWidth = ink; ctx.stroke();
    ctx.save();
    suave(ctx, barra, true); ctx.clip();
    ctx.strokeStyle = alpha(brS, 0.75); ctx.lineWidth = ink * 0.5;
    for (let i = 0; i < 16; i++) {
      ctx.beginPath();
      ctx.arc((-ml * 0.94) + i * (1.88 * ml / 15), by + 10, 30, rad(246), rad(294));
      ctx.stroke();
    }
    ctx.restore();
  }

  // faixa central de pelo (frente)
  if (det && !costas) {
    const faixa: P2[] = [
      [(pf * 10 - 42), topo - 10], [(pf * 10 + 42), topo - 10], [(pf * 8 + 34), topo + 150], [(pf * 8 - 30), topo + 170],
    ];
    pintado(ctx, faixa, br, brS, [-0.3, -0.9]);
    suave(ctx, faixa, true);
    ctx.strokeStyle = INK; ctx.lineWidth = ink * 0.85; ctx.stroke();
  }

  // cinto
  const cy = G.cinto;
  ctx.save();
  suave(ctx, tronco, true); ctx.clip();
  ctx.beginPath();
  ctx.moveTo(-ml - 30, cy + 6);
  ctx.lineTo(ml + 30, cy - 14);
  ctx.lineTo(ml + 30, cy + G.cintoH - 6);
  ctx.lineTo(-ml - 30, cy + G.cintoH + 14);
  ctx.closePath();
  ctx.fillStyle = chapado ? shade(chapado, 0.5) : COR.preto; ctx.fill();
  if (det) { ctx.strokeStyle = INK; ctx.lineWidth = ink; ctx.stroke(); }
  ctx.restore();
  if (det) {
    const bx = pf * 14, by = cy + G.cintoH * 0.5;
    if (!costas) {
      const bw = 66, bh = 46, r = 10;
      const rr = (w2: number, h2: number): P2[] => {
        const pts: P2[] = [];
        for (const [cx2, cy2, a0] of [[w2 - r, -h2 + r, -90], [w2 - r, h2 - r, 0], [-w2 + r, h2 - r, 90], [-w2 + r, -h2 + r, 180]])
          for (let i = 0; i <= 6; i++) {
            const a = rad(a0 + (90 * i) / 6);
            pts.push([bx + cx2 + r * Math.cos(a), by + cy2 + r * Math.sin(a)]);
          }
        return pts;
      };
      forma(ctx, rr(bw, bh), COR.dourado, ink * 1.1);
      forma(ctx, rr(bw - 17, bh - 15), chapado ? shade(chapado, 0.4) : COR.preto, ink * 0.8);
      // fivela (pino)
      traco(ctx, [[bx, by], [bx + 22, by]], 9, COR.dourado);
      elipse(ctx, bx - 26, by - 16, 16, 7, alpha("#fff3c8", 0.5), 0, -0.3);
    } else {
      elipse(ctx, bx, by, 50, 30, COR.dourado, ink * 1.1);
    }
  }

  // ---------------- cabeça (barba cobre o peito)
  ctx.save();
  ctx.translate(0, OLHOS_Y);
  if (o.headTilt) ctx.rotate(rad(o.headTilt));
  if (costas) desenharCabecaCostas(ctx, CABECA_W, o, ink, chapado);
  else if (vista === "lado") desenharCabecaPerfil(ctx, CABECA_W, o, ink, chapado);
  else desenharCabeca(ctx, CABECA_W, {
    expr, t, olhar: o.olhar ?? 0, boca: o.boca ?? 0, piscada: o.piscada ?? 0,
    rubor: o.rubor, ladoTouca: o.ladoTouca ?? 1, perfil: pf,
  });
  ctx.restore();

  // ---------------- mãos na frente
  const mao = (sB: number, P: { M: P2; a2: number }, abre: number, polegar: number) => {
    const dirX = sB * Math.sin(P.a2), dirY = Math.cos(P.a2);
    const ang2 = Math.atan2(dirY, dirX) + Math.PI / 2;
    if (!det) return;
    ctx.save();
    ctx.translate(P.M[0], P.M[1] + 6);
    ctx.rotate(ang2);
    elipse(ctx, 0, 0, 76, 54, br, ink * 0.95);
    ctx.restore();
    desenharLuva(ctx, P.M[0] + dirX * 54, P.M[1] + 8 + dirY * 54, 44, ang2 * 0.7, abre, polegar, sB, ink);
  };
  if ((o.saco ?? 0) <= 0.01 || o.seguraSaco) mao(-1, pE, o.abreE ?? 0.25, 0);
  mao(1, pD, o.abreD ?? 0.25, o.polegar ?? 0);

  ctx.restore();
}

/** membro afilado (braço/perna): largura w0 no início, w1 no fim, centroline suavizada */
function membro(ctx: C2D, pts: P2[], w0: number, w1: number, cor: string, ink: number) {
  // amostra a linha central com Catmull-Rom e muitos pontos (evita estouro de curva)
  const n = pts.length;
  const at = (i: number) => pts[Math.max(0, Math.min(n - 1, i))];
  const centro: P2[] = [];
  const passos = 14;
  for (let i = 0; i < n - 1; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    for (let k = 0; k < passos; k++) {
      const u = k / passos, u2 = u * u, u3 = u2 * u;
      const cx = 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * u + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * u2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * u3);
      const cy = 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * u + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * u2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * u3);
      centro.push([cx, cy]);
    }
  }
  centro.push(pts[n - 1]);
  const m = centro.length;
  const esq: P2[] = [], dir: P2[] = [];
  for (let i = 0; i < m; i++) {
    const p = centro[i], a = centro[Math.max(0, i - 1)], b = centro[Math.min(m - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    const w = lerp(w0, w1, i / (m - 1)) / 2;
    esq.push([p[0] - (dy / l) * w, p[1] + (dx / l) * w]);
    dir.push([p[0] + (dy / l) * w, p[1] - (dx / l) * w]);
  }
  ctx.beginPath();
  const contorno = [...esq, ...dir.reverse()];
  contorno.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
  ctx.closePath();
  ctx.fillStyle = cor; ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = ink; ctx.lineJoin = "round"; ctx.lineCap = "round"; ctx.stroke();
}

function bracoPts(s: number, ombro: P2, ang: number, ante: number) {
  // ang: 0 = braço caído, 90 = horizontal, 160 = para cima.
  // ante: dobra do cotovelo em graus (positivo = antebraço sobe/entra na direção do corpo).
  const a1 = rad(ang), a2 = rad(ang + ante);
  const LU = 130, LF = 128;
  const E: P2 = [ombro[0] + s * Math.sin(a1) * LU, ombro[1] + Math.cos(a1) * LU];
  const M: P2 = [E[0] + s * Math.sin(a2) * LF, E[1] + Math.cos(a2) * LF];
  return { E, M, a1, a2 };
}

function desenharBota(ctx: C2D, fx: number, fy: number, ink: number, fivela: boolean, chapado?: string, lado = 1) {
  const cor = chapado ? shade(chapado, 0.4) : COR.bota;
  const bota: P2[] = [
    [fx - 96, fy - 78], [fx + 96, fy - 78], [fx + 112, fy - 24], [fx + 86, fy + 2],
    [fx - 30, fy + 6], [fx - 104, fy - 4], [fx - 116, fy - 30],
  ];
  pintado(ctx, bota, cor, chapado ? shade(chapado, 0.28) : COR.botaSombra, [-0.4, -0.9]);
  suave(ctx, bota, true);
  ctx.strokeStyle = INK; ctx.lineWidth = ink; ctx.stroke();
  if (!chapado) {
    elipse(ctx, fx + 2, fy - 62, 46, 11, alpha("#ffffff", 0.13));
    // cano com tira e fivela dourada
    const bx = fx + lado * 10;
    ctx.beginPath();
    ctx.ellipse(bx, fy - 56, 40, 19, 0, 0, TAU);
    ctx.strokeStyle = shade(COR.dourado, 0.85); ctx.lineWidth = ink * 0.7; ctx.stroke();
    elipse(ctx, bx, fy - 56, 16, 9, COR.dourado, ink * 0.6);
    elipse(ctx, bx, fy - 56, 8, 4, shade(cor, 0.75));
    // solado
    const solado: P2[] = [[fx - 108, fy - 14], [fx + 90, fy - 14], [fx + 100, fy + 4], [fx - 96, fy + 6]];
    pintado(ctx, solado, "#2a211b", "#17110d", [-0.4, -0.9]);
    suave(ctx, solado, true);
    ctx.strokeStyle = INK; ctx.lineWidth = ink * 0.8; ctx.stroke();
  }
}

export function desenharLuva(ctx: C2D, x: number, y: number, r: number, rot: number, aberta: number, polegar: number, lado: number, ink: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  const vm = COR.luva, vmS = shade(COR.luva, 0.72);
  const palma = blobPts(0, 0, r * 0.92, r, { seed: 44, nTop: 2.4, nBot: 2.3 });
  pintado(ctx, palma, vm, vmS, [-0.5, -0.85]);
  suave(ctx, palma, true);
  ctx.strokeStyle = INK; ctx.lineWidth = ink * 1.1; ctx.stroke();
  for (let i = 0; i < 4; i++) {
    const a = rad(-42 + i * 27) * lado;
    const l = r * (1.0 + 0.22 * aberta * (0.55 + 0.45 * Math.sin(i * 1.9)));
    traco(ctx, [[Math.sin(a) * r * 0.58 * lado, -Math.cos(a) * r * 0.6], [Math.sin(a) * l * lado, -Math.cos(a) * l]], r * 0.46, vm, ink * 0.8);
  }
  const pa = rad(-62 - polegar * 26) * lado;
  traco(ctx, [[-lado * r * 0.44, r * 0.16], [-lado * Math.cos(pa) * r * 1.0, -Math.sin(pa) * r * 1.0 + r * 0.16]], r * 0.5, vm, ink * 0.8);
  elipse(ctx, -r * 0.3 * lado, -r * 0.34, r * 0.22, r * 0.3, alpha("#ffffff", 0.14));
  ctx.restore();
}

function desenharSaco(ctx: C2D, abre: number, ink: number, chapado?: string) {
  ctx.save();
  ctx.globalAlpha = clamp(abre * 1.4);
  const sx = -290, sy = 665;
  ctx.translate(0, (1 - abre) * 160);
  const saco = blobPts(sx, sy, 210, 235, { seed: 31, nTop: 2.5, nBot: 2.1, wob: 0.06 });
  pintado(ctx, saco, chapado ? shade(chapado, 0.8) : "#c8452a", shade(chapado ?? "#c8452a", 0.55), [-0.5, -0.85]);
  suave(ctx, saco, true);
  ctx.strokeStyle = INK; ctx.lineWidth = ink * 1.2; ctx.stroke();
  if (!chapado) {
    elipse(ctx, sx + 96, sy - 186, 64, 40, "#e2b46a", ink);
    ctx.strokeStyle = alpha("#a97a36", 0.9); ctx.lineWidth = ink * 0.7;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(sx + 96 - 30 + i * 30, sy - 190, 17, rad(200), rad(340));
      ctx.stroke();
    }
    presentinho(ctx, sx + 128, sy - 236, 46, ink, 0.24, "#2f9e5e");
    presentinho(ctx, sx + 176, sy - 196, 40, ink, -0.12, "#3a6fd1");
    presentinho(ctx, sx + 74, sy - 258, 36, ink, 0.06, "#d9467a");
  }
  ctx.restore();
}

export function presentinho(ctx: C2D, x: number, y: number, s: number, ink: number, rot = 0, cor = "#2f9e5e") {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  const caixa: P2[] = [[-s, -s * 0.62], [s, -s * 0.62], [s, s * 0.92], [-s, s * 0.92]];
  pintado(ctx, caixa, cor, shade(cor, 0.68), [-0.4, -0.85]);
  suave(ctx, caixa, true);
  ctx.strokeStyle = INK; ctx.lineWidth = ink * 0.7; ctx.stroke();
  traco(ctx, [[0, -s * 0.62], [0, s * 0.92]], s * 0.26, "#f6d34a");
  traco(ctx, [[-s, -s * 0.18], [s, -s * 0.18]], s * 0.26, "#f6d34a");
  for (const d of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(d * s * 0.42, -s * 0.8, s * 0.34, s * 0.2, rad(d * -30), 0, TAU);
    ctx.fillStyle = "#f6d34a"; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = ink * 0.55; ctx.stroke();
  }
  ctx.restore();
}

// ---------------------------------------------------------------- vistas alternativas
function desenharCabecaCostas(ctx: C2D, w: number, o: NoelOpts, ink: number, chapado?: string) {
  const br = COR.branco, brS = COR.brancoSombra;
  // massa de barba vista por trás (cabelo branco + barba)
  const cabeleira: P2[] = [
    [-0.5, -0.26], [-0.7, -0.1], [-0.84, 0.16], [-0.86, 0.4], [-0.78, 0.66], [-0.62, 0.88], [-0.42, 0.98],
    [-0.26, 1.1], [-0.12, 1.04], [0, 1.14], [0.12, 1.04], [0.26, 1.1], [0.42, 0.98], [0.62, 0.88],
    [0.78, 0.66], [0.86, 0.4], [0.84, 0.16], [0.7, -0.1], [0.5, -0.26], [0.32, -0.38], [0, -0.42], [-0.32, -0.38],
  ].map(([x, y]) => [x * w, y * w] as P2);
  pintado(ctx, cabeleira, chapado ? shade(chapado, 0.4) : br, brS, [-0.4, -0.9]);
  suave(ctx, cabeleira, true);
  ctx.strokeStyle = INK; ctx.lineWidth = ink; ctx.stroke();
  ctx.save();
  suave(ctx, cabeleira, true); ctx.clip();
  ctx.lineCap = "round";
  for (let i = 0; i < 14; i++) {
    const a = rad(-95 + i * 13.5);
    const x0 = Math.cos(a) * 0.3 * w, y0 = 0.4 * w + Math.sin(a) * 0.3 * w;
    ctx.strokeStyle = alpha(brS, 0.4); ctx.lineWidth = w * 0.024;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(Math.cos(a) * 0.6 * w, 0.44 * w + Math.sin(a) * 0.62 * w, Math.cos(a) * 0.74 * w, 0.4 * w + Math.sin(a) * 0.78 * w);
    ctx.stroke();
  }
  for (let i = 0; i < 7; i++) {
    ctx.strokeStyle = alpha(brS, 0.5); ctx.lineWidth = ink * 1.3;
    ctx.beginPath();
    ctx.arc((-0.42 + i * 0.14) * w, 0.92 * w, 0.085 * w, rad(238), rad(302));
    ctx.stroke();
  }
  ctx.restore();
  if (!chapado) desenharTouca(ctx, w, { lado: o.ladoTouca ?? 1, balanco: Math.sin((o.t ?? 0) * 2.2) * 0.4, aba: 0 });
}

function desenharCabecaPerfil(ctx: C2D, w: number, o: NoelOpts, ink: number, chapado?: string) {
  const pe = COR.pele, peS = COR.peleSombra, br = COR.branco, brS = COR.brancoSombra;
  const C = (pts: [number, number][]) => pts.map(([x, y]) => [x * w, y * w] as P2);
  // ---- massa de barba/cabelo (fundo)
  const barbaTras = C([
    [-0.46, -0.2], [-0.64, 0.06], [-0.74, 0.32], [-0.72, 0.58], [-0.58, 0.78], [-0.36, 0.9], [-0.1, 0.94],
    [0.06, 0.8], [-0.06, 0.6], [-0.26, 0.44], [-0.38, 0.2], [-0.36, -0.04],
  ]);
  pintado(ctx, barbaTras, chapado ? shade(chapado, 0.4) : br, brS, [-0.4, -0.9]);
  suave(ctx, barbaTras, true);
  ctx.strokeStyle = INK; ctx.lineWidth = ink; ctx.stroke();

  // ---- rosto de perfil (focinho para a direita)
  const rosto = C([
    [-0.36, -0.4], [-0.06, -0.5], [0.2, -0.46], [0.34, -0.32], [0.4, -0.14], [0.44, 0.02],
    [0.5, 0.1], [0.52, 0.16], [0.44, 0.2], [0.42, 0.26], [0.36, 0.32], [0.24, 0.36],
    [0.06, 0.32], [-0.16, 0.22], [-0.3, 0.02], [-0.38, -0.2],
  ]);
  pintado(ctx, rosto, chapado ? shade(chapado, 0.5) : pe, peS, [-0.5, -0.85]);
  suave(ctx, rosto, true);
  ctx.strokeStyle = INK; ctx.lineWidth = ink; ctx.stroke();

  if (!chapado) {
    // rubor
    elipse(ctx, 0.24 * w, 0.2 * w, 0.085 * w, 0.05 * w, alpha("#e9836a", 0.38));

    // ---- olho + óculos
    const ex = 0.17 * w, ey = -0.06 * w;
    if (o.expr === "rindo") {
      ctx.beginPath(); ctx.arc(ex, ey + 0.04 * w, 0.075 * w, rad(203), rad(337));
      ctx.strokeStyle = INK; ctx.lineWidth = ink * 2.2; ctx.lineCap = "round"; ctx.stroke();
    } else {
      elipse(ctx, ex, ey, 0.062 * w, 0.072 * w, "#fdf9f0");
      const ir = o.expr === "opa" ? 0.034 : 0.03;
      elipse(ctx, ex + 0.02 * w, ey + 0.006 * w, ir * w, ir * 1.1 * w, COR.olho);
      elipse(ctx, ex + 0.03 * w, ey - 0.016 * w, 0.011 * w, 0.013 * w, "#ffffff");
    }
    ctx.beginPath(); ctx.ellipse(ex, ey, 0.145 * w, 0.135 * w, 0, 0, TAU);
    ctx.fillStyle = alpha(COR.lens, 0.26); ctx.fill();
    ctx.strokeStyle = "#a9adb2"; ctx.lineWidth = ink * 2; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(ex - 0.14 * w, ey - 0.005 * w);
    ctx.quadraticCurveTo(ex - 0.26 * w, ey - 0.08 * w, ex - 0.3 * w, ey - 0.14 * w);
    ctx.strokeStyle = "#a2a6aa"; ctx.lineWidth = ink * 1.4; ctx.stroke();

    // ---- sobrancelha
    const bx = 0.16 * w, by = -0.215 * w;
    const brow: P2[] = [];
    for (const [cx2, cy2, rx, ry, rot] of [[bx - 0.05 * w, by, 0.075 * w, 0.04 * w, -0.18], [bx + 0.06 * w, by - 0.008 * w, 0.062 * w, 0.038 * w, 0.22]] as [number, number, number, number, number][]) {
      for (let i = 0; i < 12; i++) {
        const a = rad((i / 12) * 360);
        const px = Math.cos(a) * rx, py = Math.sin(a) * ry;
        brow.push([cx2 + px * Math.cos(rot) - py * Math.sin(rot), cy2 + px * Math.sin(rot) + py * Math.cos(rot)]);
      }
    }
    ctx.beginPath(); brow.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.closePath();
    ctx.fillStyle = br; ctx.fill();
    ctx.strokeStyle = br; ctx.lineWidth = ink * 2.2; ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineWidth = ink * 0.8; ctx.stroke();

    // ---- nariz (redondo, na ponta do focinho)
    const nariz = blobPts(0.47 * w, 0.1 * w, 0.085 * w, 0.075 * w, { seed: 9 });
    pintado(ctx, nariz, "#fabfa6", "#e08b76", [-0.4, -0.85]);
    suave(ctx, nariz, true);
    ctx.strokeStyle = INK; ctx.lineWidth = ink * 0.85; ctx.stroke();

    // ---- bigode de perfil
    const big1 = C([[0.2, 0.22], [0.32, 0.18], [0.44, 0.2], [0.5, 0.25], [0.42, 0.31], [0.28, 0.3], [0.2, 0.27]]);
    pintado(ctx, big1, br, brS, [-0.4, -0.8]);
    suave(ctx, big1, true);
    ctx.strokeStyle = INK; ctx.lineWidth = ink * 0.85; ctx.stroke();
    const big2 = C([[0.1, 0.26], [0.2, 0.21], [0.32, 0.22], [0.36, 0.28], [0.28, 0.34], [0.16, 0.34], [0.1, 0.31]]);
    pintado(ctx, big2, br, brS, [-0.4, -0.8]);
    suave(ctx, big2, true);
    ctx.strokeStyle = INK; ctx.lineWidth = ink * 0.85; ctx.stroke();

    // ---- boca
    const ab = clamp(o.boca ?? 0);
    if (o.expr === "rindo" || ab > 0.1) {
      elipse(ctx, 0.36 * w, 0.37 * w, 0.085 * w, 0.06 * w, "#5a1218", ink);
      elipse(ctx, 0.36 * w, 0.35 * w, 0.07 * w, 0.028 * w, "#fffdf6");
      elipse(ctx, 0.37 * w, 0.4 * w, 0.045 * w, 0.024 * w, COR.lingua);
    } else if (o.expr === "triste") {
      ctx.beginPath(); ctx.arc(0.38 * w, 0.41 * w, 0.06 * w, rad(203), rad(337));
      ctx.strokeStyle = COR.boca; ctx.lineWidth = ink * 2; ctx.lineCap = "round"; ctx.stroke();
    } else if (o.expr === "bravo") {
      traco(ctx, [[0.3 * w, 0.37 * w], [0.4 * w, 0.35 * w]], ink * 2, COR.boca);
    } else {
      ctx.beginPath(); ctx.arc(0.38 * w, 0.35 * w, 0.065 * w, rad(20), rad(150));
      ctx.strokeStyle = COR.boca; ctx.lineWidth = ink * 2; ctx.lineCap = "round"; ctx.stroke();
    }

    // ---- barba da frente (do queixo para baixo)
    const barbaFrente = C([
      [0.42, 0.42], [0.42, 0.6], [0.34, 0.78], [0.22, 0.92], [0.02, 1.0], [-0.18, 0.98], [-0.4, 0.88],
      [-0.58, 0.72], [-0.62, 0.5], [-0.56, 0.34], [-0.42, 0.3], [-0.22, 0.34], [-0.02, 0.37], [0.2, 0.38],
    ]);
    pintado(ctx, barbaFrente, br, brS, [-0.5, -0.9]);
    suave(ctx, barbaFrente, true);
    ctx.strokeStyle = INK; ctx.lineWidth = ink; ctx.stroke();
    ctx.save();
    suave(ctx, barbaFrente, true); ctx.clip();
    for (let i = 0; i < 6; i++) {
      ctx.strokeStyle = alpha(brS, 0.4); ctx.lineWidth = ink * 1.2;
      ctx.beginPath();
      ctx.arc((-0.36 + i * 0.14) * w, 0.86 * w, 0.075 * w, rad(238), rad(302));
      ctx.stroke();
    }
    ctx.restore();

    // ---- touca
    desenharTouca(ctx, w, { lado: o.ladoTouca ?? 1, balanco: Math.sin((o.t ?? 0) * 2.2) * 0.4, aba: o.expr === "bravo" ? 0.8 : 0 });
  }
}

/** pinheiro de natal */
export function pinheiro(ctx: C2D, x: number, y: number, s: number, o: { enfeites?: number; t?: number; aceso?: number } = {}) {
  const ink = Math.max(2, s * 0.014);
  traco(ctx, [[x, y], [x, y - s * 0.18]], s * 0.085, "#6b4630", ink);
  for (let i = 0; i < 4; i++) {
    const w = s * (0.44 - i * 0.088);
    const cy = y - s * 0.12 - i * s * 0.2;
    const tri: P2[] = [[x - w, cy], [x + w, cy], [x, cy - s * 0.36]];
    pintado(ctx, tri, i % 2 ? "#1f7a4d" : "#26935c", "#12583a", [-0.5, -0.85]);
    suave(ctx, tri, true);
    ctx.strokeStyle = INK; ctx.lineWidth = ink; ctx.stroke();
  }
  const n = o.enfeites ?? 11;
  const aceso = o.aceso ?? 0;
  for (let i = 0; i < n; i++) {
    const camada = i % 3;
    const w = s * (0.34 - camada * 0.088);
    const cy = y - s * 0.16 - camada * s * 0.19 + hash(i) * s * 0.1;
    const px = x + (hash(i + 30) - 0.5) * 2 * w * 0.8;
    elipse(ctx, px, cy, s * 0.028, s * 0.028, ["#e8433f", "#f6c944", "#4aa8e0"][i % 3], ink * 0.6);
    if (aceso > 0) {
      const pisca = 0.55 + 0.45 * Math.sin((o.t ?? 0) * 5 + i * 2.1);
      brilho(ctx, px, cy, s * 0.075, ["#ffd86b", "#ff7b6b", "#7fd8ff"][i % 3], 0.55 * aceso * pisca);
    }
  }
  estrela(ctx, x, y - s * 0.12 - 3 * s * 0.2 - s * 0.36 + s * 0.02, s * 0.1, aceso > 0 ? alpha("#ffe08a", 0.95) : alpha("#ffe08a", 0.5));
}


/** pontos do corpo em coordenadas de CENA (mesma origem de desenharNoel) */
export function pontosNoel(x: number, y: number, altura: number, o: NoelOpts = {}) {
  const k = altura / 1000;
  const toScene = (px: number, py: number): P2 => [x + px * k, y - altura + py * k];
  const braco = (s: number, ang: number, ante: number) => {
    const ombro: P2 = [s * G.ombroX, G.ombroY];
    const { E, M, a2 } = bracoPts(s, ombro, ang, ante);
    // centro da luva (mesma conta de desenharNoel)
    const lx = M[0] + s * Math.sin(a2) * 46, ly = M[1] + 8 + Math.cos(a2) * 52;
    return { ombro: toScene(ombro[0], ombro[1]), cotovelo: toScene(E[0], E[1]), pulso: toScene(M[0], M[1]), luva: toScene(lx, ly) };
  };
  return {
    olhos: toScene(0, OLHOS_Y),
    boca: toScene(0, OLHOS_Y + 0.35 * CABECA_W),
    touca: toScene(0, OLHOS_Y - 0.55 * CABECA_W),
    cinto: toScene(0, G.cinto + G.cintoH * 0.5),
    pe: toScene(0, 980),
    maoE: braco(-1, o.bracoE ?? 20, o.anteE ?? 12),
    maoD: braco(1, o.bracoD ?? 20, o.anteD ?? 12),
  };
}
