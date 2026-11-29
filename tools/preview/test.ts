import { createCanvas } from "@napi-rs/canvas";
import * as fs from "fs";
import { desenharNoel, desenharCabeca } from "../../src/natal/engine/santa";

const W = 1500, H = 1150;
const cv = createCanvas(W, H);
const ctx = cv.getContext("2d") as unknown as CanvasRenderingContext2D;
ctx.fillStyle = "#f2efe9";
ctx.fillRect(0, 0, W, H);
// guias de 100 em 100
ctx.strokeStyle = "#ded7cd";
ctx.font = "16px DejaVu Sans";
ctx.fillStyle = "#999";
for (let i = 0; i <= 11; i++) {
  const y = 40 + i * 100;
  ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  ctx.fillText(String(i * 100), 4, y - 4);
}

// corpo inteiro (1000 px de altura), 3 poses
const A = 1000;
desenharNoel(ctx, 260, 1050, A, { t: 0.4, expr: "feliz" });
desenharNoel(ctx, 640, 1050, A, { t: 1.1, expr: "rindo", bracoD: 120, abreD: 1 });
desenharNoel(ctx, 1010, 1050, A, { t: 2.0, expr: "feliz", saco: 1, vista: "3q", bracoD: 24 });

// cabeça grande
ctx.save();
ctx.translate(1250, 380);
desenharCabeca(ctx, 340, { expr: "feliz", t: 0.3 });
ctx.restore();

fs.writeFileSync(process.argv[2] || "/tmp/teste_noel.png", cv.toBuffer("image/png"));
console.log("ok");
