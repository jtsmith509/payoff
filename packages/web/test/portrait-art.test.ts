/**
 * The painted portraits' derivatives (BACKLOG 76): every master in the manifest has a 144 px head and a 300 × 400 bust
 * in `art/portraits/derived/`, listed in its index with the manifest's traits, and nothing stale is left beside them.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { headBox } from '../art/derive';

const ROOT = join(__dirname, '../art/portraits');
const DERIVED = join(ROOT, 'derived');
type Entry = Record<string, unknown> & { file: string };
const manifest = JSON.parse(readFileSync(join(ROOT, 'manifest.json'), 'utf8')) as { named: Entry[]; pool: Entry[]; staff?: Entry[] };
const keyOf = (file: string) => file.replace(/^.*\//, '').replace(/\.webp$/, '');

describe('the head crop', () => {
  it('takes a square 60% of the width, centred 50% across and 43% down', () => {
    expect(headBox(768, 1024)).toEqual({ left: 154, top: 210, size: 461 });
  });
  it('follows an entry\'s own crop: centre as fractions, side as a fraction of the width', () => {
    expect(headBox(768, 1024, [0.5, 0.4, 0.5])).toEqual({ left: 192, top: 218, size: 384 });
  });
  it('stays inside the image', () => {
    const b = headBox(768, 1024, [0.05, 0.05, 0.6]);
    expect(b.left).toBe(0);
    expect(b.top).toBe(0);
  });
});

describe('the derivatives', () => {
  const index = existsSync(join(DERIVED, 'index.json'))
    ? JSON.parse(readFileSync(join(DERIVED, 'index.json'), 'utf8')) as { version: number; named: Entry[]; pool: Entry[]; staff: Entry[] }
    : null;
  it('has an index', () => {
    expect(index?.version).toBe(1);
  });
  for (const set of ['named', 'pool', 'staff'] as const) {
    it(`lists every ${set} master with its traits and sized images`, async () => {
      const masters = manifest[set] ?? [];
      const listed = index?.[set] ?? [];
      expect(listed.map((e) => e.key)).toEqual(masters.map((m) => keyOf(m.file)).sort());
      for (const m of masters) {
        const e = listed.find((x) => x.key === keyOf(m.file))!;
        for (const [k, v] of Object.entries(m)) if (k !== 'file' && k !== 'pose' && k !== 'crop') expect(e[k], `${e.key}.${k}`).toEqual(v);
        const head = await sharp(join(DERIVED, e.head as string)).metadata();
        const bust = await sharp(join(DERIVED, e.bust as string)).metadata();
        expect([head.format, head.width, head.height], `${e.key} head`).toEqual(['webp', 144, 144]);
        expect([bust.format, bust.width, bust.height], `${e.key} bust`).toEqual(['webp', 300, 400]);
      }
    }, 60_000);
  }
  it('keeps nothing on disk that the index doesn\'t list, and lists nothing missing', () => {
    const files = readdirSync(DERIVED).filter((f) => f !== 'index.json').sort();
    const listed = [...(index?.named ?? []), ...(index?.pool ?? []), ...(index?.staff ?? [])].flatMap((e) => [e.head as string, e.bust as string]).sort();
    expect(files).toEqual(listed);
  });
});
