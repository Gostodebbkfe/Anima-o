/**
 * Animação 2 — layout novo + cenário da entrega de presentes.
 * 1080×1920, 30 fps, ~60,5 s.
 */
import {
  C2D, P2, TAU, alpha, clamp, lerp, rad, ss, easeOut, easeOutBack, brilho, elipse, estrela, suave, pintado,
} from "../natal/engine/util";
import { ALT, LARG, camera, neve, textoForte } from "../natal/engine/cena";
import { CENAS2, DURACAO2 } from "./roteiro2";
import { COR2, desenharNoel2, casaNoite, menino, placaNatal, treno } from "./engine/noel2";

/* ------------------------------- utilidades ------------------------------- */
function fundo(ctx: C2D) {
  const g = ctx.createLinearGradient(0, 0, 0, ALT);
  g.addColorStop(0, "#071429");
  g.addColorStop(0.5, "#0b1c39");
  g.addColorStop(1, "#060d1c");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, LARG, ALT);
}

const quebrar = (txt: string, max: number) => {
  const out: string[] = [];
  let linha = "";
  for (const p of txt.split(" ")) {
    if ((linha + " " + p).trim().length > max) {
      if (linha) out.push(linha.trim());
      linha = p;
    } else linha += " " + p;
  }
  if (linha.trim()) out.push(linha.trim());
  return out;
};

export function legenda2(ctx: C2D, txt: string, t: number, t0: number, t1: number, y = 1770, tam = 46) {
  const a = Math.min(1, Math.max(0, Math.min((t - t0) * 3, (t1 - t) * 3)));
  if (a <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = a;
  const g = ctx.createLinearGradient(0, y - 300, 0, ALT);
  g.addColorStop(0, "rgba(5,9,18,0)");
  g.addColorStop(0.45, "rgba(5,9,18,0.42)");
  g.addColorStop(1, "rgba(5,9,18,0.66)");
  ctx.fillStyle = g;
  ctx.fillRect(0, y - 300, LARG, ALT - (y - 300));
  quebrar(txt, 28).forEach((l, i) => {
    textoForte(ctx, l, LARG / 2, y + i * tam * 1.24, tam, "#fffdf6", "#1a120e", 0.28);
  });
  ctx.restore();
}

export function fala2(t: number, a: number, b: number) {
  if (t < a || t > b) return 0;
  const u = (t - a) / (b - a);
  const base = Math.sin(u * Math.PI * 3.2) * 0.5 + 0.5;
  const syl = Math.pow(Math.abs(Math.sin(u * Math.PI * 7.4)), 1.6);
  return clamp(base * 0.4 + syl * 0.7);
}

/** título no topo com faixa suave para não colidir com o cenário */
function tituloTopo(ctx: C2D, txt: string, tam = 84, cor = "#fff6da", y = 196) {
  const g = ctx.createLinearGradient(0, 0, 0, y + 190);
  g.addColorStop(0, "rgba(4,8,16,0.8)");
  g.addColorStop(0.6, "rgba(4,8,16,0.34)");
  g.addColorStop(1, "rgba(5,9,18,0)");
  ctx.save();
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, LARG, y + 190);
  ctx.restore();
  textoForte(ctx, txt, LARG / 2, y, tam, cor, "#3d2521", 0.22);
}

/* ------------------------------ cenário base ------------------------------ */
function cenario(ctx: C2D, t: number, o: { porta?: number; janela?: number; y?: number } = {}) {
  casaNoite(ctx, {
    t, portaAberta: o.porta ?? 0, janelaAcesa: o.janela ?? 1,
    largura: LARG, altura: ALT,
  });
}

function neveChao(ctx: C2D, y: number) {
  const p: P2[] = [
    [-200, y + 40], [LARG * 0.2, y - 18], [LARG * 0.55, y + 10], [LARG * 0.8, y - 24], [LARG + 200, y + 20],
    [LARG + 200, ALT + 200], [-200, ALT + 200],
  ];
  pintado(ctx, p, "#fbfdff", "#dbe7f7", [0, -1]);
  suave(ctx, p, true);
}

/** quintal da entrega: trenó, presentes e placa, tudo integrado ao chão */
function patio(ctx: C2D, t: number, o: { placa?: boolean; treno?: boolean } = {}) {
  // pinheiros e montes de neve nas laterais
  for (const [px, py, ph, pv] of [[80, 1560, 240, 1], [1010, 1540, 280, 0.9]] as [number, number, number, number][]) {
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(pv, pv);
    for (let i = 0; i < 4; i++) {
      const u = i / 4, lh = ph / 4 * 1.5, ly = -i * (ph / 4) * 0.62, lw = ph * 0.34 * (1 - u * 0.5);
      ctx.beginPath();
      ctx.moveTo(0, ly - lh);
      ctx.lineTo(lw, ly);
      ctx.lineTo(-lw, ly);
      ctx.closePath();
      ctx.fillStyle = i % 2 ? "#1c4a3a" : "#174234";
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, ly - lh);
      ctx.lineTo(lw * 1.02, ly);
      ctx.quadraticCurveTo(0, ly - lh * 0.28, -lw * 1.02, ly);
      ctx.closePath();
      ctx.fillStyle = alpha("#eef6ff", 0.92);
      ctx.fill();
    }
    ctx.restore();
  }
  // montes de neve
  elipse(ctx, 170, 1660, 250, 64, "#f2f8ff");
  elipse(ctx, 950, 1660, 280, 70, "#eef6ff");
  if (o.treno !== false) treno(ctx, 980, 1560, 0.5, t);
  // presentes no chão
  const caixas: [number, number, number, string][] = [
    [180, 1590, 80, "#2f9e5e"], [286, 1630, 62, "#3a6fd1"], [1000, 1630, 70, "#d9467a"],
  ];
  caixas.forEach(([bx, by, sz, cor], i) => {
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(-0.05 + i * 0.03);
    const g = ctx.createLinearGradient(-sz / 2, -sz / 2, sz / 2, sz / 2);
    g.addColorStop(0, alpha("#ffffff", 0.35));
    g.addColorStop(0.25, cor);
    g.addColorStop(1, "#1a4a30");
    ctx.fillStyle = cor;
    ctx.fillRect(-sz / 2, -sz / 2, sz, sz);
    ctx.fillStyle = alpha("#ffffff", 0.18);
    ctx.fillRect(-sz / 2, -sz / 2, sz, sz * 0.3);
    ctx.strokeStyle = "rgba(20,60,40,.7)";
    ctx.lineWidth = 3;
    ctx.strokeRect(-sz / 2, -sz / 2, sz, sz);
    ctx.fillStyle = "#f7d98a";
    ctx.fillRect(-sz * 0.09, -sz / 2, sz * 0.18, sz);
    ctx.fillRect(-sz / 2, -sz * 0.09, sz, sz * 0.18);
    ctx.restore();
  });
  if (o.placa !== false) placaNatal(ctx, 236, 1440, 296, t);
}

/* ---------------------------------- cenas -------------------------------- */
function cena1(ctx: C2D, t: number) {
  const tt = t - CENAS2[0].t0, u = tt / CENAS2[0].dur;
  camera(ctx, lerp(1.0, 0.92, easeOut(u)), 540, lerp(1060, 960, easeOut(u)), () => {
    cenario(ctx, t, { porta: 0, janela: 0.55 + 0.4 * Math.sin(t * 2) });
    neve(ctx, t, 90, 1.1, 3);
    brilho(ctx, 780, 400, 520, "#ffe9b8", 0.1);
  });
  ctx.save();
  const g = ctx.createLinearGradient(0, 0, 0, 470);
  g.addColorStop(0, "rgba(5,9,18,0.72)");
  g.addColorStop(0.7, "rgba(5,9,18,0.35)");
  g.addColorStop(1, "rgba(5,9,18,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, LARG, 470);
  ctx.restore();
  textoForte(ctx, "Um Natal com", 540, 176, 58, "#fff6da", "#3d2521", 0.2);
  textoForte(ctx, "Papai Noel", 540, 274, 92, "#ffd86b", "#3d2521", 0.22);
}

function cena2(ctx: C2D, t: number) {
  const tt = t - CENAS2[1].t0, u = tt / CENAS2[1].dur;
  camera(ctx, lerp(1.18, 1.1, easeOut(u)), lerp(500, 620, u), 1180, () => {
    cenario(ctx, t, { janela: 1 });
    neve(ctx, t, 55, 1, 7);
    const anda = ss(0.2, 4.6, tt);
    const x = lerp(150, 860, anda);
    const passo = Math.sin(tt * 7) * 0.9 * (anda > 0.02 && anda < 0.98 ? 1 : 0);
    // pegadas
    for (let i = 0; i < 12; i++) {
      const px = 170 + i * 62;
      if (px > x - 60) break;
      elipse(ctx, px, 1738, 30, 11, alpha("#c3d5ea", 0.75));
      elipse(ctx, px + 26, 1758, 30, 11, alpha("#c3d5ea", 0.55));
    }
    desenharNoel2(ctx, x, 1730, 900, {
      t, vista: "3q", expr: "feliz", saco: 1, seguraSaco: true,
      bracoE: 16, anteE: 6, bracoD: 34 + Math.sin(tt * 7) * 8, anteD: 22,
      passo, pulo: Math.abs(Math.sin(tt * 7)) * 0.018, inclina: 5,
      boca: fala2(t, CENAS2[1].t0 + 0.6, CENAS2[1].t0 + 3.4),
    });
  });
  tituloTopo(ctx, "Ho ho ho!", 92, "#ffd86b", 200);
}

function cena3(ctx: C2D, t: number) {
  const tt = t - CENAS2[2].t0, u = tt / CENAS2[2].dur;
  // giro em 4 tempos
  const g = clamp(tt / 4.2) * 4;
  const idx = Math.min(3, Math.floor(g));
  const fr = g - idx;
  const vista = (["3q", "lado", "costas", "frente"] as const)[idx];
  const prox = (["3q", "lado", "costas", "frente"] as const)[(idx + 1) % 4];
  const mix = ss(0.72, 1, fr);
  const perfil = vista === "3q" ? 0.5 : vista === "lado" ? 1 : 0;
  const perfilProx = prox === "3q" ? 0.5 : prox === "lado" ? 1 : 0;
  camera(ctx, 1.3, 540, 1080, () => {
    cenario(ctx, t, { porta: 0.35, janela: 1 });
    neve(ctx, t, 40, 0.8, 9);
    neveChao(ctx, 1560);
    // marcas de luz no chão
    brilho(ctx, 540, 1660, 380, "#ffe9b8", 0.12);
    // brilho de passagem entre vistas
    if (mix > 0.02) {
      brilho(ctx, 540, 1300, 420 * mix, "#cfe4ff", 0.16 * mix);
    }
    desenharNoel2(ctx, 540, 1640, 860, {
      t, vista, perfil: lerp(perfil, perfilProx, mix), expr: "feliz",
      bracoD: 34 + Math.sin(tt * 2) * 6, bracoE: 30 + Math.cos(tt * 2) * 6,
      boca: fala2(t, CENAS2[2].t0 + 0.8, CENAS2[2].t0 + 3.6),
    });
  });
  tituloTopo(ctx, "360°", 80, "#fff6da", 186);
  const nomes = ["3/4", "LADO", "COSTAS", "FRENTE"];
  const chipW = 150, gap = 12, total = nomes.length * chipW + (nomes.length - 1) * gap;
  nomes.forEach((nm, i) => {
    const cx = 540 - total / 2 + i * (chipW + gap) + chipW / 2;
    const ativo = i === idx;
    ctx.save();
    ctx.globalAlpha = ativo ? 1 : 0.62;
    ctx.fillStyle = ativo ? "rgba(240,185,63,0.22)" : "rgba(12,20,38,0.6)";
    ctx.strokeStyle = ativo ? "rgba(240,185,63,0.85)" : "rgba(159,180,216,0.3)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(cx - chipW / 2, 286, chipW, 60, 30);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = '700 31px "DejaVu Sans", sans-serif';
    ctx.fillStyle = ativo ? "#ffe08a" : "#c8d6ef";
    ctx.fillText(nm, cx, 317);
    ctx.restore();
  });
}

function cena4(ctx: C2D, t: number) {
  const tt = t - CENAS2[3].t0, u = tt / CENAS2[3].dur;
  camera(ctx, lerp(1.12, 1.2, easeOut(u)), 560, 1120, () => {
    cenario(ctx, t, { porta: 0.5, janela: 1 });
    neve(ctx, t, 45, 0.9, 12);
    neveChao(ctx, 1620);
    desenharNoel2(ctx, 560, 1700, 880, {
      t, vista: "3q", expr: "feliz", saco: 1,
      bracoD: 22, anteD: 16, inclina: 9,
      passo: Math.sin(tt * 5) * 0.4,
      boca: fala2(t, CENAS2[3].t0 + 0.5, CENAS2[3].t0 + 2.8),
    });
    // presentes caindo do saco
    for (let i = 0; i < 3; i++) {
      const k = ((tt * 0.6 + i * 0.33) % 1);
      const px = 330 + i * 40, py = 1500 + k * 120;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(Math.sin(tt * 3 + i) * 0.2);
      ctx.globalAlpha = 1 - k * 0.8;
      ctx.fillStyle = ["#2f9e5e", "#3a6fd1", "#d9467a"][i];
      ctx.fillRect(-24, -24, 48, 48);
      ctx.fillStyle = "#f0b93f";
      ctx.fillRect(-6, -24, 12, 48);
      ctx.restore();
    }
  });
  tituloTopo(ctx, "Carregando o saco", 66, "#fff6da", 196);
}

function cena5(ctx: C2D, t: number) {
  const tt = t - CENAS2[4].t0;
  camera(ctx, 1.22, 560, 1120, () => {
    cenario(ctx, t, { porta: 0.75, janela: 1 });
    neve(ctx, t, 40, 0.8, 14);
    neveChao(ctx, 1600);
    const aceno = Math.sin(tt * 5) * 0.5 + 0.5;
    desenharNoel2(ctx, 560, 1680, 900, {
      t, vista: "3q", perfil: 0.3, expr: "feliz",
      bracoD: 132 + aceno * 20, anteD: 10, abreD: 1,
      bracoE: 26, anteE: 12, headTilt: -3, olhar: -0.3,
      boca: fala2(t, CENAS2[4].t0 + 0.4, CENAS2[4].t0 + 2.6),
    });
  });
  tituloTopo(ctx, "Olá, criançada!", 72, "#ffd86b", 198);
}

function cena6(ctx: C2D, t: number) {
  const tt = t - CENAS2[5].t0;
  const pulo = Math.pow(Math.abs(Math.sin(tt * 2.4)), 2) * 0.34;
  camera(ctx, 1.18, 560, lerp(1130, 1040, pulo * 2), () => {
    cenario(ctx, t, { porta: 0.8, janela: 1 });
    neve(ctx, t, 55, 1, 16);
    neveChao(ctx, 1610);
    desenharNoel2(ctx, 560, 1690, 880, {
      t, vista: "frente", expr: "surpresa",
      pulo, bracoD: 122 + pulo * 40, bracoE: 118 + pulo * 40, anteD: -8, anteE: -8,
      abreD: 1, abreE: 1, boca: 1,
    });
    if (pulo > 0.02) {
      for (let i = 0; i < 10; i++) {
        const a = rad(i * 36);
        const d = 120 + pulo * 460;
        elipse(ctx, 560 + Math.cos(a) * d, 1690 + Math.sin(a) * d * 0.25, 14, 9, alpha("#ffffff", 0.8 * (1 - pulo * 2)));
      }
    }
  });
  tituloTopo(ctx, "Surpresa!", 80, "#8cf0a8", 198);
}

function cena7(ctx: C2D, t: number) {
  const tt = t - CENAS2[6].t0;
  camera(ctx, lerp(1.34, 1.46, easeOut(clamp(tt / 4.5))), 540, 940, () => {
    cenario(ctx, t, { porta: 0.6, janela: 1 });
    neve(ctx, t, 30, 0.7, 18);
    neveChao(ctx, 1450);
    desenharNoel2(ctx, 540, 1600, 880, {
      t, vista: "frente", expr: tt > 2.2 && tt < 2.9 ? "piscando" : "feliz",
      bracoD: 46, anteD: 30, bracoE: 40, anteE: 26, olhar: 0.2,
      boca: fala2(t, CENAS2[6].t0 + 0.5, CENAS2[6].t0 + 2.6),
    });
  });
  tituloTopo(ctx, "shhh…", 84, "#fff6da", 196);
}

function cena8(ctx: C2D, t: number) {
  const tt = t - CENAS2[7].t0;
  camera(ctx, lerp(1.12, 1.22, easeOut(tt / 5)), 540, 1180, () => {
    cenario(ctx, t, { porta: 0.25, janela: 0.5 });
    neve(ctx, t, 40, 0.7, 20);
    neveChao(ctx, 1620);
    brilho(ctx, 540, 1300, 620, "#7ea8ff", 0.1);
    desenharNoel2(ctx, 540, 1700, 860, {
      t, vista: "3q", perfil: 0.4, expr: "triste", ajoelhado: 1,
      bracoD: 30, anteD: 46, bracoE: 26, anteE: 40, headTilt: 6, olhar: -0.4,
      boca: fala2(t, CENAS2[7].t0 + 0.5, CENAS2[7].t0 + 2.6),
    });
  });
  tituloTopo(ctx, "Tem pedido que não cabe em caixa", 40, "#fff6da", 196);
}

function cena9(ctx: C2D, t: number) {
  const tt = t - CENAS2[8].t0, u = tt / CENAS2[8].dur;
  camera(ctx, lerp(1.02, 1.1, easeOut(u)), 540, 1120, () => {
    cenario(ctx, t, { porta: 1, janela: 1 });
    patio(ctx, t, { placa: false });
    neveChao(ctx, 1680);
    neve(ctx, t, 70, 1.1, 22);
    // brilho quente saindo da porta
    brilho(ctx, 400, 1300, 620, "#ffcf7a", 0.22);
    const entrega = ss(1.0, 3.4, tt);
    menino(ctx, 812, 1700, 470, {
      t, olhar: -0.7, boca: 0.35 * entrega, braco: 0.9,
    });
    desenharNoel2(ctx, 430, 1700, 880, {
      t, vista: "3q", perfil: 0.62, expr: "feliz",
      bracoD: 62 + entrega * 10, anteD: 34 - entrega * 8,
      bracoE: 30, anteE: 24, inclina: 6 + entrega * 4,
      olhar: 0.6, headTilt: 3,
      boca: fala2(t, CENAS2[8].t0 + 2.2, CENAS2[8].t0 + 4.0),
    });
    // presente sendo entregue
    const px = lerp(450, 700, easeOutBack(entrega));
    const py = lerp(1360, 1450, easeOut(entrega));
    if (entrega > 0.02) {
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(lerp(-0.25, 0.06, entrega));
      const s = 86;
      const g = ctx.createLinearGradient(-s / 2, -s / 2, s / 2, s / 2);
      g.addColorStop(0, "#3ddc84");
      g.addColorStop(0.6, "#2f9e5e");
      g.addColorStop(1, "#1a6b3e");
      ctx.fillStyle = g;
      ctx.fillRect(-s / 2, -s / 2, s, s);
      ctx.strokeStyle = "#14512d";
      ctx.lineWidth = 5;
      ctx.strokeRect(-s / 2, -s / 2, s, s);
      ctx.fillStyle = "#c8102e";
      ctx.fillRect(-s * 0.38, -s / 2 - 10, s * 0.76, 20);
      ctx.fillStyle = "#e8353f";
      ctx.fillRect(-s * 0.4, -s / 2 - 22, s * 0.36, 22);
      ctx.fillRect(s * 0.04, -s / 2 - 22, s * 0.36, 22);
      ctx.fillStyle = "#f7d98a";
      ctx.fillRect(-9, -s / 2, 18, s);
      ctx.fillRect(-s / 2, -9, s, 18);
      ctx.restore();
      brilho(ctx, px, py, 260, "#ffe9a8", 0.16);
    }
  });
  tituloTopo(ctx, "O presente troca de mãos", 42, "#fff6da", 190);
}

function cena10(ctx: C2D, t: number) {
  const tt = t - CENAS2[9].t0;
  const pulo = Math.pow(Math.abs(Math.sin(tt * 3.1)), 2);
  camera(ctx, lerp(1.0, 1.08, easeOut(tt / 5)), 540, 1120, () => {
    cenario(ctx, t, { porta: 1, janela: 1 });
    neve(ctx, t, 95, 1.3, 24);
    neveChao(ctx, 1640);
    menino(ctx, 860, 1660, 430, {
      t, olhar: -0.5, boca: 0.8 * pulo, braco: 0.3 + pulo * 0.9,
    });
    desenharNoel2(ctx, 470, 1670, 860, {
      t, vista: "3q", perfil: 0.35, expr: "feliz",
      pulo: pulo * 0.26, bracoD: 140 + pulo * 16, bracoE: 136 + pulo * 16,
      anteD: -4, anteE: -4, abreD: 1, abreE: 1,
      boca: fala2(t, CENAS2[9].t0 + 0.5, CENAS2[9].t0 + 3.4),
    });
    // confete de neve
    for (let i = 0; i < 16; i++) {
      const k = ((tt * 0.7 + i * 0.13) % 1);
      estrela(ctx, 180 + ((i * 97) % 720), 900 + k * 700, 8 + (i % 3) * 4, alpha("#fff3c4", 0.75 * (1 - k)), i);
    }
  });
  tituloTopo(ctx, "Ha ha ha!", 92, "#ffd86b", 200);
}

function cena11(ctx: C2D, t: number) {
  const tt = t - CENAS2[10].t0, u = clamp(tt / CENAS2[10].dur);
  camera(ctx, lerp(1.06, 0.98, easeOut(u)), 540, lerp(1140, 1020, easeOut(u)), () => {
    cenario(ctx, t, { porta: 1, janela: 1 });
    neve(ctx, t, 80, 1.2, 26);
    neveChao(ctx, 1620);
    // trenó e presentes junto à placa
    patio(ctx, t, { placa: true, treno: true });
    menino(ctx, 452, 1700, 400, { t, olhar: 0.7, boca: 0.5, braco: 0.9 });
    desenharNoel2(ctx, 790, 1700, 810, {
      t, vista: "3q", perfil: 0.4, expr: "feliz",
      bracoD: 118, anteD: 34, abreD: 1, bracoE: 28, anteE: 18,
      headTilt: -4, olhar: 0.5,
      boca: fala2(t, CENAS2[10].t0 + 1.0, CENAS2[10].t0 + 3.6),
    });
  });
  // cartão final: faixa escura com o título
  const a = ss(CENAS2[10].t0 + 3.0, CENAS2[10].t0 + 4.0, t);
  if (a > 0.01) {
    ctx.save();
    ctx.globalAlpha = a;
    const g = ctx.createLinearGradient(0, 0, 0, 520);
    g.addColorStop(0, "rgba(4,8,16,0.92)");
    g.addColorStop(0.72, "rgba(4,8,16,0.72)");
    g.addColorStop(1, "rgba(4,8,16,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, LARG, 520);
    textoForte(ctx, "Feliz Natal!", 540, 250, 116, "#ffd86b", "#3d2521", 0.2);
    textoForte(ctx, "Um Natal com Papai Noel", 540, 372, 48, "#fff6da", "#3d2521", 0.24);
    ctx.restore();
  }
}

const CENAS_FN2 = [cena1, cena2, cena3, cena4, cena5, cena6, cena7, cena8, cena9, cena10, cena11];

export function desenharQuadro2(ctx: C2D, t: number) {
  fundo(ctx);
  let idx = 0;
  for (let i = 0; i < CENAS2.length; i++) if (t >= CENAS2[i].t0 - 1e-6) idx = i;
  const c = CENAS2[Math.min(idx, CENAS2.length - 1)];
  CENAS_FN2[Math.min(idx, CENAS_FN2.length - 1)](ctx, t);
  if (c.n < 11) legenda2(ctx, c.legenda, t, c.t0 + 0.3, c.t0 + c.dur - 0.2);
}

export const DUR2 = DURACAO2;
export { CENAS2 };
