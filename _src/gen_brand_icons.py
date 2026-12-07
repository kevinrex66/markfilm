#!/usr/bin/env python3
"""Draw the Cinefold icon set (C-shaped film strip with sprocket holes).

Pure Pillow, 4x supersampled. Writes icons/{icon-1024,icon-512,icon-192,
icon-maskable-512,apple-touch-icon}.png in place.
"""
import math
import os

from PIL import Image, ImageDraw

BASE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(BASE)
ICONS = os.path.join(ROOT, 'icons')
BG = (11, 12, 16)
AMBER = (224, 180, 106)
SS = 4  # supersample


def draw_icon(size, scale=1.0):
    S = size * SS
    img = Image.new('RGB', (S, S), BG)
    d = ImageDraw.Draw(img)
    cx = cy = S / 2
    outer = S * 0.352 * scale
    inner = S * 0.234 * scale
    band = outer - inner
    # C arc: leave a gap on the right side
    d.arc([cx - outer, cy - outer, cx + outer, cy + outer],
          start=34, end=326, fill=AMBER, width=round(band))
    # sprocket holes on two lanes inside the strip
    hole_r = band * 0.12
    hole_t = band * 0.17
    for lane in (inner + band * 0.28, outer - band * 0.28):
        ang = 42.0
        while ang <= 318.0:
            a = math.radians(ang)
            x = cx + lane * math.cos(a)
            y = cy + lane * math.sin(a)
            # rectangle aligned tangentially
            tx, ty = -math.sin(a), math.cos(a)
            rx, ry = math.cos(a), math.sin(a)
            hw, hh = hole_t / 2, hole_r / 2
            pts = [(x + rx * hw + tx * hh, y + ry * hw + ty * hh),
                   (x - rx * hw + tx * hh, y - ry * hw + ty * hh),
                   (x - rx * hw - tx * hh, y - ry * hw - ty * hh),
                   (x + rx * hw - tx * hh, y + ry * hw - ty * hh)]
            d.polygon(pts, fill=BG)
            ang += 9.0
    return img.resize((size, size), Image.LANCZOS)


def main():
    os.makedirs(ICONS, exist_ok=True)
    for name, size, scale in (
        ('icon-1024.png', 1024, 1.0),
        ('icon-512.png', 512, 1.0),
        ('icon-192.png', 192, 1.0),
        ('icon-maskable-512.png', 512, 0.8),
        ('apple-touch-icon.png', 180, 0.9),
    ):
        draw_icon(size, scale).save(os.path.join(ICONS, name), 'PNG')
        print('wrote', name)


if __name__ == '__main__':
    main()
