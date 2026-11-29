import { createCanvas } from "@napi-rs/canvas";
import * as fs from "fs";
import { desenharNoel2, casaNoite, menino, placaNatal, treno, COR2 } from "../../src/natal2/engine/noel2";

const L = 1500, A = 1400;
const cv = createCanvas(L, A);
const ctx = cv.getContext("2d") as any;
ctx.fillStyle = "#0d1830";
ctx.fillRect(0, 0, L, A);
// cenário reduzido como referência
casaNoite(ctx, { t: 1.2, portaAberta: 0.6, janelaAcesa: 1, largura: L, altura: A });

// linha de estilos
const poses: [string, any][] = [
  ["frente/feliz", { vista: "frente", expr: "feliz" }],
  ["3q/surpresa", { vista: "3q", expr: "surpresa", abreE: 0.8, abreD: 0.7, bracoE: 128, bracoD: 120 }],
  ["lado", { vista: "lado" }],
  ["costas", { vista: "costas" }],
  ["piscando", { expr: "piscando", vista: "frente" }],
];
poses.forEach(([nome, o], i) => {
  ctx.save();
  ctx.translate(150 + i * 300, 1240);
  ctx.scale(0.62, 0.62);
  desenharNoel2(ctx, 0, 0, 700, { t: 1.2, ...o });
  ctx.restore();
  ctx.font = '22px "DejaVu Sans"';
  ctx.fillStyle = "#fff6da";
  ctx.textAlign = "center";
  ctx.fillText(nome, 150 + i * 300, 1360);
});

// personagem grande na frente da porta
desenharNoel2(ctx, 760, 1120, 760, {
  t: 1.2, expr: "feliz", vista: "frente",
  bracoD: 62, anteD: 34, bracoE: 34, anteE: 20, boca: 0.3, olhar: -0.3,
});
menino(ctx, 1010, 1120, 470, { t: 1.2, olhar: -0.6, boca: 0.2, braco: 0.7 });
placaNatal(ctx, 1290, 1010, 300, 1.2);
treno(ctx, 1240, 880, 0.8, 1.2);
fs.writeFileSync("/tmp/noel2_teste.png", cv.toBuffer("image/png"));
console.log("ok");
