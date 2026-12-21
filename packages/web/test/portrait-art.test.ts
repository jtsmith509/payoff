/**
 * The painted portraits' derivatives (BACKLOG 76): every master in the manifest has a 144 px head and a 300 × 400 bust
 * in `art/portraits/derived/`, listed in its index with the manifest's traits, and nothing stale is left beside them.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { headBox } from '../art/derive';
import { checkPageBudget, checkPortraitBudget, packPortraits, PAGE_BUDGET, PORTRAIT_BUDGET } from '../art/pack';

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

describe('the portrait index and files', () => {
  it('keeps every key and trait inline and names the original WebPs by their contents', () => {
    const { json, files } = packPortraits(DERIVED);
    expect(json).toBeDefined();
    expect(json.includes('data:')).toBe(false);
    expect(json).not.toContain('</');
    type Index = Record<'named' | 'pool' | 'staff', { key: string; head: string; bust: string }[]>;
    const source = JSON.parse(readFileSync(join(DERIVED, 'index.json'), 'utf8')) as Index;
    const index = JSON.parse(json) as Index & { version: number };
    expect(index.version).toBe(1);
    const shipped = new Map(files.map(f => [f.name, f.src]));
    let bytes = 0;
    for (const set of ['named', 'pool', 'staff'] as const) {
      expect(index[set]).toEqual(source[set].map(e => {
        const entry = { ...e };
        for (const part of ['head', 'bust'] as const) {
          const src = join(DERIVED, e[part]);
          const data = readFileSync(src);
          const hash = createHash('sha256').update(data).digest('hex').slice(0, 8);
          entry[part] = `${e.key}.${part}.${hash}.webp`;
          expect(shipped.get(entry[part])).toBe(src);
          bytes += data.length;
        }
        return entry;
      }));
    }
    expect(shipped.size).toBe(files.length);
    expect(files.length).toBe(readdirSync(DERIVED).filter(f => f.endsWith('.webp')).length);
    expect(bytes).toBeLessThanOrEqual(PORTRAIT_BUDGET);
    expect(() => checkPortraitBudget(bytes)).not.toThrow();
  });
  it('is the empty set when nothing has been derived', () => {
    const dir = mkdtempSync(join(tmpdir(), 'portraits-'));
    const { json, files } = packPortraits(dir);
    expect(JSON.parse(json)).toEqual({ version: 1, named: [], pool: [], staff: [] });
    expect(files).toEqual([]);
  });
  it('allows 3.5 MiB of portrait files and rejects one byte more', () => {
    expect(PORTRAIT_BUDGET).toBe(3_670_016);
    expect(() => checkPortraitBudget(3_670_016)).not.toThrow();
    expect(() => checkPortraitBudget(3_670_017)).toThrow(/portrait.*3\.5 MiB/);
  });
  it('counts UTF-8 bytes against the interim 4.5 MiB page budget', () => {
    expect(PAGE_BUDGET).toBe(4_718_592);
    const page = 'x'.repeat(4_718_589) + '★';
    expect(() => checkPageBudget(page)).not.toThrow();
    expect(() => checkPageBudget(page + 'x')).toThrow(/page.*4\.5 MiB/);
  });
});
