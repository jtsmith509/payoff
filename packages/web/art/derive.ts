/**
 * The painted portraits' derivatives (BACKLOG 76, portraits): from each 768 × 1024 master in
 * `portraits/manifest.json`, a 144 px square head (the face, for every face up to 72 px) and a 300 × 400 bust, both
 * WebP at quality 80, written to `portraits/derived/` with an index the build packs into the page (`pack.ts`).
 * Committed, so the build needs no image library.
 *
 *   pnpm art:portraits
 */
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** The head's square: its centre as fractions of the width and height, its side as a fraction of the width. */
export const HEAD_CROP = [0.5, 0.43, 0.6] as const;
export const HEAD_PX = 144;
export const BUST_W = 300, BUST_H = 400;
const QUALITY = 80;

/** The head's pixel box in a `w` × `h` master, from the default crop or an entry's own, kept inside the image. */
export function headBox(w: number, h: number, crop: readonly [number, number, number] = HEAD_CROP): { left: number; top: number; size: number } {
  const size = Math.min(Math.round(w * crop[2]), w, h);
  const clamp = (v: number, max: number) => Math.max(0, Math.min(max, v));
  return { left: clamp(Math.round(w * crop[0] - size / 2), w - size), top: clamp(Math.round(h * crop[1] - size / 2), h - size), size };
}

type Entry = Record<string, unknown> & { file: string; crop?: [number, number, number] };
interface Manifest { version: number; named: Entry[]; pool: Entry[]; staff?: Entry[] }

const keyOf = (file: string) => file.replace(/^.*\//, '').replace(/\.webp$/, '');

/** Writes every derivative and the index; removes anything in `derived/` the manifest no longer names. */
export async function deriveAll(root: string): Promise<number> {
  const { default: sharp } = await import('sharp');
  const manifest = JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8')) as Manifest;
  const out = join(root, 'derived');
  mkdirSync(out, { recursive: true });
  const keep = new Set<string>(['index.json']);
  const sets = { named: manifest.named, pool: manifest.pool, staff: manifest.staff ?? [] };
  const index: Record<string, unknown> = { version: 1 };
  let n = 0;
  for (const [set, entries] of Object.entries(sets)) {
    const listed: Record<string, unknown>[] = [];
    for (const e of entries) {
      const key = keyOf(e.file);
      const src = sharp(join(root, e.file));
      const { width = 0, height = 0 } = await src.metadata();
      const box = headBox(width, height, e.crop);
      const head = `${key}.head.webp`, bust = `${key}.bust.webp`;
      await sharp(join(root, e.file)).extract({ left: box.left, top: box.top, width: box.size, height: box.size })
        .resize(HEAD_PX, HEAD_PX).webp({ quality: QUALITY }).toFile(join(out, head));
      await sharp(join(root, e.file)).resize(BUST_W, BUST_H, { fit: 'cover', position: 'top' }).webp({ quality: QUALITY }).toFile(join(out, bust));
      keep.add(head).add(bust);
      const { file: _file, pose: _pose, crop: _crop, ...traits } = e;
      listed.push({ key, ...traits, head, bust });
      n++;
    }
    index[set] = listed.sort((a, b) => String(a.key).localeCompare(String(b.key)));
  }
  for (const f of readdirSync(out)) if (!keep.has(f)) rmSync(join(out, f));
  writeFileSync(join(out, 'index.json'), `${JSON.stringify(index, null, 1)}\n`);
  return n;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const root = join(dirname(fileURLToPath(import.meta.url)), 'portraits');
  const n = await deriveAll(root);
  console.log(`derived ${n} portraits into ${join(root, 'derived')}`);
}
