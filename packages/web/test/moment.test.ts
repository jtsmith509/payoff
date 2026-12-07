/**
 * The moment in the ring (D200), slice 1: only a holder change the title result settled, found by wrestler ID, raises a
 * belt; a defense, a DQ that keeps the belt, a vacancy and a cancelled show raise nothing. The shot is drawn from the
 * result alone and the same night always draws the same way.
 */
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { loadPinnedConstants } from '@payoff/constants';
import { DEFAULT_HOOKS, tick, type World } from '@payoff/engine';
import { SANDBOX } from '../src/scenarios';
import { weekReport, type MatchLine, type NightLine, type WeekReport } from '../src/report';
import { ringMoment, titleBout, winnerIdOf } from '../src/moment';
import { BELT_HIT, lookOf, ringShotSvg } from '../src/ringshot';
import { arenaInsideSvg } from '../src/art';

const C = loadPinnedConstants();
const bout = (o: Partial<MatchLine> = {}): MatchLine => ({ id: 'M3', slot: 'main', a: 'Ace', b: 'Brute', winner: 'Ace', finish: 'clean', minutes: 14, blowoff: false, critic: 3, official: 3, broken: false, ids: ['a', 'b'], ...o });
const night = (matches: MatchLine[], o: Partial<NightLine> = {}): NightLine => ({ day: 'Sat', town: 'Harbor City', townId: 'T-A', kind: 'big', attendance: 3000, capacity: 4000, gate: 0, matches, ...o });
const week = (nights: NightLine[], o: Partial<WeekReport> = {}): WeekReport => ({ week: 9, label: 'w', nights, cancelled: [], cashBefore: 0, cashAfter: 0, budget: null, folded: false, items: [], feudsEnded: [], ...o });
const change = { matchId: 'M3', day: 'Sat', to: 'a', from: 'b', finish: 'clean', title: 'Heavyweight Championship' };
const loop = night([bout({ id: 'L1' })], { day: 'Tue', kind: 'loop' });

describe('which nights raise a belt', () => {
  it('a holder change on the big night, by match ID and wrestler ID: the new champion, the man he beat, the house', () => {
    const m = ringMoment(week([loop, night([bout({ id: 'M1' }), bout()])], { champ: { kind: 'new', name: 'Ace', title: change.title }, titleChanges: [change] }))!;
    expect(m.kind).toBe('belt');
    expect(m.bout.id).toBe('M3');
    expect([m.winner, m.loser, m.title.from, m.title.name]).toEqual(['a', 'b', 'b', 'Heavyweight Championship']);
    expect([m.house, m.fill, m.reaction]).toEqual(['strong', 0.75, 'full']);
    expect(m.key).toBe('9:Sat:M3');
  });
  it('a dirty win that changes the holder still gets the raise, with a mixed crowd', () => {
    const m = ringMoment(week([night([bout({ finish: 'dirty' })])], { titleChanges: [{ ...change, finish: 'dirty' }] }))!;
    expect(m.kind).toBe('belt');
    expect(m.reaction).toBe('mixed');
  });
  it('the vacant title won: a first champion, from nobody', () => {
    const m = ringMoment(week([night([bout()], { attendance: 4000 })], { titleChanges: [{ ...change, from: null }] }))!;
    expect(m.title.from).toBeNull();
    expect(m.loser).toBe('b');
    expect(m.house).toBe('sellout');
  });
  it('a substitute who wins it is the one raised: by the IDs of the men who wrestled', () => {
    const m = ringMoment(week([night([bout({ a: 'Sub', ids: ['s', 'b'], winner: 'Sub' })])], { titleChanges: [{ ...change, to: 's' }] }))!;
    expect(m.winner).toBe('s');
  });
  it('nothing for a defense, a DQ that keeps the belt, a vacancy, a cancelled show or an ordinary week', () => {
    // a defense: no title change at all
    expect(ringMoment(week([night([bout()])]))).toBeNull();
    // the challenger's DQ win: the belt stays, and a change that names a DQ bout is not believed
    expect(ringMoment(week([night([bout({ finish: 'dq' })])]))).toBeNull();
    expect(ringMoment(week([night([bout({ finish: 'dq' })])], { titleChanges: [change] }))).toBeNull();
    // a vacancy
    expect(ringMoment(week([night([bout()])], { champ: { kind: 'vacant', name: null, title: change.title } }))).toBeNull();
    // the big show cancelled: its bout isn't there
    expect(ringMoment(week([loop], { titleChanges: [change] }))).toBeNull();
    // a change whose winner by ID isn't the bout's winner, or a holder who beat himself
    expect(ringMoment(week([night([bout({ winner: 'Brute' })])], { titleChanges: [change] }))).toBeNull();
    expect(ringMoment(week([night([bout()])], { titleChanges: [{ ...change, from: 'a' }] }))).toBeNull();
    // a change dated to another night
    expect(ringMoment(week([night([bout()])], { titleChanges: [{ ...change, day: 'Fri' }] }))).toBeNull();
  });
  it('a report saved before it kept its title changes finds the bout from the lineage: the reign dated to that night', () => {
    const old = week([night([bout({ id: 'M1', a: 'Cal', b: 'Dee', ids: ['c', 'd'], winner: 'Cal' }), bout()])], { champ: { kind: 'new', name: 'Ace', title: change.title } });
    const m = ringMoment(old, [{ holder: 'a', won: 9, day: 'Sat', from: 'b', townId: 'T-A' }])!;
    expect([m.bout.id, m.winner]).toEqual(['M3', 'a']);
    // not another week's reign, nor another town's
    expect(ringMoment(old, [{ holder: 'a', won: 8, day: 'Sat', from: 'b' }])).toBeNull();
    expect(ringMoment(old, [{ holder: 'a', won: 9, day: 'Sat', from: 'b', townId: 'T-Z' }])).toBeNull();
    // a report that kept its changes never falls back
    expect(titleBout({ ...old, titleChanges: [] }, old.nights[0]!, [{ holder: 'a', won: 9, day: 'Sat', from: 'b' }])).toBeNull();
  });
  it('the winner by ID only when the billed names tell the two apart', () => {
    expect(winnerIdOf(bout())).toBe('a');
    expect(winnerIdOf(bout({ winner: 'Brute' }))).toBe('b');
    expect(winnerIdOf(bout({ winner: null }))).toBeNull();
    expect(winnerIdOf(bout({ b: 'Ace' }))).toBeNull();
    const { ids: _ids, ...noIds } = bout();
    expect(winnerIdOf(noIds)).toBeNull();
  });
});

describe('a year of results', () => {
  // Seed 3's sandbox year crowns a champion and changes and defends the belt (title.test.ts).
  const start = SANDBOX.start(3, C).world;
  const reps: WeekReport[] = [];
  const events: Array<Array<{ type: string; day?: string; payload: Record<string, unknown> }>> = [];
  let w: World = start;
  while (w.week < 52) { const r = tick(w, { constants: C, hooks: DEFAULT_HOOKS }); reps.push(weekReport(w, r)); events.push(r.events as never); w = r.world; }
  const lineage = w.promotion!.title!.lineage;
  it('raises the belt exactly on the weeks the title changed hands on the big night, for the man it went to', () => {
    let raised = 0, defended = 0;
    reps.forEach((rep, k) => {
      const big = rep.nights.find((n) => n.kind !== 'loop');
      const changed = events[k]!.filter((e) => e.type === 'title_change' && e.day === big?.day);
      const m = ringMoment(rep);
      if (changed.length) {
        raised++;
        expect(m?.kind).toBe('belt');
        expect(m!.winner).toBe(changed.at(-1)!.payload.to);
        expect(['clean', 'dirty']).toContain(m!.bout.finish);
        // the lineage alone finds the same bout
        const { titleChanges: _c, ...old } = rep;
        expect(ringMoment(old, lineage)?.bout.id).toBe(m!.bout.id);
      } else {
        expect(m).toBeNull();
        if (events[k]!.some((e) => e.type === 'title_defense')) defended++;
      }
    });
    expect(raised).toBeGreaterThan(1);
    expect(defended).toBeGreaterThan(0);
  });
});

describe('the ring shot', () => {
  const look = lookOf('w-ab12');
  const shot = (o: Partial<Parameters<typeof ringShotSvg>[0]> = {}) => ringShotSvg({ key: '9:Sat:M3', kind: 'belt', winner: look, house: 'strong', fill: 0.75, reaction: 'full', label: 'the moment', ...o });
  it('draws the same night the same way, from the result alone', () => {
    expect(shot()).toBe(shot());
    expect(shot({ key: '10:Sat:M3' })).not.toBe(shot());
  });
  it('three poses, the last the still; the referee raises the hand at the impact, and a glint crosses the plate after', () => {
    const s = shot();
    expect(s.match(/class="rs-pose/g)).toHaveLength(3);
    expect(s.match(/class="rs-pose rs-final"/g)).toHaveLength(1);
    expect(s).toContain(`--hit:${BELT_HIT}s`);
    expect(s).toMatch(/class="rs-glint"[^>]*opacity="0"/);
    expect(s).toContain('aria-label="the moment"');
    // the belt's plate gold in every pose
    expect(s.split('class="rs-pose').slice(1).every((p) => p.includes('#d8b45a'))).toBe(true);
  });
  it('the wrestler as his portrait draws him: a mask, or his skin and hair', () => {
    const masked = lookOf('w-ab12', { masked: true });
    expect(masked.face).toBe(masked.hair);
    expect(masked.face).not.toBe(look.face);
    expect(masked.trunks).toBe(masked.face);
    expect(shot({ winner: masked })).toContain(masked.face);
  });
  it('the house it drew: a thin one leaves empty rows and one small cluster reacting; a sellout stands and ripples', () => {
    const count = (s: string, re: RegExp) => (s.match(re) ?? []).length;
    const thin = shot({ house: 'light', fill: 0.3 }), full = shot({ house: 'sellout', fill: 1 }), good = shot();
    expect(count(thin, /fill="#6a2d2e"/g)).toBeGreaterThan(count(good, /fill="#6a2d2e"/g));
    expect(count(full, /fill="#6a2d2e"/g)).toBe(0);
    expect(count(thin, /class="rs-sec"/g)).toBe(1);
    expect(count(good, /class="rs-sec"/g)).toBe(3);
    expect(count(full, /class="rs-sec"/g)).toBeGreaterThan(3);
    expect(full).toContain('class="rs-sro"');
    expect(good).not.toContain('class="rs-sro"');
    expect(count(thin, /class="rs-arms"/g)).toBeLessThan(count(good, /class="rs-arms"/g));
    expect(count(good, /class="rs-arms"/g)).toBeLessThan(count(full, /class="rs-arms"/g));
  });
  it('a dirty crowning splits the house between cheers and fists; a clean one shakes no fists', () => {
    expect(shot({ reaction: 'mixed' })).toContain('class="rs-fist"');
    expect(shot()).not.toContain('class="rs-fist"');
  });
  it('leaves the arena inside as it was drawn before the shared crowd sprite', () => {
    // a pinned digest of one night's interior: the shared person sprite must draw the same people in the same order
    const s = arenaInsideSvg({ key: 'w43', attendance: 4000, capacity: 4000, label: 'x' });
    const t = arenaInsideSvg({ key: 'w9', attendance: 2100, capacity: 4000, label: 'x', belt: true });
    expect(createHash('sha1').update(s + t).digest('hex')).toBe('2f4f68be63bf955ecd26c99962089c20fb5f20be');
  });
});
