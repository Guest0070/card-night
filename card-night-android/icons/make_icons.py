"""Writes the launcher PNGs into the Android project. Needs Pillow."""
from pathlib import Path
from PIL import Image, ImageDraw

here = Path(__file__).resolve().parent
res = here.parent / "src-tauri/gen/android/app/src/main/res"
icon = Image.open(here / "icon-1024.png").convert("RGBA")
art = Image.open(here / "foreground-1024.png").convert("RGBA")
# A little smaller, so every part stays inside the 66dp safe circle.
fore = Image.new("RGBA", (1024, 1024))
small = art.resize((942, 942), Image.LANCZOS)
fore.paste(small, (41, 41))


def cut(shape):
    mask = Image.new("L", (2048, 2048))
    draw = ImageDraw.Draw(mask)
    if shape == "circle":
        draw.ellipse((0, 0, 2047, 2047), fill=255)
    else:
        draw.rounded_rectangle((0, 0, 2047, 2047), 380, fill=255)
    out = icon.copy()
    out.putalpha(mask.resize((1024, 1024), Image.LANCZOS))
    return out


# One size (xxxhdpi); Android scales it down for other screens.
folder = res / "mipmap-xxxhdpi"
folder.mkdir(parents=True, exist_ok=True)
for file, image, size in (
    ("ic_launcher", cut("square"), 192),
    ("ic_launcher_round", cut("circle"), 192),
    ("ic_launcher_foreground", fore, 432),
):
    image.resize((size, size), Image.LANCZOS).save(folder / f"{file}.png", optimize=True)
icon.resize((128, 128), Image.LANCZOS).save(here / "window.png", optimize=True)
