import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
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
const finishes = [
  { kind: 'slam', a: bill, b: jake, view: 'moment', id: 'slam-1', cuts: [350, 580] },
  { kind: 'knee', a: condor, b: flash, view: 'moment', id: 'knee-1', cuts: [450, 680] },
  { kind: 'decisive', a: fighter('w-strong-u30-01', 'strong'), b: fighter('w-lean-u30-01', 'lean'), view: 'moment', id: 'decisive-1', cuts: [350, 580] },
  { kind: 'tap', a: abe, b: flash, view: 'result', id: 'tap-2', cuts: [250, 525] },
  { kind: 'belt', a: fighter('m-heavy-u30-03', 'heavy'), b: fighter('m-light-30s-02', 'light'), view: 'moment', id: 'belt-1', cuts: [300, 530] },
  { kind: 'belt', a: fighter('m-heavy-u30-03', 'heavy'), b: fighter('m-light-30s-02', 'light'), view: 'result', id: 'belt-2', cuts: [250, 525] },
  { kind: 'called_off', a: fighter('m-heavy-37p-08', 'heavy'), b: fighter('m-giant-any-02', 'giant'), view: 'moment', id: 'called_off-1', cuts: [350, 580] },
  { kind: 'called_off', a: fighter('m-heavy-37p-08', 'heavy'), b: fighter('m-giant-any-02', 'giant'), view: 'result', id: 'called_off-2', cuts: [250, 525] },
  { kind: 'stoppage', a: fighter('w-strong-u30-01', 'strong'), b: fighter('w-lean-u30-01', 'lean'), view: 'moment', id: 'stoppage-1', cuts: [550, 780] },
  { kind: 'stoppage', a: fighter('w-strong-u30-01', 'strong'), b: fighter('w-lean-u30-01', 'lean'), view: 'result', id: 'stoppage-2', cuts: [250, 525] },
] as const;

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
    finish(fighter('w-strong-u30-01', 'strong'), fighter('w-lean-u30-01', 'lean')).result,
    ...finishes.map(({ a, b, kind, view }) => finish(a, b, kind)[view])]) {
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

describe.each(finishes)('$id in ink', ({ kind, a, b, view, id, cuts }) => {
  it('requires both likenesses in order and keeps the complete painting available', () => {
    const p = finish({ ...a, id: 'renamed' }, b, kind);
    const plan = p[view];
    expect(plan.pose?.layers.map(f => f.split('.')[0])).toEqual(['body', 'a', 'b'].map(part => 'pose-' + id + '-' + part));
    expect(plan.pose?.gear?.map(g => g.colour)).toEqual([index.heads[a.head]?.mask ?? a.trunks, b.trunks]);
    expect(poseFiles(plan).some(f => p.files.includes(f))).toBe(false);
    expect(plan.steps.filter(s => s.op === 'head').map(s => s.head.file).sort()).toEqual([index.heads[a.head]!.file, index.heads[b.head]!.file].sort());
    expect(finish(b, a, kind)[view].pose).toBeUndefined();
    expect(finish(a, { ...b, head: a.head }, kind)[view].pose).toBeUndefined();
    const mismatch = (f: Fighter): Fighter => ({ ...f, build: ({ heavy: 'light', giant: 'heavy', light: 'heavy', strong: 'lean', lean: 'strong' } as const)[f.build] });
    expect(finish(mismatch(a), b, kind)[view].pose).toBeUndefined();
    expect(finish(a, mismatch(b), kind)[view].pose).toBeUndefined();
    for (const other of ['stoppage', 'called_off', 'belt'] as const) {
      if (other === kind) continue;
      const otherCast = finishes.find(x => x.kind === other && x.view === view && x.a.head === a.head && x.b.head === b.head);
      const layers = finish(a, b, other)[view].pose?.layers;
      if (otherCast) expect(layers?.[0]).toContain('pose-' + otherCast.id + '-body.');
      else expect(layers).toBeUndefined();
    }
  });

  it('lands on the recorded beat, holds the key drawing and rejects incomplete strips', async () => {
    const { drawPainting } = await import('../src/finish-draw');
    const p = planFinish({ a, b, kind, house: 'light', cage: true }, index);
    if (!p.ok || !p[view].pose) throw Error('missing ' + id);
    const pose = { ...p[view].pose!, gear: [] };
    expect(pose.house).toContain('thin');
    const images = new Map([...poseFiles(p[view]), pose.cage!.file].map(f => [f, f as unknown as CanvasImageSource]));
    const drawn: [string, number][] = [];
    const ctx = { drawImage(f: string, _x: number, y: number) { drawn.push([f, y]); } } as unknown as CanvasRenderingContext2D;
    const plan = { ...p[view], pose };
    const times: number[] = [];
    drawPainting(ctx, plan, images, { react: 1, later: (fn, ms) => { times.push(ms); fn(); } });
    expect(times).toEqual(cuts);
    const frame = (y: number) => [[pose.house, 0], ...pose.layers.map(f => [f, y]), [pose.cage!.file, pose.cage!.src.y]];
    expect(drawn.splice(0)).toEqual([0, 432, 864].flatMap(frame));
    drawPainting(ctx, plan, images, { react: 1 });
    expect(drawn.splice(0)).toEqual(frame(view === 'result' ? 864 : 432));
    images.delete(pose.layers[2]!);
    drawPainting(ctx, plan, images, { react: 1 });
    expect(drawn.some(([file]) => file === pose.house)).toBe(false);
  });
});

describe('interchangeable ink drawings', () => {
  function cast(a: Fighter, b: Fighter, kind: MomentKind = 'decisive', ink = true) {
    const p = planFinish({ kind, a, b, house: 'light', cage: true }, index, ink ? flashes.heads : undefined);
    if (!p.ok) throw Error(p.reason);
    return p;
  }
  it('uses both ink heads on the heavy decision, the beaten one straining, and keeps the ordinary layers available', () => {
    const { result, files } = cast(bill, jake);
    expect(result.pose?.scene).toBe('raise');
    expect(result.pose?.bodies?.map(b => b.head.file)).toEqual([flashes.heads![bill.head]!.file, flashes.heads![jake.head]!.strain]);
    expect(result.pose?.house).toContain('ink-thin');
    expect(result.pose?.cage).toBeDefined();
    expect(poseFiles(result)).toHaveLength(4);
    expect(poseFiles(result).some(f => files.includes(f))).toBe(false);
  });

  for (const kind of ['decisive', 'belt', 'called_off'] as const) {
    it(`draws both ${kind} views for all nine heavy, light and giant combinations`, async () => {
      const { default: sharp } = await import('sharp');
      const { createHash } = await import('node:crypto');
      const mask = fighter('m-light-any-mask-02', 'light');
      const giant = fighter('m-giant-any-03', 'giant');
      for (const a of [bill, mask, abe]) for (const b of [jake, flash, giant]) {
        const { moment, result } = cast(a, b, kind);
        expect(moment.pose?.hit).toBe(kind === 'belt' ? 300 : 350);
        expect(result.pose?.scene).toBe('raise');
        for (const [i, plan] of [moment, result].entries()) {
          const drawings = plan.pose?.bodies;
          expect(drawings).toHaveLength(2);
          expect(drawings?.map(d => d.trunks)).toEqual([index.heads[a.head]!.mask ?? a.trunks, b.trunks]);
          expect(drawings?.map(d => d.head.skin)).toEqual([index.heads[a.head]!.skin, index.heads[b.head]!.skin]);
          expect(drawings?.map(d => d.head.side)).toEqual(['a', 'b']);
          for (const [slot, body] of drawings!.entries()) {
            const source = slot && kind === 'belt' && b.build === 'giant' ? 'decisive' : kind;
            expect(body.file).toContain(`pose-cast-${source}-${i + 1}-${slot ? 'b' : 'a'}-${slot ? b.build : a.build}.`);
            const [own, other] = slot ? [b, a] : [a, b];
            const shouldScale = kind === 'called_off' && other.build === 'giant' && own.build !== 'giant';
            expect(body.scale).toBe(shouldScale ? .86 : undefined);
            if (own.build === 'giant') {
              for (const anchor of body.anchors) expect(anchor[1]! - anchor[2]!).toBeGreaterThan(0);
            }
            expect(body.anchors).toHaveLength(3);
            expect(body.anchors.every(p => p.length === 4 && p.every(Number.isFinite))).toBe(true);
          }
          for (const file of poseFiles(plan).slice(1)) {
            const buf = readFileSync(join(art, 'poses/derived', file));
            expect(file).toContain('.' + createHash('sha256').update(buf).digest('hex').slice(0, 8) + '.webp');
            expect(await sharp(buf).metadata()).toMatchObject({ width: file.includes('-ref.') ? 720 : 1080, height: 1296 });
          }
        }
      }
    });
  }
  it('keeps both women in their own suit and skin in each view within the download budget', async () => {
    const { default: sharp } = await import('sharp');
    const { createHash } = await import('node:crypto');
    const women = [fighter('w-lean-30s-01', 'lean'), fighter('w-strong-any-mask-01', 'strong')];
    const files = new Set<string>();
    for (const kind of ['decisive', 'called_off', 'belt'] as const) for (const a of women) for (const b of women) {
      const drawing = cast(a, { ...b, id: 'other', trunks: '#793112' }, kind);
      for (const plan of [drawing.moment, drawing.result]) {
        const pair = plan.pose?.bodies;
        expect(pair?.map(d => d.head.skin)).toEqual([index.heads[a.head]!.skin, index.heads[b.head]!.skin]);
        expect(pair?.map(d => d.trunks)).toEqual([index.heads[a.head]!.mask ?? a.trunks, index.heads[b.head]!.mask ?? '#793112']);
        for (const [i, body] of pair!.entries()) {
          expect(body.head.side).toBe(i ? 'b' : 'a');
          expect(body.file).toContain(`-${i ? 'b' : 'a'}-${i ? b.build : a.build}.`);
          expect(drawing.files).not.toContain(body.file);
          expect(body.anchors).toHaveLength(3);
          expect(body.anchors.every(p => p.length === 4 && p.every(Number.isFinite))).toBe(true);
          files.add(body.file);
        }
      }
    }
    let bytes = 0;
    for (const file of files) {
      const buf = readFileSync(join(art, 'poses/derived', file));
      expect(file).toContain('.' + createHash('sha256').update(buf).digest('hex').slice(0, 8) + '.webp');
      expect(await sharp(buf).metadata()).toMatchObject({ width: 1080, height: 1296 });
      bytes += buf.length;
    }
    expect(bytes).toBeLessThan(1_200_000);
  });

  it('preserves named casts, unsupported pairs, incomplete heads and aliases for other kinds', () => {
    for (const { a, b, kind, view } of finishes) expect(cast(a, b, kind)[view].pose).toEqual(cast(a, b, kind, false)[view].pose);
    for (const kind of ['slam', 'knee', 'stoppage', 'tap'] as const) expect(cast(jake, bill, kind).result.pose).toBeUndefined();
    for (const p of [cast(abe, bill, 'decisive', false), cast(fighter('w-lean-u30-01', 'lean'), fighter('w-strong-u30-01', 'strong'), 'belt', false), finish(bill, jake)]) {
      expect(p.moment.pose).toBeUndefined();
      expect(p.result.pose).toBeUndefined();
    }
    expect(cast(condor, bill).result.pose).toEqual(cast(condor, bill, 'decisive', false).result.pose);
  });
});

// The cold review (I518): "Referee Keene has dark hair during the match and grey hair when he raises the winner's hand."
describe('the official', () => {
  const sheets = JSON.parse(readFileSync(join(art, 'poses/derived/bodies.json'), 'utf8')) as Record<string, { ref: string }>;
  it('has the same dark hair in every moving drawing', async () => {
    for (const [view, { ref }] of Object.entries(sheets)) {
      const { data, info } = await sharp(join(art, 'poses/derived', ref)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      for (let row = 0; row < 3; row++) {
        const at = (x: number, y: number) => 4 * ((row * 432 + y) * info.width + x);
        let crown = 0;
        while (!Array.from({ length: 30 }, (_, i) => data[at(345 + i, crown) + 3]!).some((a) => a > 200)) crown++;
        let hair = 0, grey = 0;
        for (let y = crown; y < crown + 12; y++) for (let x = 330; x < 390; x++) {
          const o = at(x, y), [r, g, b] = [data[o]!, data[o + 1]!, data[o + 2]!];
          if (data[o + 3]! < 200 || Math.max(r, g, b) - Math.min(r, g, b) > 0.35 * Math.max(r, g, b)) continue;
          hair++; if (0.3 * r + 0.59 * g + 0.11 * b > 140) grey++;
        }
        expect(hair, `${view}, drawing ${row + 1}`).toBeGreaterThan(40);
        // The grey sheets had 32% or more; the figure's soft edge and his forehead leave up to 25%.
        expect(grey / hair, `${view}, drawing ${row + 1}`).toBeLessThan(0.28);
      }
    }
  });
});
