/**
 * What the finishes' and the flashes' derive scripts share: a master scaled to the copy's size and trimmed to its alpha,
 * and a row of such parts packed into one content-hashed WebP. Pure plumbing; each script decides what goes in a pack.
 */
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { apart, cleanBody, inside, type Bend, type Named } from './body-layers';
import { evenGrey } from './skin-tone';

/** The copy's size as a share of the masters': 720 / 1920. */
export const FINISH_SCALE = 0.375;
export const FINISH_SIZE: [number, number] = [720, 432];
const QUALITY = 80;
/** Space between layers in a pack, so the encoder never smears one into the next. */
const GUTTER = 2;
export type Pt = [number, number];
export interface Rect { x: number; y: number; w: number; h: number }
export interface Layer { file: string; src: Rect; at: Pt }
/** A decoded image: straight RGBA bytes. */
export interface Pixels { data: Buffer; w: number; h: number }
export interface Part { pixels: Pixels; at: Pt }

/** The pixels' opaque area (alpha above zero); null when nothing is. */
export function alphaBox(p: Pixels): Rect | null {
  let x0 = p.w, y0 = p.h, x1 = -1, y1 = -1;
  for (let y = 0; y < p.h; y++) {
    for (let x = 0; x < p.w; x++) {
      if (p.data[(y * p.w + x) * 4 + 3]! > 0) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
  }
  return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

/** A loader and packer over a masters folder `root` and an output folder `out`; `sizes` collects each file written. */
export async function rasterTools(root: string, out: string) {
  const { default: sharp } = await import('sharp');
  const sizes = new Map<string, number>();

  /** A whole master at the copy's size, its arms bent apart or its colours changed first when the drawing asks for it. */
  const whole = async (file: string, bend?: Bend, repaint?: (master: Pixels) => Pixels): Promise<Pixels> => {
    let art = sharp(join(root, file)).ensureAlpha();
    if (bend || repaint) {
      const { data, info } = await art.raw().toBuffer({ resolveWithObject: true });
      const master = { data, w: info.width, h: info.height }, bent = repaint ? repaint(master) : apart(master, bend!);
      art = sharp(bent.data, { raw: { width: bent.w, height: bent.h, channels: 4 } });
    }
    const { data, info } = await art.resize(FINISH_SIZE[0], FINISH_SIZE[1], { fit: 'fill' }).raw().toBuffer({ resolveWithObject: true });
    return { data, w: info.width, h: info.height };
  };

  /** A layer cut to its alpha (and its offset recorded) when `trim`. */
  const cut = async (full: Pixels, trim: boolean): Promise<Part> => {
    const { data } = full;
    const box = trim ? alphaBox(full) ?? { x: 0, y: 0, w: 1, h: 1 } : { x: 0, y: 0, w: full.w, h: full.h };
    const part = await sharp(data, { raw: { width: full.w, height: full.h, channels: 4 } }).extract({ left: box.x, top: box.y, width: box.w, height: box.h }).raw().toBuffer();
    return { pixels: { data: part, w: box.w, h: box.h }, at: [box.x, box.y] };
  };
  const load = async (file: string, trim: boolean, repaint?: (master: Pixels) => Pixels): Promise<Part> => cut(await whole(file, undefined, repaint), trim);

  /** Lays the parts in a row, writes the file named for its content, and gives each part's layer. */
  const pack = async (part: string, parts: Part[]): Promise<Layer[]> => {
    const width = parts.reduce((n, p) => n + p.pixels.w + GUTTER, -GUTTER);
    const height = Math.max(...parts.map((p) => p.pixels.h));
    let x = 0;
    const rects = parts.map((p) => { const r = { x, y: 0, w: p.pixels.w, h: p.pixels.h }; x += p.pixels.w + GUTTER; return r; });
    const buf = await sharp({ create: { width, height, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
      .composite(parts.map((p, i) => ({ input: p.pixels.data, raw: { width: p.pixels.w, height: p.pixels.h, channels: 4 as const }, left: rects[i]!.x, top: 0 })))
      .webp({ quality: QUALITY, alphaQuality: QUALITY }).toBuffer();
    const file = `${part}.${createHash('sha256').update(buf).digest('hex').slice(0, 8)}.webp`;
    writeFileSync(join(out, file), buf);
    sizes.set(file, buf.length);
    return parts.map((p, i) => ({ file, src: rects[i]!, at: p.at }));
  };

  return { load, whole, cut, pack, sizes };
}

export const BUILDS = ['light', 'heavy', 'giant', 'lean', 'strong'] as const;
export type Build = typeof BUILDS[number];
export interface HeadPlace { chin: Pt; crown: Pt; rotate: number; shade: number; light: 'left' | 'right' }
export interface ManifestBuild { ink: string; skin?: string; trunks?: string; over?: string; overSkin?: string; overTrunks?: string; tone?: 'a' | 'b'; head: HeadPlace; /** Arms drawn on one line, bent apart. */ bend?: Bend; /** The part of this body that goes over both bodies: a polygon in the master's pixels. */ front?: Pt[]; named?: Named }
export const scaled = ([x, y]: Pt): Pt => [Math.round(x * FINISH_SCALE), Math.round(y * FINISH_SCALE)];

/** One fighter's builds as packed figures (a file per figure-build named `<part>-<build>`), with each head's chin and crown at the copy's scale. */
export async function packBuilds(tools: Awaited<ReturnType<typeof rasterTools>>, part: string, builds: Partial<Record<Build, ManifestBuild>>): Promise<Partial<Record<Build, unknown>>> {
  const out: Partial<Record<Build, unknown>> = {};
  for (const build of BUILDS) {
    const b = builds[build];
    if (!b) continue;
    const onCopy = ([x, y]: Pt): Pt => [x * FINISH_SCALE, y * FINISH_SCALE];
    const given = (['ink', 'skin', 'trunks', 'over', 'overSkin', 'overTrunks'] as const).filter((k) => b[k]);
    const full = Object.fromEntries(await Promise.all(given.map(async (k) => [k, await tools.whole(b[k]!, k === 'trunks' ? undefined : b.bend)] as const))) as Partial<Record<typeof given[number] | 'front' | 'frontSkin', Pixels>>;
    if (full.ink && full.skin) cleanBody(full.ink, full.skin, full.trunks, { cloth: b.named?.cloth?.map(onCopy), stray: b.named?.stray?.map(onCopy), flesh: b.named?.flesh?.map(onCopy) });
    if (b.front && full.ink && full.skin) {
      const shape = b.front.map(onCopy);
      full.front = inside(full.ink, shape);
      full.frontSkin = inside(full.skin, shape);
    }
    evenGrey([full.skin, full.overSkin, full.frontSkin].filter((p) => p !== undefined));
    const names = (['ink', 'skin', 'trunks', 'over', 'overSkin', 'overTrunks', 'front', 'frontSkin'] as const).filter((k) => full[k]);
    const layers = await tools.pack(`${part}-${build}`, await Promise.all(names.map((k) => tools.cut(full[k]!, true))));
    out[build] = {
      ...Object.fromEntries(names.map((k, i) => [k, layers[i]])),
      ...(b.tone ? { tone: b.tone } : {}),
      head: { chin: scaled(b.head.chin), crown: scaled(b.head.crown), rotate: b.head.rotate, shade: b.head.shade, light: b.head.light },
    };
  }
  return out;
}
