import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// The fight-poster tokens (spec §7): light and night, each pair readable at WCAG AA, the night set the same in both
// places it is declared, and the old tokens remapped onto the poster ones so every old page takes the paper and inks.
const html = readFileSync(join(__dirname, '../src/page.html'), 'utf8');

/** The text of the first `{...}` block that follows `opener`. */
function block(opener: string): string {
  const at = html.indexOf(opener);
  if (at < 0) throw new Error(`page.html has no ${opener}`);
  const open = html.indexOf('{', at + opener.length - 1);
  let depth = 0;
  for (let i = open; i < html.length; i++) {
    if (html[i] === '{') depth++;
    else if (html[i] === '}' && --depth === 0) return html.slice(open + 1, i);
  }
  throw new Error(`unclosed ${opener}`);
}
const decls = (body: string, re: RegExp): Record<string, string> => {
  const out: Record<string, string> = {};
  for (const m of body.matchAll(re)) out[m[1]!] = m[2]!.trim();
  return out;
};
const props = (body: string, prefix: string) => decls(body, new RegExp(`(--${prefix}[a-z-]*):\\s*([^;]+);`, 'g'));

// The first of each is the token block (the later ones belong to the materials).
const light = block(':root {');
const nightMedia = block('@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) {');
const nightForced = block(':root[data-theme="dark"] {');

const lum = (hex: string): number => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
};
const ratio = (a: string, b: string): number => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
};
const PAIRS: ReadonlyArray<[string, string]> = [
  ['p-ink', 'p-paper'], ['p-ink', 'p-card'], ['p-ink', 'p-tab'], ['p-muted', 'p-paper'],
  ['p-red', 'p-paper'], ['p-red', 'p-card'], ['p-red', 'p-tab'], ['p-on-red', 'p-red'],
  ['p-on-ink', 'p-ink'], ['p-gold', 'p-ink'], ['p-ok', 'p-paper'],
  // The top bar's band (hub T4): navy in both versions, so night's cream ink can't invert it. Gold on it is a rule only.
  ['p-on-band', 'p-band'],
];

describe('the poster tokens', () => {
  const sets = { light: props(light, 'p-'), night: props(nightMedia, 'p-') };
  for (const [name, set] of Object.entries(sets)) {
    it(`${name}: every pair reaches 4.5:1`, () => {
      for (const [fg, bg] of PAIRS) {
        expect(set[`--${fg}`], `${name} --${fg}`).toMatch(/^#[0-9a-f]{6}$/i);
        expect(set[`--${bg}`], `${name} --${bg}`).toMatch(/^#[0-9a-f]{6}$/i);
        expect(ratio(set[`--${fg}`]!, set[`--${bg}`]!), `${name} ${fg} on ${bg}`).toBeGreaterThanOrEqual(4.5);
      }
    });
  }
  it('the light set declares the stock and the shadow too', () => {
    expect(sets.light['--p-stock']).toBeDefined();
    expect(sets.light['--p-shadow']).toBeDefined();
  });
  it('night declares the same values under the system setting and the forced theme', () => {
    expect(props(nightForced, 'p-')).toEqual(sets.night);
    expect(Object.keys(sets.night).length).toBeGreaterThanOrEqual(10);
  });
  it('the old tokens are references to the poster ones, in both versions', () => {
    for (const [name, body] of [['light', light], ['night', nightMedia], ['forced night', nightForced]] as const) {
      const old = decls(body, /(--(?:bg|surface|ink|accent)):\s*([^;]+);/g);
      for (const k of ['--bg', '--surface', '--ink', '--accent']) expect(old[k], `${name} ${k}`).toMatch(/^var\(--p-[a-z-]+\)$/);
    }
  });
});
