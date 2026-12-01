#!/usr/bin/env python3
"""Generates the add-on icons.

Uses the colour world of the other d* tools (dAssistent, dTranslate):
a lilac-to-plum gradient tile with a white glyph and a sparkle on top.

Run from the repository root:

    python3 tools/make_icons.py
"""

from pathlib import Path

from PIL import Image, ImageDraw

SCALE = 8
SIZE = 64
GRADIENT_START = (0xBD, 0xA6, 0xD0)
GRADIENT_END = (0x75, 0x5F, 0x81)
WHITE = (255, 255, 255, 255)
TRANSPARENT = (0, 0, 0, 0)

OUT_DIR = Path(__file__).resolve().parent.parent / "icons"


def s(value: float) -> int:
    return round(value * SCALE)


def gradient(size: int) -> Image.Image:
    """Diagonal gradient from the light lilac to the dark plum corner."""
    image = Image.new("RGB", (size, size))
    pixels = image.load()
    span = 2 * (size - 1)

    for y in range(size):
        for x in range(size):
            t = (x + y) / span
            pixels[x, y] = tuple(
                round(start + (end - start) * t)
                for start, end in zip(GRADIENT_START, GRADIENT_END)
            )

    return image


def glyph(size: int) -> Image.Image:
    """White trash can with a sparkle, on a transparent layer."""
    layer = Image.new("RGBA", (size, size), TRANSPARENT)
    draw = ImageDraw.Draw(layer)

    # Trash can
    draw.rounded_rectangle((s(15), s(26), s(49), s(31)), radius=s(2.5), fill=WHITE)
    draw.rounded_rectangle((s(26), s(20), s(38), s(24)), radius=s(2), fill=WHITE)
    draw.rounded_rectangle((s(18), s(32), s(46), s(54)), radius=s(4), fill=WHITE)

    # Slots are punched out so the gradient shows through
    for x in (24, 32, 40):
        draw.rounded_rectangle(
            (s(x - 1.75), s(37), s(x + 1.75), s(49)),
            radius=s(1.75),
            fill=TRANSPARENT,
        )

    # Sparkle above the can
    cx, cy, r = s(32), s(12), s(6)
    inner = 0.24
    draw.polygon(
        [
            (cx, cy - r),
            (cx + inner * r, cy - inner * r),
            (cx + r, cy),
            (cx + inner * r, cy + inner * r),
            (cx, cy + r),
            (cx - inner * r, cy + inner * r),
            (cx - r, cy),
            (cx - inner * r, cy - inner * r),
        ],
        fill=WHITE,
    )

    return layer


def draw_icon(size: int) -> Image.Image:
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).rounded_rectangle(
        (s(1), s(1), s(63), s(63)), radius=s(14), fill=255
    )

    tile = gradient(size).convert("RGBA")
    tile.alpha_composite(glyph(size))
    tile.putalpha(mask)
    return tile


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    icon = draw_icon(SIZE * SCALE)

    for pixels in (32, 64):
        resized = icon.resize((pixels, pixels), Image.LANCZOS)
        resized.save(OUT_DIR / f"trash-{pixels}.png", optimize=True)
        print(f"icons/trash-{pixels}.png")


if __name__ == "__main__":
    main()
