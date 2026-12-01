#!/usr/bin/env python3
"""Renderiza o Short vertical do Cristo Redentor (Pillow + FFmpeg)."""
from __future__ import annotations

import math
import subprocess
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont
import imageio_ffmpeg

ROOT = Path(__file__).resolve().parent
OUT = ROOT / "cristo_redentor_short.mp4"
W, H, FPS = 720, 1280, 30
DURATION = 41.0
SCENES = [ROOT / "cena-01.jpg", ROOT / "cena-02.jpg", ROOT / "cena-03.jpg"]
VOICE = ROOT / "narracao.mp3"

# Each phrase is timed in proportion to its spoken word count, keeping subtitles
# in sync with the narration without requiring external transcription software.
CAPTIONS = [
    "Lá no alto do Corcovado,",
    "de braços abertos sobre o Rio,",
    "está um dos monumentos mais famosos",
    "do planeta: o Cristo Redentor.",
    "A construção começou em 1922",
    "e foi inaugurada em 1931.",
    "São 30 metros de estátua,",
    "sobre um pedestal de 8 metros.",
    "Feito de concreto armado e revestido",
    "por milhares de pequenos triângulos",
    "de pedra-sabão, o Cristo encara a cidade",
    "e recebe visitantes do mundo inteiro.",
    "Daqui, a paisagem parece não ter fim.",
    "Um símbolo de acolhimento que virou cartão-postal do Brasil.",
    "Você já viu o Cristo de perto?",
]

FONT_REG = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
FONT_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"

def font(path: str, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(path, size)

F_CAPTION = font(FONT_BOLD, 37)
F_LABEL = font(FONT_BOLD, 19)
F_TITLE = font(FONT_BOLD, 50)
F_META = font(FONT_REG, 19)

# Prepare a gently oversized canvas for a slow Ken Burns push-in.
CANVASES = []
for path in SCENES:
    im = Image.open(path).convert("RGB")
    scale = max(W * 1.30 / im.width, H * 1.30 / im.height)
    im = im.resize((round(im.width * scale), round(im.height * scale)), Image.Resampling.LANCZOS)
    CANVASES.append(im)


def wrap_words(text: str, draw: ImageDraw.ImageDraw, max_width: int) -> list[str]:
    lines: list[str] = []
    current = ""
    for word in text.split():
        candidate = f"{current} {word}".strip()
        if current and draw.textbbox((0, 0), candidate, font=F_CAPTION)[2] > max_width:
            lines.append(current)
            current = word
        else:
            current = candidate
    if current:
        lines.append(current)
    return lines

# Phrase intervals follow the narrated pacing, with a little extra time for the
# closing question. Weights are syllable-friendly word counts, then normalized.
weights = [max(3, len(s.split())) for s in CAPTIONS]
total_weight = sum(weights)
starts: list[float] = []
ends: list[float] = []
t = 0.25
for idx, weight in enumerate(weights):
    span = (DURATION - 0.55) * weight / total_weight
    starts.append(t)
    t += span
    ends.append(t)


def scene_for(time_s: float) -> int:
    return min(2, int(time_s / (DURATION / 3)))


def background_at(time_s: float) -> Image.Image:
    idx = scene_for(time_s)
    local = (time_s - idx * DURATION / 3) / (DURATION / 3)
    src = CANVASES[idx]
    extra_x = max(0, src.width - W)
    extra_y = max(0, src.height - H)
    # A restrained forward push plus a subtle drift keeps the stills alive.
    zoom = 1.0 + 0.045 * max(0.0, min(1.0, local))
    cw, ch = round(W / zoom), round(H / zoom)
    drift_x = math.sin(local * math.pi / 2) * extra_x * 0.10
    drift_y = local * extra_y * 0.16
    left = max(0, min(src.width - cw, round((src.width - cw) / 2 + drift_x)))
    top = max(0, min(src.height - ch, round((src.height - ch) / 2 + drift_y)))
    frame = src.crop((left, top, left + cw, top + ch)).resize((W, H), Image.Resampling.LANCZOS)
    # Soft top and bottom vignettes lend contrast to overlays without hiding the scene.
    shade = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shade)
    for y in range(310):
        a = int(108 * (1 - y / 310) ** 1.6)
        sd.line((0, y, W, y), fill=(7, 19, 31, a))
    for y in range(430):
        a = int(156 * (y / 430) ** 1.5)
        yy = H - 430 + y
        sd.line((0, yy, W, yy), fill=(4, 12, 19, a))
    return Image.alpha_composite(frame.convert("RGBA"), shade)


def draw_pill(draw: ImageDraw.ImageDraw, x: int, y: int, text: str) -> None:
    box = draw.textbbox((0, 0), text, font=F_LABEL)
    width = box[2] - box[0]
    draw.rounded_rectangle((x, y, x + width + 30, y + 42), radius=21, fill=(8, 22, 34, 178), outline=(255, 255, 255, 80), width=1)
    draw.text((x + 15, y + 9), text, font=F_LABEL, fill=(255, 255, 255, 245))


def render_frame(time_s: float, caption: str | None) -> Image.Image:
    frame = background_at(time_s)
    draw = ImageDraw.Draw(frame, "RGBA")
    scene = scene_for(time_s)
    draw_pill(draw, 42, 55, ["RIO DE JANEIRO  ·  BRASIL", "1922 — 1931  ·  CORCOVADO", "UM CARTÃO-POSTAL DO MUNDO"][scene])

    # Opening title, kept in the empty sky to preserve the statue's silhouette.
    if time_s < 3.6:
        alpha = int(255 * min(1, max(0, (3.6 - time_s) / 0.65)))
        draw.text((44, 123), "UM SÍMBOLO", font=F_TITLE, fill=(255, 255, 255, alpha), stroke_width=2, stroke_fill=(0, 0, 0, int(alpha * .55)))
        draw.text((44, 181), "DE BRAÇOS ABERTOS", font=font(FONT_BOLD, 31), fill=(255, 255, 255, alpha), stroke_width=1, stroke_fill=(0, 0, 0, int(alpha * .5)))

    # Small fact callout in the upper left during the architecture section.
    if 13.66 <= time_s < 27.33:
        fact = "30 m + 8 m"
        draw.text((44, 128), fact, font=font(FONT_BOLD, 42), fill=(255, 222, 160, 245), stroke_width=2, stroke_fill=(0, 0, 0, 100))
        draw.text((47, 181), "ESTÁTUA + PEDESTAL", font=F_META, fill=(255, 255, 255, 230))

    if caption:
        lines = wrap_words(caption, draw, W - 108)
        line_h = 51
        text_h = line_h * len(lines)
        top = H - 210 - text_h
        # Translucent caption slab with an amber accent.
        draw.rounded_rectangle((33, top - 21, W - 33, H - 126), radius=22, fill=(7, 18, 27, 177), outline=(255, 255, 255, 42), width=1)
        draw.rounded_rectangle((33, top - 21, 41, H - 126), radius=4, fill=(244, 184, 91, 255))
        for i, line in enumerate(lines):
            draw.text((61, top + i * line_h), line, font=F_CAPTION, fill=(255, 255, 255, 255), stroke_width=1, stroke_fill=(0, 0, 0, 110))

    # Progress line and persistent short-form identity.
    progress = min(1, time_s / DURATION)
    draw.rounded_rectangle((42, H - 63, W - 42, H - 57), radius=3, fill=(255, 255, 255, 90))
    draw.rounded_rectangle((42, H - 63, 42 + round((W - 84) * progress), H - 57), radius=3, fill=(255, 203, 116, 245))
    draw.text((44, H - 45), "CRISTO REDENTOR  ·  RIO, BRASIL", font=font(FONT_BOLD, 14), fill=(255, 255, 255, 205))
    return frame.convert("RGB")


def main() -> None:
    if not VOICE.exists():
        raise SystemExit(f"Áudio de narração não encontrado: {VOICE}")
    ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
    cmd = [
        ffmpeg, "-y", "-hide_banner", "-loglevel", "error",
        "-f", "rawvideo", "-vcodec", "rawvideo", "-pix_fmt", "rgb24",
        "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
        "-i", str(VOICE), "-map", "0:v:0", "-map", "1:a:0",
        "-c:v", "libx264", "-preset", "medium", "-crf", "21",
        "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "128k",
        "-t", str(DURATION), "-movflags", "+faststart", str(OUT),
    ]
    process = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    assert process.stdin is not None
    total_frames = round(DURATION * FPS)
    try:
        for index in range(total_frames):
            now = index / FPS
            current = next((CAPTIONS[i] for i, (a, b) in enumerate(zip(starts, ends)) if a <= now < b), None)
            frame = render_frame(now, current)
            process.stdin.write(frame.tobytes())
            if index % 300 == 0:
                print(f"Render: {index}/{total_frames} quadros", flush=True)
    finally:
        process.stdin.close()
    result = process.wait()
    if result != 0:
        raise SystemExit(f"FFmpeg encerrou com código {result}")
    print(f"Vídeo criado: {OUT} ({OUT.stat().st_size / 1024 / 1024:.1f} MB)")

if __name__ == "__main__":
    main()
