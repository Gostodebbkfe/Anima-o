import { createCanvas } from "@napi-rs/canvas";
import * as fs from "fs";
import { desenharNoel2 } from "../../src/natal2/engine/noel2";
const cv = createCanvas(1200, 900);
const ctx = cv.getContext("2d") as any;
ctx.fillStyle = "#0e1a30"; ctx.fillRect(0,0,1200,900);
ctx.strokeStyle="#233"; for(let i=0;i<900;i+=100){ctx.beginPath();ctx.moveTo(0,i);ctx.lineTo(1200,i);ctx.stroke();}
const vs: [string, any][] = [
  ["frente", { vista: "frente" }],
  ["3q", { vista: "3q" }],
  ["lado", { vista: "lado", perfil: 1 }],
  ["costas", { vista: "costas" }],
];
vs.forEach(([nome, o], i) => {
  ctx.save(); ctx.translate(150 + i * 290, 830); ctx.scale(0.8, 0.8);
  desenharNoel2(ctx, 0, 0, 900, { t: 1, expr: "feliz", bracoD: 30, bracoE: 26, ...o });
  ctx.restore();
  ctx.fillStyle = "#fff6da"; ctx.font = '22px "DejaVu Sans"'; ctx.textAlign = "center";
  ctx.fillText(nome, 150 + i * 290, 880);
});
fs.writeFileSync("/tmp/vistas2.png", cv.toBuffer("image/png"));
console.log("ok");
