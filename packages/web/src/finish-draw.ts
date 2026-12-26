/// <reference lib="dom" />
/**
 * The painted finish's compositor: draws a `PaintingPlan` onto a 720 x 432 canvas. The pure parts (head placement,
 * the grey-layer multiply tint, the per-pixel head recolour and its shading) need no DOM; only `drawPainting` touches
 * a canvas.
 */
import type { Pose } from './ringside-poses';
import type { DrawStep, Head, Layer, PaintingPlan } from './finish-plan';

const INK: [number, number, number] = [0x14, 0x23, 0x38];
const STOCK: [number, number, number] = [0xf3, 0xeb, 0xdd];

type RGB = [number, number, number];
const sat = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const mix = (a: RGB, b: RGB, f: number): RGB => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
/** `#rrggbb` or `#rgb` (each digit doubled) as channels; anything else reads as black. */
const hex = (c: string): RGB => {
  const d = c.replace('#', '');
  const n = parseInt(d.length === 3 ? d.replace(/./g, '$&$&') : d.slice(0, 6), 16) || 0;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

/** Scale, rotation (radians) and offset taking cutout pixels to canvas pixels: chin to chin, crown toward crown, plus `rotate` degrees about the chin. */
export function headTransform(
  cut: { chin: [number, number]; crown: [number, number] },
  place: { chin: [number, number]; crown: [number, number]; rotate: number },
): { scale: number; angle: number; tx: number; ty: number } {
  const cv = [cut.crown[0] - cut.chin[0], cut.crown[1] - cut.chin[1]] as const;
  const pv = [place.crown[0] - place.chin[0], place.crown[1] - place.chin[1]] as const;
  const scale = Math.hypot(pv[0], pv[1]) / Math.hypot(cv[0], cv[1]);
  const angle = Math.atan2(pv[1], pv[0]) - Math.atan2(cv[1], cv[0]) + (place.rotate * Math.PI) / 180;
  const c = Math.cos(angle) * scale;
  const s = Math.sin(angle) * scale;
  return { scale, angle, tx: place.chin[0] - (c * cut.chin[0] - s * cut.chin[1]), ty: place.chin[1] - (s * cut.chin[0] + c * cut.chin[1]) };
}

/** Multiply each channel by the colour / 255 (white becomes the colour); RGBA in and out, alpha kept. */
export function tintPixels(grey: Uint8ClampedArray, colour: string): Uint8ClampedArray {
  const [r, g, b] = hex(colour);
  const out = new Uint8ClampedArray(grey.length);
  for (let i = 0; i < grey.length; i += 4) {
    out[i] = Math.round(((grey[i] ?? 0) * r) / 255);
    out[i + 1] = Math.round(((grey[i + 1] ?? 0) * g) / 255);
    out[i + 2] = Math.round(((grey[i + 2] ?? 0) * b) / 255);
    out[i + 3] = grey[i + 3] ?? 0;
  }
  return out;
}

/** The grey every body's flat skin is brought to when the art is prepared (`evenGrey`), so the wrestler's colour lands there. */
export const BODY_PLANE = 208;
/** How strongly a highlight leans toward the paper: enough to stand beside the referee's (I536). `SHEEN_GAP` is the distance from the commonest skin to the paper: a darker one is farther away, and leans by the same amount of light. */
const BODY_SHEEN = 2.4, SHEEN_GAP = 65;

/** A body's skin layer in the wrestler's colour: the main flat tone becomes that colour exactly, and anything lighter leans toward the paper. */
export function tintSkin(grey: Uint8ClampedArray, colour: string): Uint8ClampedArray {
  const skin = hex(colour), light = ([r, g, b]: RGB) => 0.24 * r + 0.66 * g + 0.1 * b;
  const sheen = BODY_SHEEN * Math.min(1, SHEEN_GAP / Math.max(1, light(STOCK) - light(skin)));
  const ramp = Array.from({ length: 256 }, (_, v) => v <= BODY_PLANE ? skin.map((c) => (c * v) / BODY_PLANE) as RGB : mix(skin, STOCK, sheen * (v / BODY_PLANE - 1)));
  const out = new Uint8ClampedArray(grey.length);
  for (let i = 0; i < grey.length; i += 4) { out.set(ramp[grey[i] ?? 0]!, i); out[i + 3] = grey[i + 3] ?? 0; }
  return out;
}

/** Painted skin, from pale to dark: warm, never as strong as a mask's red or gold. */
export function isSkin(r: number, g: number, b: number): boolean {
  const c = r - b;
  return r >= g && g >= b && c > 18 && c < 130 && (g - b) > c * 0.28 && (g - b) < c * 0.78;
}

/** A painted skin pixel moved from the tone it was painted in to another colour: shading keeps its depth, and a highlight leans toward the paper, by `sheen` at the most. */
export function litSkin(px: RGB, tone: RGB, skin: RGB, sheen = 0.42): RGB {
  const v = (0.24 * px[0] + 0.66 * px[1] + 0.1 * px[2]) / (0.24 * tone[0] + 0.66 * tone[1] + 0.1 * tone[2]);
  if (v > 1) return mix(skin, STOCK, sheen * (v - 1) / (v - 0.2)); // eases off, so bright highlights keep their shape and never go white
  return px.map((c, k) => Math.min(skin[k]!, (c * skin[k]!) / tone[k]!)) as RGB;
}

/** How far toward the ink a head pixel at cutout column `u` (of width `w`) is shaded: 0.24·shade at the lit edge, `shade` at the far edge. */
export function shadeAmount(u: number, w: number, shade: number, light: 'left' | 'right'): number {
  const x = light === 'right' ? w - u : u;
  const z = sat((x / w - 0.12) / 0.86);
  return shade * (0.24 + 0.76 * z * z * (3 - 2 * z));
}

// Fade in only at the nape, below the ear on the back side of the head. The original face light stays put.
export function neckShade(x: number, y: number, w: number, chin: number, side: 'a' | 'b'): number {
  const back = (side === 'a' ? x : w - 1 - x) / w;
  return sat((0.45 - back) / 0.16) * sat((y / chin - 0.68) / 0.28);
}

/** The head recolour for one pixel: the source's luminance ramped from ink to a highlight mixed from the body's swatch; painted skin moves from the head's own `tone` to the body's swatch; any other saturated pixel keeps its colour; then shaded. */
export function headPixel(rgb: [number, number, number], u: number, w: number, skin: string, shade: number, light: 'left' | 'right', nape = 0, tone?: string): [number, number, number] {
  const [r, g, b] = rgb;
  const t = sat((0.24 * r + 0.66 * g + 0.1 * b - 29) / 200);
  const sk = hex(skin);
  const face = t < 0.7 ? mix(INK, sk, Math.pow(t / 0.7, 1.13)) : mix(sk, STOCK, (t - 0.7) * 0.85 * (1 - nape));
  // Some strips already have a warm rim light in the source. Keep the saturated reds and blues of the gear.
  const rim = r > g && g > b && g - b < 85 ? nape * sat((g - 90) / 65) : 0;
  const flesh = tone !== undefined && isSkin(r, g, b);
  const q: RGB = flesh ? mix(litSkin(rgb, hex(tone), sk), face, rim) : Math.max(r, g, b) - Math.min(r, g, b) > 45 ? mix(rgb, face, rim) : face;
  // An inked head brings its own shading, so it takes only a third of the ring's: any more and the face goes grey beside its body.
  const out = mix(q, INK, (tone === undefined ? 0.65 : 0.22) * shadeAmount(u, w, shade, light));
  return [Math.round(out[0]), Math.round(out[1]), Math.round(out[2])];
}

type Surface = { canvas: CanvasImageSource; ctx: CanvasRenderingContext2D };
const surface = (w: number, h: number): Surface => {
  if (typeof OffscreenCanvas !== 'undefined') {
    const canvas = new OffscreenCanvas(w, h);
    return { canvas, ctx: canvas.getContext('2d') as unknown as CanvasRenderingContext2D };
  }
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return { canvas, ctx: canvas.getContext('2d') as CanvasRenderingContext2D };
};

/** The layer's source rect drawn onto a canvas of its own, its pixels rewritten by `fn`. */
const redrawn = (img: CanvasImageSource, rect: Layer['src'], fn: (px: Uint8ClampedArray) => Uint8ClampedArray): CanvasImageSource => {
  const s = surface(rect.w, rect.h);
  s.ctx.drawImage(img, rect.x, rect.y, rect.w, rect.h, 0, 0, rect.w, rect.h);
  const data = s.ctx.getImageData(0, 0, rect.w, rect.h);
  data.data.set(fn(data.data));
  s.ctx.putImageData(data, 0, 0);
  return s.canvas;
};

const sameLayer = (a: Layer, b: Layer) => a.file === b.file && a.at[0] === b.at[0] && a.at[1] === b.at[1] && a.src.x === b.src.x && a.src.y === b.src.y;

const drawHead = (ctx: CanvasRenderingContext2D, img: CanvasImageSource, head: Head, place: Extract<DrawStep, { op: 'head' }>['place'], fitted = false) => {
  const { w, h } = head.src;
  const canvas = redrawn(img, head.src, px => {
    const out = new Uint8ClampedArray(px.length);
    for (let i = 0; i < px.length; i += 4) {
      const u = (i / 4) % w;
      const nape = head.side ? neckShade(u, Math.floor(i / 4 / w), w, head.chin[1], head.side) : 0;
      const [r, g, b] = headPixel([px[i] ?? 0, px[i + 1] ?? 0, px[i + 2] ?? 0], u, w, head.skin, place.shade, place.light, nape, head.tone);
      out[i] = r; out[i + 1] = g; out[i + 2] = b;
      let alpha = px[i + 3] ?? 0;
      if (fitted) {
        // The older painted shoulders need the full cut-out. On the new collar,
        // taper just the nape from behind the ear. Leave the jaw and mask intact.
        const back = (head.side === 'a' ? u : w - 1 - u) / w;
        const y = Math.floor(i / 4 / w) / head.chin[1];
        alpha *= sat((.92 + .24 * sat((back - .29) / .25) - y) / .14);
      }
      out[i + 3] = alpha;
    }
    return out;
  });
  const t = headTransform(head, place);
  const c = Math.cos(t.angle) * t.scale;
  const s = Math.sin(t.angle) * t.scale;
  ctx.save();
  ctx.transform(c, s, -s, c, t.tx, t.ty);
  ctx.drawImage(canvas, 0, 0, w, h);
  ctx.restore();
};

// Left and right halves share a baseline. Each strip packs three columns at
// 360 × 1296. The skin uses the head's ink and stock, with a flat lit swatch.
function dressBody(body: NonNullable<Pose['bodies']>[number], images: ReadonlyMap<string, CanvasImageSource>) {
  const strip = images.get(body.file)!;
  const ramp = Array.from({ length: 256 }, (_, v) => headPixel([v, v, v], 0, 1, body.head.skin, 0, 'left'));
  const rect = { x: 0, y: 0, w: 360, h: 1296 };
  const skin = redrawn(strip, rect, px => {
    for (let i = 0; i < px.length; i += 4) if (px[i + 3]) px.set(ramp[px[i]!]!, i);
    return px;
  });
  const kit = redrawn(strip, { ...rect, x: 360 }, px => tintPixels(px, body.trunks));
  return (ctx: CanvasRenderingContext2D, n: number, x: number) => {
    if (body.scale) {
      ctx.save();
      ctx.translate((x + 180) * (1 - body.scale), 402 * (1 - body.scale));
      ctx.scale(body.scale, body.scale);
    }
    for (const img of [skin, kit, strip]) ctx.drawImage(img, img === strip ? 720 : 0, n * 432, 360, 432, x, 0, 360, 432);
    const [cx, cy, height, rotate] = body.anchors[n]!;
    drawHead(ctx, images.get(body.head.file)!, body.head, {
      chin: [cx!, cy!], crown: [cx!, cy! - height!], rotate: rotate!, shade: 0, light: 'left',
    }, true);
    if (body.scale) ctx.restore();
  };
}

export type ScheduleCel = (draw: () => void, ms: number) => void;

/** Always commit a whole drawing. Keep the same images for the complete beat, even on a late load. */
function drawPose(ctx: CanvasRenderingContext2D, pose: Pose, images: ReadonlyMap<string, CanvasImageSource>,
  later?: ScheduleCel, hit = 400): boolean {
  const { house, layers, cage, scene, gear = [] } = pose;
  if (!images.has(house) || layers.some(file => !images.has(file)) || gear.some(g => !images.has(g.file)) || (cage && !images.has(cage.file))) return false;
  if (pose.bodies?.some(b => !images.has(b.file) || !images.has(b.head.file))) return false;
  const bodies = pose.bodies?.map(b => dressBody(b, images));
  // Read the kit pixels once up front. A later cut only draws prepared images.
  const kit = gear.map(({ file, colour }) => redrawn(images.get(file)!,
    { x: 0, y: 0, w: 720, h: 1296 }, px => tintPixels(px, colour)));
  const draw = (n: number) => {
    ctx.drawImage(images.get(house)!, 0, 0, 720, 432);
    bodies?.forEach((drawBody, side) => drawBody(ctx, n, side * 360));
    for (const file of layers) ctx.drawImage(images.get(file)!, 0, n * 432, 720, 432, 0, 0, 720, 432);
    for (const cloth of kit) ctx.drawImage(cloth, 0, n * 432, 720, 432, 0, 0, 720, 432);
    if (cage) ctx.drawImage(images.get(cage.file)!, cage.src.x, cage.src.y, cage.src.w, cage.src.h, ...cage.at, cage.src.w, cage.src.h);
  };
  const impact = scene === 'strike' || scene === 'impact';
  if (!later) draw(impact || scene === 'hold' ? 1 : 2);
  else {
    draw(0);
    // A working hold ends on the reach. Only a recorded submission can play the third drawing.
    if (scene === 'hold') { later(() => draw(1), 300); return true; }
    // The strike lands on the sound. The tap is the third drawing. Hold the raised wrist for the call.
    const times = impact ? [hit, hit + 230] as const : scene === 'tap' ? [300, 550] as const : [250, 525] as const;
    later(() => draw(1), times[0]);
    later(() => draw(2), times[1]);
  }
  return true;
}

/** Draw the plan's steps in order. `t.react` (0 to 1) is the alpha of a react layer that carries `fadeAt`. */
export function drawPainting(ctx: CanvasRenderingContext2D, plan: PaintingPlan, images: ReadonlyMap<string, CanvasImageSource>, t: { react: number; later?: ScheduleCel; hit?: number }): void {
  if (plan.pose && drawPose(ctx, plan.pose, images, t.later, plan.pose.hit ?? t.hit)) return;
  const place = (img: CanvasImageSource, l: Layer) => ctx.drawImage(img, l.src.x, l.src.y, l.src.w, l.src.h, l.at[0], l.at[1], l.src.w, l.src.h);
  plan.steps.forEach((step, i) => {
    if (step.op === 'head') {
      const img = images.get(step.head.file);
      if (img) drawHead(ctx, img, step.head, step.inkRotate === undefined ? step.place : { ...step.place, rotate: step.inkRotate });
      else if (step.fallback) {
        const cut = images.get(step.fallback.file);
        if (cut) drawHead(ctx, cut, step.fallback, step.place);
      }
      return;
    }
    const img = images.get(step.layer.file);
    if (!img) return;
    if (step.op === 'tint') {
      place(redrawn(img, step.layer.src, px => (step.skin ? tintSkin : tintPixels)(px, step.colour)), { ...step.layer, src: { ...step.layer.src, x: 0, y: 0 } });
      return;
    }
    const next = plan.steps[i + 1];
    if (next && next.op === 'tint' && sameLayer(next.layer, step.layer)) return; // the tinted copy replaces the grey one
    if (step.fadeAt === undefined) { place(img, step.layer); return; }
    const was = ctx.globalAlpha;
    ctx.globalAlpha = t.react;
    place(img, step.layer);
    ctx.globalAlpha = was;
  });
}
