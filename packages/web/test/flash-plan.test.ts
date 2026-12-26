import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { planFlash, planHall } from '../src/flash-plan';
import type { FlashIndex } from '../src/flash-index';
import type { DrawStep, Fighter, FinishIndex, Layer } from '../src/finish-plan';

const art = join(__dirname, '../art');
const flashes = JSON.parse(readFileSync(join(art, 'flashes/derived/index.json'), 'utf8')) as FlashIndex;
const heads = (JSON.parse(readFileSync(join(art, 'finishes/derived/index.json'), 'utf8')) as FinishIndex).heads;
const stems = Object.keys(heads);
const man = (id: string, build: Fighter['build'], n: number): Fighter => ({ id, build, head: stems[n]!, trunks: '#336699' });
const m1 = man('m1', 'light', 0), m2 = man('m2', 'heavy', 1);
const w1 = man('w1', 'lean', 2), w2 = man('w2', 'strong', 3);
const cage: Layer = { file: 'cage.webp', src: { x: 0, y: 0, w: 720, h: 432 }, at: [0, 0] };
const o = { thin: false, cage: null as Layer | null };
const ok = (r: ReturnType<typeof planFlash>) => { if (!r.ok) throw new Error(r.reason); return r; };
const file = (s: DrawStep) => (s.op === 'head' ? s.head.file : s.layer.file);
const heads2 = (s: DrawStep[]) => s.filter((x) => x.op === 'head');

describe('planFlash', () => {
  it('lays a wide frame as base, react, figures in order, ropes, with heads for both', () => {
    const f = flashes.frames.strike;
    const r = ok(planFlash(f, m1, m2, heads, o));
    const s = r.plan.steps;
    expect(r.plan.id).toBe('strike');
    expect(s[0]).toEqual({ op: 'layer', layer: f.base });
    expect(s[1]).toEqual({ op: 'layer', layer: f.react });
    expect(s[2]).toEqual({ op: 'layer', layer: f.ref });
    expect(s[3]).toEqual({ op: 'layer', layer: f.figures!.b.heavy!.ink });
    const ia = s.findIndex((x) => x.op === 'layer' && x.layer === f.figures!.a.light!.ink);
    expect(ia).toBeGreaterThan(3);
    expect(s[s.length - 1]).toEqual({ op: 'layer', layer: f.ropes });
    expect(heads2(s).map((x) => x.op === 'head' && x.head)).toEqual([heads[m2.head], heads[m1.head]]);
    const skin = s.find((x) => x.op === 'tint');
    expect(skin).toMatchObject({ colour: heads[m2.head]!.skin });
  });

  it('uses the thin base for a thin house', () => {
    const f = flashes.frames.strike;
    expect(ok(planFlash(f, m1, m2, heads, { ...o, thin: true })).plan.steps[0]).toEqual({ op: 'layer', layer: f.thin });
  });

  it('uses the women figure layers for two women', () => {
    const f = flashes.frames.strike;
    const s = ok(planFlash(f, w1, w2, heads, o)).plan.steps;
    expect(s.some((x) => x.op === 'layer' && x.layer === f.figures!.a.lean!.ink)).toBe(true);
    expect(s.some((x) => x.op === 'layer' && x.layer === f.figures!.b.strong!.ink)).toBe(true);
  });

  it('uses the -w insert layers for women and the plain ones for men', () => {
    const w = ok(planFlash(flashes.frames.chop, w1, w2, heads, o)).plan.steps.map(file);
    expect(w.some((x) => x.startsWith('chop-b-w'))).toBe(true);
    const m = ok(planFlash(flashes.frames.chop, m1, m2, heads, o)).plan.steps.map(file);
    expect(m.some((x) => x.startsWith('chop-b-w'))).toBe(false);
    expect(m.some((x) => x.startsWith('chop-b'))).toBe(true);
  });

  it('draws the b part before the a part in an insert, so the striker is on top', () => {
    for (const id of ['chop', 'count'] as const) {
      const s = ok(planFlash(flashes.frames[id], m1, m2, heads, o)).plan.steps.map(file);
      const first = (pre: string) => s.findIndex((x) => x.startsWith(pre));
      expect(first(`${id}-b`)).toBeGreaterThan(-1);
      expect(first(`${id}-b`)).toBeLessThan(first(`${id}-a`));
    }
  });

  it('tints an insert part with skin and trunks, and a bell has no tint', () => {
    const s = ok(planFlash(flashes.frames.chop, m1, m2, heads, o)).plan.steps;
    expect(s.filter((x) => x.op === 'tint').length).toBeGreaterThanOrEqual(3);
    expect(s.some((x) => x.op === 'head')).toBe(false);
    expect(ok(planFlash(flashes.frames.bell, m1, m2, heads, o)).plan.steps.some((x) => x.op === 'tint')).toBe(false);
  });

  it('tints trunks with the head mask when it has one', () => {
    const masked = { ...heads, [m2.head]: { ...heads[m2.head]!, mask: '#abcdef' } };
    const s = ok(planFlash(flashes.frames.chop, m1, m2, masked, o)).plan.steps;
    expect(s.some((x) => x.op === 'tint' && x.colour === '#abcdef')).toBe(true);
  });

  it('fails naming a missing head, and for mixed divisions', () => {
    const r = planFlash(flashes.frames.strike, m1, { ...m2, head: 'nobody' }, heads, o);
    expect(r).toEqual({ ok: false, reason: expect.stringContaining('nobody') });
    expect(planFlash(flashes.frames.strike, m1, w1, heads, o)).toEqual({ ok: false, reason: 'mixed divisions' });
  });

  it('puts the cage last on a wide frame and never on an insert', () => {
    const w = ok(planFlash(flashes.frames.strike, m1, m2, heads, { ...o, cage })).plan.steps;
    expect(w[w.length - 1]).toEqual({ op: 'layer', layer: cage });
    const i = ok(planFlash(flashes.frames.chop, m1, m2, heads, { ...o, cage })).plan.steps;
    expect(i.some((x) => x.op === 'layer' && x.layer === cage)).toBe(false);
  });

  it('lays the near arm of the lock-up over both bodies, in its own skin, and under the ropes', () => {
    const f = flashes.frames.lockup;
    for (const [a, b] of [[m1, m2], [m2, m1], [w1, w2]] as const) {
      const r = ok(planFlash(f, a, b, heads, { ...o, cage })), s = r.plan.steps;
      const near = f.figures!.b[b.build]!, far = f.figures!.a[a.build]!;
      const at = (l: Layer | undefined) => s.findIndex((x) => x.op !== 'head' && x.layer === l);
      expect(near.front && near.frontSkin).toBeTruthy();
      expect(at(near.front)).toBeGreaterThan(Math.max(at(far.ink), at(far.skin), at(near.ink), at(near.skin)));
      const skin = s.findIndex((x) => x.op === 'tint' && x.layer === near.frontSkin);
      expect(s[skin]).toMatchObject({ colour: heads[b.head]!.skin, skin: true });
      expect(skin).toBeGreaterThan(at(near.front));
      expect(at(f.ropes)).toBeGreaterThan(skin);
      expect(at(cage)).toBe(s.length - 1);
      for (const l of [near.front, near.frontSkin]) expect(r.files).toContain(l!.file);
    }
  });

  it('omits the painted burst, lists each file once, and keeps heads out of files', () => {
    const f = flashes.frames.strike;
    const r = ok(planFlash(f, m1, m2, heads, o));
    expect(r.burst).toBeNull();
    expect(r.plan.steps.some((x) => x.op === 'layer' && x.layer === f.burst)).toBe(false);
    expect(new Set(r.files).size).toBe(r.files.length);
    expect(r.files).toContain(f.burst!.file);
    expect(r.heads.sort()).toEqual([heads[m1.head]!.file, heads[m2.head]!.file].sort());
    for (const h of r.heads) expect(r.files).not.toContain(h);
    expect(ok(planFlash(flashes.frames.crowd, m1, m2, heads, o)).burst).toBeNull();
  });
});

describe('flash casting in ink', () => {
  const ink = flashes.heads!;
  const draw = (a: Fighter, b: Fighter, failed: (file: string) => boolean) =>
    ok(planFlash(flashes.frames.nearfall, a, b, heads, { ...o, ink, failed }));

  it('picks the real participant’s view for each side, even for two uses of the same portrait', () => {
    for (const key of stems) {
      const pair = draw({ ...m1, head: key }, { ...m2, head: key }, () => false);
      expect(pair.files.filter(f => f.startsWith('ink-'))).toEqual([ink[key]!.strain, ink[key]!.file]);
      expect(pair.heads).toEqual([]);
      const steps = heads2(pair.plan.steps);
      expect(steps.map(s => s.head.src)).toEqual([ink[key]!.src.b, ink[key]!.src.a]);
      expect(steps.map(s => s.head.skin)).toEqual([heads[key]!.skin, heads[key]!.skin]);
    }
  });

  it('only requires a painted head on the side whose ink is absent or unreadable', () => {
    const failed = (file: string) => [ink[m2.head]!.file, ink[m2.head]!.strain].includes(file);
    const p = draw(m1, m2, failed);
    expect(p.heads).toEqual([heads[m2.head]!.file]);
    expect(p.files).toContain(ink[m1.head]!.file);
    expect(p.files).not.toContain(ink[m2.head]!.file);
    expect(p.ink).toEqual([ink[m1.head]!.file]);
    const missing = ok(planFlash(flashes.frames.nearfall, m1, m2, heads, { ...o, ink: { [m1.head]: ink[m1.head]! } }));
    expect(missing.plan).toEqual(p.plan);
    expect(heads2(draw(m2, m1, failed).plan.steps).map(s => s.head.file)).toEqual([ink[m1.head]!.strain, heads[m2.head]!.file]);
  });

  it('leaves inserts headless and keeps every original turn on the wide frames', () => {
    const turns = new Set<number>();
    for (const f of Object.values(flashes.frames)) {
      for (const build of ['light', 'heavy', 'giant', 'lean', 'strong'] as const) {
        const p = ok(planFlash(f, { ...m1, build }, { ...m2, build }, heads, { ...o, ink }));
        const steps = heads2(p.plan.steps);
        expect(steps.length).toBe(f.kind === 'wide' ? 2 : 0);
        expect(p.files.filter(file => file.startsWith('ink-'))).toHaveLength(steps.length);
        for (const s of steps) turns.add(s.place.rotate);
      }
    }
    expect([...turns].sort((a, b) => a - b)).toEqual([-14, -5, 7, 8, 9, 10, 11, 13, 14, 16, 26, 30]);
  });
});

describe('straining faces (I536)', () => {
  const ink = flashes.heads!;
  const faces = (id: keyof typeof flashes.frames, failed: (file: string) => boolean = () => false) => {
    const p = ok(planFlash(flashes.frames[id], m1, m2, heads, { ...o, ink, failed }));
    return Object.fromEntries(heads2(p.plan.steps).map((s) => [s.head.side ?? 'painted', s.head.file]));
  };
  const rest = (f: Fighter) => ink[f.head]!.file, strain = (f: Fighter) => ink[f.head]!.strain!;

  it('both strain in the tie-up, and only the man in trouble in every other wide drawing', () => {
    expect(faces('lockup')).toEqual({ a: strain(m1), b: strain(m2) });
    for (const id of ['hold', 'nearfall', 'cheat', 'strike', 'comeback'] as const) expect(faces(id), id).toEqual({ a: rest(m1), b: strain(m2) });
  });

  it('loads what it draws, keeps the same marks, and gives way to the painted head when it can\'t be read', () => {
    const p = ok(planFlash(flashes.frames.hold, m1, m2, heads, { ...o, ink }));
    expect(p.files).toEqual(expect.arrayContaining([rest(m1), strain(m2)]));
    expect(p.files).not.toContain(rest(m2));
    expect(p.ink).toEqual(expect.arrayContaining([rest(m1), strain(m2)]));
    const b = heads2(p.plan.steps).find((s) => s.head.side === 'b')!;
    expect(b.head).toMatchObject({ src: ink[m2.head]!.src.b, chin: ink[m2.head]!.chin, crown: ink[m2.head]!.crown, skin: heads[m2.head]!.skin });
    expect(faces('hold', (f) => f === strain(m2))).toEqual({ a: rest(m1), painted: heads[m2.head]!.file });
    expect(faces('hold', (f) => f === rest(m2))).toEqual({ a: rest(m1), b: strain(m2) });
  });
});

describe('the hall before the first bell (I537)', () => {
  const f = flashes.frames.nearfall;
  it('is the same drawn house as every match after it, empty ring and ropes, thin on a thin night', () => {
    expect(planHall(f, 'light')).toEqual({ house: { id: 'hall', steps: [{ op: 'layer', layer: f.thin }, { op: 'layer', layer: f.ropes }] }, up: null, files: [f.base.file] });
    expect(planHall(f, 'strong')).toEqual({ house: { id: 'hall', steps: [{ op: 'layer', layer: f.base }, { op: 'layer', layer: f.ropes }] }, up: null, files: [f.base.file] });
  });
  it('has a sold-out house on its feet, behind the ropes', () => {
    const p = planHall(f, 'sellout');
    expect(p.house).toEqual(planHall(f, 'strong').house);
    expect(p.up).toEqual({ id: 'hall-up', steps: [{ op: 'layer', layer: f.react }, { op: 'layer', layer: f.ropes }] });
  });
});
