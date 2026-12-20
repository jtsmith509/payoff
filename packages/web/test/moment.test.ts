/**
 * The moment in the ring (D200): only a holder change the title result settled, found by wrestler ID, raises a belt; a
 * defense, a DQ that keeps the belt, a vacancy and a cancelled show raise nothing. Any other big night shows its main
 * event's finish, and only what the result recorded: the deciding move when it was one the shot can draw, else the
 * referee's signal and the raised hand, and for a DQ, a broken finish or a no contest the referee calling it off. The shot
 * is drawn from the result alone and the same night always draws the same way.
 */
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { loadPinnedConstants } from '@payoff/constants';
import { DEFAULT_HOOKS, tick, type World } from '@payoff/engine';
import { SANDBOX } from '../src/scenarios';
import { weekReport, type MatchLine, type NightLine, type WeekReport } from '../src/report';
import { finishKind, reactionTo, ringMoment, ringRevealKey, titleBout, winnerIdOf } from '../src/moment';
import { packWeek, unpackWeek } from '../src/year';
import { BELT_HIT, HIT, LENGTH, lookOf, ringShotSvg, type ShotKind } from '../src/ringshot';
import { arenaInsideSvg } from '../src/art';

const C = loadPinnedConstants();
const bout = (o: Partial<MatchLine> = {}): MatchLine => ({ id: 'M3', slot: 'main', a: 'Ace', b: 'Brute', winner: 'Ace', finish: 'clean', minutes: 14, blowoff: false, critic: 3, official: 3, broken: false, ids: ['a', 'b'], ...o });
const night = (matches: MatchLine[], o: Partial<NightLine> = {}): NightLine => ({ day: 'Sat', town: 'Port Quinlan', townId: 'T-A', kind: 'big', attendance: 3000, capacity: 4000, gate: 0, matches, ...o });
const week = (nights: NightLine[], o: Partial<WeekReport> = {}): WeekReport => ({ week: 9, label: 'w', nights, cancelled: [], cashBefore: 0, cashAfter: 0, budget: null, folded: false, items: [], feudsEnded: [], ...o });
const change = { matchId: 'M3', day: 'Sat', to: 'a', from: 'b', finish: 'clean', title: 'Heavyweight Championship' };
const loop = night([bout({ id: 'L1' })], { day: 'Tue', kind: 'loop' });

describe('which nights raise a belt', () => {
  it('a holder change on the big night, by match ID and wrestler ID: the new champion, the man he beat, the house', () => {
    const m = ringMoment(week([loop, night([bout({ id: 'M1' }), bout()])], { champ: { kind: 'new', name: 'Ace', title: change.title }, titleChanges: [change] }))!;
    expect(m.kind).toBe('belt');
    expect(m.bout.id).toBe('M3');
    expect([m.winner, m.loser, m.title!.from, m.title!.name]).toEqual(['a', 'b', 'b', 'Heavyweight Championship']);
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
    expect(m.title!.from).toBeNull();
    expect(m.loser).toBe('b');
    expect(m.house).toBe('sellout');
    expect(m.title!.first).toBe(true);
  });
  // The Promotion Mode audit: the Vacant Belt's April winner was "A first champion" beside a lineage of reigns.
  it('a vacant title with a past is a new champion, not the first', () => {
    const r = week([night([bout()], { attendance: 4000 })], { titleChanges: [{ ...change, from: null }] });
    expect(ringMoment(r, [{ holder: 'x', won: 3, day: 'Sat', from: null }])!.title!.first).toBe(false);
    expect(ringMoment(r, [{ holder: 'a', won: 9, day: 'Sat', from: null }])!.title!.first).toBe(true);
    expect(ringMoment(r, [])!.title!.first).toBe(true);
  });
  it('a substitute who wins it is the one raised: by the IDs of the men who wrestled', () => {
    const m = ringMoment(week([night([bout({ a: 'Sub', ids: ['s', 'b'], winner: 'Sub' })])], { titleChanges: [{ ...change, to: 's' }] }))!;
    expect(m.winner).toBe('s');
  });
  it('no belt for a defense, a DQ that keeps the belt, a vacancy, a cancelled show or an ordinary week', () => {
    const belt = (r: WeekReport) => ringMoment(r)?.kind === 'belt';
    // a defense: no title change at all
    expect(belt(week([night([bout()])]))).toBe(false);
    // the challenger's DQ win: the belt stays, and a change that names a DQ bout is not believed
    expect(ringMoment(week([night([bout({ finish: 'dq' })])]))?.kind).toBe('called_off');
    expect(ringMoment(week([night([bout({ finish: 'dq' })])], { titleChanges: [change] }))?.kind).toBe('called_off');
    // a vacancy
    expect(belt(week([night([bout()])], { champ: { kind: 'vacant', name: null, title: change.title } }))).toBe(false);
    // the big show cancelled: its bout isn't there, and a week of loop shows has no shot at all
    expect(ringMoment(week([loop], { titleChanges: [change] }))).toBeNull();
    // a change whose winner by ID isn't the bout's winner, or a holder who beat himself
    expect(belt(week([night([bout({ winner: 'Brute' })])], { titleChanges: [change] }))).toBe(false);
    expect(belt(week([night([bout()])], { titleChanges: [{ ...change, from: 'a' }] }))).toBe(false);
    // a change dated to another night
    expect(belt(week([night([bout()])], { titleChanges: [{ ...change, day: 'Fri' }] }))).toBe(false);
  });
  it('a report saved before it kept its title changes finds the bout from the lineage: the reign dated to that night', () => {
    const old = week([night([bout({ id: 'M1', a: 'Cal', b: 'Dee', ids: ['c', 'd'], winner: 'Cal' }), bout()])], { champ: { kind: 'new', name: 'Ace', title: change.title } });
    const m = ringMoment(old, [{ holder: 'a', won: 9, day: 'Sat', from: 'b', townId: 'T-A' }])!;
    expect([m.bout.id, m.winner]).toEqual(['M3', 'a']);
    // not another week's reign, nor another town's
    expect(ringMoment(old, [{ holder: 'a', won: 8, day: 'Sat', from: 'b' }])?.kind).toBe('decisive');
    expect(ringMoment(old, [{ holder: 'a', won: 9, day: 'Sat', from: 'b', townId: 'T-Z' }])?.kind).toBe('decisive');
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
  it('the winner by ID as the result recorded it, even when two are billed the same (the 0.57.0 review)', () => {
    expect(winnerIdOf(bout({ b: 'Ace', winnerId: 'b' }))).toBe('b');
    expect(winnerIdOf(bout({ winnerId: 'b' }))).toBe('b');
    expect(winnerIdOf(bout({ winner: null, winnerId: 'a' }))).toBeNull();
    // a main event between two billed the same now gets its shot
    const m = ringMoment(week([night([bout({ b: 'Ace', winnerId: 'b' })])]))!;
    expect([m.winner, m.loser]).toEqual(['b', 'a']);
  });
  it('a packed report keeps who won between two billed the same, through a reload (the 0.58.0 review)', () => {
    for (const w of ['a', 'b']) {
      const r = week([night([bout({ b: 'Ace', winnerId: w })])], { archived: true } as Partial<WeekReport>);
      const back = unpackWeek(JSON.parse(JSON.stringify(packWeek(r)))) as WeekReport;
      const m = ringMoment(back)!;
      expect([m.winner, m.loser]).toEqual(w === 'a' ? ['a', 'b'] : ['b', 'a']);
    }
  });
  it('the reveal key carries the outcome: a rebuild that settles the bout another way plays its own shot', () => {
    const m = ringMoment(week([night([bout()])]))!;
    expect(ringRevealKey(m)).toBe(ringRevealKey(ringMoment(week([night([bout()])]))!));
    expect(ringRevealKey(m).startsWith(`ring:${m.key}:`)).toBe(true);
    const other = ringMoment(week([night([bout({ winner: 'Brute', winnerId: 'b' })])]))!;
    expect(other.key).toBe(m.key);
    expect(ringRevealKey(other)).not.toBe(ringRevealKey(m));
    const dirty = ringMoment(week([night([bout({ finish: 'dirty' })])]))!;
    expect(ringRevealKey(dirty)).not.toBe(ringRevealKey(m));
  });
});

describe('which finish the shot shows', () => {
  it('the deciding knee drop, slam and press, or hold, only on a clean win that recorded it', () => {
    expect(finishKind(bout({ fall: 'knee_drop' }))).toBe('knee');
    expect(finishKind(bout({ fall: 'slam_and_press' }))).toBe('slam');
    expect(finishKind(bout({ fall: 'boston_crab' }))).toBe('tap');
    expect(finishKind(bout({ fall: 'indian_deathlock' }))).toBe('tap');
    expect(finishKind(bout({ fall: 'sleeper' }))).toBe('stoppage');
    // a move the shot can't draw, no deciding move, or a dirty win: the referee's signal and the hand raised
    expect(finishKind(bout({ fall: 'piledriver' }))).toBe('decisive');
    expect(finishKind(bout())).toBe('decisive');
    expect(finishKind(bout({ finish: 'dirty' }))).toBe('decisive');
    expect(finishKind(bout({ finish: 'dirty', fall: 'knee_drop' }))).toBe('decisive');
    // an unknown move is never guessed at
    expect(finishKind(bout({ fall: 'mystery' }))).toBe('decisive');
  });
  it('the referee calls it off for a DQ, a broken finish, a no contest or no winner: no one raised', () => {
    for (const b of [bout({ finish: 'dq' }), bout({ broken: true, fall: 'knee_drop' }), bout({ finish: 'no_contest', winner: null }), bout({ winner: null })]) {
      expect(finishKind(b)).toBe('called_off');
      const m = ringMoment(week([night([b])]))!;
      expect([m.kind, m.winner, m.loser, m.fall]).toEqual(['called_off', null, null, undefined]);
      expect(m.ids).toEqual(['a', 'b']);
      expect(m.reaction).toBe('burst');
    }
  });
  it('the main event of the big night, keyed by its bout; the move kept only as the deciding fall', () => {
    const m = ringMoment(week([loop, night([bout({ id: 'M1', fall: 'sleeper' }), bout({ fall: 'knee_drop', winner: 'Brute' })])]))!;
    expect([m.kind, m.why, m.bout.id, m.winner, m.loser, m.fall, m.key]).toEqual(['knee', 'main', 'M3', 'b', 'a', 'knee_drop', '9:Sat:M3']);
    expect(m.title).toBeUndefined();
  });
  it('a substitute is drawn as the man who wrestled, by the IDs the bout kept', () => {
    const m = ringMoment(week([night([bout({ a: 'Sub', ids: ['s', 'b'], winner: 'Sub' })])]))!;
    expect([m.winner, m.loser]).toEqual(['s', 'b']);
  });
  it('no shot when the winner cannot be told apart by ID, or the bout kept no IDs', () => {
    expect(ringMoment(week([night([bout({ b: 'Ace' })])]))).toBeNull();
    const { ids: _ids, ...noIds } = bout();
    expect(ringMoment(week([night([noIds])]))).toBeNull();
  });
  it('the house reacts to the finish: a payoff gets everything, a clean win a cheer, a dirty one or a DQ bursts', () => {
    expect(reactionTo('decisive', bout({ blowoff: true }))).toBe('full');
    expect(reactionTo('knee', bout())).toBe('cheer');
    expect(reactionTo('decisive', bout({ finish: 'dirty' }))).toBe('burst');
    expect(reactionTo('called_off', bout({ finish: 'dq' }))).toBe('burst');
    expect(reactionTo('belt', bout({ finish: 'dirty' }))).toBe('mixed');
    expect(reactionTo('belt', bout())).toBe('full');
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
        // no belt: the main event's finish, if the week had a big night
        expect(m?.kind).not.toBe('belt');
        if (big?.matches.length) expect(m?.bout).toBe(big.matches.at(-1));
        if (events[k]!.some((e) => e.type === 'title_defense')) defended++;
      }
    });
    expect(raised).toBeGreaterThan(1);
    expect(defended).toBeGreaterThan(0);
  });
});

describe('the ring shot', () => {
  const look = lookOf('w-ab12');
  const shot = (o: Partial<Parameters<typeof ringShotSvg>[0]> = {}) => ringShotSvg({ key: '9:Sat:M3', kind: 'belt', winner: look, loser: lookOf('w-cd34'), house: 'strong', fill: 0.75, reaction: 'full', label: 'the moment', ...o });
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
  it('the house reacts to the finish: a payoff gets three sections of a good house, a cheer two; a payoff widens a thin house\'s cluster', () => {
    const count = (s: string, re: RegExp) => (s.match(re) ?? []).length;
    for (const key of ['9:Sat:M3', '10:Sat:M1', '22:Sat:C1']) {
      const full = shot({ key, kind: 'decisive' }), cheer = shot({ key, kind: 'decisive', reaction: 'cheer' });
      expect(count(full, /class="rs-sec"/g)).toBe(3);
      expect(count(cheer, /class="rs-sec"/g)).toBe(2);
      const thinFull = shot({ key, kind: 'decisive', house: 'light', fill: 0.3 }), thinCheer = shot({ key, kind: 'decisive', house: 'light', fill: 0.3, reaction: 'cheer' });
      expect(count(thinFull, /class="rs-arms"/g)).toBeGreaterThanOrEqual(count(thinCheer, /class="rs-arms"/g));
    }
  });
  it('a dirty win, a DQ or a broken finish gets short, uneven bursts: fewer people, each on his own beat, fists among them', () => {
    const count = (s: string, re: RegExp) => (s.match(re) ?? []).length;
    const burst = shot({ kind: 'called_off', reaction: 'burst', house: 'sellout', fill: 1 }), full = shot({ kind: 'decisive', house: 'sellout', fill: 1 });
    expect(burst).toContain('class="rs-sec rs-burst"');
    expect(full).not.toContain('rs-burst');
    expect(count(burst, /class="rs-fist"/g)).toBeGreaterThan(0);
    expect(count(burst, /class="rs-(arms|fist)"/g)).toBeLessThan(count(full, /class="rs-(arms|fist)"/g));
    // more distinct beats than the ripple's sections: each burst on its own delay
    const beats = (s: string) => new Set([...s.matchAll(/class="rs-sec[^"]*" style="--at:([\d.]+)s"/g)].map((m) => m[1])).size;
    expect(beats(burst)).toBeGreaterThan(3);
  });
  it('every finish: three or four poses inside 1.2 s, the last the still, the impact before the end', () => {
    const kinds: ShotKind[] = ['belt', 'knee', 'slam', 'tap', 'stoppage', 'decisive', 'called_off'];
    for (const kind of kinds) {
      const s = shot({ kind });
      const n = (s.match(/class="rs-pose/g) ?? []).length;
      expect(n, kind).toBeGreaterThanOrEqual(3);
      expect(n, kind).toBeLessThanOrEqual(4);
      expect(s).toContain(`--hit:${HIT[kind]}s`);
      expect(s).toContain(`class="ring-shot rs-${kind}"`);
      expect(HIT[kind]).toBeLessThan(LENGTH[kind]);
      expect(LENGTH[kind]).toBeLessThanOrEqual(1.2);
      expect(s).toMatch(new RegExp(`class="rs-pose rs-final" data-pose="${n - 1}" style="--a:${LENGTH[kind]}s"`));
      // the glint is the belt's alone
      expect(s.includes('rs-glint')).toBe(kind === 'belt');
    }
  });
  it('the knee drop and the slam move the mat a pixel at the impact; nothing else does', () => {
    expect(shot({ kind: 'knee' })).toContain('class="rs-jolt"');
    expect(shot({ kind: 'slam' })).toContain('class="rs-jolt"');
    for (const kind of ['belt', 'tap', 'decisive', 'called_off'] as const) expect(shot({ kind })).not.toContain('rs-jolt');
  });
  it('a called-off bout raises no one: no arm up in the last pose', () => {
    const fin = (kind: ShotKind) => shot({ kind }).split('class="rs-pose rs-final"')[1]!;
    // the referee's raising hand is drawn only in a won finish's last pose
    expect(fin('decisive')).toContain(`fill="#e9bd94"`);
    const loser = lookOf('w-cd34');
    expect(fin('called_off')).toContain(loser.trunks);
    expect(fin('called_off')).not.toMatch(/height="7"/);
  });
  it('leaves the arena inside as it was drawn before the shared crowd sprite', () => {
    // a pinned digest of one night's interior: the shared person sprite must draw the same people in the same order
    const s = arenaInsideSvg({ key: 'w43', attendance: 4000, capacity: 4000, label: 'x' });
    const t = arenaInsideSvg({ key: 'w9', attendance: 2100, capacity: 4000, label: 'x', belt: true });
    expect(createHash('sha1').update(s + t).digest('hex')).toBe('2f4f68be63bf955ecd26c99962089c20fb5f20be');
  });
});
