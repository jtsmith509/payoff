/**
 * A scene source for tests (BACKLOG 76, scenes): the derived index with every image replaced by a short, readable
 * href (`data:base`, `data:<variant>`, `data:<layer>`), so a test can see which picture a drawing used.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { SceneEntry } from '../src/scenes';

type Indexed = Omit<SceneEntry, 'layers'> & { layers: Record<string, { file: string; bounds: [number, number, number, number] }> };
const index = JSON.parse(readFileSync(join(__dirname, '../art/scenes/derived/index.json'), 'utf8')) as { scenes: Indexed[] };

export const fakeScenes: ReadonlyMap<string, SceneEntry> = new Map(index.scenes.map((s) => [s.id, {
  ...s,
  base: 'data:base',
  variants: Object.fromEntries(Object.keys(s.variants).map((k) => [k, `data:${k}`])),
  layers: Object.fromEntries(Object.entries(s.layers).map(([k, l]) => [k, { href: `data:${k}`, bounds: l.bounds }])),
}]));
export const fakeSource = (id: string): SceneEntry | null => fakeScenes.get(id) ?? null;
