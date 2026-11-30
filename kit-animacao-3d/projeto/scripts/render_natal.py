#!/usr/bin/env python3
"""Renderiza um curta natalino de 20 s baseado no layout fornecido.

O panorama inferior do layout é usado como cenário; dois recortes 3D do Papai Noel,
criados a partir do design mostrado no próprio layout, ganham movimento sobre a cena.
Pillow faz a composição quadro a quadro e o FFmpeg empacotado pelo Remotion codifica o MP4.
"""
from __future__ import annotations

import math
import shutil
import subprocess
from io import BytesIO
from pathlib import Path

try:
    from PIL import (
        Image,
        ImageChops,
        ImageDraw,
        ImageEnhance,
        ImageFilter,
        ImageFont,
        ImageOps,
    )
except ImportError as exc:
    raise SystemExit(
        "Pillow não está instalado. Rode: python -m pip install -r requirements-render.txt"
    ) from exc

PROJECT = Path(__file__).resolve().parents[1]
REPOSITORY = PROJECT.parents[1]
PUBLIC = PROJECT / "public" / "natal"
SOURCE_IMAGE = PUBLIC / "layout_referencia.png"
VOICE = PUBLIC / "narracao.mp3"
MUSIC = PUBLIC / "trilha_natal.wav"
SANTA_WAVE = PUBLIC / "personagem_papai_noel_acenando.png"
SANTA_GIFT = PUBLIC / "personagem_papai_noel_presente.png"
OUTPUT = REPOSITORY / "entregas" / "natal_20s.mp4"
THUMBNAIL = REPOSITORY / "entregas" / "natal_miniatura.jpg"

WIDTH, HEIGHT, FPS, DURATION = 1920, 1080, 30, 20
TOTAL_FRAMES = FPS * DURATION

# Cortes limpos da faixa inferior: removem o cabeçalho do layout e sua moldura.
SCENE_BOX = (8, 488, 1528, 1010)
VILLAGE_BOX = (878, 488, 1528, 1010)
SCENE_HEIGHT = SCENE_BOX[3] - SCENE_BOX[1]

# Movimento de câmera lento sobre a entrega do presente.
CAMERA_FRAMES = [0, 120, 300]
CAMERA_X = [0, 12, 150]
CAMERA_ZOOM = [1.0, 1.035, 1.105]

# Quebras alinhadas às pausas da locução escolhida.
CAPTIONS = [
    (0, 132, ["Na noite de Natal, cada luz acesa", "guarda um desejo."]),
    (132, 300, ["Entre presentes e abraços,", "a maior magia está em compartilhar carinho."]),
    (300, 455, ["Renovar a esperança e estar perto", "de quem faz a vida mais bonita."]),
    (455, 540, ["Que essa alegria encontre", "sua casa."]),
]
TRANSITION_START = 296
TRANSITION_END = 314
GIFT_IN_START = 314
GIFT_IN_END = 343
POSE_CHANGE_START = 463
POSE_CHANGE_END = 469

FONT_DIR = Path("/usr/share/fonts/truetype/dejavu")
SANS = FONT_DIR / "DejaVuSans.ttf"
SANS_BOLD = FONT_DIR / "DejaVuSans-Bold.ttf"
SERIF_BOLD = FONT_DIR / "DejaVuSerif-Bold.ttf"


def font(path: Path, size: int) -> ImageFont.FreeTypeFont:
    if path.exists():
        return ImageFont.truetype(str(path), size=size)
    return ImageFont.load_default()


def ease_in_out_cubic(value: float) -> float:
    value = max(0.0, min(1.0, value))
    if value < 0.5:
        return 4.0 * value * value * value
    return 1.0 - ((-2.0 * value + 2.0) ** 3) / 2.0


def smootherstep(value: float) -> float:
    value = max(0.0, min(1.0, value))
    return value * value * (3.0 - 2.0 * value)


def keyframed(frame: float, frames: list[float], values: list[float]) -> float:
    for index in range(len(frames) - 1):
        start, end = frames[index], frames[index + 1]
        if frame <= end:
            progress = (frame - start) / (end - start)
            eased = ease_in_out_cubic(progress)
            return values[index] + (values[index + 1] - values[index]) * eased
    return values[-1]


def fract(value: float) -> float:
    return value - math.floor(value)


FLAKES = [
    {
        "x": fract(math.sin(i * 127.1 + 12.8) * 43758.5453) * WIDTH,
        "y": fract(math.sin(i * 269.5 + 3.4) * 24634.6345) * 1120,
        "size": 1.3 + fract(math.sin(i * 63.7 + 7.1) * 16543.225) * 4.5,
        "speed": 0.9 + fract(math.sin(i * 91.3 + 2.6) * 32854.422) * 3.1,
        "drift": (fract(math.sin(i * 58.2 + 11.9) * 15673.513) - 0.5) * 0.8,
        "phase": fract(math.sin(i * 83.1 + 4.8) * 9742.31) * math.pi * 2,
        "opacity": 0.2 + fract(math.sin(i * 54.9 + 6.3) * 16312.91) * 0.5,
    }
    for i in range(132)
]
TWINKLES = [
    {
        "x": 90 + fract(math.sin(i * 91.7 + 5) * 39213.4) * 1740,
        "y": 65 + fract(math.sin(i * 42.3 + 9) * 27932.1) * 800,
        "size": 2.5 + fract(math.sin(i * 17.2 + 4) * 21918.7) * 5,
        "phase": i * 1.71,
    }
    for i in range(14)
]


def alpha_composite(base: Image.Image, overlay: Image.Image) -> Image.Image:
    return Image.alpha_composite(base.convert("RGBA"), overlay.convert("RGBA"))


def draw_layer(canvas: Image.Image, layer: Image.Image, xy: tuple[int, int]) -> Image.Image:
    """Alpha-composite a layer while safely clipping negative/offscreen coordinates."""
    x, y = xy
    x0, y0 = max(0, x), max(0, y)
    x1, y1 = min(WIDTH, x + layer.width), min(HEIGHT, y + layer.height)
    if x0 >= x1 or y0 >= y1:
        return canvas
    clipped = layer.crop((x0 - x, y0 - y, x1 - x, y1 - y))
    canvas.alpha_composite(clipped, (x0, y0))
    return canvas


def draw_centered_text(
    draw: ImageDraw.ImageDraw,
    center_x: int,
    y: int,
    text: str,
    typeface: ImageFont.FreeTypeFont,
    fill: tuple[int, int, int, int],
    stroke_width: int = 0,
    stroke_fill: tuple[int, int, int, int] = (0, 0, 0, 0),
) -> None:
    bbox = draw.textbbox((0, 0), text, font=typeface, stroke_width=stroke_width)
    x = round(center_x - (bbox[2] - bbox[0]) / 2)
    draw.text(
        (x, y),
        text,
        font=typeface,
        fill=fill,
        stroke_width=stroke_width,
        stroke_fill=stroke_fill,
    )


def make_vignette() -> Image.Image:
    small_w, small_h = 240, 135
    mask = Image.new("L", (small_w, small_h), 0)
    pixels = mask.load()
    cx, cy = (small_w - 1) / 2, (small_h - 1) / 2
    for y in range(small_h):
        for x in range(small_w):
            radius = math.sqrt(
                ((x - cx) / (small_w * 0.54)) ** 2
                + ((y - cy) / (small_h * 0.54)) ** 2
            )
            pixels[x, y] = int(max(0.0, min(1.0, (radius - 0.69) / 0.36)) * 92)
    mask = mask.resize((WIDTH, HEIGHT), Image.Resampling.BICUBIC)
    overlay = Image.new("RGBA", (WIDTH, HEIGHT), (2, 8, 22, 0))
    overlay.putalpha(mask)
    return overlay


def make_village_backdrop(village: Image.Image) -> tuple[Image.Image, Image.Image, Image.Image]:
    """Softly extend the snowy village to widescreen, with a crisp panel on the right."""
    blurred = ImageOps.fit(
        village,
        (WIDTH, HEIGHT),
        method=Image.Resampling.LANCZOS,
        centering=(0.55, 0.44),
    )
    blurred = ImageEnhance.Color(blurred).enhance(1.12)
    blurred = ImageEnhance.Brightness(blurred).enhance(0.52)
    blurred = blurred.filter(ImageFilter.GaussianBlur(34))
    cool_tint = Image.new("RGB", (WIDTH, HEIGHT), (8, 20, 46))
    blurred = Image.blend(blurred, cool_tint, 0.22).convert("RGBA")

    panel_height = HEIGHT
    panel_width = round(village.width * panel_height / village.height)
    panel = village.resize((panel_width, panel_height), Image.Resampling.LANCZOS).convert("RGBA")
    # A soft alpha ramp at the left edge integrates the artwork with its blurred extension.
    ramp_width = min(126, panel_width)
    ramp = Image.new("L", (panel_width, 1), 255)
    values = [round(255 * smootherstep(x / max(1, ramp_width - 1))) for x in range(ramp_width)]
    ramp.putdata(values + [255] * (panel_width - ramp_width))
    mask = ramp.resize((panel_width, panel_height))
    panel.putalpha(mask)
    return blurred, panel, mask


def render_village_background(
    frame: int,
    village_blur: Image.Image,
    village_panel: Image.Image,
    village_mask: Image.Image,
) -> Image.Image:
    canvas = village_blur.copy()
    # A slow push-in gives the final village shot some motion without distracting from Santa.
    zoom = 1.0 + 0.018 * smootherstep((frame - 315) / 285)
    panel_width = max(1, round(village_panel.width * zoom))
    panel_height = max(1, round(village_panel.height * zoom))
    panel = village_panel.resize((panel_width, panel_height), Image.Resampling.LANCZOS)
    mask = village_mask.resize((panel_width, panel_height), Image.Resampling.LANCZOS)
    panel.putalpha(mask)
    x = WIDTH - panel_width
    y = (HEIGHT - panel_height) // 2
    canvas = draw_layer(canvas, panel, (x, y))

    # Very subtle blue dusk wash on the left keeps the character and final greeting legible.
    shade = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
    shade_draw = ImageDraw.Draw(shade)
    for x_pos in range(0, 720, 4):
        alpha = int(74 * (1.0 - x_pos / 720))
        if alpha > 0:
            shade_draw.line((x_pos, 0, x_pos, HEIGHT), fill=(5, 15, 35, alpha), width=4)
    canvas = alpha_composite(canvas, shade)
    return canvas


def render_panorama(frame: int, scene: Image.Image) -> tuple[Image.Image, float, float, float]:
    camera_x = keyframed(frame, CAMERA_FRAMES, CAMERA_X)
    zoom = keyframed(frame, CAMERA_FRAMES, CAMERA_ZOOM)
    scale = HEIGHT / SCENE_HEIGHT * zoom
    scaled_size = (round(scene.width * scale), round(scene.height * scale))
    foreground = scene.resize(scaled_size, Image.Resampling.LANCZOS)
    canvas = Image.new("RGBA", (WIDTH, HEIGHT), (7, 16, 36, 255))
    left = round(-camera_x * scale)
    top = round((HEIGHT - scaled_size[1]) / 2)
    canvas = draw_layer(canvas, foreground.convert("RGBA"), (left, top))
    return canvas, camera_x, zoom, scale


def wipe_transition(old: Image.Image, new: Image.Image, progress: float) -> Image.Image:
    """Reveal the snowy village from right to left instead of double-exposing the scene."""
    feather = 180
    edge = WIDTH + feather / 2 - (WIDTH + feather) * max(0.0, min(1.0, progress))
    start = edge - feather / 2
    row = Image.new("L", (WIDTH, 1))
    row.putdata([round(255 * smootherstep((x - start) / feather)) for x in range(WIDTH)])
    mask = row.resize((WIDTH, HEIGHT), Image.Resampling.NEAREST)
    return Image.composite(new, old, mask)


def draw_scene_label(image: Image.Image, small_bold: ImageFont.FreeTypeFont) -> Image.Image:
    overlay = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)
    draw.rounded_rectangle(
        (42, 28, 498, 82),
        radius=27,
        fill=(113, 24, 31, 222),
        outline=(255, 222, 166, 148),
        width=2,
    )
    draw.ellipse((62, 49, 72, 59), fill=(255, 211, 119, 255))
    draw.ellipse((58, 45, 76, 63), outline=(255, 211, 119, 126), width=2)
    draw.text(
        (92, 43),
        "UMA HISTÓRIA DE NATAL",
        font=small_bold,
        fill=(255, 246, 227, 255),
    )
    return alpha_composite(image, overlay)


def draw_caption(
    image: Image.Image,
    frame: int,
    caption_font: ImageFont.FreeTypeFont,
) -> Image.Image:
    current = next(
        ((start, end, lines) for start, end, lines in CAPTIONS if start <= frame < end),
        None,
    )
    if current is None:
        return image
    start, end, lines = current
    opacity = min(
        max((frame - start) / 8.0, 0.0),
        max((end - frame) / 8.0, 0.0),
        1.0,
    )
    if opacity <= 0:
        return image

    alpha = round(168 * opacity)
    overlay = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)
    box = (150, HEIGHT - 62 - 124, WIDTH - 150, HEIGHT - 62)
    draw.rounded_rectangle(
        box,
        radius=26,
        fill=(6, 12, 25, alpha),
        outline=(255, 226, 176, round(126 * opacity)),
        width=2,
    )
    line_height = 45
    total_height = line_height * len(lines)
    first_y = box[1] + (124 - total_height) // 2 - 2
    for index, line in enumerate(lines):
        draw_centered_text(
            draw,
            WIDTH // 2,
            first_y + index * line_height,
            line,
            caption_font,
            (255, 248, 235, round(255 * opacity)),
            stroke_width=1,
            stroke_fill=(0, 0, 0, round(160 * opacity)),
        )
    return alpha_composite(image, overlay)


def draw_gift_glow(
    image: Image.Image,
    frame: int,
    camera_x: float,
    zoom: float,
    scale: float,
) -> Image.Image:
    if not 126 <= frame < 300:
        return image
    fade_in = smootherstep((frame - 126) / 18)
    fade_out = smootherstep((300 - frame) / 20)
    pulse = 0.78 + 0.22 * math.sin(frame * 0.11)
    strength = fade_in * fade_out * pulse
    # The focal point is the green-and-red gift being passed to the child in the source layout.
    source_x = 536 - SCENE_BOX[0]
    source_y = 666 - SCENE_BOX[1]
    center_x = round((source_x - camera_x) * scale)
    center_y = round(source_y * scale + (HEIGHT - SCENE_HEIGHT * HEIGHT / SCENE_HEIGHT * zoom) / 2)

    size = 228
    glow = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(glow)
    draw.ellipse((34, 34, size - 34, size - 34), fill=(255, 195, 71, round(58 * strength)))
    draw.ellipse((64, 64, size - 64, size - 64), fill=(255, 229, 158, round(62 * strength)))
    glow = glow.filter(ImageFilter.GaussianBlur(30))
    image = draw_layer(image, glow, (center_x - size // 2, center_y - size // 2))

    sparkle_overlay = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
    sparkle_draw = ImageDraw.Draw(sparkle_overlay)
    for index in range(4):
        angle = frame * 0.045 + index * math.pi / 2
        radius = 44 + 11 * math.sin(frame * 0.07 + index)
        x = center_x + math.cos(angle) * radius
        y = center_y + math.sin(angle) * radius * 0.72
        twinkle = 0.5 + 0.5 * math.sin(frame * 0.16 + index * 1.6)
        r = 2.5 + twinkle * 3.2
        a = round(205 * strength * twinkle)
        sparkle_draw.ellipse((x - r, y - r, x + r, y + r), fill=(255, 245, 213, a))
        sparkle_draw.line((x - r * 1.8, y, x + r * 1.8, y), fill=(255, 238, 189, round(a * 0.7)), width=1)
        sparkle_draw.line((x, y - r * 1.8, x, y + r * 1.8), fill=(255, 238, 189, round(a * 0.7)), width=1)
    return alpha_composite(image, sparkle_overlay)


def draw_soft_glow(image: Image.Image, center: tuple[int, int], radius: int, color: tuple[int, int, int], opacity: float) -> Image.Image:
    size = radius * 2
    glow = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(glow)
    draw.ellipse((radius // 3, radius // 3, size - radius // 3, size - radius // 3), fill=(*color, round(72 * opacity)))
    glow = glow.filter(ImageFilter.GaussianBlur(radius * 0.45))
    return draw_layer(image, glow, (center[0] - radius, center[1] - radius))


def composite_with_opacity(
    canvas: Image.Image,
    asset: Image.Image,
    xy: tuple[int, int],
    opacity: float,
) -> Image.Image:
    opacity = max(0.0, min(1.0, opacity))
    if opacity <= 0:
        return canvas
    if opacity >= 0.999:
        return draw_layer(canvas, asset, xy)
    overlay = asset.copy()
    opacity_layer = Image.new("L", asset.size, round(255 * opacity))
    overlay.putalpha(ImageChops.multiply(asset.getchannel("A"), opacity_layer))
    return draw_layer(canvas, overlay, xy)


def draw_santa(
    image: Image.Image,
    frame: int,
    gift_santa: Image.Image,
    waving_santa: Image.Image,
) -> Image.Image:
    # Entry on the snowy village stage with the gift, followed by a gentle crossfade to a wave.
    entrance = smootherstep((frame - GIFT_IN_START) / (GIFT_IN_END - GIFT_IN_START))
    leave_gift = 1.0 - smootherstep((frame - POSE_CHANGE_START) / (POSE_CHANGE_END - POSE_CHANGE_START))
    gift_opacity = entrance * leave_gift
    wave_opacity = smootherstep((frame - POSE_CHANGE_START) / (POSE_CHANGE_END - POSE_CHANGE_START))

    if gift_opacity <= 0 and wave_opacity <= 0:
        return image

    bob = round(3.0 * math.sin(frame * 0.075))
    height = gift_santa.height
    baseline_y = HEIGHT - height + 6 + bob
    gift_x = round(-gift_santa.width - 18 + (72 + gift_santa.width + 18) * entrance)
    wave_x = 3
    gift_center = (gift_x + gift_santa.width // 2, baseline_y + round(height * 0.48))

    # A soft pool of warm light and a snow-shadow ground the cutout in the scene.
    if gift_opacity > 0.02:
        image = draw_soft_glow(image, gift_center, 176, (255, 188, 70), 0.20 * gift_opacity)
    shadow = Image.new("RGBA", (520, 96), (0, 0, 0, 0))
    shadow_draw = ImageDraw.Draw(shadow)
    shadow_draw.ellipse((20, 28, 500, 76), fill=(5, 11, 22, 80))
    shadow_draw.ellipse((54, 34, 466, 70), fill=(225, 237, 248, 36))
    shadow = shadow.filter(ImageFilter.GaussianBlur(18))
    image = draw_layer(image, shadow, (34, HEIGHT - 88))

    image = composite_with_opacity(image, gift_santa, (gift_x, baseline_y), gift_opacity)
    image = composite_with_opacity(image, waving_santa, (wave_x, baseline_y), wave_opacity)
    return image


def draw_final_greeting(
    image: Image.Image,
    frame: int,
    small_bold: ImageFont.FreeTypeFont,
    hero_font: ImageFont.FreeTypeFont,
) -> Image.Image:
    # The title arrives with the narrator's final "Feliz Natal!".
    opacity = smootherstep((frame - 538) / 17) * min(1.0, max(0.0, (600 - frame) / 12))
    if opacity <= 0:
        return image
    alpha = round(255 * opacity)
    overlay = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)
    center_x = 1050
    badge = (center_x - 212, 112, center_x + 212, 160)
    draw.rounded_rectangle(
        badge,
        radius=24,
        fill=(8, 18, 40, round(135 * opacity)),
        outline=(255, 224, 158, round(178 * opacity)),
        width=2,
    )
    draw_centered_text(
        draw,
        center_x,
        125,
        "COM CARINHO, PARA VOCÊ",
        small_bold,
        (255, 226, 164, alpha),
    )
    draw_centered_text(
        draw,
        center_x,
        178,
        "Feliz Natal!",
        hero_font,
        (255, 247, 226, alpha),
        stroke_width=2,
        stroke_fill=(31, 19, 24, round(210 * opacity)),
    )
    glow = overlay.filter(ImageFilter.GaussianBlur(18))
    glow.putalpha(glow.getchannel("A").point(lambda value: round(value * 0.17)))
    image = alpha_composite(image, glow)
    return alpha_composite(image, overlay)


def draw_snow(image: Image.Image, frame: int) -> Image.Image:
    overlay = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)
    for flake in FLAKES:
        y = (flake["y"] + frame * flake["speed"]) % 1160 - 40
        x = (flake["x"] + math.sin(frame * 0.021 + flake["phase"]) * 23 + frame * flake["drift"] + WIDTH) % WIDTH
        pulse = 0.72 + 0.28 * math.sin(frame * 0.05 + flake["phase"])
        alpha = max(0, min(255, round(255 * flake["opacity"] * pulse)))
        size = flake["size"]
        draw.ellipse((x, y, x + size, y + size), fill=(255, 253, 247, alpha))
        if size > 4.7:
            draw.ellipse((x - 2, y - 2, x + size + 2, y + size + 2), fill=(255, 248, 228, round(alpha * 0.13)))

    for star in TWINKLES:
        glow = 0.16 + 0.45 * (0.5 + 0.5 * math.sin(frame * 0.085 + star["phase"]))
        alpha = round(220 * glow)
        size = star["size"]
        x, y = star["x"], star["y"]
        draw.ellipse((x - size, y - size, x + size, y + size), fill=(255, 235, 193, round(alpha * 0.2)))
        draw.ellipse((x - 1.3, y - 1.3, x + 1.3, y + 1.3), fill=(255, 250, 225, alpha))
    return alpha_composite(image, overlay)


def draw_transition_flash(image: Image.Image, frame: int) -> Image.Image:
    midpoint = (TRANSITION_START + TRANSITION_END) / 2
    amount = max(0.0, 1.0 - abs(frame - midpoint) / 6.0) * 0.11
    if amount <= 0:
        return image
    wash = Image.new("RGBA", (WIDTH, HEIGHT), (255, 229, 178, round(255 * amount)))
    return alpha_composite(image, wash)


def render_frame(
    frame: int,
    scene: Image.Image,
    village_blur: Image.Image,
    village_panel: Image.Image,
    village_mask: Image.Image,
    gift_santa: Image.Image,
    waving_santa: Image.Image,
    vignette: Image.Image,
    caption_font: ImageFont.FreeTypeFont,
    small_bold: ImageFont.FreeTypeFont,
    hero_font: ImageFont.FreeTypeFont,
) -> Image.Image:
    if frame < TRANSITION_START:
        canvas, camera_x, zoom, scale = render_panorama(frame, scene)
    elif frame >= TRANSITION_END:
        canvas = render_village_background(frame, village_blur, village_panel, village_mask)
        camera_x = zoom = scale = 0.0
    else:
        panorama, camera_x, zoom, scale = render_panorama(frame, scene)
        village = render_village_background(frame, village_blur, village_panel, village_mask)
        blend = smootherstep((frame - TRANSITION_START) / (TRANSITION_END - TRANSITION_START))
        canvas = wipe_transition(panorama, village, blend)

    if frame < TRANSITION_END:
        canvas = draw_gift_glow(canvas, frame, camera_x, zoom, scale)
    else:
        canvas = draw_santa(canvas, frame, gift_santa, waving_santa)

    canvas = alpha_composite(canvas, vignette)
    canvas = draw_snow(canvas, frame)
    canvas = draw_scene_label(canvas, small_bold)
    canvas = draw_caption(canvas, frame, caption_font)
    canvas = draw_final_greeting(canvas, frame, small_bold, hero_font)
    canvas = draw_transition_flash(canvas, frame)

    if frame >= TOTAL_FRAMES - 18:
        alpha = round(255 * min(1.0, (frame - (TOTAL_FRAMES - 18)) / 18))
        fade = Image.new("RGBA", (WIDTH, HEIGHT), (5, 10, 24, alpha))
        canvas = alpha_composite(canvas, fade)
    return canvas.convert("RGB")


def find_ffmpeg() -> str:
    system = shutil.which("ffmpeg")
    if system:
        return system
    packaged = PROJECT / "node_modules" / "@remotion" / "compositor-linux-x64-gnu" / "ffmpeg"
    if packaged.exists():
        return str(packaged)
    raise SystemExit("FFmpeg não encontrado. Instale o FFmpeg ou rode npm ci dentro de projeto/.")


def prepare() -> tuple[Image.Image, Image.Image, Image.Image, Image.Image, Image.Image, Image.Image]:
    for asset in (SOURCE_IMAGE, VOICE, MUSIC, SANTA_GIFT, SANTA_WAVE):
        if not asset.exists():
            raise SystemExit(f"Arquivo necessário não encontrado: {asset}")

    source = Image.open(SOURCE_IMAGE).convert("RGB")
    scene = source.crop(SCENE_BOX)
    village = source.crop(VILLAGE_BOX)
    village_blur, village_panel, village_mask = make_village_backdrop(village)

    target_height = 748
    gift = Image.open(SANTA_GIFT).convert("RGBA")
    gift_size = (round(gift.width * target_height / gift.height), target_height)
    gift_santa = gift.resize(gift_size, Image.Resampling.LANCZOS)
    waving = Image.open(SANTA_WAVE).convert("RGBA")
    waving_size = (round(waving.width * target_height / waving.height), target_height)
    waving_santa = waving.resize(waving_size, Image.Resampling.LANCZOS)
    return scene, village_blur, village_panel, village_mask, gift_santa, waving_santa


def main() -> None:
    for asset in (SOURCE_IMAGE, VOICE, MUSIC, SANTA_GIFT, SANTA_WAVE):
        if not asset.exists():
            raise SystemExit(f"Arquivo necessário não encontrado: {asset}")

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    ffmpeg = find_ffmpeg()
    scene, village_blur, village_panel, village_mask, gift_santa, waving_santa = prepare()
    vignette = make_vignette()
    caption_font = font(SANS_BOLD, 39)
    small_bold = font(SANS_BOLD, 16)
    hero_font = font(SERIF_BOLD, 104)

    audio_mix = (
        "[1:a]atempo=1.12,volume=1.0,aformat=sample_rates=44100:channel_layouts=stereo[voice];"
        "[2:a]volume=0.18,aformat=sample_rates=44100:channel_layouts=stereo[music];"
        "[voice][music]amix=inputs=2:duration=longest:dropout_transition=0[aout]"
    )
    command = [
        ffmpeg,
        "-y",
        "-hide_banner",
        "-loglevel",
        "error",
        "-f",
        "image2pipe",
        "-vcodec",
        "png",
        "-framerate",
        str(FPS),
        "-i",
        "pipe:0",
        "-i",
        str(VOICE),
        "-i",
        str(MUSIC),
        "-filter_complex",
        audio_mix,
        "-map",
        "0:v:0",
        "-map",
        "[aout]",
        "-t",
        str(DURATION),
        "-r",
        str(FPS),
        "-c:v",
        "libx264",
        "-preset",
        "medium",
        "-crf",
        "19",
        "-pix_fmt",
        "yuv420p",
        "-threads",
        "2",
        "-c:a",
        "aac",
        "-b:a",
        "192k",
        "-movflags",
        "+faststart",
        "-metadata",
        "title=Feliz Natal - uma história de carinho",
        "-metadata",
        "comment=Curta natalino de 20 segundos criado com base no layout fornecido",
        str(OUTPUT),
    ]

    print(f"Renderizando {TOTAL_FRAMES} quadros em 1920x1080...", flush=True)
    process = subprocess.Popen(command, stdin=subprocess.PIPE)
    assert process.stdin is not None
    try:
        for frame in range(TOTAL_FRAMES):
            image = render_frame(
                frame,
                scene,
                village_blur,
                village_panel,
                village_mask,
                gift_santa,
                waving_santa,
                vignette,
                caption_font,
                small_bold,
                hero_font,
            )
            encoded = BytesIO()
            image.save(encoded, format="PNG", compress_level=1)
            process.stdin.write(encoded.getvalue())
            if frame % 60 == 0 or frame == TOTAL_FRAMES - 1:
                print(f"{frame + 1}/{TOTAL_FRAMES} quadros", flush=True)
    except BrokenPipeError:
        process.stdin.close()
        code = process.wait()
        raise SystemExit(f"FFmpeg encerrou antes do fim (código {code}).")
    finally:
        if not process.stdin.closed:
            process.stdin.close()

    code = process.wait()
    if code != 0:
        raise SystemExit(f"FFmpeg terminou com código {code}.")

    subprocess.run(
        [
            ffmpeg,
            "-y",
            "-hide_banner",
            "-loglevel",
            "error",
            "-ss",
            "18.5",
            "-i",
            str(OUTPUT),
            "-frames:v",
            "1",
            "-q:v",
            "2",
            str(THUMBNAIL),
        ],
        check=True,
    )
    print(f"Vídeo pronto: {OUTPUT} ({OUTPUT.stat().st_size / 1_000_000:.1f} MB)")
    print(f"Miniatura: {THUMBNAIL}")


if __name__ == "__main__":
    main()
