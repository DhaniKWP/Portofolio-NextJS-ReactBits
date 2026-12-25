"""Menggambar semua pixel art dunia game. Jalankan: python3 scripts/sprites.py (butuh Pillow)."""
import json, random
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public/assets/game"
OUT.mkdir(parents=True, exist_ok=True)
INK = (43, 26, 34, 255)
sprites = {}


def c(h, a=255):
    h = h.lstrip("#")
    return tuple(int(h[i : i + 2], 16) for i in (0, 2, 4)) + (a,)


def new(w, h, bg=(0, 0, 0, 0)):
    im = Image.new("RGBA", (w, h), bg)
    return im, ImageDraw.Draw(im)


def r(d, x, y, w, h, col):
    d.rectangle([x, y, x + w - 1, y + h - 1], fill=c(col) if isinstance(col, str) else col)


def outline(im, col=INK):
    """Garis tepi 1px di sekeliling bentuk."""
    out = im.copy()
    a, o = im.load(), out.load()
    for y in range(im.height):
        for x in range(im.width):
            if a[x, y][3] == 0 and any(
                0 <= x + i < im.width and 0 <= y + j < im.height and a[x + i, y + j][3] > 200
                for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1))
            ):
                o[x, y] = col
    return out


def speckle(d, w, h, cols, n, seed, size=(1, 2)):
    rnd = random.Random(seed)
    for _ in range(n):
        s = rnd.randint(*size)
        r(d, rnd.randrange(w), rnd.randrange(h), s, 1 if s < 2 else rnd.randint(1, s), rnd.choice(cols))


# ── Blok ────────────────────────────────────────────────────────────────
def dirt(seed=1):
    im, d = new(16, 16, c("#9a6238"))
    speckle(d, 16, 16, ["#87522c", "#ad7345", "#87522c"], 13, seed, (1, 3))
    return im


def grass():
    im = dirt(4)
    d = ImageDraw.Draw(im)
    r(d, 0, 0, 16, 5, "#62c63c")
    r(d, 0, 0, 16, 2, "#93e658")
    for x, h in ((0, 2), (2, 3), (3, 1), (5, 2), (7, 3), (8, 2), (11, 3), (12, 1), (14, 2)):
        r(d, x, 5, 1, h, "#3f9a2b")
        r(d, x + 1, 5, 1, max(1, h - 1), "#62c63c")
    for x in (3, 9, 13):
        r(d, x, 1, 2, 1, "#c6f789")
    return im


def stone(base="#8b909c", dark="#6d7280", light="#aab0bb", seed=7):
    im, d = new(16, 16, c(base))
    r(d, 0, 0, 16, 1, light)
    r(d, 0, 15, 16, 1, dark)
    for x, y, w in ((0, 5, 7), (7, 5, 1), (8, 9, 8), (3, 11, 5)):
        r(d, x, y, w, 1, dark)
    r(d, 7, 1, 1, 5, dark); r(d, 11, 5, 1, 5, dark); r(d, 3, 6, 1, 6, dark); r(d, 8, 9, 1, 6, dark)
    for x, y in ((1, 2), (9, 2), (13, 6), (5, 7), (1, 13), (10, 11)):
        r(d, x, y, 2, 1, light)
    return im


def wood():
    im, d = new(16, 16, c("#c98a48"))
    for y in (0, 5, 10):
        r(d, 0, y, 16, 1, "#e6ad68")
        r(d, 0, y + 4, 16, 1, "#94602c")
    r(d, 0, 15, 16, 1, "#94602c")
    for x, y in ((3, 2), (10, 7), (6, 12), (12, 3)):
        r(d, x, y, 3, 1, "#ab7236")
    for x, y in ((1, 2), (14, 7), (1, 12)):
        r(d, x, y, 1, 1, "#5f3a18")
    return im


def ore():
    im = stone(seed=9)
    d = ImageDraw.Draw(im)
    for x, y in ((3, 3), (10, 5), (5, 10), (11, 12)):
        r(d, x, y, 3, 3, "#1f8fd6"); r(d, x, y, 2, 2, "#56d3ff"); r(d, x, y, 1, 1, "#e4fbff")
    return im


def hard():
    return stone("#5a4a52", "#41343c", "#75636c")


for name, im in dict(
    dirt=dirt(1), dirt2=dirt(2), grass=grass(), stone=stone(), wood=wood(), ore=ore(), hard=hard()
).items():
    sprites[name] = im

for i, pts in enumerate([
    [(7, 6, 1, 4), (8, 8, 2, 1)],
    [(7, 4, 1, 6), (8, 8, 3, 1), (4, 9, 3, 1), (5, 6, 2, 1)],
    [(7, 2, 1, 10), (8, 8, 5, 1), (2, 10, 5, 1), (4, 5, 3, 1), (10, 4, 1, 4), (9, 11, 1, 3)],
]):
    im, d = new(16, 16)
    for p in pts:
        r(d, *p, c("#24140f", 215))
        r(d, p[0] + 1, p[1] + 1, 1, 1, c("#ffffff", 70))
    sprites[f"crack{i}"] = im

# ── Gem berputar ────────────────────────────────────────────────────────
for i, w in enumerate((8, 6, 2, 6)):
    im, d = new(12, 12)
    x = 6 - w // 2
    d.polygon([(x, 4), (x + w // 4, 2), (x + w - 1 - w // 4, 2), (x + w - 1, 4), (6, 9), (5, 9)], fill=c("#29a9ee"))
    if w > 2:
        r(d, x + 1, 4, max(1, w // 2 - 1), 2, "#8ce6ff"); r(d, x + 2, 3, 1, 1, "#ffffff")
        r(d, x + w - 2, 5, 1, 1, "#1577bd")
    sprites[f"gem{i}"] = outline(im, c("#0d3b66"))

# ── Karakter: rambut hitam ikal, kacamata, kemeja gelap bermotif ─────────
SK, SD, HR, HL = "#f2bd92", "#d9946a", "#2c2433", "#54465f"


def person(leg=0, arm=0, blink=False, bob=0):
    im, d = new(24, 30)
    y = 2 + bob
    # kaki
    legs = {0: ((8, 0), (13, 0)), 1: ((6, 0), (15, -1)), 2: ((10, 0), (11, -1)), 3: ((6, -2), (14, -1))}[leg]
    for (lx, ly), col in zip(legs, ("#3d4a78", "#5265a3")):
        r(d, lx, 23 + ly, 3, 4, col)
        r(d, lx, 27 + ly, 4, 2, "#f4f2f7")
    # lengan belakang
    if arm == 0:
        r(d, 6, y + 16, 2, 5, "#1f1c2b")
    # badan
    r(d, 8, y + 14, 8, 8, "#33304a")
    r(d, 8, y + 14, 2, 8, "#262338")
    for px, py in ((10, 16), (13, 15), (12, 18), (9, 19), (14, 19), (11, 21)):
        r(d, px, y + py, 1, 1, "#e9e3f5")
    r(d, 12, y + 14, 2, 1, SK)
    # kepala
    r(d, 6, y + 4, 12, 10, SK)
    r(d, 7, y + 13, 10, 1, SD)
    r(d, 6, y + 9, 1, 3, SD)
    # rambut
    r(d, 5, y + 1, 13, 5, HR)
    r(d, 7, y - 1, 9, 2, HR)
    r(d, 4, y + 3, 4, 6, HR)
    r(d, 16, y + 3, 3, 3, HR)
    for hx, hy in ((8, 0), (12, 0), (6, 2), (10, 2), (14, 2), (5, 5), (17, 4)):
        r(d, hx, y + hy, 2, 1, HL)
    r(d, 9, y + 6, 2, 1, HR); r(d, 13, y + 6, 3, 1, HR)
    # kacamata dan mata
    for gx in (9, 14):
        r(d, gx, y + 7, 4, 4, "#17131c")
        r(d, gx + 1, y + 8, 2, 2, SD if blink else "#ffffff")
        if not blink:
            r(d, gx + 2, y + 8, 1, 2, "#2b1d2b")
    r(d, 7, y + 8, 2, 1, "#17131c"); r(d, 13, y + 8, 1, 1, "#17131c")
    r(d, 12, y + 12, 3, 1, "#a85a48")
    # lengan depan
    if arm == 0:
        r(d, 14, y + 16, 3, 4, "#413d5c"); r(d, 14, y + 20, 3, 2, SK)
    elif arm == 1:
        r(d, 11, y + 15, 4, 3, "#413d5c"); r(d, 15, y + 15, 3, 3, SK)
    else:
        r(d, 13, y + 15, 6, 3, "#413d5c"); r(d, 19, y + 14, 4, 4, SK); r(d, 19, y + 17, 4, 1, SD)
    return outline(im)


for k, kw in dict(
    idle0={}, idle1=dict(bob=1), blink=dict(blink=True), walk0=dict(leg=1), walk1=dict(leg=2, bob=1),
    walk2=dict(leg=0), walk3=dict(leg=2, bob=1), jump=dict(leg=3), punch0=dict(arm=1), punch1=dict(arm=2),
).items():
    sprites[k] = person(**kw)

# ── Ayam ────────────────────────────────────────────────────────────────
for i in (0, 1):
    im, d = new(18, 16)
    r(d, 4, 6, 9, 6, "#fffaf0"); r(d, 3, 4, 3, 5, "#fffaf0"); r(d, 10, 2, 5, 7, "#fffaf0")
    r(d, 5, 8, 5, 3, "#e8dcc8"); r(d, 11, 1, 3, 2, "#e5484d"); r(d, 15, 5, 2, 2, "#f6a823")
    r(d, 13, 4, 1, 2, "#2b1a22"); r(d, 13, 7, 2, 2, "#e5484d")
    r(d, 6 - i, 12, 1, 3, "#f6a823"); r(d, 10 + i, 12, 1, 3, "#f6a823")
    sprites[f"hen{i}"] = outline(im)

# ── Pohon gem ───────────────────────────────────────────────────────────
for ripe in (1, 0):
    im, d = new(48, 60)
    r(d, 21, 32, 7, 28, "#8a5528"); r(d, 21, 32, 2, 28, "#a96d38"); r(d, 26, 32, 2, 28, "#6b3f1b")
    r(d, 17, 57, 15, 3, "#8a5528")
    for box, col in (((3, 14, 26, 38), "#2f8a35"), ((21, 14, 45, 39), "#2f8a35"), ((9, 3, 38, 34), "#3fa63c"),
                     ((11, 4, 30, 22), "#62c63c"), ((5, 17, 17, 29), "#4db63b"), ((27, 16, 42, 28), "#4db63b"),
                     ((14, 6, 23, 13), "#93e658")):
        d.ellipse(box, fill=c(col))
    if ripe:
        for gx, gy in ((10, 24), (20, 16), (33, 22), (24, 29), (31, 9)):
            r(d, gx - 1, gy, 6, 4, "#0d3b66"); r(d, gx, gy - 1, 4, 6, "#0d3b66")
            r(d, gx, gy, 4, 3, "#38bdf8"); r(d, gx, gy, 2, 1, "#dff8ff"); r(d, gx + 1, gy + 3, 2, 1, "#1577bd")
    sprites["tree1" if ripe else "tree0"] = outline(im)

# ── Tanaman kecil ───────────────────────────────────────────────────────
for n, col in (("flower0", "#ff6fa5"), ("flower1", "#ffd23f")):
    im, d = new(12, 14)
    r(d, 5, 6, 2, 8, "#3f9a2b"); r(d, 7, 9, 3, 2, "#62c63c")
    r(d, 3, 2, 6, 4, col); r(d, 4, 1, 4, 6, col); r(d, 5, 3, 2, 2, "#fff6c9")
    sprites[n] = outline(im)
im, d = new(28, 16)
d.ellipse((1, 4, 16, 20), fill=c("#3fa63c")); d.ellipse((10, 1, 26, 20), fill=c("#4db63b")); d.ellipse((13, 3, 20, 9), fill=c("#93e658"))
sprites["bush"] = outline(im)

# ── Bangunan proyek ─────────────────────────────────────────────────────
def awning(d, x, y, w, a, b, h=9, step=6):
    for i, sx in enumerate(range(x, x + w, step)):
        ww = min(step, x + w - sx)
        r(d, sx, y, ww, h, a if i % 2 == 0 else b)
        r(d, sx + 1, y + h, max(1, ww - 2), 2, a if i % 2 == 0 else b)
    r(d, x, y, w, 2, c("#ffffff", 255))


def door(d, x, y, col, light, h=26, w=16):
    r(d, x - 2, y - 2, w + 4, h + 2, "#fff4dc")
    r(d, x, y, w, h, col); r(d, x, y, w, 2, light)
    r(d, x + 3, y + 4, w - 6, 8, "#bfeaff"); r(d, x + 4, y + 5, 3, 2, "#ffffff")
    r(d, x + w - 4, y + 15, 2, 2, "#ffd23f")


# NailSlap: salon dengan garis pink seperti logonya
im, d = new(84, 78)
r(d, 6, 20, 72, 58, "#fbd9e6")
for x in range(8, 76, 10):
    r(d, x, 20, 5, 58, "#f3bed3")
r(d, 6, 74, 72, 4, "#8e2457")
r(d, 3, 14, 78, 8, "#8e2457"); r(d, 3, 14, 78, 2, "#c4527f")
awning(d, 4, 26, 76, "#e2558c", "#fff4f8")
door(d, 34, 52, "#8e2457", "#c4527f")
for wx in (11, 58):
    r(d, wx, 44, 16, 20, "#8e2457"); r(d, wx + 2, 46, 12, 16, "#d8f3ff"); r(d, wx + 2, 57, 12, 5, "#fff4f8")
    for bx, col in ((wx + 3, "#e2558c"), (wx + 7, "#8e2457"), (wx + 11, "#ff9fc4")):
        r(d, bx, 55, 2, 5, col); r(d, bx, 52, 2, 3, "#2b1a22")
r(d, 36, 1, 12, 13, "#e2558c"); r(d, 38, 0, 8, 2, "#e2558c"); r(d, 39, 3, 3, 5, "#ffc4da")
sprites["b_nailslap"] = outline(im)

# Wijaya Motor: bengkel dengan mobil di dalam
im, d = new(100, 72)
r(d, 6, 18, 88, 54, "#f6e3c5"); r(d, 6, 18, 88, 3, "#fff6e4"); r(d, 6, 68, 88, 4, "#33425f")
r(d, 2, 10, 96, 10, "#e2892f"); r(d, 2, 10, 96, 3, "#ffb765"); r(d, 2, 18, 96, 2, "#a95d16")
r(d, 12, 28, 50, 44, "#33425f"); r(d, 15, 31, 44, 41, "#1c2538")
for y in (31, 34, 37):
    r(d, 15, y, 44, 2, "#8492ad")
r(d, 19, 56, 37, 10, "#d6404a"); r(d, 25, 48, 23, 9, "#d6404a"); r(d, 19, 56, 37, 2, "#f2777d")
r(d, 27, 50, 9, 6, "#bfeaff"); r(d, 38, 50, 8, 6, "#bfeaff"); r(d, 53, 59, 3, 3, "#ffe37a")
for x in (23, 45):
    r(d, x, 63, 8, 8, "#17131c"); r(d, x + 2, 65, 4, 4, "#c8cfdb")
door(d, 71, 46, "#33425f", "#5c6f97")
for y in (62, 57):
    r(d, 63, y + 4, 6, 5, "#17131c") if y == 62 else None
r(d, 42, 1, 16, 9, "#f6e3c5"); r(d, 44, 3, 12, 3, "#8492ad"); r(d, 44, 3, 4, 6, "#8492ad"); r(d, 53, 3, 3, 6, "#8492ad")
sprites["b_wijayamotor"] = outline(im)

# SIRTRW: balai warga
im, d = new(92, 80)
r(d, 10, 34, 72, 46, "#f3f7ee"); r(d, 10, 76, 72, 4, "#1f5c43")
d.polygon([(2, 35), (46, 8), (90, 35)], fill=c("#2f8f62")); d.polygon([(14, 33), (46, 13), (78, 33)], fill=c("#43b27e"))
r(d, 2, 33, 88, 4, "#1f5c43"); r(d, 39, 21, 14, 11, "#fff4dc"); r(d, 42, 25, 8, 7, "#1f5c43"); r(d, 44, 22, 4, 3, "#1f5c43")
for x in (14, 28, 60, 74):
    r(d, x, 38, 5, 38, "#ffffff"); r(d, x + 4, 38, 1, 38, "#cfdccb"); r(d, x - 1, 38, 7, 2, "#d9e6d4"); r(d, x - 1, 74, 7, 2, "#d9e6d4")
door(d, 38, 54, "#1f5c43", "#43b27e")
for x in (20, 66):
    r(d, x, 48, 7, 12, "#1f5c43"); r(d, x + 1, 49, 5, 10, "#bfeaff")
sprites["b_sirtrw"] = outline(im)
for i in range(4):
    im, d = new(22, 46)
    r(d, 2, 2, 2, 44, "#dfe5ee"); r(d, 1, 1, 4, 2, "#ffd23f")
    for x in range(15):
        o = (0, 1, 1, 0, 0, -1, -1, 0)[(x // 2 + i * 2) % 8]
        r(d, 4 + x, 5 + o, 1, 5, "#e5343d"); r(d, 4 + x, 10 + o, 1, 5, "#ffffff")
    sprites[f"flag{i}"] = outline(im)

# LelanginAja: balai lelang dengan palu
im, d = new(92, 84)
r(d, 8, 32, 76, 52, "#dfe8fb"); r(d, 8, 80, 76, 4, "#1d3a8f")
r(d, 4, 24, 84, 10, "#2f5bd0"); r(d, 4, 24, 84, 3, "#7aa2ff"); r(d, 4, 32, 84, 2, "#1d3a8f")
awning(d, 6, 36, 80, "#2f5bd0", "#ffffff", 7, 8)
door(d, 38, 58, "#1d3a8f", "#4a7af0")
for x, col in ((14, "#ffd23f"), (62, "#e5343d")):
    r(d, x, 52, 16, 18, "#1d3a8f"); r(d, x + 2, 54, 12, 14, "#bfeaff"); r(d, x + 5, 59, 6, 9, col); r(d, x + 6, 57, 4, 2, col)
d.line([(40, 21), (52, 9)], fill=c("#b9793c"), width=4)
d.polygon([(46, 6), (52, 0), (62, 10), (56, 16)], fill=c("#e0a254")); r(d, 32, 20, 16, 4, "#94602c")
sprites["b_lelanginaja"] = outline(im)

# Podium juara 3 dengan piala perunggu
def cup(d, x, y):
    r(d, x + 4, y, 16, 3, "#ffc58a"); r(d, x + 5, y + 3, 14, 9, "#d07f3c"); r(d, x + 7, y + 12, 10, 3, "#d07f3c")
    r(d, x + 6, y + 3, 3, 8, "#ffc58a"); r(d, x + 16, y + 3, 3, 9, "#9c5520")
    for hx in (x, x + 20):
        r(d, hx, y + 2, 4, 2, "#d07f3c"); r(d, hx + (0 if hx == x else 2), y + 2, 2, 7, "#d07f3c"); r(d, hx, y + 8, 4, 2, "#d07f3c")
    r(d, x + 10, y + 15, 4, 4, "#9c5520"); r(d, x + 6, y + 19, 12, 3, "#d07f3c")
    r(d, x + 10, y + 5, 4, 1, "#fff0dc"); r(d, x + 13, y + 5, 1, 5, "#fff0dc"); r(d, x + 11, y + 7, 2, 1, "#fff0dc"); r(d, x + 10, y + 9, 4, 1, "#fff0dc")


im, d = new(44, 56)
r(d, 4, 28, 36, 28, "#8b909c"); r(d, 4, 28, 36, 3, "#c3c8d2"); r(d, 4, 52, 36, 4, "#6d7280"); r(d, 11, 35, 22, 13, "#d07f3c")
r(d, 19, 37, 6, 1, "#fff0dc"); r(d, 24, 37, 1, 9, "#fff0dc"); r(d, 20, 41, 4, 1, "#fff0dc"); r(d, 19, 45, 6, 1, "#fff0dc")
cup(d, 10, 5)
sprites["podium"] = outline(im)
im, d = new(28, 26)
cup(d, 2, 2)
sprites["cup"] = outline(im)

# Kotak surat
im, d = new(26, 36)
r(d, 11, 18, 4, 18, "#94602c"); r(d, 11, 18, 1, 18, "#c98a48")
r(d, 3, 6, 20, 13, "#e5343d"); r(d, 5, 4, 16, 2, "#e5343d"); r(d, 3, 6, 20, 2, "#ff7a7f"); r(d, 6, 10, 9, 6, "#fff4dc")
r(d, 6, 10, 9, 1, "#d8c8a8"); r(d, 9, 12, 3, 1, "#d8c8a8"); r(d, 21, 1, 2, 8, "#ffd23f"); r(d, 18, 1, 5, 3, "#ffd23f")
sprites["mailbox"] = outline(im)

# Pintu utama tempat pemain muncul
im, d = new(24, 34)
r(d, 2, 2, 20, 32, "#ffffff"); r(d, 4, 4, 16, 30, "#dbe7f3"); r(d, 6, 7, 12, 10, "#ffffff"); r(d, 6, 20, 12, 11, "#ffffff"); r(d, 16, 18, 2, 2, "#ffd23f")
sprites["maindoor"] = outline(im)

# ── Latar ───────────────────────────────────────────────────────────────
for i, (w, blobs) in enumerate([(70, [(4, 10, 30, 28), (18, 2, 48, 28), (38, 9, 66, 28)]), (46, [(2, 8, 24, 22), (14, 2, 40, 22)])]):
    im, d = new(w, 30)
    for b in blobs:
        d.ellipse(b, fill=c("#ffffff"))
    flat = max(b[3] for b in blobs) - 5
    d.rectangle([0, flat, w, 30], fill=(0, 0, 0, 0))
    px = im.load()
    for x in range(w):
        for y in range(flat - 4, flat):
            if px[x, y][3]:
                px[x, y] = c("#d5effc")
    sprites[f"cloud{i}"] = im

import math
for n, col, top, amp, H in (("hills_far", "#8fd0c9", "#a6e0d5", 16, 80), ("hills_near", "#5fb98a", "#7bd09b", 12, 60)):
    im, d = new(256, H)
    for x in range(256):
        t = x / 256 * math.tau
        y = int(H * 0.42 + math.sin(t * (2 if amp == 16 else 3)) * amp + math.sin(t * 5 + 1) * amp * 0.3)
        r(d, x, y, 1, H - y, col); r(d, x, y, 1, 3, top)
    sprites[n] = im

# ── Simpan atlas ────────────────────────────────────────────────────────
W, x, y, rowh, rects = 512, 0, 0, 0, {}
order = sorted(sprites, key=lambda k: -sprites[k].height)
for k in order:
    im = sprites[k]
    if x + im.width > W:
        x, y, rowh = 0, y + rowh + 1, 0
    rects[k] = [x, y, im.width, im.height]
    x += im.width + 1
    rowh = max(rowh, im.height)
atlas = Image.new("RGBA", (W, y + rowh), (0, 0, 0, 0))
for k, (ax, ay, *_x) in rects.items():
    atlas.paste(sprites[k], (ax, ay))
atlas.save(OUT / "atlas.png", optimize=True)
(ROOT / "app/components/game/atlas.ts").parent.mkdir(parents=True, exist_ok=True)
(ROOT / "app/components/game/atlas.ts").write_text(
    "// Dibuat otomatis oleh scripts/sprites.py\nexport const ATLAS = "
    + json.dumps({k: rects[k] for k in sprites}, indent=2)
    + " as const;\n\nexport type SpriteName = keyof typeof ATLAS;\n"
)


# ── Tekstur untuk CSS ───────────────────────────────────────────────────
def wall(tiles, seed, extra=None):
    rnd = random.Random(seed)
    im = Image.new("RGBA", (64, 64))
    for ty in range(4):
        for tx in range(4):
            im.paste(rnd.choice(tiles), (tx * 16, ty * 16))
    if extra:
        extra(ImageDraw.Draw(im))
    return im


def shade(im, f):
    return Image.merge("RGBA", [ch.point(lambda v: int(v * f)) if i < 3 else ch for i, ch in enumerate(im.split())])


def pebbles(d):
    for x, y in ((9, 12), (44, 7), (26, 38), (54, 50), (12, 54)):
        r(d, x, y, 5, 3, "#8d8790"); r(d, x + 1, y - 1, 3, 1, "#aaa4ad"); r(d, x, y + 3, 5, 1, "#5a3a22")


dirtwall = wall([dirt(1), dirt(2), dirt(3), dirt(5)], 1, pebbles)
shade(dirtwall, 0.62).save(OUT / "wall-dirt.png", optimize=True)
dirt(1).save(OUT / "block-dirt.png", optimize=True)
shade(wall([stone()], 2), 0.42).save(OUT / "wall-stone.png", optimize=True)
wall([hard()], 3).save(OUT / "wall-bedrock.png", optimize=True)
wood().save(OUT / "block-wood.png", optimize=True)
for n in ("grass", "stone", "wood", "ore", "dirt"):
    sprites[n].save(OUT / f"item-{n}.png", optimize=True)

lava = Image.new("RGBA", (64, 24), (0, 0, 0, 0))
d = ImageDraw.Draw(lava)
for x in range(64):
    yy = 4 + round(math.sin(x / 64 * math.tau) * 2 + math.sin(x / 32 * math.tau))
    r(d, x, yy, 1, 24 - yy, "#f4511e"); r(d, x, yy, 1, 2, "#ffe08a"); r(d, x, yy + 2, 1, 2, "#ffa726")
for bx, by in ((10, 14), (30, 18), (50, 12)):
    r(d, bx, by, 4, 2, "#ff8a3d")
lava.save(OUT / "lava.png", optimize=True)

torch = Image.new("RGBA", (16 * 4, 28), (0, 0, 0, 0))
for f in range(4):
    im, d = new(16, 28)
    r(d, 7, 14, 3, 13, "#94602c"); r(d, 7, 14, 1, 13, "#c98a48"); r(d, 6, 13, 5, 3, "#5f3a18")
    o = (0, 1, 0, -1)[f]; h = (0, 1, 2, 1)[f]
    d.polygon([(4, 12), (8 + o, 3 - h + 1), (12, 12)], fill=c("#ff8a1f")); r(d, 5, 9, 7, 4, "#ff8a1f")
    r(d, 6, 8 + h // 2, 5, 5, "#ffd23f"); r(d, 7, 10, 3, 3, "#fff6c9")
    torch.paste(outline(im), (f * 16, 0))
torch.save(OUT / "torch.png", optimize=True)

def strip(names, file):
    w, h = sprites[names[0]].size
    im = Image.new("RGBA", (w * len(names), h), (0, 0, 0, 0))
    for i, n in enumerate(names):
        im.paste(sprites[n], (i * w, 0))
    im.save(OUT / file, optimize=True)


strip(["gem0", "gem1", "gem2", "gem3"], "gem.png")
strip(["walk0", "walk1", "walk2", "walk3"], "walk.png")
sprites["cup"].save(OUT / "cup.png", optimize=True)

if __name__ == "__main__":
    print(atlas.size, len(sprites), "sprite")
