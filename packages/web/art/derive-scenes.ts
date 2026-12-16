/**
 * The painted scenes' copies (BACKLOG 76, scenes): from each master in `scenes/manifest.json` that the game packs, a
 * WebP copy of the base, its variants and its layers at the scene's scale, written to `scenes/derived/` with an index
 * the build packs into the page (`pack.ts`). Boxes and layer bounds go into the index in game units: the masters are
 * 4× the game's drawing units (SCENE-BRIEF). Committed, so the build needs no image library.
 *
 *   pnpm art:scenes
 */
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * The scenes the page draws: batches 1–3, batch 4 (the wall and the paper) and the Regulars (the tall title, the parlor). The references (`harbor-venue-a`, `-b`)
 * and the belt master aren't packed.
 */
export const SCENE_IDS = [
  'title', 'harbor-venue', 'arena-inside', 'marquee-close', 'road', 'small-hall',
  'bld-millbrook-armory', 'bld-fairview-arena', 'bld-cedar-falls-legion', 'bld-lone-pine-grange', 'courier-ring',
  'wall-bare', 'wallpaper', 'champion-frame', 'clipping-apron', 'classic-skyline', 'classic-sheet', 'card-stock',
  'title-tall', 'tv-parlor',
] as const;

/** The copy's size as a share of the master's: the two titles are shown large but never past 680 units. */
export const SCENE_SCALE = (id: string): number => (id === 'title' || id === 'title-tall' ? 0.5 : 0.75);

const QUALITY = 80;
const UNIT = 4;
type Box = [number, number, number, number];
interface ManifestScene {
  id: string; file: string; size: [number, number];
  variants?: Record<string, string>;
  layers?: { id: string; file: string }[];
  text?: { id: string; box: Box; ink: string; ground: string }[];
  window?: Box;
}

/** The opaque area of an image with alpha, in its own pixels; the whole image when nothing is transparent. */
async function opaqueBox(path: string): Promise<Box> {
  const { default: sharp } = await import('sharp');
  const { data, info } = await sharp(path).ensureAlpha().extractChannel(3).raw().toBuffer({ resolveWithObject: true });
  let x0 = info.width, y0 = info.height, x1 = -1, y1 = -1;
  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      if (data[y * info.width + x]! > 0) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
  }
  return x1 < 0 ? [0, 0, info.width, info.height] : [x0, y0, x1 - x0 + 1, y1 - y0 + 1];
}

const units = (b: readonly number[]) => b.map((n) => n / UNIT) as Box;

/** Writes every copy and the index; removes anything in `derived/` the index doesn't list. */
export async function deriveScenes(root: string): Promise<number> {
  const { default: sharp } = await import('sharp');
  const manifest = JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8')) as { scenes: ManifestScene[] };
  const out = join(root, 'derived');
  mkdirSync(out, { recursive: true });
  const keep = new Set<string>(['index.json']);
  const copy = async (file: string, w: number, h: number) => {
    await sharp(join(root, file)).resize(w, h, { fit: 'fill' }).webp({ quality: QUALITY, alphaQuality: QUALITY }).toFile(join(out, file));
    keep.add(file);
    return file;
  };
  const scenes: Record<string, unknown>[] = [];
  for (const id of [...SCENE_IDS].sort()) {
    const s = manifest.scenes.find((e) => e.id === id);
    if (!s) throw new Error(`scene ${id} isn't in the manifest`);
    const w = Math.round(s.size[0] * SCENE_SCALE(id)), h = Math.round(s.size[1] * SCENE_SCALE(id));
    const variants: Record<string, string> = {};
    for (const [name, file] of Object.entries(s.variants ?? {})) variants[name] = await copy(file, w, h);
    const layers: Record<string, { file: string; bounds: Box }> = {};
    for (const l of s.layers ?? []) layers[l.id] = { file: await copy(l.file, w, h), bounds: units(await opaqueBox(join(root, l.file))) };
    const text: Record<string, { box: Box; ink: string; ground: string; vertical?: true }> = {};
    for (const t of s.text ?? []) text[t.id] = { box: units(t.box), ink: t.ink, ground: t.ground, ...(t.box[3] > 2 * t.box[2] ? { vertical: true as const } : {}) };
    scenes.push({ id, units: units(s.size).slice(0, 2), base: await copy(s.file, w, h), variants, layers, text, ...(s.window ? { window: units(s.window) } : {}) });
  }
  for (const f of readdirSync(out)) if (!keep.has(f)) rmSync(join(out, f));
  writeFileSync(join(out, 'index.json'), `${JSON.stringify({ version: 1, scenes }, null, 1)}\n`);
  return scenes.length;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const root = join(dirname(fileURLToPath(import.meta.url)), 'scenes');
  const n = await deriveScenes(root);
  console.log(`derived ${n} scenes into ${join(root, 'derived')}`);
}
