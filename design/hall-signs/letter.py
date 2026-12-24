"""Letters the blank signs in the hall and town paintings (backlog 184).

Each word is drawn at SS times the picture's size, one letter at a time, each a hair off the last as a hand would leave
it. It's fitted to the board's four corners, so it runs with the wall, then laid down as cut stone, paint or gold leaf.
The board's own light and grain stay in the letters. Same input, same picture: nothing here is random between runs.
"""
import io
import math
import zlib
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

SS = 10
FONTS = Path('fonts')  # see README.md: where the typefaces come from


def font(name, size):
    files = sorted(p for p in (FONTS / name / 'files').glob('*latin-*normal.woff') if '-ext-' not in p.name)
    return ImageFont.truetype(str(files[-1]), size)


def smooth_noise(rng, h, w, cell):
    """Soft noise from -1 to 1 with features about `cell` pixels across."""
    gh, gw = max(2, int(h / cell) + 2), max(2, int(w / cell) + 2)
    g = Image.fromarray((rng.random((gh, gw)) * 255).astype('uint8')).resize((w, h), Image.BICUBIC)
    return np.asarray(g, float) / 127.5 - 1


def draw_word(word, face, rng, tracking=0.04, jitter=1.0, stretch=1.0):
    """The word on its own strip: cap height fills it top to bottom, each letter a touch off in size, height and lean."""
    size = 400
    f = font(face, size)
    x0, y0, x1, y1 = f.getbbox('H')
    cap, base = y1 - y0, y1
    pad = int(cap * 0.5)
    strip = Image.new('L', (int(size * 1.6 * len(word)) + 2 * pad, cap + 2 * pad), 0)
    x = pad
    for i, ch in enumerate(word):
        if ch == ' ':
            x += int(cap * 0.42)
            continue
        cell = Image.new('L', strip.size, 0)
        ImageDraw.Draw(cell).text((x, pad + cap - base), ch, font=f, fill=255)
        s = 1 + jitter * rng.uniform(-0.012, 0.012)
        lean = jitter * rng.uniform(-0.014, 0.014)
        dy = jitter * rng.uniform(-0.012, 0.012) * cap
        cx, cy = x + f.getlength(ch) / 2, pad + cap / 2
        a, b = math.cos(lean) / s, math.sin(lean) / s
        cell = cell.transform(cell.size, Image.AFFINE,
                              (a, b, cx - a * cx - b * (cy + dy), -b, a, cy + b * cx - a * (cy + dy)), Image.BICUBIC)
        strip = Image.fromarray(np.maximum(np.asarray(strip), np.asarray(cell)))
        nxt = word[i + 1] if i + 1 < len(word) else ''
        kern = f.getlength(ch + nxt) - f.getlength(nxt) if nxt.strip() else f.getlength(ch)
        x += int(kern + tracking * cap + jitter * rng.uniform(-0.008, 0.008) * cap)
    box = strip.getbbox()
    strip = strip.crop((box[0], pad, box[2], pad + cap + (0 if word.isupper() else int(cap * 0.32))))
    if stretch != 1:
        strip = strip.resize((int(strip.width * stretch), strip.height), Image.BICUBIC)
    return strip


def coeffs(src, dst):
    """The transform PIL wants: from output corners (dst) back to the strip's corners (src)."""
    m = []
    for (x, y), (u, v) in zip(dst, src):
        m += [[x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]]
    return np.linalg.solve(np.array(m, float), np.array([c for p in src for c in p], float))


def place(size, strip, quad, fill, room=0.9, at=(0.5, 0.5)):
    """The strip fitted inside the board `quad` (tl, tr, br, bl, in picture pixels) at `fill` of its height."""
    tl, tr, br, bl = [np.array(p, float) for p in quad]
    wide = (np.linalg.norm(tr - tl) + np.linalg.norm(br - bl)) / 2
    high = (np.linalg.norm(bl - tl) + np.linalg.norm(br - tr)) / 2
    w = fill * high * strip.width / strip.height / wide
    h = fill
    if w > room:
        h, w = h * room / w, room
        # a sign painter narrows the letters before shrinking them
        h = min(fill, h * 1.12)
    def on(u, v):
        return ((1 - v) * ((1 - u) * tl + u * tr) + v * ((1 - u) * bl + u * br)) * SS
    u0, v0 = at[0] - w / 2, at[1] - h / 2
    dst = [on(u0, v0), on(u0 + w, v0), on(u0 + w, v0 + h), on(u0, v0 + h)]
    src = [(0, 0), (strip.width, 0), (strip.width, strip.height), (0, strip.height)]
    big = (size[0] * SS, size[1] * SS)
    k = max(1, strip.height / (h * high * SS))
    if k > 1:  # shrink first, or the thin strokes break up
        strip = strip.resize((round(strip.width / k), round(strip.height / k)), Image.LANCZOS)
        src = [(0, 0), (strip.width, 0), (strip.width, strip.height), (0, strip.height)]
    return strip.transform(big, Image.PERSPECTIVE, coeffs(src, dst), Image.BICUBIC)


def shift(a, dx, dy):
    return np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8')).transform(
        (a.shape[1], a.shape[0]), Image.AFFINE, (1, 0, -dx, 0, 1, -dy), Image.BILINEAR), float) / 255


def down(a, soft):
    im = Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8'))
    if soft:
        im = im.filter(ImageFilter.GaussianBlur(soft * SS))
    return np.asarray(im.resize((a.shape[1] // SS, a.shape[0] // SS), Image.BOX), float) / 255


def rough(mask, rng, amount, cell):
    """A brush's edge: the outline wanders by about `amount` picture pixels."""
    h, w = mask.shape
    n = smooth_noise(rng, h, w, cell * SS)
    soft = np.asarray(Image.fromarray((mask * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(amount * SS)), float) / 255
    return np.clip((soft - 0.5 + n * 0.16) * 6 + 0.5, 0, 1)


def paint(img, quad, word, face, kind, ink, fill=0.6, seed=None, room=0.9, at=(0.5, 0.5), shade=None, shade_by=(0.6, 0.7),
          glow=None, tracking=0.04, stretch=1.0, wear=0.12, soft=0.32, edge=0.22, jitter=1.0, strength=0.94, bend=0):
    """Letters one board. `img` is a float array (h, w, 3); only the box round the board is touched."""
    rng = np.random.default_rng(zlib.crc32((seed or word).encode()))
    xs, ys = [p[0] for p in quad], [p[1] for p in quad]
    x0, y0 = int(min(xs)) - 4, int(min(ys)) - 4
    x1, y1 = int(max(xs)) + 5, int(max(ys)) + 5
    part = img[y0:y1, x0:x1].copy()
    h, w = part.shape[:2]
    q = [(x - x0, y - y0) for x, y in quad]
    m = np.asarray(place((w, h), draw_word(word, face, rng, tracking, jitter, stretch), q, fill, room, at), float) / 255
    if edge:
        m = rough(m, rng, edge, 1.6)
    if bend:  # an arched board: each column rides up by its place on the curve
        u = np.clip((np.arange(w * SS) / SS - min(p[0] for p in q)) / (max(p[0] for p in q) - min(p[0] for p in q)), 0, 1)
        rows = np.arange(h * SS)[:, None] + (bend * SS * (1 - (2 * u - 1) ** 2))[None, :]
        m = m[np.clip(rows, 0, h * SS - 1).astype(int), np.arange(w * SS)[None, :]]
    lum = part.mean(axis=2)
    inside = down(np.asarray(Image.fromarray((m * 255).astype('uint8')).filter(ImageFilter.MaxFilter(3)), float) / 255, 0) > 0.02
    level = np.median(lum[inside]) if inside.any() else lum.mean()
    light = np.clip(lum / max(level, 1), 0.55, 1.6)[..., None]
    thin = 1 - wear * (smooth_noise(rng, h, w, 2.2) * 0.6 + smooth_noise(rng, h, w, 7) * 0.4 + 0.6)
    lay = lambda a, colour, keep=0.8: part * (1 - a[..., None]) + np.clip(np.array(colour, float) * light ** keep, 0, 255) * a[..., None]
    if kind == 'cut':
        # Cut into stone, lit from the sky: shadow under the top edge, a lit lower lip, the bed a shade darker than the face.
        d = shade_by[1] * SS
        bed = down(m, soft)
        top = down(np.clip(m - shift(m, d * 0.45, d), 0, 1), soft * 0.8)
        lip = down(np.clip(m - shift(m, -d * 0.3, -d * 0.75), 0, 1), soft * 0.8)
        out = down(np.clip(shift(m, d * 0.2, d * 0.5) - m, 0, 1), soft)
        part = part * (1 - bed[..., None] * (1 - np.array(ink, float) / 255) * strength)
        part = part * (1 - 0.55 * top[..., None])
        part = part + (np.array(glow, float) - part) * (0.42 * lip + 0.34 * out)[..., None]
    else:
        if shade is not None:
            part = lay(down(shift(m, shade_by[0] * SS, shade_by[1] * SS), soft) * strength * thin, shade)
        a = down(m, soft) * strength * thin
        part = lay(a, ink)
        if glow is not None:  # gold leaf: the light runs along the upper left of each stroke, the lower right goes brown
            hi = down(np.clip(m - shift(m, 0.55 * SS, 0.6 * SS), 0, 1), soft * 0.7)
            lo = down(np.clip(m - shift(m, -0.5 * SS, -0.6 * SS), 0, 1), soft * 0.7)
            part = part + (np.array(glow, float) - part) * (0.6 * hi * thin)[..., None]
            part = part * (1 - 0.34 * lo[..., None])
    img[y0:y1, x0:x1] = part
    return img


def glass(img, quad, rails, warm=0.13):
    """The marquee's face, lit from behind: bright where the lamps are, amber toward the frame, with the letters' rails."""
    xs, ys = [p[0] for p in quad], [p[1] for p in quad]
    x0, y0, x1, y1 = int(min(xs)), int(min(ys)), int(max(xs) + 1), int(max(ys) + 1)
    h, w = y1 - y0, x1 - x0
    face = Image.new('L', (w * SS, h * SS), 0)
    ImageDraw.Draw(face).polygon([((x - x0) * SS, (y - y0) * SS) for x, y in quad], fill=255)
    inside = down(np.asarray(face, float) / 255, 0.2)[..., None]
    u = (np.arange(w) + 0.5) / w
    v = (np.arange(h) + 0.5) / h
    # three lamps along the box, then the fall-off toward its edges
    lamps = 0.7 + 0.3 * np.cos(2 * np.pi * 3 * (u - 0.5)) * 0.5
    fall = np.minimum(1, np.minimum(u, 1 - u) * w / (h * 0.55))[None, :] * np.minimum(1, np.minimum(v, 1 - v) * 3.2)[:, None]
    lit = np.clip(fall * lamps[None, :], 0, 1)[..., None]
    part = img[y0:y1, x0:x1]
    gain = (1 + warm * 0.75 * lit) * (1 - warm * np.array([0.35, 0.95, 2.1]) * (1 - lit))
    new = np.clip(part * gain, 0, 255)
    for r in rails:
        for off, colour, a in ((0, (104, 82, 54), 0.42), (1.0, (255, 246, 222), 0.3)):
            band = np.clip(0.75 - np.abs(np.arange(h) + 0.5 - (r + off - y0)), 0, 0.75)[:, None, None] / 0.75 * a
            new = new * (1 - band) + np.array(colour, float) * band
    img[y0:y1, x0:x1] = part * (1 - inside) + new * inside
    return img


def load(blob):
    return np.asarray(Image.open(io.BytesIO(blob)).convert('RGB'), float).copy()


def store(img, path, quality):
    Image.fromarray(np.clip(img + 0.5, 0, 255).astype('uint8')).save(path, 'WEBP', quality=quality, method=6)
