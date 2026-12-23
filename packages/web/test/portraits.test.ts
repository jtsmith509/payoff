/**
 * Who gets which painted portrait (BACKLOG 76, the portraits design §2): the named cast on territory 2 and its booker,
 * everyone else from the pool by division, mask, build and age, fixed for the game whoever comes and goes.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadPinnedConstants } from '@payoff/constants';
import { careerOpening, createDraftWorld, DEFAULT_HOOKS, generateDraftPool, isMaskedRingName, officeDraft, stepWeek, tick, type World } from '@payoff/engine';
import { assignPortraits, EMPTY_PORTRAITS, NAMED_PORTRAITS, portraitFor, readPortraitData, withArrivals, type PortraitData, type PortraitPick } from '../src/portraits';
import { ROAD, runIdentity, SANDBOX, SCENARIOS } from '../src/scenarios';

const C = loadPinnedConstants();
/** The real index, with stand-in images: what's tested is who gets which key. */
const index = JSON.parse(readFileSync(join(__dirname, '../art/portraits/derived/index.json'), 'utf8')) as PortraitData;
const fake = <T extends { key: string }>(list: readonly T[]) => list.map((e) => ({ ...e, head: `h:${e.key}`, bust: `b:${e.key}` }));
const DATA: PortraitData = { version: 1, named: fake(index.named), pool: fake(index.pool), staff: fake(index.staff) };
const entryOf = (key: string) => DATA.pool.find((e) => e.key === key);
const everyone = (w: World) => [...Object.keys(w.characters), ...w.pastProspects.map((p) => p.character.id)];
const keyed = (p: PortraitPick | undefined) => (p && p.kind !== 'drawn' ? `${p.kind}:${p.key}` : 'drawn');

describe('the Office before the week commits', () => {
  it('gives both arrivals their eventual portraits, including the masked free agent, without changing the save', () => {
    const w = ROAD.start(5, C, undefined, { economy: { version: 1 }, style: ROAD.style, premises: true, townMemory: true,
      styleFit: true, halls: true, admission: true, finishes: true, feuds: true, promos: true, promoEnds: true }).world;
    const before = JSON.stringify(w);
    const s = stepWeek(w, C, {});
    if (s.kind !== 'decision' || s.decision.kind !== 'owner') throw Error('Expected the Office');
    const arrivals = s.decision.view.pool.filter(r => !w.characters[r.id]);
    expect(arrivals.map(r => r.id)).toEqual(['C0034', 'C0035']);
    expect(arrivals[0]?.name).toBe('The Black Spectre');
    const preview = withArrivals(w, s.decision.view, C);
    const later = tick(w, { constants: C, hooks: DEFAULT_HOOKS }).world;
    for (const r of arrivals) {
      const p = portraitFor(preview, r.id, DATA);
      expect(p.kind).toBe('pool');
      expect(p).toEqual(portraitFor(later, r.id, DATA));
      if (p.kind === 'pool') expect(entryOf(p.key)?.masked).toBe(isMaskedRingName(r.name!));
    }
    for (const [id, pick] of assignPortraits(w, DATA)) expect(portraitFor(preview, id, DATA)).toEqual(pick);
    expect(JSON.stringify(w)).toBe(before);
  });
});

describe('the named cast on territory 2', () => {
  for (const def of SCENARIOS) {
    it(`${def.id}: each named person present gets his portrait`, () => {
      const w = def.start(2, C).world;
      for (const n of NAMED_PORTRAITS) {
        const ch = w.characters[n.id];
        if (!ch || ch.name !== n.legal) continue;
        const billed = w.wrestlers[n.id]?.ringName ?? ch.name;
        const masked = n.key === 'phantom-terror' || n.key === 'midnight-condor';
        if (isMaskedRingName(billed) !== masked) continue;
        expect(keyed(portraitFor(w, n.id, DATA)), `${n.id} ${ch.name}`).toBe(`named:${n.key}`);
      }
    });
  }
  it('Road to December names its cast and Stan', () => {
    const w = ROAD.start(2, C).world;
    expect(keyed(portraitFor(w, 'C0004', DATA))).toBe('named:weasel');
    expect(keyed(portraitFor(w, 'C0015', DATA))).toBe('named:midnight-condor');
    expect(keyed(portraitFor(w, 'C0037', DATA))).toBe('named:professor-kruger');
    expect(keyed(portraitFor(w, w.promotion!.staff.booker.id, DATA))).toBe('named:stan-colter');
  });
  it('the sandbox\'s C0026 is someone else, so he doesn\'t get Cliff Calder\'s face', () => {
    const w = SANDBOX.start(2, C).world;
    expect(w.characters.C0026?.name).not.toBe('Cliff Calder');
    expect(keyed(portraitFor(w, 'C0026', DATA))).not.toBe('named:cliff-calder');
  });
  it('a named person whose portrait is missing keeps the drawn face, never a pool stand-in', () => {
    const w = ROAD.start(2, C).world;
    const noWeasel: PortraitData = { ...DATA, named: DATA.named.filter((e) => e.key !== 'weasel') };
    expect(portraitFor(w, 'C0004', noWeasel).kind).toBe('drawn');
  });
  it('another territory\'s people never get a named face', () => {
    const w = ROAD.start(7, C).world;
    for (const id of everyone(w)) expect(portraitFor(w, id, DATA).kind).not.toBe('named');
  });
});

describe('faces hold for the game', () => {
  it('keeps the draft portrait for every signing and every wrestler passed over', () => {
    const pool = generateDraftPool(runIdentity(2, C), C);
    const world = createDraftWorld(pool, officeDraft(pool, 'booker'), C);
    const before = assignPortraits(pool, DATA), after = assignPortraits(world, DATA);
    for (const { id } of pool.candidates) expect(before.get(id), id).toEqual(after.get(id));
  });

  it('a prospect arriving and another leaving changes nobody\'s face, nor does a save and reload', () => {
    let w = ROAD.start(2, C).world;
    const before = assignPortraits(w, DATA);
    const gone0 = w.pastProspects.length, ids0 = new Set(Object.keys(w.characters));
    let arrived = false, left = false;
    for (let k = 0; k < 20 && !(arrived && left); k++) {
      w = tick(w, { constants: C, hooks: DEFAULT_HOOKS }).world;
      arrived ||= Object.keys(w.characters).some((id) => !ids0.has(id));
      left ||= w.pastProspects.length > gone0;
    }
    expect(arrived && left).toBe(true);
    const after = assignPortraits(w, DATA);
    for (const [id, pick] of before) expect(keyed(after.get(id)), id).toBe(keyed(pick));
    const reloaded = assignPortraits(JSON.parse(JSON.stringify(w)) as World, DATA);
    for (const [id, pick] of after) expect(keyed(reloaded.get(id)), id).toBe(keyed(pick));
  }, 60_000);
});

/** Each pool image's cell, and how many people across a world's whole history were given each. */
function cellCounts(w: World): Map<string, Map<string, number>> {
  const cells = new Map<string, Map<string, number>>();
  for (const e of DATA.pool) {
    const cell = `${e.division}|${e.build}|${e.age}|${e.masked}`;
    if (!cells.has(cell)) cells.set(cell, new Map());
    cells.get(cell)!.set(e.key, 0);
  }
  for (const [, pick] of assignPortraits(w, DATA)) {
    if (pick.kind !== 'pool') continue;
    const e = entryOf(pick.key)!;
    const m = cells.get(`${e.division}|${e.build}|${e.age}|${e.masked}`)!;
    m.set(pick.key, m.get(pick.key)! + 1);
  }
  return cells;
}
const spread = (m: Map<string, number>) => Math.max(...m.values()) - Math.min(...m.values());

describe('the pool', () => {
  const worlds = Array.from({ length: 50 }, (_, k) => SANDBOX.start(100 + k, C).world);
  it('never crosses division or mask', () => {
    for (const w of worlds) {
      for (const id of everyone(w)) {
        const pick = portraitFor(w, id, DATA);
        if (pick.kind !== 'pool') continue;
        const ch = w.characters[id] ?? w.pastProspects.find((p) => p.character.id === id)!.character;
        const wr = w.wrestlers[id] ?? w.pastProspects.find((p) => p.character.id === id)?.wrestler;
        const e = entryOf(pick.key)!;
        expect(e.division, id).toBe(ch.division ?? 'men');
        expect(e.masked, id).toBe(isMaskedRingName(wr?.ringName ?? ch.name));
      }
    }
  });
  it('gives a woman the drawn face when there are no women\'s portraits', () => {
    const w0 = worlds[0]!;
    const id = Object.keys(w0.wrestlers).find((x) => w0.characters[x]?.source !== 'staff')!;
    const w = { ...w0, characters: { ...w0.characters, [id]: { ...w0.characters[id]!, division: 'women' as const } } };
    const menOnly: PortraitData = { ...DATA, pool: DATA.pool.filter((e) => e.division === 'men') };
    expect(portraitFor(w, id, menOnly).kind).toBe('drawn');
    expect(entryOf((portraitFor(w, id, DATA) as { key: string }).key)!.division).toBe('women');
  });
  it('uses each image in a set once before any twice, at the start', () => {
    for (const w of worlds) for (const [cell, m] of cellCounts(w)) expect(spread(m), cell).toBeLessThanOrEqual(1);
  });
  it('and a year on, no image repeats while one in its set is unused', () => {
    for (const start of worlds.slice(0, 10)) {
      let w = start;
      for (let k = 0; k < 52 && w.status === 'running'; k++) w = tick(w, { constants: C, hooks: DEFAULT_HOOKS }).world;
      for (const [cell, m] of cellCounts(w)) if (Math.max(...m.values()) > 1) expect(Math.min(...m.values()), cell).toBeGreaterThan(0);
    }
  }, 300_000);
  it('three years on, few wrestlers still in the territory share a face (I312)', () => {
    // Ten sandbox seeds after 156 weeks: 28 shared faces when the oldest-used face repeated first, 14 now.
    let shared = 0;
    for (const seed of [5, 7, 11, 13, 23, 29, 41, 57, 71, 88]) {
      let w = SANDBOX.start(seed, C).world;
      for (let k = 0; k < 156 && w.status === 'running'; k++) w = tick(w, { constants: C, hooks: DEFAULT_HOOKS }).world;
      const a = assignPortraits(w, DATA);
      const holders = new Map<string, number>();
      for (const id of Object.keys(w.characters)) {
        const p = a.get(id);
        if (w.wrestlers[id] && p?.kind === 'pool') holders.set(p.key, (holders.get(p.key) ?? 0) + 1);
      }
      shared += [...holders.values()].filter((n) => n > 1).length;
    }
    expect(shared).toBeLessThanOrEqual(16);
  }, 300_000);
});

describe('the booker', () => {
  it('Stan on territory 2; a stand-in of his age elsewhere; none without the staff pool', () => {
    const w7 = ROAD.start(7, C).world;
    const booker = w7.promotion!.staff.booker.id;
    const pick = portraitFor(w7, booker, DATA);
    expect(pick.kind).toBe('staff');
    expect((pick as { key: string }).key).toMatch(/^booker-35p-/);
    expect(portraitFor(w7, booker, { ...DATA, staff: [] }).kind).toBe('drawn');
  });
});

describe('no data', () => {
  it('reads as the empty set, and everyone is drawn', () => {
    expect(readPortraitData(null)).toEqual(EMPTY_PORTRAITS);
    const w = ROAD.start(2, C).world;
    for (const id of everyone(w)) expect(portraitFor(w, id, EMPTY_PORTRAITS).kind).toBe('drawn');
  });
});

it('uses saved faces and draws missing ones only for a living market', () => {
  const pool = generateDraftPool(runIdentity(9, C), C);
  const picks = officeDraft(pool, 'booker');
  const w = createDraftWorld(pool, picks, C, { career: { ...careerOpening([]), draw: 'names-v1', market: 'living-v1' } });
  const id = picks[0]!, next = picks[1]!;
  const key = DATA.pool.find(f => f.division === 'men' && !f.masked && f.key !== w.wrestlers[id]?.face)!.key;
  const wrestlers = { ...w.wrestlers, [id]: { ...w.wrestlers[id]!, face: key }, [next]: { ...w.wrestlers[next]!, face: undefined } };
  const now = assignPortraits({ ...w, wrestlers }, DATA);
  expect(now.get(id)).toEqual({ kind: 'pool', key });
  expect(now.get(next)).toEqual({ kind: 'drawn' });
  expect(now.get(w.promotion!.staff.booker.id)?.kind).toBe('staff');
  expect(portraitFor({ ...w, wrestlers }, id, EMPTY_PORTRAITS)).toEqual({ kind: 'drawn' });
  const old = createDraftWorld(pool, picks, C, { career: careerOpening([]) });
  expect(assignPortraits({ ...old, wrestlers }, DATA)).toEqual(assignPortraits(pool, DATA));
});
