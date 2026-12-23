import { describe, expect, it } from 'vitest';
import { neckShade, drawPainting, headPixel, headTransform, shadeAmount, tintPixels } from '../src/finish-draw';
import type { Layer, PaintingPlan } from '../src/finish-plan';

const apply = (t: { scale: number; angle: number; tx: number; ty: number }, p: [number, number]): [number, number] => {
  const c = Math.cos(t.angle) * t.scale;
  const s = Math.sin(t.angle) * t.scale;
  return [c * p[0] - s * p[1] + t.tx, s * p[0] + c * p[1] + t.ty];
};
const cut = { chin: [100, 400] as [number, number], crown: [100, 0] as [number, number] };

describe('finish-draw', () => {
  it("headTransform scales the cutout's chin–crown to the target's", () => {
    const t = headTransform(cut, { chin: [300, 300], crown: [300, 100], rotate: 0 });
    expect(t.scale).toBeCloseTo(0.5);
    expect(t.angle).toBeCloseTo(0);
    const [x, y] = apply(t, cut.chin);
    expect(x).toBeCloseTo(300, 0);
    expect(y).toBeCloseTo(300, 0);
  });

  it('headTransform rotates about the chin', () => {
    const t = headTransform(cut, { chin: [300, 300], crown: [300, 100], rotate: 90 });
    const [x, y] = apply(t, cut.crown);
    expect(Math.abs(x - 500)).toBeLessThan(0.5);
    expect(Math.abs(y - 300)).toBeLessThan(0.5);
    const [cx, cy] = apply(t, cut.chin);
    expect(Math.abs(cx - 300)).toBeLessThan(0.5);
    expect(Math.abs(cy - 300)).toBeLessThan(0.5);
  });

  it('tintPixels reads #abc shorthand as #aabbcc, and a bad colour as black rather than NaN', () => {
    const white = new Uint8ClampedArray([255, 255, 255, 255]);
    expect([...tintPixels(white, '#c80')]).toEqual([...tintPixels(white, '#cc8800')]);
    expect([...tintPixels(white, 'c80')]).toEqual([204, 136, 0, 255]);
    expect([...tintPixels(white, 'nonsense')]).toEqual([0, 0, 0, 255]);
  });

  it('tintPixels: white becomes the colour, black stays black, alpha kept', () => {
    const out = tintPixels(new Uint8ClampedArray([255, 255, 255, 128, 0, 0, 0, 255]), '#c08060');
    expect([...out]).toEqual([192, 128, 96, 128, 0, 0, 0, 255]);
  });

  it('shadeAmount is 0.24·shade at the lit edge and shade at the far edge', () => {
    expect(shadeAmount(0, 200, 0.5, 'left')).toBeCloseTo(0.12);
    expect(shadeAmount(200, 200, 0.5, 'left')).toBeCloseTo(0.5);
    expect(shadeAmount(200, 200, 0.5, 'right')).toBeCloseTo(0.12);
    expect(shadeAmount(0, 200, 0.5, 'right')).toBeCloseTo(0.5);
  });

  it('headPixel: mid-grey becomes the skin, black the ink, white a muted skin highlight', () => {
    expect(headPixel([169, 169, 169], 0, 100, '#D9A274', 0, 'left')).toEqual([0xd9, 0xa2, 0x74]);
    expect(headPixel([0, 0, 0], 0, 100, '#D9A274', 0, 'left')).toEqual([0x14, 0x23, 0x38]);
    expect(headPixel([255, 255, 255], 0, 100, '#D9A274', 0, 'left')).toEqual([224, 181, 143]);
  });

  it("headPixel keeps a saturated pixel's colour", () => {
    expect(headPixel([200, 40, 40], 0, 100, '#D9A274', 0, 'left')).toEqual([200, 40, 40]);
  });

  it('headPixel darkens toward the ink on the shaded side', () => {
    const lit = headPixel([169, 169, 169], 0, 100, '#D9A274', 1, 'left');
    const far = headPixel([169, 169, 169], 100, 100, '#D9A274', 1, 'left');
    expect(far[0]).toBeLessThan(lit[0]);
  });

  it('drawPainting draws plain layers from their source rect and fades the react layer', () => {
    const calls: unknown[][] = [];
    const alphas: number[] = [];
    let alpha = 1;
    const ctx = {
      get globalAlpha() { return alpha; },
      set globalAlpha(v: number) { alpha = v; },
      save() {}, restore() {},
      drawImage(...a: unknown[]) { calls.push(a); alphas.push(alpha); },
    } as unknown as CanvasRenderingContext2D;
    const lay = (file: string): Layer => ({ file, src: { x: 1, y: 2, w: 30, h: 40 }, at: [5, 6] });
    const plan: PaintingPlan = { id: 'x', steps: [
      { op: 'layer', layer: lay('base') },
      { op: 'layer', layer: lay('react'), fadeAt: 0.5 },
    ] };
    const images = new Map<string, CanvasImageSource>([['base', {} as CanvasImageSource], ['react', {} as CanvasImageSource]]);
    drawPainting(ctx, plan, images, { react: 0.25 });
    expect(calls).toHaveLength(2);
    expect(calls[0]!.slice(1)).toEqual([1, 2, 30, 40, 5, 6, 30, 40]);
    expect(alphas).toEqual([1, 0.25]);
    expect(alpha).toBe(1);
  });
});

it('keeps a publicity portrait’s highlights close to the body colour under the ring light', () => {
  const dark = headPixel([255, 255, 255], 0, 100, '#875c3e', 0, 'left');
  expect(dark[0]).toBeLessThan(175);
  expect(dark[1]).toBeLessThan(135);
  expect(dark[2]).toBeLessThan(115);
});

it('tones the back of the inked neck without changing a face highlight or a mask', () => {
  const skin = '#5c3720';
  const pixel = (x: number, y: number, side: 'a' | 'b') =>
    headPixel([240, 235, 230], x, 138, skin, 0, 'left', neckShade(x, y, 138, 107, side));
  const light = headPixel([240, 235, 230], 20, 138, skin, 0, 'left');
  expect(pixel(40, 36, 'a')).toEqual(light);
  expect(pixel(110, 105, 'a')).toEqual(light);
  expect(pixel(27, 109, 'a')[0]).toBeLessThan(100);
  expect(pixel(110, 109, 'b')[0]).toBeLessThan(100);
  expect(headPixel([190, 40, 30], 20, 138, skin, 0, 'left', 1)).toEqual([190, 40, 30]);
});

it('also catches warm neck highlights in the ink itself', () => {
  const light = [223, 178, 130] as [number, number, number];
  expect(headPixel(light, 26, 138, '#5c3720', 0, 'left', 1)[0]).toBeLessThan(100);
  expect(headPixel(light, 26, 138, '#5c3720', 0, 'left', 0)).toEqual(light);
});
