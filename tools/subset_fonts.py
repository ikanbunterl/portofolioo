"""Subset the self-hosted handwriting fonts to the glyphs actually used by
the UI (ID/EN text, punctuation and arrows). Run after tools/fetch_fonts.py.

User-generated guestbook/form text outside this set falls back to system
fonts by design. Fonts are OFL 1.1 (license kept in assets/fonts/OFL.txt).
"""
from pathlib import Path
from fontTools import subset

ROOT = Path(__file__).resolve().parent.parent
FONTS = ROOT / "assets" / "fonts"
SOURCES = ("index.html", "data.js", "script.js", "offline.html")

chars = set()
for name in SOURCES:
    chars.update((ROOT / name).read_text(encoding="utf-8"))
chars.update(chr(i) for i in range(0x20, 0x7F))
UNICODES = sorted({ord(c) for c in chars if c not in "\n\r\t"})


def main() -> None:
    # Keep a copy outside the project so it is never deployed.
    backup = ROOT.parent / "_font-backup"
    backup.mkdir(exist_ok=True)
    print(f"subsetting to {len(UNICODES)} characters")
    for src in sorted(FONTS.glob("*.woff2")):
        original = src.read_bytes()
        (backup / src.name).write_bytes(original)
        out = FONTS / f"{src.stem}.subset.woff2"
        options = subset.Options()
        options.flavor = "woff2"
        options.layout_features = ["*"]
        options.notdef_outline = True
        options.recalc_bounds = True
        font = subset.load_font(str(src), options)
        subsetter = subset.Subsetter(options=options)
        subsetter.populate(unicodes=UNICODES)
        subsetter.subset(font)
        subset.save_font(font, str(out), options)
        font.close()
        out.replace(src)
        print(f"{src.name:24s} {len(original)/1024:6.1f} KB -> {src.stat().st_size/1024:5.1f} KB")


if __name__ == "__main__":
    main()
