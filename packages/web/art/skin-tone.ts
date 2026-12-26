/**
 * The main flat skin tone of a painted head: the colour most of its lit skin is painted in, apart from the highlights and the
 * shading. The game scales the skin from this tone to the wrestler's own colour, so a face and its body match (I493).
 */
import { BODY_PLANE } from '../src/finish-draw';
import type { Pixels, Pt } from './raster';

type RGB = [number, number, number];
export const lumaOf = (r: number, g: number, b: number) => 0.24 * r + 0.66 * g + 0.1 * b;
const mid = (a: number[]) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]!; };

/** The commonest luminance among `pixels`, in steps of 6 and smoothed by a step each way, then the median colour there; null for too few. */
export function mainTone(pixels: readonly RGB[], least = 60): RGB | null {
  if (pixels.length < least) return null;
  const bins = new Array<number>(45).fill(0);
  for (const p of pixels) bins[Math.floor(lumaOf(...p) / 6) + 1]!++;
  const smooth = bins.map((n, i) => n * 2 + (bins[i - 1] ?? 0) + (bins[i + 1] ?? 0));
  const at = (smooth.indexOf(Math.max(...smooth)) - 1) * 6 + 3;
  const near = pixels.filter((p) => Math.abs(lumaOf(...p) - at) < 9);
  return [0, 1, 2].map((k) => mid(near.map((p) => p[k]!))) as RGB;
}

/**
 * Brings one man's grey skin layers to the grey the game tints from (I536), all by the same amount, so his arm and his chest still
 * meet. The artist's flat skin runs from 190 on one body to 250 on another: most of it is that dark or darker, and the rest is light.
 */
export function evenGrey(layers: readonly Pixels[]): void {
  const count = new Uint32Array(256);
  let all = 0;
  for (const { data } of layers) for (let i = 0; i < data.length; i += 4) if (data[i + 3]! > 250) { count[data[i]!]!++; all++; }
  if (!all) return;
  let plane = 0;
  for (let n = count[0]!; n < all * 0.63; n += count[++plane]!);
  for (const { data } of layers) for (let i = 0; i < data.length; i += 4) for (let c = 0; c < 3; c++) data[i + c] = Math.min(255, Math.round((data[i + c]! * BODY_PLANE) / plane));
}

/** The opaque skin pixels of the face: from the eyes to the chin, the middle of the width. Near-white is a highlight or the white of an eye, which is all some masks show. */
export function facePixels(data: Uint8Array | Uint8ClampedArray, w: number, chin: Pt, crown: Pt, isSkin: (r: number, g: number, b: number) => boolean): RGB[] {
  const out: RGB[] = [];
  const top = Math.round(crown[1] + (chin[1] - crown[1]) * 0.4), foot = Math.round(chin[1] - 2);
  for (let y = top; y < foot; y++) {
    for (let x = Math.round(w * 0.2); x < w * 0.85; x++) {
      const i = (y * w + x) * 4, r = data[i]!, g = data[i + 1]!, b = data[i + 2]!;
      if (data[i + 3]! > 220 && lumaOf(r, g, b) > 50 && lumaOf(r, g, b) < 228 && isSkin(r, g, b)) out.push([r, g, b]);
    }
  }
  return out;
}
