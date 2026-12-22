/** The portrait and scene indexes and their files (I393, I397). */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/** Each art budget covers one copy of that folder. The two title paintings count against the page. */
export const PORTRAIT_BUDGET = 3_670_016;
export const SCENE_BUDGET = 1_572_864;
export const INTRO_BUDGET = 1_048_576;
export const PAGE_BUDGET = 3_145_728;

export function checkPortraitBudget(bytes: number): void {
  if (bytes > PORTRAIT_BUDGET) throw new Error(`portrait files total ${bytes} bytes, over the 3.5 MiB folder budget (${PORTRAIT_BUDGET})`);
}

export function checkSceneBudget(bytes: number): void {
  if (bytes > SCENE_BUDGET) throw new Error(`scene files total ${bytes} bytes, over the 1.5 MiB folder budget (${SCENE_BUDGET})`);
}

export function checkIntroBudget(bytes: number): void {
  if (bytes > INTRO_BUDGET) throw new Error(`intro files total ${bytes} bytes, over the 1 MiB folder budget (${INTRO_BUDGET})`);
}

export function checkPageBudget(page: string): void {
  const bytes = Buffer.byteLength(page);
  if (bytes > PAGE_BUDGET) throw new Error(`page is ${bytes} bytes, over the 3 MiB budget (${PAGE_BUDGET})`);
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

type Box = [number, number, number, number];
interface SceneIndex {
  version: 1;
  scenes: (Record<string, unknown> & { id: string; base: string; variants: Record<string, string>; layers: Record<string, { file: string; bounds: Box }> })[];
}

/** Only the two first-render paintings stay inline. Keep all geometry and sign boxes in the index. */
export function packScenes(derivedDir: string) {
  const path = join(derivedDir, 'index.json');
  const index: SceneIndex = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : { version: 1, scenes: [] };
  const files = new Map<string, string>();
  const scenes = index.scenes.map(s => {
    const url = (file: string) => {
      const src = join(derivedDir, file);
      const bytes = readFileSync(src);
      if (s.id === 'title' || s.id === 'title-tall') return `data:image/webp;base64,${bytes.toString('base64')}`;
      const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 8);
      const name = file.replace(/\.webp$/, `.${hash}.webp`);
      files.set(name, src);
      return `scenes/${name}`;
    };
    return {
      ...s,
      base: url(s.base),
      variants: Object.fromEntries(Object.entries(s.variants).map(([k, f]) => [k, url(f)])),
      layers: Object.fromEntries(Object.entries(s.layers).map(([k, l]) => [k, { href: url(l.file), bounds: l.bounds }])),
    };
  });
  const json = JSON.stringify({ version: 1, scenes }).replace(/<\//g, '<\\/');
  return { json, files: Array.from(files, ([name, src]) => ({ name, src })) };
}

/** The portrait key already names the head. Store just the hash for standard finish head files.
 * Leave custom filenames alone. The on-disk index always carries the full names. */
export function packFinishIndex(derivedDir: string): string {
  const index = JSON.parse(readFileSync(join(derivedDir, 'index.json'), 'utf8')) as { heads: Record<string, { file: string }> };
  for (const [key, head] of Object.entries(index.heads)) {
    const hash = head.file.split('.')[1];
    if (hash && /^[a-f0-9]{8}$/.test(hash) && head.file === 'head-' + key + '.' + hash + '.webp') head.file = hash;
  }
  return JSON.stringify(index);
}
