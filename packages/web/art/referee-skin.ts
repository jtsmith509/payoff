/**
 * The referee's skin (I536, backlog 235). The wrestlers' bodies are painted grey and take each man's own colour in the game.
 * The referee is painted whole: gold skin, highlights almost as pale as his shirt. Here, as the copies are made, his skin
 * moves to one of the wrestlers' five colours and its light comes down to theirs. His shirt, hair and buckle stay as painted.
 *
 * The skin is found by its gold. Light areas beside it count as skin when they're nearer to the gold than to plain cloth,
 * going round the ink lines and never across them.
 */
import { litSkin } from '../src/finish-draw';
import type { Pixels } from './raster';
import { lumaOf, mainTone } from './skin-tone';

/** `medium`, the commonest of the wrestlers' five skin colours. */
export const REFEREE_SKIN = '#d9a274';
/** How far his highlights go toward the paper: about where a wrestler's end up. */
const SHEEN = 0.75;
/**
 * How he's drawn. `gold` is how warm his paint is (red less blue). A patch of it `big` pixels wide is skin, and a smaller one is skin
 * within `near` pixels of a big one: fingers, an ear. Cream `cloth` pixels from any gold is cloth.
 */
export interface Drawn { gold: number; big: number; near: number; cloth: number }
const PAINTING: Drawn = { gold: 106, big: 1500, near: 60, cloth: 18 };
/** The sheets he stands on, under half that size and in a paler gold. */
export const STANDING: Drawn = { gold: 90, big: 120, near: 25, cloth: 8 };

export type Box = [x0: number, y0: number, x1: number, y1: number];
/** What the rule can't tell in one drawing, in the master's pixels: gold that is skin, and gold that isn't. */
export interface RefereeMarks { skin?: Box[]; leave?: Box[] }

/** Steps from the nearest `from` pixel, up to `most`, walking only through `through` (or anywhere); -1 where it doesn't reach. */
function reach(from: Uint8Array, w: number, most: number, through: Uint8Array | null, corners: boolean): Int32Array {
  const n = from.length, d = new Int32Array(n).fill(-1);
  let edge: number[] = [];
  for (let i = 0; i < n; i++) if (from[i]) { d[i] = 0; edge.push(i); }
  const steps = [[-1, 0], [1, 0], [0, -1], [0, 1], ...(corners ? [[-1, -1], [1, -1], [-1, 1], [1, 1]] : [])] as [number, number][];
  for (let k = 1; k <= most && edge.length; k++) {
    const next: number[] = [];
    for (const i of edge) {
      const x = i % w;
      for (const [dx, dy] of steps) {
        const j = i + dy * w + dx;
        if (j < 0 || j >= n || x + dx < 0 || x + dx >= w || d[j] !== -1 || (through && !through[j])) continue;
        d[j] = k;
        next.push(j);
      }
    }
    edge = next;
  }
  return d;
}

/** Drops specks: only pixels inside a whole 3 × 3 patch stay. */
function patches(m: Uint8Array, w: number): Uint8Array {
  const out = new Uint8Array(m.length);
  for (let i = w + 1; i < m.length - w - 1; i++) {
    let all = 1;
    for (let dy = -w; dy <= w && all; dy += w) for (let dx = -1; dx <= 1; dx++) if (!m[i + dy + dx]) { all = 0; break; }
    if (all) for (let dy = -w; dy <= w; dy += w) for (let dx = -1; dx <= 1; dx++) out[i + dy + dx] = 1;
  }
  return out;
}

/** The size of the patch each marked pixel belongs to. */
function sizes(m: Uint8Array, w: number): Int32Array {
  const out = new Int32Array(m.length), seen = new Uint8Array(m.length);
  for (let s = 0; s < m.length; s++) {
    if (!m[s] || seen[s]) continue;
    const all = [s];
    seen[s] = 1;
    for (let k = 0; k < all.length; k++) {
      const i = all[k]!;
      for (const dy of [-w, 0, w]) for (const dx of [-1, 0, 1]) { const j = i + dy + dx; if (j >= 0 && j < m.length && m[j] && !seen[j]) { seen[j] = 1; all.push(j); } }
    }
    for (const i of all) out[i] = all.length;
  }
  return out;
}

const marked = (boxes: Box[] | undefined, i: number, w: number): boolean => !!boxes?.some(([x0, y0, x1, y1]) => { const x = i % w, y = (i - x) / w; return x >= x0 && x < x1 && y >= y0 && y < y1; });

/** A copy of a referee's drawing, at the master's size, with his skin in `REFEREE_SKIN`. */
export function refereeSkin(p: Pixels, marks: RefereeMarks = {}, drawn: Drawn = PAINTING): Pixels {
  const { w, h } = p, n = w * h, data = Buffer.from(p.data);
  const light = new Uint8Array(n), golden = new Uint8Array(n), pale = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const [r, g, b, a] = [data[i * 4]!, data[i * 4 + 1]!, data[i * 4 + 2]!, data[i * 4 + 3]!];
    const l = lumaOf(r, g, b), warm = r - b;
    if (a <= 120 || l <= 78 || warm <= 22 || r < g || g < b || marked(marks.leave, i, w)) continue;
    light[i] = 1;
    if (warm >= drawn.gold && l < 205) golden[i] = 1;
    else if (l > 165) pale[i] = 1;
  }
  const gold = patches(golden, w), size = sizes(gold, w);
  const sure = gold.map((v, i) => (v && (size[i]! >= drawn.big || marked(marks.skin, i, w)) ? 1 : 0));
  const by = reach(sure, w, drawn.near, null, true);
  // A patch is taken whole when any of it is near enough.
  const taken = reach(gold.map((v, i) => (v && by[i] !== -1 ? 1 : 0)), w, n, gold, true).map((v) => (v === -1 ? 0 : 1));
  const skin = Uint8Array.from(taken), far = reach(skin, w, drawn.cloth, null, true);
  const cloth = pale.map((v, i) => (v && far[i] === -1 ? 1 : 0));
  const toSkin = reach(skin, w, n, light, false), toCloth = reach(cloth, w, n, light, false);
  // Each drawing's gold is a little different, so his colour is measured from its own.
  const tone = mainTone([...skin].flatMap((v, i) => (v ? [[data[i * 4]!, data[i * 4 + 1]!, data[i * 4 + 2]!] as [number, number, number]] : [])));
  if (!tone) throw new Error('No skin found on the referee');
  const hex = [1, 3, 5].map((i) => parseInt(REFEREE_SKIN.slice(i, i + 2), 16)) as [number, number, number];
  for (let i = 0; i < n; i++) {
    if (toSkin[i] === -1 || (toCloth[i] !== -1 && toSkin[i]! > toCloth[i]! * 0.9)) continue;
    const px: [number, number, number] = [data[i * 4]!, data[i * 4 + 1]!, data[i * 4 + 2]!];
    data.set(litSkin(px, tone, hex, SHEEN).map(Math.round), i * 4);
  }
  return { data, w, h };
}
