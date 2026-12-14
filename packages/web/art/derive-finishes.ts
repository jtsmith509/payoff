/**
 * The painted finishes' copies (BACKLOG 76, finishes): from the masters in `finishes/manifest.json`, trimmed, packed,
 * content-hashed WebP files at 720 × 432 and an index of where every layer sits, written to `finishes/derived/`. One
 * file per painting's shared layers (base, react, ropes, referee), one for the `-thin` house and one for the cage
 * (each the same for every painting, so written once), one per figure-build and one per head. Each head's skin (the halftone's luminance mapped
 * onto a warm complexion ramp) and mask colour are sampled from its cutout (`finishes/colours.json` overrides). Committed, so the build needs no
 * image library.
 *
 *   pnpm art:finishes
 */
import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MASKED_NAMED } from '../src/portraits';

/** The copy's size as a share of the masters': 720 / 1920. */
export const FINISH_SCALE = 0.375;
export const FINISH_SIZE: [number, number] = [720, 432];
const QUALITY = 80;
/** Space between layers in a pack, so the encoder never smears one into the next. */
const GUTTER = 2;
const BUILDS = ['light', 'heavy', 'giant', 'lean', 'strong'] as const;
type Build = typeof BUILDS[number];
type Pt = [number, number];
interface Rect { x: number; y: number; w: number; h: number }
interface Layer { file: string; src: Rect; at: Pt }
interface HeadPlace { chin: Pt; crown: Pt; rotate: number; shade: number; light: 'left' | 'right' }
interface ManifestBuild { ink: string; skin?: string; trunks?: string; over?: string; overSkin?: string; overTrunks?: string; tone?: 'a' | 'b'; head: HeadPlace }
interface ManifestFinish {
  id: string; same?: string; hit: number; base?: string; thin?: string; react?: string; ropes?: string; cage?: string; order?: string[];
  figures?: { a: { builds: Partial<Record<Build, ManifestBuild>> }; b: { builds: Partial<Record<Build, ManifestBuild>> }; ref: { ink: string } };
}
interface Manifest { heads: { file: string; portrait: string; chin: Pt; crown: Pt }[]; finishes: ManifestFinish[] }

/** A decoded image: straight RGBA bytes. */
interface Pixels { data: Buffer; w: number; h: number }

const round = (n: number) => Math.round(n);
const scaled = ([x, y]: Pt): Pt => [round(x * FINISH_SCALE), round(y * FINISH_SCALE)];
const hex = (rgb: readonly number[]) => `#${rgb.map((n) => n.toString(16).padStart(2, '0')).join('')}`;
const median = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); return s[s.length >> 1]!; };

/** The pixels' opaque area (alpha above zero); null when nothing is. */
function alphaBox(p: Pixels): Rect | null {
  let x0 = p.w, y0 = p.h, x1 = -1, y1 = -1;
  for (let y = 0; y < p.h; y++) {
    for (let x = 0; x < p.w; x++) {
      if (p.data[(y * p.w + x) * 4 + 3]! > 0) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
  }
  return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

/** The opaque pixels (alpha above 200) in a region, as [r, g, b]. */
function pixelsIn(p: Pixels, x0: number, y0: number, x1: number, y1: number): number[][] {
  const out: number[][] = [];
  for (let y = Math.max(0, round(y0)); y < Math.min(p.h, round(y1)); y++) {
    for (let x = Math.max(0, round(x0)); x < Math.min(p.w, round(x1)); x++) {
      const i = (y * p.w + x) * 4;
      if (p.data[i + 3]! > 200) out.push([p.data[i]!, p.data[i + 1]!, p.data[i + 2]!]);
    }
  }
  return out;
}

/** Above this chroma (max - min of r, g, b) a pixel is coloured (mask, tinted hair), below it navy or cream halftone. */
export const CHROMA_LIMIT = 45;
const chroma = (c: number[]) => Math.max(...c) - Math.min(...c);
/** Rec. 709 luminance of an sRGB colour, 0-255. */
const luma = (c: number[]) => 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
const SKIN_RAMP: [number, number[]][] = [[90, [0x5c, 0x3b, 0x28]], [125, [0x9a, 0x6a, 0x48]], [165, [0xe0, 0xb4, 0x8e]]];

/** The halftone's luminance as a warm complexion: piecewise linear in sRGB, #5c3b28 at 90 and below, #9a6a48 at 125, #e0b48e at 165 and above. */
export function skinRamp(L: number): string {
  if (L <= SKIN_RAMP[0]![0]) return hex(SKIN_RAMP[0]![1]);
  for (let i = 1; i < SKIN_RAMP.length; i++) {
    const [l0, c0] = SKIN_RAMP[i - 1]!, [l1, c1] = SKIN_RAMP[i]!;
    if (L <= l1) return hex(c0!.map((v, k) => round(v + (c1![k]! - v) * (L - l0) / (l1 - l0))));
  }
  return hex(SKIN_RAMP[SKIN_RAMP.length - 1]![1]);
}

/** Fewer low-chroma or saturated pixels than this and a masked head falls back to the neutral colours. */
const MIN_PIXELS = 200;

/** Writes every copy and the index; removes anything in `derived/` the index doesn't list. */
export async function deriveFinishes(root: string): Promise<{ files: number; bytes: number; heads: Record<string, { skin: string; mask?: string; L: number }> }> {
  const { default: sharp } = await import('sharp');
  const manifest = JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8')) as Manifest;
  const overrides = JSON.parse(readFileSync(join(root, 'colours.json'), 'utf8')) as Record<string, { skin?: string; mask?: string }>;
  const portraits = JSON.parse(readFileSync(join(root, '..', 'portraits', 'derived', 'index.json'), 'utf8')) as { pool: { key: string; masked: boolean }[] };
  const masked = new Set<string>([...MASKED_NAMED, ...portraits.pool.filter((e) => e.masked).map((e) => e.key)]);
  const out = join(root, 'derived');
  mkdirSync(out, { recursive: true });
  const sizes = new Map<string, number>();

  /** A master at the copy's size; trimmed to its alpha (and offset recorded) when `trim`. */
  const load = async (file: string, trim: boolean) => {
    const { data, info } = await sharp(join(root, file)).ensureAlpha()
      .resize(FINISH_SIZE[0], FINISH_SIZE[1], { fit: 'fill' }).raw().toBuffer({ resolveWithObject: true });
    const full: Pixels = { data, w: info.width, h: info.height };
    const box = trim ? alphaBox(full) ?? { x: 0, y: 0, w: 1, h: 1 } : { x: 0, y: 0, w: full.w, h: full.h };
    const part = await sharp(data, { raw: { width: full.w, height: full.h, channels: 4 } }).extract({ left: box.x, top: box.y, width: box.w, height: box.h }).raw().toBuffer();
    return { pixels: { data: part, w: box.w, h: box.h } as Pixels, at: [box.x, box.y] as Pt };
  };

  /** Lays the parts in a row, writes the file named for its content, and gives each part's layer. */
  const pack = async (part: string, parts: { pixels: Pixels; at: Pt }[]): Promise<Layer[]> => {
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

  // Start clean: the folder holds exactly what this run writes.
  for (const f of readdirSync(out)) rmSync(join(out, f));

  const one = async (part: string, file: string, trim: boolean) => (await pack(part, [await load(file, trim)]))[0]!;
  const paintings: Record<string, unknown> = {};
  for (const f of manifest.finishes) {
    if (f.same) { paintings[f.id] = { same: f.same, hit: f.hit }; continue; }
    const need = <T>(v: T | undefined, what: string): T => { if (v === undefined) throw new Error(`${f.id} has no ${what}`); return v; };
    const figs = need(f.figures, 'figures');
    const [base, react, ropes, ref] = await pack(f.id, [
      await load(need(f.base, 'base'), false), await load(need(f.react, 'react'), true),
      await load(need(f.ropes, 'ropes'), true), await load(figs.ref.ink, true),
    ]);
    const figure = async (fig: 'a' | 'b') => {
      const builds: Partial<Record<Build, unknown>> = {};
      for (const build of BUILDS) {
        const b = figs[fig].builds[build];
        if (!b) continue;
        const names = (['ink', 'skin', 'trunks', 'over', 'overSkin', 'overTrunks'] as const).filter((k) => b[k]);
        const layers = await pack(`${f.id}-${fig}-${build}`, await Promise.all(names.map((k) => load(b[k]!, true))));
        builds[build] = {
          ...Object.fromEntries(names.map((k, i) => [k, layers[i]])),
          ...(b.tone ? { tone: b.tone } : {}),
          head: { chin: scaled(b.head.chin), crown: scaled(b.head.crown), rotate: b.head.rotate, shade: b.head.shade, light: b.head.light },
        };
      }
      return builds;
    };
    paintings[f.id] = {
      id: f.id, hit: f.hit, order: f.order, base, ...(f.thin ? { thin: await one('thin', f.thin, false) } : {}), react, ropes,
      ...(f.cage ? { cage: await one('cage', f.cage, true) } : {}), ref, figures: { a: await figure('a'), b: await figure('b') },
    };
  }

  const heads: Record<string, unknown> = {};
  const colours: Record<string, { skin: string; mask?: string; L: number }> = {};
  for (const h of [...manifest.heads].sort((a, b) => a.portrait.localeCompare(b.portrait))) {
    const key = h.portrait.replace(/^.*\//, '').replace(/\.webp$/, '');
    // The cutout at its own resolution: sample the colours here, then scale and trim it with its chin and crown.
    const { data, info } = await sharp(join(root, h.file)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const full: Pixels = { data, w: info.width, h: info.height };
    const box = alphaBox(full)!;
    const span = h.chin[1] - h.crown[1];
    const band = pixelsIn(full, box.x + box.w * 0.3, h.crown[1] + span * 0.55, box.x + box.w * 0.7, h.crown[1] + span * 0.75);
    const isMasked = masked.has(key);
    const lows = (px: number[][]) => px.filter((c) => chroma(c) <= CHROMA_LIMIT).map(luma);
    let L: number;
    let mask: string | undefined;
    if (isMasked) {
      // Skin: the halftone showing in the lower half of the cutout (mouth, chin, jaw, neck). Mask: the saturated pixels of the mask band, crown to chin
      // (10-90 %), middle 60 % of the width: the 55-75 % face band is mostly eye holes and mouth.
      const lower = lows(pixelsIn(full, box.x, box.y + box.h / 2, box.x + box.w, box.y + box.h));
      L = lower.length >= MIN_PIXELS ? median(lower) : 125;
      const mband = pixelsIn(full, box.x + box.w * 0.2, h.crown[1] + span * 0.1, box.x + box.w * 0.8, h.crown[1] + span * 0.9);
      const sat = mband.filter((c) => chroma(c) > CHROMA_LIMIT);
      mask = sat.length >= MIN_PIXELS ? hex([0, 1, 2].map((k) => median(sat.map((c) => c[k]!)))) : hex(Array<number>(3).fill(round(median(mband.map(luma)))));
    } else {
      const l = lows(band);
      if (!l.length) throw new Error(`no halftone pixels in the face band of head ${key}`);
      L = median(l);
    }
    const sampled = { skin: skinRamp(L), ...(mask ? { mask } : {}), L: round(L) };
    const set = { skin: sampled.skin, ...(sampled.mask ? { mask: sampled.mask } : {}), ...overrides[key] } as { skin: string; mask?: string };
    colours[key] = { ...set, L: sampled.L };
    const w = Math.max(1, round(full.w * FINISH_SCALE)), hh = Math.max(1, round(full.h * FINISH_SCALE));
    const small = await sharp(data, { raw: { width: full.w, height: full.h, channels: 4 } }).resize(w, hh, { fit: 'fill' }).raw().toBuffer();
    const sp: Pixels = { data: small, w, h: hh };
    const sbox = alphaBox(sp) ?? { x: 0, y: 0, w, h: hh };
    const trimmed = await sharp(small, { raw: { width: w, height: hh, channels: 4 } }).extract({ left: sbox.x, top: sbox.y, width: sbox.w, height: sbox.h }).raw().toBuffer();
    const [layer] = await pack(`head-${key}`, [{ pixels: { data: trimmed, w: sbox.w, h: sbox.h }, at: [0, 0] }]);
    const rel = (p: Pt): Pt => { const s = scaled(p); return [s[0] - sbox.x, s[1] - sbox.y]; };
    heads[key] = { file: layer!.file, src: layer!.src, chin: rel(h.chin), crown: rel(h.crown), skin: set.skin, ...(set.mask ? { mask: set.mask } : {}) };
  }

  writeFileSync(join(out, 'index.json'), `${JSON.stringify({ version: 1, size: FINISH_SIZE, paintings, heads }, null, 1)}\n`);
  return { files: sizes.size, bytes: [...sizes.values()].reduce((a, b) => a + b, 0), heads: colours };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const root = join(dirname(fileURLToPath(import.meta.url)), 'finishes');
  const r = await deriveFinishes(root);
  for (const [k, c] of Object.entries(r.heads)) console.log(`${k.padEnd(24)} L ${String(c.L).padStart(3)} skin ${c.skin}${c.mask ? ` mask ${c.mask}` : ''}`);
  console.log(`derived ${r.files} files, ${r.bytes} bytes (${(r.bytes / 1048576).toFixed(2)} MiB) into ${join(root, 'derived')}`);
}
