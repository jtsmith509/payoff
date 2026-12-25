/**
 * The painted finishes' copies (BACKLOG 76, finishes): from the masters in `finishes/manifest.json`, trimmed, packed,
 * content-hashed WebP files at 720 × 432 and an index of where every layer sits, written to `finishes/derived/`. One
 * file per painting's shared layers (base, react, ropes, referee), one for the `-thin` house and one for the cage
 * (each the same for every painting, so written once), one per figure-build and one per head. Each head's skin is its portrait's own swatch, never
 * estimated from the halftone (`finishes/COMPOSITE.md`, "Body colours"): a named man's is `portraitParts(<cast id>).skin`, a pool
 * head's is its painted category's swatch (light, medium, tan, brown, dark). A masked man's mask colour is sampled from his cutout.
 * `finishes/colours.json` overrides either. Committed, so the build needs no image library.
 *
 *   pnpm art:finishes
 */
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { portraitParts } from '../src/art';
import { MASKED_NAMED, NAMED_PORTRAITS } from '../src/portraits';
import { alphaBox, FINISH_SCALE, FINISH_SIZE, packBuilds, rasterTools, scaled, type Build, type ManifestBuild, type Pixels, type Pt } from './raster';
import { refereeSkin, type RefereeMarks } from './referee-skin';

export { FINISH_SCALE, FINISH_SIZE };

interface ManifestFinish {
  id: string; same?: string; hit: number; base?: string; thin?: string; react?: string; ropes?: string; cage?: string; order?: string[];
  figures?: { a: { builds: Partial<Record<Build, ManifestBuild>> }; b: { builds: Partial<Record<Build, ManifestBuild>> }; ref: { ink: string } & RefereeMarks };
}
interface Manifest { heads: { file: string; portrait: string; chin: Pt; crown: Pt }[]; finishes: ManifestFinish[] }

const round = (n: number) => Math.round(n);
const hex = (rgb: readonly number[]) => `#${rgb.map((n) => n.toString(16).padStart(2, '0')).join('')}`;
const median = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); return s[s.length >> 1]!; };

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

/** Above this chroma (max - min of r, g, b) a pixel is coloured (the mask), below it navy or cream halftone. */
export const CHROMA_LIMIT = 45;
const chroma = (c: number[]) => Math.max(...c) - Math.min(...c);
/** Rec. 709 luminance of an sRGB colour, 0-255. */
const luma = (c: number[]) => 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;

/** The pool's painted skin categories as the portrait art's swatches (COMPOSITE.md). */
export const CATEGORY_SKIN: Readonly<Record<string, string>> = { light: '#e9bd94', medium: '#d9a274', tan: '#c4885a', brown: '#a56b43', dark: '#7b4b2c' };

export interface HeadColours { skin: string; source: string; mask?: string }

/** A head's colours: the swatch and sampled mask, then `colours.json`'s override for either; `source` says where the skin came from. */
export function headColours(stem: string, sampled: HeadColours, overrides: Record<string, { skin?: string; mask?: string }>): HeadColours {
  const o = overrides[stem] ?? {};
  const mask = o.mask ?? sampled.mask;
  return { skin: o.skin ?? sampled.skin, source: o.skin ? 'override' : sampled.source, ...(mask ? { mask } : {}) };
}

/** Fewer saturated pixels than this and a mask falls back to a grey. */
const MIN_PIXELS = 200;

/** A mask's colour from the opaque pixels of its band: the saturated pixels' median, else the band's grey; an empty band (a cutout with nothing there) gives mid grey, never NaN. */
export function maskColour(band: number[][]): string {
  const sat = band.filter((c) => chroma(c) > CHROMA_LIMIT);
  if (sat.length >= MIN_PIXELS) return hex([0, 1, 2].map((k) => median(sat.map((c) => c[k]!))));
  return hex(Array<number>(3).fill(band.length ? round(median(band.map(luma))) : 128));
}

/** Writes every copy and the index; removes anything in `derived/` the index doesn't list. */
export async function deriveFinishes(root: string): Promise<{ files: number; bytes: number; heads: Record<string, HeadColours> }> {
  const { default: sharp } = await import('sharp');
  const manifest = JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8')) as Manifest;
  const overrides = JSON.parse(readFileSync(join(root, 'colours.json'), 'utf8')) as Record<string, { skin?: string; mask?: string }>;
  const portraits = JSON.parse(readFileSync(join(root, '..', 'portraits', 'derived', 'index.json'), 'utf8')) as { pool: { key: string; masked: boolean; skin: string }[] };
  const masked = new Set<string>([...MASKED_NAMED, ...portraits.pool.filter((e) => e.masked).map((e) => e.key)]);
  const out = join(root, 'derived');
  mkdirSync(out, { recursive: true });
  const tools = await rasterTools(root, out);
  const { load, pack, sizes } = tools;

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
      await load(need(f.ropes, 'ropes'), true), await load(figs.ref.ink, true, (master) => refereeSkin(master, figs.ref)),
    ]);
    paintings[f.id] = {
      id: f.id, hit: f.hit, order: f.order, base, ...(f.thin ? { thin: await one('thin', f.thin, false) } : {}), react, ropes,
      ...(f.cage ? { cage: await one('cage', f.cage, true) } : {}), ref, figures: { a: await packBuilds(tools, `${f.id}-a`, figs.a.builds), b: await packBuilds(tools, `${f.id}-b`, figs.b.builds) },
    };
  }

  const heads: Record<string, unknown> = {};
  const colours: Record<string, HeadColours> = {};
  for (const h of [...manifest.heads].sort((a, b) => a.portrait.localeCompare(b.portrait))) {
    const key = h.portrait.replace(/^.*\//, '').replace(/\.webp$/, '');
    // The cutout at its own resolution: sample the colours here, then scale and trim it with its chin and crown.
    const { data, info } = await sharp(join(root, h.file)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const full: Pixels = { data, w: info.width, h: info.height };
    const box = alphaBox(full)!;
    const span = h.chin[1] - h.crown[1];
    let mask: string | undefined;
    if (masked.has(key)) {
      // Mask: the saturated pixels of the mask band, crown to chin (10-90 %), middle 60 % of the width: the 55-75 % face band
      // is mostly eye holes and mouth.
      const mband = pixelsIn(full, box.x + box.w * 0.2, h.crown[1] + span * 0.1, box.x + box.w * 0.8, h.crown[1] + span * 0.9);
      mask = maskColour(mband);
    }
    const named = NAMED_PORTRAITS.find((n) => n.key === key);
    const pool = portraits.pool.find((e) => e.key === key);
    let swatch: HeadColours;
    if (named) swatch = { skin: portraitParts(named.id).skin, source: 'portrait' };
    else if (pool && CATEGORY_SKIN[pool.skin]) swatch = { skin: CATEGORY_SKIN[pool.skin]!, source: `pool:${pool.skin}` };
    else throw new Error(`head ${key} is neither a named portrait nor a pool entry with a known skin category`);
    const set = headColours(key, { ...swatch, ...(mask ? { mask } : {}) }, overrides);
    colours[key] = set;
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
  for (const [k, c] of Object.entries(r.heads)) console.log(`${k.padEnd(24)} skin ${c.skin} (${c.source})${c.mask ? ` mask ${c.mask}` : ''}`);
  console.log(`derived ${r.files} files, ${r.bytes} bytes (${(r.bytes / 1048576).toFixed(2)} MiB) into ${join(root, 'derived')}`);
}
