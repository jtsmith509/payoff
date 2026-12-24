/**
 * The painted finishes' derived copies (BACKLOG 76, finishes): every painting the art brief names is in the index,
 * every layer it lists exists inside its pack and the canvas, files are content-hashed, every head has the colours the
 * game tints with, and the folder stays inside its size budget.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { portraitParts } from '../src/art';
import { MASKED_NAMED, NAMED_PORTRAITS } from '../src/portraits';
import { headColours, maskColour } from '../art/derive-finishes';

const ART = join(__dirname, '../art');
const DIR = join(ART, 'finishes/derived');
interface Rect { x: number; y: number; w: number; h: number }
interface Layer { file: string; src: Rect; at: [number, number] }
interface Head { file: string; src: Rect; chin: [number, number]; crown: [number, number]; skin: string; mask?: string }
interface Figure { ink: Layer; skin?: Layer; trunks?: Layer; over?: Layer; overSkin?: Layer; overTrunks?: Layer; head: { chin: [number, number]; crown: [number, number] } }
interface Painting { id: string; hit: number; base: Layer; thin?: Layer; react: Layer; ropes: Layer; cage?: Layer; ref: Layer; figures: { a: Record<string, Figure>; b: Record<string, Figure> } }
interface Index { version: 1; size: [number, number]; paintings: Record<string, Painting | { same: string; hit: number }>; heads: Record<string, Head> }

const idx = JSON.parse(readFileSync(join(DIR, 'index.json'), 'utf8')) as Index;
const manifest = JSON.parse(readFileSync(join(ART, 'finishes/manifest.json'), 'utf8')) as { heads: { portrait: string }[] };
const portraits = JSON.parse(readFileSync(join(ART, 'portraits/derived/index.json'), 'utf8')) as { pool: { key: string; masked: boolean }[] };
const overrides = JSON.parse(readFileSync(join(ART, 'finishes/colours.json'), 'utf8')) as Record<string, { skin?: string }>;
const stem = (p: string) => p.replace(/^.*\//, '').replace(/\.webp$/, '');

/** Every layer the index lists, painting figures and shared layers alike, with a label for failures. */
function layers(): [string, Layer][] {
  const out: [string, Layer][] = [];
  for (const [id, p] of Object.entries(idx.paintings)) {
    if ('same' in p) continue;
    for (const k of ['base', 'thin', 'react', 'ropes', 'cage', 'ref'] as const) if (p[k]) out.push([`${id}.${k}`, p[k]!]);
    for (const fig of ['a', 'b'] as const) {
      for (const [build, f] of Object.entries(p.figures[fig])) {
        for (const k of ['ink', 'skin', 'trunks', 'over', 'overSkin', 'overTrunks'] as const) if (f[k]) out.push([`${id}.${fig}.${build}.${k}`, f[k]!]);
      }
    }
  }
  return out;
}

describe('the painted finishes\' derived copies', () => {
  it('has every painting the brief names', () => {
    for (const k of ['belt', 'knee', 'slam', 'tap', 'stoppage', 'decisive', 'called_off']) {
      for (const n of [1, 2]) expect(idx.paintings[`${k}-${n}`], `${k}-${n}`).toBeDefined();
    }
    expect(idx.paintings['slam-2']).toEqual({ same: 'knee-2', hit: expect.any(Number) });
    expect(idx.paintings['decisive-2']).toEqual({ same: 'knee-2', hit: expect.any(Number) });
    expect(idx.size).toEqual([720, 432]);
  });

  it('gives every figure of a full painting all five builds, its head points inside the canvas', () => {
    for (const [id, p] of Object.entries(idx.paintings)) {
      if ('same' in p) continue;
      for (const fig of ['a', 'b'] as const) {
        expect(Object.keys(p.figures[fig]).sort(), `${id}.${fig}`).toEqual(['giant', 'heavy', 'lean', 'light', 'strong']);
        for (const f of Object.values(p.figures[fig])) for (const [x, y] of [f.head.chin, f.head.crown]) {
          expect(x).toBeGreaterThanOrEqual(0); expect(x).toBeLessThanOrEqual(720);
          expect(y).toBeGreaterThanOrEqual(0); expect(y).toBeLessThanOrEqual(432);
        }
      }
    }
  });

  it('has every layer file, its rect inside the pack and its placement inside the canvas', async () => {
    const { default: sharp } = await import('sharp');
    const sizes = new Map<string, { width: number; height: number }>();
    const size = async (file: string) => {
      if (!sizes.has(file)) { const m = await sharp(join(DIR, file)).metadata(); sizes.set(file, { width: m.width!, height: m.height! }); }
      return sizes.get(file)!;
    };
    const all: [string, string, Rect, [number, number] | null][] = [
      ...layers().map(([n, l]) => [n, l.file, l.src, l.at] as [string, string, Rect, [number, number]]),
      ...Object.entries(idx.heads).map(([k, h]) => [`head ${k}`, h.file, h.src, null] as [string, string, Rect, null]),
    ];
    for (const [name, file, r, at] of all) {
      expect(existsSync(join(DIR, file)), `${name}: ${file}`).toBe(true);
      const pack = await size(file);
      expect(r.w, name).toBeGreaterThan(0); expect(r.h, name).toBeGreaterThan(0);
      expect(r.x, name).toBeGreaterThanOrEqual(0); expect(r.y, name).toBeGreaterThanOrEqual(0);
      expect(r.x + r.w, name).toBeLessThanOrEqual(pack.width); expect(r.y + r.h, name).toBeLessThanOrEqual(pack.height);
      if (at) {
        expect(at[0], name).toBeGreaterThanOrEqual(0); expect(at[1], name).toBeGreaterThanOrEqual(0);
        expect(at[0] + r.w, name).toBeLessThanOrEqual(720); expect(at[1] + r.h, name).toBeLessThanOrEqual(432);
      }
    }
  });

  it('carries an 8-hex content hash in every file name, and no file the index does not list', () => {
    const listed = new Set([...layers().map(([, l]) => l.file), ...Object.values(idx.heads).map((h) => h.file)]);
    for (const f of listed) expect(f).toMatch(/\.[0-9a-f]{8}\.webp$/);
    expect(readdirSync(DIR).filter((f) => f !== 'index.json').sort()).toEqual([...listed].sort());
  });

  it('has a head for exactly every delivered cutout, each with a skin colour and each masked man a mask colour', () => {
    const stems = manifest.heads.map((h) => stem(h.portrait)).sort();
    // Not a literal: a head added to the manifest is a head here. Each stem is one portrait, named or pooled, once.
    expect(stems).toHaveLength(manifest.heads.length);
    expect(new Set(stems).size).toBe(stems.length);
    const known = new Set<string>([...NAMED_PORTRAITS.map((n) => n.key), ...portraits.pool.map((e) => e.key)]);
    for (const k of stems) expect(known.has(k), k).toBe(true);
    expect(Object.keys(idx.heads).sort()).toEqual(stems);
    const masked = new Set([...MASKED_NAMED, ...portraits.pool.filter((e) => e.masked).map((e) => e.key)].filter((k) => stems.includes(k)));
    expect(masked.size).toBe(14);
    for (const [k, h] of Object.entries(idx.heads)) {
      expect(h.skin, k).toMatch(/^#[0-9a-f]{6}$/);
      if (masked.has(k)) { expect(h.mask, k).toMatch(/^#[0-9a-f]{6}$/); }
      else expect(h.mask, k).toBeUndefined();
    }
  });

  it('keeps each head\'s chin below its crown', () => {
    for (const [k, h] of Object.entries(idx.heads)) expect(h.chin[1], k).toBeGreaterThan(h.crown[1]);
  });

  it('stays under 9.5 MB and 400 files', () => {
    const files = readdirSync(DIR).filter((f) => f.endsWith('.webp'));
    const bytes = files.reduce((n, f) => n + statSync(join(DIR, f)).size, 0);
    expect(files.length).toBeLessThanOrEqual(400);
    expect(bytes).toBeLessThanOrEqual(9.5 * 1024 * 1024);
  });
});

/** COMPOSITE.md's swatches for the pool's painted skin categories. */
const CATEGORY_SKIN: Record<string, string> = { light: '#e9bd94', medium: '#d9a274', tan: '#c4885a', brown: '#a56b43', dark: '#7b4b2c' };

describe('a head\'s skin', () => {
  const castId = (key: string) => NAMED_PORTRAITS.find((n) => n.key === key)!.id;
  const poolSkin = (key: string) => (portraits.pool as unknown as { key: string; skin: string }[]).find((e) => e.key === key)!.skin;

  it('is the portrait\'s own swatch for a named man', () => {
    const want: Record<string, string> = { 'abe-slade': '#d9a274', 'ed-easton': '#f3d5b9', 'flash-radford': '#e9bd94', 'midnight-condor': '#d9a274' };
    for (const [k, skin] of Object.entries(want)) {
      expect(portraitParts(castId(k)).skin, k).toBe(skin);
      if (!overrides[k]?.skin) expect(idx.heads[k]!.skin, k).toBe(portraitParts(castId(k)).skin);
    }
    for (const n of NAMED_PORTRAITS) if (idx.heads[n.key] && !overrides[n.key]?.skin) expect(idx.heads[n.key]!.skin, n.key).toBe(portraitParts(castId(n.key)).skin);
  });

  it('matches the portrait where the drawn swatch did not', () => {
    // The seeded swatch predates the portraits. These five were plainly lighter or darker than the painted man.
    const want: Record<string, string> = {
      'cliff-calder': CATEGORY_SKIN.brown!, 'lefty-logan': CATEGORY_SKIN.dark!, 'otto-rourke': CATEGORY_SKIN.light!, 'sunny-sam-hale': CATEGORY_SKIN.medium!, 'vern-graves': CATEGORY_SKIN.light!,
    };
    for (const [k, skin] of Object.entries(want)) expect(idx.heads[k]!.skin, k).toBe(skin);
  });

  it('is the painted category\'s swatch for a pool head', () => {
    expect(idx.heads['w-strong-u30-01']!.skin).toBe('#a56b43');
    expect(idx.heads['w-lean-u30-01']!.skin).toBe('#e9bd94');
    for (const e of portraits.pool) {
      if (!idx.heads[e.key] || overrides[e.key]?.skin) continue;
      expect(idx.heads[e.key]!.skin, e.key).toBe(CATEGORY_SKIN[poolSkin(e.key)]);
    }
  });

  it('is overridden by colours.json, and the mask stays sampled', () => {
    const sampled = { skin: '#d9a274', source: 'portrait', mask: '#c9a227' };
    expect(headColours('x', sampled, { x: { skin: '#112233' } })).toEqual({ skin: '#112233', source: 'override', mask: '#c9a227' });
    expect(headColours('x', sampled, { x: { mask: '#445566' } })).toEqual({ skin: '#d9a274', source: 'portrait', mask: '#445566' });
    expect(headColours('x', sampled, {})).toEqual({ skin: '#d9a274', source: 'portrait', mask: '#c9a227' });
  });

  it('maskColour: the saturated pixels\' median, else the band\'s grey, and never NaN for an empty band', () => {
    const red = Array.from({ length: 300 }, () => [200, 20, 30]);
    expect(maskColour(red)).toBe('#c8141e');
    const grey = Array.from({ length: 10 }, () => [100, 100, 100]);
    expect(maskColour(grey)).toBe('#646464');
    expect(maskColour([])).toBe('#808080');
  });

  it('keeps a sampled mask on midnight-condor', () => {
    expect(idx.heads['midnight-condor']!.mask).toMatch(/^#[0-9a-f]{6}$/);
  });
});
