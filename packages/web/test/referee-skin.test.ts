/**
 * The referee matches the wrestlers (I536, backlog 235): he was painted in gold with near-white highlights, and nothing in the
 * game gave him a skin colour. The copies are recoloured when the art is prepared, so the page has nothing more to do.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import type { Pixels } from '../art/raster';
import { refereeSkin, REFEREE_SKIN } from '../art/referee-skin';
import { evenGrey, lumaOf, mainTone } from '../art/skin-tone';
import { official, scenes, views } from '../art/poses/bodies';
import { tintSkin } from '../src/finish-draw';
import type { FinishIndex, Layer } from '../src/finish-plan';
import type { FlashIndex } from '../src/flash-index';

const INK = [18, 28, 48], GOLD = [214, 146, 64], LIGHT = [250, 226, 170], SHIRT = [246, 224, 180];
/** A small made-up drawing: an arm with a wide highlight, an ink line, a shirt, and a brass buckle on the belt. */
function drawing(): Pixels {
  const w = 160, h = 200, data = Buffer.alloc(w * h * 4);
  const put = (x0: number, y0: number, x1: number, y1: number, c: number[]) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) data.set([...c, 255], (y * w + x) * 4); };
  put(10, 10, 70, 110, INK); put(14, 14, 66, 106, GOLD); put(40, 20, 62, 100, LIGHT);
  put(80, 10, 150, 110, INK); put(84, 14, 146, 106, SHIRT);
  put(80, 165, 150, 198, INK); put(100, 174, 120, 190, GOLD);
  return { data, w, h };
}
const at = (p: Pixels, x: number, y: number) => [...p.data.subarray((y * p.w + x) * 4, (y * p.w + x) * 4 + 3)];
const skin = [1, 3, 5].map((i) => parseInt(REFEREE_SKIN.slice(i, i + 2), 16));
const gap = (a: readonly number[], b: readonly number[]) => Math.max(...a.map((v, i) => Math.abs(v - b[i]!)));

describe('the referee’s skin', () => {
  it('turns painted gold into skin and its highlight into a lighter skin, and touches nothing else', () => {
    const before = drawing(), after = refereeSkin(before);
    expect(gap(at(after, 20, 50), skin)).toBeLessThan(12);
    const lit = at(after, 50, 50);
    expect(lumaOf(lit[0]!, lit[1]!, lit[2]!)).toBeGreaterThan(lumaOf(skin[0]!, skin[1]!, skin[2]!) + 8);
    expect(gap(lit, skin)).toBeLessThan(60);
    for (const [x, y] of [[115, 60], [12, 50], [110, 182], [5, 5]] as const) expect(at(after, x, y)).toEqual(at(before, x, y));
    expect(at(before, 20, 50)).toEqual(GOLD);
  });

  it('takes a hand the rule misses, and leaves a buckle it would take, when the drawing says so', () => {
    const alone = refereeSkin(drawing(), { skin: [[95, 168, 125, 196]] });
    expect(gap(at(alone, 110, 182), skin)).toBeLessThan(12);
    const left = refereeSkin(drawing(), { leave: [[10, 10, 70, 40]] });
    expect(at(left, 20, 25)).toEqual(GOLD);
    expect(gap(at(left, 20, 90), skin)).toBeLessThan(12);
  });
});

describe('one light on all three men', () => {
  it('a wrestler’s highlight stands out from his skin about as much as the referee’s does', () => {
    const lift = (lit: number[]) => (lumaOf(lit[0]!, lit[1]!, lit[2]!) - lumaOf(skin[0]!, skin[1]!, skin[2]!));
    const grey = (v: number) => [...tintSkin(new Uint8ClampedArray([v, v, v, 255]), REFEREE_SKIN)].slice(0, 3);
    const referee = lift(at(refereeSkin(drawing()), 50, 50));
    // The bodies' highlights are painted from 225 to 250; their flat skin is 208.
    expect(grey(208)).toEqual(skin);
    expect(lift(grey(225))).toBeGreaterThan(referee * 0.5);
    expect(lift(grey(238))).toBeGreaterThan(referee * 0.9);
    expect(lift(grey(255))).toBeLessThan(referee * 2.5);
  });

  it('is no stronger on a dark skin than on a light one', () => {
    const lift = (hex: string) => { const [r, g, b] = tintSkin(new Uint8ClampedArray([255, 255, 255, 255]), hex), [x, y, z] = tintSkin(new Uint8ClampedArray([208, 208, 208, 255]), hex); return lumaOf(r!, g!, b!) - lumaOf(x!, y!, z!); };
    const medium = lift('#d9a274');
    for (const hex of ['#c4885a', '#a56b43', '#7b4b2c']) expect(Math.abs(lift(hex) - medium), hex).toBeLessThan(8);
    expect(lift('#e9bd94')).toBeLessThanOrEqual(medium);
  });

  it('paints every body in one grey, all of one man’s pieces together', () => {
    const flat = (v: number, lit: number, n = 1000): Pixels => ({ data: Buffer.from(Array.from({ length: n }, (_, i) => { const g = i % 5 ? v : lit; return [g, g, g, 255]; }).flat()), w: n, h: 1 });
    const body = flat(190, 240), arm = flat(240, 240, 40);
    evenGrey([body, arm]);
    expect(body.data[4]).toBe(208);
    expect(body.data[0]).toBe(255);
    expect(arm.data[0]).toBe(255); // the same light as the body's own highlight, though the arm alone is all one grey
    const pale = flat(245, 251);
    evenGrey([pale]);
    expect([pale.data[4], pale.data[0]]).toEqual([208, 213]);
  });
});

describe('the referee in every drawing', () => {
  const ART = join(__dirname, '../art');
  const read = <T>(f: string) => JSON.parse(readFileSync(join(ART, f), 'utf8')) as T;
  const refs = [
    ...Object.entries(read<FinishIndex>('finishes/derived/index.json').paintings).flatMap(([id, p]) => ('ref' in p ? [{ id, dir: 'finishes', layer: p.ref }] : [])),
    ...Object.entries(read<FlashIndex>('flashes/derived/index.json').frames).flatMap(([id, f]) => (f.ref ? [{ id, dir: 'flashes', layer: f.ref }] : [])),
  ];
  const cut = async (dir: string, l: Layer) => {
    const { data } = await sharp(join(ART, dir, 'derived', l.file)).ensureAlpha().extract({ left: l.src.x, top: l.src.y, width: l.src.w, height: l.src.h }).raw().toBuffer({ resolveWithObject: true });
    return data;
  };
  it('has skin like a wrestler’s, with no gold left on him and his shirt still white', async () => {
    const off: string[] = [];
    for (const { id, dir, layer } of refs) {
      const px = await cut(dir, layer), flesh: [number, number, number][] = [];
      let gold = 0, shirt = 0;
      for (let i = 0; i < px.length; i += 4) {
        const [r, g, b] = [px[i]!, px[i + 1]!, px[i + 2]!];
        if (px[i + 3]! < 230) continue;
        if (r - b > 118 && lumaOf(r, g, b) > 120) gold++;
        if (gap([r, g, b], skin) < 45) flesh.push([r, g, b]);
        if (lumaOf(r, g, b) > 205 && r - b < 80) shirt++;
      }
      const main = mainTone(flesh, 200);
      if (!main || gap(main, skin) > 18) off.push(`${id}: skin ${main?.join(',') ?? 'missing'}`);
      if (gold > flesh.length * 0.06) off.push(`${id}: ${gold} gold pixels beside ${flesh.length} of skin`);
      if (shirt < 400) off.push(`${id}: only ${shirt} pixels of shirt`);
    }
    expect(refs.length).toBe(18);
    expect(off).toEqual([]);
  });

  it('is the same man where he stands and raises a hand', async () => {
    const off: string[] = [];
    for (const view of views) for (const n of [0, 1, 2]) {
      const px = await sharp(await official(scenes[view], n)).ensureAlpha().raw().toBuffer(), flesh: [number, number, number][] = [];
      let gold = 0, shirt = 0;
      for (let i = 0; i < px.length; i += 4) {
        const [r, g, b] = [px[i]!, px[i + 1]!, px[i + 2]!];
        if (px[i + 3]! < 230) continue;
        if (r - b > 118 && lumaOf(r, g, b) > 120) gold++;
        if (gap([r, g, b], skin) < 45) flesh.push([r, g, b]);
        if (lumaOf(r, g, b) > 205 && r - b < 80) shirt++;
      }
      const main = mainTone(flesh, 100);
      if (!main || gap(main, skin) > 18) off.push(`${view} ${n}: skin ${main?.join(',') ?? 'missing'} of ${flesh.length}`);
      if (gold > flesh.length * 0.06) off.push(`${view} ${n}: ${gold} gold pixels beside ${flesh.length} of skin`);
      if (shirt < 400) off.push(`${view} ${n}: only ${shirt} pixels of shirt`);
    }
    expect(off).toEqual([]);
  });
});
