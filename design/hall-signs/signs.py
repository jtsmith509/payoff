"""Every sign in the hall and town paintings, and where its board stands. Run from the repository's root:

    python3 design/hall-signs/signs.py FONTS_FOLDER

It reads the blank paintings out of git, so running it twice doesn't letter a board twice.
"""
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import letter
from letter import glass, load, paint, store

BLANK = '4bc03308124c86e0d3a59badfee61079e59ed751'  # the last commit with the boards left blank
SCENES, STREETS = 'packages/web/art/scenes/', 'packages/web/art/streets/'
RED, NAVY, CREAM = (150, 38, 30), (36, 42, 62), (232, 218, 188)


def box(x0, y0, x1, y1):
    return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]


def blade(img, x0, y0, x1, y1, **how):
    """ARENA down an upright sign, a letter to a row."""
    step = (y1 - y0) / 5
    for i, ch in enumerate('ARENA'):
        paint(img, box(x0, y0 + i * step, x1, y0 + (i + 1) * step), ch, 'fjalla-one', 'paint', seed=f'blade{i}', fill=0.74, soft=0.35, wear=0.05, **how)


# Each hall's own hand. The town pictures use the same ones, so a hall is the same building in both.
def armory(img, quad, **how):
    paint(img, quad, 'ARMORY', 'cinzel', 'cut', edge=0.1, wear=0, tracking=0.2, **how)


def arena(img, quad):
    paint(img, quad, 'SPORTS ARENA', 'libre-franklin', 'paint', RED, fill=0.56, tracking=0.05, shade=(40, 46, 66), shade_by=(0.55, 0.6))


def skating(img, top, bottom):
    paint(img, top, 'Skating', 'oleo-script', 'paint', RED, fill=0.86, at=(0.5, 0.53), tracking=0.02, edge=0.12, stretch=1.12)
    paint(img, bottom, 'SUN 2 PM', 'fjalla-one', 'paint', NAVY, fill=0.6, tracking=0.09, wear=0.16)


def legion(img, quad):
    paint(img, quad, 'LEGION HALL', 'libre-caslon-text', 'paint', (206, 160, 74), fill=0.6, tracking=0.07, glow=(255, 232, 166),
          shade=(8, 12, 26), shade_by=(0.5, 0.6), wear=0.06, edge=0.12)


def grange(img, quad, fill=0.56):
    paint(img, quad, 'GRANGE', 'vollkorn-sc', 'paint', CREAM, fill=fill, tracking=0.06, shade=(62, 18, 16), shade_by=(0.6, 0.7), wear=0.2)


def halls():
    yield 'bld-millbrook-armory', lambda i: armory(i, [(603, 106.5), (762.5, 117), (762.5, 137), (603, 128)], ink=(150, 140, 128),
                                                   fill=0.72, glow=(236, 232, 222), shade_by=(0.6, 0.95), soft=0.25)
    yield 'bld-fairview-arena', lambda i: (arena(i, box(435, 83.5, 579.5, 106)),
                                           skating(i, box(666.5, 125, 753, 136.6), box(666.5, 138.4, 753, 152.4)))
    yield 'bld-cedar-falls-legion', lambda i: legion(i, box(362, 99, 501.5, 120))
    yield 'bld-lone-pine-grange', lambda i: grange(i, box(238, 72.5, 323, 95.5))
    # Memorial Hall's bill changes, so the page hangs those letters. The rails, the lit glass and the upright sign are painted.
    lit = dict(ink=(246, 206, 122), glow=(255, 242, 200), shade=(120, 66, 24), shade_by=(0.35, 0.45), stretch=1.25)
    for name in ('harbor-venue', 'harbor-venue-snow'):
        yield name, lambda i: (glass(i, box(188.8, 155.2, 440.7, 193.2), (156.8, 174.2, 191.6)), blade(i, 406.3, 49.5, 438.2, 131.5, **lit))
    yield 'marquee-close', lambda i: glass(i, box(12, 33, 588, 135), (44.5, 82, 86.5, 126.5), warm=0.1)


def towns():
    def quinlan(i):
        green = (38, 58, 52)
        paint(i, [(264, 202), (374, 202), (374, 228), (264, 228.5)], 'SHIP', 'libre-caslon-text', 'paint', green, fill=0.72, tracking=0.12, wear=0.2, at=(0.5, 0.6))
        paint(i, [(264, 228), (374, 227.5), (374, 253), (264, 254.5)], 'CHANDLER', 'libre-caslon-text', 'paint', green, fill=0.62, tracking=0.05, wear=0.2, at=(0.5, 0.45), room=0.92)
        paint(i, box(377.5, 314.5, 426.5, 338.5), 'CAFE', 'lilita-one', 'paint', RED, fill=0.56, tracking=0.1, wear=0.2)
        paint(i, [(580.5, 317.7), (762.7, 315.9), (762.7, 346.4), (580.5, 348.6)], 'WRESTLING', 'fjalla-one', 'paint', (34, 30, 34), fill=0.68,
              tracking=0.2, wear=0.08, jitter=1.3, shade=(150, 120, 80), shade_by=(0.5, 0.5))
        blade(i, 736.5, 237, 760.5, 301, ink=(214, 170, 88), glow=(250, 224, 160), stretch=1.2)

    def millbrook(i):
        paint(i, [(394, 187), (476, 184), (476, 208), (394, 211)], 'SHOE', 'bowlby-one', 'paint', (44, 48, 66), fill=0.6, tracking=0.1, wear=0.22, at=(0.5, 0.62))
        paint(i, [(394, 210), (476, 207), (476, 232), (394, 235)], 'REPAIR', 'bowlby-one', 'paint', (44, 48, 66), fill=0.5, tracking=0.06, wear=0.22, at=(0.5, 0.44))
        armory(i, [(1381, 276.8), (1476.4, 280), (1476.4, 296.4), (1381, 293.6)], ink=(146, 136, 126), fill=0.76, glow=(226, 222, 214), shade_by=(0.5, 0.8), soft=0.22)

    def fairview(i):
        paint(i, [(693, 344), (786, 353), (786, 371), (693, 362)], 'FAIR', 'vollkorn-sc', 'paint', RED, fill=0.78, tracking=0.3, wear=0.14, bend=5)
        arena(i, box(1600, 317.8, 1794.8, 350))
        skating(i, box(1911, 373, 2036, 390), box(1911, 392.5, 2036, 414))

    yield 'port-quinlan', quinlan
    yield 'millbrook', millbrook
    yield 'fairview', fairview
    yield 'cedar-falls', lambda i: legion(i, box(566, 301, 713.5, 322.5))
    yield 'lone-pine', lambda i: grange(i, box(514, 272.7, 617.7, 300), 0.48)


if __name__ == '__main__':
    letter.FONTS = Path(sys.argv[1])
    for folder, jobs, quality in ((SCENES, halls(), 87), (STREETS, towns(), 87)):
        for name, job in jobs:
            path = f'{folder}{name}.webp'
            img = load(subprocess.run(['git', 'show', f'{BLANK}:{path}'], check=True, capture_output=True).stdout)
            job(img)
            store(img, path, quality)
            print(path)
