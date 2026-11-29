import { createCanvas } from "@napi-rs/canvas";
import * as fs from "fs";
import { desenharQuadro2, DUR2 } from "../../src/natal2/anim2";
import { CENAS2 } from "../../src/natal2/roteiro2";

const CARD_W = 620, PAD = 46, GAP = 26;
const PH = Math.round((CARD_W - PAD * 2) * (16 / 9));
const HEADER = 320, FOOTER = 300;
const CARD_H = PH + 500;
const COLS = 3;
const ROWS = Math.ceil(CENAS2.length / COLS);
const W = COLS * CARD_W + (COLS + 1) * GAP + 40;
const H = HEADER + ROWS * (CARD_H + GAP) + FOOTER;

const cv = createCanvas(W, H);
const ctx = cv.getContext("2d") as any;
const fonte = (w: number, s: number) => `${w} ${s}px "DejaVu Sans", Verdana, sans-serif`;
const wrap = (txt: string, max: number, font: string) => {
  ctx.font = font;
  const words = txt.split(" ");
  const linhas: string[] = [];
  let linha = "";
  for (const p of words) {
    const teste = linha ? linha + " " + p : p;
    if (ctx.measureText(teste).width > max && linha) {
      linhas.push(linha);
      linha = p;
    } else linha = teste;
  }
  if (linha) linhas.push(linha);
  return linhas;
};

// fundo
const bg = ctx.createLinearGradient(0, 0, 0, H);
bg.addColorStop(0, "#0a1224");
bg.addColorStop(0.5, "#0b1529");
bg.addColorStop(1, "#070d18");
ctx.fillStyle = bg;
ctx.fillRect(0, 0, W, H);

// cabeçalho
ctx.textAlign = "center";
ctx.textBaseline = "middle";
ctx.fillStyle = "#8ea4c8";
ctx.font = fonte(700, 24);
ctx.fillText("S T O R Y B O A R D   ·   P A R A   A P R O V A Ç Ã O", W / 2, 60);
ctx.fillStyle = "#fff6da";
ctx.font = fonte(900, 64);
ctx.fillText("Um Natal com Papai Noel", W / 2, 130);
ctx.fillStyle = "#ffd86b";
ctx.font = fonte(700, 30);
ctx.fillText("Layout novo · cenário da entrega de presentes", W / 2, 190);
ctx.fillStyle = "#a9bcdc";
ctx.font = fonte(400, 24);
ctx.fillText(`11 cenas · ${DUR2.toFixed(1).replace(".", ",")} s · 1080×1920 (9:16) · 30 fps`, W / 2, 236);
ctx.fillStyle = "#8ea4c8";
ctx.font = fonte(400, 21);
ctx.fillText("Turnaround · 4 expressões · 6 poses · óculos, cinto, luvas · paleta", W / 2, 274);

// cartões
const frame = createCanvas(1080, 1920);
const fctx = frame.getContext("2d") as any;
const FACETA: Record<string, string> = {
  turnaroud: "#7fd8ff",
};

CENAS2.forEach((c, i) => {
  const col = i % COLS, row = Math.floor(i / COLS);
  const x = GAP + 20 + col * (CARD_W + GAP);
  const y = HEADER + row * (CARD_H + GAP);

  // fundo do cartão
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, CARD_W, CARD_H, 22);
  const cg = ctx.createLinearGradient(x, y, x, y + CARD_H);
  cg.addColorStop(0, "#152340");
  cg.addColorStop(1, "#0e182e");
  ctx.fillStyle = cg;
  ctx.fill();
  ctx.strokeStyle = "rgba(159,180,216,0.24)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  // cabeçalho do cartão: número + título + tempo
  ctx.beginPath();
  ctx.arc(x + 48, y + 44, 26, 0, Math.PI * 2);
  ctx.fillStyle = "#f0b93f";
  ctx.fill();
  ctx.fillStyle = "#2a1b18";
  ctx.font = fonte(900, 26);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(String(c.n), x + 48, y + 46);
  ctx.textAlign = "left";
  ctx.fillStyle = "#fff6da";
  ctx.font = fonte(800, 27);
  ctx.fillText(c.titulo, x + 88, y + 38);
  ctx.fillStyle = "#8ea4c8";
  ctx.font = fonte(400, 19);
  ctx.fillText(`${c.t0.toFixed(1)}s → ${(c.t0 + c.dur).toFixed(1)}s`, x + 88, y + 66);

  // frame
  const fx = x + PAD, fy = y + 88;
  fctx.setTransform(1, 0, 0, 1, 0, 0);
  fctx.clearRect(0, 0, 1080, 1920);
  desenharQuadro2(fctx, c.t0 + c.dur * 0.55);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(fx, fy, CARD_W - PAD * 2, PH, 14);
  ctx.clip();
  ctx.drawImage(frame, 0, 0, 1080, 1920, fx, fy, CARD_W - PAD * 2, PH);
  ctx.restore();
  ctx.strokeStyle = "rgba(159,180,216,0.3)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(fx, fy, CARD_W - PAD * 2, PH, 14);
  ctx.stroke();

  // facetas
  let fy2 = fy + PH + 22;
  let fxx = fx;
  ctx.font = fonte(700, 16);
  c.facetas.forEach((f) => {
    const t = f.toUpperCase();
    const w = ctx.measureText(t).width + 22;
    if (fxx + w > x + CARD_W - PAD) {
      fxx = fx;
      fy2 += 30;
    }
    ctx.beginPath();
    ctx.roundRect(fxx, fy2, w, 24, 12);
    ctx.fillStyle = "rgba(240,185,63,0.16)";
    ctx.fill();
    ctx.strokeStyle = "rgba(240,185,63,0.4)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = "#ffe08a";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(t, fxx + w / 2, fy2 + 13);
    fxx += w + 8;
  });

  // descrição
  let ty = fy2 + 44;
  ctx.textAlign = "left";
  ctx.fillStyle = "#cfdcf1";
  ctx.font = fonte(400, 18);
  wrap(c.desc, CARD_W - PAD * 2, fonte(400, 18)).slice(0, 4).forEach((l) => {
    ctx.fillText(l, fx, ty);
    ty += 24;
  });

  // câmera e som
  ty += 6;
  ctx.fillStyle = "#8ea4c8";
  ctx.font = fonte(700, 15);
  ctx.fillText("CÂMERA", fx, ty);
  ctx.fillStyle = "#b8c9e4";
  ctx.font = fonte(400, 17);
  ctx.fillText(c.camera, fx + 92, ty);
  ty += 26;
  ctx.fillStyle = "#8ea4c8";
  ctx.font = fonte(700, 15);
  ctx.fillText("SOM", fx, ty);
  ctx.fillStyle = "#b8c9e4";
  ctx.font = fonte(400, 17);
  ctx.fillText(c.som, fx + 92, ty);

  // narração
  const ny = y + CARD_H - 104;
  ctx.beginPath();
  ctx.roundRect(fx, ny, CARD_W - PAD * 2, 78, 12);
  ctx.fillStyle = "rgba(10,17,32,0.9)";
  ctx.fill();
  ctx.strokeStyle = "rgba(159,180,216,0.22)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = "#8ea4c8";
  ctx.font = fonte(700, 14);
  ctx.fillText("NARRAÇÃO", fx + 14, ny + 18);
  ctx.fillStyle = "#dfe8f7";
  ctx.font = fonte(400, 17);
  wrap(`“${c.fala}”`, CARD_W - PAD * 2 - 28, fonte(400, 17)).slice(0, 2).forEach((l, k) => {
    ctx.fillText(l, fx + 14, ny + 42 + k * 22);
  });
});

// rodapé: ficha técnica
const fyF = H - FOOTER + 10;
ctx.textAlign = "center";
ctx.fillStyle = "#fff6da";
ctx.font = fonte(800, 30);
ctx.fillText("FICHA DO PERSONAGEM (da imagem fixada)", W / 2, fyF + 10);
const linhasF: [string, string][] = [
  ["TURNAROUND", "frente · 3/4 · perfil · costas"],
  ["EXPRESSÕES", "feliz · surpresa · piscando · triste"],
  ["POSES", "acenando · entregando · carregando o saco · ajoelhado · pulando · apontando"],
  ["DETALHES", "óculos redondos · cinto com fivela dourada · luvas vermelhas"],
  ["PALETA", "#d3242c · #f3bb43 · #241f20 · #f7c9a6 · #fdfaf4"],
];
linhasF.forEach(([k, v], i) => {
  const yy = fyF + 54 + i * 34;
  ctx.textAlign = "right";
  ctx.fillStyle = "#f0b93f";
  ctx.font = fonte(800, 20);
  ctx.fillText(k, W / 2 - 16, yy);
  ctx.textAlign = "left";
  ctx.fillStyle = "#c3d3ea";
  ctx.font = fonte(400, 20);
  ctx.fillText(v, W / 2 + 16, yy);
});

fs.writeFileSync(process.argv[2] || "/tmp/storyboard2.png", cv.toBuffer("image/png"));
console.log("storyboard2 ok", W, "x", H);
