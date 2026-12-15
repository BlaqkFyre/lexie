"""Draw Lexie's app icons (PNG) to match icons/favicon.svg.

Run from the repo root:  python -I tools/make_icons.py
Needs Pillow. Writes icons/icon-192.png, icon-512.png, icon-maskable-512.png,
apple-touch-icon.png. The shapes use the same 64-unit coordinates as favicon.svg:
a round parchment badge with a brown rim and a red serif lambda.
"""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'icons'
SS = 4  # supersampling for smooth edges

PARCHMENT_LIGHT = (0xfb, 0xf0, 0xd9)
PARCHMENT_DARK = (0xea, 0xd1, 0xa2)
RIM = (0x8a, 0x5a, 0x24)
INK = (0xa3, 0x27, 0x1c)


def mix(a, b, t):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))


def cubic(p0, p1, p2, p3, n=24):
    pts = []
    for i in range(n + 1):
        t = i / n
        u = 1 - t
        pts.append(tuple(u**3 * p0[k] + 3 * u * u * t * p1[k] + 3 * u * t * t * p2[k] + t**3 * p3[k] for k in range(2)))
    return pts


def band(points, width):
    """Outline of a thick stroke along points (flat ends), as one smooth polygon."""
    import math
    left, right = [], []
    n = len(points)
    for i, (x, y) in enumerate(points):
        a = points[max(i - 1, 0)]
        b = points[min(i + 1, n - 1)]
        dx, dy = b[0] - a[0], b[1] - a[1]
        L = math.hypot(dx, dy) or 1
        nx, ny = -dy / L * width / 2, dx / L * width / 2
        left.append((x + nx, y + ny))
        right.append((x - nx, y - ny))
    return left + right[::-1]


def badge(size):
    """The round badge on a transparent square of `size` pixels."""
    big = size * SS
    s = big / 64  # 64-unit drawing space, like the SVG
    img = Image.new('RGBA', (big, big), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    P = lambda x, y: (x * s, y * s)

    # Parchment with a soft radial shading (light near the upper left), drawn as shrinking circles.
    cx, cy, r = 32, 32, 29.5
    fx, fy = 32 - 0.1 * 64 * 0.7, 32 - 0.15 * 64 * 0.7  # focus near (40%, 35%) of the box
    steps = 60
    for i in range(steps):
        t = i / steps
        rr = r * (1 - t)
        ox, oy = cx + (fx - cx) * t, cy + (fy - cy) * t
        col = mix(PARCHMENT_DARK, PARCHMENT_LIGHT, t ** 0.8)
        d.ellipse([*P(ox - rr, oy - rr), *P(ox + rr, oy + rr)], fill=col + (255,))

    # Rim and faint inner ring
    d.ellipse([*P(cx - r, cy - r), *P(cx + r, cy + r)], outline=RIM + (255,), width=round(3 * s))
    ring = Image.new('RGBA', (big, big), (0, 0, 0, 0))
    rd = ImageDraw.Draw(ring)
    rd.ellipse([*P(cx - 25, cy - 25), *P(cx + 25, cy + 25)], outline=RIM + (round(255 * .28),), width=round(1.2 * s))
    img = Image.alpha_composite(img, ring)
    d = ImageDraw.Draw(img)

    # The lambda: thick main stroke with a curled top, thin leg, two foot serifs.
    main = cubic((20.8, 19.2), (23.6, 15.6), (27.4, 15.8), (29.2, 19.6), 40)
    main += [(29.2 + (42.8 - 29.2) * t / 20, 19.6 + (45.2 - 19.6) * t / 20) for t in range(1, 21)]
    d.polygon([P(*p) for p in band(main, 5.4)], fill=INK + (255,))
    d.line([P(33.2, 30.8), P(22.6, 45.6)], fill=INK + (255,), width=round(2.4 * s))
    w = 1.9
    for x0, x1 in ((38.6, 47.6), (19.2, 26)):
        d.line([P(x0, 46.2), P(x1, 46.2)], fill=INK + (255,), width=round(w * s))
        for x in (x0, x1):  # round caps
            d.ellipse([*P(x - w / 2, 46.2 - w / 2), *P(x + w / 2, 46.2 + w / 2)], fill=INK + (255,))

    return img.resize((size, size), Image.LANCZOS)


def on_square(size, badge_share, bg):
    """The badge centred on a filled square (for maskable and Apple icons, which can't be transparent)."""
    sq = Image.new('RGBA', (size, size), bg + (255,))
    b = badge(round(size * badge_share))
    off = (size - b.width) // 2
    sq.alpha_composite(b, (off, off))
    return sq


def main():
    OUT.mkdir(exist_ok=True)
    badge(512).save(OUT / 'icon-512.png', optimize=True)
    badge(192).save(OUT / 'icon-192.png', optimize=True)
    # Maskable: the system may crop to a circle or squircle, so keep the badge inside the safe zone (80%).
    on_square(512, 0.78, PARCHMENT_DARK).save(OUT / 'icon-maskable-512.png', optimize=True)
    on_square(180, 0.86, PARCHMENT_DARK).convert('RGB').save(OUT / 'apple-touch-icon.png', optimize=True)
    for f in ('icon-512.png', 'icon-192.png', 'icon-maskable-512.png', 'apple-touch-icon.png'):
        print(f, (OUT / f).stat().st_size, 'bytes')


if __name__ == '__main__':
    main()
