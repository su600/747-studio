#!/usr/bin/env python3
"""Draw original navy-and-gold, four-engine 747 icons with Pillow.

Run: python3 tools/generate_icons.py
The only dependency is Pillow. Outputs are written next to this script.
"""
from pathlib import Path
import math
from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).resolve().parent
OUT = HERE.parent / "icons"
OUT.mkdir(exist_ok=True)
SIZE = 512
SCALE = 4  # supersampling for smooth edges


def pt(x, y):
    return (round(x * SCALE), round(y * SCALE))


def box(x0, y0, x1, y1):
    return (*pt(x0, y0), *pt(x1, y1))


def cubic(a, b, c, d, steps=20):
    points = []
    for i in range(steps + 1):
        t = i / steps
        u = 1 - t
        points.append((u**3*a[0] + 3*u*u*t*b[0] + 3*u*t*t*c[0] + t**3*d[0],
                       u**3*a[1] + 3*u*u*t*b[1] + 3*u*t*t*c[1] + t**3*d[1]))
    return points


def poly(draw, points, fill):
    draw.polygon([pt(x, y) for x, y in points], fill=fill)


def make_background():
    # Full-bleed background: no transparent corners on any platform.
    image = Image.new("RGB", (SIZE, SIZE))
    pixels = image.load()
    for y in range(SIZE):
        for x in range(SIZE):
            glow = max(0.0, 1.0 - math.hypot((x-210)/390, (y-150)/390))
            pixels[x, y] = (round(5 + 6*glow), round(15 + 18*glow), round(34 + 28*glow))
    return image.convert("RGBA").resize((SIZE*SCALE, SIZE*SCALE), Image.Resampling.BICUBIC)


def make_emblem():
    layer = Image.new("RGBA", (SIZE*SCALE, SIZE*SCALE))
    d = ImageDraw.Draw(layer)
    gold = (228, 185, 90, 255)
    gold_light = (255, 220, 137, 255)
    gold_dark = (174, 124, 48, 255)
    ink = (10, 28, 51, 255)

    # Fine, restrained circular insignia.
    d.ellipse(box(47, 47, 465, 465), outline=(189, 145, 66, 210), width=2*SCALE)
    d.ellipse(box(55, 55, 457, 457), outline=(169, 127, 57, 75), width=SCALE)
    for x in (94, 418):
        d.ellipse(box(x-2, 255, x+2, 259), fill=gold)

    # The characteristic swept wing and horizontal tail, viewed from above.
    poly(d, [(246, 191), (216, 207), (66, 298), (66, 317), (81, 321),
             (224, 273), (245, 283), (267, 283), (288, 273), (431, 321),
             (446, 317), (446, 298), (296, 207), (266, 191)], gold)
    poly(d, [(216, 207), (66, 298), (66, 305), (223, 237)], gold_light)
    poly(d, [(296, 207), (446, 298), (446, 305), (289, 237)], gold_dark)
    poly(d, [(245, 329), (184, 369), (184, 381), (245, 363),
             (267, 363), (328, 381), (328, 369), (267, 329)], gold)

    # Four distinct underslung engine nacelles, two per wing.
    for x, y in ((110, 291), (164, 265), (348, 265), (402, 291)):
        d.rounded_rectangle(box(x-9, y, x+9, y+45), radius=8*SCALE, fill=gold_dark)
        d.rounded_rectangle(box(x-7, y+2, x+7, y+38), radius=7*SCALE, fill=gold_light)
        d.rounded_rectangle(box(x-6, y+2, x+6, y+12), radius=5*SCALE, fill=ink)

    # Long fuselage, with the 747's raised forward upper deck and cockpit.
    fuselage = []
    fuselage += cubic((256, 79), (241, 79), (232, 108), (232, 145))
    fuselage += cubic((232, 145), (231, 210), (236, 305), (242, 354))[1:]
    fuselage += cubic((242, 354), (245, 381), (249, 392), (256, 395))[1:]
    fuselage += cubic((256, 395), (263, 392), (267, 381), (270, 354))[1:]
    fuselage += cubic((270, 354), (276, 305), (281, 210), (280, 145))[1:]
    fuselage += cubic((280, 145), (280, 108), (271, 79), (256, 79))[1:]
    poly(d, fuselage, gold)
    poly(d, [(256, 82), (248, 93), (242, 123), (243, 203), (247, 224),
             (256, 231), (265, 224), (269, 203), (270, 123), (264, 93)], gold_light)
    poly(d, [(246, 120), (254, 117), (254, 126), (245, 128)], ink)
    poly(d, [(258, 117), (266, 120), (267, 128), (258, 126)], ink)
    poly(d, [(252, 240), (256, 246), (260, 240), (259, 352), (256, 367), (253, 352)],
         (255, 227, 155, 110))

    font_path = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
    try:
        font = ImageFont.truetype(font_path, 31*SCALE)
    except OSError:
        # Pillow bundles a scalable default font on recent versions.
        font = ImageFont.load_default(size=31*SCALE)
    d.text(pt(256, 423), "747", font=font, anchor="mm", fill=gold_light,
           stroke_width=0, spacing=0)
    return layer


def render(size, maskable=False):
    image = make_background()
    emblem = make_emblem()
    if maskable:
        # The entire insignia fits inside the central 80%-diameter safe circle.
        side = round(SIZE*SCALE*0.85)
        emblem = emblem.resize((side, side), Image.Resampling.LANCZOS)
        offset = (SIZE*SCALE-side)//2
        image.alpha_composite(emblem, (offset, offset))
    else:
        image.alpha_composite(emblem)
    return image.convert("RGB").resize((size, size), Image.Resampling.LANCZOS)


if __name__ == "__main__":
    for size in (180, 192, 512):
        render(size).save(OUT / f"icon-{size}.png", optimize=True)
    render(512, maskable=True).save(OUT / "icon-512-maskable.png", optimize=True)
    print(f"Icons written to {OUT}")
