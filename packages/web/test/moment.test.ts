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
import { finishKind, ringMoment, titleBout, winnerIdOf } from '../src/moment';
import { packWeek, unpackWeek } from '../src/year';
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
    expect([m.winner, m.loser, m.house]).toEqual(['a', 'b', 'strong']);
  });
  it('a dirty win that changes the holder still gets the raise', () => {
    const m = ringMoment(week([night([bout({ finish: 'dirty' })])], { titleChanges: [{ ...change, finish: 'dirty' }] }))!;
    expect(m.kind).toBe('belt');
  });
  it('the vacant title won: the winner raises it, over the one who lost', () => {
    const m = ringMoment(week([night([bout()], { attendance: 4000 })], { titleChanges: [{ ...change, from: null }] }))!;
    expect([m.kind, m.winner, m.loser, m.house]).toEqual(['belt', 'a', 'b', 'sellout']);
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
      expect([m.kind, m.winner, m.loser]).toEqual(['called_off', null, null]);
      expect(m.ids).toEqual(['a', 'b']);
    }
  });
  it('the main event of the big night, by the move that decided it', () => {
    const m = ringMoment(week([loop, night([bout({ id: 'M1', fall: 'sleeper' }), bout({ fall: 'knee_drop', winner: 'Brute' })])]))!;
    expect([m.kind, m.bout.id, m.winner, m.loser]).toEqual(['knee', 'M3', 'b', 'a']);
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

describe('the arena inside', () => {
  it('keeps the crowd in the same order around the empty fallback ring', () => {
    // I421 removes the two wrestlers. Both crowds, the belt and the lights stay in place.
    const s = arenaInsideSvg({ key: 'w43', attendance: 4000, capacity: 4000, label: 'x' });
    const t = arenaInsideSvg({ key: 'w9', attendance: 2100, capacity: 4000, label: 'x', belt: true });
    expect(createHash('sha1').update(s + t).digest('hex')).toBe('0e5c228fa14f191380df1addbccbdd0a0999bd3b');
  });
});
