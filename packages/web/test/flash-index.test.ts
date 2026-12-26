import { packText } from '../src/packText';
/**
 * The match show's flash copies (Task 1): the page's reader of the embedded index, the folder beside the page, and the
 * committed derived index against the art's manifest (every frame, build and insert part present, every file there).
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { flashBase, flashFiles, readFlashIndex, type FlashFrame, type FlashId, type FlashIndex } from '../src/flash-index';

const ART = join(__dirname, '../art/flashes');
const DIR = join(ART, 'derived');
const idx = JSON.parse(readFileSync(join(DIR, 'index.json'), 'utf8')) as FlashIndex;
const manifest = JSON.parse(readFileSync(join(ART, 'manifest.json'), 'utf8')) as { flashes: { id: string; kind: string; sound: string }[] };
const IDS: FlashId[] = ['lockup', 'strike', 'hold', 'nearfall', 'comeback', 'cheat', 'bell', 'chop', 'mat', 'count', 'crowd', 'crowd-hush', 'crowd-two'];
const BUILDS = ['light', 'heavy', 'giant', 'lean', 'strong'] as const;
const doc = (text: string | null) => ({ getElementById: (id: string) => (id === 'flash-data' && text !== null ? { textContent: text } : null) });

describe('readFlashIndex', () => {
  it('is null for a missing node and for bad JSON, and the index for good JSON', () => {
    expect(readFlashIndex(null)).toBeNull();
    expect(readFlashIndex(doc(null))).toBeNull();
    expect(readFlashIndex(doc('{nope'))).toBeNull();
    expect(readFlashIndex(doc('{"version":2,"frames":{}}'))).toBeNull();
    expect(readFlashIndex(doc(JSON.stringify(idx)))).toEqual(idx);
    expect(readFlashIndex(doc(packText(JSON.stringify(idx))))).toEqual(idx);
  });
});

describe('flashBase', () => {
  it('serves from the site root on the game host and on pinned builds, beside the page elsewhere', () => {
    expect(flashBase({ hostname: 'payoffwrestling.com' })).toBe('/flashes/');
    expect(flashBase({ hostname: 'x.dev', pathname: '/b/abc/' })).toBe('/flashes/');
    expect(flashBase({ hostname: 'claude.ai' })).toBe('flashes/');
  });
});

describe('the committed derived index', () => {
  const frames = IDS.map((id) => [id, idx.frames[id]] as const);

  it('is 720 x 432 and holds all thirteen frames, each with its manifest sound and kind', () => {
    expect(idx.size).toEqual([720, 432]);
    expect(Object.keys(idx.frames).sort()).toEqual([...IDS].sort());
    for (const m of manifest.flashes) {
      const f = idx.frames[m.id as FlashId];
      expect(f.sound, m.id).toBe(m.sound);
      expect(f.kind, m.id).toBe(m.kind);
    }
  });

  it.each(frames)('%s names files that exist, and a wide frame has every build for both fighters', (_id, f: FlashFrame) => {
    for (const file of flashFiles(f)) expect(existsSync(join(DIR, file)), file).toBe(true);
    if (f.kind === 'wide') {
      expect(f.figures && f.ref && f.order).toBeTruthy();
      for (const side of ['a', 'b'] as const) expect(Object.keys(f.figures![side]).sort()).toEqual([...BUILDS].sort());
    }
  });

  it('names the arm drawn over both bodies among the lock-up\'s files', () => {
    const f = idx.frames.lockup, files = flashFiles(f);
    for (const b of BUILDS) {
      expect(f.figures!.a[b]!.front, b).toBeUndefined();
      for (const l of [f.figures!.b[b]!.front, f.figures!.b[b]!.frontSkin]) expect(files, b).toContain(l!.file);
    }
  });

  it('holds the Regulars\' two crowd inserts, each with a thin version', () => {
    expect(idx.frames['crowd-hush']).toMatchObject({ kind: 'insert', sound: 'hush' });
    expect(idx.frames['crowd-hush'].thin).toBeTruthy();
    expect(idx.frames['crowd-two']).toMatchObject({ kind: 'insert', sound: 'groan' });
    expect(idx.frames['crowd-two'].thin).toBeTruthy();
    expect(idx.frames.crowd.sound).toBe('pop');
  });

  it('has the women\'s inserts for the chop and the mat', () => {
    expect(idx.frames.chop.parts?.b?.w).toBeTruthy();
    expect(idx.frames.mat.parts?.b?.w).toBeTruthy();
  });
});

describe('the flash heads', () => {
  it('ships a registered pair of ink views for each painted portrait, with only its hashed strip beside the page', async () => {
    const { default: sharp } = await import('sharp');
    const { createHash } = await import('node:crypto');
    const painted = JSON.parse(readFileSync(join(ART, '../finishes/manifest.json'), 'utf8')).heads as { portrait: string; file: string }[];
    const ink = JSON.parse(readFileSync(join(ART, 'manifest.json'), 'utf8')).heads as typeof painted;
    expect(Array.isArray(ink)).toBe(true);
    expect(ink.map(({ file, portrait }) => ({ file, portrait }))).toEqual(painted.map(({ file, portrait }) => ({ file, portrait })));
    expect(Object.keys(idx.heads!).length).toBe(painted.length);
    for (const { file, portrait } of ink) {
      const key = portrait.split('/').pop()!.replace(/\.webp$/, '');
      const h = idx.heads![key]!;
      expect(existsSync(join(ART, file)), file).toBe(true);
      const buf = readFileSync(join(DIR, h.file));
      expect(h.file).toBe(`ink-${key}.${createHash('sha256').update(buf).digest('hex').slice(0, 8)}.webp`);
      const { a, b } = h.src;
      const { width, height } = await sharp(buf).metadata();
      expect(a.x + a.w).toBeLessThan(b.x);
      expect(b.x + b.w).toBe(width);
      expect(a.h).toBe(height);
      expect(h.chin[1]).toBeGreaterThan(h.crown[1]);
      const views = await Promise.all([a, b].map(s => sharp(buf)
        .extract({ left: s.x, top: s.y, width: s.w, height: s.h }).raw().toBuffer()));
      expect(views[0]!.equals(views[1]!), key).toBe(false);
      const flipped = await sharp(buf).extract({ left: a.x, top: a.y, width: a.w, height: a.h }).flop().raw().toBuffer();
      expect(flipped.equals(views[1]!), key).toBe(false);
    }
  });

  it('ships a straining face beside every resting one, cut on the same marks and in the same tone (I536)', async () => {
    const { default: sharp } = await import('sharp');
    for (const [key, h] of Object.entries(idx.heads!)) {
      expect(h.strain, key).toMatch(new RegExp(`^ink-${key}-strain\\.[0-9a-f]{8}\\.webp$`));
      const [rest, strain] = await Promise.all([h.file, h.strain!].map((f) => sharp(join(DIR, f)).ensureAlpha().raw().toBuffer({ resolveWithObject: true })));
      expect([strain!.info.width, strain!.info.height], key).toEqual([rest!.info.width, rest!.info.height]);
      let edge = 0, face = 0;
      for (let i = 0; i < rest!.data.length; i += 4) {
        if (Math.abs(rest!.data[i + 3]! - strain!.data[i + 3]!) > 24) edge++;
        if (rest!.data[i + 3]! > 200 && Math.abs(rest!.data[i]! - strain!.data[i]!) > 40) face++;
      }
      expect(edge, `${key}'s outline`).toBeLessThan(12);
      expect(face, `${key}'s expression`).toBeGreaterThan(20);
    }
  });
});
