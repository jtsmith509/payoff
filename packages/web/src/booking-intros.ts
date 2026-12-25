/** Review 03. Only billing, the booking office's public record and results already on the books. */
import { experienceBand, type BookerRosterEntry, type ProgramPremise, type TitleReign } from '@payoff/engine';
import type { MatchLine } from './report';

export type Introductions = Record<string, { week: number; power: number }>;
type Wrestler = Pick<BookerRosterEntry, 'id' | 'name' | 'careerMatches' | 'starPower'> & { background: string; short?: string };
type Bout = Pick<MatchLine, 'ids' | 'a' | 'b' | 'winnerId' | 'winner' | 'finish' | 'blowoff' | 'upset'>;
type Result = { week: number; opponent: string; opponentId?: string; won: boolean; bout: Bout };
export interface IntroContext {
  pair: readonly [Wrestler, Wrestler];
  powerOnBill?: boolean;
  week: number;
  reports: readonly { week: number; nights: readonly { matches: readonly Bout[] }[] }[];
  premise?: Pick<ProgramPremise, 'kind' | 'favoured'>;
  title?: { holder: string | null; lineage: readonly Pick<TitleReign, 'holder' | 'won'>[] };
  seen?: Introductions;
}
export interface BookingBrief {
  lines: { id: string; text: string; first: boolean }[];
  stan: string;
  marks: Introductions;
}

/** The record is optional. A bad entry can't hide a file or cost the player a career. */
export function readIntroductions(raw: unknown, world: { week: number; wrestlers: object }): Introductions | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const entries: Introductions = {};
  for (const [id, mark] of Object.entries(raw)) {
    if (!Object.hasOwn(world.wrestlers, id) || !mark || typeof mark !== 'object') continue;
    const { week, power } = mark;
    if (Number.isSafeInteger(week) && week >= 0 && week <= world.week && Number.isSafeInteger(power) && power >= 0) {
      entries[id] = { week, power };
    }
  }
  return Object.keys(entries).length ? entries : undefined;
}

/** Read the same names as the file ledger on old reports. Once a report carries IDs they take precedence. */
function record(w: Wrestler, reports: IntroContext['reports']): Result[] {
  const results: Result[] = [];
  for (const { week, nights } of reports) for (const night of nights) for (const bout of night.matches) {
    const side = bout.ids ? bout.ids.indexOf(w.id) : [bout.a, bout.b].indexOf(w.name);
    if (side < 0) continue;
    const won = bout.winnerId ? bout.winnerId === w.id : bout.winner === (side ? bout.b : bout.a);
    results.push({ week, won, bout, opponent: side ? bout.a : bout.b, opponentId: bout.ids?.[side ? 0 : 1] });
  }
  return results;
}
const against = (r: Result, w: Wrestler) => r.opponentId ? r.opponentId === w.id : r.opponent === w.name;
const label = (w: Wrestler) => w.short ?? w.name;
const manner = (b: Bout) => b.finish === 'dq' ? ' by DQ' : b.finish === 'dirty' ? ' on a dirty finish' : '';
function lastResult(r: Result): string {
  return r.bout.winner === null ? `drew with ${r.opponent}` : `${r.won ? 'beat' : 'lost to'} ${r.opponent}${manner(r.bout)}`;
}

type Change = 'title' | 'upset' | 'rise' | 'fall' | 'reunion';
function stakes({ pair: [a, b], premise, title }: IntroContext, last?: Result, change?: Change, subject = a): string {
  const x = label(subject), y = label(subject === a ? b : a);
  const winner = last?.won ? label(a) : label(b), loser = last?.won ? label(b) : label(a);
  const history = !last ? '' : last.bout.winner === null ? 'They went to a draw last time. '
    : `${winner} won their last meeting${manner(last.bout)}. `;
  if (premise) {
    const fav = premise.favoured === a.id ? label(a) : label(b), other = premise.favoured === a.id ? label(b) : label(a);
    if (premise.kind === 'oldGuard') return history + `${other} carries the flag for the old guard, and a clean win gives ${fav} a claim to that spot.`;
    if (premise.kind === 'size') return history + `${other} has to make that size count, and every minute ${fav} lasts gives the crowd another reason to believe.`;
    return history + `${label(a)} and ${label(b)} both want the last word, and a clean win settles the argument.`;
  }
  switch (change) {
    case 'title': return history + `${x} has to look the part of a champion now, and beating one could put ${y} on top of the bill.`;
    case 'upset': return history + `${x} can prove that upset was no fluke, or ${y} can take the shine off it.`;
    case 'rise': return history + `${x} can keep climbing, but now there's more in it for ${y} to stop that rise.`;
    case 'fall': return history + `${x} needs a win to get back in the picture, and ${y} can shut the door.`;
    case 'reunion': return `${loser} has a score to settle, but one more win for ${winner} could close the book on it.`;
  }
  const champion = [a, b].find(w => title?.holder === w.id);
  if (champion) {
    const challenger = champion === a ? b : a;
    return history + `${label(champion)} carries the belt, but ${label(challenger)} can make a name by beating the champion.`;
  }
  if (last) return history + (last.bout.winner === null
    ? `A clear win gives ${label(a)} or ${label(b)} the edge.`
    : `${loser} can get even, or ${winner} can put some distance between them.`);
  const [veteran, newcomer] = a.careerMatches > b.careerMatches ? [a, b] : [b, a];
  if (experienceBand(veteran.careerMatches) === 'veteran' && experienceBand(newcomer.careerMatches) === 'newcomer') {
    return `${label(newcomer)} could earn a better spot by beating a veteran. ${label(veteran)} has a reputation to protect.`;
  }
  const [big, small] = a.starPower >= b.starPower ? [a, b] : [b, a];
  // There has to be some shine to take (I517).
  if (big.starPower < DRAW) return `Neither one sells many tickets yet. A clean win would give ${label(a)} or ${label(b)} somewhere to start.`;
  if (Math.round(big.starPower) !== Math.round(small.starPower)) {
    return `${label(big)} is the bigger draw. ${label(small)} could take some of that shine with a clean win.`;
  }
  return `${label(a)} and ${label(b)} are neck and neck. A clean win could tell us who gets top billing.`;
}

/** Below this a name isn't selling the show on its own. */
const DRAW = 200;

/** Marks are a delta. Only the active editor commits them, once the brief is on the page. */
export function bookingBrief(ctx: IntroContext): BookingBrief | null {
  const { pair, reports, week, seen, title } = ctx;
  const [a, b] = pair;
  if (pair.every(w => seen?.[w.id]?.week === week)) return null;
  const past = record(a, reports);
  const last = past.findLast(r => against(r, b));
  const lines: BookingBrief['lines'] = [], marks: Introductions = {};
  let change: Change | undefined, subject: Wrestler | undefined;
  const mark = (w: Wrestler) => { marks[w.id] = { week, power: Math.round(w.starPower) }; };
  for (const w of pair) {
    const before = seen?.[w.id], power = Math.round(w.starPower);
    if (before?.week === week) continue;
    const results = w === a ? past : record(w, reports), recent = results.at(-1);
    const champ = title?.holder === w.id;
    if (!before) {
      const text = [w.background, `${w.careerMatches.toLocaleString('en-US')} ${w.careerMatches === 1 ? 'bout' : 'bouts'}`,
        champ ? 'Champion' : '', ctx.powerOnBill ? '' : `Drawing Power ${power}`, recent ? `Last time out, ${lastResult(recent)}` : ''].filter(Boolean).join(' · ');
      lines.push({ id: w.id, first: true, text });
      mark(w);
      continue;
    }
    const reign = champ && title?.lineage.at(-1);
    // Repeating the same upset night after night on a loop is one breakthrough.
    const beaten = new Set<string>();
    const upset = results.find(r => {
      if (!r.won || !r.bout.upset || r.bout.finish !== 'clean') return false;
      const rival = r.opponentId ?? r.opponent;
      if (beaten.has(rival)) return false;
      beaten.add(rival);
      return r.week > before.week;
    });
    let reason: Change, text: string;
    if (reign && reign.holder === w.id && reign.won > before.week) {
      reason = 'title'; text = 'Won the championship';
    } else if (upset) {
      reason = 'upset'; text = `Clean upset over ${upset.opponent}`;
    } else if (Math.abs(power - before.power) >= 50) {
      reason = power > before.power ? 'rise' : 'fall'; text = `Drawing Power ${before.power} → ${power}`;
    } else continue;
    lines.push({ id: w.id, first: false, text });
    mark(w);
    if (!change || reason === 'title') { change = reason; subject = w; }
  }
  if (!lines.length && last?.bout.blowoff && last.bout.winner && pair.every(w => last.week > seen![w.id]!.week)) {
    change = 'reunion';
    lines.push({ id: last.won ? a.id : b.id, first: false, text: `Won the feud payoff${manner(last.bout)}` });
    pair.forEach(mark);
  }
  return lines.length ? { lines, stan: stakes(ctx, last, change, subject), marks } : null;
}
