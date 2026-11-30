#!/usr/bin/env python3
"""Renderiza o YouTube Shorts como uma animação 3D real.

Santa, Ana, Pedro, presentes, cenário e câmera são construídos como malhas volumétricas
procedurais no Panda3D. Os personagens mudam de pose e posição ao longo da narrativa;
nenhuma das imagens estáticas do render antigo é usada como quadro do vídeo.
"""
from __future__ import annotations

import math
import random
import shutil
import subprocess
import sys
from dataclasses import dataclass
from io import BytesIO
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont
from panda3d.core import (
    AmbientLight,
    DirectionalLight,
    Geom,
    GeomNode,
    GeomTriangles,
    GeomVertexData,
    GeomVertexFormat,
    GeomVertexWriter,
    NodePath,
    PandaNode,
    Point3,
    Vec3,
    Vec4,
    loadPrcFileData,
)
from direct.showbase.ShowBase import ShowBase

PROJECT = Path(__file__).resolve().parents[1]
REPO = PROJECT.parents[1]
ASSETS = PROJECT / "public" / "natal"
OUTPUT = REPO / "entregas" / "natal_shorts_carvao.mp4"
THUMBNAIL = REPO / "entregas" / "natal_shorts_capa.jpg"
PREVIEW_DIR = PROJECT / "out" / "natal_shorts_3d_preview"
VOICE = ASSETS / "narracao_shorts.mp3"
MUSIC = ASSETS / "trilha_natal.wav"
WIDTH, HEIGHT, FPS, DURATION = 540, 960, 30, 34
FINAL_WIDTH, FINAL_HEIGHT = 1080, 1920
TOTAL_FRAMES = FPS * DURATION

CAPTIONS = [
    (0.10, 3.30, "Na noite de Natal, Papai Noel\nabriu o livro antigo."),
    (3.55, 8.05, "Ana ajudou e compartilhou.\nGanhou um presente especial."),
    (8.15, 13.55, "Pedro aprontou e não quis dividir.\nComo na velha história, recebeu carvão."),
    (13.85, 18.35, "Mas havia um bilhete:\namanhã é uma nova chance."),
    (18.70, 24.25, "Pela manhã, Pedro ajudou Ana\ne dividiu o que tinha."),
    (24.65, 30.10, "A bondade sempre pode recomeçar."),
]

FONT_ROOT = Path("/usr/share/fonts/truetype/dejavu")
SANS = FONT_ROOT / "DejaVuSans.ttf"
SANS_BOLD = FONT_ROOT / "DejaVuSans-Bold.ttf"
SERIF_BOLD = FONT_ROOT / "DejaVuSerif-Bold.ttf"

# RGB palette (0..1). The renderer uses per-vertex baked shading so its pictures remain
# attractive in fully headless CPU mode as well as on a GPU.
def C(hex_color: str) -> tuple[float, float, float]:
    value = hex_color.lstrip("#")
    return tuple(int(value[i:i + 2], 16) / 255.0 for i in (0, 2, 4))


LIGHT_DIR = Vec3(-0.40, -0.70, 0.72)
LIGHT_DIR.normalize()
FILL_DIR = Vec3(0.30, -0.88, 0.36)
FILL_DIR.normalize()


def lit(color: tuple[float, float, float], normal: Vec3, shade: bool = True) -> tuple[float, float, float, float]:
    if not shade:
        return color[0], color[1], color[2], 1.0
    n = Vec3(normal)
    if n.lengthSquared() > 1e-8:
        n.normalize()
    diffuse = max(0.0, n.dot(LIGHT_DIR))
    fill = max(0.0, n.dot(FILL_DIR))
    # Broad soft key light, fill from the snowy ground, and restrained rim light.
    intensity = 0.55 + 0.48 * diffuse + 0.12 * fill
    intensity = max(0.40, min(1.20, intensity))
    return (min(1.0, color[0] * intensity),
            min(1.0, color[1] * intensity),
            min(1.0, color[2] * intensity), 1.0)


def mesh_node(parent: NodePath, name: str, vertices: list[tuple[float, float, float]],
              normals: list[tuple[float, float, float]], triangles: list[tuple[int, int, int]],
              color: tuple[float, float, float], *, smooth_shade: bool = True,
              explicit_colors: list[tuple[float, float, float, float]] | None = None) -> NodePath:
    vdata = GeomVertexData(name, GeomVertexFormat.getV3n3c4(), Geom.UHStatic)
    vdata.setNumRows(len(vertices))
    vw = GeomVertexWriter(vdata, "vertex")
    nw = GeomVertexWriter(vdata, "normal")
    cw = GeomVertexWriter(vdata, "color")
    for i, (vertex, normal) in enumerate(zip(vertices, normals)):
        vw.addData3f(*vertex)
        nw.addData3f(*normal)
        rgba = explicit_colors[i] if explicit_colors is not None else lit(color, Vec3(*normal), smooth_shade)
        cw.addData4f(*rgba)
    primitive = GeomTriangles(Geom.UHStatic)
    for a, b, c in triangles:
        primitive.addVertices(a, b, c)
        primitive.closePrimitive()
    geom = Geom(vdata)
    geom.addPrimitive(primitive)
    geom_node = GeomNode(name)
    geom_node.addGeom(geom)
    node = parent.attachNewNode(geom_node)
    node.setTwoSided(True)
    node.setLightOff(1)
    node.setDepthWrite(True)
    return node


def make_sphere(parent: NodePath, name: str, pos: tuple[float, float, float],
                scale: tuple[float, float, float], color: tuple[float, float, float],
                segments: int = 18, rings: int = 12) -> NodePath:
    vertices: list[tuple[float, float, float]] = []
    normals: list[tuple[float, float, float]] = []
    triangles: list[tuple[int, int, int]] = []
    for row in range(rings + 1):
        theta = math.pi * row / rings
        st, ct = math.sin(theta), math.cos(theta)
        for col in range(segments + 1):
            phi = 2 * math.pi * col / segments
            x, y, z = st * math.cos(phi), st * math.sin(phi), ct
            vertices.append((x, y, z))
            normals.append((x, y, z))
    for row in range(rings):
        for col in range(segments):
            a = row * (segments + 1) + col
            b, c = a + 1, a + segments + 1
            d = c + 1
            triangles.extend(((a, c, b), (b, c, d)))
    node = mesh_node(parent, name, vertices, normals, triangles, color)
    node.setPos(*pos)
    node.setScale(*scale)
    return node


def make_box(parent: NodePath, name: str, pos: tuple[float, float, float],
             size: tuple[float, float, float], color: tuple[float, float, float]) -> NodePath:
    x, y, z = 0.5, 0.5, 0.5
    faces = [
        (((x, -y, -z), (x, y, -z), (x, y, z), (x, -y, z)), (1, 0, 0)),
        (((-x, y, -z), (-x, -y, -z), (-x, -y, z), (-x, y, z)), (-1, 0, 0)),
        (((-x, y, -z), (x, y, -z), (x, y, z), (-x, y, z)), (0, 1, 0)),
        (((x, -y, -z), (-x, -y, -z), (-x, -y, z), (x, -y, z)), (0, -1, 0)),
        (((-x, -y, z), (x, -y, z), (x, y, z), (-x, y, z)), (0, 0, 1)),
        (((-x, y, -z), (x, y, -z), (x, -y, -z), (-x, -y, -z)), (0, 0, -1)),
    ]
    vertices, normals, triangles = [], [], []
    for corners, normal in faces:
        start = len(vertices)
        vertices.extend(corners)
        normals.extend([normal] * 4)
        triangles.extend(((start, start + 1, start + 2), (start, start + 2, start + 3)))
    node = mesh_node(parent, name, vertices, normals, triangles, color)
    node.setPos(*pos)
    node.setScale(*size)
    return node


def make_cone(parent: NodePath, name: str, pos: tuple[float, float, float],
              radius: float, height: float, color: tuple[float, float, float],
              top_offset: tuple[float, float] = (0.0, 0.0), segments: int = 22) -> NodePath:
    vertices, normals, triangles = [], [], []
    for i in range(segments):
        a = 2 * math.pi * i / segments
        n = Vec3(math.cos(a), math.sin(a), radius / max(height, 0.01))
        n.normalize()
        vertices.append((radius * math.cos(a), radius * math.sin(a), 0.0))
        normals.append((n.x, n.y, n.z))
    tip = len(vertices)
    vertices.append((top_offset[0], top_offset[1], height))
    normals.append((top_offset[0] / height, top_offset[1] / height, 1.0))
    for i in range(segments):
        triangles.append((i, (i + 1) % segments, tip))
    bottom_center = len(vertices)
    vertices.append((0.0, 0.0, 0.0))
    normals.append((0.0, 0.0, -1.0))
    for i in range(segments):
        triangles.append((bottom_center, (i + 1) % segments, i))
    node = mesh_node(parent, name, vertices, normals, triangles, color)
    node.setPos(*pos)
    return node


def make_torus(parent: NodePath, name: str, center: tuple[float, float, float],
               rx: float, ry: float, tube: float, color: tuple[float, float, float],
               *, plane: str = "xy", segments: int = 40, sides: int = 8) -> NodePath:
    vertices, normals, triangles = [], [], []
    for i in range(segments):
        theta = 2 * math.pi * i / segments
        ct, st = math.cos(theta), math.sin(theta)
        for j in range(sides):
            phi = 2 * math.pi * j / sides
            cp, sp = math.cos(phi), math.sin(phi)
            if plane == "xz":
                radial = Vec3(ct, 0, st)
                n = Vec3(cp * ct, sp, cp * st)
                p = Vec3(rx * ct, 0, ry * st) + n * tube
            else:
                radial = Vec3(ct, st, 0)
                n = Vec3(cp * ct, cp * st, sp)
                p = Vec3(rx * ct, ry * st, 0) + n * tube
            vertices.append((p.x, p.y, p.z))
            normals.append((n.x, n.y, n.z))
    for i in range(segments):
        for j in range(sides):
            a = i * sides + j
            b = ((i + 1) % segments) * sides + j
            c = i * sides + (j + 1) % sides
            d = ((i + 1) % segments) * sides + (j + 1) % sides
            triangles.extend(((a, b, c), (c, b, d)))
    node = mesh_node(parent, name, vertices, normals, triangles, color)
    node.setPos(*center)
    return node


def make_prism(parent: NodePath, name: str, points_xz: list[tuple[float, float]],
               y_front: float, y_back: float, color: tuple[float, float, float]) -> NodePath:
    count = len(points_xz)
    vertices = [(x, y_front, z) for x, z in points_xz] + [(x, y_back, z) for x, z in points_xz]
    normals = [(0, -1, 0)] * count + [(0, 1, 0)] * count
    triangles: list[tuple[int, int, int]] = []
    for i in range(1, count - 1):
        triangles.append((0, i + 1, i))
        triangles.append((count, count + i, count + i + 1))
    for i in range(count):
        j = (i + 1) % count
        s = len(vertices)
        a, b = points_xz[i], points_xz[j]
        vertices.extend(((a[0], y_front, a[1]), (b[0], y_front, b[1]),
                         (b[0], y_back, b[1]), (a[0], y_back, a[1])))
        edge = Vec3(b[0] - a[0], 0, b[1] - a[1])
        normal = Vec3(edge.z, 0, -edge.x)
        if normal.lengthSquared() > 1e-8:
            normal.normalize()
        normals.extend([(normal.x, normal.y, normal.z)] * 4)
        triangles.extend(((s, s + 1, s + 2), (s, s + 2, s + 3)))
    return mesh_node(parent, name, vertices, normals, triangles, color)


def smooth(t: float) -> float:
    t = max(0.0, min(1.0, t))
    return t * t * (3.0 - 2.0 * t)


def track(t: float, keys: list[tuple[float, object]]):
    if t <= keys[0][0]:
        return keys[0][1]
    for i in range(1, len(keys)):
        t1, value1 = keys[i]
        if t <= t1:
            t0, value0 = keys[i - 1]
            p = smooth((t - t0) / max(1e-5, t1 - t0))
            if isinstance(value0, (tuple, list)):
                return tuple(a + (b - a) * p for a, b in zip(value0, value1))
            return value0 + (value1 - value0) * p
    return keys[-1][1]


def node(name: str, parent: NodePath) -> NodePath:
    result = parent.attachNewNode(PandaNode(name))
    return result


def add_eyes(parent: NodePath, *, y: float, z: float, spacing: float,
             eye_color: tuple[float, float, float], pupil_color: tuple[float, float, float],
             radius: float, glints: bool = True) -> None:
    for side in (-1, 1):
        x = side * spacing
        make_sphere(parent, "eye-white", (x, y, z), (radius, radius * 0.55, radius * 1.10), eye_color, 12, 8)
        make_sphere(parent, "pupil", (x + 0.012, y - radius * 0.52, z - 0.005),
                    (radius * 0.48, radius * 0.25, radius * 0.62), pupil_color, 10, 7)
        if glints:
            make_sphere(parent, "eye-glint", (x - radius * 0.12, y - radius * 0.76, z + radius * 0.22),
                        (radius * 0.18, radius * 0.10, radius * 0.20), C("#FFFFFF"), 8, 6)


@dataclass
class Character:
    name: str
    root: NodePath
    head: NodePath
    left_arm: NodePath
    right_arm: NodePath
    shadow: NodePath


def build_santa(world: NodePath) -> Character:
    root = node("Santa — personagem 3D", world)
    # Snow shadow and boots.
    shadow = make_sphere(world, "sombra de neve — Papai Noel", (1.0, 0.7, 0.04), (0.90, 0.55, 0.035), C("#8290A5"), 22, 10)
    for side in (-1, 1):
        make_sphere(root, "bota de couro", (side * 0.31, -0.12, 0.18), (0.25, 0.37, 0.18), C("#493020"), 16, 10)
        make_sphere(root, "cano da bota", (side * 0.31, 0.015, 0.38), (0.20, 0.20, 0.27), C("#5D3925"), 14, 10)
        make_sphere(root, "fivela dourada da bota", (side * 0.31, -0.30, 0.38), (0.055, 0.025, 0.055), C("#F3BD4D"), 10, 6)
        make_sphere(root, "perna da calça", (side * 0.29, 0.0, 0.65), (0.27, 0.30, 0.42), C("#C91F35"), 16, 10)
        make_sphere(root, "barra de pele da bota", (side * 0.29, 0.0, 0.87), (0.28, 0.31, 0.12), C("#FFF2DA"), 16, 9)
    make_sphere(root, "casaco vermelho — corpo", (0, 0.02, 1.50), (0.66, 0.43, 0.78), C("#C81F32"), 24, 16)
    make_sphere(root, "barrado branco do casaco", (0, 0.02, 0.91), (0.63, 0.43, 0.15), C("#FFF1D8"), 22, 12)
    make_box(root, "vista de pele do casaco", (0, -0.405, 1.50), (0.15, 0.07, 1.10), C("#FFF2DC"))
    for z in (1.76, 1.53, 1.30, 1.08):
        make_sphere(root, "botão de latão", (0, -0.451, z), (0.035, 0.020, 0.035), C("#F3BF58"), 10, 6)
    make_torus(root, "cinto preto de couro", (0, 0, 1.39), 0.565, 0.372, 0.078, C("#211F25"))
    make_box(root, "moldura dourada do cinto", (0, -0.461, 1.40), (0.34, 0.10, 0.25), C("#EFB742"))
    make_box(root, "miolo escuro da fivela", (0, -0.518, 1.40), (0.19, 0.022, 0.13), C("#322722"))
    # Puffy arms, animated at their shoulders.
    arms = []
    for side, label in ((-1, "esquerdo"), (1, "direito")):
        arm = node(f"braço {label} do Papai Noel", root)
        arm.setPos(side * 0.52, 0.0, 2.02)
        make_sphere(arm, "manga vermelha", (side * 0.12, 0.0, -0.20), (0.22, 0.24, 0.34), C("#C82335"), 16, 10)
        make_sphere(arm, "antebraço vermelho", (side * 0.19, -0.03, -0.43), (0.19, 0.21, 0.27), C("#C82335"), 15, 9)
        make_sphere(arm, "punho de pele branca", (side * 0.21, -0.06, -0.57), (0.205, 0.225, 0.11), C("#FFF2D9"), 14, 8)
        make_sphere(arm, "luva vermelha", (side * 0.23, -0.10, -0.71), (0.18, 0.19, 0.18), C("#A7192B"), 15, 9)
        make_sphere(arm, "polegar da luva", (side * 0.32, -0.21, -0.69), (0.09, 0.10, 0.12), C("#A7192B"), 10, 7)
        arms.append(arm)
    # Oversized friendly head, white sculpted beard and round glasses.
    head = node("cabeça do Papai Noel", root)
    head.setPos(0, -0.015, 2.60)
    make_sphere(head, "rosto", (0, 0, 0), (0.43, 0.34, 0.48), C("#F1BD99"), 24, 16)
    for side in (-1, 1):
        make_sphere(head, "orelha", (side * 0.41, 0.01, -0.02), (0.12, 0.11, 0.15), C("#EFB895"), 12, 8)
        make_sphere(head, "lóbulo de cabelo branco", (side * 0.37, -0.04, 0.11), (0.13, 0.14, 0.22), C("#FFF5E4"), 12, 8)
    add_eyes(head, y=-0.285, z=0.115, spacing=0.145, eye_color=C("#FFF9EF"),
             pupil_color=C("#2C201A"), radius=0.066)
    for side in (-1, 1):
        make_sphere(head, "sobrancelha espessa", (side * 0.145, -0.318, 0.235), (0.13, 0.055, 0.052), C("#FFF5E3"), 14, 8)
    make_torus(head, "aro esquerdo dos óculos", (-0.145, -0.355, 0.112), 0.125, 0.104, 0.017, C("#343334"), plane="xz", segments=28, sides=6)
    make_torus(head, "aro direito dos óculos", (0.145, -0.355, 0.112), 0.125, 0.104, 0.017, C("#343334"), plane="xz", segments=28, sides=6)
    make_box(head, "ponte dos óculos", (0, -0.378, 0.12), (0.09, 0.027, 0.022), C("#343334"))
    make_sphere(head, "nariz rosado", (0, -0.397, -0.015), (0.115, 0.10, 0.10), C("#F19D7C"), 14, 9)
    # Beard is a cloud of overlapping ellipsoids, all genuinely volumetric.
    make_sphere(head, "barba farta", (0, -0.09, -0.28), (0.38, 0.28, 0.34), C("#FFF5E5"), 22, 14)
    for side in (-1, 1):
        make_sphere(head, "bigode", (side * 0.13, -0.35, -0.17), (0.19, 0.12, 0.105), C("#FFF6E6"), 16, 10)
        make_sphere(head, "bochecha da barba", (side * 0.27, -0.21, -0.30), (0.18, 0.21, 0.22), C("#FFF4E3"), 15, 10)
        make_sphere(head, "ponta da barba", (side * 0.16, -0.12, -0.49), (0.18, 0.18, 0.20), C("#FFF5E7"), 15, 10)
    make_sphere(head, "queixo da barba", (0, -0.10, -0.49), (0.19, 0.19, 0.20), C("#FFF7E9"), 15, 10)
    make_sphere(head, "sorriso", (0, -0.409, -0.245), (0.083, 0.018, 0.037), C("#6D2B2A"), 12, 7)
    # A plush white brim and tilted red conical cap.
    make_torus(head, "barra de pele do gorro", (0, 0, 0.385), 0.405, 0.32, 0.078, C("#FFF4E3"), segments=34, sides=8)
    make_cone(head, "gorro vermelho", (0, 0, 0.39), 0.39, 0.76, C("#C51D31"), (-0.20, 0.025), 24)
    make_sphere(head, "pompom do gorro", (-0.20, 0.025, 1.15), (0.13, 0.13, 0.13), C("#FFF6E7"), 14, 9)
    return Character("santa", root, head, arms[0], arms[1], shadow)


def build_child(world: NodePath, name: str, sweater: tuple[float, float, float],
                hair: tuple[float, float, float], pants: tuple[float, float, float],
                *, pigtails: bool) -> Character:
    root = node(f"{name} — personagem 3D", world)
    shadow = make_sphere(world, f"sombra de neve — {name}", (0, 0, 0.035), (0.60, 0.39, 0.03), C("#8796AB"), 20, 9)
    for side in (-1, 1):
        make_sphere(root, "perna", (side * 0.17, 0.01, 0.48), (0.18, 0.20, 0.42), pants, 14, 10)
        make_sphere(root, "sapato", (side * 0.17, -0.11, 0.16), (0.19, 0.26, 0.15), C("#57382C"), 14, 9)
        make_sphere(root, "costura clara do sapato", (side * 0.17, -0.33, 0.17), (0.10, 0.025, 0.025), C("#F2D2A0"), 8, 6)
    make_sphere(root, "suéter", (0, 0.0, 1.19), (0.41, 0.30, 0.49), sweater, 20, 14)
    make_sphere(root, "barra do suéter", (0, 0.0, 0.78), (0.40, 0.30, 0.12), C("#E6D6C3"), 16, 9)
    make_sphere(root, "gola macia", (0, -0.025, 1.58), (0.26, 0.24, 0.12), C("#F3E1CE"), 14, 8)
    for z in (1.34, 1.17, 1.00):
        make_sphere(root, "botão do suéter", (0.0, -0.302, z), (0.035, 0.025, 0.035), C("#F6CA68"), 8, 6)
    arms = []
    for side, label in ((-1, "esquerdo"), (1, "direito")):
        arm = node(f"braço {label} — {name}", root)
        arm.setPos(side * 0.31, 0, 1.45)
        make_sphere(arm, "manga", (side * 0.10, 0, -0.16), (0.17, 0.20, 0.26), sweater, 14, 9)
        make_sphere(arm, "punho", (side * 0.16, -0.055, -0.36), (0.16, 0.18, 0.10), C("#F3E1CE"), 12, 8)
        make_sphere(arm, "mão", (side * 0.17, -0.10, -0.48), (0.13, 0.14, 0.14), C("#EFB995"), 12, 8)
        arms.append(arm)
    head = node(f"cabeça — {name}", root)
    head.setPos(0, 0, 1.88)
    make_sphere(head, "rosto", (0, 0, 0), (0.34, 0.29, 0.40), C("#F2C4A0"), 20, 14)
    for side in (-1, 1):
        make_sphere(head, "orelha", (side * 0.33, 0, -0.015), (0.09, 0.09, 0.12), C("#EAB28F"), 10, 7)
    # Hair cap, sculpted bangs, and distinguishing pigtails for Ana.
    make_sphere(head, "cabelo", (0, 0.025, 0.24), (0.36, 0.30, 0.25), hair, 18, 11)
    for x, z in ((-0.22, 0.14), (-0.08, 0.19), (0.08, 0.20), (0.22, 0.14)):
        make_sphere(head, "franja", (x, -0.235, z), (0.105, 0.105, 0.13), hair, 11, 7)
    if pigtails:
        for side in (-1, 1):
            make_sphere(head, "trança", (side * 0.34, 0.02, 0.04), (0.15, 0.18, 0.22), hair, 13, 8)
            make_sphere(head, "laço do cabelo", (side * 0.42, -0.02, 0.16), (0.12, 0.08, 0.08), C("#F4C64E"), 10, 7)
            make_sphere(head, "ponta do laço", (side * 0.48, -0.02, 0.10), (0.08, 0.07, 0.13), C("#D63A4B"), 9, 7)
    else:
        make_sphere(head, "topete", (-0.12, -0.22, 0.32), (0.14, 0.16, 0.14), hair, 11, 8)
        make_sphere(head, "topete", (0.03, -0.24, 0.34), (0.14, 0.15, 0.14), hair, 11, 8)
        make_sphere(head, "topete", (0.17, -0.20, 0.30), (0.12, 0.14, 0.13), hair, 11, 8)
    add_eyes(head, y=-0.245, z=0.03, spacing=0.12, eye_color=C("#FFF9F2"),
             pupil_color=C("#2A1E1B"), radius=0.075)
    make_sphere(head, "nariz", (0, -0.315, -0.095), (0.07, 0.055, 0.065), C("#E7A27D"), 11, 8)
    for side in (-1, 1):
        make_sphere(head, "bochecha rosada", (side * 0.19, -0.245, -0.12), (0.095, 0.035, 0.06), C("#EFAE9A"), 10, 7)
    make_sphere(head, "sorriso", (0, -0.297, -0.205), (0.105, 0.025, 0.045), C("#7E3435"), 12, 7)
    make_sphere(head, "gola de cachecol", (0, -0.03, -0.37), (0.35, 0.23, 0.12), C("#F0E5D4"), 14, 8)
    return Character(name.lower(), root, head, arms[0], arms[1], shadow)


def build_gift(parent: NodePath, name: str, box_color: tuple[float, float, float],
               ribbon: tuple[float, float, float], size: float = 0.58) -> NodePath:
    gift = node(name, parent)
    make_box(gift, "caixa", (0, 0, 0), (size, size * 0.76, size * 0.82), box_color)
    make_box(gift, "fita vertical", (0, -size * 0.392, 0), (size * 0.11, 0.015, size * 0.82), ribbon)
    make_box(gift, "fita horizontal", (0, -size * 0.397, 0), (size, 0.015, size * 0.11), ribbon)
    make_box(gift, "tampa", (0, 0, size * 0.45), (size * 1.12, size * 0.82, size * 0.16), ribbon)
    make_box(gift, "laço esquerdo", (-size * 0.18, -size * 0.02, size * 0.58), (size * 0.27, size * 0.15, size * 0.12), ribbon)
    make_box(gift, "laço direito", (size * 0.18, -size * 0.02, size * 0.58), (size * 0.27, size * 0.15, size * 0.12), ribbon)
    make_sphere(gift, "nó do laço", (0, -size * 0.06, size * 0.58), (size * 0.10, size * 0.10, size * 0.10), C("#FFE09B"), 10, 6)
    return gift


def build_stocking(parent: NodePath) -> NodePath:
    sock = node("meia de Natal com carvão — modelo 3D", parent)
    make_sphere(sock, "corpo da meia", (0, 0, 0), (0.27, 0.16, 0.35), C("#B52336"), 16, 10)
    make_sphere(sock, "ponta curvada da meia", (0.18, -0.005, -0.18), (0.24, 0.16, 0.14), C("#B52336"), 14, 9)
    make_box(sock, "punho de pele da meia", (0, -0.005, 0.29), (0.42, 0.20, 0.16), C("#FFF0D9"))
    for i, (x, z, r) in enumerate(((-0.11, 0.32, 0.10), (0.02, 0.34, 0.11), (0.13, 0.31, 0.09))):
        make_sphere(sock, f"pedaço de carvão {i + 1}", (x, -0.03, z), (r, r * 0.75, r * 0.75), C("#211F25"), 10, 7)
    return sock


def build_letter(parent: NodePath) -> NodePath:
    letter = node("bilhete que oferece uma nova chance — modelo 3D", parent)
    make_box(letter, "papel marfim", (0, 0, 0), (0.76, 0.065, 0.55), C("#FFF0D3"))
    make_box(letter, "borda superior dourada", (0, -0.037, 0.235), (0.62, 0.012, 0.018), C("#D49B43"))
    make_box(letter, "borda inferior dourada", (0, -0.037, -0.235), (0.62, 0.012, 0.018), C("#D49B43"))
    for z, w in ((0.12, 0.44), (0.04, 0.54), (-0.04, 0.50), (-0.12, 0.36)):
        make_box(letter, "linha manuscrita", (0, -0.04, z), (w, 0.012, 0.018), C("#80634A"))
    return letter


def add_tree(world: NodePath, x: float, y: float, scale: float = 1.0) -> None:
    trunk_h = 0.65 * scale
    make_box(world, "tronco da árvore", (x, y, trunk_h / 2), (0.30 * scale, 0.34 * scale, trunk_h), C("#6B442A"))
    for i, (z, r, h) in enumerate(((0.55, 1.05, 1.75), (1.25, 0.84, 1.52), (1.88, 0.61, 1.28))):
        make_cone(world, "pinheiro verde em 3D", (x, y, z * scale), r * scale, h * scale, C(("#1D654B", "#21714F", "#277753")[i]), segments=18)
        make_cone(world, "faixa de neve no pinheiro", (x, y - 0.018, (z + 0.28) * scale), r * 0.78 * scale,
                  h * 0.48 * scale, C("#E7F2F3"), top_offset=(-0.05 * scale, 0.0), segments=18)
    make_sphere(world, "estrela da árvore", (x - 0.02, y - 0.02, 3.18 * scale),
                (0.16 * scale, 0.14 * scale, 0.18 * scale), C("#FFD36B"), 12, 8)
    for dx, z, col in ((-0.46, 1.00, "#E84B53"), (0.39, 1.48, "#F4D35E"), (-0.26, 2.10, "#56BDE3"),
                       (0.24, 0.88, "#E8A84F"), (0.05, 2.52, "#E84757")):
        make_sphere(world, "bola de Natal", (x + dx * scale, y - 0.72 * scale, z * scale),
                    (0.09 * scale, 0.08 * scale, 0.09 * scale), C(col), 10, 7)


def add_house(world: NodePath) -> None:
    # A proper 3D cabin with a gabled roof, lit windows, a door and a wreath.
    cx, cy = -2.55, 5.20
    make_box(world, "cabana de madeira com volume", (cx, cy, 1.44), (3.05, 1.45, 2.78), C("#AD6847"))
    for z in (0.45, 0.78, 1.11, 1.44, 1.77, 2.10, 2.43):
        make_box(world, "tábua frontal da cabana", (cx, cy - 0.735, z), (2.98, 0.028, 0.035), C("#D18A5D"))
    roof = make_prism(world, "telhado inclinado de madeira", [(-4.30, 2.72), (-2.55, 4.30), (-0.80, 2.72)],
                      4.33, 5.94, C("#693D3A"))
    # Thick snow scallops trace both roof planes.
    for i in range(9):
        u = i / 8
        x = -4.20 + u * 1.58
        z = 2.82 + u * 1.40
        make_sphere(world, "neve na beirada do telhado", (x, 4.24, z), (0.24, 0.16, 0.105), C("#F6F7F1"), 12, 7)
        x2 = -2.50 + u * 1.58
        z2 = 4.20 - u * 1.38
        make_sphere(world, "neve na beirada do telhado", (x2, 4.24, z2), (0.24, 0.16, 0.105), C("#F6F7F1"), 12, 7)
    # Warm door, knob, step.
    make_box(world, "porta vermelha da casa", (cx, cy - 0.79, 0.96), (0.74, 0.10, 1.78), C("#873C37"))
    make_box(world, "painel inferior da porta", (cx, cy - 0.855, 0.60), (0.43, 0.025, 0.54), C("#AA5744"))
    make_sphere(world, "maçaneta dourada", (cx + 0.25, cy - 0.88, 1.03), (0.055, 0.045, 0.055), C("#FFD36B"), 10, 7)
    make_box(world, "degrau com neve", (cx, cy - 1.02, 0.13), (1.14, 0.58, 0.22), C("#E7EFF3"))
    # Glowing windows and crossbars.
    for wx in (cx - 1.04, cx + 1.04):
        make_box(world, "janela âmbar", (wx, cy - 0.79, 1.84), (0.57, 0.07, 0.64), C("#FFD475"))
        for dx in (-0.33, 0.33):
            make_box(world, "moldura vertical da janela", (wx + dx, cy - 0.85, 1.84), (0.07, 0.08, 0.80), C("#70452E"))
        for dz in (-0.37, 0.37):
            make_box(world, "moldura horizontal da janela", (wx, cy - 0.85, 1.84 + dz), (0.70, 0.08, 0.07), C("#70452E"))
        make_box(world, "cruz da janela", (wx, cy - 0.89, 1.84), (0.045, 0.035, 0.65), C("#70452E"))
    # Evergreen wreath on the cabin front.
    make_torus(world, "guirlanda de Natal", (cx - 0.88, cy - 0.90, 2.50), 0.24, 0.24, 0.075, C("#25764F"), segments=28, sides=7)
    for i in range(8):
        a = i * math.tau / 8
        make_sphere(world, "fruta vermelha da guirlanda", (cx - 0.88 + 0.24 * math.cos(a), cy - 0.99,
                    2.50 + 0.24 * math.sin(a)), (0.045, 0.035, 0.045), C("#D73A42"), 8, 6)
    make_sphere(world, "laço da guirlanda", (cx - 0.88, cy - 0.99, 2.82), (0.15, 0.05, 0.09), C("#C82035"), 10, 7)


def add_lamp(world: NodePath, x: float, y: float) -> None:
    make_box(world, "poste da luminária", (x, y, 1.60), (0.13, 0.15, 3.20), C("#342B39"))
    make_box(world, "braço da luminária", (x - 0.16, y, 3.08), (0.56, 0.13, 0.13), C("#342B39"))
    make_box(world, "lanterna dourada", (x - 0.42, y, 2.76), (0.42, 0.35, 0.55), C("#F3B548"))
    make_box(world, "vidro iluminado", (x - 0.42, y - 0.19, 2.77), (0.27, 0.035, 0.36), C("#FFE39A"))
    make_cone(world, "teto da lanterna", (x - 0.42, y, 3.02), 0.32, 0.22, C("#342B39"), segments=12)
    make_sphere(world, "neve no topo da lanterna", (x - 0.42, y, 3.24), (0.29, 0.22, 0.05), C("#F7F5EA"), 12, 7)
    make_sphere(world, "laço vermelho no poste", (x, y - 0.10, 2.22), (0.25, 0.08, 0.16), C("#C62C40"), 12, 8)


def add_snowman(world: NodePath, x: float, y: float) -> None:
    make_sphere(world, "base do boneco de neve", (x, y, 0.60), (0.62, 0.50, 0.60), C("#F5F8F8"), 18, 12)
    make_sphere(world, "cabeça do boneco de neve", (x, y - 0.02, 1.43), (0.43, 0.38, 0.43), C("#F8FAF7"), 18, 12)
    make_sphere(world, "cachecol do boneco de neve", (x, y - 0.04, 1.05), (0.48, 0.43, 0.12), C("#C72B40"), 16, 9)
    for side in (-1, 1):
        make_sphere(world, "olho de carvão do boneco", (x + side * 0.14, y - 0.365, 1.50), (0.052, 0.045, 0.052), C("#26232A"), 9, 6)
    make_cone(world, "nariz de cenoura", (x, y - 0.40, 1.38), 0.10, 0.38, C("#F18436"), (0, -0.05), 12)
    make_box(world, "cartola do boneco", (x, y, 1.84), (0.57, 0.48, 0.12), C("#282638"))
    make_box(world, "copa da cartola", (x, y, 2.08), (0.38, 0.37, 0.42), C("#282638"))
    make_box(world, "faixa da cartola", (x, y - 0.02, 1.98), (0.39, 0.39, 0.075), C("#B92739"))


def create_sky(world: NodePath) -> tuple[NodePath, NodePath]:
    # A tall, shaded mesh backdrop: actual geometry with a vertex-colour gradient.
    vertices, normals, triangles, colors = [], [], [], []
    rows = 16
    bottom = C("#8297C0")
    horizon = C("#6381B0")
    top = C("#34558B")
    for row in range(rows + 1):
        z = -1.0 + row / rows * 17.0
        p = row / rows
        if p < 0.28:
            q = p / 0.28
            col = tuple(bottom[i] * (1 - q) + horizon[i] * q for i in range(3))
        else:
            q = (p - 0.28) / 0.72
            col = tuple(horizon[i] * (1 - q) + top[i] * q for i in range(3))
        for x in (-20.0, 20.0):
            vertices.append((x, 11.0, z))
            normals.append((0, -1, 0))
            colors.append((col[0], col[1], col[2], 1.0))
    for row in range(rows):
        a = row * 2
        triangles.extend(((a, a + 1, a + 3), (a, a + 3, a + 2)))
    sky = mesh_node(world, "céu noturno em malha 3D", vertices, normals, triangles, C("#FFFFFF"),
                    smooth_shade=False, explicit_colors=colors)
    stars = node("estrelas", world)
    rng = random.Random(4406)
    for i in range(46):
        x = rng.uniform(-8.0, 8.0)
        z = rng.uniform(4.4, 12.4)
        y = rng.uniform(9.5, 9.8)
        r = rng.uniform(0.018, 0.041)
        make_sphere(stars, f"estrela {i:02d}", (x, y, z), (r, r, r),
                    C("#FFF1C2" if i % 4 == 0 else "#DFE9FF"), 7, 5)
    sunrise = make_sphere(world, "sol de manhã — objeto 3D", (-4.6, 9.2, 3.4), (0.42, 0.18, 0.42), C("#FFD987"), 18, 12)
    sunrise.setScale(0.001)
    return sky, sunrise


def build_world(base: ShowBase) -> dict:
    world = base.render
    sky, sunrise = create_sky(world)
    ground = make_box(world, "chão coberto de neve", (0, 1.0, -0.22), (44, 46, 0.38), C("#DCE9F4"))
    make_box(world, "caminho diante da casa", (-0.10, 2.55, -0.015), (5.8, 3.8, 0.055), C("#B6C6D8"))
    # Snowdrifts and tufts make the ground read as a place, not a flat card.
    for i, (x, y, sx, sy) in enumerate(((-4.3, 0.6, 0.9, 0.55), (-3.2, 2.8, 0.8, 0.55),
                                        (3.7, 1.1, 0.9, 0.6), (4.0, 4.5, 1.0, 0.7),
                                        (-4.7, 5.0, 0.8, 0.5), (2.6, 5.4, 0.9, 0.55))):
        make_sphere(world, f"montículo de neve {i}", (x, y, 0.02), (sx, sy, 0.16), C("#F3F7F7"), 14, 8)
    add_house(world)
    add_tree(world, -4.25, 5.1, 0.95)
    add_tree(world, 3.65, 5.7, 1.05)
    add_tree(world, -4.5, 1.0, 0.60)
    add_lamp(world, 3.0, 2.6)
    add_snowman(world, -3.3, 2.1)
    # A short wood fence behind the children.
    for x in (-4.6, -3.8, 3.9, 4.7):
        make_box(world, "poste da cerca", (x, 3.4, 0.52), (0.12, 0.13, 1.05), C("#8D593C"))
        make_cone(world, "neve no poste da cerca", (x, 3.4, 1.04), 0.10, 0.16, C("#F5F5EE"), segments=9)
    for z in (0.40, 0.78):
        make_box(world, "ripa da cerca", (0.0, 3.43, z), (8.6, 0.11, 0.12), C("#976447"))
    # Small distant gifts and a toy sleigh at the far edge of the world.
    build_gift(world, "presente distante rubi", C("#B82B41"), C("#E7BF57"), 0.46).setPos(-3.9, 1.2, 0.36)
    build_gift(world, "presente distante verde", C("#2A8C63"), C("#E7BF57"), 0.42).setPos(3.9, 1.4, 0.33)
    # Warm ground lights are real volumetric beads.
    for x, y in ((-1.85, 2.0), (2.2, 2.2), (-4.1, 3.4), (4.35, 3.8)):
        make_sphere(world, "luz dourada de Natal", (x, y, 0.22), (0.09, 0.09, 0.09), C("#FFCE65"), 9, 6)
    santa = build_santa(world)
    ana = build_child(world, "Ana", C("#B93448"), C("#5E382B"), C("#315C87"), pigtails=True)
    pedro = build_child(world, "Pedro", C("#247E96"), C("#50352A"), C("#354B72"), pigtails=False)
    gift = build_gift(world, "presente da Ana — caixa tridimensional", C("#277C57"), C("#D9434A"), 0.62)
    stocking = build_stocking(world)
    letter = build_letter(world)
    # Ana's teddy bear appears from the present.
    teddy = node("ursinho de pelúcia dentro do presente", world)
    make_sphere(teddy, "corpo do ursinho", (0, 0, 0), (0.22, 0.17, 0.25), C("#9B633A"), 14, 10)
    make_sphere(teddy, "cabeça do ursinho", (0, -0.02, 0.25), (0.23, 0.18, 0.21), C("#A66D43"), 14, 10)
    for side in (-1, 1):
        make_sphere(teddy, "orelha do ursinho", (side * 0.17, -0.02, 0.40), (0.10, 0.10, 0.10), C("#A66D43"), 10, 7)
        make_sphere(teddy, "olho do ursinho", (side * 0.075, -0.187, 0.27), (0.025, 0.02, 0.03), C("#29201D"), 8, 6)
    make_sphere(teddy, "focinho do ursinho", (0, -0.19, 0.22), (0.09, 0.045, 0.07), C("#F0D7BC"), 10, 7)
    make_sphere(teddy, "nariz do ursinho", (0, -0.23, 0.24), (0.035, 0.025, 0.027), C("#37201C"), 8, 6)
    make_torus(teddy, "laço do ursinho", (0, -0.18, 0.02), 0.11, 0.07, 0.025, C("#D33B49"), plane="xz", segments=14, sides=6)
    # Building blocks which Pedro later shares.
    blocks = []
    for i, (x, y, z, col, size) in enumerate(((-0.40, -0.55, 0.20, "#E64A48", 0.36),
                                                (0.02, -0.62, 0.20, "#F1C24F", 0.34),
                                                (0.34, -0.58, 0.19, "#3989B6", 0.31),
                                                (0.01, -0.55, 0.53, "#5AAB6C", 0.31))):
        block = make_box(world, f"bloco de brinquedo {i + 1}", (x, y, -8.0), (size, size, size), C(col))
        blocks.append((block, (x, y, z)))
    shared_block = make_box(world, "bloco azul que Pedro divide com Ana", (0, -0.7, -6), (0.30, 0.30, 0.30), C("#52B7DC"))
    # Snowfall is made of little 3D spheres placed at multiple distances.
    rng = random.Random(2048)
    flakes = []
    for i in range(52):
        x, y, z = rng.uniform(-4.7, 4.7), rng.uniform(-2.4, 8.0), rng.uniform(0.4, 7.5)
        r = rng.uniform(0.018, 0.045)
        flake = make_sphere(world, f"floco 3D {i:02d}", (x, y, z), (r, r, r), C("#F4F8FF"), 7, 5)
        flakes.append((flake, x, y, z, r, rng.uniform(0.7, 1.8), rng.uniform(-0.25, 0.25), rng.random() * 8))
    return {
        "world": world, "sky": sky, "ground": ground, "sunrise": sunrise,
        "santa": santa, "ana": ana, "pedro": pedro, "gift": gift,
        "stocking": stocking, "letter": letter, "teddy": teddy, "blocks": blocks,
        "shared_block": shared_block, "flakes": flakes,
    }


SANTA_POS = [
    (0.0, (1.05, 0.35, 0.0)), (3.3, (1.05, 0.35, 0.0)),
    (12.5, (1.00, 0.35, 0.0)), (17.6, (0.82, 0.25, 0.0)),
    (21.0, (1.85, 0.55, 0.0)), (34.0, (1.65, 0.55, 0.0)),
]
ANA_POS = [
    (0.0, (-8.0, 0.0, 0.0)), (3.2, (-8.0, 0.0, 0.0)),
    (4.0, (-1.12, 0.10, 0.0)), (7.7, (-1.12, 0.10, 0.0)),
    (8.55, (-8.0, 0.0, 0.0)), (18.35, (-8.0, 0.0, 0.0)),
    (19.6, (-0.92, 0.0, 0.0)), (34.0, (-0.92, 0.0, 0.0)),
]
PEDRO_POS = [
    (0.0, (8.0, 0.0, 0.0)), (7.8, (8.0, 0.0, 0.0)),
    (8.55, (-1.18, 0.15, 0.0)), (15.2, (-1.18, 0.15, 0.0)),
    (18.2, (0.43, 0.0, 0.0)), (34.0, (0.43, 0.0, 0.0)),
]
CAMERA_POS = [
    (0.0, (1.02, -16.8, 5.72)), (3.0, (0.92, -16.0, 5.55)),
    (6.6, (-1.15, -14.4, 5.05)), (8.8, (1.10, -15.3, 5.25)),
    (12.0, (1.25, -14.4, 5.00)), (15.8, (-1.10, -13.4, 4.85)),
    (19.3, (0.95, -15.4, 5.28)), (24.5, (-0.85, -14.7, 5.12)),
    (30.0, (0.65, -15.4, 5.30)), (34.0, (0.0, -16.0, 5.55)),
]
CAMERA_TARGET = [
    (0.0, (1.04, 0.15, 1.78)), (3.0, (0.40, 0.05, 1.75)),
    (6.6, (0.00, 0.10, 1.45)), (8.8, (0.00, 0.05, 1.48)),
    (12.0, (0.00, 0.10, 1.52)), (15.8, (-0.05, 0.10, 1.68)),
    (19.3, (0.0, 0.10, 1.42)), (25.0, (0.05, 0.0, 1.46)),
    (34.0, (0.18, 0.12, 1.58)),
]


def configure(base: ShowBase) -> None:
    base.disableMouse()
    lens = base.camLens
    lens.setNearFar(0.12, 100.0)
    lens.setAspectRatio(WIDTH / HEIGHT)
    # A 32-degree vertical view; Panda takes horizontal, then vertical FOV.
    lens.setFov(18.2, 32.0)
    base.setBackgroundColor(0.035, 0.065, 0.15, 1)
    # Scene lights also make the intent legible in the .egg/.bam geometry hierarchy;
    # vertex colours carry the soft shading in this software-only renderer.
    ambient = AmbientLight("snow ambient")
    ambient.setColor(Vec4(0.50, 0.56, 0.70, 1))
    base.render.setLight(base.render.attachNewNode(ambient))
    sun = DirectionalLight("warm moonlight")
    sun.setColor(Vec4(0.95, 0.82, 0.67, 1))
    sun_node = base.render.attachNewNode(sun)
    sun_node.setHpr(-35, -48, 0)
    base.render.setLight(sun_node)


def set_character(character: Character, t: float, position_keys, *, arms, head_tilt: float = 0.0,
                  bob: float = 0.0, heading: float = 0.0) -> None:
    x, y, z = track(t, position_keys)
    idle = math.sin(t * 3.1 + (0.4 if character.name == "ana" else 1.2)) * bob
    character.root.setPos(x, y, z + idle)
    character.root.setH(heading)
    character.head.setP(head_tilt)
    character.left_arm.setR(arms[0])
    character.right_arm.setR(arms[1])
    character.left_arm.setP(-8 if abs(arms[0]) > 22 else 0)
    character.right_arm.setP(-8 if abs(arms[1]) > 22 else 0)
    character.shadow.setPos(x, y + 0.15, 0.035)


def set_pose(t: float, scene: dict, base: ShowBase) -> None:
    santa: Character = scene["santa"]
    ana: Character = scene["ana"]
    pedro: Character = scene["pedro"]
    santa_arms = (track(t, [(0, -18), (3.0, -8), (4.0, -28), (6.4, 4), (8.0, 8),
                            (12.5, 2), (15, -4), (18.4, 14), (21.4, 6), (27.0, 6), (29.2, -8), (30.2, -132), (32.0, -112), (34, -130)]),
                  track(t, [(0, 14), (3, 8), (4.2, 28), (6.4, 10), (8.0, -6), (12, -5),
                            (15, -25), (17, -8), (20, 10), (27.5, 15), (30, 10), (31, 12), (34, 12)]))
    # Pedro lowers his head at the coal, then straightens as the note offers a fresh start.
    pedro_tilt = track(t, [(0, 0), (8.0, 0), (10.3, 18), (13.3, 22), (15.2, 6), (17.5, -3), (20.0, 0), (34, 0)])
    pedro_arms = (track(t, [(0, 0), (8.0, 0), (9.5, 10), (10.4, 18), (13.0, 12), (15.2, -3), (19.0, 18), (21, 50), (23.5, 4), (34, 4)]),
                  track(t, [(0, 0), (8.0, 0), (9.5, -12), (10.5, -22), (13.0, -14), (15.2, 3), (19.0, -8), (21, -35), (23.5, 0), (34, 0)]))
    ana_arms = (track(t, [(0, 0), (3.5, 0), (4.5, -18), (5.6, -36), (7.8, -15), (8.5, 0),
                          (18.4, 0), (20.0, -10), (21.3, -10), (23.5, 5), (34, 5)]),
                track(t, [(0, 0), (3.5, 0), (4.5, 38), (5.6, 42), (7.8, 18), (8.5, 0),
                          (18.4, 0), (19.8, 15), (21.2, 28), (23.5, 5), (34, 5)]))
    set_character(santa, t, SANTA_POS, arms=santa_arms, bob=0.025,
                  heading=track(t, [(0, 3), (4, -5), (8, 2), (14, -3), (20, 3), (34, 0)]))
    set_character(ana, t, ANA_POS, arms=ana_arms, bob=0.025,
                  head_tilt=track(t, [(0, 0), (4.0, -3), (6.5, -2), (19.5, 2), (22, -3), (34, 0)]))
    set_character(pedro, t, PEDRO_POS, arms=pedro_arms, bob=0.022, head_tilt=pedro_tilt,
                  heading=track(t, [(0, 0), (8.6, 3), (10, -4), (14, -3), (20, 3), (34, 0)]))

    cam_x, cam_y, cam_z = track(t, CAMERA_POS)
    target = track(t, CAMERA_TARGET)
    base.camera.setPos(cam_x, cam_y, cam_z)
    base.camera.lookAt(Point3(*target))
    dawn = smooth((t - 18.05) / 2.9)
    scene["sky"].setColorScale(0.38 + 0.56 * dawn, 0.48 + 0.43 * dawn, 0.72 + 0.24 * dawn, 1)
    scene["ground"].setColorScale(0.74 + 0.24 * dawn, 0.78 + 0.20 * dawn, 0.90 + 0.09 * dawn, 1)
    if t < 17.9:
        scene["sunrise"].setScale(0.001)
    else:
        amount = smooth((t - 17.9) / 2.5)
        scene["sunrise"].setScale(0.42 * amount, 0.18 * amount, 0.42 * amount)
        scene["sunrise"].setPos(-4.6 + 0.45 * amount, 9.2, 3.4 + 0.28 * amount)

    # The book is held by Santa at the opening, then set aside for the present.
    book = scene["book"]
    if t < 3.35:
        book.setPos(1.05, -0.42, 1.55)
        book.setHpr(-6 + 3 * math.sin(t * 0.8), 1, 0)
    else:
        book.setPos(1.05, -0.42, -8.0)
    # Gift crosses from Santa's hands into Ana's, then stays with her.
    gift_pos = track(t, [(0, (7, 0, -8)), (3.4, (7, 0, -8)), (4.0, (0.43, -0.78, 1.46)),
                         (5.9, (-0.43, -0.94, 1.17)), (7.9, (-0.80, -0.60, 0.90)),
                         (8.4, (-7, 0, -8)), (18.3, (-7, 0, -8)), (19.6, (-0.84, -0.63, 0.92)), (34, (-0.84, -0.63, 0.92))])
    scene["gift"].setPos(*gift_pos)
    scene["gift"].setH(track(t, [(0, 0), (4, -8), (5.9, 2), (7.9, 0), (34, 0)]))
    # Ana's teddy peeks up from the box once the gift is received.
    teddy_z = track(t, [(0, -7), (5.6, -7), (6.1, 1.55), (7.8, 1.55), (8.4, -7),
                        (18.4, -7), (20.0, 1.50), (34, 1.50)])
    scene["teddy"].setPos(-0.84, -0.93, teddy_z)
    scene["teddy"].setHpr(0, 0, 0)
    # The old-fashioned stocking is offered to Pedro and then placed in his hands.
    sock_pos = track(t, [(0, (8, 0, -8)), (8.0, (8, 0, -8)), (8.8, (0.40, -0.86, 1.18)),
                         (10.5, (-0.78, -0.92, 0.98)), (13.5, (-0.83, -0.78, 0.85)),
                         (14.2, (8, 0, -8)), (34, (8, 0, -8))])
    scene["stocking"].setPos(*sock_pos)
    scene["stocking"].setHpr(0, track(t, [(0, 0), (10, 18), (13, 8), (14.2, 0)]), 0)
    # A dimensional paper note floats at the centre of the scene and then moves to Pedro.
    note_pos = track(t, [(0, (8, 0, -8)), (13.5, (8, 0, -8)), (14.4, (0.10, -0.90, 1.82)),
                         (16.5, (-0.20, -0.92, 1.80)), (18.1, (-0.75, -0.86, 1.50)),
                         (18.55, (8, 0, -8)), (34, (8, 0, -8))])
    scene["letter"].setPos(*note_pos)
    scene["letter"].setHpr(-5, 4 * math.sin(t * 1.4), 3 * math.sin(t * 1.8))
    # One bright toy block travels from Pedro to Ana as he learns to share.
    shared = track(t, [(0, (7, 0, -8)), (18.9, (7, 0, -8)), (20.1, (0.68, -0.93, 1.28)),
                       (21.6, (-0.37, -0.92, 1.22)), (24.3, (-0.72, -0.76, 1.10)), (34, (-0.72, -0.76, 1.10))])
    scene["shared_block"].setPos(*shared)
    scene["shared_block"].setH(t * 3.0)
    # The shared toys enter the scene only at the hopeful morning beat.
    block_reveal = smooth((t - 18.55) / 1.0)
    for block, final_position in scene["blocks"]:
        block.setPos(final_position[0], final_position[1], -8.0 + (final_position[2] + 8.0) * block_reveal)
    # No single still frame: each snowflake has a world-space falling trajectory.
    for flake, x, y, z, r, speed, drift, phase in scene["flakes"]:
        fall = (z - t * speed * 0.34) % 8.3
        fx = x + math.sin(t * 0.85 + phase) * 0.24 + t * drift * 0.10
        fy = y + math.sin(t * 0.31 + phase) * 0.10
        flake.setPos(fx, fy, 0.15 + fall)


def load_font(path: Path, size: int):
    return ImageFont.truetype(str(path), size) if path.exists() else ImageFont.load_default()


def center_text(draw: ImageDraw.ImageDraw, text: str, y: int, font, fill=(255, 249, 237, 255),
                outline=(7, 17, 34, 220), stroke: int = 1) -> None:
    bbox = draw.multiline_textbbox((0, 0), text, font=font, spacing=4, align="center", stroke_width=stroke)
    x = (WIDTH - (bbox[2] - bbox[0])) // 2
    draw.multiline_text((x, y), text, font=font, fill=fill, spacing=4, align="center",
                        stroke_width=stroke, stroke_fill=outline)


def add_captions(image: Image.Image, t: float, title_font, caption_font, small_font) -> Image.Image:
    # Warmth blooms from the 3D lights at sunrise instead of cutting to another illustration.
    dawn = smooth((t - 18.1) / 3.0)
    if dawn > 0.001:
        warm = Image.new("RGB", image.size, (255, 194, 126))
        image = Image.blend(image, warm, dawn * 0.075)
    layer = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
    draw = ImageDraw.Draw(layer)
    hook = smooth(t / 0.24) * (1 - smooth((t - 1.72) / 0.28))
    if hook > 0.01:
        draw.rounded_rectangle((26, 42, WIDTH - 26, 107), radius=18,
                               fill=(7, 17, 37, round(192 * hook)),
                               outline=(245, 205, 135, round(230 * hook)), width=2)
        center_text(draw, "PRESENTE OU CARVÃO?", 59, title_font,
                    (255, 244, 220, round(255 * hook)), (38, 22, 24, round(220 * hook)), 1)
    current = next(((start, end, text) for start, end, text in CAPTIONS if start <= t < end), None)
    if current:
        start, end, text = current
        alpha = min(smooth((t - start) / 0.18), smooth((end - t) / 0.18))
        if alpha > 0.01:
            draw.rounded_rectangle((24, 746, WIDTH - 24, 844), radius=16,
                                   fill=(5, 16, 34, round(206 * alpha)),
                                   outline=(255, 229, 185, round(160 * alpha)), width=2)
            center_text(draw, text, 764, caption_font,
                        (255, 250, 239, round(255 * alpha)), (3, 11, 21, round(210 * alpha)), 1)
    finale = smooth((t - 30.5) / 0.7)
    if finale > 0.01:
        draw.rounded_rectangle((46, 135, WIDTH - 46, 274), radius=22,
                               fill=(7, 19, 42, round(200 * finale)),
                               outline=(255, 225, 165, round(235 * finale)), width=2)
        center_text(draw, "Feliz Natal!", 153, title_font,
                    (255, 245, 220, round(255 * finale)), (45, 22, 22, round(230 * finale)), 2)
        center_text(draw, "A bondade sempre pode recomeçar", 219, small_font,
                    (255, 224, 174, round(255 * finale)), (6, 14, 25, round(200 * finale)), 1)
    return Image.alpha_composite(image.convert("RGBA"), layer).convert("RGB")


def render_frame(base: ShowBase, scene: dict, t: float, title_font, caption_font, small_font) -> Image.Image:
    set_pose(t, scene, base)
    base.graphicsEngine.renderFrame()
    screenshot = base.win.getScreenshot()
    data = screenshot.getRamImageAs("RGB")
    image = Image.frombytes("RGB", (WIDTH, HEIGHT), data).transpose(Image.Transpose.FLIP_TOP_BOTTOM)
    image = add_captions(image, t, title_font, caption_font, small_font)
    return image


def find_ffmpeg() -> str:
    system = shutil.which("ffmpeg")
    if system:
        return system
    packaged = PROJECT / "node_modules" / "@remotion" / "compositor-linux-x64-gnu" / "ffmpeg"
    if packaged.exists():
        return str(packaged)
    raise SystemExit("FFmpeg não encontrado no sistema nem no compositor Remotion.")


def main() -> None:
    if not VOICE.exists() or not MUSIC.exists():
        raise SystemExit("A narração ou a trilha natalina não foi encontrada em public/natal.")
    preview = "--preview" in sys.argv
    loadPrcFileData("", "window-type offscreen")
    loadPrcFileData("", "load-display p3tinydisplay")
    loadPrcFileData("", f"win-size {WIDTH} {HEIGHT}")
    loadPrcFileData("", "audio-library-name null")
    loadPrcFileData("", "sync-video false")
    loadPrcFileData("", "notify-level error")
    loadPrcFileData("", "textures-power-2 up")
    base = ShowBase(windowType="offscreen")
    configure(base)
    scene = build_world(base)
    # Santa's open book is also built from pages, covers and gilded lines in 3D.
    book = node("livro antigo aberto — modelo 3D", scene["world"])
    make_box(book, "capa verde do livro", (0, 0.01, 0), (0.82, 0.11, 0.52), C("#205B48"))
    make_box(book, "página esquerda", (-0.205, -0.065, 0.01), (0.38, 0.045, 0.45), C("#FFF0CF"))
    make_box(book, "página direita", (0.205, -0.065, 0.01), (0.38, 0.045, 0.45), C("#FFF0CF"))
    for z in (-0.08, 0.0, 0.08):
        make_box(book, "linha dourada do livro", (-0.205, -0.092, z), (0.24, 0.014, 0.012), C("#C5A052"))
        make_box(book, "linha dourada do livro", (0.205, -0.092, z), (0.24, 0.014, 0.012), C("#C5A052"))
    scene["book"] = book
    title_font = load_font(SERIF_BOLD, 26)
    caption_font = load_font(SANS_BOLD, 19)
    small_font = load_font(SANS, 15)

    if preview:
        PREVIEW_DIR.mkdir(parents=True, exist_ok=True)
        for t in (0.4, 4.8, 7.2, 10.7, 15.6, 20.8, 27.2, 31.8):
            image = render_frame(base, scene, t, title_font, caption_font, small_font)
            path = PREVIEW_DIR / f"frame_{int(t * 100):04d}.jpg"
            image.save(path, quality=94)
            print(path, flush=True)
        base.destroy()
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
        "-t", str(DURATION), "-r", str(FPS), "-vf", f"scale={FINAL_WIDTH}:{FINAL_HEIGHT}:flags=lanczos,format=yuv420p",
        "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-pix_fmt", "yuv420p", "-threads", "2",
        "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart",
        "-metadata", "title=Presente ou carvão? — Natal em 3D",
        "-metadata", "comment=Personagens e cenário modelados em malhas 3D; câmera e personagens animados",
        str(OUTPUT),
    ]
    process = subprocess.Popen(command, stdin=subprocess.PIPE)
    assert process.stdin is not None
    try:
        for frame in range(TOTAL_FRAMES):
            t = frame / FPS
            image = render_frame(base, scene, t, title_font, caption_font, small_font)
            encoded = BytesIO()
            image.save(encoded, format="JPEG", quality=91, subsampling=0)
            try:
                process.stdin.write(encoded.getvalue())
            except BrokenPipeError as exc:
                raise SystemExit(f"FFmpeg encerrou no quadro {frame}.") from exc
            if frame % 60 == 0 or frame == TOTAL_FRAMES - 1:
                print(f"Render 3D {frame + 1}/{TOTAL_FRAMES}", flush=True)
    finally:
        if not process.stdin.closed:
            process.stdin.close()
    status = process.wait()
    base.destroy()
    if status != 0:
        raise SystemExit(f"FFmpeg terminou com código {status}.")
    subprocess.run([
        ffmpeg, "-y", "-hide_banner", "-loglevel", "error", "-ss", "31.5", "-i", str(OUTPUT),
        "-frames:v", "1", "-q:v", "2", str(THUMBNAIL),
    ], check=True)
    print(f"Short 3D pronto: {OUTPUT} ({OUTPUT.stat().st_size / 1_000_000:.1f} MB)")
    print(f"Capa: {THUMBNAIL}")


if __name__ == "__main__":
    main()
