"""Menggambar banner dan ikon README dari sprite game.

Jalankan `npm run build` dulu (untuk font Jersey 15), lalu: python3 scripts/readme_art.py
"""
import json, math, re
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "docs"
OUT.mkdir(exist_ok=True)
ATLAS = Image.open(ROOT / "public/assets/game/atlas.png").convert("RGBA")
source = (ROOT / "app/components/game/atlas.ts").read_text()
RECT = json.loads(re.search(r"= (\{.*?\}) as const", source, re.S).group(1))
INK, CREAM = (43, 26, 34, 255), (255, 244, 220, 255)


def spr(name):
    x, y, w, h = RECT[name]
    return ATLAS.crop((x, y, x + w, y + h))


def font(size):
    for f in sorted((ROOT / ".next/static/media").glob("*.woff2")):
        try:
            ft = ImageFont.truetype(str(f), size)
        except OSError:
            continue
        if "Jersey" in ft.getname()[0] and ft.getlength("Dhani") != ft.getlength("\u0123" * 5):
            if ft.getmask("D").getbbox() != ft.getmask("\uffff").getbbox():
                return ft
    raise SystemExit("Font Jersey 15 belum ada. Jalankan npm run build dulu.")


W, H, GROUND, FRAMES, SCALE = 416, 128, 96, 72, 2


def text(im, xy, s, size, fill, edge=0):
    mask = Image.new("L", im.size, 0)
    ImageDraw.Draw(mask).text(xy, s, font=font(size), fill=255)
    mask = mask.point(lambda v: 255 if v > 110 else 0)
    for dx in range(-edge, edge + 1):
        for dy in range(-edge, edge + 2):
            if edge:
                im.paste(INK, (dx, dy), mask)
    im.paste(fill, (0, 0), mask)


def backdrop():
    im = Image.new("RGBA", (W, H))
    d = ImageDraw.Draw(im)
    bands = [(64, 168, 232), (92, 184, 236), (122, 202, 240), (152, 218, 245), (182, 232, 249)]
    for i, c in enumerate(bands):
        d.rectangle([0, i * 20, W, i * 20 + 20], fill=c)
    for name, lift in (("hills_far", 62), ("hills_near", 40)):
        for x in (0, 256):
            im.alpha_composite(spr(name).crop((0, 0, min(256, W - x), min(spr(name).height, H - GROUND + lift))), (x, GROUND - lift))
    for x in range(0, W, 16):
        im.alpha_composite(spr("grass"), (x, GROUND))
        im.alpha_composite(spr(("dirt", "ore", "dirt2", "stone", "dirt")[(x // 16 * 7) % 5]), (x, GROUND + 16))
    return im


def sun(d, cx, cy):
    for r, c in ((13, (255, 230, 128)), (10, (255, 210, 63))):
        for y in range(-r, r):
            w = round(math.sqrt(r * r - (y + 0.5) ** 2))
            d.rectangle([cx - w, cy + y, cx + w - 1, cy + y], fill=c)


def banner():
    base = backdrop()
    shops = [("b_nailslap", 4), ("b_sirtrw", 96), ("b_wijayamotor", 212), ("b_lelanginaja", 320)]
    frames = []
    for f in range(FRAMES):
        t = f / FRAMES
        im = base.copy()
        sway = round(math.sin(t * math.tau) * 3)
        im.alpha_composite(spr("cloud1"), (222 + sway, 2))
        im.alpha_composite(spr("cloud0"), (96 - sway, 0))
        for name, x in shops:
            im.alpha_composite(spr(name), (x, GROUND - RECT[name][3] + 1))
        im.alpha_composite(spr(f"flag{f // 2 % 4}"), (190, GROUND - 46))
        for i, x in enumerate((88, 202, 311)):
            im.alpha_composite(spr(f"flower{i % 2}"), (x, GROUND - 13))
        x = -24 + round(t * (W + 24))
        for i, gx in enumerate((62, 130, 198, 268, 340, 388)):
            if x + 18 < gx:
                y = GROUND - 14 + round(math.sin(t * math.tau * 4 + i) * 1.5)
                im.alpha_composite(spr(f"gem{(f // 2 + i) % 4}"), (gx, y))
        hen = 170 + round(math.sin(t * math.tau) * 10)
        bird = spr(f"hen{f // 2 % 2}")
        im.alpha_composite(bird if math.cos(t * math.tau) > 0 else bird.transpose(Image.FLIP_LEFT_RIGHT), (hen, GROUND - 15))
        walker = spr(f"walk{f % 4}")
        left = max(0, -x)
        im.alpha_composite(walker.crop((left, 0, min(24, W - x), 30)), (max(0, x), GROUND - 28))
        frames.append(im)
    # Judul di papan kayu, di atas kepala semua orang
    done = []
    for im in frames:
        tall = Image.new("RGBA", (W, H + 44))
        ImageDraw.Draw(tall).rectangle([0, 0, W, 60], fill=(64, 168, 232))
        sun(ImageDraw.Draw(tall), 384, 24)
        tall.alpha_composite(im, (0, 44))
        text(tall, (8, 1), "Dhani Kusuma Wardana Putra", 30, (255, 255, 255, 255), 1)
        text(tall, (9, 28), "Portofolio yang bisa dimainkan", 15, (255, 255, 255, 255), 1)
        done.append(tall.convert("RGB"))
    pal = done[0].quantize(96, dither=Image.Dither.NONE)
    out = [i.quantize(palette=pal, dither=Image.Dither.NONE).resize((W * SCALE, (H + 44) * SCALE), Image.NEAREST) for i in done]
    out[0].save(OUT / "banner.gif", save_all=True, append_images=out[1:], duration=90, loop=0, optimize=True)


def icon(names, file, k):
    parts = [spr(n) for n in names]
    im = Image.new("RGBA", (sum(p.width for p in parts), max(p.height for p in parts)))
    x = 0
    for p in parts:
        im.alpha_composite(p, (x, im.height - p.height))
        x += p.width
    im.resize((im.width * k, im.height * k), Image.NEAREST).save(OUT / file, optimize=True)


banner()
for name, file in (("b_nailslap", "nailslap"), ("b_sirtrw", "sirtrw"), ("b_wijayamotor", "wijayamotor"), ("b_lelanginaja", "lelanginaja"), ("podium", "juara3"), ("mailbox", "kontak")):
    icon([name], f"{file}.png", 2)
icon(["grass"] * 10 + ["ore"] + ["grass"] * 9, "tanah.png", 3)
