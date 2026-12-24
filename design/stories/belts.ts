// Plays seasons with a belt and a television program, and keeps the public facts. Copy it into packages/cli/src to run it (README.md).
import { writeFileSync } from 'node:fs';
import { DEFAULT_HOOKS, tick, earliestCrowning, type SimHooks } from '@payoff/engine';
import { loadPinnedConstants } from '@payoff/constants';
import { NEW_GAME, PROMOTION } from '../../web/src/scenarios';
import { weekReport, nameIn } from '../../web/src/report';

const c = loadPinnedConstants();
const [lo, hi, WEEKS, out] = [Number(process.argv[2]), Number(process.argv[3]), Number(process.argv[4] ?? 52), process.argv[5]!];
const KEEP = new Set(['title_change', 'title_vacated', 'departure', 'release', 'retirement', 'injury', 'left_town']);
const careers = [];
for (let seed = lo; seed <= hi; seed++) {
  let { world: w } = PROMOTION.start(seed, c, undefined, {
    ...NEW_GAME, career: ['championships'], economy: { version: 2 }, tvOffers: true, style: { featureStyle: 'balanced', rosterStyle: 'mixed' },
    premises: true, presence: true, townMemory: true, styleFit: true, settledMemory: true, moves: true,
  });
  const people: Record<string, unknown> = {}, weeks = [];
  for (let week = 1; week <= WEEKS && w.status === 'running'; week++) {
    const now = w, hooks: SimHooks = { ...DEFAULT_HOOKS, ownerDecisions: (input) => ({ ...DEFAULT_HOOKS.ownerDecisions(input),
      ...(week === 1 ? { commission: { name: 'Heavyweight Championship', crowning: earliestCrowning(week) } } : {}),
      ...(now.tv?.status === 'offered' ? { television: 'accept' as const } : {}) }) };
    const r = tick(w, { constants: c, hooks }), rep = weekReport(w, r), side: Record<string, string> = {};
    for (const n of rep.nights) for (const m of n.matches) for (const id of m.ids ?? []) {
      side[id] = (now.wrestlers[id] ?? r.world.wrestlers[id])!.alignment;
      people[id] ??= { name: nameIn(r.world, id), first: rep.week };
    }
    weeks.push({
      week: rep.week, label: rep.label, side, tv: rep.tv ?? null,
      events: r.events.filter((e) => KEEP.has(e.type)).map((e) => ({ type: e.type, who: e.participants, payload: e.payload })),
      nights: rep.nights.map((n) => ({ day: n.day, town: n.town, id: n.townId, kind: n.kind, att: n.attendance, cap: n.capacity,
        matches: n.matches.map((m) => ({ id: m.id, slot: m.slot, a: m.a, b: m.b, ids: m.ids, w: m.winnerId ?? null, f: m.finish, min: m.minutes, critic: m.critic, broken: !!m.broken, belt: m.belt ?? null })) })),
    });
    w = r.world;
  }
  careers.push({ seed, people, weeks });
}
writeFileSync(out, JSON.stringify(careers));
console.log(lo, hi, careers.map((x) => x.weeks.length).join(','));
