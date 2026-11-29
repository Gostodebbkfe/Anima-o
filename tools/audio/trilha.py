"""Trilha + efeitos do animatic de Natal (síntese própria, sem direitos de terceiros)."""
import numpy as np, wave, sys

SR = 44100
DUR = 60.5
N = int(SR * DUR)
t = np.arange(N) / SR
L = np.zeros(N); R = np.zeros(N)

def add(sig, at, vol=1.0, pan=0.0):
    i0 = int(at * SR)
    n = min(len(sig), N - i0)
    if n <= 0: return
    seg = sig[:n] * vol
    L[i0:i0+n] += seg * (1 - max(0, pan))
    R[i0:i0+n] += seg * (1 + min(0, pan))

def env(n, a=0.01, d=0.3, s=0.6, r=0.4, sus=None):
    total = n
    a_n = max(1, int(a * SR)); d_n = max(1, int(d * SR)); r_n = max(1, int(r * SR))
    s_n = max(0, total - a_n - d_n - r_n)
    e = np.concatenate([np.linspace(0, 1, a_n), np.linspace(1, s, d_n), np.full(s_n, s), np.linspace(s, 0, r_n)])
    if len(e) < total: e = np.pad(e, (0, total - len(e)))
    return e[:total]

def freq(nome):
    base = {"C": -9, "C#": -8, "D": -7, "D#": -6, "E": -5, "F": -4, "F#": -3, "G": -2, "G#": -1, "A": 0, "A#": 1, "B": 2}
    n = nome[:-1]; o = int(nome[-1])
    return 440.0 * 2 ** ((base[n] + (o - 4) * 12) / 12)

# ---------- pad suave (acordes)
acordes = [("C", ["C3", "E3", "G3", "C4"]), ("A", ["A2", "C3", "E3", "A3"]),
           ("F", ["F2", "A2", "C3", "F3"]), ("G", ["G2", "B2", "D3", "G3"])]
for ciclo in range(4):
    for ci, (nome, notas) in enumerate(acordes):
        t0 = ciclo * 16 + ci * 4
        n = int(4.4 * SR)
        tt = np.arange(n) / SR
        sig = np.zeros(n)
        for j, nt in enumerate(notas):
            f = freq(nt)
            sig += np.sin(2 * np.pi * f * tt + j) * 0.10
            sig += np.sin(2 * np.pi * f * 2 * tt) * 0.02
        e = env(n, a=1.2, d=1.0, s=0.7, r=1.6)
        add(sig * e, t0, 0.5, 0.1 * np.sin(ciclo + ci))

# ---------- sino principal (melodia) - Jingle Bells (domínio público)
mel = [
    ("E4", 0.0, 0.5), ("E4", 0.5, 0.5), ("E4", 1.0, 1.0),
    ("E4", 2.0, 0.5), ("E4", 2.5, 0.5), ("E4", 3.0, 1.0),
    ("E4", 4.0, 0.5), ("G4", 4.5, 0.5), ("C4", 5.0, 0.75), ("D4", 5.75, 0.25), ("E4", 6.0, 1.0),
    ("F4", 7.0, 0.5), ("F4", 7.5, 0.5), ("F4", 8.0, 0.75), ("F4", 8.75, 0.25),
    ("F4", 9.0, 0.5), ("E4", 9.5, 0.5), ("E4", 10.0, 0.5), ("E4", 10.5, 0.25), ("E4", 10.75, 0.25),
    ("E4", 11.0, 0.5), ("D4", 11.5, 0.5), ("D4", 12.0, 0.5), ("E4", 12.5, 0.5), ("D4", 13.0, 1.0), ("G4", 14.0, 1.0),
]
def sino(f, dur, vol=0.25, brilho=1.0):
    n = int(dur * SR); tt = np.arange(n) / SR
    s = np.sin(2 * np.pi * f * tt) * np.exp(-tt * 3.2)
    s += 0.4 * np.sin(2 * np.pi * f * 2.02 * tt) * np.exp(-tt * 5)
    s += 0.2 * np.sin(2 * np.pi * f * 3.1 * tt) * np.exp(-tt * 7)
    s *= brilho
    atk = int(0.004 * SR); s[:atk] *= np.linspace(0, 1, atk)
    return s * vol

for rep in range(4):
    for nt, tin, dur in mel:
        add(sino(freq(nt), dur * 1.6), rep * 16 + tin, 0.5, -0.15 + 0.3 * (rep % 2))

# ---------- guizos do trenó (sleigh bells)
rng = np.random.default_rng(7)
for k in range(int(DUR * 4)):
    tin = k * 0.25
    n = int(0.09 * SR)
    noise = rng.normal(0, 1, n) * np.exp(-np.arange(n) / (0.012 * SR))
    band = np.sin(2 * np.pi * 5200 * np.arange(n) / SR) * 0.3
    add((noise * 0.5 + band) * 0.35, tin, 0.5 + 0.35 * np.sin(k * 0.7), 0.35 * np.sin(k * 0.3))

# ---------- efeitos por cena
def whoosh(dur=0.45, vol=0.5):
    n = int(dur * SR); tt = np.arange(n) / SR
    noise = rng.normal(0, 1, n)
    # filtro passa-banda simples via modulação
    s = noise * np.sin(2 * np.pi * (220 + 900 * tt / dur) * tt) * 0.6
    e = np.sin(np.pi * tt / dur) ** 2
    return s * e * vol

def thud(vol=0.55):
    n = int(0.5 * SR); tt = np.arange(n) / SR
    s = np.sin(2 * np.pi * (110 * np.exp(-tt * 9) + 42) * tt) * np.exp(-tt * 7)
    s += 0.3 * rng.normal(0, 1, n) * np.exp(-tt * 30)
    return s * vol

def pop(vol=0.4):
    n = int(0.16 * SR); tt = np.arange(n) / SR
    s = np.sin(2 * np.pi * (900 * np.exp(-tt * 20) + 220) * tt) * np.exp(-tt * 18)
    return s * vol

def ding(vol=0.35, f=1318):
    a = sino(f, 1.8, vol, 1.0)
    b = sino(f * 1.5, 1.8, vol * 0.4, 1.0)
    return a + b

def riser(dur=2.0, vol=0.4):
    n = int(dur * SR); tt = np.arange(n) / SR
    f = 160 * 2 ** (tt / dur * 3)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.linspace(0, 1, n) ** 2
    s += rng.normal(0, 1, n) * 0.15 * np.linspace(0, 1, n) ** 3
    return s * vol

def surpresa(vol=0.4):
    n = int(0.5 * SR); tt = np.arange(n) / SR
    s = np.sin(2 * np.pi * (700 * np.exp(-tt * 6) + 300) * tt) * np.exp(-tt * 5)
    s += 0.5 * np.sin(2 * np.pi * 1400 * tt) * np.exp(-tt * 9)
    return s * vol

# --- colocar em cena (timings do roteiro)
add(whoosh(0.55, 0.45), 4.45)
add(thud(0.5), 7.30)
add(pop(0.5), 9.05)
add(pop(0.45), 14.50)
add(ding(0.4), 16.90)
add(pop(0.5), 19.50)
add(surpresa(0.45), 21.10)
add(pop(0.35), 24.05)
add(ding(0.3, 1568), 27.60)
add(ding(0.3, 1175), 29.05)
add(pop(0.4), 34.10)
add(thud(0.3), 34.90)
add(pop(0.35), 39.05)
add(surpresa(0.3), 39.40)
add(whoosh(0.6, 0.4), 44.45)
add(riser(2.2, 0.3), 49.05)
add(whoosh(0.6, 0.45), 51.20)
add(ding(0.45, 1318), 54.55)
add(ding(0.45, 1760), 55.70)
add(ding(0.5, 1046), 57.00)

# ---------- fade in/out e normalização
fade = np.ones(N)
fi = int(1.2 * SR); fade[:fi] = np.linspace(0, 1, fi)
fo = int(2.2 * SR); fade[-fo:] = np.linspace(1, 0, fo)
L *= fade; R *= fade
mx = max(np.abs(L).max(), np.abs(R).max())
g = 0.85 / mx
L = np.tanh(L * g * 1.1) * 0.92
R = np.tanh(R * g * 1.1) * 0.92

data = np.stack([L, R], axis=1)
pcm = (np.clip(data, -1, 1) * 32767).astype(np.int16)
out = sys.argv[1] if len(sys.argv) > 1 else "/tmp/trilha.wav"
with wave.open(out, "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes(pcm.tobytes())
print("audio ok", out, DUR, "s")
