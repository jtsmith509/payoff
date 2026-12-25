// Plays careers and prints every story the paper could truthfully run, with the week's raw report beside it, for recount.py to check.
// Copy it into packages/cli/src to run it (README.md): paper.ts promotion|road FIRST_SEED LAST_SEED WEEKS OUT.json
import { writeFileSync } from 'node:fs';
import { DEFAULT_HOOKS, tick, earliestCrowning, promotionProfile, type SimHooks, type World } from '@payoff/engine';
import { loadPinnedConstants } from '@payoff/constants';
import type { Editions } from '../../web/src/paper-choice';
import { tell } from '../../web/src/paper-tell';
import { truths, weekStory } from '../../web/src/paper-week';
import { nameIn, weekReport, type WeekReport } from '../../web/src/report';
import { NEW_GAME, PROMOTION, ROAD, ROAD_RULES } from '../../web/src/scenarios';
import { archiveWeek } from '../../web/src/year';

const c = loadPinnedConstants(), [mode, lo, hi, weeksEach, out] = [process.argv[2], Number(process.argv[3]), Number(process.argv[4]), Number(process.argv[5]), process.argv[6]!];
const careers = [], rules = { economy: { version: 2 }, premises: 2, presence: true, townMemory: true, styleFit: true, settledMemory: true };
let ran = 0, led = 0, ms = 0;
for (let seed = lo; seed <= hi; seed++) {
  // Every other career has a belt.
  const belt = seed % 2 === 1 && mode !== 'road';
  let w: World = (mode === 'road' ? ROAD.start(seed, c, undefined, { ...ROAD_RULES, ...rules } as never)
    : PROMOTION.start(seed, c, undefined, { ...NEW_GAME, ...rules, tvOffers: true, style: { featureStyle: 'balanced', rosterStyle: 'mixed' }, ...(belt ? { career: ['championships'], moves: true } : {}) } as never)).world;
  const weeks = [], names: Record<string, string> = {}, editions: Editions = {}, earlier: WeekReport[] = [];
  for (let k = 0; k < weeksEach && w.status === 'running'; k++) {
    const now = w, week = w.week + 1, hooks: SimHooks = { ...DEFAULT_HOOKS, ownerDecisions: (x) => ({ ...DEFAULT_HOOKS.ownerDecisions(x),
      ...(week === 1 && belt ? { commission: { name: 'Heavyweight Championship', crowning: earliestCrowning(week) } } : {}),
      ...(now.tv?.status === 'offered' ? { television: 'accept' as const } : {}) }) };
    const r = tick(w, { constants: c, hooks } as never), rep = archiveWeek(weekReport(w, r)), side: Record<string, string | null> = {};
    for (const [id, x] of Object.entries(r.world.wrestlers)) side[id] = x.turnedWeek === rep.week ? null : x.alignment;
    for (const id of [...rep.nights.flatMap((n) => n.matches.flatMap((m) => m.ids ?? [])), ...(rep.rosterEvents ?? []).map((e) => e.id)]) names[id] ??= nameIn(r.world, id);
    const classic = promotionProfile(r.world.promotion).tentpoleName.replace(/^the /i, ''), start = performance.now();
    const fits = truths(rep, earlier, r, classic).map((f) => ({ ...f, ...tell(f.n, f.v) })), told = weekStory(rep, earlier, r, classic, editions, false);
    ms += performance.now() - start; ran++;
    if (told) { editions[rep.week] = told; led++; }
    weeks.push({ rep, side, lineage: r.world.promotion?.title?.lineage ?? [], office: r.events.find((e) => e.type === 'market_stretch')?.payload ?? null,
      hurt: r.events.filter((e) => e.type === 'injury').map((e) => ({ who: e.participants[0], day: e.day, rest: e.payload.unavailableRestOfWeek })), fits, told: told && { ...told, ...tell(told.n, told.v) } });
    earlier.push(rep);
    w = r.world;
  }
  careers.push({ seed, mode, names, weeks });
}
writeFileSync(out, JSON.stringify(careers));
console.log(`${mode} ${lo}-${hi}: a story led ${led} of ${ran} papers; ${(ms / ran).toFixed(1)} ms a week`);
