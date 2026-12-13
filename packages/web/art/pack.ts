/**
 * Packs the painted portraits' derivatives (`derive.ts`) into the page (BACKLOG 76): the index with each head and bust
 * as a WebP data URL, which the build puts in `<script type="application/json" id="portrait-data">`. The site's policy
 * allows images only as data URLs, so the one file stays complete.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/** The packed portraits' ceiling, 3.5 MiB, and the whole page's, 6 MiB (the portraits design's budget). */
export const PORTRAIT_BUDGET = 3_670_016;
export const PAGE_BUDGET = 6_291_456;

type Entry = Record<string, unknown> & { head: string; bust: string };
interface Index { version: 1; named?: Entry[]; pool?: Entry[]; staff?: Entry[] }

/** The JSON the page carries; the empty set when nothing has been derived. */
export function packPortraits(derivedDir: string): string {
  const path = join(derivedDir, 'index.json');
  if (!existsSync(path)) return JSON.stringify({ version: 1, named: [], pool: [], staff: [] });
  const index = JSON.parse(readFileSync(path, 'utf8')) as Index;
  const url = (file: string) => `data:image/webp;base64,${readFileSync(join(derivedDir, file)).toString('base64')}`;
  const inline = (list: Entry[] = []) => list.map((e) => ({ ...e, head: url(e.head), bust: url(e.bust) }));
  return JSON.stringify({ version: 1, named: inline(index.named), pool: inline(index.pool), staff: inline(index.staff) }).replace(/<\//g, '<\\/');
}

/** The packed scenes' ceiling, 1.25 MiB (the scenes design's budget), inside the page's. */
export const SCENE_BUDGET = 1_310_720;

type Box = [number, number, number, number];
interface SceneIndex {
  version: 1;
  scenes: (Record<string, unknown> & { base: string; variants: Record<string, string>; layers: Record<string, { file: string; bounds: Box }> })[];
}

/** The painted scenes (`derive-scenes.ts`) with every image as a WebP data URL; the empty set when nothing has been derived. */
export function packScenes(derivedDir: string): string {
  const path = join(derivedDir, 'index.json');
  if (!existsSync(path)) return JSON.stringify({ version: 1, scenes: [] });
  const index = JSON.parse(readFileSync(path, 'utf8')) as SceneIndex;
  const url = (file: string) => `data:image/webp;base64,${readFileSync(join(derivedDir, file)).toString('base64')}`;
  const scenes = index.scenes.map((s) => ({
    ...s,
    base: url(s.base),
    variants: Object.fromEntries(Object.entries(s.variants).map(([k, f]) => [k, url(f)])),
    layers: Object.fromEntries(Object.entries(s.layers).map(([k, l]) => [k, { href: url(l.file), bounds: l.bounds }])),
  }));
  return JSON.stringify({ version: 1, scenes }).replace(/<\//g, '<\\/');
}
