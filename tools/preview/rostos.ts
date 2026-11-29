import { createCanvas } from "@napi-rs/canvas";
import * as fs from "fs";
import { desenharCabeca } from "../../src/natal/engine/santa";
const W = 1580, H = 700;
const cv = createCanvas(W, H);
const ctx = cv.getContext("2d") as any;
ctx.fillStyle = "#efece7"; ctx.fillRect(0, 0, W, H);
const ex = ["feliz", "piscando", "opa", "bravo", "triste", "rindo"];
ex.forEach((e, i) => {
  ctx.save();
  ctx.translate(150 + i * 258, 300);
  desenharCabeca(ctx, 250, { expr: e as any, t: 0.5 });
  ctx.restore();
  ctx.fillStyle = "#333"; ctx.font = "bold 22px DejaVu Sans"; ctx.fillText(e, 90 + i * 250, 640);
});
fs.writeFileSync("/tmp/rostos.png", cv.toBuffer("image/png"));
console.log("ok");
