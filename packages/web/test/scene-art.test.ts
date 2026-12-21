/**
 * The painted scenes' copies (BACKLOG 76): every packed scene has its base, variants and layers in
 * `art/scenes/derived/` at its scale, listed in the index with its boxes in game units (master px ÷ 4), and nothing
 * stale or unlisted beside them.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { SCENE_IDS, SCENE_SCALE } from '../art/derive-scenes';
import { readSceneData } from '../src/scenes';
import { checkSceneBudget, packScenes, SCENE_BUDGET } from '../art/pack';

const ROOT = join(__dirname, '../art/scenes');
const DERIVED = join(ROOT, 'derived');
type Box = [number, number, number, number];
interface Indexed {
  id: string; units: [number, number]; base: string; variants: Record<string, string>;
  layers: Record<string, { file: string; bounds: Box }>;
  text: Record<string, { box: Box; ink: string; ground: string; vertical?: true }>;
}
const manifest = JSON.parse(readFileSync(join(ROOT, 'manifest.json'), 'utf8')) as { scenes: { id: string; size: [number, number] }[] };
const index = existsSync(join(DERIVED, 'index.json'))
  ? JSON.parse(readFileSync(join(DERIVED, 'index.json'), 'utf8')) as { version: number; scenes: Indexed[] }
  : null;
const entry = (id: string) => index?.scenes.find((s) => s.id === id);

describe('the scene copies', () => {
  it('packs the twenty scenes of batches 1–4 and the Regulars, sorted', () => {
    expect([...SCENE_IDS].sort()).toEqual(['arena-inside', 'bld-cedar-falls-legion', 'bld-fairview-arena', 'bld-lone-pine-grange',
      'bld-millbrook-armory', 'card-stock', 'champion-frame', 'classic-sheet', 'classic-skyline', 'clipping-apron', 'courier-ring',
      'harbor-venue', 'marquee-close', 'road', 'small-hall', 'title', 'title-tall', 'tv-parlor', 'wall-bare', 'wallpaper']);
    expect(index?.version).toBe(1);
    expect(index?.scenes.map((s) => s.id)).toEqual([...SCENE_IDS].sort());
  });

  it('writes each base, variant and layer as WebP at its scale', async () => {
    for (const id of SCENE_IDS) {
      const e = entry(id)!;
      const size = manifest.scenes.find((s) => s.id === id)!.size;
      const w = Math.round(size[0] * SCENE_SCALE(id)), h = Math.round(size[1] * SCENE_SCALE(id));
      const files = [e.base, ...Object.values(e.variants), ...Object.values(e.layers).map((l) => l.file)];
      for (const f of files) {
        const m = await sharp(join(DERIVED, f)).metadata();
        expect([f, m.format, m.width, m.height]).toEqual([f, 'webp', w, h]);
      }
      expect(e.units).toEqual([size[0] / 4, size[1] / 4]);
    }
    const dims = async (id: string) => { const m = await sharp(join(DERIVED, entry(id)!.base)).metadata(); return [m.width, m.height]; };
    expect(await dims('harbor-venue')).toEqual([1200, 270]);
    expect(await dims('title')).toEqual([1360, 360]);
    expect(await dims('road')).toEqual([600, 144]);
  });

  it('keeps the boxes in game units', () => {
    expect(entry('harbor-venue')!.units).toEqual([400, 90]);
    expect(entry('harbor-venue')!.text['marquee-1']!.box).toEqual([47.75, 39, 62, 5]);
    expect(entry('road')!.text.route!.box).toEqual([125.25, 10, 58, 11.5]);
    expect(entry('road')!.text.route!.ink).toBe('#F3EBDD');
    expect(entry('harbor-venue')!.text.blade!.vertical).toBe(true);
    expect(entry('harbor-venue')!.text['marquee-1']!.vertical).toBeUndefined();
    expect(entry('harbor-venue')!.variants).toEqual({ snow: 'harbor-venue-snow.webp' });
  });

  it('bounds each arena layer inside the arena', () => {
    const layers = entry('arena-inside')!.layers;
    expect(Object.keys(layers).sort()).toEqual(['belt', 'cheer', 'far', 'ringlight', 'ringside', 'side', 'sro']);
    for (const [name, { bounds: [x, y, w, h] }] of Object.entries(layers)) {
      expect([name, x >= 0 && y >= 0 && x + w <= 200 && y + h <= 90 && w > 0 && h > 0]).toEqual([name, true]);
      for (const n of [x, y, w, h]) expect(n * 4).toBe(Math.round(n * 4));
    }
  });

  it('keeps the frame\'s window, its plate and the belt across the print (batch 4)', () => {
    const frame = entry('champion-frame')!;
    expect(frame.units).toEqual([100, 134]);
    expect((frame as Indexed & { window?: Box }).window).toEqual([20, 24, 60, 80]);
    expect(frame.text.plate!.box).toEqual([31, 112.25, 38, 5]);
    const [x, y, w, h] = frame.layers.belt!.bounds;
    expect(x >= 0 && y >= 0 && x + w <= 100 && y + h <= 134 && w > 0 && h > 0).toBe(true);
    expect(entry('wall-bare')!.variants).toEqual({ belt: 'wall-belt.webp' });
    for (const id of ['wallpaper', 'classic-sheet', 'card-stock']) expect([id, entry(id)!.units[0] === entry(id)!.units[1]]).toEqual([id, true]);
  });

  it('leaves out the references and the belt master, and leaves nothing stale', () => {
    for (const id of ['harbor-venue-a', 'harbor-venue-b', 'belt']) expect(entry(id)).toBeUndefined();
    const listed = new Set(['index.json', ...index!.scenes.flatMap((e) => [e.base, ...Object.values(e.variants), ...Object.values(e.layers).map((l) => l.file)])]);
    const onDisk = readdirSync(DERIVED);
    expect(onDisk.filter((f) => !listed.has(f))).toEqual([]);
    expect([...listed].filter((f) => !onDisk.includes(f))).toEqual([]);
  });
});

describe('the scene index and files', () => {
  it('is the empty set when nothing has been derived', () => {
    expect(packScenes(mkdtempSync(join(tmpdir(), 'scenes-')))).toEqual({ json: '{"version":1,"scenes":[]}', files: [] });
  });

  it('keeps only the titles inline and pairs each indexed image with its original bytes', () => {
    const { json, files } = packScenes(DERIVED);
    expect(json).toBeDefined();
    expect(json).not.toContain('</');
    const scenes = readSceneData({ getElementById: () => ({ textContent: json }) });
    expect([...scenes.keys()]).toEqual(index!.scenes.map(s => s.id));
    const shipped = new Map(files.map(f => [f.name, f.src]));
    const used = new Set<string>();
    for (const s of index!.scenes) {
      const url = (file: string) => {
        const src = join(DERIVED, file);
        const data = readFileSync(src);
        if (s.id === 'title' || s.id === 'title-tall') return 'data:image/webp;base64,' + data.toString('base64');
        const hash = createHash('sha256').update(data).digest('hex').slice(0, 8);
        const name = file.replace(/\.webp$/, '.' + hash + '.webp');
        expect(shipped.get(name)).toBe(src);
        used.add(name);
        return 'scenes/' + name;
      };
      expect(scenes.get(s.id)).toEqual({
        ...s, base: url(s.base),
        variants: Object.fromEntries(Object.entries(s.variants).map(([k, v]) => [k, url(v)])),
        layers: Object.fromEntries(Object.entries(s.layers).map(([k, l]) => [k, { href: url(l.file), bounds: l.bounds }])),
      });
    }
    expect(shipped.size).toBe(files.length);
    expect(used).toEqual(new Set(shipped.keys()));
    expect(files.length).toBe(readdirSync(DERIVED).filter(f => f.endsWith('.webp')).length - 2);
    const bytes = files.reduce((n, f) => n + readFileSync(f.src).length, 0);
    expect(bytes).toBeLessThanOrEqual(SCENE_BUDGET);
    expect(() => checkSceneBudget(bytes)).not.toThrow();
  });

  it('allows 1.25 MiB in one scenes folder and rejects one byte more', () => {
    expect(() => checkSceneBudget(1_310_720)).not.toThrow();
    expect(() => checkSceneBudget(1_310_721)).toThrow(/scene.*1\.25 MiB/);
  });
});

describe('the Regulars\' scenes', () => {
  it('packs title-tall and tv-parlor at their intended scales', () => {
    expect(SCENE_SCALE('title-tall')).toBe(0.5);
    expect(SCENE_SCALE('tv-parlor')).toBe(0.75);
    const d = JSON.parse(packScenes(DERIVED).json) as { scenes: { id: string; window?: Box }[] };
    expect(d.scenes.map((s) => s.id)).toEqual(expect.arrayContaining(['title-tall', 'tv-parlor']));
    expect((entry('tv-parlor') as Indexed & { window?: Box }).window).toEqual([681 / 4, 207 / 4, 549 / 4, 422 / 4]);
    expect(entry('title-tall')!.units).toEqual([680, 510]);
  });
});
