import { createCanvas } from "@napi-rs/canvas";
import * as fs from "fs";
import { desenharNoel } from "../../src/natal/engine/santa";
const W = 1500, H = 700;
const cv = createCanvas(W, H);
const ctx = cv.getContext("2d") as any;
ctx.fillStyle = "#1a2740"; ctx.fillRect(0, 0, W, H);
const ex = ["feliz", "piscando", "opa", "bravo", "triste", "rindo"];
ex.forEach((e, i) => {
  ctx.save();
  ctx.translate(130 + i * 245, 620);
  desenharNoel(ctx, 0, 0, 600, { expr: e, t: 0.5 });
  ctx.restore();
  ctx.fillStyle = "#fff"; ctx.font = "bold 20px DejaVu Sans"; ctx.fillText(e, 90 + i * 245, 40);
});
// perfil e costas
ctx.save(); ctx.translate(80, 1180); desenharNoel(ctx, 0, 0, 520, { vista: "lado", t: 0.4 }); ctx.restore();
fs.writeFileSync("/tmp/exps.png", cv.toBuffer("image/png"));

const cv2 = createCanvas(900, 700);
const c2 = cv2.getContext("2d") as any;
c2.fillStyle = "#1a2740"; c2.fillRect(0, 0, 900, 700);
c2.save(); c2.translate(120, 660); desenharNoel(c2, 0, 0, 620, { vista: "lado", t: 0.4 }); c2.restore();
c2.save(); c2.translate(520, 660); desenharNoel(c2, 0, 0, 620, { vista: "costas", t: 0.4 }); c2.restore();
fs.writeFileSync("/tmp/lado.png", cv2.toBuffer("image/png"));
console.log("ok");
