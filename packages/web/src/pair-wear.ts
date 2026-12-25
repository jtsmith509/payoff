/**
 * When a pairing wears thin (I475, backlog 117's Review 19). Four different things can make the same match worth less, and
 * they were easy to take for one: the same match two weeks running (its rating), the same finish twice in one town (the
 * feud's heat), a feud that was settled (the box office) and a feud that has run too long (heat, every week). Each is said
 * by name, with its size, how long it lasts and what clears it, read from the rules the save plays by. Beside them stands
 * what the two have done against each other, and what each town on the road last saw. Pure: no DOM, tested directly.
 */
import type { Constants } from '@payoff/constants';
import { TOWN_MEMORY_WEEKS, beatKind, heatValue, staleAndDecay, townWeek, type FinishType, type TownBeat, type TownNight } from '@payoff/engine';
import { repeatNote } from './repeat-words';
import { timesWord } from './towns';
import type { MatchLine } from './report';

type Name = (id: string) => string;
type DateOf = (week: number) => string;
type Beats = { readonly townBeats?: readonly TownBeat[] } | undefined;

const list = (xs: readonly string[]): string => (xs.length <= 1 ? xs[0] ?? '' : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);
const NTH = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth'];
const COUNT = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
const did = (b: Pick<TownBeat, 'kind' | 'winner'>, name: Name): string => `${name(b.winner)} ${b.kind === 'escape' ? 'escape' : 'win clean'}`;

/** A week as the books keep it: enough to find every night two wrestlers worked each other. */
export interface RecordWeek {
  readonly week: number;
  readonly nights: readonly { readonly day: string; readonly town: string; readonly kind: string; readonly matches: readonly Pick<MatchLine, 'id' | 'ids' | 'winnerId' | 'winner' | 'a' | 'b' | 'finish' | 'minutes'>[] }[];
}
type RecordBout = RecordWeek['nights'][number]['matches'][number];
export interface PairNight { readonly week: number; readonly day: string; readonly town: string; readonly big: boolean; readonly winner: string | null; readonly m: RecordBout }
export interface PairRecord { readonly nights: readonly PairNight[]; /** Nights won, by the first and the second named. */ readonly won: readonly [number, number]; readonly drawn: number; readonly none: number }

/** Every night on file the two worked each other, oldest first. Five nights count five, as the books do. */
export function pairRecord(reports: readonly RecordWeek[], a: string, b: string): PairRecord {
  const nights = reports.flatMap((r) => r.nights.flatMap((n) => n.matches.filter((m) => m.ids?.includes(a) && m.ids.includes(b)).map((m): PairNight => ({
    week: r.week, day: n.day, town: n.town, big: n.kind !== 'loop', m,
    winner: m.winnerId ?? (m.winner === null ? null : m.winner === m.a ? m.ids![0] : m.winner === m.b ? m.ids![1] : null),
  }))));
  const by = (id: string) => nights.filter((n) => n.winner === id).length;
  return { nights, won: [by(a), by(b)], drawn: nights.filter((n) => n.m.finish === 'draw').length, none: nights.filter((n) => n.m.finish === 'no_contest').length };
}

/** "14 nights against each other since Jan. 8: Tully 10, Flynn 3, one draw. Tully has won the last 8." Null for a pair with none on file. */
export function recordWords(r: PairRecord, pair: readonly [string, string], name: Name, date: DateOf): string | null {
  const first = r.nights[0], last = r.nights.at(-1);
  if (!first || !last) return null;
  if (r.nights.length === 1) return `One night against each other (${date(first.week)}): ${first.winner ? `${name(first.winner)} won` : r.drawn ? 'a draw' : 'a no contest'}.`;
  const [x, y] = r.won[1] > r.won[0] ? [1, 0] as const : [0, 1] as const;
  const even = [r.drawn ? `${COUNT[r.drawn] ?? r.drawn} draw${r.drawn === 1 ? '' : 's'}` : '', r.none ? `${COUNT[r.none] ?? r.none} no contest${r.none === 1 ? '' : 's'}` : ''];
  const tally = [`${name(pair[x])} ${r.won[x] || 'none'}`, `${name(pair[y])} ${r.won[y] || 'none'}`, ...even].filter(Boolean).join(', ');
  let run = 0;
  for (let i = r.nights.length - 1; i >= 0 && last.winner && r.nights[i]!.winner === last.winner; i--) run++;
  // A run is news when it spans more than one week's card and somebody has beaten him before it.
  const told = run > 1 && run < r.nights.length && r.nights.at(-run)!.week !== last.week;
  return `${r.nights.length} nights against each other${first.week === last.week ? ` (${date(last.week)})` : ` since ${date(first.week)}`}: ${tally}.${told ? ` ${name(last.winner!)} has won the last ${run}.` : ''}`;
}

/** "9 nights: Tully 6, Flynn 3": the record as a link says it. */
export function recordBrief(r: PairRecord, pair: readonly [string, string], name: Name): string {
  const [x, y] = r.won[1] > r.won[0] ? [1, 0] as const : [0, 1] as const, n = r.nights.length;
  const even = r.drawn && r.none ? `${r.drawn + r.none} with no winner` : r.drawn ? `${r.drawn} draw${r.drawn === 1 ? '' : 's'}` : r.none ? `${r.none} no contest${r.none === 1 ? '' : 's'}` : '';
  return n === 1 ? `One night: ${r.nights[0]!.winner ? `${name(r.nights[0]!.winner)} won` : r.drawn ? 'a draw' : 'a no contest'}`
    : `${n} nights: ${name(pair[x])} ${r.won[x]}, ${name(pair[y])} ${r.won[y]}${even && `, ${even}`}`;
}

/** Their weeks on file, newest first: how each went, and the bout to open. */
export function weekLines(r: PairRecord, name: Name): { week: number; id: string | undefined; text: string }[] {
  const weeks = new Map<number, PairNight[]>();
  for (const n of r.nights) weeks.set(n.week, [...(weeks.get(n.week) ?? []), n]);
  return [...weeks].reverse().map(([week, nights]) => {
    const runs: { who: string | null; how: string; n: number }[] = [];
    for (const { winner: who, m } of nights) {
      const how = who ? m.finish === 'dq' ? 'by DQ' : m.finish : m.finish === 'draw' ? 'a draw' : 'a no contest', at = runs.at(-1);
      if (at?.who === who && at.how === how) at.n++; else runs.push({ who, how, n: 1 });
    }
    const all = runs.length === 1 && nights.length > 1;
    const text = runs.map((x, i) => (x.who && x.who !== runs[i - 1]?.who ? `${name(x.who)} won ${x.how}` : x.how) + (all ? x.n === 2 ? ' on both nights' : ` on all ${COUNT[x.n] ?? x.n} nights` : x.n > 1 ? ` on ${COUNT[x.n] ?? x.n} nights` : '')).join(', then ');
    return { week, id: nights[0]!.m.id, text: text[0]!.toUpperCase() + text.slice(1) + (nights.every((n) => n.big) ? ', on the big show' : '') };
  });
}

/** The pair's week as booked: every night they work, in running order, and the towns where one cuts an interview on the other. */
export interface PairWeek { readonly nights: readonly TownNight[]; readonly promoTowns: readonly string[] }
export interface BookedBout { readonly card: string; readonly winner?: string | undefined; readonly finish: FinishType; readonly blowoff: boolean; /** A main event or semi-main: what a town remembers. */ readonly featured?: boolean | undefined }
/** A road bout runs in every road town and Saturday's in its own; an interview on a card reaches every town that card plays. */
export function bookedWeek(nights: readonly { readonly card: string; readonly townId: string }[], bouts: readonly BookedBout[], promoOn: readonly string[]): PairWeek {
  return {
    nights: nights.flatMap((n) => bouts.filter((x) => x.card === n.card).map((x) => ({ townId: n.townId, winner: x.finish === 'draw' ? null : x.winner ?? null, finish: x.finish, blowoff: x.blowoff, featured: !!x.featured }))),
    promoTowns: nights.filter((n) => promoOn.includes(n.card)).map((n) => n.townId),
  };
}

/** The pair's repeats this week, by the engine's own count: what `REPEAT_BEAT` is charged on. A bout with no winner yet repeats nothing. */
export const weekRepeats = (rel: Beats, booked: PairWeek, week: number): number => (rel?.townBeats ? townWeek(rel.townBeats, booked.nights, booked.promoTowns, week).repeats : 0);

/** Whether this week takes the pair's feud past the weeks it holds its heat for: not if a blowoff or a drop ends it first. */
export const goesStale = (program: { readonly weeks: number } | null | undefined, ends: boolean, run: number): boolean => !!program && !ends && program.weeks >= run;
/** What running past those weeks takes off this week's heat, given the heat forecast for its end (which already counts it). */
export const tiredHeat = (base: number, after: number, c: Constants): number => after * (heatValue(base, 10 - staleAndDecay(10, c.MAX_RUN + 1, true, 0, c)) - 1);

/** One town on the road: what its crowd last saw of the pair, how many visits in a row this week makes (1: new there), and whether an interview there clears it first. */
export interface TownRead { readonly town: string; readonly last: TownBeat | null; readonly times: number; readonly cleared: boolean }
export function townReads(rel: Beats, towns: readonly { readonly id: string; readonly name: string }[], week: number, booked: PairWeek): TownRead[] {
  const seen = rel?.townBeats ? townWeek(rel.townBeats, booked.nights, booked.promoTowns, week).seen : [];
  return towns.map((t) => {
    const last = rel?.townBeats?.find((b) => b.townId === t.id && week - b.week <= TOWN_MEMORY_WEEKS) ?? null;
    return { town: t.name, last, times: seen.find((b) => b.townId === t.id)?.count ?? 1, cleared: !!last && booked.promoTowns.includes(t.id) };
  }).sort((x, y) => y.times - x.times || Number(!!y.last) - Number(!!x.last));
}

/** The road town by town, the strongest repeat first; towns that saw the same thing share a line. */
export function townLines(reads: readonly TownRead[], name: Name, date: DateOf, booked: boolean): { again: boolean; text: string }[] {
  const groups = new Map<string, TownRead[]>();
  for (const r of reads) {
    const key = r.last ? [r.last.winner, r.last.kind, r.last.count, r.last.week, r.times, r.cleared].join() : '';
    groups.set(key, [...(groups.get(key) ?? []), r]);
  }
  const seen = [...groups.values()].filter((g) => g[0]!.last), once = seen.length > 1 && seen.every((g) => g[0]!.cleared);
  return [...[...groups.values()].map((g) => {
    const { last, times, cleared } = g[0]!, who = list(g.map((r) => r.town));
    if (!last) return { again: false, text: `${who} ${g.length === 1 ? 'remembers' : 'remember'} no main event or semi-main of theirs.` };
    const run = last.count > 1 ? `, ${COUNT[last.count] ?? last.count} visits running` : '';
    return { again: times > 1, text: `${who} last saw ${did(last, name)}${run} (${date(last.week)}).${once ? '' : cleared ? ' This week\'s interview there clears it.' : !booked ? '' : times > 1 ? ` This would be the ${NTH[times] ?? `${times}th`}.` : ' This would be new there.'}` };
  }), ...(once ? [{ again: false, text: 'This week\'s interview clears it in every town.' }] : [])];
}

/** Beside a finish: where the crowd would see the same again. Null when it's new everywhere. */
export function againWords(reads: readonly TownRead[]): string | null {
  const again = reads.filter((r) => r.times > 1);
  if (!again.length) return null;
  return `Same again in ${again.length === 1 ? again[0]!.town : again.length === reads.length ? `all ${reads.length} towns` : `${again.length} of ${reads.length} towns`}`;
}

export interface WearFacts {
  /** Weeks running on the weeknight card, and what the next one does to the rating (I410). */
  readonly streak: number; readonly mult: number;
  /** A clean blowoff the crowd still remembers (D187): the share it holds back now, and the week it's over. */
  readonly settled: { readonly week: number; readonly winner: string; readonly loser: string; readonly cost: number; readonly until: number } | null;
  /** A feud this week takes past the weeks it holds its heat for: how old it is, those weeks, and the heat it takes off this one (0: no forecast to size it by). */
  readonly stale: { readonly weeks: number; readonly run: number; readonly heat: number } | null;
  /** The finish as booked, where a town would see it again, and the heat it takes off the week on the page's own scale. */
  readonly again: { readonly reads: readonly TownRead[]; readonly winner: string; readonly finish: FinishType; readonly heat: number } | null;
}
export interface Wear { readonly kind: 'settled' | 'feud' | 'finish' | 'match'; readonly head: string; /** In a few words, for the strip over the booking. */ readonly brief: string; readonly text: string }

/** What a repeat costs, each cost by its own name. Empty for a pair that is only familiar. */
export function wears(f: WearFacts, name: Name, date: DateOf, figures: boolean): Wear[] {
  const out: Wear[] = [];
  if (f.settled) {
    const s = f.settled;
    const less = `the crowd pays ${figures ? `about ${Math.round(100 * s.cost)}%` : 'a good deal'} less`;
    out.push({ kind: 'settled', head: 'Settled feud', brief: less, text: `${name(s.winner)} beat ${name(s.loser)} clean in the blowoff (${date(s.week)}). ${less[0]!.toUpperCase()}${less.slice(1)} to see it again, less each week, and nothing less from ${date(s.until)}. A turn, or a title change that makes one of them champion, clears it now.` });
  }
  if (f.stale) {
    const { weeks, run, heat } = f.stale, sized = figures && heat >= 0.005;
    out.push({ kind: 'feud', head: 'Tired feud', brief: `${weeks} weeks old${sized ? ` · −${heat.toFixed(2)} heat` : ', which takes heat off every week'}`, text: `It's ${weeks} weeks old, and a feud holds its heat for ${run}. Every week more takes some off${sized ? `: about ${heat.toFixed(2)} this week, already in the forecast` : ''}. Ending it is the only cure, and a blowoff still pays.` });
  }
  if (f.again) {
    const { reads, winner, finish, heat } = f.again, kind = beatKind(finish)!;
    const seen = reads.filter((r) => r.times > 1), counts = [...new Set(seen.map((r) => r.times - 1))];
    const parts = counts.map((n) => ({ towns: seen.filter((r) => r.times - 1 === n), n }));
    const every = parts.length === 1 && seen.length === reads.length && reads.length > 2;
    const head = parts[0]!, who = every ? `All ${reads.length} towns` : list(head.towns.map((r) => r.town));
    const said = `${who} ${head.towns.length === 1 ? 'has' : 'have'} seen ${did({ winner, kind }, name)} ${timesWord(head.n)}${parts.slice(1).map((p) => `, and ${list(p.towns.map((r) => r.town))} ${timesWord(p.n)}`).join('')}.`;
    const cost = !figures ? 'cools the pair a little' : heat < 0.005 ? 'takes less than 0.01 off the week\'s heat' : `takes about ${heat.toFixed(2)} off the week's heat`;
    out.push({ kind: 'finish', head: 'Same finish again', brief: againWords(reads)!.replace(/^Same again /, '') + (figures && heat >= 0.005 ? ` · −${heat.toFixed(2)} heat` : ''), text: `${said} Once more ${cost}. A ${kind === 'escape' ? 'clean win' : 'dirty win or DQ'}, a different winner or a draw is new to them, and so is anything after an interview between the two on the card. A town forgets after ${TOWN_MEMORY_WEEKS} weeks.` });
  }
  if (f.streak > 0) out.push({ kind: 'match', head: 'Same match again', brief: repeatNote(f.streak, f.mult, figures), text: `${repeatNote(f.streak, f.mult, figures)}. It comes off this match's rating. A week apart clears it, and a blowoff isn't marked down.` });
  return out;
}

/** The strip's one line: the worst in a few words, and the others by name. */
export function wearStrip(all: readonly Wear[]): { head: string; text: string; also: string | null } | null {
  const [first, ...rest] = all;
  return first ? { head: first.head, text: first.brief, also: rest.length ? `Also: ${rest.map((w) => w.head.toLowerCase()).join(', ')}` : null } : null;
}
