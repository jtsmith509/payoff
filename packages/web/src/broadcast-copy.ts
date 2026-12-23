/** The broadcast desk's words (the text pilot, TEXT-PLAN §4). Pure, so the wording can be tested on its own. */
import { AUDIENCE, JUDGED_EPISODES, RENEW_BAR, calendarWeek, type Television, type RenewalCount } from '@payoff/engine';

// 'pilot' lasts through the renewal decision. Only the first night is the pilot broadcast.
export function interviewLine(tv: Pick<Television, 'status' | 'from' | 'production' | 'fee' | 'pilotFee'>, week: number, money: (v: number) => string): string {
  const net = tv.production - (tv.status === 'renewed' ? tv.fee : tv.pilotFee);
  const pilot = tv.status === 'pilot' && week === tv.from ? 'pilot ' : '';
  const amount = net === 0 ? 'Breaks even' : `${money(Math.abs(net))} net ${pilot}${net > 0 ? 'cost' : 'income'}`;
  return `Keeps every finish off TV · ${amount}`;
}

/** A trial belongs to the pilot. A renewed season keeps its name. The six counted broadcasts have their own average. */
export const trialLine = (r: RenewalCount): string =>
  `${r.season ? 'Renewed season' : `Trial broadcast ${r.auditions.length + 1}`} · Ratings count from Week ${calendarWeek(r.first).weekOfYear}.`;

const AUDIENCE_MOST = AUDIENCE.base + AUDIENCE.perStar * 5 + AUDIENCE.decisive + AUDIENCE.talk + AUDIENCE.familiar;

/** The station's renewal target stays fixed. What the broadcasts left must average can change every week. */
export function renewalLine(r: RenewalCount): string {
  const current = `${r.counted.length} of ${JUDGED_EPISODES} counted · Average ${r.average?.toFixed(2) ?? '—'} · Need ${RENEW_BAR.toFixed(2)}`;
  if (r.need === null || !r.counted.length) return current;
  const need = Math.max(0, r.need);
  const verdict = need > AUDIENCE_MOST ? ' (out of reach)' : need <= AUDIENCE.base ? ' (only a collapse misses it)' : '';
  return `${current} · ${r.toCome === 1 ? 'Tonight needs' : `Last ${r.toCome} need to average`} ${need.toFixed(2)}${verdict}`;
}

/** An hour can run its second bout even when the first slot is empty. */
export function airedBouts<T>(e: { bout: T | null; second?: T | null }): T[] {
  return [e.bout, e.second].filter((m): m is T => m != null);
}

export type Finish = 'clean' | 'dirty' | 'dq' | 'draw';

// Dropping the first bout still leaves the chosen interview and, on an hour, any second bout.
export function choiceTitle(finish: Finish | null, pick?: { interview: string | null; second?: string | null }): string {
  if (finish) return finish === 'clean' || finish === 'dirty' ? 'Settles a pairing' : 'Keeps the rematch open';
  if (pick?.second) return pick.interview ? 'Second bout and interview' : 'Second bout only';
  return pick?.interview === null ? 'No bout or interview' : 'Interview only';
}

/** An audience range, and whether it reaches the counter week's target when there is one: short of, can reach, clears. */
export function reachText(range: { low: number; high: number }, target: number | null): string {
  const r = range.low === range.high ? range.low.toFixed(1) : `${range.low.toFixed(1)}–${range.high.toFixed(1)}`;
  if (target === null) return r;
  const t = String(target);
  return range.high < target ? `${r}, short of ${t}` : range.low >= target ? `${r}, clears ${t}` : `${r}, can reach ${t}`;
}

/**
 * When the broadcast goes out (the TV audit): a station's goes out live on the loop card's night; a network's airs in its
 * Saturday slot, filmed on that night (kinescope: videotape came in 1956). `slot` is the network slot's label, null for a station's deal.
 */
export const airNote = (slot: string | null, day: string, town: string | null): string =>
  slot ? `Filmed ${day}${town ? ` in ${town}` : ''} for ${slot}` : `Live ${day}${town ? ` from ${town}` : ''}`;

/**
 * The counter week's target on the desk (the TV audit): none once the owner has taken an offer outright this week (the
 * letters are answered); "your counter" only while one is out or being sent; otherwise the record a counter would be judged by.
 */
export function counterTarget(o: { recordWeek: boolean; accepted: boolean; counterOut: boolean }, bar: number): string | null {
  const lead = counterLead(o);
  return lead ? `${lead} ${bar.toFixed(1)}${o.counterOut ? '' : ' or higher'} this week.` : null;
}
/** The counter's words without the bar, for the desk's target and Easy's plan alike: null outside a week that goes on the record. */
export function counterLead(o: { recordWeek: boolean; accepted: boolean; counterOut: boolean }): string | null {
  if (!o.recordWeek || o.accepted) return null;
  return o.counterOut ? 'Your counter needs' : 'A counteroffer needs an audience of';
}

/** The home station's slot in the Television Bids: the Courier lists it Saturday at 6:30 (bidspaper's LOCAL_SLOT). */
export const LOCAL_SLOT_LABEL = 'Saturday 6:30–7:00 p.m.';
/** The slot a week's broadcast airs in: a network's own; in the Television Bids the home station's half-hour; else none (live). */
export const airSlot = (network: string | null | undefined, bids: boolean): string | null => network ?? (bids ? LOCAL_SLOT_LABEL : null);

/**
 * A desk option's broadcast (the bug release's review): the pick as choosing that bout would leave it. On an hour the
 * second bout stays, swapped for the old first bout when it is the one chosen; a slot of one bout takes none.
 */
export function deskOptionPick(pick: { matchId: string | null; interview: string | null; second?: string | null }, matchId: string | null, hour: boolean): { matchId: string | null; interview: string | null; second?: string | null } {
  if (!hour) return { matchId, interview: pick.interview };
  const second = pick.second ?? null;
  return { matchId, interview: pick.interview, second: second !== null && second === matchId ? pick.matchId : second };
}
