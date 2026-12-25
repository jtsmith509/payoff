/**
 * Two repairs a body drawing gets on its way to the game's copy (I512). `apart` bends a pair of arms away from the line
 * they were drawn on, so four arms can cross in a lock-up. `cleanBody` moves what was left in the wrong layer: trunks
 * colour on skin, and the painting's own flesh and shine in the ink, which no wrestler's colour ever reached.
 * Both work on straight RGBA pixels and touch nothing else, so an unaffected drawing keeps its bytes.
 */
import type { Pixels, Pt } from './raster';

/** From this column, to that one (either direction), rising by so many pixels there and on along the same slope. */
export type Slide = [from: number, to: number, rise: number];
/** The far arm lies above `line` and the near one below it, in the master's pixels. */
export interface Bend { line: Pt[]; far?: Slide; near?: Slide }

/** The share of the way over which an arm turns before it runs straight. */
const TURN = 0.35;
const eased = (t: number) => (t < TURN ? (t * t) / (2 * TURN) : t - TURN / 2) / (1 - TURN / 2);
/** How far a column slides up. */
export const slideAt = (x: number, s?: Slide): number => {
  const t = s ? (x - s[0]) / (s[1] - s[0]) : 0;
  return s && t > 0 ? s[2] * eased(t) : 0;
};
/** The height of a line through sorted points; level beyond its ends. */
export function lineAt(points: readonly Pt[], x: number): number {
  const pts = [...points].sort((a, b) => a[0] - b[0]);
  if (x <= pts[0]![0]) return pts[0]![1];
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1]!, [x1, y1] = pts[i]!;
    if (x <= x1) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return pts.at(-1)![1];
}

/** Slides each arm's columns, the near arm drawn over the far one where they meet. Columns that don't move keep their bytes. */
export function apart(p: Pixels, bend: Bend): Pixels {
  const { w, h } = p, data = Buffer.from(p.data);
  for (let x = 0; x < w; x++) {
    const far = slideAt(x, bend.far), near = slideAt(x, bend.near);
    if (!far && !near) continue;
    const cut = Math.round(lineAt(bend.line, x));
    // One arm's pixel, colour weighted by its alpha, from between two rows.
    const at = (y: number, lift: number, lo: number, hi: number): [number, number, number, number] => {
      const from = y + lift, row = Math.floor(from), f = from - row, out: [number, number, number, number] = [0, 0, 0, 0];
      for (const [r, share] of [[row, 1 - f], [row + 1, f]] as const) {
        if (r < lo || r >= hi || !share) continue;
        const i = (r * w + x) * 4, a = (p.data[i + 3]! / 255) * share;
        for (let k = 0; k < 3; k++) out[k]! += p.data[i + k]! * a;
        out[3] += a;
      }
      return out;
    };
    for (let y = 0; y < h; y++) {
      const top = at(y, near, cut, h), under = at(y, far, 0, cut), i = (y * w + x) * 4;
      const a = top[3] + under[3] * (1 - top[3]);
      for (let k = 0; k < 3; k++) data[i + k] = a ? Math.round((top[k]! + under[k]! * (1 - top[3])) / a) : 0;
      data[i + 3] = Math.round(a * 255);
    }
  }
  return { data, w, h };
}

const within = (shape: readonly Pt[], x: number, y: number): boolean => {
  let hit = false;
  for (let i = 0, j = shape.length - 1; i < shape.length; j = i++) {
    const [xi, yi] = shape[i]!, [xj, yj] = shape[j]!;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
};
/** The part of a layer inside a polygon. */
export function inside(p: Pixels, shape: readonly Pt[]): Pixels {
  const data = Buffer.from(p.data);
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (!within(shape, x, y)) data[(y * p.w + x) * 4 + 3] = 0;
  return { data, w: p.w, h: p.h };
}

/** Each connected patch of a mask as its pixel indexes. */
export function patches(mask: Uint8Array, w: number): number[][] {
  const seen = new Uint8Array(mask.length), out: number[][] = [];
  for (let s = 0; s < mask.length; s++) {
    if (!mask[s] || seen[s]) continue;
    const patch = [s];
    seen[s] = 1;
    for (let n = 0; n < patch.length; n++) {
      const i = patch[n]!, x = i % w;
      for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) {
        if (j >= 0 && j < mask.length && mask[j] && !seen[j]) { seen[j] = 1; patch.push(j); }
      }
    }
    out.push(patch);
  }
  return out;
}
const grown = (mask: Uint8Array, w: number, by: number): Uint8Array => {
  let m = mask;
  for (let n = 0; n < by; n++) {
    const next = m.slice();
    for (let i = 0; i < m.length; i++) if (m[i]) {
      const x = i % w;
      if (x) next[i - 1] = 1;
      if (x < w - 1) next[i + 1] = 1;
      if (i >= w) next[i - w] = 1;
      if (i + w < m.length) next[i + w] = 1;
    }
    m = next;
  }
  return m;
};
const shrunk = (mask: Uint8Array, w: number): Uint8Array => grown(mask.map((v) => (v ? 0 : 1)), w, 1).map((v) => (v ? 0 : 1));
/** What lies within three pixels of a patch, outside it. */
function around(patch: readonly number[], w: number, size: number): number[] {
  const own = new Set(patch), ring = new Set<number>();
  for (const i of patch) for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
    const x = (i % w) + dx, j = i + dy * w + dx;
    if (x >= 0 && x < w && j >= 0 && j < size && !own.has(j)) ring.add(j);
  }
  return [...ring];
}

/** The grey the art paints flat skin in (`BODY_PLANE` in finish-draw). */
const FLAT = 208;
/** How light the painting's own flesh is. */
const FLESH = 165;
/** The outline's own dark, where no line is near enough to copy. */
const LINE = [20, 28, 50];

/** What size and surroundings can't tell apart, named by hand: a point on a strap no bigger than a fleck or on a fleck as
 * big as a strap, and an outline around flesh that runs into the belt's gold. */
export interface Named { cloth?: Pt[]; stray?: Pt[]; flesh?: Pt[] }
/** Moves stray trunks colour, leftover flesh and see-through shine into the skin layer, in place. */
export function cleanBody(ink: Pixels, skin: Pixels, trunks?: Pixels, named: Named = {}): { specks: number; flesh: number; shine: number } {
  const { w } = ink, size = ink.data.length / 4, counts = { specks: 0, flesh: 0, shine: 0 };
  const alpha = (p: Pixels | undefined, i: number) => p?.data[i * 4 + 3] ?? 0;
  const lum = (p: Pixels, i: number) => 0.24 * p.data[i * 4]! + 0.66 * p.data[i * 4 + 1]! + 0.1 * p.data[i * 4 + 2]!;
  const before = Uint8Array.from({ length: size }, (_, i) => alpha(skin, i));
  const paint = (i: number, grey: number, a: number) => { skin.data.fill(Math.round(grey), i * 4, i * 4 + 3); skin.data[i * 4 + 3] = Math.max(a, alpha(skin, i)); };

  if (trunks) {
    // Real cloth is what's left after a pixel is shaved off every edge and put back. Threads and dots aren't.
    const cloth = Uint8Array.from({ length: size }, (_, i) => (alpha(trunks, i) > 8 ? 1 : 0));
    const core = shrunk(cloth, w), big = patches(core, w), most = Math.max(0, ...big.map((p) => p.length)), whole = new Uint8Array(size);
    const holds = (p: number[], points: Pt[] = []) => points.some(([x, y]) => p.includes(Math.floor(y) * w + Math.floor(x)));
    for (const p of big) if (holds(p, named.cloth) || (p.length >= Math.max(12, most * 0.01) && !holds(p, named.stray))) for (const i of p) whole[i] = 1;
    const kept = grown(whole, w, 2), stray = cloth.map((v, i) => (v && !kept[i] ? 1 : 0));
    const moves: [i: number, to: 'skin' | 'ink', from: number[]][] = [];
    for (const patch of patches(stray, w)) {
      const ring = around(patch, w, size), onSkin = ring.filter((i) => alpha(skin, i) > 100 && !kept[i]).length;
      if (ring.filter((i) => kept[i] && cloth[i]).length > onSkin) continue; // a fold cut off by its own ink
      for (const i of patch) {
        const near = around([i], w, size).filter((j) => !cloth[j]);
        const flesh = near.filter((j) => alpha(skin, j) > 100), line = near.filter((j) => alpha(skin, j) <= 100 && alpha(ink, j) > 150 && lum(ink, j) < 95);
        // At the figure's edge, or among its lines, it was a piece of the outline.
        const edge = near.some((j) => alpha(skin, j) < 30 && alpha(ink, j) < 30);
        moves.push(edge || line.length > flesh.length ? [i, 'ink', line] : [i, 'skin', flesh]);
      }
    }
    // Read every pixel's surroundings before any of them changes.
    const mean = (p: Pixels, from: number[], k: number) => from.reduce((n, j) => n + p.data[j * 4 + k]!, 0) / from.length;
    const drawn = moves.map(([, to, from]) => (from.length ? [0, 1, 2].map((k) => mean(to === 'ink' ? ink : skin, from, k)) : to === 'ink' ? LINE : null));
    moves.forEach(([i, to], n) => {
      const colour = drawn[n], a = alpha(trunks, i);
      trunks.data[i * 4 + 3] = 0;
      counts.specks++;
      if (!colour) return;
      if (to === 'skin') { if (alpha(ink, i) < 128 || lum(ink, i) > 95) paint(i, alpha(skin, i) > 128 ? skin.data[i * 4]! : colour[0]!, a); return; }
      // Over what's there, as the trunks lay: the skin gives way to the line.
      colour.forEach((v, k) => { ink.data[i * 4 + k] = Math.round((v * a + ink.data[i * 4 + k]! * alpha(ink, i) * (1 - a / 255)) / (a + alpha(ink, i) * (1 - a / 255) || 1)); });
      ink.data[i * 4 + 3] = Math.max(a, alpha(ink, i));
      skin.data[i * 4 + 3] = Math.round(alpha(skin, i) * (1 - a / 255));
    });
  }

  // The painting's own flesh, left in the ink above a boot: first what is flesh by its colour and meets skin with no line
  // between, spreading as it goes, then the highlights left standing in the middle. A lace has boot around it, a belt plate
  // a line.
  const light = (i: number) => alpha(ink, i) > 150 && alpha(skin, i) <= 100 && alpha(trunks, i) <= 100 && lum(ink, i) > 95;
  const fleshy = (i: number) => { const [r, g, b] = ink.data.subarray(i * 4); return r! - b! > 45 && r! - b! < 130 && g! > 0.66 * r! && g! < 0.84 * r!; };
  const move = (patch: number[]) => {
    const tone = patch.map((i) => lum(ink, i)).sort((m, n) => m - n)[patch.length >> 1]!;
    for (const i of patch) paint(i, Math.min(255, (FLAT * lum(ink, i)) / Math.max(tone, 120)), 255);
    counts.flesh += patch.length;
  };
  const shown = Uint8Array.from({ length: size }, (_, i) => (named.flesh && light(i) && within(named.flesh, i % w, Math.floor(i / w)) ? 1 : 0));
  for (const patch of patches(shown, w)) move(patch);
  const seen = (pick: (i: number) => boolean) => patches(Uint8Array.from({ length: size }, (_, i) => (pick(i) ? 1 : 0)), w);
  const skinny = (ring: number[], share: number) => ring.length > 0 && ring.filter((i) => alpha(skin, i) > 100).length >= share * ring.length;
  for (let more = true; more;) {
    const meets = seen((i) => light(i) && fleshy(i)).filter((patch) => skinny(around(patch, w, size), 0.1));
    meets.forEach(move);
    more = meets.length > 0;
  }
  for (const patch of seen(light)) if (skinny(around(patch, w, size).filter((i) => alpha(ink, i) > 150 || alpha(skin, i) > 100), 0.6)) move(patch);

  // Shine painted as thin skin over cream shows as chalk on a dark wrestler. The same light, as a lighter grey, takes his
  // colour. Its soft edge has half-dark ink behind it, down to the outline, which stays.
  for (let i = 0; i < size; i++) {
    const a = alpha(skin, i) / 255, behind = lum(ink, i);
    if (a < 0.12 || a > 0.94 || alpha(ink, i) < 200 || behind < 70) continue;
    paint(i, skin.data[i * 4]! * a + Math.min(255, (FLAT * behind) / FLESH) * (1 - a), 255);
    counts.shine++;
  }
  // Where the two layers met, both were half see-through and dark at the edge, so a hairline ran across the leg. A pixel
  // between two of solid skin, over light ink, was never a line.
  const solid = (i: number) => alpha(skin, i) > 235, grey = (i: number) => skin.data[i * 4]!;
  for (let i = w; i < size - w; i++) {
    if (before[i]! < 30 && !solid(i)) continue;
    if (before[i]! > 235 || lum(ink, i) * 255 < 70 * Math.max(alpha(ink, i), 60)) continue;
    const pair = [w, 1].find((d) => solid(i - d) && solid(i + d) && (!solid(i) || grey(i) < 0.9 * Math.min(grey(i - d), grey(i + d))));
    if (!pair) continue;
    paint(i, (grey(i - pair) + grey(i + pair)) / 2, 255);
    counts.flesh++;
  }
  return counts;
}
