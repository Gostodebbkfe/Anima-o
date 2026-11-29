import { createCanvas, loadImage } from "@napi-rs/canvas";
import * as fs from "fs";
const src = "/tmp/arena-coding-uploads/Ficha de Personagem_ Papai Noel Animado.png";
const img = await loadImage(src);
const W = 1536, H = 1024;
const out = (x: number, y: number, w: number, h: number, s: number, name: string) => {
  const cv = createCanvas(w * s, h * s);
  const c = cv.getContext("2d");
  c.imageSmoothingEnabled = true;
  c.drawImage(img as any, x, y, w, h, 0, 0, w * s, h * s);
  fs.writeFileSync(`/tmp/${name}.png`, cv.toBuffer("image/png"));
};
out(20, 30, 330, 470, 2, "ref_frente");
out(1040, 40, 480, 420, 2, "ref_rostos");
out(520, 520, 330, 460, 2, "ref_saco");
console.log("ok", W, H, img.width, img.height);
