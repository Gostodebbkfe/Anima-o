#!/usr/bin/env python3
"""Short vertical de Natal: presentes para quem é gentil, carvão segundo a velha história e uma nova chance.

Monta uma narrativa 9:16 para YouTube Shorts com seis quadros 3D inéditos, movimento de câmera,
legendas, neve animada, locução escolhida e trilha instrumental em loop.
"""
from __future__ import annotations

import math
import shutil
import subprocess
import sys
from io import BytesIO
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps

PROJECT = Path(__file__).resolve().parents[1]
REPO = PROJECT.parents[1]
ASSETS = PROJECT / "public" / "natal"
OUTPUT = REPO / "entregas" / "natal_shorts_carvao.mp4"
THUMBNAIL = REPO / "entregas" / "natal_shorts_capa.jpg"
PREVIEW_DIR = PROJECT / "out" / "natal_shorts_preview"
VOICE = ASSETS / "narracao_shorts.mp3"
MUSIC = ASSETS / "trilha_natal.wav"
WIDTH, HEIGHT, FPS, DURATION = 1080, 1920, 30, 34
TOTAL_FRAMES = FPS * DURATION
TRANSITION = 0.38

# name, source, start, end, start zoom, end zoom, focal point start, focal point end
SCENES = [
    ("livro", "shorts_01_livro.png", 0.00, 3.70, 1.00, 1.055, (0.50, 0.49), (0.51, 0.52)),
    ("presente", "shorts_02_presente.png", 3.45, 8.25, 1.00, 1.075, (0.50, 0.53), (0.51, 0.55)),
    ("carvao", "shorts_03_carvao.png", 8.00, 13.85, 1.00, 1.08, (0.51, 0.50), (0.51, 0.53)),
    ("bilhete", "shorts_04_bilhete.png", 13.60, 18.75, 1.00, 1.07, (0.50, 0.50), (0.50, 0.54)),
    ("nova_chance", "shorts_05_nova_chance.png", 18.48, 24.60, 1.00, 1.075, (0.50, 0.51), (0.50, 0.54)),
    ("final", "shorts_06_final.png", 24.33, 34.00, 1.07, 1.015, (0.50, 0.53), (0.50, 0.52)),
]

FONT_ROOT = Path("/usr/share/fonts/truetype/dejavu")
SANS = FONT_ROOT / "DejaVuSans.ttf"
SANS_BOLD = FONT_ROOT / "DejaVuSans-Bold.ttf"
SERIF_BOLD = FONT_ROOT / "DejaVuSerif-Bold.ttf"

CAPTIONS = [
    (0.10, 3.30, "Na noite de Natal,\nPapai Noel abriu o livro antigo."),
    (3.55, 8.05, "Ana foi gentil e dividiu.\nEla ganhou um presente especial."),
    (8.15, 13.55, "Pedro aprontou e não quis compartilhar.\nComo na velha história, ganhou carvão."),
    (13.85, 18.35, "Mas havia um bilhete:\nAmanhã é uma nova chance."),
    (18.70, 24.25, "Pedro ajudou Ana\ne dividiu o que tinha."),
    (24.65, 30.10, "A bondade sempre pode recomeçar."),
]


def font(path: Path, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(str(path), size) if path.exists() else ImageFont.load_default()


def ease(value: float) -> float:
    value = max(0.0, min(1.0, value))
    return value * value * (3.0 - 2.0 * value)


def fract(value: float) -> float:
    return value - math.floor(value)


def random01(i: int, salt: float) -> float:
    return fract(math.sin((i + 1) * salt) * 43758.5453123)


SNOW = [
    {
        "x": random01(i, 127.1) * WIDTH,
        "y": random01(i, 269.5) * HEIGHT,
        "r": 1.2 + random01(i, 63.7) * 4.0,
        "speed": 1.5 + random01(i, 91.3) * 3.6,
        "drift": (random01(i, 58.2) - 0.5) * 1.0,
        "phase": random01(i, 83.1) * math.tau,
        "alpha": 0.20 + random01(i, 54.9) * 0.48,
    }
    for i in range(150)
]
TWINKLES = [
    (55 + random01(i, 45.1) * 970, 60 + random01(i, 87.2) * 1780,
     1.2 + random01(i, 52.6) * 2.4, random01(i, 19.3) * math.tau)
    for i in range(18)
]


def load_scenes() -> list[dict]:
    scenes = []
    for name, filename, start, end, zin, zout, c0, c1 in SCENES:
        path = ASSETS / filename
        if not path.exists():
            raise SystemExit(f"Quadro vertical ausente: {path}")
        image = Image.open(path).convert("RGB")
        image = ImageOps.fit(image, (WIDTH, HEIGHT), Image.Resampling.LANCZOS, centering=(0.5, 0.5))
        scenes.append({"name": name, "image": image, "start": start, "end": end,
                       "zin": zin, "zout": zout, "c0": c0, "c1": c1})
    return scenes


def render_camera(scene: dict, time_s: float) -> Image.Image:
    duration = max(0.001, scene["end"] - scene["start"])
    p = ease((time_s - scene["start"]) / duration)
    zoom = scene["zin"] + (scene["zout"] - scene["zin"]) * p
    cx = scene["c0"][0] + (scene["c1"][0] - scene["c0"][0]) * p
    cy = scene["c0"][1] + (scene["c1"][1] - scene["c0"][1]) * p
    sw, sh = round(WIDTH * zoom), round(HEIGHT * zoom)
    scaled = scene["image"].resize((sw, sh), Image.Resampling.LANCZOS)
    left = max(0, min(sw - WIDTH, round(cx * sw - WIDTH / 2)))
    top = max(0, min(sh - HEIGHT, round(cy * sh - HEIGHT / 2)))
    return scaled.crop((left, top, left + WIDTH, top + HEIGHT))


def scene_at(time_s: float, scenes: list[dict]) -> Image.Image:
    index = 0
    for i in range(1, len(scenes)):
        if time_s >= scenes[i]["start"]:
            index = i
        else:
            break
    image = render_camera(scenes[index], time_s)
    if index > 0:
        progress = (time_s - scenes[index]["start"]) / TRANSITION
        if progress < 1.0:
            previous = render_camera(scenes[index - 1], time_s)
            image = Image.blend(previous, image, ease(progress))
    return image


def centered_text(draw: ImageDraw.ImageDraw, y: int, text: str, typeface, fill,
                  stroke_width=0, stroke_fill=(0, 0, 0, 0)) -> None:
    bbox = draw.multiline_textbbox((0, 0), text, font=typeface, spacing=10,
                                   align="center", stroke_width=stroke_width)
    x = (WIDTH - (bbox[2] - bbox[0])) // 2
    draw.multiline_text((x, y), text, font=typeface, fill=fill, spacing=10,
                        align="center", stroke_width=stroke_width, stroke_fill=stroke_fill)


def draw_snow(image: Image.Image, frame: int) -> Image.Image:
    layer = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
    draw = ImageDraw.Draw(layer)
    for flake in SNOW:
        y = (flake["y"] + frame * flake["speed"]) % (HEIGHT + 40) - 20
        x = (flake["x"] + math.sin(frame * 0.018 + flake["phase"]) * 20 + frame * flake["drift"] + WIDTH) % WIDTH
        shimmer = 0.72 + 0.28 * math.sin(frame * 0.05 + flake["phase"])
        alpha = round(255 * flake["alpha"] * shimmer)
        r = flake["r"]
        draw.ellipse((x - r, y - r, x + r, y + r), fill=(255, 253, 248, alpha))
        if r > 3.7:
            draw.ellipse((x - 2 * r, y - 2 * r, x + 2 * r, y + 2 * r), fill=(255, 244, 217, round(alpha * 0.07)))
    for x, y, r, phase in TWINKLES:
        a = round(165 * (0.18 + 0.32 * (0.5 + 0.5 * math.sin(frame * 0.065 + phase))))
        draw.ellipse((x - r, y - r, x + r, y + r), fill=(255, 238, 194, a))
    return Image.alpha_composite(image.convert("RGBA"), layer)


def draw_text_overlay(image: Image.Image, time_s: float, title_font, caption_font,
                      small_font) -> Image.Image:
    layer = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
    draw = ImageDraw.Draw(layer)

    # Quick hook for vertical feed viewers.
    hook = ease(time_s / 0.28) * (1 - ease((time_s - 1.72) / 0.30))
    if hook > 0.01:
        box = (70, 170, WIDTH - 70, 335)
        draw.rounded_rectangle(box, radius=34, fill=(7, 17, 39, round(180 * hook)),
                               outline=(247, 205, 126, round(230 * hook)), width=3)
        centered_text(draw, 198, "PRESENTE OU CARVÃO?", title_font,
                      (255, 243, 216, round(255 * hook)), 2, (40, 23, 25, round(230 * hook)))

    caption = next((text for start, end, text in CAPTIONS if start <= time_s < end), None)
    if caption and time_s > 2.25:
        fade = min(ease((time_s - next(s for s, e, tx in CAPTIONS if tx == caption)) / 0.18),
                   ease((next(e for s, e, tx in CAPTIONS if tx == caption) - time_s) / 0.18))
        if fade > 0.01:
            box = (74, 195, WIDTH - 74, 355)
            draw.rounded_rectangle(box, radius=30, fill=(5, 17, 39, round(172 * fade)),
                                   outline=(255, 227, 177, round(155 * fade)), width=2)
            centered_text(draw, 222, caption, caption_font,
                          (255, 249, 235, round(255 * fade)), 1, (6, 12, 20, round(190 * fade)))

    finale = ease((time_s - 30.55) / 0.65)
    if finale > 0.01:
        alpha = round(246 * finale)
        box = (100, 152, WIDTH - 100, 380)
        draw.rounded_rectangle(box, radius=36, fill=(6, 18, 42, round(176 * finale)),
                               outline=(255, 224, 157, round(220 * finale)), width=3)
        centered_text(draw, 191, "Feliz Natal!", title_font,
                      (255, 244, 218, alpha), 2, (41, 22, 22, round(220 * finale)))
        centered_text(draw, 294, "A bondade sempre pode recomeçar", small_font,
                      (255, 225, 172, alpha))
    return Image.alpha_composite(image.convert("RGBA"), layer).convert("RGB")


def render_frame(frame: int, scenes: list[dict], title_font, caption_font, small_font) -> Image.Image:
    time_s = frame / FPS
    image = scene_at(time_s, scenes)
    image = draw_snow(image, frame)
    image = draw_text_overlay(image, time_s, title_font, caption_font, small_font)
    # Gentle vignette eases the six generated plates into one mobile short.
    if frame < 15 or frame > TOTAL_FRAMES - 24:
        strength = 0.75 if frame < 15 else min(1.0, (frame - (TOTAL_FRAMES - 24)) / 24)
        vignette = Image.new("L", (WIDTH, HEIGHT), 0)
        px = vignette.load()
        cx, cy = WIDTH / 2, HEIGHT / 2
        for y in range(0, HEIGHT, 6):
            for x in range(0, WIDTH, 6):
                radius = math.sqrt(((x - cx) / (WIDTH * 0.69)) ** 2 + ((y - cy) / (HEIGHT * 0.67)) ** 2)
                alpha = int(max(0, min(1, (radius - 0.76) / 0.47)) * 38 * strength)
                for yy in range(y, min(y + 6, HEIGHT)):
                    for xx in range(x, min(x + 6, WIDTH)):
                        px[xx, yy] = alpha
        dark = Image.new("RGB", (WIDTH, HEIGHT), (4, 9, 19))
        image = Image.composite(dark, image, vignette)
    return image


def find_ffmpeg() -> str:
    system = shutil.which("ffmpeg")
    if system:
        return system
    packaged = PROJECT / "node_modules" / "@remotion" / "compositor-linux-x64-gnu" / "ffmpeg"
    if packaged.exists():
        return str(packaged)
    raise SystemExit("FFmpeg não encontrado.")


def main() -> None:
    for asset in (VOICE, MUSIC):
        if not asset.exists():
            raise SystemExit(f"Asset de áudio ausente: {asset}")
    scenes = load_scenes()
    title_font = font(SERIF_BOLD, 60)
    caption_font = font(SANS_BOLD, 38)
    small_font = font(SANS, 25)

    if "--preview" in sys.argv:
        PREVIEW_DIR.mkdir(parents=True, exist_ok=True)
        for frame in (0, 45, 120, 180, 300, 405, 525, 600, 720, 870, 960):
            if frame < TOTAL_FRAMES:
                image = render_frame(frame, scenes, title_font, caption_font, small_font)
                path = PREVIEW_DIR / f"frame_{frame:04d}.jpg"
                image.save(path, quality=90)
                print(path)
        return

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    ffmpeg = find_ffmpeg()
    audio_mix = (
        "[1:a]atempo=1.15,volume=1.0,aformat=sample_rates=44100:channel_layouts=stereo[voice];"
        "[2:a]volume='0.12*min(1,max(0,(34-t)/2))':eval=frame,aformat=sample_rates=44100:channel_layouts=stereo[music];"
        "[voice][music]amix=inputs=2:duration=longest:dropout_transition=0[aout]"
    )
    command = [
        ffmpeg, "-y", "-hide_banner", "-loglevel", "error",
        "-f", "image2pipe", "-vcodec", "mjpeg", "-framerate", str(FPS), "-i", "pipe:0",
        "-i", str(VOICE), "-stream_loop", "-1", "-i", str(MUSIC),
        "-filter_complex", audio_mix, "-map", "0:v:0", "-map", "[aout]",
        "-t", str(DURATION), "-r", str(FPS), "-vf", "scale=in_range=full:out_range=tv,format=yuv420p",
        "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-pix_fmt", "yuv420p", "-threads", "2",
        "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart",
        "-metadata", "title=Presente ou carvão? - uma história de Natal",
        "-metadata", "comment=Short vertical de Natal em 3D, 1080x1920, criado a partir do layout fornecido",
        str(OUTPUT),
    ]
    process = subprocess.Popen(command, stdin=subprocess.PIPE)
    assert process.stdin is not None
    try:
        for frame in range(TOTAL_FRAMES):
            image = render_frame(frame, scenes, title_font, caption_font, small_font)
            encoded = BytesIO()
            image.save(encoded, format="JPEG", quality=94, subsampling=0)
            try:
                process.stdin.write(encoded.getvalue())
            except BrokenPipeError:
                raise SystemExit(f"FFmpeg encerrou no quadro {frame}.")
            if frame % 90 == 0 or frame == TOTAL_FRAMES - 1:
                print(f"Short vertical {frame + 1}/{TOTAL_FRAMES}", flush=True)
    finally:
        if not process.stdin.closed:
            process.stdin.close()
    status = process.wait()
    if status != 0:
        raise SystemExit(f"FFmpeg terminou com código {status}.")

    subprocess.run([
        ffmpeg, "-y", "-hide_banner", "-loglevel", "error", "-ss", "31.5", "-i", str(OUTPUT),
        "-frames:v", "1", "-q:v", "2", str(THUMBNAIL),
    ], check=True)
    print(f"Short pronto: {OUTPUT} ({OUTPUT.stat().st_size / 1_000_000:.1f} MB)")
    print(f"Capa: {THUMBNAIL}")


if __name__ == "__main__":
    main()
