/**
 * The local championship (D138): it changes hands only on a decisive win (clean or dirty) in a title match at a big
 * show; a DQ or a no contest leaves it where it is; the champion's leaving vacates it; Prestige follows the matches;
 * the lineage is dated, one reign a change. Promotions without a title play exactly as before.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, TITLE_PRESTIGE_START, TITLE_VACATED_COST, createDraftWorld, generateDraftPool,
  isTitleBout, newTitle, officeDraft, resolveTitleMatch, startRoadToDecember, tick, titleEligible, titleIdOf, titleMatchPrestige, titleProblems, vacateTitle,
  type Card, type Championship, type MatchOutcome, type SimEvent, type SimHooks, type World,
} from '../src/index';

const c = loadPinnedConstants();
const id = (seed: number) => ({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) });
const sandbox = (seed: number, title = true): World => {
  const pool = generateDraftPool(id(seed), c);
  return createDraftWorld(pool, officeDraft(pool, 'booker'), c, { title });
};
const at = { week: 4, day: 'Sat' as const, townId: 'T1' };
const held = (holder: string): Championship => resolveTitleMatch(newTitle(), { wrestlers: [holder, 'X'], winnerId: holder, finish: 'clean', starsRaw: 3, ...at }).title;

describe('a title match', () => {
  it('crowns the winner of a vacant title on a clean or dirty win', () => {
    for (const finish of ['clean', 'dirty'] as const) {
      const r = resolveTitleMatch(newTitle(), { wrestlers: ['A', 'B'], winnerId: 'A', finish, starsRaw: 3, ...at });
      expect(r.result).toEqual({ kind: 'crowned', from: null, to: 'A' });
      expect(r.title.holder).toBe('A');
      expect(r.title.lineage).toEqual([{ holder: 'A', won: 4, day: 'Sat', townId: 'T1', from: null, finish, starsRaw: 3, defenses: 0 }]);
    }
  });
  it('changes hands on a decisive win over the champion, closing his reign as lost', () => {
    for (const finish of ['clean', 'dirty'] as const) {
      const r = resolveTitleMatch(held('A'), { wrestlers: ['A', 'B'], winnerId: 'B', finish, starsRaw: 4, week: 8, day: 'Sat', townId: 'T2' });
      expect(r.result).toEqual({ kind: 'changed', from: 'A', to: 'B' });
      expect(r.title.holder).toBe('B');
      expect(r.title.lineage).toHaveLength(2);
      expect(r.title.lineage[0]).toMatchObject({ holder: 'A', ended: 8, endedBy: 'lost' });
      expect(r.title.lineage[1]).toMatchObject({ holder: 'B', from: 'A', won: 8, finish, defenses: 0 });
    }
  });
  it('stays with the champion on a disqualification or a no contest, counted as a defense', () => {
    const dq = resolveTitleMatch(held('A'), { wrestlers: ['A', 'B'], winnerId: 'B', finish: 'dq', starsRaw: 3, week: 8, day: 'Sat', townId: 'T1' });
    expect(dq.result).toEqual({ kind: 'defended', holder: 'A' });
    expect(dq.title.holder).toBe('A');
    expect(dq.title.lineage).toHaveLength(1);
    expect(dq.title.lineage[0]!.defenses).toBe(1);
    const nc = resolveTitleMatch(dq.title, { wrestlers: ['A', 'B'], winnerId: null, finish: 'no_contest', starsRaw: null, week: 12, day: 'Sat', townId: 'T1' });
    expect(nc.result).toEqual({ kind: 'defended', holder: 'A' });
    expect(nc.title.lineage[0]!.defenses).toBe(2);
    expect(nc.title.prestige).toBe(dq.title.prestige); // unrated: Prestige unchanged
  });
  it('leaves a vacant title vacant without a decisive winner', () => {
    for (const [winnerId, finish] of [['A', 'dq'], [null, 'no_contest']] as const) {
      const r = resolveTitleMatch(newTitle(), { wrestlers: ['A', 'B'], winnerId, finish: finish as MatchOutcome['finish'], starsRaw: 3, ...at });
      expect(r.result.kind).toBe('still_vacant');
      expect(r.title.holder).toBeNull();
      expect(r.title.lineage).toEqual([]);
    }
  });
  it('puts nothing on the line when the champion was substituted out', () => {
    const t = held('A');
    const r = resolveTitleMatch(t, { wrestlers: ['C', 'B'], winnerId: 'B', finish: 'clean', starsRaw: 4, week: 8, day: 'Sat', townId: 'T1' });
    expect(r.result.kind).toBe('off');
    expect(r.title).toBe(t);
  });
  it('moves Prestige a fifth of the way toward the match\'s worth (20 a star)', () => {
    expect(titleMatchPrestige(TITLE_PRESTIGE_START, 5)).toBeCloseTo(TITLE_PRESTIGE_START + 0.2 * (100 - TITLE_PRESTIGE_START));
    expect(titleMatchPrestige(60, 1)).toBeCloseTo(60 + 0.2 * (20 - 60));
    expect(titleMatchPrestige(60, null)).toBe(60);
  });
});

describe('vacating', () => {
  it('ends the reign with the reason and costs Prestige', () => {
    const t = held('A');
    const v = vacateTitle(t, 9, 'departed');
    expect(v.holder).toBeNull();
    expect(v.prestige).toBeCloseTo(t.prestige - TITLE_VACATED_COST);
    expect(v.lineage[0]).toMatchObject({ holder: 'A', ended: 9, endedBy: 'departed' });
  });
});

describe('booking a title match', () => {
  const card = (kind: Card['kind'], flags: boolean[], pairs: Array<[string, string]> = [['A', 'B'], ['C', 'D']]): Card => ({
    id: 'C4-B', kind, matches: pairs.map((w, k) => ({ id: `M${k}`, wrestlers: w, plannedWinner: w[0], finish: 'clean', minutes: 10, ...(flags[k] ? { title: true as const } : {}) })),
  });
  it('allows one, on a big card, with the champion in it (or anyone while vacant)', () => {
    expect(titleProblems(card('big', [false, true]), newTitle())).toEqual([]);
    expect(titleProblems(card('tentpole', [true, false]), held('A'))).toEqual([]);
    expect(titleProblems(card('big', [false, false]), undefined)).toEqual([]);
  });
  it('rejects one on the loop, two on a card, one without the champion, or one without a title', () => {
    expect(titleProblems(card('loop', [true, false]), newTitle())[0]).toMatch(/big show, not on the loop/);
    expect(titleProblems(card('big', [true, true]), newTitle())[0]).toMatch(/one title match a card/);
    expect(titleProblems(card('big', [false, true]), held('A'))[0]).toMatch(/champion isn't in this match/);
    expect(titleProblems(card('big', [true, false]), undefined)[0]).toMatch(/no championship/);
  });
});

/** Plays `weeks` weeks with the AI, collecting the title events. */
function play(w: World, weeks: number, hooks: SimHooks = DEFAULT_HOOKS): { world: World; events: SimEvent[] } {
  const events: SimEvent[] = [];
  for (let k = 0; k < weeks && w.status === 'running'; k++) {
    const r = tick(w, { constants: c, hooks });
    events.push(...r.events.filter((e) => e.type.startsWith('title_')));
    w = r.world;
  }
  return { world: w, events };
}
/** Hooks that force every title match's result. */
const forcing = (pick: (wrestlers: readonly [string, string], holder: string | null) => Pick<MatchOutcome, 'winnerId' | 'finish'>, holderOf: () => string | null): SimHooks => ({
  ...DEFAULT_HOOKS,
  resolveMatch: (input) => {
    const o = DEFAULT_HOOKS.resolveMatch(input);
    return input.match.title ? { ...o, ...pick(input.match.wrestlers, holderOf()), offenders: [] } : o;
  },
});

describe('the championship in a sandbox run', () => {
  const start = sandbox(2);
  it('opens vacant, and the booker puts it on the line at the first big show', () => {
    expect(start.promotion!.title).toEqual(newTitle());
    const { world, events } = play(start, 4);
    expect(events.map((e) => e.type)).toEqual(['title_change']);
    expect(events[0]!.week).toBe(4);
    expect(events[0]!.payload.from).toBeNull();
    expect(world.promotion!.title!.holder).toBe(events[0]!.payload.to);
    expect(world.promotion!.title!.lineage).toHaveLength(1);
  });
  it('a DQ at the first big show leaves it vacant; a dirty win crowns', () => {
    const dq = play(start, 4, forcing((ws) => ({ winnerId: ws[0], finish: 'dq' }), () => null));
    expect(dq.world.promotion!.title!.holder).toBeNull();
    expect(dq.events.map((e) => e.type)).toEqual(['title_defense']);
    const dirty = play(start, 4, forcing((ws) => ({ winnerId: ws[1], finish: 'dirty' }), () => null));
    expect(dirty.world.promotion!.title!.lineage[0]).toMatchObject({ finish: 'dirty', from: null });
  });
  it('a challenger\'s clean win changes hands; his DQ win doesn\'t', () => {
    const crowned = play(start, 4).world;
    const holder = crowned.promotion!.title!.holder!;
    const beat = forcing((ws, h) => ({ winnerId: ws[0] === h ? ws[1] : ws[0], finish: 'clean' }), () => holder);
    const changed = play(crowned, 4, beat);
    expect(changed.events.map((e) => e.type)).toEqual(['title_change']);
    expect(changed.events[0]!.payload.from).toBe(holder);
    expect(changed.world.promotion!.title!.lineage).toHaveLength(2);
    const byDq = forcing((ws, h) => ({ winnerId: ws[0] === h ? ws[1] : ws[0], finish: 'dq' }), () => holder);
    const kept = play(crowned, 4, byDq);
    expect(kept.world.promotion!.title!.holder).toBe(holder);
    expect(kept.world.promotion!.title!.lineage).toHaveLength(1);
    expect(kept.world.promotion!.title!.lineage[0]!.defenses).toBe(1);
  });
  it('the champion\'s departure vacates it, dated and with the reason', () => {
    const crowned = play(start, 4).world;
    const holder = crowned.promotion!.title!.holder!;
    const leaving: World = { ...crowned, wrestlers: { ...crowned.wrestlers, [holder]: { ...crowned.wrestlers[holder]!, pendingDeparture: true } } };
    const r = tick(leaving, { constants: c, hooks: DEFAULT_HOOKS });
    const ev = r.events.filter((e) => e.type === 'title_vacated');
    expect(ev).toHaveLength(1);
    expect(ev[0]!.payload).toMatchObject({ holder, reason: 'departed' });
    expect(r.world.promotion!.title!.holder).toBeNull();
    expect(r.world.promotion!.title!.lineage[0]).toMatchObject({ holder, ended: 5, endedBy: 'departed' });
    expect(r.facts.some((f) => f.claim === 'title_vacated' && f.audience === 'public')).toBe(true);
    // the paper carries it, over the wire: there's no host town for an announcement between shows (Codex R12)
    const vacancy = r.world.inbox.find((it) => it.claim === 'title_vacated');
    expect(vacancy).toMatchObject({ channel: 'sports_page', sender: 'press:wire' });
  });
  it('the sports page carries a crowning the morning after it, from the town it happened in (Codex R12)', () => {
    const w = play(start, 4).world;
    const item = w.inbox.find((it) => it.claim === 'title_change');
    expect(item).toMatchObject({ channel: 'sports_page', occurredWeek: 4, occurredDay: 'Sat', deliveredWeek: 5, deliveredPhase: 'start_of_week' });
    expect(item!.sender).toMatch(/^press:T/);
    expect(item!.names[item!.content.to as string]).toBeTruthy();
  });
  it('the owner\'s releasing the champion vacates it', () => {
    const crowned = play(start, 4).world;
    const holder = crowned.promotion!.title!.holder!;
    const hooks: SimHooks = { ...DEFAULT_HOOKS, ownerDecisions: (input) => ({ ...DEFAULT_HOOKS.ownerDecisions(input), release: holder, hire: null }) };
    const r = tick(crowned, { constants: c, hooks });
    expect(r.events.find((e) => e.type === 'title_vacated')!.payload.reason).toBe('released');
    expect(r.world.promotion!.title!.holder).toBeNull();
  });
  it('rejects a title match on the loop', () => {
    const hooks: SimHooks = {
      ...DEFAULT_HOOKS,
      bookCards: (input) => {
        const p = DEFAULT_HOOKS.bookCards(input);
        return { ...p, loop: { ...p.loop, matches: p.loop.matches.map((m, k) => (k === 0 ? { ...m, title: true as const } : m)) } };
      },
    };
    expect(() => tick(start, { constants: c, hooks })).toThrow(/big show, not on the loop/);
  });
  it('is deterministic over two years', () => {
    const a = play(start, 104), b = play(start, 104);
    expect(JSON.stringify(a.world)).toBe(JSON.stringify(b.world));
    expect(a.events).toEqual(b.events);
    const t = a.world.promotion!.title!;
    // One lineage entry per change: every crowning or change made exactly one reign.
    expect(t.lineage).toHaveLength(a.events.filter((e) => e.type === 'title_change').length);
    expect(t.prestige).toBeGreaterThanOrEqual(0);
    expect(t.prestige).toBeLessThanOrEqual(100);
  });
  it('a sandbox drafted before titles has none, and its booker books no title match', () => {
    const old = sandbox(2, false);
    expect(old.promotion!.title).toBeUndefined();
    const { world, events } = play(old, 8);
    expect(events).toEqual([]);
    expect(world.promotion!.title).toBeUndefined();
  });
});

describe('the belt by ID (Codex R11)', () => {
  const start = sandbox(2);
  it('a new belt is the men\'s Heavyweight Championship, with a stable ID; the booker books it by that ID', () => {
    expect(newTitle()).toMatchObject({ id: 'heavyweight', name: 'Heavyweight Championship', division: 'men' });
    const r = tick(play(start, 3).world, { constants: c, hooks: DEFAULT_HOOKS });
    expect(r.summary.cards.big!.matches.filter((m) => m.title)).toEqual([expect.objectContaining({ title: 'heavyweight' })]);
    expect(r.events.find((e) => e.type === 'title_change')!.payload).toMatchObject({ titleId: 'heavyweight' });
  });
  it('a 0.19.0 booking marked true still puts the one belt on the line; another ID is turned away', () => {
    const asTrue: SimHooks = { ...DEFAULT_HOOKS, bookCards: (input) => { const p = DEFAULT_HOOKS.bookCards(input); return p.big ? { ...p, big: { ...p.big, matches: p.big.matches.map((m) => (m.title ? { ...m, title: true as const } : m)) } } : p; } };
    const w = play(start, 3).world;
    expect(tick(w, { constants: c, hooks: asTrue }).events.some((e) => e.type === 'title_change')).toBe(true);
    const wrong: SimHooks = { ...DEFAULT_HOOKS, bookCards: (input) => { const p = DEFAULT_HOOKS.bookCards(input); return p.big ? { ...p, big: { ...p.big, matches: p.big.matches.map((m) => (m.title ? { ...m, title: 'tag-team' } : m)) } } : p; } };
    expect(() => tick(w, { constants: c, hooks: wrong })).toThrow(/no championship "tag-team"/);
    // a 0.19.0 belt, made before IDs, reads as the default one
    const { id: _i, division: _d, ...old } = newTitle();
    expect(titleIdOf(old as Championship)).toBe('heavyweight');
    expect(isTitleBout({ title: 'heavyweight' }, old as Championship)).toBe(true);
  });
  it('an ineligible wrestler can\'t compete for it', () => {
    const card: Card = { id: 'C4-B', kind: 'big', matches: [{ id: 'M1', wrestlers: ['A', 'B'], plannedWinner: 'A', finish: 'clean', minutes: 10, title: 'heavyweight' }] };
    expect(titleProblems(card, newTitle(), (x) => x !== 'B')[0]).toMatch(/B can't compete for the Heavyweight Championship/);
    expect(titleEligible(newTitle(), undefined)).toBe(true); // no division on characters until build 2
  });
  it('a challenger\'s DQ win names him as the night\'s winner, and the champion keeps the belt', () => {
    const crowned = play(start, 4).world;
    const holder = crowned.promotion!.title!.holder!;
    const byDq = forcing((ws, h) => ({ winnerId: ws[0] === h ? ws[1] : ws[0], finish: 'dq' }), () => holder);
    const ev = play(crowned, 4, byDq).events.find((e) => e.type === 'title_defense')!;
    expect(ev.payload).toMatchObject({ holder, finish: 'dq' });
    expect(ev.payload.winnerId).toBe(ev.payload.challenger);
  });
});

describe('a promotion without a title', () => {
  it('Road to December has none, and its weeks carry no title matches or events', () => {
    let { world } = startRoadToDecember(id(3), c);
    expect(world.promotion!.title).toBeUndefined();
    for (let k = 0; k < 8; k++) {
      const r = tick(world, { constants: c, hooks: DEFAULT_HOOKS });
      expect(r.events.some((e) => e.type.startsWith('title_'))).toBe(false);
      expect([r.summary.cards.loop, r.summary.cards.big].flatMap((cd) => cd?.matches ?? []).some((m) => m.title)).toBe(false);
      world = r.world;
    }
    expect('title' in world.promotion!).toBe(false);
  });
});
