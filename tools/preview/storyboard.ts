// Gera a folha de storyboard aprovada (PNG) com quadros reais da animação.
import { createCanvas, GlobalFonts } from "@napi-rs/canvas";
import * as fs from "fs";
import { desenharQuadro } from "../../src/natal/anim";
import { CENAS, DURACAO, MENSAGENS } from "../../src/natal/roteiro";

GlobalFonts.registerFromPath("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", "Story Bold");
GlobalFonts.registerFromPath("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", "Story");

const FACETA_LABEL: Record<string, string> = {
  turnaround: "turnaround", expressão: "expressão", pose: "pose", detalhe: "detalhe", paleta: "paleta",
};
const FACETA_COR: Record<string, string> = {
  turnaround: "#8cf0a8", expressão: "#ffd86b", pose: "#9fc3ff", detalhe: "#ffb3a1", paleta: "#e6b3ff",
};

const COLS = 3, ROWS = 4;
const PW = 300, PH = Math.round((PW * 1920) / 1080); // painel do quadro
const CARD_W = 660, CARD_H = PH + 470;
const PAD = 40, GAP = 26;
const HEADER = 300, FOOTER = 260;
const W = PAD * 2 + COLS * CARD_W + (COLS - 1) * GAP;
const H = HEADER + ROWS * CARD_H + (ROWS - 1) * GAP + FOOTER;

const cv = createCanvas(W, H);
const ctx = cv.getContext("2d") as unknown as CanvasRenderingContext2D;

// ------------------------------------------------------------------ fundo
const bg = ctx.createLinearGradient(0, 0, 0, H);
bg.addColorStop(0, "#0d1730");
bg.addColorStop(0.5, "#101c38");
bg.addColorStop(1, "#0a1226");
ctx.fillStyle = bg;
ctx.fillRect(0, 0, W, H);

// estrelinhas decorativas
for (let i = 0; i < 220; i++) {
  const x = Math.random() * W, y = Math.random() * H;
  ctx.fillStyle = `rgba(255,255,255,${0.04 + Math.random() * 0.12})`;
  ctx.beginPath(); ctx.arc(x, y, Math.random() * 1.8 + 0.4, 0, Math.PI * 2); ctx.fill();
}

// ------------------------------------------------------------------ cabeçalho
ctx.textAlign = "center";
ctx.textBaseline = "middle";

ctx.font = "bold 22px Story";
ctx.fillStyle = "#ffd86b";
ctx.fillText("STORYBOARD · PARA APROVAÇÃO", W / 2, 60);

ctx.font = "bold 78px Story Bold";
ctx.fillStyle = "#fffaf0";
ctx.fillText(MENSAGENS.titulo, W / 2, 132);

ctx.font = "26px Story";
ctx.fillStyle = "#a9bddb";
ctx.fillText(`${MENSAGENS.subtitulo}`, W / 2, 188);

ctx.font = "bold 22px Story";
ctx.fillStyle = "#8cf0a8";
ctx.fillText(`12 cenas · ${DURACAO.toFixed(0)} segundos · 1080 × 1920 (9:16) · 30 fps · personagem da ficha “Papai Noel Animado”`, W / 2, 224);

// ------------------------------------------------------------------ cartões
const FRAME_W = 1080, FRAME_H = 1920;
const FONT_T = (n: number) => `bold ${n}px Story Bold`;
const FONT_R = (n: number, it = false) => `${it ? "italic " : ""}${n}px Story`;

CENAS.forEach((c, i) => {
  const col = i % COLS, row = Math.floor(i / COLS);
  const x = PAD + col * (CARD_W + GAP);
  const y = HEADER + row * (CARD_H + GAP);

  // cartão
  roundRect(ctx, x, y, CARD_W, CARD_H, 18);
  ctx.fillStyle = "#16223f";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,216,107,0.28)";
  ctx.lineWidth = 2;
  ctx.stroke();

  // ---- quadro renderizado (meio da cena)
  const frameY = y + 104;
  const frame = createCanvas(FRAME_W, FRAME_H);
  const fc = frame.getContext("2d") as unknown as CanvasRenderingContext2D;
  desenharQuadro(fc, c.t0 + c.dur * 0.58);
  const fx = x + 20, fy = frameY;
  ctx.save();
  roundRect(ctx, fx, fy, PW, PH, 10);
  ctx.clip();
  ctx.drawImage(frame as unknown as CanvasImageSource, fx, fy, PW, PH);
  ctx.restore();
  roundRect(ctx, fx, fy, PW, PH, 10);
  ctx.strokeStyle = "rgba(255,255,255,0.22)";
  ctx.lineWidth = 2;
  ctx.stroke();

  // tempos (badges no topo do cartão)
  ctx.textAlign = "left";
  ctx.beginPath();
  ctx.arc(x + 46, y + 48, 26, 0, Math.PI * 2);
  ctx.fillStyle = "#ffd86b";
  ctx.fill();
  ctx.font = FONT_T(26);
  ctx.fillStyle = "#1b120d";
  ctx.textAlign = "center";
  ctx.fillText(String(c.n), x + 46, y + 50);

  ctx.textAlign = "left";
  ctx.font = FONT_T(17);
  ctx.fillStyle = "#8fb2df";
  ctx.fillText(`CENA ${c.n}`, x + 86, y + 34);
  ctx.font = FONT_R(19);
  ctx.fillStyle = "#cfdcf0";
  ctx.fillText(`${c.t0.toFixed(1)}s → ${(c.t0 + c.dur).toFixed(1)}s  (${c.dur.toFixed(1)}s)`, x + 86, y + 62);

  // título abaixo do quadro
  let ty = fy + PH + 18;
  ctx.textAlign = "left";
  wrapText(ctx, c.titulo, x + 22, ty, CARD_W - 44, 30, FONT_T(28), "#fffaf0", 30);
  ty += 62;

  // facetas
  ctx.font = FONT_T(15);
  let bx = x + 22;
  for (const f of c.facetas) {
    const lbl = FACETA_LABEL[f].toUpperCase();
    const lw = ctx.measureText(lbl).width + 18;
    roundRect(ctx, bx, ty, lw, 24, 12);
    ctx.fillStyle = FACETA_COR[f];
    ctx.fill();
    ctx.fillStyle = "#101a30";
    ctx.fillText(lbl, bx + 9, ty + 13);
    bx += lw + 6;
  }
  ty += 40;

  // descrição
  ty = wrapText(ctx, c.desc, x + 22, ty, CARD_W - 44, 24, FONT_R(20), "#cfdcf0", 20) + 8;

  // câmera / som
  const linhaInfo = (rotulo: string, txt: string, cor: string) => {
    ctx.font = FONT_T(14);
    ctx.fillStyle = cor;
    ctx.fillText(rotulo, x + 22, ty + 14);
    const lw = ctx.measureText(rotulo).width;
    const fim = wrapTextInline(txt, x + 22 + lw + 10, ty + 14, CARD_W - 54 - lw, FONT_R(18), "#a9bddb", 18);
    ty = Math.max(ty + 26, fim);
  };
  linhaInfo("CÂMERA", c.camera, "#9fc3ff");
  linhaInfo("SOM", c.som, "#ffb3a1");

  // fala (rodapé do cartão)
  const fy2 = y + CARD_H - 104;
  roundRect(ctx, x + 20, fy2, CARD_W - 40, 84, 12);
  ctx.fillStyle = "rgba(255,216,107,0.1)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,216,107,0.35)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.font = FONT_T(13);
  ctx.fillStyle = "#ffd86b";
  ctx.fillText("NARRAÇÃO", x + 34, fy2 + 22);
  ctx.font = FONT_R(19, true);
  wrapText(ctx, `“${c.fala}”`, x + 34, fy2 + 34, CARD_W - 68, 22, FONT_R(18, true), "#fff3d6", 18);
});

// ------------------------------------------------------------------ rodapé
const fy = H - FOOTER + 8;
ctx.textAlign = "center";
ctx.font = "bold 26px Story";
ctx.fillStyle = "#fffaf0";
ctx.fillText("FICHA TÉCNICA DO PERSONAGEM (da imagem fixada)", W / 2, fy + 16);

const itens = [
  ["Turnaround", "frente · 3/4 · perfil · costas"],
  ["Expressões", "feliz · piscando · opa · bravo · triste · rindo"],
  ["Poses", "acenando · aprovando · carregando o saco · animado"],
  ["Detalhes", "óculos · cinto dourado · luvas"],
  ["Paleta", "#cf222d · #fbf6ed · #2e2523 · #f0b93f · #f6c9a2 · #8e1018"],
];
ctx.font = "20px Story";
itens.forEach(([k, v], i) => {
  const y2 = fy + 58 + i * 30;
  ctx.textAlign = "right";
  ctx.fillStyle = "#ffd86b";
  ctx.font = "bold 20px Story";
  ctx.fillText(k.toUpperCase(), W / 2 - 24, y2);
  ctx.textAlign = "left";
  ctx.fillStyle = "#cfdcf0";
  ctx.font = "20px Story";
  ctx.fillText(v, W / 2 - 8, y2);
});

fs.writeFileSync(process.argv[2] || "/tmp/storyboard.png", cv.toBuffer("image/png"));
console.log("storyboard ok", W, "x", H);

// ------------------------------------------------------------------ helpers
function roundRect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.lineTo(x + w - r, y);
  c.quadraticCurveTo(x + w, y, x + w, y + r);
  c.lineTo(x + w, y + h - r);
  c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  c.lineTo(x + r, y + h);
  c.quadraticCurveTo(x, y + h, x, y + h - r);
  c.lineTo(x, y + r);
  c.quadraticCurveTo(x, y, x + r, y);
  c.closePath();
}

function wrapTextInline(txt: string, x: number, y: number, maxW: number, font: string, cor: string, size: number) {
  ctx.font = font;
  ctx.fillStyle = cor;
  const palavras = txt.split(" ");
  let linha = "";
  let yy = y;
  for (const p of palavras) {
    const teste = (linha + " " + p).trim();
    if (ctx.measureText(teste).width > maxW && linha) {
      ctx.fillText(linha, x, yy);
      linha = p;
      yy += size * 1.25;
    } else linha = teste;
  }
  if (linha) ctx.fillText(linha, x, yy);
  return yy + size * 0.4;
}

function wrapText(
  c: CanvasRenderingContext2D, txt: string, x: number, y: number, maxW: number,
  lineH: number, font: string, cor: string, size: number
) {
  c.font = font;
  c.fillStyle = cor;
  const palavras = txt.split(" ");
  let linha = "";
  let yy = y + size * 0.8;
  for (const p of palavras) {
    const teste = (linha + " " + p).trim();
    if (c.measureText(teste).width > maxW && linha) {
      c.fillText(linha, x, yy);
      linha = p;
      yy += lineH;
    } else linha = teste;
  }
  if (linha) c.fillText(linha, x, yy);
  return yy;
}


