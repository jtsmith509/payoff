/**
 * Faces that match their bodies (I493, backlog 172): the ring pictures paint a head and a body apart, then join them at the
 * neck. Whatever shade the artist gave either one, the game must bring both to the wrestler's own skin colour.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { facePixels, mainTone } from '../art/skin-tone';
import { headPixel, isSkin, tintSkin } from '../src/finish-draw';
import type { FigureBuild, FinishIndex, Layer } from '../src/finish-plan';
import type { FlashIndex } from '../src/flash-index';

const ART = join(__dirname, '../art');
const read = <T>(f: string) => JSON.parse(readFileSync(join(ART, f), 'utf8')) as T;
const finishes = read<FinishIndex>('finishes/derived/index.json');
const flashes = read<FlashIndex>('flashes/derived/index.json');
const rgb = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) as [number, number, number];
/** The largest gap in any one channel. */
const gap = (a: readonly number[], b: readonly number[]) => Math.max(...a.map((v, i) => Math.abs(v - b[i]!)));

const packs = new Map<string, Promise<{ data: Buffer; info: { width: number } }>>();
const cut = async (dir: string, l: Pick<Layer, 'file' | 'src'>) => {
  const file = join(ART, dir, 'derived', l.file);
  if (!packs.has(file)) packs.set(file, sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true }));
  const { data, info } = await packs.get(file)!;
  const out = new Uint8ClampedArray(l.src.w * l.src.h * 4);
  for (let y = 0; y < l.src.h; y++) out.set(data.subarray(((l.src.y + y) * info.width + l.src.x) * 4, ((l.src.y + y) * info.width + l.src.x + l.src.w) * 4), y * l.src.w * 4);
  return out;
};

describe('a face and its body are one colour', () => {
  it('every inked face comes out in its wrestler’s own skin colour', async () => {
    const off: string[] = [];
    let seen = 0;
    for (const [key, ink] of Object.entries(flashes.heads!)) {
      const { skin, mask } = finishes.heads[key]!;
      for (const side of ['a', 'b'] as const) {
        const src = ink.src[side], px = await cut('flashes', { file: ink.file, src });
        const painted = facePixels(px, src.w, ink.chin, ink.crown, isSkin);
        if (mask && !ink.tone) continue;
        const drawn = painted.map((p) => headPixel(p, 0, src.w, skin, 0, 'left', 0, ink.tone));
        const main = mainTone(drawn);
        if (!main) { off.push(`${key} ${side}: no skin found`); continue; }
        seen++;
        // A mask shows only a little skin, round the eyes and mouth, so its reading is rougher.
        if (gap(main, rgb(skin)) > (mask ? 20 : 16)) off.push(`${key} ${side}: ${main.join(',')} on a body of ${rgb(skin).join(',')}`);
      }
    }
    expect(off).toEqual([]);
    expect(seen).toBeGreaterThan(160);
  });

  it('the ring light doesn’t pull a face away from its body, on either side of any scene', async () => {
    const shades = new Set<number>();
    for (const f of Object.values(flashes.frames)) for (const s of ['a', 'b'] as const) for (const b of Object.values(f.figures?.[s] ?? {})) shades.add(b!.head.shade);
    for (const p of Object.values(finishes.paintings)) if (!('same' in p)) for (const s of ['a', 'b'] as const) for (const b of Object.values(p.figures[s])) shades.add(b!.head.shade);
    const worst = Math.max(...shades), off: string[] = [];
    for (const [key, ink] of Object.entries(flashes.heads!)) {
      const { skin, mask } = finishes.heads[key]!, src = ink.src.a;
      if (mask) continue;
      const px = await cut('flashes', { file: ink.file, src });
      for (let i = 0; i < px.length; i += 4) px.set(headPixel([px[i]!, px[i + 1]!, px[i + 2]!], (i / 4) % src.w, src.w, skin, worst, 'left', 0, ink.tone), i);
      const main = mainTone(facePixels(px, src.w, ink.chin, ink.crown, isSkin))!;
      if (gap(main, rgb(skin)) > 26) off.push(`${key}: ${main.join(',')} on a body of ${rgb(skin).join(',')}`);
    }
    expect(shades.size).toBeGreaterThan(5);
    expect(off).toEqual([]);
  });

  it('a highlight on a dark face stays skin, never a white fleck', () => {
    const drawn = headPixel([235, 190, 150], 0, 100, '#7b4b2c', 0, 'left', 0, '#7b4b2c');
    expect(gap(drawn, rgb('#7b4b2c'))).toBeLessThan(60);
    expect(headPixel([190, 40, 30], 0, 100, '#7b4b2c', 0, 'left', 0, '#7b4b2c')).toEqual([190, 40, 30]);
  });

  it('every tinted body comes out in the same colour', async () => {
    const off: string[] = [];
    const figures = (f: Partial<Record<string, FigureBuild>>, dir: string, id: string) => Object.entries(f).flatMap(([b, x]) =>
      [x?.skin && { id: `${id} ${b}`, dir, layer: x.skin }].filter((v): v is { id: string; dir: string; layer: Layer } => !!v));
    const all = [
      ...Object.values(flashes.frames).flatMap((f) => [...figures(f.figures?.a ?? {}, 'flashes', `${f.id} a`), ...figures(f.figures?.b ?? {}, 'flashes', `${f.id} b`)]),
      ...Object.entries(finishes.paintings).flatMap(([id, p]) => 'same' in p ? [] : [...figures(p.figures.a, 'finishes', `${id} a`), ...figures(p.figures.b, 'finishes', `${id} b`)]),
    ];
    for (const { id, dir, layer } of all) {
      const px = tintSkin(await cut(dir, layer), '#d9a274'), lit: [number, number, number][] = [];
      for (let i = 0; i < px.length; i += 4) if (px[i + 3]! > 220) lit.push([px[i]!, px[i + 1]!, px[i + 2]!]);
      const main = mainTone(lit)!;
      if (gap(main, rgb('#d9a274')) > 22) off.push(`${id}: ${main.join(',')}`);
    }
    expect(all.length).toBeGreaterThan(150);
    expect(off).toEqual([]);
  }, 60_000);
});
