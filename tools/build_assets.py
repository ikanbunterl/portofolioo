"""
Build all static assets for the portfolio (run once, or after replacing photos):
  - WebP photos + thumbnails
  - favicon / PWA icons / maskable icon
  - custom cursors (pencil, brush, ink dot)
  - Open Graph card (1200x630)
  - paper noise tile

Usage:  python tools/build_assets.py
Requires Pillow + numpy.
"""
from __future__ import annotations

import math
import os
import random
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "assets"
SRC = ASSETS
IMG = ASSETS / "img"
ICONS = ASSETS / "icons"
CURSORS = ASSETS / "cursors"

for d in (IMG, ICONS, CURSORS):
    d.mkdir(parents=True, exist_ok=True)

FONT_INK = r"C:\Windows\Fonts\Inkfree.ttf"
FONT_HAND = r"C:\Windows\Fonts\segoeprb.ttf"
FONT_SANS = r"C:\Windows\Fonts\segoeui.ttf"
FONT_SANS_B = r"C:\Windows\Fonts\segoeuib.ttf"
FONT_SANS_SB = r"C:\Windows\Fonts\seguisb.ttf"

PAPER = (244, 236, 216)
PAPER_DEEP = (235, 224, 196)
INK = (43, 43, 43)
INK_SOFT = (74, 74, 74)
ACCENT = (178, 58, 12)
HIGHLIGHT = (250, 204, 21)
CREAM = (245, 238, 220)


def font(path: str, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(path, size)


def open_src(name: str) -> Image.Image:
    p = SRC / name
    im = Image.open(p)
    if im.mode in ("RGBA", "LA", "P"):
        im = im.convert("RGBA")
    else:
        im = im.convert("RGB")
    return im


def resize_max(im: Image.Image, max_w: int) -> Image.Image:
    if im.width <= max_w:
        return im.copy()
    h = round(im.height * max_w / im.width)
    return im.resize((max_w, h), Image.Resampling.LANCZOS)


def crop_ratio(im: Image.Image, ratio: float, focus=(0.5, 0.45)) -> Image.Image:
    """Crop to ratio (w/h) around a relative focus point."""
    w, h = im.size
    if w / h > ratio:            # too wide
        new_w = round(h * ratio)
        x0 = round(w * focus[0] - new_w / 2)
        x0 = max(0, min(w - new_w, x0))
        box = (x0, 0, x0 + new_w, h)
    else:                        # too tall
        new_h = round(w / ratio)
        y0 = round(h * focus[1] - new_h / 2)
        y0 = max(0, min(h - new_h, y0))
        box = (0, y0, w, y0 + new_h)
    return im.crop(box)


def save_webp(im: Image.Image, path: Path, quality: int = 82) -> None:
    if im.mode == "RGBA":
        # flatten transparency onto paper so WebP stays small and predictable
        bg = Image.new("RGB", im.size, PAPER)
        bg.paste(im, mask=im.split()[-1])
        im = bg
    im.save(path, "WEBP", quality=quality, method=6)


def thumb(im: Image.Image, name: str, focus=(0.5, 0.45), size=(640, 480)) -> None:
    t = crop_ratio(im, 4 / 3, focus)
    t = t.resize(size, Image.Resampling.LANCZOS)
    save_webp(t, IMG / f"{name}-sm.webp", 78)


# ---------------------------------------------------------------- photos
def build_photos() -> None:
    print("• photos")
    mafia = open_src("foto-mafia.png")
    food = open_src("foto-rng2.png")
    doodle = open_src("foto-doodle.png")
    rng = open_src("foto-rng.png")
    jadwal = open_src("foto-pelajaran.png")
    beach = open_src("foto-beach.jpg")
    cathedral = open_src("foto-cathedral.jpg")
    cafe = open_src("foto-group-cafe.jpg")
    ice = open_src("foto-icecream.jpg")

    # project covers (wide screenshots keep full frame)
    for src, name in ((mafia, "mafia"), (food, "food-gacha"), (doodle, "doodle"), (rng, "rng")):
        save_webp(resize_max(src, 1600), IMG / f"{name}.webp", 82)
        thumb(src, name, (0.5, 0.42))

    save_webp(jadwal, IMG / "jadwal.webp", 88)
    thumb(jadwal, "jadwal", (0.5, 0.5))

    # personal photos: full (lightbox) + 4:3 thumbnails (desk)
    save_webp(resize_max(beach, 1600), IMG / "beach.webp", 80)
    save_webp(resize_max(cathedral, 1400), IMG / "cathedral.webp", 80)
    save_webp(resize_max(cafe, 1400), IMG / "group-cafe.webp", 80)
    save_webp(resize_max(ice, 1400), IMG / "icecream.webp", 80)

    thumb(beach, "beach", (0.5, 0.42))
    thumb(cathedral, "cathedral", (0.27, 0.42))
    thumb(cafe, "group-cafe", (0.5, 0.5))
    thumb(ice, "icecream", (0.5, 0.5))

    # portrait crops for hero + about polaroids
    hero = beach.crop((2064, 650, 3264, 2150)).resize((800, 1000), Image.Resampling.LANCZOS)
    save_webp(hero, IMG / "portrait-beach.webp", 82)
    about = crop_ratio(cathedral, 1.0, (0.22, 0.42)).resize((860, 860), Image.Resampling.LANCZOS)
    save_webp(about, IMG / "portrait-about.webp", 82)


# ---------------------------------------------------------------- noise
def build_noise() -> None:
    print("• paper noise")
    npr = random.Random(7)
    size = 180
    im = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    px = im.load()
    for y in range(size):
        for x in range(size):
            r = npr.random()
            if r < 0.16:
                a = npr.randint(4, 20)
                px[x, y] = (60, 45, 30, a)
            elif r < 0.24:
                a = npr.randint(3, 14)
                px[x, y] = (255, 250, 235, a)
    im.save(IMG / "noise.png", optimize=True)


# ---------------------------------------------------------------- icons
def draw_logo(size: int, padding: int = 0, ruled: bool = True) -> Image.Image:
    """Paper card + inked monogram, rendered large then downsampled."""
    S = size * 4
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    r = int(S * 0.11)
    d.rounded_rectangle((2, 2, S - 3, S - 3), radius=r, fill=PAPER, outline=INK, width=max(3, S // 55))
    if ruled:
        step = S // 9
        for y in range(step, S, step):
            d.line((S * 0.12, y, S * 0.88, y), fill=(43, 43, 43, 22), width=max(1, S // 420))
    # highlight swipe
    d.rounded_rectangle(
        (S * 0.17, S * 0.68, S * 0.84, S * 0.75), radius=S // 40, fill=HIGHLIGHT + (255,)
    )
    # monogram
    f = font(FONT_INK, int(S * 0.58))
    text = "I"
    bbox = d.textbbox((0, 0), text, font=f)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    tx = (S - tw) / 2 - bbox[0]
    ty = S * 0.18 - bbox[1]
    d.text((tx, ty), text, font=f, fill=INK)
    # accent dot
    dot = S * 0.055
    cx, cy = tx + tw + dot * 0.15, ty + th * 0.94
    d.ellipse((cx, cy - dot, cx + dot * 2, cy + dot), fill=ACCENT)
    # little ink swash
    pts = []
    for i in range(41):
        t = i / 40
        x = S * 0.17 + t * S * 0.66
        y = S * 0.83 + math.sin(t * math.pi * 2.2) * S * 0.022
        pts.append((x, y))
    d.line(pts, fill=ACCENT, width=max(4, S // 90), joint="curve")

    # padding for maskable safe zone
    if padding:
        canvas = Image.new("RGBA", (S, S), PAPER + (255,))
        inner = S - padding * 2
        im = im.resize((inner, inner), Image.Resampling.LANCZOS)
        canvas.alpha_composite(im, (padding, padding))
        im = canvas
    return im.resize((size, size), Image.Resampling.LANCZOS)


def build_icons() -> None:
    print("• icons")
    draw_logo(512).save(ICONS / "icon-512.png", optimize=True)
    draw_logo(192).save(ICONS / "icon-192.png", optimize=True)
    draw_logo(180).save(ICONS / "apple-touch-icon.png", optimize=True)
    draw_logo(32, ruled=False).save(ICONS / "favicon-32.png", optimize=True)
    draw_logo(16, ruled=False).save(ICONS / "favicon-16.png", optimize=True)
    draw_logo(512, padding=68).save(ICONS / "maskable-512.png", optimize=True)


# ---------------------------------------------------------------- cursors
def _poly(d, pts, fill, outline=INK, width=2):
    d.polygon(pts, fill=fill, outline=outline, width=width)


def build_cursors() -> None:
    print("• cursors")
    S = 128  # supersample, save at 32

    # pencil, tip at top-left
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    u = S / 32
    _poly(d, [(2 * u, 2 * u), (34 * u, 15 * u), (15 * u, 34 * u)], (232, 195, 158))
    _poly(d, [(2 * u, 2 * u), (11 * u, 6.5 * u), (6.5 * u, 11 * u)], (54, 50, 45))
    _poly(d, [(15 * u, 34 * u), (34 * u, 15 * u), (56 * u, 37 * u), (37 * u, 56 * u)], (246, 196, 69))
    _poly(d, [(37 * u, 56 * u), (56 * u, 37 * u), (63 * u, 44 * u), (44 * u, 63 * u)], (176, 176, 176))
    _poly(d, [(44 * u, 63 * u), (63 * u, 44 * u), (70 * u, 51 * u), (51 * u, 70 * u)], (224, 122, 95))
    im = im.crop((0, 0, int(74 * u), int(74 * u))).resize((32, 32), Image.Resampling.LANCZOS)
    im.save(CURSORS / "pencil.png", optimize=True)

    # brush, tip at top-left, accent bristles
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    _poly(d, [(2 * u, 2 * u), (18 * u, 11 * u), (11 * u, 18 * u)], (194, 65, 12))
    _poly(d, [(9 * u, 9 * u), (24 * u, 3 * u), (30 * u, 9 * u), (15 * u, 15 * u)], (128, 85, 51))
    _poly(d, [(16 * u, 13 * u), (23 * u, 9 * u), (28 * u, 14 * u), (21 * u, 18 * u)], (190, 190, 190))
    _poly(d, [(20 * u, 17 * u), (28 * u, 13 * u), (34 * u, 19 * u), (26 * u, 23 * u)], (90, 62, 40))
    im = im.crop((0, 0, int(38 * u), int(38 * u))).resize((32, 32), Image.Resampling.LANCZOS)
    im.save(CURSORS / "brush.png", optimize=True)

    # ink dot for the doodle canvas
    S2 = 80
    im = Image.new("RGBA", (S2, S2), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.ellipse((2, 2, S2 - 3, S2 - 3), outline=(43, 43, 43, 255), width=3)
    d.ellipse((S2 / 2 - 4, S2 / 2 - 4, S2 / 2 + 4, S2 / 2 + 4), fill=ACCENT + (255,))
    im = im.resize((20, 20), Image.Resampling.LANCZOS)
    im.save(CURSORS / "ink.png", optimize=True)

    # eraser, tip at top-left
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    _poly(d, [(2 * u, 2 * u), (22 * u, 9 * u), (15 * u, 24 * u), (2 * u, 13 * u)], (240, 163, 176))
    _poly(d, [(2 * u, 13 * u), (15 * u, 24 * u), (13 * u, 29 * u), (2 * u, 20 * u)], (214, 122, 140))
    _poly(d, [(5 * u, 7 * u), (19 * u, 11 * u), (17 * u, 15 * u), (4 * u, 10 * u)], (255, 219, 226))
    im = im.crop((0, 0, int(32 * u), int(32 * u))).resize((32, 32), Image.Resampling.LANCZOS)
    im.save(CURSORS / "eraser.png", optimize=True)


# ---------------------------------------------------------------- paper stains
def build_stains() -> None:
    print("• ink stains")
    S = 200
    rng = random.Random(2027)

    def splatter(d, cx, cy, count, color):
        for _ in range(count):
            a = rng.uniform(0, math.tau)
            dist = rng.uniform(54, 82)
            r = rng.uniform(1.2, 3.6)
            x, y = cx + math.cos(a) * dist, cy + math.sin(a) * dist
            d.ellipse((x - r, y - r, x + r, y + r), fill=color)

    # coffee ring
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    cx = cy = S / 2
    for k in range(3):
        r = 52 + k * 9
        d.ellipse((cx - r, cy - r, cx + r, cy + r), outline=(112, 70, 38, 64 - k * 12), width=6 - k)
    for k in range(5):
        a = rng.uniform(0, math.tau)
        rr = 50 + rng.uniform(-12, 12)
        d.arc((cx - rr, cy - rr, cx + rr, cy + rr), math.degrees(a), math.degrees(a) + rng.uniform(30, 110),
              fill=(112, 70, 38, 55), width=3)
    splatter(d, cx, cy, 22, (112, 70, 38, 55))
    im = im.filter(ImageFilter.GaussianBlur(0.8))
    im.save(IMG / "stain-1.png", optimize=True)

    # ink blot
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    for k in range(7):
        a = rng.uniform(0, math.tau)
        dist = rng.uniform(0, 24)
        r = rng.uniform(16, 38)
        x, y = cx + math.cos(a) * dist, cy + math.sin(a) * dist
        d.ellipse((x - r, y - r, x + r, y + r), fill=(32, 32, 38, 46))
    splatter(d, cx, cy, 26, (32, 32, 38, 48))
    im = im.filter(ImageFilter.GaussianBlur(0.7))
    im.save(IMG / "stain-2.png", optimize=True)

    # keep stains tiny (< 5 KB each): 170px, adaptive 24 colours
    for name in ("stain-1.png", "stain-2.png"):
        img = Image.open(IMG / name).convert("RGBA").resize((170, 170), Image.Resampling.LANCZOS)
        img.quantize(colors=24, method=Image.Quantize.FASTOCTREE).save(IMG / name, "PNG", optimize=True)



# ---------------------------------------------------------------- responsive images
def build_responsive() -> None:
    print("• responsive images")
    hero = Image.open(IMG / "portrait-beach.webp").convert("RGB")
    for w in (400, 600):
        h = round(w * hero.height / hero.width)
        hero.resize((w, h), Image.Resampling.LANCZOS).save(
            IMG / f"portrait-beach-{w}.webp", "WEBP", quality=78, method=6
        )

    for name in ("mafia", "doodle", "food-gacha", "rng", "jadwal"):
        im = Image.open(IMG / f"{name}.webp").convert("RGB")
        w = 800
        h = round(w * im.height / im.width)
        im.resize((w, h), Image.Resampling.LANCZOS).save(
            IMG / f"{name}-800.webp", "WEBP", quality=80, method=6
        )

    og = Image.open(IMG / "og-image.jpg").convert("RGB").resize((800, 420), Image.Resampling.LANCZOS)
    og.save(IMG / "portfolio-cover.webp", "WEBP", quality=80, method=6)


# ---------------------------------------------------------------- open graph card
def _shadow_card(w: int, h: int, radius: int = 10) -> Image.Image:
    card = Image.new("RGBA", (w + 40, h + 40), (0, 0, 0, 0))
    sh = Image.new("RGBA", card.size, (0, 0, 0, 0))
    ds = ImageDraw.Draw(sh)
    ds.rounded_rectangle((20, 24, w + 20, h + 28), radius=radius, fill=(0, 0, 0, 90))
    sh = sh.filter(ImageFilter.GaussianBlur(14))
    card.alpha_composite(sh)
    return card


def _photo_card(photo: Image.Image, w: int, h: int, caption: str = "") -> Image.Image:
    pad = 12
    cap_h = 44 if caption else 0
    base = Image.new("RGBA", (w, h), (255, 255, 255, 255))
    d = ImageDraw.Draw(base)
    p = crop_ratio(photo, (w - pad * 2) / (h - pad * 2 - cap_h), (0.5, 0.4))
    p = p.resize((w - pad * 2, h - pad * 2 - cap_h), Image.Resampling.LANCZOS)
    if p.mode != "RGB":
        p = p.convert("RGB")
    base.paste(p, (pad, pad))
    d.rectangle((pad, pad, w - pad - 1, h - pad - cap_h - 1), outline=(0, 0, 0, 30), width=1)
    if caption:
        f = font(FONT_INK, 26)
        bbox = d.textbbox((0, 0), caption, font=f)
        d.text(((w - (bbox[2] - bbox[0])) / 2, h - cap_h + 4), caption, font=f, fill=INK_SOFT)
    d.rectangle((0, 0, w - 1, h - 1), outline=(214, 205, 185, 255), width=2)
    return base


def build_og() -> None:
    print("• open graph card")
    W, H = 1200, 630
    card = Image.new("RGB", (W, H), PAPER)
    d = ImageDraw.Draw(card)

    # paper texture: ruled lines + noise + vignette
    ruled = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    dr = ImageDraw.Draw(ruled)
    for y in range(40, H, 36):
        dr.line((0, y, W, y), fill=(43, 43, 43, 16), width=1)
    card = Image.alpha_composite(card.convert("RGBA"), ruled)
    noise = Image.open(IMG / "noise.png").convert("RGBA")
    tile = Image.new("RGBA", (W, H))
    for x in range(0, W, noise.width):
        for y in range(0, H, noise.height):
            tile.alpha_composite(noise, (x, y))
    card = Image.alpha_composite(card, tile)

    d = ImageDraw.Draw(card)
    # border
    d.rectangle((18, 18, W - 19, H - 19), outline=INK, width=3)
    d.line((34, 34, 34, H - 34), fill=ACCENT, width=8)

    # right: photo cards
    beach = Image.open(IMG / "portrait-beach.webp")
    mafia = open_src("foto-mafia.png")
    doodle = open_src("foto-doodle.png")

    def place(photo, w, h, angle, pos, caption=""):
        c = _photo_card(photo, w, h, caption)
        shadow = _shadow_card(w, h)
        layer = Image.new("RGBA", shadow.size, (0, 0, 0, 0))
        layer.alpha_composite(shadow)
        layer.alpha_composite(c, (20, 20))
        rot = layer.rotate(angle, expand=True, resample=Image.Resampling.BICUBIC)
        card.alpha_composite(rot, pos)

    place(doodle, 300, 210, -5, (640, 345), "")
    place(mafia, 300, 210, 7, (650, 50), "")
    place(beach, 290, 390, -3, (830, 150), "Irkham — 2026")

    d = ImageDraw.Draw(card)
    # left: label, name, tagline, chips, url
    f_label = font(FONT_SANS_B, 19)
    d.text((78, 88), "P O R T O F O L I O   ·   B U K U   S K E T S A", font=f_label, fill=ACCENT)

    f_name = font(FONT_INK, 88)
    d.text((72, 128), "Irkham", font=f_name, fill=INK)
    d.text((72, 208), "Daffa Fahrezi", font=f_name, fill=INK)

    # wavy underline
    pts = []
    for i in range(80):
        t = i / 79
        pts.append((78 + t * 500, 322 + math.sin(t * math.pi * 7) * 5))
    d.line(pts, fill=ACCENT, width=5)

    f_tag = font(FONT_SANS, 27)
    d.text((78, 356), "Siswa SMK yang menggambar web dengan", font=f_tag, fill=INK_SOFT)
    d.text((78, 392), "kode, desain, dan sedikit tinta.", font=f_tag, fill=INK_SOFT)

    # chips
    chips = ["HTML", "CSS", "JavaScript", "UI/UX", "Canvas"]
    x = 78
    f_chip = font(FONT_SANS_B, 18)
    for c in chips:
        bw = d.textlength(c, font=f_chip) + 26
        d.rounded_rectangle((x, 452, x + bw, 490), radius=8, fill=PAPER_DEEP, outline=INK, width=2)
        d.text((x + 13, 458), c, font=f_chip, fill=INK)
        x += bw + 10

    f_url = font(FONT_SANS_SB, 20)
    d.text((78, 548), "ikanbunterl.github.io/portofolioo", font=f_url, fill=ACCENT)

    # little stamp
    cx, cy, rr = 595, 548, 38
    d.ellipse((cx - rr, cy - rr, cx + rr, cy + rr), outline=ACCENT, width=3)
    d.ellipse((cx - rr + 7, cy - rr + 7, cx + rr - 7, cy + rr - 7), outline=ACCENT, width=1)
    f_st = font(FONT_SANS_B, 15)
    txt = "EST. 2026"
    tw = d.textlength(txt, font=f_st)
    d.text((cx - tw / 2, cy - 9), txt, font=f_st, fill=ACCENT)

    card.convert("RGB").save(IMG / "og-image.jpg", quality=90, optimize=True, progressive=True)
    card.convert("RGB").resize((600, 315), Image.Resampling.LANCZOS).save(IMG / "og-preview.jpg", quality=85)


if __name__ == "__main__":
    build_photos()
    build_noise()
    build_icons()
    build_cursors()
    build_stains()
    build_og()
    build_responsive()
    total = sum(p.stat().st_size for p in IMG.rglob("*") if p.is_file())
    print(f"done — img folder: {total/1024/1024:.2f} MB")
