#!/usr/bin/env python3
"""Monta um curta natalino cinematográfico de 20 s a partir de keyframes 3D inéditos.

A arte parte do cenário e do design de personagens do layout fornecido. Cada plano tem
movimento de câmera Ken Burns, neve animada, transições suaves, a narração escolhida e
trilha original. FFmpeg empacota os 600 quadros em H.264/AAC.
"""
from __future__ import annotations

import math
import shutil
import subprocess
from io import BytesIO
from pathlib import Path

from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont, ImageOps

PROJECT = Path(__file__).resolve().parents[1]
REPO = PROJECT.parents[1]
ASSETS = PROJECT / "public" / "natal"
OUTPUT = REPO / "entregas" / "natal_3d_20s.mp4"
THUMBNAIL = REPO / "entregas" / "natal_3d_miniatura.jpg"
PREVIEW_DIR = PROJECT / "out" / "natal_cinematico_preview"
VOICE = ASSETS / "narracao.mp3"
MUSIC = ASSETS / "trilha_natal.wav"
WIDTH, HEIGHT, FPS, DURATION = 1920, 1080, 30, 20
TOTAL_FRAMES = FPS * DURATION
TRANSITION = 0.46

SCENES = [
    # name, file, start, end, zoom-in, zoom-out, focus-start, focus-end
    ("establish", "cenario_3d_16x9.jpg", 0.00, 1.52, 1.00, 1.018, (0.50, 0.50), (0.50, 0.51)),
    ("chegada", "frame3d_chegada.png", 1.30, 5.33, 1.00, 1.075, (0.52, 0.50), (0.53, 0.51)),
    ("entrega", "frame3d_entrega.png", 5.10, 8.93, 1.01, 1.09, (0.57, 0.51), (0.57, 0.53)),
    ("magia", "frame3d_magia.png", 8.69, 11.73, 1.00, 1.055, (0.51, 0.51), (0.52, 0.52)),
    ("reacao", "frame3d_reacao.png", 11.49, 15.42, 1.01, 1.075, (0.55, 0.51), (0.56, 0.52)),
    ("aceno", "frame3d_aceno.png", 15.18, 20.00, 1.07, 1.015, (0.56, 0.51), (0.54, 0.52)),
]

FONT_ROOT = Path("/usr/share/fonts/truetype/dejavu")
SANS = FONT_ROOT / "DejaVuSans.ttf"
SANS_BOLD = FONT_ROOT / "DejaVuSans-Bold.ttf"
SERIF_BOLD = FONT_ROOT / "DejaVuSerif-Bold.ttf"


def font(path: Path, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(str(path), size) if path.exists() else ImageFont.load_default()


def ease(t: float) -> float:
    t = max(0.0, min(1.0, t))
    return t * t * (3 - 2 * t)


def fract(n: float) -> float:
    return n - math.floor(n)


def deterministic(i: int, salt: float) -> float:
    return fract(math.sin((i + 1) * salt) * 43758.5453123)


SNOW = [
    {
        "x": deterministic(i, 127.1) * WIDTH,
        "y": deterministic(i, 269.5) * HEIGHT,
        "r": 1.0 + deterministic(i, 63.7) * 3.8,
        "speed": 1.4 + deterministic(i, 91.3) * 3.5,
        "drift": (deterministic(i, 58.2) - 0.5) * 1.15,
        "phase": deterministic(i, 83.1) * math.pi * 2,
        "alpha": 0.18 + deterministic(i, 54.9) * 0.5,
    }
    for i in range(125)
]
TWINKLES = [
    (90 + deterministic(i, 45.1) * 1740, 42 + deterministic(i, 87.2) * 840,
     1.4 + deterministic(i, 52.6) * 2.7, deterministic(i, 19.3) * math.pi * 2)
    for i in range(16)
]


def load_scenes() -> list[dict]:
    result = []
    for name, filename, start, end, zin, zout, c0, c1 in SCENES:
        path = ASSETS / filename
        if not path.exists():
            raise SystemExit(f"Quadro-chave não encontrado: {path}")
        image = Image.open(path).convert("RGB")
        image = ImageOps.fit(image, (WIDTH, HEIGHT), Image.Resampling.LANCZOS, centering=(0.5, 0.5))
        result.append({
            "name": name, "image": image, "start": start, "end": end,
            "zin": zin, "zout": zout, "c0": c0, "c1": c1,
        })
    return result


def render_camera(scene: dict, t: float) -> Image.Image:
    duration = max(0.001, scene["end"] - scene["start"])
    p = max(0.0, min(1.0, (t - scene["start"]) / duration))
    p = ease(p)
    zoom = scene["zin"] + (scene["zout"] - scene["zin"]) * p
    cx = scene["c0"][0] + (scene["c1"][0] - scene["c0"][0]) * p
    cy = scene["c0"][1] + (scene["c1"][1] - scene["c0"][1]) * p
    sw, sh = round(WIDTH * zoom), round(HEIGHT * zoom)
    source = scene["image"].resize((sw, sh), Image.Resampling.LANCZOS)
    left = round(cx * sw - WIDTH / 2)
    top = round(cy * sh - HEIGHT / 2)
    left = max(0, min(sw - WIDTH, left))
    top = max(0, min(sh - HEIGHT, top))
    return source.crop((left, top, left + WIDTH, top + HEIGHT))


def scene_at(t: float, scenes: list[dict]) -> Image.Image:
    idx = 0
    for i in range(1, len(scenes)):
        if t >= scenes[i]["start"]:
            idx = i
        else:
            break
    current = render_camera(scenes[idx], t)
    if idx > 0:
        start = scenes[idx]["start"]
        p = max(0.0, min(1.0, (t - start) / TRANSITION))
        if p < 1.0:
            previous = render_camera(scenes[idx - 1], t)
            current = Image.blend(previous, current, ease(p))
    return current


def draw_snow(image: Image.Image, frame: int) -> Image.Image:
    t = frame / FPS
    layer = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
    draw = ImageDraw.Draw(layer)
    for flake in SNOW:
        y = (flake["y"] + frame * flake["speed"]) % (HEIGHT + 30) - 15
        x = (flake["x"] + math.sin(frame * 0.019 + flake["phase"]) * 23 + frame * flake["drift"] + WIDTH) % WIDTH
        pulse = 0.75 + 0.25 * math.sin(frame * 0.048 + flake["phase"])
        alpha = round(255 * flake["alpha"] * pulse)
        r = flake["r"]
        draw.ellipse((x - r, y - r, x + r, y + r), fill=(255, 253, 248, alpha))
        if r > 3.5:
            draw.ellipse((x - r * 2, y - r * 2, x + r * 2, y + r * 2), fill=(255, 245, 218, round(alpha * 0.08)))
    for x, y, r, phase in TWINKLES:
        glow = 0.15 + 0.45 * (0.5 + 0.5 * math.sin(frame * 0.07 + phase))
        draw.ellipse((x - r, y - r, x + r, y + r), fill=(255, 236, 194, round(210 * glow)))
    image = Image.alpha_composite(image.convert("RGBA"), layer)

    # The parcel gets a warm, restrained glimmer at the handoff, not a distracting flare.
    handoff = ease((t - 8.9) / 0.45) * (1 - ease((t - 11.65) / 0.55))
    if handoff > 0.01:
        glow = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
        gd = ImageDraw.Draw(glow)
        cx, cy = round(WIDTH * 0.50), round(HEIGHT * 0.54)
        gd.ellipse((cx - 95, cy - 95, cx + 95, cy + 95), fill=(255, 202, 90, round(30 * handoff)))
        glow = glow.filter(ImageFilter.GaussianBlur(36))
        image = Image.alpha_composite(image, glow)
        sparkle = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
        sd = ImageDraw.Draw(sparkle)
        for i in range(7):
            angle = frame * 0.047 + i * math.tau / 7
            radius = 58 + 10 * math.sin(frame * 0.11 + i)
            x = cx + math.cos(angle) * radius
            y = cy + math.sin(angle) * radius * 0.7
            r = 2.5 + 1.8 * (0.5 + 0.5 * math.sin(frame * 0.14 + i))
            a = round(190 * handoff)
            sd.line((x - r * 2, y, x + r * 2, y), fill=(255, 246, 205, a), width=2)
            sd.line((x, y - r * 2, x, y + r * 2), fill=(255, 246, 205, a), width=2)
        image = Image.alpha_composite(image, sparkle)
    return image


def draw_title(image: Image.Image, t: float, small_font: ImageFont.FreeTypeFont,
               hero_font: ImageFont.FreeTypeFont, sub_font: ImageFont.FreeTypeFont) -> Image.Image:
    overlay = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)
    opener = ease(t / 0.65) * (1 - ease((t - 2.05) / 0.45))
    if opener > 0.01:
        alpha = round(232 * opener)
        box = (48, 44, 450, 108)
        draw.rounded_rectangle(box, radius=31, fill=(105, 20, 31, round(225 * opener)), outline=(255, 222, 165, round(185 * opener)), width=2)
        draw.ellipse((72, 70, 84, 82), fill=(255, 215, 130, alpha))
        draw.text((104, 59), "UMA HISTÓRIA DE NATAL", font=small_font, fill=(255, 247, 229, alpha))

    finale = ease((t - 17.5) / 0.75)
    if finale > 0.01:
        alpha = round(245 * finale)
        panel = (747, 40, 1335, 159)
        draw.rounded_rectangle(panel, radius=30, fill=(7, 20, 43, round(150 * finale)), outline=(255, 222, 164, round(190 * finale)), width=3)
        title = "Feliz Natal!"
        bbox = draw.textbbox((0, 0), title, font=hero_font, stroke_width=2)
        x = (panel[0] + panel[2] - (bbox[2] - bbox[0])) // 2
        draw.text((x, 48), title, font=hero_font, fill=(255, 244, 220, alpha), stroke_width=2, stroke_fill=(46, 25, 25, round(210 * finale)))
        sub = "Que a alegria chegue à sua casa"
        bbox2 = draw.textbbox((0, 0), sub, font=sub_font)
        x2 = (panel[0] + panel[2] - (bbox2[2] - bbox2[0])) // 2
        draw.text((x2, 121), sub, font=sub_font, fill=(255, 225, 172, alpha))
    return Image.alpha_composite(image.convert("RGBA"), overlay).convert("RGB")


def render_frame(frame: int, scenes: list[dict], small_font, hero_font, sub_font) -> Image.Image:
    t = frame / FPS
    image = scene_at(t, scenes)
    image = draw_snow(image, frame)
    image = draw_title(image, t, small_font, hero_font, sub_font)
    # A soft vignette preserves luminous reds and makes the image read as one film frame.
    if frame < 18 or frame > TOTAL_FRAMES - 30:
        strength = 0.82 if frame < 18 else min(1.0, (frame - (TOTAL_FRAMES - 30)) / 30)
        fade = Image.new("RGB", (WIDTH, HEIGHT), (5, 9, 19))
        mask = Image.new("L", (WIDTH, HEIGHT), 0)
        pixels = mask.load()
        cx, cy = WIDTH / 2, HEIGHT / 2
        for y in range(0, HEIGHT, 4):
            for x in range(0, WIDTH, 4):
                radius = math.sqrt(((x - cx) / (WIDTH * 0.68)) ** 2 + ((y - cy) / (HEIGHT * 0.68)) ** 2)
                a = int(max(0, min(1, (radius - 0.72) / 0.52)) * 52 * strength)
                for yy in range(y, min(y + 4, HEIGHT)):
                    for xx in range(x, min(x + 4, WIDTH)):
                        pixels[xx, yy] = a
        image = Image.composite(fade, image, mask)
    return image


def find_ffmpeg() -> str:
    system = shutil.which("ffmpeg")
    if system:
        return system
    packaged = PROJECT / "node_modules" / "@remotion" / "compositor-linux-x64-gnu" / "ffmpeg"
    if packaged.exists():
        return str(packaged)
    raise SystemExit("FFmpeg não encontrado no PATH nem no pacote do projeto.")


def main() -> None:
    for required in (VOICE, MUSIC):
        if not required.exists():
            raise SystemExit(f"Áudio necessário ausente: {required}")
    scenes = load_scenes()
    small_font = font(SANS_BOLD, 24)
    hero_font = font(SERIF_BOLD, 66)
    sub_font = font(SANS, 22)

    if "--preview" in __import__("sys").argv:
        PREVIEW_DIR.mkdir(parents=True, exist_ok=True)
        for frame in (0, 60, 150, 220, 285, 340, 405, 470, 540, 585):
            image = render_frame(frame, scenes, small_font, hero_font, sub_font)
            path = PREVIEW_DIR / f"frame_{frame:03d}.jpg"
            image.save(path, quality=91, optimize=True)
            print(path)
        return

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    ffmpeg = find_ffmpeg()
    audio_mix = (
        "[1:a]atempo=1.12,volume=1.0,aformat=sample_rates=44100:channel_layouts=stereo[voice];"
        "[2:a]volume=0.18,aformat=sample_rates=44100:channel_layouts=stereo[music];"
        "[voice][music]amix=inputs=2:duration=longest:dropout_transition=0[aout]"
    )
    command = [
        ffmpeg, "-y", "-hide_banner", "-loglevel", "error",
        "-f", "image2pipe", "-vcodec", "mjpeg", "-framerate", str(FPS), "-i", "pipe:0",
        "-i", str(VOICE), "-i", str(MUSIC), "-filter_complex", audio_mix,
        "-map", "0:v:0", "-map", "[aout]", "-t", str(DURATION), "-r", str(FPS),
        "-vf", "scale=in_range=full:out_range=tv,format=yuv420p",
        "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", "-threads", "2",
        "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart",
        "-metadata", "title=Feliz Natal - uma entrega especial",
        "-metadata", "comment=Curta com visual 3D criado com base no layout natalino fornecido",
        str(OUTPUT),
    ]
    process = subprocess.Popen(command, stdin=subprocess.PIPE)
    assert process.stdin is not None
    try:
        for frame in range(TOTAL_FRAMES):
            image = render_frame(frame, scenes, small_font, hero_font, sub_font)
            encoded = BytesIO()
            image.save(encoded, format="JPEG", quality=95, subsampling=0)
            try:
                process.stdin.write(encoded.getvalue())
            except BrokenPipeError:
                raise SystemExit(f"FFmpeg encerrou durante o quadro {frame}.")
            if frame % 60 == 0 or frame == TOTAL_FRAMES - 1:
                print(f"Render cinematográfico {frame + 1}/{TOTAL_FRAMES}", flush=True)
    finally:
        if not process.stdin.closed:
            process.stdin.close()
    status = process.wait()
    if status != 0:
        raise SystemExit(f"FFmpeg terminou com código {status}.")

    subprocess.run([
        ffmpeg, "-y", "-hide_banner", "-loglevel", "error", "-ss", "18.5", "-i", str(OUTPUT),
        "-frames:v", "1", "-q:v", "2", str(THUMBNAIL),
    ], check=True)
    print(f"Vídeo pronto: {OUTPUT} ({OUTPUT.stat().st_size / 1_000_000:.1f} MB)")
    print(f"Miniatura: {THUMBNAIL}")


if __name__ == "__main__":
    main()
