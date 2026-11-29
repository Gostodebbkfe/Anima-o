// Renderiza o storyboard (contato de cenas) em PNG para revisão.
import { createCanvas } from "@napi-rs/canvas";
import * as fs from "fs";
import { desenharQuadro, DUR } from "../../src/natal/anim";
import { CENAS } from "../../src/natal/roteiro";

const S = 0.34;
const CW = Math.round(1080 * S), CH = Math.round(1920 * S);

const cv = createCanvas(CW * 4 + 60, (CH + 60) * 3 + 40);
const ctx = cv.getContext("2d") as unknown as CanvasRenderingContext2D;
ctx.fillStyle = "#efece7";
ctx.fillRect(0, 0, cv.width, cv.height);

CENAS.forEach((c, i) => {
  const col = i % 4, row = Math.floor(i / 4);
  const x = 20 + col * (CW + 10), y = 20 + row * (CH + 62);
  // quadro do meio da cena
  const frame = createCanvas(1080, 1920);
  const fc = frame.getContext("2d") as unknown as CanvasRenderingContext2D;
  desenharQuadro(fc, c.t0 + c.dur * 0.55);
  ctx.drawImage(frame as unknown as any, x, y, CW, CH);
  ctx.strokeStyle = "#c9c2b8"; ctx.lineWidth = 2; ctx.strokeRect(x, y, CW, CH);
  ctx.fillStyle = "#3a3a3a";
  ctx.font = "bold 20px DejaVu Sans";
  ctx.fillText(`${c.n}. ${c.titulo}`, x, y + CH + 28);
  ctx.font = "16px DejaVu Sans";
  ctx.fillStyle = "#7a7a7a";
  ctx.fillText(`${c.t0.toFixed(1)}s · ${c.facetas.join(", ")}`, x, y + CH + 50);
});

fs.writeFileSync(process.argv[2] || "/tmp/story_frames.png", cv.toBuffer("image/png"));
console.log("ok", DUR.toFixed(1), "s");
