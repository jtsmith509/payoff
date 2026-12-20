import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { poseFiles } from '../src/ringside-poses';
import { planFlash } from '../src/flash-plan';
import { planFinish, type Fighter, type FinishIndex } from '../src/finish-plan';
import type { FlashIndex } from '../src/flash-index';
import type { MomentKind } from '../src/moment';

const art = join(__dirname, '../art');
const flashes = JSON.parse(readFileSync(join(art, 'flashes/derived/index.json'), 'utf8')) as FlashIndex;
const index = JSON.parse(readFileSync(join(art, 'finishes/derived/index.json'), 'utf8')) as FinishIndex;
const fighter = (head: string, build: Fighter['build']): Fighter => ({ id: head, head, build, trunks: '#543432' });
const bill = fighter('m-heavy-37p-06', 'heavy'), jake = fighter('m-heavy-u30-06', 'heavy');
const abe = fighter('abe-slade', 'giant'), flash = fighter('flash-radford', 'light');
const condor = fighter('midnight-condor', 'light');
function strike(a: Fighter, b: Fighter) {
  const p = planFlash(flashes.frames.strike, a, b, index.heads, { thin: false, cage: null });
  if (!p.ok) throw Error(p.reason);
  return p.plan;
}
function finish(a: Fighter, b: Fighter, kind: MomentKind = 'decisive') {
  const p = planFinish({ kind, a, b, house: 'strong', cage: false }, index);
  if (!p.ok) throw Error(p.reason);
  return p;
}
describe('in-ring likeness', () => {
  it('selects the strike by both faces, roles and builds, even under different ring names', () => {
    expect(strike({ ...bill, id: 'C0003' }, jake)).toMatchObject({ pose: { scene: 'strike' } });
    for (const p of [strike(jake, bill), strike(bill, flash), strike({ ...bill, build: 'light' }, jake)]) {
      expect(p).not.toHaveProperty('pose');
      expect(p.steps.filter(s => s.op === 'head')).toHaveLength(2);
    }
  });
  it('shows the hold only on the matching submission', () => {
    expect(finish(abe, flash, 'tap').moment).toMatchObject({ pose: { scene: 'tap' } });
    expect(finish(flash, abe, 'tap').moment).not.toHaveProperty('pose');
    expect(finish(abe, flash, 'stoppage').moment).not.toHaveProperty('pose');
  });
  it('raises the actual winner’s hand and leaves a belt, a wave-off and a substitute alone', () => {
    expect(finish(condor, flash).result).toMatchObject({ pose: { scene: 'raise' } });
    expect(finish(condor, bill, 'slam').result).toMatchObject({ pose: { scene: 'raise' } });
    expect(finish(bill, condor).result).not.toHaveProperty('pose');
    for (const kind of ['called_off', 'belt'] as const) expect(finish(condor, bill, kind).result).not.toHaveProperty('pose');
    expect(finish(fighter('w-strong-u30-01', 'strong'), fighter('w-lean-u30-01', 'lean')).result).toMatchObject({ pose: { scene: 'raise' } });
  });
});

it('packs three complete positions for each role, including alternate crowds and the cage in front', async () => {
  const { default: sharp } = await import('sharp');
  const { createHash } = await import('node:crypto');
  const thin = planFlash(flashes.frames.strike, bill, jake, index.heads, { thin: true, cage: null });
  expect(thin.ok && thin.plan.pose?.house).toContain('thin');
  const cage = planFinish({ a: condor, b: flash, house: 'light', cage: true, kind: 'decisive' }, index);
  expect(cage.ok && cage.result.pose?.cage?.file).toMatch(/^cage\./);
  for (const p of [strike(bill, jake), finish(abe, flash, 'tap').moment, finish(condor, flash).result,
    finish(fighter('w-strong-u30-01', 'strong'), fighter('w-lean-u30-01', 'lean')).result]) {
    expect(p.pose).toBeDefined();
    for (const file of poseFiles(p)) {
      const buf = readFileSync(join(art, 'poses/derived', file));
      expect(file).toContain(createHash('sha256').update(buf).digest('hex').slice(0, 8));
      expect(await sharp(buf).metadata()).toMatchObject({ width: 720, height: file === p.pose!.house ? 432 : 1296 });
    }
  }
});

it('keeps the held wrist overhead for a still and lays the cage last', async () => {
  const { drawPainting } = await import('../src/finish-draw');
  const p = planFinish({ a: condor, b: flash, house: 'strong', cage: true, kind: 'decisive' }, index);
  if (!p.ok || !p.result.pose) throw Error('expected a raised hand');
  const v = p.result.pose;
  const order: [string, number][] = [];
  const ctx = { drawImage(file: string, _x: number, y: number) { order.push([file, y]); } } as unknown as CanvasRenderingContext2D;
  const files = [v.house, ...v.layers, v.cage!.file];
  drawPainting(ctx, { ...p.result, pose: { ...v, gear: [] } }, new Map(files.map(f => [f, f as unknown as CanvasImageSource])), { react: 1 });
  expect(order).toEqual([[v.house, 0], ...v.layers.map(f => [f, 864]), [v.cage!.file, v.cage!.src.y]]);
});

it('takes kit colours from both wrestlers and uses the mask swatch for the Condor', () => {
  const red = { ...bill, trunks: '#8a1f22' }, blue = { ...jake, trunks: '#1f3a6b' };
  expect(strike(red, blue).pose?.gear?.map(g => g.colour)).toEqual([red.trunks, blue.trunks]);
  expect(finish(abe, flash, 'tap').moment.pose?.gear?.map(g => g.colour)).toEqual([abe.trunks, flash.trunks]);
  expect(finish(condor, flash).result.pose?.gear?.map(g => g.colour)).toEqual([index.heads[condor.head]?.mask]);
});

it('shows the arm lock during a bout with the referee watching, saving the tap for a recorded submission', async () => {
  const { drawPainting } = await import('../src/finish-draw');
  const hold = planFlash(flashes.frames.hold, abe, flash, index.heads, { thin: false, cage: null });
  if (!hold.ok) throw Error(hold.reason);
  const tap = finish(abe, flash, 'tap').moment;
  expect(hold.plan.pose?.scene).toBe('hold');
  expect(hold.plan.pose?.layers).toEqual(tap.pose?.layers);
  expect(tap.pose?.layers[0]).toContain('armbar-ref');
  const reverse = planFlash(flashes.frames.hold, flash, abe, index.heads, { thin: false, cage: null });
  expect(reverse.ok && reverse.plan.pose).toBeUndefined();
  for (const plan of [hold.plan, tap]) {
    const pose = plan.pose!;
    const files = poseFiles(plan);
    const drawn: number[] = [];
    const ctx = { drawImage(file: string, _x: number, y: number) {
      if (file === pose.layers[0]) drawn.push(y);
    } } as unknown as CanvasRenderingContext2D;
    const images = new Map(files.map(f => [f, f as unknown as CanvasImageSource]));
    const p = { ...plan, pose: { ...pose, gear: [] } };
    drawPainting(ctx, p, images, { react: 1, later: fn => fn() });
    expect(drawn).toEqual(plan === tap ? [0, 432, 864] : [0, 432]);
    drawPainting(ctx, p, images, { react: 1 });
    expect(drawn.at(-1)).toBe(plan === tap ? 864 : 432);
  }
});
