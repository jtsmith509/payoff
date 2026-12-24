/**
 * The painted scenes on the page (BACKLOG 76, scenes): the packed block the build writes (`art/pack.ts`), read once,
 * and the game's words set on the paintings' blank signs. Every box is in the scene's game units. Words are set
 * in the display face, in capitals, in the sign's ink, and shrink to fit: they never leave their box.
 * Pure: strings in, strings out.
 */
import { esc } from './art';
import { artBase } from './finish-load';

// The original sandbox can still return from an old roster draft.
export const NEW_GAME_SCENES: Readonly<Record<string, { id: string; alt: string }>> = {
  'promotion-1952': { id: 'ng-promotion', alt: 'A green desk lamp lights an empty ledger beneath a road map with one town marked by a red pin.' },
  'road-to-december': { id: 'ng-road-to-december', alt: 'Fans wait in the snow as the clerk passes a ticket through the arena’s lighted box office window.' },
  'first-champion': { id: 'ng-first-champion', alt: 'A new championship belt rests on red velvet, its brass nameplate still blank beneath the crown.' },
  'channel-6': { id: 'ng-channel-6', alt: 'A wrestler in a red robe leans toward the interviewer’s microphone as a television camera rolls at ringside.' },
  'vacant-belt': { id: 'ng-vacant-belt', alt: 'The championship belt hangs over a ring post while two fans sit among rows of empty wooden chairs.' },
  'three-saturdays': { id: 'ng-three-saturdays', alt: 'A visiting star steps off the train with a suitcase and grins for the local photographer.' },
  'tv-bids': { id: 'ng-television-bids', alt: 'Two men talk between rival television trucks as cables run through the arena’s side door.' },
  'sandbox-year': { id: 'small-hall', alt: 'A small cinder-block hall at dusk, one window lit, a board out front saying Opening Night' },
};

export interface SceneTextBox { box: readonly [number, number, number, number]; ink: string; ground: string; vertical?: boolean }
export interface SceneEntry {
  id: string;
  units: readonly [number, number];
  base: string;
  variants: Readonly<Record<string, string>>;
  layers: Readonly<Record<string, { href: string; bounds: readonly [number, number, number, number] }>>;
  text: Readonly<Record<string, SceneTextBox>>;
  /** A frame's transparent window (the champion's frame), where the game sets a picture. */
  window?: readonly [number, number, number, number];
}

/** The scenes the page carries, by id: none when the block is missing, broken or another version. */
export function readSceneData(
  doc: { getElementById(id: string): { textContent: string | null } | null } | null,
  loc: { hostname: string; pathname?: string } = { hostname: '' },
): ReadonlyMap<string, SceneEntry> {
  const map = new Map<string, SceneEntry>();
  try {
    const data = JSON.parse(doc?.getElementById('scene-data')?.textContent ?? '') as { version?: unknown; scenes?: unknown };
    if (data.version !== 1 || !Array.isArray(data.scenes)) return map;
    const folder = artBase(loc, 'scenes');
    const path = (url: string) => url.replace(/^scenes\//, folder);
    for (const s of data.scenes as SceneEntry[]) {
      if (!s || typeof s.id !== 'string' || typeof s.base !== 'string') continue;
      if (folder === 'scenes/' || s.base.startsWith('data:')) { map.set(s.id, s); continue; }
      map.set(s.id, {
        ...s, base: path(s.base),
        variants: Object.fromEntries(Object.entries(s.variants).map(([k, v]) => [k, path(v)])),
        layers: Object.fromEntries(Object.entries(s.layers).map(([k, l]) => [k, { ...l, href: path(l.href) }])),
      });
    }
  } catch { /* no scenes: every scene draws in pixels */ }
  return map;
}

const f = (n: number) => n.toFixed(2);
/** The display face is condensed: a capital runs about this share of its size across. */
const GLYPH = 0.48;
const attrs = (t: SceneTextBox, size: number, cls = '') =>
  `class="scene-words${cls ? ` ${cls}` : ''}" font-size="${f(size)}" fill="${t.ink}" font-family="Big Shoulders Display, Arial Narrow, sans-serif" font-weight="800" text-anchor="middle" dominant-baseline="central"`;

/**
 * Words on a sign: one `<text>` a line, stacked and centred in the box, each line squeezed to 92% of the box when it
 * would run wider. A tall, narrow box (`vertical`) takes one letter a row.
 */
export function sceneText(t: SceneTextBox, lines: string | readonly string[]): string {
  const [x, y, w, h] = t.box;
  const list = (typeof lines === 'string' ? [lines] : lines).map((l) => l.toUpperCase());
  if (t.vertical) {
    const letters = [...list.join('')].filter((c) => c.trim());
    const size = Math.min(0.8 * w, (h / letters.length) * 0.85);
    return letters.map((c, i) => `<text x="${f(x + w / 2)}" y="${f(y + (h / letters.length) * (i + 0.5))}" ${attrs(t, size)}>${esc(c)}</text>`).join('');
  }
  const size = (h / list.length) * 0.78;
  return list.map((line, i) => {
    const squeeze = line.length * GLYPH * size > 0.92 * w ? ` textLength="${f(0.92 * w)}" lengthAdjust="spacingAndGlyphs"` : '';
    return `<text x="${f(x + w / 2)}" y="${f(y + (h / list.length) * (i + 0.5))}" ${attrs(t, size)}${squeeze}>${esc(line)}</text>`;
  }).join('');
}

/** How wide each letter runs, in thousandths of its size, in the display face at 800. */
const RUNS: Readonly<Record<string, number>> = {
  A: 443, B: 441, C: 455, D: 461, E: 382, F: 378, G: 457, H: 455, I: 216, J: 422, K: 458, L: 374, M: 690, N: 508, O: 462, P: 436,
  Q: 462, R: 444, S: 441, T: 384, U: 453, V: 456, W: 732, X: 436, Y: 430, Z: 388, 1: 256, ' ': 217, '.': 238, ',': 240, "'": 190,
};
const run = (c: string) => (RUNS[c] ?? 470) / 1000;
/** A steady number from -1 to 1 for one letter in one place, so a sign is a little uneven and the same on every redraw. */
function nudge(key: string): number {
  let n = 2166136261;
  for (let i = 0; i < key.length; i++) n = Math.imul(n ^ key.charCodeAt(i), 16777619);
  n = Math.imul(n ^ (n >>> 15), 2246822507);
  return ((n ^ (n >>> 13)) >>> 0) / 2147483648 - 1;
}

/**
 * A line of the marquee's bill (I504), hung on the rails painted behind it: one `<text>`, so it's read as a line, with
 * every letter placed on its own. They're spaced by width, a hair off level and square, and shrink to stay on the glass.
 */
export function railLine(t: SceneTextBox, line: string): string {
  const [x, y, w, h] = t.box;
  const letters = [...line.toUpperCase()], gap = 0.095;
  const long = letters.reduce((a, c) => a + run(c) + gap, -gap);
  const size = Math.min(0.86 * h, (0.94 * w) / Math.max(long, 1));
  let at = x + (w - long * size) / 2;
  const xs: string[] = [], ys: string[] = [], tilt: string[] = [];
  letters.forEach((c, k) => {
    xs.push(f(at + (run(c) / 2 + 0.018 * nudge(`x${k}${c}${line}`)) * size));
    ys.push(f(y + h / 2 + 0.022 * size * nudge(`y${k}${c}${line}`)));
    tilt.push((1.6 * nudge(`r${k}${c}${line}`)).toFixed(1));
    at += (run(c) + gap) * size;
  });
  return `<text x="${xs.join(' ')}" y="${ys.join(' ')}" rotate="${tilt.join(' ')}" ${attrs(t, size)}>${esc(letters.join(''))}</text>`;
}

/**
 * A word as marquee letters: one `<text>` a letter, each centred in an equal tile (0.62 of the box's height wide, or
 * narrower so the word fits), set from the box's start, middle or end. With `cls`, each letter takes that class and
 * `--i`, its number counted on from `slots.from`, so the change of bill can put a new name up a letter at a time;
 * `slots.count` sizes the tiles by another word's length, so two names share one tile width.
 */
/** Where `letterTiles` puts each letter's centre, and the tile's width. */
export function tileCentres(t: SceneTextBox, word: string, align: 'start' | 'middle' | 'end', count = 0): { slot: number; xs: number[] } {
  const [x, , w, h] = t.box;
  const n = [...word].length;
  const slot = Math.min(0.62 * h, w / Math.max(n, count, 1));
  const run = slot * n;
  const start = align === 'start' ? x : align === 'end' ? x + w - run : x + (w - run) / 2;
  return { slot, xs: Array.from({ length: n }, (_, k) => start + slot * (k + 0.5)) };
}

export function letterTiles(
  t: SceneTextBox, word: string, align: 'start' | 'middle' | 'end',
  cls?: (k: number) => string, slots?: { from: number; count: number },
): string {
  const [, y, , h] = t.box;
  const letters = [...word.toUpperCase()];
  const { slot, xs } = tileCentres(t, word.toUpperCase(), align, slots?.count);
  const size = 0.78 * Math.min(h, slot / 0.62);
  return letters.map((c, k) => {
    if (!c.trim()) return '';
    const extra = cls ? ` style="--i:${(slots?.from ?? 0) + k}"` : '';
    const tilt = (1.3 * nudge(`r${k}${c}${word}`)).toFixed(1), drop = 0.016 * size * nudge(`y${k}${c}${word}`);
    return `<text x="${f(xs[k]!)}" y="${f(y + h / 2 + drop)}" rotate="${tilt}" ${attrs(t, size, cls?.(k) ?? '')}${extra}>${esc(c)}</text>`;
  }).join('');
}
