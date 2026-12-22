/**
 * The painted scenes' copies (BACKLOG 76, scenes): from each master in `scenes/manifest.json` that the game packs, a
 * WebP copy of the base, its variants and its layers at the scene's scale, written to `scenes/derived/` with an index
 * the build packs into the page (`pack.ts`). Boxes and layer bounds use game units, normally four master pixels
 * each. A higher resolution painting can keep the same drawing units, including for motion.
 *
 *   pnpm art:scenes   (add --missing to keep existing WebPs when adding masters)
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * The scenes the page draws: batches 1–3, batch 4 (the wall and the paper), the Regulars and New Game. The references (`harbor-venue-a`, `-b`)
 * and the belt master aren't packed.
 */
export const SCENE_IDS = [
  'title', 'harbor-venue', 'arena-inside', 'marquee-close', 'road', 'small-hall',
  'bld-millbrook-armory', 'bld-fairview-arena', 'bld-cedar-falls-legion', 'bld-lone-pine-grange', 'courier-ring',
  'wall-bare', 'wallpaper', 'champion-frame', 'clipping-apron', 'classic-skyline', 'classic-sheet', 'card-stock',
  'title-tall', 'tv-parlor',
  'ng-promotion', 'ng-road-to-december', 'ng-first-champion', 'ng-channel-6', 'ng-vacant-belt', 'ng-three-saturdays', 'ng-television-bids',
] as const;

// New Game keeps the full 2:1 canvas at 1600 px and lossless alpha on the three overlays.
export const SCENE_SCALE = (id: string): number => {
  if (id.startsWith('ng-')) return 1600 / 2400;
  return id === 'title' || id === 'title-tall' ? 0.5 : 0.75;
};
const QUALITY = (id: string) => id.startsWith('ng-') ? { quality: 74 } : { quality: 80, alphaQuality: 80 };
type Box = [number, number, number, number];
interface ManifestScene {
  id: string; file: string; size: [number, number];
  pixelsPerUnit?: number;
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

/** Writes every copy and the index; removes anything in `derived/` the index doesn't list. */
export async function deriveScenes(root: string, missingOnly = false): Promise<number> {
  const { default: sharp } = await import('sharp');
  const manifest = JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8')) as { scenes: ManifestScene[] };
  const out = join(root, 'derived');
  mkdirSync(out, { recursive: true });
  const keep = new Set<string>(['index.json']);
  const scenes: Record<string, unknown>[] = [];
  for (const id of [...SCENE_IDS].sort()) {
    const s = manifest.scenes.find((e) => e.id === id);
    if (!s) throw new Error(`scene ${id} isn't in the manifest`);
    const units = (b: readonly number[]) => b.map(n => n / (s.pixelsPerUnit ?? 4)) as Box;
    const w = Math.round(s.size[0] * SCENE_SCALE(id)), h = Math.round(s.size[1] * SCENE_SCALE(id));
    const copy = async (file: string, part = '') => {
      const name = id.startsWith('ng-') ? `${id}${part}.webp` : file;
      const target = join(out, name);
      if (!missingOnly || !existsSync(target)) {
        await sharp(join(root, file)).resize(w, h, { fit: 'fill' }).webp(QUALITY(id)).toFile(target);
      }
      keep.add(name);
      return name;
    };
    const variants: Record<string, string> = {};
    for (const [name, file] of Object.entries(s.variants ?? {})) variants[name] = await copy(file, `-${name}`);
    const layers: Record<string, { file: string; bounds: Box }> = {};
    for (const l of s.layers ?? []) layers[l.id] = { file: await copy(l.file, `-${l.id}`), bounds: units(await opaqueBox(join(root, l.file))) };
    const text: Record<string, { box: Box; ink: string; ground: string; vertical?: true }> = {};
    for (const t of s.text ?? []) text[t.id] = { box: units(t.box), ink: t.ink, ground: t.ground, ...(t.box[3] > 2 * t.box[2] ? { vertical: true as const } : {}) };
    scenes.push({ id, units: units(s.size).slice(0, 2), base: await copy(s.file), variants, layers, text, ...(s.window ? { window: units(s.window) } : {}) });
  }
  for (const f of readdirSync(out)) if (!keep.has(f)) rmSync(join(out, f));
  writeFileSync(join(out, 'index.json'), `${JSON.stringify({ version: 1, scenes }, null, 1)}\n`);
  return scenes.length;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const root = join(dirname(fileURLToPath(import.meta.url)), 'scenes');
  const n = await deriveScenes(root, process.argv.includes('--missing'));
  console.log(`derived ${n} scenes into ${join(root, 'derived')}`);
}
