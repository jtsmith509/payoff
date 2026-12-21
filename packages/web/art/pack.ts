/** The portrait index and its files (I393), and the painted scenes packed into the page. */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/** One copy of the portrait folder, and the interim page ceiling until the scenes move in A2. */
export const PORTRAIT_BUDGET = 3_670_016;
export const PAGE_BUDGET = 4_718_592;

export function checkPortraitBudget(bytes: number): void {
  if (bytes > PORTRAIT_BUDGET) throw new Error(`portrait files total ${bytes} bytes, over the 3.5 MiB folder budget (${PORTRAIT_BUDGET})`);
}

export function checkPageBudget(page: string): void {
  const bytes = Buffer.byteLength(page);
  if (bytes > PAGE_BUDGET) throw new Error(`page is ${bytes} bytes, over the interim 4.5 MiB budget (${PAGE_BUDGET})`);
}

type Entry = Record<string, unknown> & { key: string; head: string; bust: string };
interface Index { version: 1; named?: Entry[]; pool?: Entry[]; staff?: Entry[] }

/** Keep assignment data inline. Each file ships under the name computed from its original derived bytes. */
export function packPortraits(derivedDir: string) {
  const path = join(derivedDir, 'index.json');
  const index: Index = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : { version: 1 };
  const files: { src: string; name: string }[] = [];
  const file = (e: Entry, part: 'head' | 'bust') => {
    const src = join(derivedDir, e[part]);
    const hash = createHash('sha256').update(readFileSync(src)).digest('hex').slice(0, 8);
    const name = `${e.key}.${part}.${hash}.webp`;
    files.push({ src, name });
    return name;
  };
  const list = (entries: Entry[] = []) => entries.map(e => ({ ...e, head: file(e, 'head'), bust: file(e, 'bust') }));
  const json = JSON.stringify({ version: 1, named: list(index.named), pool: list(index.pool), staff: list(index.staff) }).replace(/<\//g, '<\\/');
  return { json, files };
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
