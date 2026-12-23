// Plays careers and keeps every public fact a paper could use, as plain JSON. Copy it into packages/cli/src to run it (README.md).
import { writeFileSync } from 'node:fs';
import { DEFAULT_HOOKS, tick, generateDraftPool, officeDraft, draftContracts, createDraftWorld, careerOpening, withTvMarket, HARBOR_STYLE, type World } from '@payoff/engine';
import { loadPinnedConstants } from '@payoff/constants';
import { runIdentity } from '../../web/src/scenarios';
import { weekReport, nameIn } from '../../web/src/report';

const c = loadPinnedConstants();
const [lo, hi, WEEKS, out] = [Number(process.argv[2]), Number(process.argv[3]), Number(process.argv[4] ?? 52), process.argv[5]!];

function opening(seed: number): World {
  const pool = generateDraftPool(runIdentity(seed, c), c), economy = { version: 2 } as const, career = careerOpening([], 'trade-v1', 'living-v1');
  return withTvMarket(createDraftWorld(pool, officeDraft(pool, 'booker', draftContracts(pool, c, economy, career.openingPay)), c, {
    career, economy, style: HARBOR_STYLE, premises: true, presence: true, townMemory: true, styleFit: true, settledMemory: true, halls: true, admission: true, finishes: true,
    feuds: true, promos: true, promoEnds: true, starPowerRules: 'walk-v1', repeatRules: 'rotate-v1', nightRules: 'night-v1', townRules: 'tastes-v1',
  }));
}

const KEEP = new Set(['injury', 'retirement', 'departure', 'release', 'arrival', 'hire', 'turn', 'returned', 'market_stretch', 'title_change', 'title_vacated', 'market_joined', 'market_signed', 'left_town']);
const careers = [];
for (let seed = lo; seed <= hi; seed++) {
  let w = opening(seed);
  const people: Record<string, unknown> = {}, weeks = [];
  for (let k = 0; k < WEEKS && w.status === 'running'; k++) {
    const r = tick(w, { constants: c, hooks: DEFAULT_HOOKS }), rep = weekReport(w, r), before = w;
    const side: Record<string, string> = {};
    for (const n of rep.nights) for (const m of n.matches) for (const id of m.ids ?? []) {
      side[id] = (before.wrestlers[id] ?? r.world.wrestlers[id])!.alignment;
    }
    const events = r.events.filter((e) => KEEP.has(e.type)).map((e) => ({ type: e.type, who: e.participants, payload: e.payload }));
    for (const id of [...Object.keys(side), ...events.flatMap((e) => [...e.who, String((e.payload as Record<string, unknown>).wrestlerId ?? '')])]) {
      const x = r.world.wrestlers[id] ?? before.wrestlers[id];
      if (x && !people[id]) people[id] = { name: nameIn(r.world, id), first: rep.week, age: (x as { age?: number }).age, raw: seed === lo && Object.keys(people).length < 1 ? x : undefined };
    }
    weeks.push({
      week: rep.week, label: rep.label, side, events, roster: before.promotion?.roster.length, feudsEnded: rep.feudsEnded, injured: rep.injured,
      nights: rep.nights.map((n) => ({ day: n.day, town: n.town, id: n.townId, kind: n.kind, att: n.attendance, cap: n.capacity,
        matches: n.matches.map((m) => ({ slot: m.slot, a: m.a, b: m.b, ids: m.ids, w: m.winnerId ?? null, f: m.finish, min: m.minutes, critic: m.critic, broken: !!m.broken })) })),
    });
    w = r.world;
  }
  careers.push({ seed, people, weeks });
}
writeFileSync(out, JSON.stringify(careers));
console.log(lo, hi, careers.map((x) => x.weeks.length).join(','));
