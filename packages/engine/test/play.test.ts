/**
 * The playable owner (D102, D113): a week played by replay reaches each decision in turn, the AI's proposals reproduce
 * the AI week exactly, a rejected answer comes back to the player, and the Road to December scenario judges its goals.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  ENGINE_VERSION, RULESET_VERSION, ROAD_TO_DECEMBER, STANDARD_SCENARIO, autoWeek, calendarWeek, judgeRoadToDecember, startRoadToDecember, stepWeek, worldHash,
  type Decision, type SimEvent, type WeekAnswers, type World,
} from '../src';

const C = loadPinnedConstants();
const identity = (seed: number) => ({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) });
const { world: start, scenario } = startRoadToDecember(identity(2), C);

/** Accept every proposal, collecting the decisions in the order they came. */
function playAccepting(world: World, edit?: (d: Decision, a: WeekAnswers) => WeekAnswers): { world: World; decisions: Decision[]; events: readonly SimEvent[] } {
  let answers: WeekAnswers = {};
  const decisions: Decision[] = [];
  for (let guard = 0; guard < 50; guard++) {
    const step = stepWeek(world, C, answers);
    if (step.kind === 'done') return { world: step.result.world, decisions, events: step.result.events };
    if (step.kind === 'invalid' || step.kind === 'error') throw new Error(step.message);
    const d = step.decision;
    decisions.push(d);
    const accept: WeekAnswers = takeProposal(answers, d);
    answers = edit ? edit(d, accept) : accept;
  }
  throw new Error('too many decisions');
}

describe('playing a week by replay', () => {
  it('the scenario hands over at the start of week 40', () => {
    expect(start.week).toBe(ROAD_TO_DECEMBER.startWeek - 1);
    expect(scenario.startCash).toBe(start.promotion!.cash);
  });

  it('the owner decides first, then the cards; week 40 carries the December budget proposal', () => {
    const { decisions } = playAccepting(start);
    expect(decisions.slice(0, 2).map((d) => d.kind)).toEqual(['owner', 'cards']);
    const owner = decisions[0]!;
    expect(owner.kind === 'owner' && owner.proposal.eventBudget !== undefined).toBe(true);
  });

  it('accepting every proposal reproduces the AI\'s weeks exactly, through the tentpole', () => {
    let played = start, auto = start;
    for (let k = 0; k < 12; k++) {
      played = playAccepting(played).world;
      auto = autoWeek(auto, C).world;
      expect(worldHash(played)).toBe(worldHash(auto));
    }
  });

  it('an illegal card comes back to the player against the cards decision', () => {
    let answers: WeekAnswers = {};
    for (;;) {
      const step = stepWeek(start, C, answers);
      if (step.kind !== 'decision') throw new Error('expected a decision');
      if (step.decision.kind === 'owner') { answers = { ...answers, owner: step.decision.proposal }; continue; }
      if (step.decision.kind === 'cards') {
        const p = step.decision.proposal;
        const m = p.loop.matches[0]!;
        const bad = { ...p, loop: { ...p.loop, matches: [{ ...m, wrestlers: [m.wrestlers[0], m.wrestlers[0]] as [string, string] }, ...p.loop.matches.slice(1)] } };
        const r = stepWeek(start, C, { ...answers, cards: bad });
        expect(r.kind).toBe('invalid');
        expect(r.kind === 'invalid' && r.key).toBe('cards');
        return;
      }
    }
  });

  it('the player\'s own answer changes the week (no December budget: no event payment)', () => {
    const noBudget = playAccepting(start, (d, a) => (d.kind === 'owner' ? { ...a, owner: { ...d.proposal, eventBudget: null } } : a));
    expect(noBudget.world.promotion!.eventBudget).toBeNull();
    expect(playAccepting(start).world.promotion!.eventBudget).not.toBeNull();
  });
});

describe('Road to December', () => {
  it('judges its three goals once the tentpole has run', () => {
    let w = start;
    let events: readonly SimEvent[] = [];
    while (w.week < ROAD_TO_DECEMBER.endWeek) { const r = playAccepting(w); w = r.world; events = r.events; }
    const v = judgeRoadToDecember(scenario, w, events);
    expect(v.finished).toBe(true);
    expect(v.goals.map((g) => g.id)).toEqual(['blowoff', 'house', 'cash']);
    expect(v.won).toBe(v.goals.every((g) => g.met));
    expect(judgeRoadToDecember(scenario, start, []).finished).toBe(false);
  });
});

// ---- Codex review of the playable owner (D114) ----

import { bookerRecoveryAdvice, bookerRefusalAdvice, DEFAULT_HOOKS, resolveMatchModel, takeProposal, type SimHooks } from '../src';

/** Answers for every decision but cards, accepting proposals; the cards come from `cards`. */
function untilCards(world: World, edit: (p: import('../src').WeekCards) => import('../src').WeekCards, base: SimHooks = DEFAULT_HOOKS) {
  let answers: WeekAnswers = {};
  for (let guard = 0; guard < 30; guard++) {
    const s = stepWeek(world, C, answers, base);
    if (s.kind !== 'decision') return s;
    const d = s.decision;
    answers = d.kind === 'cards' ? { ...answers, cards: edit(d.proposal) } : takeProposal(answers, d);
  }
  throw new Error('too many decisions');
}

describe('rejections name their own decision; faults are not the player\'s (D114)', () => {
  it('an impossible hire comes back against the office decision', () => {
    const s0 = stepWeek(start, C, {});
    if (s0.kind !== 'decision' || s0.decision.kind !== 'owner') throw new Error('expected the owner decision');
    const r = stepWeek(start, C, { owner: { ...s0.decision.proposal, hire: 'NOBODY' } });
    expect(r.kind === 'invalid' && r.key).toBe('owner');
  });

  it('a fault in the simulation is reported as an error, not blamed on an answer', () => {
    const broken: SimHooks = { ...DEFAULT_HOOKS, resolveMatch: () => { throw new Error('resolver fault'); } };
    const r = untilCards(start, (p) => p, broken);
    expect(r.kind).toBe('error');
    expect(r.kind === 'error' && r.message).toMatch(/resolver fault/);
  });

  it('only a running feud built at least BLOWOFF_MIN_WEEKS can be blown off', () => {
    let w = start;
    while (!calendarWeek(w.week + 1).isBigShowWeek) w = autoWeek(w, C).world; // week 43, October's big show
    // Trade wrestlers between the first two bouts: the new pairs have no feud, and one is marked as a blowoff.
    const r = untilCards(w, (p) => {
      const big = p.big!;
      const [m0, m1] = big.matches as [import('../src').MatchBooking, import('../src').MatchBooking];
      const a = { ...m0, wrestlers: [m0.wrestlers[0], m1.wrestlers[1]] as [string, string], plannedWinner: m0.wrestlers[0], blowoff: true };
      const { blowoff: _b, ...b0 } = m1;
      const b = { ...b0, wrestlers: [m1.wrestlers[0], m0.wrestlers[1]] as [string, string], plannedWinner: m1.wrestlers[0] };
      return { ...p, big: { ...big, matches: [a, b, ...big.matches.slice(2)] } };
    });
    expect(r.kind === 'invalid' && r.key).toBe('cards');
    expect(r.kind === 'invalid' && r.message).toMatch(/only a running feud can be blown off/);
  });
});

describe('a broken finish reaches the owner the next week, and his answer replays (D114)', () => {
  it('forced in week 40, decided in week 41 with the booker\'s plan', () => {
    let forced = false;
    const forcing: SimHooks = { ...DEFAULT_HOOKS, resolveMatch: (ctx) => {
      if (!forced && ctx.position === 'main') { forced = true; return resolveMatchModel({ ...ctx, forcedFinish: { wrestlerId: ctx.match.wrestlers.find((id) => id !== ctx.match.plannedWinner)!, cooperate: false } }); }
      return resolveMatchModel(ctx);
    } };
    const w41 = autoWeek(start, C, forcing).world;
    let answers: WeekAnswers = {};
    let saw = false;
    for (let guard = 0; guard < 30; guard++) {
      const s = stepWeek(w41, C, answers);
      if (s.kind === 'done') break;
      if (s.kind !== 'decision') throw new Error(s.kind === 'invalid' || s.kind === 'error' ? s.message : 'unexpected');
      const d = s.decision;
      if (d.kind === 'recovery') {
        saw = true;
        const advice = bookerRecoveryAdvice(d.incident, C);
        const again = stepWeek(w41, C, { ...answers, recoveries: { ...answers.recoveries, [d.key]: advice.plan } });
        expect(again.kind === 'invalid').toBe(false);
        answers = { ...answers, recoveries: { ...answers.recoveries, [d.key]: advice.plan } };
      } else answers = takeProposal(answers, d);
    }
    expect(forced).toBe(true);
    expect(saw).toBe(true);
  });
});

describe('the booker\'s advice reads only the public record (D114, I111)', () => {
  const s = { wrestlerId: 'A', opponentId: 'B', matchId: 'M', cardKind: 'loop' as const, finish: 'clean' as const, stakes: 0.3, doBusiness: 45, reliability: 'doubts' as const, starPower: 3, payoffCost: 50_000, expectedGate: 300_000 };
  it('reads the band, never the number behind it', () => {
    expect(bookerRefusalAdvice({ ...s, doBusiness: 0 }, C)).toEqual(bookerRefusalAdvice({ ...s, doBusiness: 100 }, C));
    expect(bookerRefusalAdvice({ ...s, reliability: 'trouble' }, C).suggests).toBe('change_finish');
    expect(bookerRefusalAdvice({ ...s, reliability: 'reliable' }, C).suggests).toBe('call_bluff');
  });
  it('cheap peace is bought; a trouble record at the tentpole gets the finish changed', () => {
    expect(bookerRefusalAdvice({ ...s, payoffCost: 20_000 }, C).suggests).toBe('pay');
    expect(bookerRefusalAdvice({ ...s, cardKind: 'tentpole', reliability: 'trouble' }, C).suggests).toBe('change_finish');
  });

  const inc = (o: Partial<import('../src').Incident> = {}): import('../src').Incident => ({
    id: 'W40-Mon/M', phase: 'first', week: 41, matchId: 'M', offenders: ['A'], victim: 'B', townId: 'T', townPopulation: 100_000, loopMedianPopulation: 90_000,
    reliability: { A: 'reliable' }, accounts: { A: 'unreliable' }, findings: {}, bookerAccuracy: 0.8, canVerify: true, available: 12, activeOffenders: 1,
    legal: { fire: true, suspendWeeks: [2, 8], storyAngle: true, verify: true }, ...o,
  });
  it('waits for a finding only when one could change the answer (I114)', () => {
    const r = bookerRecoveryAdvice(inc(), C);
    expect(r.plan.verify).toBe(true);
    expect(r.reason).toMatch(/On him, the other office points to it being deliberate; his record points the other way/);
    expect(bookerRecoveryAdvice(inc({ bookerAccuracy: 0.5 }), C).plan.verify).toBeFalsy(); // a coin-flip finding buys nothing
    expect(bookerRecoveryAdvice(inc({ accounts: { A: 'reliable' } }), C).plan.verify).toBeFalsy(); // everything agrees
  });
  it('shows disagreement as disagreement, and weighs his own finding by his judgment', () => {
    const r = bookerRecoveryAdvice(inc({ reliability: { A: 'doubts' }, findings: { A: 'reliable' }, canVerify: false, legal: { fire: true, suspendWeeks: [2, 8], storyAngle: true, verify: false } }), C);
    expect(r.reason).toMatch(/the other office points to it being deliberate; what I found point the other way/);
    expect(r.reason).not.toMatch(/Everything we have/);
    expect(r.plan.suspendWeeks).toBe(0);
  });
  it('two offenders whose sources each agree are not a disagreement, and a finding that can\'t change the answer isn\'t waited for (Codex)', () => {
    const r = bookerRecoveryAdvice(inc({ offenders: ['A', 'B'], reliability: { A: 'reliable', B: 'trouble' }, accounts: { A: 'reliable', B: 'unreliable' }, bookerAccuracy: 0.75 }), C);
    expect(r.plan.verify).toBeFalsy();
    expect(r.reason).not.toMatch(/On him/);
  });
  it('recommends discipline only when it fits everyone it falls on; a mixed case gets the town remedy, with names (I116)', () => {
    const names = (id: string) => ({ A: 'Lou Tolliver', B: 'Sam Calder' })[id] ?? id;
    // Codex's case: Lou's record and call support him (about 93%), Sam's are adverse (about 7%).
    const mixed = bookerRecoveryAdvice(inc({ offenders: ['A', 'B'], reliability: { A: 'reliable', B: 'trouble' }, accounts: { A: 'reliable', B: 'unreliable' }, bookerAccuracy: 0.75 }), C, names);
    expect(mixed.plan).toMatchObject({ suspendWeeks: 0, fire: false, makeItRight: true });
    expect(mixed.plan.verify).toBeFalsy();
    expect(mixed.reason).toMatch(/points to Sam Calder doing it on purpose, but not Lou Tolliver, and a suspension would sit them all down/);
    // Both adverse: sit them all down.
    const both = bookerRecoveryAdvice(inc({ offenders: ['A', 'B'], reliability: { A: 'trouble', B: 'trouble' }, accounts: { A: 'unreliable', B: 'unreliable' }, bookerAccuracy: 0.75 }), C, names);
    expect(both.plan.suspendWeeks).toBeGreaterThan(0);
    expect(both.reason).toMatch(/Sit them all down/);
    // A finding is worth waiting for only if it could change the action: one on Lou could, if it made both look deliberate.
    const open = bookerRecoveryAdvice(inc({ offenders: ['A', 'B'], reliability: { A: 'doubts', B: 'trouble' }, accounts: { B: 'unreliable' }, bookerAccuracy: 0.9 }), C, names);
    expect(open.plan.verify).toBe(true);
  });
});

describe('the card boundary (I111)', () => {
  it('an unsupported finish or a non-numeric length is rejected against the cards, not run', () => {
    const bad = (edit: (m: import('../src').MatchBooking) => import('../src').MatchBooking) => untilCards(start, (p) => ({ ...p, loop: { ...p.loop, matches: [edit(p.loop.matches[0]!), ...p.loop.matches.slice(1)] } }));
    const f = bad((m) => ({ ...m, finish: 'pinfall' as never }));
    expect(f.kind === 'invalid' && f.key).toBe('cards');
    expect(f.kind === 'invalid' && f.message).toMatch(/unknown finish/);
    const n = bad((m) => ({ ...m, minutes: Number.NaN }));
    expect(n.kind === 'invalid' && n.key).toBe('cards');
  });
});

describe('a substitute can\'t pay off someone else\'s feud (D114)', () => {
  it('the tentpole blowoff with a man swapped in loses its flag and doesn\'t count toward the goal', () => {
    let w = start;
    while (w.week < 50) w = autoWeek(w, C).world;
    // Free the openers' pairs so a substitute exists, and hurt one half of the first blowoff on Tuesday.
    let target: string | null = null;
    const base: SimHooks = {
      ...DEFAULT_HOOKS,
      bookCards: (input) => {
        const wc = DEFAULT_HOOKS.bookCards(input);
        const big = wc.big!;
        const blow = big.matches.find((m) => m.blowoff);
        if (blow) target = blow.wrestlers[0];
        const keep = (cd: import('../src').Card) => ({ ...cd, matches: cd.matches.filter((m, k) => k !== 0 || m.blowoff), ...(cd.allocation ? { allocation: undefined } : {}) });
        const loop = keep(wc.loop), bigK = keep(big);
        return { loop: { ...loop, allocation: undefined } as import('../src').Card, big: { ...bigK, allocation: big.allocation ? import_alloc(bigK.matches.length) : undefined } as import('../src').Card };
      },
      rollInjuries: (ctx) => (ctx.night.day === 'Tue' && target && ctx.match.wrestlers.includes(target) ? [{ wrestlerId: target, drop: 16 }] : []),
    };
    const r = untilCards(w, (p) => p, base);
    if (r.kind !== 'done') throw new Error(r.message);
    expect(target).not.toBeNull(); // territory 2 books its saved feuds' blowoffs at the tentpole
    const subbed = r.result.events.filter((e) => e.type === 'match_result' && e.payload.cardKind === 'tentpole' && !e.participants.includes(target!) && (e.payload.booked as { blowoff: boolean }).blowoff === false);
    const ran = r.result.events.find((e) => e.type === 'substitution' && e.payload.out === target);
    expect(ran).toBeDefined();
    expect(subbed.length).toBeGreaterThan(0);
    expect(r.result.events.some((e) => e.type === 'blowoff' && e.participants.includes(ran!.payload.in as string))).toBe(false);
  });
});

/** The tentpole's 50/50 split for a card of n matches. */
function import_alloc(n: number) {
  return Array.from({ length: n }, (_, k) => { const x = k >= n - 2 ? 0.5 : 0; return { focus: x, production: x, hype: x }; });
}

describe('a show\'s running time (D116)', () => {
  it('a card longer than its show is rejected against the cards; the booker\'s own cards fit', () => {
    const long = untilCards(start, (p) => ({ ...p, loop: { ...p.loop, matches: p.loop.matches.map((m) => ({ ...m, minutes: 30 })) } }));
    expect(long.kind === 'invalid' && long.key).toBe('cards');
    expect(long.kind === 'invalid' && long.message).toMatch(/runs \d+ minutes .*the show has 100/);
    expect(untilCards(start, (p) => p).kind).toBe('done');
  });
});

describe('the card boundary, round 3 (D117, I114)', () => {
  const opener = (edit: (m: import('../src').MatchBooking) => unknown) => untilCards(start, (p) => ({ ...p, loop: { ...p.loop, matches: [edit(p.loop.matches[0]!) as import('../src').MatchBooking, ...p.loop.matches.slice(1)] } }));
  it('a bout is booked in whole minutes from 1 to 60', () => {
    for (const minutes of [61, 12.5, 0]) {
      const r = opener((m) => ({ ...m, minutes }));
      expect(r.kind === 'invalid' && r.key, `minutes ${minutes}`).toBe('cards');
    }
  });
  it('malformed shapes are rejected against the cards before any booking rule', () => {
    const cases: Array<(m: import('../src').MatchBooking) => unknown> = [
      (m) => { const { id: _i, ...rest } = m; return rest; },
      (m) => ({ ...m, id: 7 }),
      (m) => ({ ...m, wrestlers: [...m.wrestlers, 'X'] }),
    ];
    for (const edit of cases) {
      const r = opener(edit);
      expect(r.kind === 'invalid' && r.key).toBe('cards');
      expect(r.kind === 'invalid' && r.message).toMatch(/malformed/);
    }
    const seg = untilCards(start, (p) => ({ ...p, loop: { ...p.loop, segments: [null as never] } }));
    expect(seg.kind === 'invalid' && seg.message).toMatch(/promo 1 is malformed/);
    const alloc = untilCards(start, (p) => ({ ...p, loop: { ...p.loop, allocation: p.loop.matches.map(() => null as never) } }));
    expect(alloc.kind === 'invalid' && alloc.message).toMatch(/allocation entry 1 is malformed/);
  });
  it('an illegal or missing card from the booker himself is a simulation fault, found before it is offered (I116)', () => {
    const faults: Array<SimHooks['bookCards']> = [
      (input) => { const wc = DEFAULT_HOOKS.bookCards(input); return { ...wc, loop: { ...wc.loop, kind: 'big' } }; },
      (input) => { DEFAULT_HOOKS.bookCards(input); return null as never; },
      (input) => { const wc = DEFAULT_HOOKS.bookCards(input); return { ...wc, loop: null as never }; },
    ];
    for (const bookCards of faults) {
      const faulty: SimHooks = { ...DEFAULT_HOOKS, bookCards };
      let a: WeekAnswers = {}, seen = false;
      for (let g = 0; g < 5 && !seen; g++) {
        const s = stepWeek(start, C, a, faulty);
        if (s.kind === 'decision' && s.decision.kind === 'owner') { a = { ...a, owner: s.decision.proposal }; continue; }
        expect(s.kind).toBe('error');
        expect(s.kind === 'error' && s.message).toMatch(/the booker proposed cards the rules don't allow/);
        seen = true;
      }
      expect(seen).toBe(true);
    }
  });
  it('a well-formed proposal that breaks a rule is still offered, with the fault, and refused if taken as it stands (I245)', () => {
    const short: SimHooks = { ...DEFAULT_HOOKS, bookCards: (input) => { const wc = DEFAULT_HOOKS.bookCards(input); return { ...wc, loop: { ...wc.loop, matches: wc.loop.matches.slice(0, 2), segments: [], allocation: undefined } }; } };
    let a: WeekAnswers = {}, d: Extract<import('../src').Decision, { kind: 'cards' }> | null = null;
    for (let g = 0; g < 5 && !d; g++) {
      const s = stepWeek(start, C, a, short);
      if (s.kind === 'decision' && s.decision.kind === 'owner') { a = { ...a, owner: s.decision.proposal }; continue; }
      expect(s.kind === 'decision' && s.decision.kind).toBe('cards');
      if (s.kind === 'decision' && s.decision.kind === 'cards') d = s.decision;
    }
    expect(d!.fault).toMatch(/below the minimum at booking \(2 < 4\)/);
    const taken = stepWeek(start, C, takeProposal(a, d!), short);
    expect(taken.kind).toBe('invalid');
    // The player can still answer with legal cards: the booker's usual ones (the same draws) run.
    const usual = stepWeek(start, C, a);
    expect(usual.kind === 'decision' && usual.decision.kind).toBe('cards');
    const own = stepWeek(start, C, takeProposal(a, (usual as Extract<typeof usual, { kind: 'decision' }>).decision), short);
    expect(['decision', 'done']).toContain(own.kind);
  });
  it('offers the booker\'s cards without simulating the week\'s shows first (I116)', () => {
    let a: WeekAnswers = {}, resolved = -1;
    const counting: SimHooks = { ...DEFAULT_HOOKS, resolveMatch: (input) => { resolved++; return DEFAULT_HOOKS.resolveMatch(input); } };
    for (let g = 0; g < 5; g++) {
      resolved = 0;
      const s = stepWeek(start, C, a, counting);
      if (s.kind === 'decision' && s.decision.kind === 'owner') { a = { ...a, owner: s.decision.proposal }; continue; }
      expect(s.kind === 'decision' && s.decision.kind).toBe('cards');
      break;
    }
    expect(resolved).toBe(0);
  });
});
