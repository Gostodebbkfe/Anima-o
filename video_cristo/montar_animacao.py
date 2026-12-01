#!/usr/bin/env python3
"""Short animado quadro a quadro: ilustração vetorial 2.5D + câmera, personagens e objetos em movimento."""
from __future__ import annotations

import math
import random
import subprocess
import sys
from pathlib import Path

import imageio_ffmpeg
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent
AUDIO = ROOT / "narracao.mp3"
MUSIC = ROOT / "audio" / "trilha_curiosa.wav"
OUT = ROOT / "cristo_redentor_short.mp4"
TEMP_OUT = ROOT / "cristo_redentor_short.render.mp4"
W, H, FPS = 720, 1280, 24
DURATION = 41.04
TOTAL = round(FPS * DURATION)

FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
FONT_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
FONTS = {size: ImageFont.truetype(FONT, size) for size in (14, 17, 20, 23, 26, 29, 33, 38, 44, 50)}
BOLDS = {size: ImageFont.truetype(FONT_BOLD, size) for size in (13, 14, 15, 17, 19, 21, 23, 25, 27, 30, 34, 38, 42, 48, 54)}
INK = "#273348"
GOLD = "#ffd58d"

SCRIPT = (
    "Lá no alto do Corcovado, de braços abertos sobre o Rio, está um dos monumentos mais famosos do planeta: o Cristo Redentor. "
    "A construção começou em mil novecentos e vinte e dois e foi inaugurada em mil novecentos e trinta e um. "
    "São trinta metros de estátua, sobre um pedestal de oito metros. "
    "Feito de concreto armado e revestido por milhares de pequenos triângulos de pedra-sabão, o Cristo encara a cidade e recebe visitantes do mundo inteiro. "
    "Daqui, a paisagem parece não ter fim. Um símbolo de acolhimento que virou cartão-postal do Brasil. Você já viu o Cristo de perto?"
)
CAPTION_LINES = [
    "Lá no alto do Corcovado,", "de braços abertos sobre o Rio,", "está um dos monumentos mais famosos", "do planeta: o Cristo Redentor.",
    "A construção começou em mil novecentos e vinte e dois", "e foi inaugurada em mil novecentos e trinta e um.",
    "São trinta metros de estátua,", "sobre um pedestal de oito metros.",
    "Feito de concreto armado e revestido", "por milhares de pequenos triângulos",
    "de pedra-sabão, o Cristo encara a cidade", "e recebe visitantes do mundo inteiro.",
    "Daqui, a paisagem parece não ter fim.", "Um símbolo de acolhimento que virou cartão-postal do Brasil.",
    "Você já viu o Cristo de perto?",
]


def clamp(v, lo=0.0, hi=1.0): return max(lo, min(hi, v))
def smooth(a, b, t):
    u = clamp((t-a)/(b-a)); return u*u*(3-2*u)
def lerp(a,b,u): return a+(b-a)*u

def text(draw, xy, s, f, fill="white", stroke=0, stroke_fill="#203044", anchor=None):
    draw.text(xy, s, font=f, fill=fill, stroke_width=stroke, stroke_fill=stroke_fill, anchor=anchor)

def syllables(word: str) -> int:
    vowel_groups = len(__import__("re").findall(r"[aeiouáàâãéêíóôõúü]+", word.lower()))
    return max(1, vowel_groups)

def caption_schedule():
    weights=[]
    for phrase in CAPTION_LINES:
        w=sum(syllables(token.strip(".,:;?!…")) for token in phrase.split())
        if phrase.endswith(","): w += .45
        if phrase.endswith((".","?","!")): w += 1.1
        weights.append(w)
    total=sum(weights); cursor=.22; room=DURATION-.5; schedule=[]
    for phrase,w in zip(CAPTION_LINES,weights):
        end=cursor+room*w/total
        schedule.append((cursor,end,phrase)); cursor=end
    return schedule

CAPTIONS=caption_schedule()


def gradient_sky() -> Image.Image:
    im=Image.new("RGB",(W,H)); pix=im.load()
    stops=[(0,(35,53,88)),(.27,(70,98,136)),(.53,(188,136,137)),(.72,(247,167,126)),(1,(250,204,147))]
    for y in range(H):
        q=y/(H-1)
        for j in range(len(stops)-1):
            if stops[j][0]<=q<=stops[j+1][0]:
                u=(q-stops[j][0])/(stops[j+1][0]-stops[j][0]); a=stops[j][1]; b=stops[j+1][1]
                col=tuple(round(lerp(a[k],b[k],u)) for k in range(3)); break
        for x in range(W): pix[x,y]=col
    return im


def build_static_landscape() -> Image.Image:
    im=gradient_sky(); d=ImageDraw.Draw(im,"RGB")
    rng=random.Random(13)
    # Sun glow and warm disc.
    glow=Image.new("RGBA",(W,H),(0,0,0,0)); gd=ImageDraw.Draw(glow)
    for r,alpha in [(118,10),(90,17),(63,25),(44,46)]: gd.ellipse((555-r,270-r,555+r,270+r),fill=(255,210,143,alpha))
    im=Image.alpha_composite(im.convert("RGBA"),glow); d=ImageDraw.Draw(im,"RGBA")
    d.ellipse((520,235,590,305),fill=(255,221,162,245),outline=(255,238,193,220),width=3)
    # Camadas de montanhas de trás para a frente.
    d.polygon([(0,700),(78,625),(138,665),(210,570),(286,675),(365,590),(443,678),(523,575),(614,655),(720,590),(720,885),(0,885)],fill=(89,115,123,255))
    d.polygon([(0,752),(100,676),(169,728),(260,628),(338,730),(430,635),(520,724),(615,630),(720,709),(720,902),(0,902)],fill=(68,105,104,255))
    # Pão de Açúcar, arredondado e recortado contra a baía.
    sugar=[(528,794),(540,748),(550,690),(565,641),(580,606),(593,579),(609,566),(624,578),(637,616),(645,668),(657,714),(683,760),(720,785),(720,878),(518,878)]
    d.polygon(sugar,fill=(83,116,112,255),outline=(42,67,74,255)); d.line(sugar[:9],fill=(149,157,137,255),width=4)
    # Água da Baía.
    d.rectangle((0,800,W,965),fill=(66,133,156,255))
    for i in range(14):
        y=805+i*11; d.line((0,y,W,y),fill=(116+i%3*8,164+i%3*6,173,90),width=2)
    # Horizonte urbano: prédios coloridos com relevo e janelas desenhadas.
    x=-8
    palette=["#f2d7ae","#d9b69c","#e7c5a5","#d2d4c1","#bfd2d2","#f1d0bd","#dfcda8","#c8d7ca"]
    while x<W:
        bw=rng.randint(16,37); bh=rng.randint(39,112); base=856+rng.randint(-8,23)
        color=palette[rng.randrange(len(palette))]
        d.rectangle((x,base-bh,x+bw,base),fill=color,outline=(60,72,81,150),width=2)
        d.rectangle((x+3,base-bh+4,x+bw-3,base-bh+9),fill=(255,239,201,155))
        for wx in range(x+4,x+bw-3,8):
            for wy in range(base-bh+16,base-8,13):
                wc=(91,135,151,185) if rng.random()>.17 else (248,204,123,230)
                d.rectangle((wx,wy,wx+3,wy+5),fill=wc)
        if rng.random()>.73:
            d.polygon([(x-3,base-bh),(x+bw//2,base-bh-rng.randint(9,22)),(x+bw+3,base-bh)],fill=(152,104,83,255))
        x+=bw+rng.randint(2,7)
    # Casas pequenas no primeiro plano da cidade.
    for i in range(19):
        x=rng.randint(0,W-52); base=rng.randint(870,915); bw=rng.randint(24,53); bh=rng.randint(20,46)
        color=palette[rng.randrange(len(palette))]
        d.rectangle((x,base-bh,x+bw,base),fill=color,outline=(66,81,81,200),width=2)
        d.polygon([(x-4,base-bh),(x+bw//2,base-bh-rng.randint(8,18)),(x+bw+4,base-bh)],fill=(169,101,72,255))
    # Encosta verde do Corcovado em primeiro plano.
    hill=[(0,1000),(55,980),(123,948),(190,915),(245,881),(292,850),(330,835),(360,828),(390,836),(431,858),(470,892),(526,925),(586,958),(650,980),(720,1005),(720,1280),(0,1280)]
    d.polygon(hill,fill=(44,111,80,255),outline=(27,75,63,255))
    # Planos de vegetação e trilhas na encosta.
    d.polygon([(0,1082),(135,1016),(238,984),(315,951),(390,961),(500,1020),(720,1089),(720,1280),(0,1280)],fill=(38,91,70,200))
    for i in range(100):
        x=rng.randrange(W); y=rng.randrange(915,1280)
        if y>850+abs(x-360)*.48:
            c=rng.choice([(63,137,91,190),(76,151,93,190),(30,90,68,190),(110,151,87,175)])
            r=rng.randint(3,9); d.ellipse((x-r,y-r,x+r,y+r),fill=c)
    # Plataforma e pedestal em pedra: blocos com lados iluminados.
    d.polygon([(270,828),(450,828),(479,851),(242,851)],fill=(210,203,185,255),outline=(57,58,61,255))
    d.polygon([(242,851),(479,851),(472,870),(250,870)],fill=(146,141,131,255),outline=(49,53,57,255))
    d.polygon([(297,775),(423,775),(448,833),(272,833)],fill=(221,216,202,255),outline=(55,57,61,255),width=3)
    d.polygon([(423,775),(448,790),(448,833),(423,833)],fill=(163,157,145,255),outline=(55,57,61,255),width=2)
    for y in range(785,829,10): d.line((285,y,435,y+1),fill=(164,158,146,155),width=1)
    # Trees and lookout balustrade around the monument.
    d.line((190,899,262,858,292,848),fill=(222,209,167,220),width=5)
    d.line((428,848,467,859,535,900),fill=(222,209,167,220),width=5)
    for x in range(200,535,19):
        y=886-int(abs(x-360)*.18); d.line((x,y,x,y+13),fill=(204,195,159,180),width=2)
    # Atmospheric mist at the distant horizon.
    haze=Image.new("RGBA",(W,H),(0,0,0,0)); hd=ImageDraw.Draw(haze)
    for i in range(20):
        y=700+i*7; hd.line((0,y,W,y),fill=(255,220,195,max(0,26-i)),width=4)
    return Image.alpha_composite(im,haze)


def build_statue_layer() -> Image.Image:
    im=Image.new("RGBA",(W,H),(0,0,0,0)); d=ImageDraw.Draw(im)
    stone=(224,218,205,255); light=(243,237,223,255); shade=(151,145,133,255); line=(70,69,70,255)
    # Robe, with broad base, tapered torso and deep ink contour.
    robe=[(333,432),(387,432),(404,470),(411,535),(425,704),(444,775),(437,791),(283,791),(276,775),(295,704),(309,535),(316,470)]
    d.polygon(robe,fill=stone,outline=line,width=5)
    d.polygon([(387,435),(404,472),(411,535),(425,704),(444,775),(437,791),(367,791),(367,435)],fill=(182,177,166,220))
    # Carved folds run down the tunic like carved stone.
    for x0,x1 in [(315,298),(332,325),(350,347),(369,371),(385,402)]:
        d.line((x0,483,x1,751),fill=(126,124,118,210),width=4)
        d.line((x0+4,486,x1+5,741),fill=(247,240,224,150),width=2)
    d.polygon([(319,463),(350,476),(363,548),(345,610),(312,571)],fill=(238,231,216,230),outline=(104,102,98,220),width=2)
    # Arms and sleeves, constructed as tapered low-poly forms.
    left=[(327,449),(308,440),(272,430),(229,421),(184,416),(150,415),(133,425),(128,435),(109,431),(103,438),(119,450),(132,449),(140,460),(162,460),(168,469),(205,469),(246,477),(289,489),(319,493)]
    right=[(W-x,y) for x,y in left]
    d.polygon(left,fill=stone,outline=line,width=5); d.polygon(right,fill=stone,outline=line,width=5)
    # A shaded plane beneath each sleeve gives the outstretched arms volume.
    d.polygon([(145,449),(188,449),(244,459),(294,480),(319,489),(289,494),(244,481),(197,475),(163,468)],fill=(164,159,148,245))
    d.polygon([(575,449),(532,449),(476,459),(426,480),(401,489),(431,494),(476,481),(523,475),(557,468)],fill=(164,159,148,245))
    # Hands and three carved fingers at either end.
    for side in (-1,1):
        cx=360+side*249
        d.ellipse((cx-18,426,cx+17,455),fill=stone,outline=line,width=3)
        for j in range(3):
            yy=429+j*7
            if side<0: d.line((cx-9,yy,cx-29-j*2,yy-3+j*4),fill=stone,width=5)
            else: d.line((cx+9,yy,cx+29+j*2,yy-3+j*4),fill=stone,width=5)
    # Neck and hood of the Christ.
    d.rounded_rectangle((343,391,377,443),radius=9,fill=shade,outline=line,width=3)
    d.ellipse((326,308,394,404),fill=(170,164,152,255),outline=line,width=5)
    d.ellipse((334,318,386,394),fill=(207,195,176,255),outline=(73,71,69,255),width=3)
    # Face, calm eyes, nose, moustache and beard.
    d.polygon([(355,339),(365,340),(361,360),(368,364),(359,367),(354,363)],fill=(151,139,123,255))
    d.line((342,347,352,346),fill=(74,68,63,255),width=3); d.line((368,346,378,347),fill=(74,68,63,255),width=3)
    d.ellipse((347,348,350,351),fill=(48,48,48,255)); d.ellipse((371,348,374,351),fill=(48,48,48,255))
    d.arc((350,359,360,366),185,335,fill=(89,78,68,255),width=2); d.arc((360,359,370,366),205,355,fill=(89,78,68,255),width=2)
    d.line((355,369,365,369),fill=(91,77,65,255),width=2)
    d.polygon([(350,372),(360,374),(370,372),(367,382),(360,388),(353,382)],fill=(123,112,99,255),outline=(75,70,66,255))
    # Hood highlights and mosaic/cut-stone suggestions.
    d.arc((330,306,390,401),190,350,fill=(247,241,227,255),width=4)
    d.line((339,399,327,448),fill=(248,241,226,220),width=3)
    d.line((380,398,392,448),fill=(125,120,111,235),width=3)
    # Fine stone joints across sleeves.
    for x in range(165,300,24):
        y=421+(300-x)*.40; d.line((x,y,x+15,y+9),fill=(156,150,138,155),width=2)
        d.line((720-x,y,x+15,y+9),fill=(156,150,138,155),width=2)
    return im

LANDSCAPE=build_static_landscape()
STATUE=build_statue_layer()


def draw_cloud(draw, x, y, scale, alpha=225):
    color=(255,239,218,alpha); shadow=(166,165,171,max(0,alpha-125))
    # Painterly overlapping puffs with a shaded underside.
    puffs=[(-34,7,30),(-13,-5,36),(14,-7,32),(37,8,24)]
    for dx,dy,r in puffs:
        draw.ellipse((x+(dx-r)*scale,y+(dy-r*.55)*scale,x+(dx+r)*scale,y+(dy+r*.55)*scale),fill=shadow)
    for dx,dy,r in puffs:
        draw.ellipse((x+(dx-r)*scale,y+(dy-r*.55)*scale,x+(dx+r)*scale,y+(dy+r*.55)*scale),fill=color)
    draw.line((x-56*scale,y+15*scale,x+53*scale,y+15*scale),fill=(255,243,226,alpha),width=max(1,round(3*scale)))


def draw_scaffold(layer, t):
    start=9.2; build=smooth(start,11.0,t); fade=1-smooth(17.8,18.8,t)
    alpha=round(225*build*fade)
    if alpha<2: return
    d=ImageDraw.Draw(layer,"RGBA"); col=(173,105,68,alpha); shadow=(77,64,63,alpha)
    base,top=818,370
    # Uprights grow from the lookout floor; crossbars and X-braces snap on in sequence.
    for x in (251,281,439,469):
        ytop=base-(base-top)*build
        d.line((x,base,x,ytop),fill=shadow,width=8); d.line((x-2,base,x-2,ytop),fill=col,width=5)
    for i,y in enumerate(range(410,814,52)):
        if (t-start) < i*.10: continue
        yy=base-(base-y)*build
        d.line((245,yy,475,yy),fill=col,width=5)
        d.line((252,yy,281,yy+45),fill=shadow,width=3); d.line((438,yy,468,yy+45),fill=shadow,width=3)
    # A small timber platform around the torso.
    yy=base-(base-520)*build
    d.polygon([(267,yy),(455,yy),(468,yy+13),(254,yy+13)],fill=(193,139,91,alpha),outline=(74,64,59,alpha))


def camera_params(t):
    # Dolly in, inspect details, then pull back to reveal the whole bay and city.
    keys=[(0,1.0,360,620),(7.8,1.15,360,590),(13.2,1.10,360,600),(20.2,1.02,360,625),
          (21.1,1.25,360,550),(27.8,1.33,360,535),(33.2,1.02,360,690),(37,1.04,360,650),(41.04,1.0,360,640)]
    for i in range(len(keys)-1):
        a,b=keys[i],keys[i+1]
        if a[0]<=t<=b[0]:
            u=smooth(a[0],b[0],t)
            return tuple(lerp(a[j],b[j],u) for j in range(1,4))
    return (1,360,640)


def camera_crop(im, t):
    zoom,cx,cy=camera_params(t)
    nw,nh=round(W*zoom),round(H*zoom)
    scaled=im.resize((nw,nh),Image.Resampling.LANCZOS)
    left=round(cx*zoom-W/2); top=round(cy*zoom-H/2)
    left=max(0,min(nw-W,left)); top=max(0,min(nh-H,top))
    return scaled.crop((left,top,left+W,top+H))


def statue_reveal(t):
    if t<9.35: return 1.0
    if t<10.1: return 1-.92*smooth(9.35,10.1,t)
    if t<13.5: return .08+.92*smooth(10.1,13.5,t)
    return 1.0


def draw_mosaic(layer, t):
    if t<26.3: return
    d=ImageDraw.Draw(layer,"RGBA")
    rng=random.Random(3)
    colors=[(248,239,218,255),(209,198,175,255),(234,221,193,255),(185,172,147,255),(255,247,227,255)]
    targets=[]
    for row in range(5):
        for col in range(7):
            x=338+col*7+(row%2)*3; y=505+row*21
            targets.append((x,y,colors[rng.randrange(len(colors))],row*7+col))
    progress=smooth(26.5,31.5,t)
    for x,y,color,i in targets:
        delay=(i%7)*.045; u=clamp((progress-delay)/(1-delay))
        # Pieces spiral in from around the robe and snap into the stone surface.
        angle=i*2.17+t*2.5; radius=115*(1-u)+5
        sx=x+math.cos(angle)*radius; sy=y+math.sin(angle)*radius*.7-20*(1-u)
        xx=lerp(sx,x,u); yy=lerp(sy,y,u)
        size=4+3*u
        pts=[(xx,yy-size),(xx+size*.67,yy),(xx,yy+size),(xx-size*.67,yy)]
        d.polygon(pts,fill=color,outline=(76,73,68,230))
        d.line((xx-size*.4,yy-1,xx,yy-size*.65),fill=(255,255,247,220),width=1)


def draw_water_and_sky(layer, t):
    d=ImageDraw.Draw(layer,"RGBA")
    # Clouds have independent parallax and continuous looping travel.
    for i,(base_x,base_y,scale,speed) in enumerate([(-120,370,1.08,14),(725,472,.78,-10),(170,610,.55,6),(610,365,.64,-8)]):
        x=(base_x+speed*t)%(W+210)-105
        draw_cloud(d,x,base_y+math.sin(t*.42+i)*5,scale,220 if i<2 else 150)
    # Ripples scroll across the bay, reflecting the warm sky.
    for i in range(19):
        y=811+i*7
        x=(i*61-t*(17+i%4*5))%(W+150)-90
        length=28+(i*17)%65
        d.line((x,y,x+length,y),fill=(186,215,206,105+(i%3)*13),width=2)
    for i in range(12):
        x=(i*89-t*(11+i%3*4))%(W+80)-40; y=820+(i*31)%117
        d.ellipse((x,y,x+3,y+2),fill=(255,232,180,180))


def draw_birds(layer,t):
    if t<28: return
    d=ImageDraw.Draw(layer,"RGBA"); progress=clamp((t-28)/12)
    for i in range(6):
        x=-60+progress*850+i*42; y=360+i*39+math.sin(t*2.2+i)*16
        wing=6+abs(math.sin(t*8+i))*10
        d.line((x-wing,y+wing*.2,x,y,x+wing,y+wing*.2),fill=(48,61,68,220),width=3)


def draw_tourist(layer,t):
    if t<34.4: return
    d=ImageDraw.Draw(layer,"RGBA")
    walk=smooth(34.4,37.0,t); x=680-120*walk; y=930+math.sin(t*6)*2*(1-smooth(36,37,t))
    bob=math.sin(t*7)*2 if t<37 else 0
    # Shadow and little trekking shoes.
    d.ellipse((x-34, y+122, x+32, y+133),fill=(16,48,44,100))
    # Legs step, then settle.
    step=math.sin(t*8)*8*(1-smooth(36,37,t))
    d.line((x-8,y+69,x-12+step,y+116),fill=(55,73,58,255),width=9)
    d.line((x+9,y+69,x+13-step,y+116),fill=(55,73,58,255),width=9)
    d.ellipse((x-23+step,y+110,x-6+step,y+120),fill=(65,45,39,255))
    d.ellipse((x+6-step,y+110,x+24-step,y+120),fill=(65,45,39,255))
    # Bright yellow shirt, backpack and swinging arms.
    d.rounded_rectangle((x-22,y+26+bob,x+21,y+78+bob),radius=12,fill=(243,184,46,255),outline=(52,67,66,255),width=3)
    d.rounded_rectangle((x-29,y+34+bob,x-18,y+68+bob),radius=5,fill=(56,126,145,255),outline=(52,67,66,255),width=2)
    d.line((x-19,y+39+bob,x-38+step,y+68),fill=(208,155,112,255),width=8)
    wave=smooth(37.0,37.55,t)
    arm_y=y+43-34*wave+math.sin(t*8)*3*wave
    d.line((x+17,y+39+bob,x+35,y+55),fill=(208,155,112,255),width=8)
    d.line((x+35,y+55,x+45,y+arm_y-y),fill=(208,155,112,255),width=8)
    # Head, little blue cap, eyes and smile.
    d.ellipse((x-18,y-4+bob,x+18,y+34+bob),fill=(222,176,133,255),outline=(50,59,63,255),width=3)
    d.pieslice((x-20,y-10+bob,x+21,y+24+bob),180,360,fill=(47,123,171,255),outline=(49,63,70,255),width=2)
    d.line((x-12,y+15+bob,x-6,y+15+bob),fill=(53,55,58,255),width=2)
    d.arc((x-5,y+14+bob,x+12,y+27+bob),5,150,fill=(121,67,54,255),width=2)
    if t>38:
        # phone held up for a snapshot
        d.rounded_rectangle((x+43,arm_y-y-2,x+55,arm_y-y+19),radius=2,fill=(34,43,54,255),outline=(255,255,255,230),width=1)
        if int(t*5)%2==0:
            d.ellipse((x+56,arm_y-y-9,x+79,arm_y-y+14),outline=(255,233,173,220),width=2)


def draw_overlays(frame,t):
    d=ImageDraw.Draw(frame,"RGBA")
    if t<8.7:
        label="CORCOVADO  ·  RIO DE JANEIRO"
    elif t<17.2: label="1922   →   1931  ·  NOVE ANOS DE OBRA"
    elif t<21.7: label="30 METROS DE ESTÁTUA  +  8 DE PEDESTAL"
    elif t<31.6: label="MILHARES DE PEÇAS  ·  PEDRA-SABÃO"
    elif t<37: label="BAÍA DE GUANABARA  ·  RIO DE JANEIRO"
    else: label="UM SÍMBOLO DE ACOLHIMENTO"
    # Compact tracking label, anchored to screen rather than to the camera.
    d.rounded_rectangle((34,38,423,78),radius=18,fill=(14,30,42,175),outline=(255,245,218,95),width=1)
    d.rounded_rectangle((47,48,52,68),radius=3,fill=(255,210,139,255))
    text(d,(64,46),label,BOLDS[15],(255,250,237,255),1,(29,36,48,210))
    if t<5.8:
        alpha=round(255*(1-smooth(4.6,5.8,t)))
        text(d,(43,105),"DE BRAÇOS ABERTOS",BOLDS[34],(255,248,233,alpha),2,(36,48,62,alpha))
        text(d,(46,148),"ACIMA DO RIO",BOLDS[17],(255,216,155,alpha),1,(36,48,62,alpha))
    if 8.7<=t<17.2:
        yr=1922+round(9*clamp((t-9.4)/4.4))
        text(d,(W-38,105),str(yr),BOLDS[42],(255,238,204,255),2,(48,47,54,220),anchor="ra")
        d.line((W-147,164,W-42,164),fill=(255,212,142,230),width=3)
        d.ellipse((W-150,159,W-140,169),fill=(255,228,180,255))
    if 17.2<=t<21.7:
        # Dimension ticks follow the figure from crown to the foot of the pedestal.
        fade=smooth(17.2,17.6,t)
        x=625; top=300; bottom=835
        d.line((x,top,x,bottom),fill=(255,229,176,round(220*fade)),width=3)
        d.line((x-10,top,x+10,top),fill=(255,229,176,230),width=3)
        d.line((x-10,bottom,x+10,bottom),fill=(255,229,176,230),width=3)
        text(d,(x-7,(top+bottom)//2-29),"38 m",BOLDS[30],(255,248,232,255),2,(46,45,50,235),anchor="ra")
        text(d,(x-8,(top+bottom)//2+8),"TOTAL",BOLDS[13],(255,224,174,255),1,(46,45,50,235),anchor="ra")
    if 21.7<=t<31.6:
        # Five little chips spin in sync with the flying soapstone pieces.
        for i in range(5):
            cx=52+i*22; cy=114
            drift=math.sin(t*5+i)*2
            pts=[(cx,cy-7+drift),(cx+7,cy),(cx,cy+7+drift),(cx-7,cy)]
            d.polygon(pts,fill=[(245,238,218,255),(204,193,171,255),(231,217,187,255),(184,173,153,255),(255,245,221,255)][i],outline=(48,51,54,240))
        text(d,(176,103),"O MOSAICO VAI SE MONTANDO",BOLDS[15],(255,250,239,255),1,(34,40,51,215))
    if 31.6<=t<37:
        text(d,(40,103),"A CIDADE MARAVILHOSA",BOLDS[23],(255,247,229,255),2,(36,47,59,230))
        text(d,(43,137),"CORCOVADO  ·  PÃO DE AÇÚCAR  ·  BAÍA",FONTS[14],(255,220,167,255),1,(36,47,59,210))
    if t>=37:
        # A small warm call to action, timed to the final narration question.
        alpha=round(255*smooth(37,37.7,t))
        d.rounded_rectangle((41,105,444,154),radius=22,fill=(21,35,44,round(183*alpha/255)),outline=(255,222,170,round(145*alpha/255)),width=1)
        text(d,(57,117),"E VOCÊ, JÁ VIU DE PERTO?",BOLDS[17],(255,243,222,alpha),1,(29,36,48,alpha))

    # Legenda curta de leitura rápida, sincronizada com o texto da narração.
    active=next(((a,b,s) for a,b,s in CAPTIONS if a<=t<b),None)
    if active:
        a,b,phrase=active
        alpha=round(245*min(smooth(a,a+.15,t),1-smooth(b-.12,b,t)))
        y=1042
        d.rounded_rectangle((35,y,685,y+101),radius=19,fill=(8,22,33,round(215*alpha/255)),outline=(255,246,223,round(80*alpha/255)),width=2)
        d.rounded_rectangle((35,y,43,y+101),radius=4,fill=(255,204,121,alpha))
        words=phrase.split(); f=BOLDS[25]
        # Center two tidy lines if needed, avoiding the monument and keeping the caption legible.
        if len(phrase)>39:
            split=len(words)//2; rows=[" ".join(words[:split])," ".join(words[split:])]
        else: rows=[phrase]
        for i,row in enumerate(rows):
            bbox=d.textbbox((0,0),row,font=f,stroke_width=1); tw=bbox[2]-bbox[0]
            text(d,((W-tw)//2,y+26+i*35),row,f,(255,255,250,alpha),1,(0,0,0,round(200*alpha/255)))

    # Thin animated progress filament and a restrained film title in the footer.
    d.rounded_rectangle((38,H-54,W-38,H-49),radius=3,fill=(255,255,255,95))
    p=clamp(t/DURATION); d.rounded_rectangle((38,H-54,38+(W-76)*p,H-49),radius=3,fill=(255,211,143,245))
    text(d,(40,H-39),"CRISTO REDENTOR  ·  RIO, BRASIL",BOLDS[13],(255,250,236,225),1,(28,38,46,200))
    text(d,(W-40,H-39),"SHORT ANIMADO",FONTS[14],(255,250,236,205),1,(28,38,46,200),anchor="ra")


def render_frame(t):
    # Continuous sky, sea, clouds, birds, camera, statue assembly, mosaic, and a moving visitor.
    frame=LANDSCAPE.copy().convert("RGBA")
    dynamic=Image.new("RGBA",(W,H),(0,0,0,0))
    draw_water_and_sky(dynamic,t)
    draw_birds(dynamic,t)
    frame=Image.alpha_composite(frame,dynamic)

    # The monument is present in the opening; the construction flashback briefly disassembles and rebuilds it.
    reveal=statue_reveal(t)
    mask=Image.new("L",(W,H),0); md=ImageDraw.Draw(mask)
    if reveal>0:
        bottom=823; top=308
        md.rectangle((0,round(bottom-(bottom-top)*reveal),W,bottom+2),fill=255)
        mask=mask.filter(ImageFilter.GaussianBlur(1.1))
    masked_statue=STATUE.copy()
    masked_statue.putalpha(ImageChops.multiply(STATUE.getchannel("A"),mask))
    frame=Image.alpha_composite(frame,masked_statue)

    scaffold=Image.new("RGBA",(W,H),(0,0,0,0)); draw_scaffold(scaffold,t); frame=Image.alpha_composite(frame,scaffold)
    mosaic=Image.new("RGBA",(W,H),(0,0,0,0)); draw_mosaic(mosaic,t); frame=Image.alpha_composite(frame,mosaic)
    visitor=Image.new("RGBA",(W,H),(0,0,0,0)); draw_tourist(visitor,t); frame=Image.alpha_composite(frame,visitor)

    # Slow pans and push-ins turn one continuous illustrated world into moving camera shots.
    frame=camera_crop(frame.convert("RGB"),t).convert("RGBA")
    draw_overlays(frame,t)
    return frame.convert("RGB")


def main():
    if not AUDIO.exists() or not MUSIC.exists():
        raise SystemExit("Faltam narracao.mp3 ou audio/trilha_curiosa.wav.")
    ffmpeg=imageio_ffmpeg.get_ffmpeg_exe()
    cmd=[ffmpeg,"-y","-hide_banner","-loglevel","error",
         "-f","rawvideo","-vcodec","rawvideo","-pix_fmt","rgb24","-s:v",f"{W}x{H}","-r",str(FPS),"-i","-",
         "-i",str(AUDIO),"-stream_loop","-1","-i",str(MUSIC),
         "-filter_complex","[2:a]volume=0.12[m];[1:a][m]amix=inputs=2:duration=first:dropout_transition=2[a]",
         "-map","0:v:0","-map","[a]","-c:v","libx264","-preset","medium","-crf","20",
         "-pix_fmt","yuv420p","-c:a","aac","-b:a","128k","-t",str(DURATION),"-movflags","+faststart",str(TEMP_OUT)]
    process=subprocess.Popen(cmd,stdin=subprocess.PIPE)
    assert process.stdin is not None
    try:
        for i in range(TOTAL):
            process.stdin.write(render_frame(i/FPS).tobytes())
            if i%240==0: print(f"Animando: {i}/{TOTAL} quadros",flush=True)
    except BrokenPipeError:
        pass
    finally:
        process.stdin.close()
    code=process.wait()
    if code:
        TEMP_OUT.unlink(missing_ok=True)
        raise SystemExit(f"FFmpeg encerrou com código {code}")
    TEMP_OUT.replace(OUT)
    print(f"Short animado pronto: {OUT} ({OUT.stat().st_size/1024/1024:.1f} MB)")

if __name__=="__main__": main()
