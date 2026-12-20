import { isDeepStrictEqual } from 'node:util';
import {
  DEFAULT_HOOKS,
  FIXED_OWNER,
  newTitle,
  tick,
  type World,
  type SimHooks,
  type TickResult,
  type RecoveryPlan,
} from '@payoff/engine';
import { C, fixtureWorld, hooks, pairingBooker } from '../../../engine/test/fixtures/territory';
export { C };
export function check(ok: unknown, message: string): asserts ok {
  if (!ok) throw Error('WH14 rejected · ' + message);
}
export function same(a: unknown, b: unknown, msg: string) {
  check(isDeepStrictEqual(a, b), msg);
}
export const ends = { league: 43, import: 31, fired: 24 } as const;
export type Lane = keyof typeof ends;
export const lanes: Lane[] = ['league', 'import', 'fired'];
export const pair = 'W01|W08';
const plan = (suspendWeeks: number, options: Partial<RecoveryPlan> = {}): RecoveryPlan => ({
  suspendWeeks,
  makeItRight: false,
  storyAngle: false,
  fire: false,
  ...options,
});

function controls(w: World, lane: Lane | 'setup'): SimHooks {
  const week = w.week + 1;
  const main = lane === 'league';
  const trigger = week === (lane === 'setup' ? 22 : 23);
  const first = w.pendingRecoveries.find((p) => p.day === 'Wed')?.incident;
  return hooks({
    ownerDecisions: (i) => ({ ...FIXED_OWNER(i), release: main && week === 31 ? 'W02' : null }),
    bookCards: (i) => {
      const cards = pairingBooker()(i);
      if (!main) return cards;
      const a = week === 33 ? 'W08' : 'W01',
        b = week === 33 ? 'W01' : 'W08';
      const action = [{ a, b, by: 'owner' as const }];
      const feuds = week === 23 || week === 33 ? { declare: action } : week === 32 ? { drop: action } : {};
      const claimant = week < 31 ? 'W02' : 'W03';
      // On the restart only, exchange the two faces and reverse the actual
      // bout order too. Preserve each slot's original win and finish.
      if (week === 33) {
        const swap = (x: string) => (x === 'W01' ? 'W03' : x === 'W03' ? 'W01' : x);
        const matches = cards.loop.matches.map((m) => {
          const [x, y] = m.wrestlers;
          const wrestlers: [string, string] = m.wrestlers.includes('W08') ? [swap(y), swap(x)] : [swap(x), swap(y)];
          return { ...m, wrestlers, plannedWinner: swap(m.plannedWinner) };
        });
        return { ...cards, feuds, loop: { ...cards.loop, matches } };
      }
      if (!cards.big) return { ...cards, feuds };
      const matches = cards.big.matches.map((m) =>
        m.wrestlers.includes(claimant) ? { ...m, title: true as const } : m,
      );
      check(
        matches.some((m) => m.title),
        'missing title bout',
      );
      return { ...cards, big: { ...cards.big, matches }, feuds };
    },
    rollInjuries: () => [],
    refusalCheck: () => ({ refused: false }),
    resolveMatch: (i) => {
      const o = DEFAULT_HOOKS.resolveMatch(i);
      if (
        trigger &&
        i.cardKind === 'loop' &&
        i.match.wrestlers.includes('W08') &&
        ['Wed', 'Fri'].includes(i.night.day)
      ) {
        return {
          ...o,
          winnerId: null,
          finish: 'no_contest',
          starsRaw: Math.min(o.starsRaw ?? 0, 2),
          offenders: ['W08'],
        };
      }
      if (i.match.title) {
        const h = week < 31 ? 'W02' : 'W03';
        const challenger = i.match.wrestlers.find((x) => x !== h)!;
        return {
          ...o,
          finish: week === 30 || week === 34 ? 'dq' : 'clean',
          winnerId: week === 30 || week === 43 ? challenger : h,
          offenders: [],
        };
      }
      return { ...o, winnerId: i.match.plannedWinner, finish: i.match.finish, offenders: [] };
    },
    recoveryDecision: (i) => {
      if (lane === 'import') return plan(4);
      if (i.incident.id === first) return plan(8);
      if (lane === 'setup') return plan(0, { verify: true });
      return lane === 'fired' ? plan(0, { fire: true }) : plan(2);
    },
  });
}
export function opening(lane: Lane): World {
  if (lane === 'import') {
    // Construct an actual running save. The recorder starts only after this setup.
    let w: World = {
      ...fixtureWorld({ week: 21 }),
      contacts: [
        {
          id: 'X1',
          name: 'Walt Draper',
          office: 'Lakeshore',
          honesty: 100,
          ties: [{ wrestlerId: 'W08', stake: 'grudge' }],
        },
      ],
    };
    while (w.week < 23) w = tick(w, { constants: C, hooks: controls(w, 'setup') }).world;
    return w;
  }
  const init: World = {
    ...fixtureWorld({ week: 21, promotion: { title: newTitle() } }),
    feuds: { version: 1, growHeat: 99 },
  };
  const w = tick(init, { constants: C, hooks: controls(init, 'league') }).world;
  return {
    ...w,
    feuds: { version: 1, growHeat: 99 },
    relationships: w.relationships.map((r) =>
      r.key === pair ? { ...r, affinity: { a: 12, b: 4 }, coopMemory: { a: 0.7, b: 0.2 } } : r,
    ),
  };
}
export type Frame = { lane: Lane; week: number; before: World; result: TickResult };
export function play(lane: Lane, before: World, engine: typeof tick = tick): Frame {
  const result = engine(before, { constants: C, hooks: controls(before, lane) });
  check(result.world.week === before.week + 1, 'week');
  return { lane, week: result.world.week, before, result };
}
export function run(lane: Lane) {
  let w = opening(lane);
  const out: Frame[] = [];
  while (w.week < ends[lane]) {
    const f = play(lane, w);
    out.push(f);
    w = f.result.world;
  }
  return out;
}
