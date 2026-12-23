/** Q58. pnpm exec tsx packages/cli/src/settling-cost.ts careers > careers.jsonl
 * Run again with pairs in place of careers for the saved-week experiment. */
import { fork } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { loadPinnedConstants } from '@payoff/constants';
import {
  DEFAULT_HOOKS as booker, advertisedIndices, cardAppeals, heatValue, pairKey, withTastes,
  nightPrice, tick, type MatchBooking, type Relationship, type World,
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

export function dirty({ blowoff: _end, stip, ...m }: MatchBooking): MatchBooking {
  return { ...m, finish: 'dirty', ...(stip && stip !== 'llt' ? { stip } : {}) };
}

type Case = { start: World; key: string; winner: string; loser: string; leaves: boolean; main: boolean; classic: boolean; age: number };
const empty = () => ({ stars: 0, heat: 0, bouts: 0, top: 0, gate: 0 });
const role = () => ({ ...empty(), power: 0, wait: 0, first: 0, nextHeat: 0, next: '' });
function follow({ start, key, winner, loser }: Case, settle: boolean) {
  const ids = [winner, loser];
  const tally = { ...empty(), nights: 0, old: 0, other: 0, rest: 0, profit: 0, weeks: 0, power: 0,
    winner: role(), loser: role(), residual: [] as Array<[string, number]> };
  const windows: (typeof tally)[] = [];
  let now = start, firstHeat = 0, afterHeat = 0, night = 0, finish = '', ended = false, changed = false;
  for (let week = 0; week <= 26; week++) {
    if (now.status === 'running') {
      const fought = new Map<string, number>();
      const result = tick(now, { constants: c, hooks: {
        ...booker,
        bookCards(x) {
          const cards = booker.bookCards(x);
          if (week || settle || !cards.big) return cards;
          const matches = cards.big.matches.map(m => {
            if (!m.blowoff || pairKey(...m.wrestlers) !== key) return m;
            changed = true;
            return dirty(m);
          });
          const edited = { ...cards, big: { ...cards.big, matches } };
          x.check!(edited);
          return edited;
        },
        attendance(x) {
          if (!week) return booker.attendance(x);
          // The engine draws one normal here. Replay that draw without consuming
          // another, first neutralizing the original pair, then their other bouts.
          const z = x.rng.normal();
          const rng = { normal: () => z, nextFloat: neverDraw, nextUint32: neverDraw };
          const rels = new Map(x.frozen.relationships);
          const reprice = () => {
            const out = booker.attendance({ ...x, frozen: { ...x.frozen, relationships: rels }, rng });
            return typeof out === 'number' ? out : out.attendance;
          };
          const price = nightPrice(x.frozen, x.night) / 100;
          const actual = booker.attendance({ ...x, rng });
          const count = typeof actual === 'number' ? actual : actual.attendance;
          const neutral = (k: string) => {
            const r = rels.get(k);
            if (r) rels.set(k, { ...r, heat: 1 });
          };
          neutral(key);
          const noOld = reprice();
          for (const m of x.card) if (m.wrestlers.some(id => ids.includes(id))) neutral(pairKey(...m.wrestlers));
          const rest = reprice();
          tally.old += (count - noOld) * price;
          tally.other += (noOld - rest) * price;
          tally.rest += rest * price;
          const top = x.card.at(-1)!.wrestlers;
          tally.residual.push([pairKey(...top), rest * price]);
          if (top.includes(winner)) tally.winner.gate += count * price;
          if (top.includes(loser)) tally.loser.gate += count * price;
          return actual;
        },
        resolveMatch(x) {
          const out = booker.resolveMatch(x);
          const k = pairKey(...x.match.wrestlers), h = x.frozen.relationships.get(k)?.heat ?? 1;
          if (week === 0 && k === key && x.cardKind !== 'loop') {
            firstHeat = h;
            finish = out.finish;
          }
          if (week && out.starsRaw !== null) {
            if (!fought.has(k)) fought.set(k, h);
            for (const t of [tally, ...(x.match.wrestlers.includes(winner) ? [tally.winner] : []),
              ...(x.match.wrestlers.includes(loser) ? [tally.loser] : [])]) {
              t.stars += out.starsRaw;
              t.bouts++;
              t.heat += h;
              t.top += Number(x.indexFromOpener === x.matchCount - 1);
            }
          }
          return out;
        },
      } });
      now = result.world;
      if (!week) {
        const r = index(now).get(key);
        ended = r?.feudEnd?.week === now.week && r.feudEnd.reason === 'blowoff';
        afterHeat = heat(r);
        night = result.summary.nights.filter(n => n.cardId === result.summary.cards.big?.id).reduce((s, n) => s + n.gate / 100, 0);
        if (settle !== ended || !firstHeat || (!settle && (!changed || finish !== 'dirty' || !r?.program))) return null;
      } else {
        tally.nights += result.summary.nights.length;
        tally.gate += result.summary.nights.reduce((s, n) => s + n.gate / 100, 0);
        tally.profit += (result.summary.closingCash - result.summary.openingCash) / 100;
        for (const name of ['winner', 'loser'] as const) {
          const id = name === 'winner' ? winner : loser, t = tally[name];
          const r = now.relationships.find(r => r.program && r.program.startWeek > start.week + 1 && (r.a === id || r.b === id));
          if (!t.wait && r) { t.wait = week; t.next = r.key; }
          if (!t.first && t.next && fought.has(t.next) && (r?.key === t.next || t.wait === week)) {
            t.first = week;
            t.nextHeat = fought.get(t.next)!;
          }
        }
      }
    }
    if (!week) continue;
    tally.weeks = week;
    tally.winner.power = now.wrestlers[winner]!.starPower;
    tally.loser.power = now.wrestlers[loser]!.starPower;
    const roster = now.promotion!.roster;
    tally.power = roster.reduce((total, id) => total + now.wrestlers[id]!.starPower, 0) / Math.max(1, roster.length);
    if ([4, 12, 26].includes(week)) {
      if (Math.abs(tally.gate - tally.old - tally.other - tally.rest) > 0.001) throw Error('missing gate');
      windows.push(structuredClone(tally));
    }
  }
  return { firstHeat, afterHeat, night, finish, ended, windows };
}
function neverDraw(): never { throw Error('draw model changed'); }

function replay(target: Case) {
  const closed = follow(target, true), open = follow(target, false);
  if (!closed || !open) return null;
  const { start, ...details } = target;
  const split = closed.windows.map((w, i) => {
    const other = open.windows[i]!;
    let same = 0, switched = 0;
    for (let j = 0; j < Math.max(w.residual.length, other.residual.length); j++) {
      const a = w.residual[j], b = other.residual[j];
      const diff = (a?.[1] ?? 0) - (b?.[1] ?? 0);
      if (a?.[0] === b?.[0]) same += diff;
      else switched += diff;
    }
    w.residual = [];
    other.residual = [];
    return { same, switched };
  });
  return { ...details, week: start.week + 1, closed, open, split };
}

export const pickSlot = (seed: number, draw: number, slots: number) => (seed + draw) % slots;

export function paired(start: World, count = 5) {
  const cases: Case[] = [];
  let w = start;
  // Keep a December case if possible, spacing the other dates through the year.
  while (w.status === 'running' && w.week < 104 && (w.week < 52 || cases.length < count + 2)) {
    const before = w;
    const { world } = tick(w, { constants: c, hooks: { ...booker, resolveMatch(x) {
      const out = booker.resolveMatch(x);
      if (x.match.blowoff && out.winnerId) {
        const key = pairKey(...x.match.wrestlers);
        cases.push({ start: before, key, winner: out.winnerId, loser: x.match.wrestlers.find(id => id !== out.winnerId)!,
          leaves: x.match.stip === 'llt', main: x.indexFromOpener === x.matchCount - 1, classic: x.cardKind === 'tentpole', age: index(before).get(key)!.program!.weeks });
      }
      return out;
    } } });
    w = world;
  }
  const chosen: NonNullable<ReturnType<typeof replay>>[] = [];
  while (cases.length && chosen.length < count) {
    const date = chosen.length === 0 ? 51 : 7 + (chosen.length - 1) * 11;
    cases.sort((a, b) => Math.abs(a.start.week + 1 - date) - Math.abs(b.start.week + 1 - date));
    const slots = cases.filter(x => x.start.week === cases[0]!.start.week).length;
    const slot = pickSlot(start.identity.seed, chosen.length, slots);
    const sample = replay(cases.splice(slot, 1)[0]!);
    if (sample) chosen.push(sample);
  }
  if (chosen.length !== count) throw Error('too few payoffs for ' + start.identity.seed);
  return chosen;
}

const file = fileURLToPath(import.meta.url);
async function run(mode: string, width: number) {
  if (!Number.isInteger(width) || width < 1 || width > 40) throw Error('use 1–40 workers');
  if (mode !== 'careers' && mode !== 'pairs') throw Error('choose careers or pairs');
  if (process.send) {
    for (let i = Number(process.argv[4]); i < 40; i += width) {
      const start = withTastes(opening(581 + i));
      process.send({ seed: 581 + i, rows: mode === 'careers' ? comparisons(start) : paired(start) });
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
