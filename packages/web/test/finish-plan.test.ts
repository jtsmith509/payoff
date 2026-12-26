import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { packFinishIndex } from '../art/pack';
import { fightersOf, planFinish, readFinishIndex, type Build, type DrawStep, type Fighter, type FigureBuild, type FinishIndex, type Layer, type Painting } from '../src/finish-plan';
import type { RingMoment } from '../src/moment';

const L = (file: string, n = 0): Layer => ({ file, src: { x: n, y: 0, w: 10, h: 10 }, at: [n, n] });
const fig = (tag: string, tone?: 'a' | 'b'): FigureBuild => ({
  ink: L(`${tag}.webp`, 1), skin: L(`${tag}.webp`, 2), trunks: L(`${tag}.webp`, 3),
  ...(tone ? { over: L(`${tag}.webp`, 4), overSkin: L(`${tag}.webp`, 5), overTrunks: L(`${tag}.webp`, 6), tone } : {}),
  head: { chin: [5, 5], crown: [5, 0], rotate: -6, shade: 0.2, light: 'left' },
});
const builds = (side: string, tone?: 'a' | 'b'): Partial<Record<Build, FigureBuild>> =>
  Object.fromEntries((['light', 'heavy', 'giant', 'lean', 'strong'] as Build[]).map((b) => [b, fig(`${side}-${b}`, tone)]));
const painting = (pid: string, extra: Partial<Painting> = {}): Painting => ({
  id: pid, hit: 0.5, order: ['ref', 'a', 'b'], base: L(`${pid}.webp`), thin: L('thin.webp'), react: L(`${pid}.webp`, 7),
  ropes: L(`${pid}.webp`, 8), cage: L('cage.webp'), ref: L(`${pid}.webp`, 9),
  figures: { a: builds(`${pid}-a`), b: builds(`${pid}-b`, 'b') }, ...extra,
});
const head = (stem: string, skin: string, mask?: string) => ({ file: `head-${stem}.webp`, src: { x: 0, y: 0, w: 5, h: 5 }, chin: [2, 4] as [number, number], crown: [2, 0] as [number, number], skin, ...(mask ? { mask } : {}) });
const index: FinishIndex = {
  version: 1, size: [720, 432],
  paintings: { 'tap-1': painting('tap-1'), 'tap-2': painting('tap-2'), 'knee-2': painting('knee-2', { order: ['b', 'a', 'ref'] }), 'slam-1': painting('slam-1'), 'slam-2': { same: 'knee-2', hit: 0.35 } },
  heads: { abe: head('abe', '#875c3e'), flash: head('flash', '#c89070'), condor: head('condor', '#9a6a48', '#947c4f'), wl: head('wl', '#e0b090') },
};
const fa: Fighter = { id: 'a', build: 'giant', head: 'abe', trunks: '#111111' };
const fb: Fighter = { id: 'b', build: 'light', head: 'flash', trunks: '#222222' };
const input = (o: Partial<Parameters<typeof planFinish>[0]> = {}) => ({ kind: 'tap' as const, a: fa, b: fb, house: 'strong' as const, cage: false, ...o });
const ok = (p: ReturnType<typeof planFinish>) => { if (!p.ok) throw new Error(p.reason); return p; };
const tintOf = (steps: DrawStep[], layer: Layer) => steps.find((s) => s.op === 'tint' && s.layer === layer) as Extract<DrawStep, { op: 'tint' }> | undefined;

describe('planFinish', () => {
  it('tap: giant over light draws base, react, figures in order, ropes', () => {
    const p = ok(planFinish(input(), index));
    const ops = p.moment.steps.map((s) => s.op);
    expect(ops.slice(0, 2)).toEqual(['layer', 'layer']);
    expect(ops[ops.length - 1]).toBe('layer');
    const t = index.paintings['tap-1'] as Painting;
    expect(p.moment.steps[0]).toEqual({ op: 'layer', layer: t.base });
    expect(p.moment.steps[1]).toEqual({ op: 'layer', layer: t.react, fadeAt: t.hit });
    expect(p.moment.steps[ops.length - 1]).toEqual({ op: 'layer', layer: t.ropes });
    const h = p.moment.steps.find((s) => s.op === 'head') as Extract<DrawStep, { op: 'head' }>;
    expect(h.place).toBe(t.figures.a.giant!.head);
    expect(h.head).toBe(index.heads.abe);
    // order ref, a, b: ref ink first, then a (ink skin trunks head), then b
    expect(p.moment.steps[2]).toEqual({ op: 'layer', layer: t.ref });
    expect(p.result.steps[1]).toEqual({ op: 'layer', layer: (index.paintings['tap-2'] as Painting).react });
  });

  it('draws each figure whole: ink, skin, trunks, head, then over layers', () => {
    const p = ok(planFinish(input(), index));
    const t = index.paintings['tap-1'] as Painting;
    const b = t.figures.b.light!;
    const desc = p.moment.steps.map((s) => (s.op === 'head' ? 'head' : s.op === 'tint' ? `tint:${s.layer.src.x}` : `layer:${s.layer.src.x}`));
    const iA = desc.indexOf('head');
    expect(desc.slice(iA - 5, iA + 1)).toEqual(['layer:1', 'layer:2', 'tint:2', 'layer:3', 'tint:3', 'head']);
    const iB = desc.lastIndexOf('head');
    expect(desc.slice(iB + 1, iB + 6)).toEqual(['layer:4', 'layer:5', 'tint:5', 'layer:6', 'tint:6']);
    expect(b.over).toBeDefined();
  });

  it("skin tints take the head's colour; trunks the fighter's; a masked head's trunks the mask", () => {
    const t = index.paintings['tap-1'] as Painting;
    const p = ok(planFinish(input(), index));
    expect(tintOf(p.moment.steps, t.figures.a.giant!.skin!)!.colour).toBe('#875c3e');
    expect(tintOf(p.moment.steps, t.figures.a.giant!.trunks!)!.colour).toBe('#111111');
    const m = ok(planFinish(input({ a: { ...fa, head: 'condor' } }), index));
    expect(tintOf(m.moment.steps, t.figures.a.giant!.trunks!)!.colour).toBe('#947c4f');
    expect(tintOf(m.moment.steps, t.figures.a.giant!.skin!)!.colour).toBe('#9a6a48');
  });

  it("over layers take the tone wrestler's colours", () => {
    const t = index.paintings['tap-1'] as Painting;
    const b = t.figures.b.light!;
    const p = ok(planFinish(input(), index));
    expect(tintOf(p.moment.steps, b.overSkin!)!.colour).toBe('#c89070');
    expect(tintOf(p.moment.steps, b.overTrunks!)!.colour).toBe('#222222');
  });

  it('light house uses the thin base, or falls back', () => {
    const p = ok(planFinish(input({ house: 'light' }), index));
    expect(p.moment.steps[0]).toEqual({ op: 'layer', layer: (index.paintings['tap-1'] as Painting).thin });
    const bare: FinishIndex = { ...index, paintings: { ...index.paintings, 'tap-1': painting('tap-1', { thin: undefined }) } };
    expect(planFinish(input({ house: 'light' }), bare)).toEqual({ ok: false, reason: 'no thin house' });
  });

  it('cage match adds the cage last, or falls back', () => {
    const t = index.paintings['tap-1'] as Painting;
    const p = ok(planFinish(input({ cage: true }), index));
    expect(p.moment.steps[p.moment.steps.length - 1]).toEqual({ op: 'layer', layer: t.cage });
    expect(p.moment.steps[p.moment.steps.length - 2]).toEqual({ op: 'layer', layer: t.ropes });
    const bare: FinishIndex = { ...index, paintings: { ...index.paintings, 'tap-1': painting('tap-1', { cage: undefined }) } };
    expect(planFinish(input({ cage: true }), bare)).toEqual({ ok: false, reason: 'no cage' });
  });

  it('missing head falls back', () => {
    expect(planFinish(input({ a: { ...fa, head: 'nobody' } }), index)).toEqual({ ok: false, reason: 'no head for nobody' });
  });

  it('mixed divisions fall back', () => {
    expect(planFinish(input({ b: { ...fb, build: 'lean' } }), index)).toEqual({ ok: false, reason: 'mixed divisions' });
    expect(planFinish(input({ a: { ...fa, build: 'strong', head: 'wl' }, b: { ...fb, build: 'lean' } }), index).ok).toBe(true);
  });

  it('missing painting and missing build fall back', () => {
    expect(planFinish(input({ kind: 'belt' }), index)).toEqual({ ok: false, reason: 'no painting belt-1' });
    const bare: FinishIndex = { ...index, paintings: { ...index.paintings, 'tap-1': painting('tap-1', { figures: { a: {}, b: builds('x') } }) } };
    expect(planFinish(input(), bare)).toEqual({ ok: false, reason: 'no a giant in tap-1' });
  });

  it('same painting', () => {
    const p = ok(planFinish(input({ kind: 'slam' }), index));
    expect(p.moment.id).toBe('slam-1');
    expect(p.result.id).toBe('knee-2');
    expect(new Set(p.files).size).toBe(p.files.length);
    expect(p.files).toContain('knee-2.webp');
    expect(p.result.steps[1]).toMatchObject({ op: 'layer' });
    // order b, a, ref in knee-2: the ref is last, before ropes
    const t = index.paintings['knee-2'] as Painting;
    expect(p.result.steps[p.result.steps.length - 2]).toEqual({ op: 'layer', layer: t.ref });
  });

  it('the react fades at hit in the moment plan only', () => {
    const p = ok(planFinish(input({ kind: 'slam' }), index));
    expect(p.moment.steps[1]).toMatchObject({ fadeAt: 0.5 });
    expect(p.result.steps[1]).not.toHaveProperty('fadeAt');
  });

  it('pool head on a giant: one head stem on two builds draws each its own figure', () => {
    const t = index.paintings['tap-1'] as Painting;
    const p = ok(planFinish(input({ a: { ...fa, head: 'abe' }, b: { ...fb, head: 'abe', build: 'giant' } }), index));
    const heads = p.moment.steps.filter((s) => s.op === 'head') as Extract<DrawStep, { op: 'head' }>[];
    expect(heads.map((h) => h.head)).toEqual([index.heads.abe, index.heads.abe]);
    expect(heads[0]!.place).toBe(t.figures.a.giant!.head);
    expect(heads[1]!.place).toBe(t.figures.b.giant!.head);
    for (const side of ['a', 'b'] as const) expect(tintOf(p.moment.steps, t.figures[side].giant!.skin!)!.colour).toBe('#875c3e');
    const q = ok(planFinish(input({ b: { ...fb, head: 'abe', build: 'heavy' } }), index));
    const hs = q.moment.steps.filter((s) => s.op === 'head') as Extract<DrawStep, { op: 'head' }>[];
    expect(hs[1]!.place).toBe(t.figures.b.heavy!.head);
  });
});

describe('fightersOf', () => {
  const m = (o: Partial<RingMoment>) => ({ winner: 'w', loser: 'l', ids: ['l', 'w'], ...o }) as RingMoment;
  const look = (i: string) => ({ build: 'heavy' as Build, head: i === 'x' ? null : `stem-${i}`, trunks: `#${i}` });
  it('winner is a, loser b', () => {
    expect(fightersOf(m({}), look)).toEqual({ a: { id: 'w', build: 'heavy', head: 'stem-w', trunks: '#w' }, b: { id: 'l', build: 'heavy', head: 'stem-l', trunks: '#l' } });
  });
  it('called off puts ids[0] as a', () => {
    const r = fightersOf(m({ winner: null, loser: null, ids: ['p', 'q'] }), look)!;
    expect([r.a.id, r.b.id]).toEqual(['p', 'q']);
  });
  it('a drawn face gives null', () => {
    expect(fightersOf(m({ winner: 'x' }), look)).toBeNull();
  });
});

describe('readFinishIndex', () => {
  const doc = (t: string | null) => ({ getElementById: (i: string) => (i === 'finish-data' && t !== null ? { textContent: t } : null) });
  it('reads, or returns null when absent or unreadable', () => {
    expect(readFinishIndex(doc(JSON.stringify(index)))).toEqual(index);
    expect(readFinishIndex(doc(null))).toBeNull();
    expect(readFinishIndex(doc('{nope'))).toBeNull();
    expect(readFinishIndex(doc('{"version":2}'))).toBeNull();
    expect(readFinishIndex(null)).toBeNull();
  });
});

describe('against the real index', () => {
  const derived = join(__dirname, '../art/finishes/derived');
  const real = JSON.parse(readFileSync(join(derived, 'index.json'), 'utf8')) as FinishIndex;
  it('round trips the inline head names without repeating every portrait key in the page', () => {
    const packed = packFinishIndex(derived);
    expect(packed.length).toBeLessThan(JSON.stringify(real).length);
    expect(readFinishIndex({ getElementById: () => ({ textContent: packed }) })).toEqual(real);
  });
  const files = new Set<string>();
  const walk = (v: unknown): void => {
    if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) { if (k === 'file' && typeof x === 'string') files.add(x); else walk(x); }
  };
  walk(real);
  it('every file the index names exists on disk', () => {
    expect(files.size).toBeGreaterThan(0);
    for (const f of files) expect(existsSync(join(derived, f)), f).toBe(true);
  });
  it('tap, giant over light, plans and every file it names exists on disk', () => {
    const p = ok(planFinish({ kind: 'tap', a: { id: 'a', build: 'giant', head: 'abe-slade', trunks: '#223344' }, b: { id: 'b', build: 'light', head: 'flash-radford', trunks: '#aa2222' }, house: 'strong', cage: false }, real));
    expect(p.files.length).toBeGreaterThan(0);
    for (const f of p.files) expect(existsSync(join(derived, f)), f).toBe(true);
    expect(p.files).toContain(real.heads['abe-slade']!.file);
  });
});

it('pairs inward ink views with the right skin, even when the second beat uses another painting', () => {
  const strip = { file: 'ink-abe.webp', chin: [2, 4] as [number, number], crown: [2, 0] as [number, number],
    src: { a: { x: 0, y: 0, w: 5, h: 5 }, b: { x: 6, y: 0, w: 5, h: 5 } } };
  const pair = ok(planFinish(input({ kind: 'slam', b: { ...fb, head: 'abe' } }), index, { abe: strip }));
  expect(pair.strips).toEqual([{ file: strip.file, fallback: 'head-abe.webp' }]);
  expect(pair.files).not.toContain('head-abe.webp');
  for (const view of [pair.moment, pair.result]) {
    const faces = view.steps.filter(s => s.op === 'head');
    expect(faces.map(s => s.head.src.x)).toEqual(view.id === 'slam-1' ? [0, 6] : [6, 0]);
    expect(faces.every(s => s.head.skin === '#875c3e' && s.fallback === index.heads.abe)).toBe(true);
  }
  const partial = ok(planFinish(input(), index, { abe: strip }));
  expect(partial.files).toContain('head-flash.webp');
  expect(partial.files).not.toContain(strip.file);
});

it('turns both views toward the referee without tilting the fallback cut-outs', () => {
  const strip = { file: 'ink-abe.webp', chin: [2, 4] as [number, number], crown: [2, 0] as [number, number],
    src: { a: { x: 0, y: 0, w: 5, h: 5 }, b: { x: 6, y: 0, w: 5, h: 5 } } };
  const shapes = { ...index, paintings: { 'called_off-1': painting('called_off-1'), 'called_off-2': painting('called_off-2') } };
  const p = ok(planFinish(input({ kind: 'called_off', b: { ...fb, head: 'abe' } }), shapes, { abe: strip }));
  const heads = p.moment.steps.filter(s => s.op === 'head');
  expect(heads.map(s => s.inkRotate)).toEqual([-6, 5]);
  expect(heads.map(s => s.place.rotate)).toEqual([-6, -6]);
  expect(p.result.steps.filter(s => s.op === 'head').map(s => s.inkRotate)).toEqual([-1, 6]);
});

it('strains the beaten man, and both when it is called off, and lists just the faces it draws (I536)', () => {
  const at = { chin: [2, 4] as [number, number], crown: [2, 0] as [number, number], src: { a: { x: 0, y: 0, w: 5, h: 5 }, b: { x: 6, y: 0, w: 5, h: 5 } } };
  const ink = { abe: { file: 'ink-abe.webp', strain: 'ink-abe-strain.webp', ...at }, flash: { file: 'ink-flash.webp', strain: 'ink-flash-strain.webp', ...at } };
  const p = ok(planFinish(input(), index, ink));
  const faces = (v: { steps: DrawStep[] }) => v.steps.flatMap((s) => (s.op === 'head' ? [[s.head.side, s.head.file]] : []));
  expect(faces(p.moment)).toEqual([['a', 'ink-abe.webp'], ['b', 'ink-flash-strain.webp']]);
  expect(faces(p.result)).toEqual([['a', 'ink-abe.webp'], ['b', 'ink-flash-strain.webp']]);
  const off = { ...index, paintings: { 'called_off-1': painting('called_off-1'), 'called_off-2': painting('called_off-2') } };
  for (const view of [ok(planFinish(input({ kind: 'called_off' }), off, ink))].flatMap((x) => [x.moment, x.result])) expect(faces(view)).toEqual([['a', 'ink-abe-strain.webp'], ['b', 'ink-flash-strain.webp']]);
  expect(p.strips).toEqual([
    { file: 'ink-abe.webp', fallback: 'head-abe.webp' }, { file: 'ink-flash-strain.webp', fallback: 'head-flash.webp' },
  ]);
  expect(JSON.stringify(p)).not.toContain('"strain"');
});
