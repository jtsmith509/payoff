/**
 * The opening's derived paintings (the opening-sequence plan Task 2): the committed index names every beat with a file,
 * each file is there with a content hash in its name, and together they stay within 1 MiB.
 */
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MASTERS } from '../art/derive-intro';
import { checkIntroBudget } from '../art/pack';
import { INTRO_BEATS, type IntroIndex } from '../src/intro';

const DIR = join(__dirname, '../art/intro/derived');

describe('the opening index', () => {
  it('packs the three opening actions from the ink series', () => {
    for (const id of ['lockup', 'chest', 'slam']) {
      expect(MASTERS[id]).toBe(`packages/web/art/intro/${id}.webp`);
      expect(existsSync(join(DIR, '..', id + '.webp'))).toBe(true);
    }
  });
  it('allows exactly 1 MiB beside the page and rejects even one extra byte', () => {
    expect(() => checkIntroBudget(1_048_576)).not.toThrow();
    expect(() => checkIntroBudget(1_048_577)).toThrow(/intro files total 1048577 bytes.*1 MiB/);
  });
  it('lists every beat with a file, each present and hashed, within 1 MiB', () => {
    expect(existsSync(join(DIR, 'index.json'))).toBe(true);
    const idx = JSON.parse(readFileSync(join(DIR, 'index.json'), 'utf8')) as IntroIndex;
    expect(idx.version).toBe(1);
    expect(Object.keys(idx.files).sort()).toEqual(INTRO_BEATS.filter((b) => b.file).map((b) => b.id).sort());
    let bytes = 0;
    for (const f of Object.values(idx.files)) {
      expect(f).toMatch(/^[a-z]+-[0-9a-f]{8}\.webp$/);
      expect(existsSync(join(DIR, f)), f).toBe(true);
      bytes += statSync(join(DIR, f)).size;
    }
    expect(bytes).toBeLessThanOrEqual(1048576);
  });
});
