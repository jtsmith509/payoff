/** Q58. pnpm exec tsx packages/cli/src/settling-cost.ts careers > careers.jsonl
 * Run again with pairs in place of careers for the saved-week experiment. */
import { fork } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { loadPinnedConstants } from '@payoff/constants';
import {
  DEFAULT_HOOKS as booker, advertisedIndices, cardAppeals, heatValue, pairKey, withTastes,
  type Relationship, type World,
} from '@payoff/engine';
import { opening } from './one-trick';
import { study } from './stop-the-trick';

const c = loadPinnedConstants();
const heat = (rel?: Relationship) => rel?.heat ? heatValue(rel.heat.base, rel.heat.exponent) : 1;
const index = (w: World) => new Map(w.relationships.map(r => [r.key, r]));
export const premium = (ages: number[]) => 0.05 * Math.min(12, Math.max(0, ...ages));
export const stale = (age: number, before: number, after: number) => age < 6 ? after : Math.min(before, after);
export const carry = (oldHeat: number, base: number, current: number) =>
  Math.min(c.HEAT_E_MAX, Math.log(current + 0.6 * (oldHeat - 1)) / Math.log(base));

type Idea = 'current' | 'winner' | 'sell' | 'stale';
type Player = 'booker' | 'keep';
export function career(start: World, player: Player, idea: Idea, weeks = 156) {
  let previous = index(start), changes = 0, endings = 0;
  const winners = new Map<string, string>(), waiting = new Map<string, number>();
  const row = study(start, player, {}, weeks, undefined, {
    attendance(x) {
      if (idea !== 'sell' || !x.card.some(m => m.blowoff)) return booker.attendance(x);
      const ads = advertisedIndices(cardAppeals({ ...x, townId: x.town.id, cardKind: x.night.cardKind,
        tentpole: x.night.cardKind === 'tentpole' }));
      const lift = premium(ads.map(i => {
        const m = x.card[i]!;
        return m.blowoff ? previous.get(pairKey(...m.wrestlers))?.program?.weeks ?? 0 : 0;
      }));
      if (!lift) return booker.attendance(x);
      changes++;
      return booker.attendance({ ...x, crowdLift: (1 + (x.crowdLift ?? 0)) * (1 + lift) - 1 });
    },
    matches(x) {
      const out = booker.resolveMatch(x);
      if (x.match.blowoff && out.winnerId) winners.set(pairKey(...x.match.wrestlers), out.winnerId);
      return out;
    },
    close({ world }) {
      const awards = new Map<string, number>();
      const relationships = world.relationships.map(r => {
        const prev = previous.get(r.key);
        if (r.feudEnd?.week === world.week && r.feudEnd.reason === 'blowoff') {
          endings++;
          const winner = winners.get(r.key);
          if (idea === 'winner' && winner) awards.set(winner, heat(prev));
        }
        if (!r.program || !r.heat) return r;
        let exponent = r.heat.exponent;
        if (idea === 'stale' && prev?.program && prev.heat) {
          exponent = stale(prev.program.weeks, prev.heat.exponent, exponent);
        }
        // Credit at the first weekly close, once a feud actually exists (including grown feuds).
        if (idea === 'winner' && !prev?.program && (waiting.has(r.a) || waiting.has(r.b))) {
          const inherited = Math.max(waiting.get(r.a) ?? 1, waiting.get(r.b) ?? 1);
          exponent = carry(inherited, r.heat.base, heat(r));
          waiting.delete(r.a);
          waiting.delete(r.b);
        }
        if (exponent === r.heat.exponent) return r;
        changes++;
        return { ...r, heat: { ...r.heat, exponent } };
      });
      for (const [id, amount] of awards) waiting.set(id, amount);
      winners.clear();
      const next = { ...world, relationships };
      previous = index(next);
      return next;
    },
  });
  return { ...row, player, idea, changes, endings };
}

function comparisons(start: World) {
  const rows = [career(start, 'booker', 'current'), career(start, 'keep', 'current')];
  for (const idea of ['winner', 'sell', 'stale'] as const) {
    // With no payoff there can be neither a winner's credit nor an advertisement.
    if (rows[1]!.endings) throw Error('unexpected payoff');
    rows.push(career(start, 'booker', idea), idea === 'stale' ? career(start, 'keep', idea) : { ...rows[1]!, idea });
  }
  return rows;
}

const file = fileURLToPath(import.meta.url);
async function run(mode: string, width: number) {
  if (mode !== 'careers' && mode !== 'pairs') throw Error('choose careers or pairs');
  if (process.send) {
    for (let i = Number(process.argv[4]); i < 40; i += width) {
      const start = withTastes(opening(581 + i));
      process.send({ seed: 581 + i, rows: comparisons(start) });
    }
    return;
  }
  const started = Date.now(), seen = new Set<number>();
  await Promise.all(Array.from({ length: width }, (_, i) => new Promise<void>((resolve, reject) => {
    const child = fork(file, [mode, String(width), String(i)]);
    child.on('error', reject);
    child.on('message', (result: { seed: number }) => {
      seen.add(result.seed);
      console.log(JSON.stringify(result));
      console.error(mode, seen.size, 'territories in', (Date.now() - started) / 1000, 'seconds');
    });
    child.on('exit', code => code === 0 ? resolve() : reject(Error('worker exit ' + code)));
  })));
  if (seen.size !== 40) throw Error('missing seed');
}
if (process.argv[1] === file) void run(process.argv[2]!, Number(process.argv[3] ?? Math.min(4, availableParallelism())));
