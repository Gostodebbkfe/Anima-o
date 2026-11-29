// Renderiza o animatic (MP4) da animação. 1080x1920 a 30 fps.
// Uso: tsx npx ... -- --fps=30 --scale=0.5 --out=/tmp/animatic.mp4 [--from=0 --to=60.5]
import { createCanvas } from "@napi-rs/canvas";
import { spawn } from "child_process";
import * as fs from "fs";
import * as path from "path";
import { desenharQuadro2, DUR2 as DUR } from "../../src/natal2/anim2";

const arg = (k: string, def: string) => {
  const a = process.argv.find((x) => x.startsWith(`--${k}=`));
  return a ? a.split("=")[1] : def;
};

const FPS = Number(arg("fps", "30"));
const SCALE = Number(arg("scale", "0.5"));
const OUT = arg("out", "/tmp/natal_animatic.mp4");
const FROM = Number(arg("from", "0"));
const TO = Number(arg("to", String(DUR)));
const CRF = arg("crf", "23");

const W = Math.round((1080 * SCALE) / 2) * 2;
const H = Math.round((1920 * SCALE) / 2) * 2;

const ffmpeg = process.env.FFMPEG || "/usr/local/lib/python3.11/dist-packages/imageio_ffmpeg/binaries/ffmpeg-linux-x86_64-v9.0.2";

const args = [
  "-y",
  "-f", "rawvideo",
  "-pix_fmt", "rgba",
  "-s", `${W}x${H}`,
  "-r", String(FPS),
  "-i", "-",
  "-c:v", "libx264",
  "-preset", "veryfast",
  "-crf", CRF,
  "-pix_fmt", "yuv420p",
  "-movflags", "+faststart",
  OUT,
];
const ff = spawn(ffmpeg, args, { stdio: ["pipe", "ignore", "pipe"] });
ff.stderr.on("data", (d) => process.stderr.write(d));

const cv = createCanvas(W, H);
const ctx = cv.getContext("2d") as unknown as CanvasRenderingContext2D;

const total = Math.round((TO - FROM) * FPS);
let i = 0;
const t0 = Date.now();

function writeNext(): void {
  if (i >= total) {
    ff.stdin.end();
    return;
  }
  const t = FROM + i / FPS;
  ctx.save();
  ctx.scale(SCALE, SCALE);
  desenharQuadro2(ctx, t);
  ctx.restore();
  const buf = cv.data ? Buffer.from((cv as any).data()) : ctx.getImageData(0, 0, W, H).data;
  i++;
  if (i % 30 === 0) {
    const el = (Date.now() - t0) / 1000;
    process.stdout.write(`\r${i}/${total} (${(i / el).toFixed(1)} fps)`);
  }
  if (ff.stdin.write(Buffer.from(buf))) writeNext();
  else ff.stdin.once("drain", writeNext);
}

ff.on("exit", (code) => {
  console.log(`\nffmpeg saiu com ${code} em ${((Date.now() - t0) / 1000).toFixed(1)}s -> ${OUT}`);
  if (code !== 0) process.exit(1);
});
writeNext();
