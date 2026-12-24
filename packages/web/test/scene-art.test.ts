/**
 * The painted scenes' copies (BACKLOG 76): every packed scene has its base, variants and layers in
 * `art/scenes/derived/` at its scale, listed in the index with its boxes in game units, and nothing
 * stale or unlisted beside them.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { SCENE_IDS, SCENE_SCALE } from '../art/derive-scenes';
import { SCENARIOS } from '../src/scenarios';
import { NEW_GAME_SCENES, readSceneData } from '../src/scenes';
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
  it('packs batches 1–4, the Regulars and the New Game paintings, sorted', () => {
    expect([...SCENE_IDS].sort()).toEqual(['arena-inside', 'bld-cedar-falls-legion', 'bld-fairview-arena', 'bld-lone-pine-grange',
      'bld-millbrook-armory', 'card-stock', 'champion-frame', 'classic-sheet', 'classic-skyline', 'clipping-apron', 'courier-ring',
      'harbor-venue', 'marquee-close', 'ng-channel-6', 'ng-first-champion', 'ng-promotion', 'ng-road-to-december',
      'ng-television-bids', 'ng-three-saturdays', 'ng-vacant-belt', 'road', 'small-hall', 'title', 'title-tall', 'tv-parlor', 'wall-bare', 'wallpaper']);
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
      const unit = id === 'road' ? 10 : ['small-hall', 'bld-fairview-arena', 'bld-cedar-falls-legion', 'bld-lone-pine-grange'].includes(id) ? 3 : 4;
      expect(e.units).toEqual([size[0] / unit, size[1] / unit]);
    }
    const dims = async (id: string) => { const m = await sharp(join(DERIVED, entry(id)!.base)).metadata(); return [m.width, m.height]; };
    expect(await dims('harbor-venue')).toEqual([1200, 270]);
    expect(await dims('title')).toEqual([1360, 360]);
    expect(await dims('road')).toEqual([1500, 360]);
  });

  it('gives each New Game choice its painting and accessible name, keeping the old sandbox hall', () => {
    expect(SCENARIOS.map(({ id }) => [id, NEW_GAME_SCENES[id]?.id, NEW_GAME_SCENES[id]?.alt])).toEqual([
      ['promotion-1952', 'ng-promotion', 'A green desk lamp lights an empty ledger beneath a road map with one town marked by a red pin.'],
      ['road-to-december', 'ng-road-to-december', 'Fans wait in the snow as the clerk passes a ticket through the arena’s lighted box office window.'],
      ['first-champion', 'ng-first-champion', 'A new championship belt rests on red velvet, its brass nameplate still blank beneath the crown.'],
      ['channel-6', 'ng-channel-6', 'A wrestler in a red robe leans toward the interviewer’s microphone as a television camera rolls at ringside.'],
      ['vacant-belt', 'ng-vacant-belt', 'The championship belt hangs over a ring post while two fans sit among rows of empty wooden chairs.'],
      ['three-saturdays', 'ng-three-saturdays', 'A visiting star steps off the train with a suitcase and grins for the local photographer.'],
      ['tv-bids', 'ng-television-bids', 'Two men talk between rival television trucks as cables run through the arena’s side door.'],
      ['sandbox-year', 'small-hall', 'A small cinder-block hall at dusk, one window lit, a board out front saying Opening Night'],
    ]);
  });

  it('delivers seven 1600 × 800 frames and just three matching transparent layers', async () => {
    const frames = index!.scenes.filter(s => s.id.startsWith('ng-'));
    expect(frames).toHaveLength(7);
    expect(frames.flatMap(s => Object.keys(s.layers).map(layer => [s.id, layer]))).toEqual([
      ['ng-road-to-december', 'snow'], ['ng-television-bids', 'leaves'], ['ng-three-saturdays', 'steam'],
    ]);
    for (const frame of frames) {
      for (const file of [frame.base, ...Object.values(frame.layers).map(l => l.file)]) {
        const { width, height, hasAlpha } = await sharp(join(DERIVED, file)).metadata();
        expect([width, height, hasAlpha]).toEqual([1600, 800, file !== frame.base]);
      }
    }
  });

  it('keeps the boxes in game units', () => {
    expect(entry('harbor-venue')!.units).toEqual([400, 90]);
    expect(entry('harbor-venue')!.text['marquee-1']!.box).toEqual([47.75, 39, 62, 5]);
    expect(entry('road')!.units).toEqual([200, 48]);
    expect(entry('road')!.text.route!.box).toEqual([125.25, 10, 58, 11.5]);
    expect(entry('road')!.text.route!.ink).toBe('#F3EBDD');
    // Signs that never change are painted into the picture (I504): a scene keeps boxes only for words the page sets.
    expect(Object.keys(entry('harbor-venue')!.text)).toEqual(['marquee-1', 'marquee-2']);
    for (const id of ['bld-millbrook-armory', 'bld-fairview-arena', 'bld-cedar-falls-legion', 'bld-lone-pine-grange']) expect(entry(id)!.text).toEqual({});
    expect(entry('harbor-venue')!.variants).toEqual({ snow: 'harbor-venue-snow.webp' });
  });

  it('keeps an empty cream canvas between the ropes before the crowd comes in', async () => {
    const { data, info } = await sharp(join(DERIVED, entry('arena-inside')!.base))
      .extract({ left: 338, top: 144, width: 90, height: 15 }).greyscale().raw().toBuffer({ resolveWithObject: true });
    const dark = data.filter(v => v < 135).length;
    expect(dark / (info.width * info.height)).toBeLessThan(0.02);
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

  it('allows 1.5 MiB in one scenes folder and rejects one byte more', () => {
    expect(() => checkSceneBudget(1_572_864)).not.toThrow();
    expect(() => checkSceneBudget(1_572_865)).toThrow(/scene.*1\.5 MiB/);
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
