import { createCanvas } from "@napi-rs/canvas";
import * as fs from "fs";
import { desenharQuadro2, DUR2 } from "../../src/natal2/anim2";
import { CENAS2 } from "../../src/natal2/roteiro2";

const PW = 270, PH = 480;
const cv = createCanvas(PW * 4, (PH + 46) * 3 + 20);
const ctx = cv.getContext("2d") as any;
ctx.fillStyle = "#0a0f1e";
ctx.fillRect(0, 0, cv.width, cv.height);
const frame = createCanvas(1080, 1920);
const fctx = frame.getContext("2d") as any;

CENAS2.forEach((c, i) => {
  const t = c.t0 + c.dur * 0.55;
  fctx.setTransform(1, 0, 0, 1, 0, 0);
  fctx.clearRect(0, 0, 1080, 1920);
  desenharQuadro2(fctx, t);
  const col = i % 4, row = Math.floor(i / 4);
  const x = col * PW, y = row * (PH + 46) + 10;
  ctx.drawImage(frame, 0, 0, 1080, 1920, x + 2, y, PW - 4, PH);
  ctx.fillStyle = "#fff6da";
  ctx.font = '17px "DejaVu Sans"';
  ctx.textAlign = "left";
  ctx.fillText(`${c.n}. ${c.titulo}`, x + 6, y + PH + 22);
  ctx.fillStyle = "#8ea4c8";
  ctx.font = '14px "DejaVu Sans"';
  ctx.fillText(`${c.t0.toFixed(1)}s`, x + 6, y + PH + 40);
});
fs.writeFileSync(process.argv[2] || "/tmp/frames2.png", cv.toBuffer("image/png"));
console.log("ok", DUR2.toFixed(1), "s");
