#!/usr/bin/env python3
"""Generates the add-on icons.

The icons are simple flat shapes, so they are drawn at 8x and downscaled with
Lanczos for smooth edges. Run from the repository root:

    python3 tools/make_icons.py
"""

from pathlib import Path

from PIL import Image, ImageDraw

SCALE = 8
SIZE = 64
BLUE = (10, 132, 255, 255)
WHITE = (255, 255, 255, 255)

OUT_DIR = Path(__file__).resolve().parent.parent / "icons"


def s(value: float) -> int:
    return round(value * SCALE)


def draw_icon() -> Image.Image:
    size = SIZE * SCALE
    image = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)

    # Rounded blue tile
    draw.rounded_rectangle(
        (s(1), s(1), s(63), s(63)),
        radius=s(14),
        fill=BLUE,
    )

    # Lid
    draw.rounded_rectangle(
        (s(15), s(22), s(49), s(27)),
        radius=s(2.5),
        fill=WHITE,
    )
    # Handle
    draw.rounded_rectangle(
        (s(26), s(17), s(38), s(21)),
        radius=s(2),
        fill=WHITE,
    )

    # Body
    draw.rounded_rectangle(
        (s(18), s(28), s(46), s(51)),
        radius=s(4),
        fill=WHITE,
    )

    # Slots punched out of the body
    for x in (24, 32, 40):
        draw.rounded_rectangle(
            (s(x - 1.75), s(33), s(x + 1.75), s(46)),
            radius=s(1.75),
            fill=BLUE,
        )

    # Sparkle, top right
    cx, cy, r = s(50), s(11), s(7.5)
    inner = 0.24
    points = [
        (cx, cy - r),
        (cx + inner * r, cy - inner * r),
        (cx + r, cy),
        (cx + inner * r, cy + inner * r),
        (cx, cy + r),
        (cx - inner * r, cy + inner * r),
        (cx - r, cy),
        (cx - inner * r, cy - inner * r),
    ]
    draw.polygon(points, fill=WHITE)

    return image


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    icon = draw_icon()

    for pixels in (32, 64):
        resized = icon.resize((pixels, pixels), Image.LANCZOS)
        resized.save(OUT_DIR / f"trash-{pixels}.png", optimize=True)
        print(f"icons/trash-{pixels}.png")


if __name__ == "__main__":
    main()
