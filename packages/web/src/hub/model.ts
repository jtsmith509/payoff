import { LETTER_BANDS, feudGrade } from '@payoff/engine';
import type { Call, Fighter, FrameFacts, HeatShown, HubFacts, NightFacts, View } from './facts';
import { roadChip } from '../crowd-scope';

/** Whole dollars from cents, as the masthead's own `dollars()` in main.ts words it. */
const dollars = (cents: number) => `$${Math.round(cents / 100).toLocaleString('en-US')}`;

/** The promotion's Prestige on the top bar; a dash with no promotion (a fold) or no number. */
export const prestigeText = (p: number | null): string => (p === null || !Number.isFinite(p) ? 'Prestige —' : `Prestige ${Math.max(0, Math.round(p)).toLocaleString('en-US')}`);

/** On Hard the heat bar is drawn at its grade's band, the band's middle across the 15 letters (B2), never in between. */
export const HARD_HEAT_WIDTHS: readonly number[] = LETTER_BANDS.map((_, k) => Math.round((100 * (k + 0.5)) / LETTER_BANDS.length));
/**
 * A feud's heat as every surface shows it (B2: the Feuds view's bar, the Hottest feud tile, the big panel's chip): the
 * booker's estimate to two places, its bar across heat 1 to 3, and the week's arrow. On Hard the grade stands for the
 * figure and the bar snaps to the grade's band, so neither tells more than the letter.
 */
export function heatShown(heat: number, prev: number | null, hard: boolean): HeatShown {
  const d = prev === null ? 0 : heat - prev;
  const arrow = d > 0.005 ? '▲' : d < -0.005 ? '▼' : '';
  if (!hard) return { text: heat.toFixed(2), arrow, pct: Math.round(100 * Math.max(0, Math.min(1, (heat - 1) / 2))) };
  const grade = feudGrade(heat);
  return { text: grade, arrow, pct: HARD_HEAT_WIDTHS[LETTER_BANDS.indexOf(grade)]! };
}

export type ChangeDir = 'up' | 'down' | 'flat';
/** A change figure with its arrow (colour never carries it alone). Rounding the delta is the caller's. */
export function changeMark(delta: number | null): { text: string; dir: ChangeDir } | null {
  if (delta === null) return null;
  if (delta > 0) return { text: `▲ ${delta}`, dir: 'up' };
  if (delta < 0) return { text: `▼ ${-delta}`, dir: 'down' };
  return { text: '—', dir: 'flat' };
}

const TABS: ReadonlyArray<{ view: View; label: string }> = [
  { view: 'home', label: 'Home' }, { view: 'card', label: 'Card' }, { view: 'roster', label: 'Roster' },
  { view: 'feuds', label: 'Feuds' }, { view: 'circuit', label: 'Circuit' }, { view: 'books', label: 'Books' },
  { view: 'inbox', label: 'Inbox' }, { view: 'office', label: 'Office' },
];
const PHONE_TABS: View[] = ['home', 'card', 'roster', 'feuds'];
const MORE: View[] = ['circuit', 'books', 'inbox', 'office'];

export interface FrameModel {
  cash: string;
  prestige: string;
  countdown: FrameFacts['countdown'];
  tabs: Array<{ view: View; label: string; badge: number | null; current: boolean }>;
  phoneTabs: View[];
  more: View[];
  tabsHidden: boolean;
}

export function frameModel(f: FrameFacts): FrameModel {
  // Only Home counts (the answers owed); the Inbox carries no count, since mail never needs an answer.
  const badge = (view: View): number | null => (view === 'home' && f.owed > 0 ? f.owed : null);
  return {
    cash: dollars(f.cash),
    prestige: prestigeText(f.prestige),
    countdown: f.countdown,
    tabs: TABS.map((t) => ({ ...t, badge: badge(t.view), current: t.view === f.view })),
    phoneTabs: [...PHONE_TABS],
    more: [...MORE],
    tabsHidden: f.results || f.review,
  };
}

export type BigState = 'office-first' | 'call' | 'building' | 'locked' | 'mine' | 'booker';
export type Tile =
  | { kind: 'star'; id: string; name: string; power: string }
  | { kind: 'letter'; from: string; heading: string }
  | { kind: 'feud'; aId: string; bId: string; aName: string; bName: string; heat: HeatShown; hottest: boolean }
  | { kind: 'gate'; head: string; figure: string; weeks: readonly number[] }
  /** `where`: the line is the next big show's night and town, which the top bar shows on a wide screen. */
  | { kind: 'date'; label: string; weeks: number; line: string | null; where: boolean; opens: 'headliner' | 'goals' }
  | { kind: 'goal'; line: string }
  | { kind: 'courier' };
export interface Chip { key: 'heat' | 'price' | 'house' | 'take' | 'seats' | 'sellout' | 'crowd'; label: string; value: string; /** The forecast's missing towns, said under the chips (audit A02). */ gap?: string }
export interface HubModel {
  /** `end`: "<booker> ends the feud tonight" while the call is open on a feud's planned end (spec §2), else null. */
  /** `night` leads with whose pair it is ("Stan's pick · Mon–Fri · 5 towns", copy pass release 1). */
  big: { state: BigState; night: string | null; line: string | null; pair: readonly [Fighter, Fighter] | null; chips: Chip[]; end: string | null };
  tiles: Tile[];
  empty: string | null;
}

function bigState(f: HubFacts): BigState {
  if (f.step === 'renewal' || f.step === 'recovery' || f.step === 'owner') return 'office-first';
  if (f.call === 'booker') return 'booker';
  if (f.call === 'called') return 'locked';
  if (f.call === 'mine') return 'mine';
  return f.call === 'building' || f.started ? 'building' : 'call';
}

/** The booker's short name, the first word of his full name ("Stan Colter" → "Stan"). */
export const bookerShort = (name: string): string => name.trim().split(/\s+/)[0] ?? name;

/** The road's days from its first loop night to its last (audit A01): "Mon–Fri", "Tue–Fri", one day alone, or "". */
export function loopSpan(days: readonly string[]): string {
  if (!days.length) return '';
  return days.length === 1 ? days[0]! : `${days[0]}–${days.at(-1)}`;
}

/** The road turn's caption (Ringside A06): "On the road · Week 3 · Tue–Fri · 4 towns", each part only when there is one. */
export function roadLine(weekOfYear: number, days: readonly string[], towns: number): string {
  const span = loopSpan(days);
  return `On the road · Week ${weekOfYear}${span ? ` · ${span}` : ''}${towns > 0 ? ` · ${towns} town${towns === 1 ? '' : 's'}` : ''}`;
}

/** The hottest of the running feuds, for every page that names one (I488): the unrounded heat, and the first of a tie. */
export function hottestFeud<T extends { heat: number | null }>(live: readonly T[]): T | null {
  return live.reduce<T | null>((best, x) => (x.heat !== null && (!best || x.heat > best.heat!) ? x : best), null);
}
/**
 * The feud on Home's tile: the hottest the face-off isn't already showing (copy pass release 1). It's called the hottest
 * only when Feuds calls it that and the face-off isn't level with it (I488). One on hold shows when nothing else does.
 */
export function tileFeud<T extends { a: string; b: string; heat: number | null }>(live: readonly T[], pair: readonly [string, string] | null, held: readonly T[] = []): { feud: T; hottest: boolean } | null {
  const shown = (x: T) => !!pair && ((x.a === pair[0] && x.b === pair[1]) || (x.a === pair[1] && x.b === pair[0]));
  const feud = hottestFeud(live.filter((x) => !shown(x))) ?? hottestFeud(held.filter((x) => !shown(x)));
  if (!feud) return null;
  return { feud, hottest: feud === hottestFeud(live) && !live.some((x) => shown(x) && x.heat === feud.heat) };
}

/** The big panel's night line (spec §2, B4): the Saturday's or the Classic's date, town and seats; the loop's days and towns. */
function nightLine(n: NightFacts | null): string | null {
  if (!n) return null;
  if (n.kind === 'loop') return [n.days, `${n.towns} town${n.towns === 1 ? '' : 's'}`].filter((x) => x).join(' · ');
  return [n.label, n.date, n.town, n.seats ? `${n.seats.toLocaleString('en-US')} seats` : null].filter((x) => x).join(' · ');
}

/** What the big panel says under the face-off, by state (B4); null where its buttons say it. */
function bigLine(f: HubFacts, state: BigState): string | null {
  switch (state) {
    case 'office-first': return f.owedTitle ? `First: ${f.owedTitle}` : null;
    case 'building': return null;
    case 'mine': return 'Your card';
    case 'booker': return `${f.bookerName}'s card`;
    case 'locked': {
      const c = f.called;
      if (!c) return 'Your call';
      if (!c.winner) return `Your call: ${c.a} and ${c.b} ${c.finish}`;
      return `Your call: ${c.winner} over ${c.winner === c.a ? c.b : c.a} ${c.finish}`;
    }
    default: return null;
  }
}

/** The face-off's label (copy audit §1, Version 231: Home pictured the booker's pair over a draft in the editor). */
function pairLabelOf(f: HubFacts): string | null {
  switch (f.pairBy) {
    case 'booker': return `${bookerShort(f.bookerName)}'s pick`;
    case 'editing': return 'Editing';
    case 'locked': return 'Locked';
    default: return null;
  }
}

const COUNT = ['No', 'One', 'Two', 'Three'];
/** The big date's state (B3): the headliner chosen, or the feuds on the shortlist that could carry it. */
function dateLine(d: NonNullable<HubFacts['date']>): string | null {
  if (!d.classic) return d.where;
  // The 0.66.0 playtest (proposal A): "Headliner chosen" stood over a plan whose wrestler had left. Stopgap: proposal B's
  // plan check replaces this.
  if (d.headliner && d.headlinerOut) return `${d.headlinerOut}. Find a new headliner.`;
  if (d.headliner) return 'Headliner chosen.';
  return d.carry > 0 ? `No headliner yet. ${COUNT[d.carry] ?? d.carry} feud${d.carry === 1 ? '' : 's'} could carry it.` : 'No headliner yet.';
}

/**
 * Home's two lists (audit pass 3): the step that holds up the week is the big panel's (Your decision), any other answer
 * owed sits under it, and everything else is Other business. No call is in two places. The owed rows read "Also needs
 * your answer" under a decision, and "Needs your answer" under a panel that holds none (the card called).
 */
export function homeLists(calls: readonly Call[], state: BigState): { decision: Call | null; alsoOwed: Call[]; business: Call[]; owedLead: 'Also needs your answer' | 'Needs your answer' } {
  const decision = state === 'office-first' ? calls.find((c) => c.stamp === 'owed' && c.kind !== 'call') ?? null
    : state === 'call' || state === 'building' ? calls.find((c) => c.stamp === 'owed' && c.kind === 'call') ?? null
    : null;
  const alsoOwed = calls.filter((c) => c !== decision && c.stamp === 'owed' && c.kind !== 'call');
  const business = calls.filter((c) => c !== decision && c.stamp !== 'owed');
  return { decision, alsoOwed, business, owedLead: decision ? 'Also needs your answer' : 'Needs your answer' };
}

/** What a call's row does, as a verb and its object (audit pass 3); a waiting call has none. */
export function callAction(c: Call): string | null {
  if (c.stamp === 'waiting') return null;
  switch (c.kind) {
    case 'renewal': return c.who ? `Answer ${c.who}` : 'Answer the renewals';
    case 'refusal': return c.who ? `Answer ${c.who}` : 'Answer the refusal';
    case 'recovery': return 'Settle the broken finish';
    case 'office': return 'Open the Office';
    case 'call': return 'Call the main event';
    case 'broadcast': return 'Pick the broadcast';
    case 'underpaid': return c.act ?? 'Offer raise';
    case 'prices': return 'Compare prices';
    case 'headliner': return c.act ?? 'Choose headliner';
    case 'plans': return 'Check your plans';
    case 'fault': return 'Fix it';
    case 'news': return c.act ?? 'Read the paper';
  }
}

export function hubModel(f: HubFacts, calls: readonly Call[]): HubModel {
  const state = bigState(f);
  const chips: Chip[] = [];
  if (state !== 'office-first') {
    // No change figure (B1): the heat as the Feuds view shows it, without last week's arrow.
    if (f.heat) chips.push({ key: 'heat', label: 'Heat', value: f.heat.text });
    if (f.price) chips.push({ key: 'price', label: 'Tickets', value: f.price });
    // A Saturday's own house and gate, and the road's crowd apart (the 0.66.0 playtest: the road's figure stood under the
    // Saturday's hall). The Classic has no house estimate, only its seats and a sellout's take; the road's figure names its
    // nights (the 0.66.0 playtest (proposal A): a five-night total read as "a night", above the Classic's 4,000 seats).
    if (f.classic) {
      chips.push({ key: 'seats', label: 'Seats', value: f.classic.seats }, { key: 'sellout', label: 'At a sellout', value: f.classic.take });
    } else {
      if (f.house) chips.push({ key: 'house', label: 'Saturday house', value: f.house });
      if (f.take) chips.push({ key: 'take', label: 'Gate', value: f.take });
    }
    if (f.road) chips.push({ key: 'crowd', ...roadChip(f.road) });
  }
  const tiles: Tile[] = [];
  if (f.star) tiles.push({ kind: 'star', id: f.star.id, name: f.star.name, power: String(Math.round(f.star.power)) });
  if (f.letter) tiles.push({ kind: 'letter', ...f.letter });
  else if (f.feud) tiles.push({ kind: 'feud', ...f.feud });
  if (f.gate) tiles.push({ kind: 'gate', head: f.gate.n <= 1 ? 'Last week\'s gate' : `Avg. weekly gate · ${f.gate.n} weeks`, figure: dollars(f.gate.lately), weeks: f.gate.weeks });
  if (f.goal) tiles.push({ kind: 'goal', line: f.goal.line });
  // The headliner row says the Classic and its weeks (copy pass release 1): no date tile repeating it.
  else if (f.date && !calls.some((c) => c.kind === 'headliner')) tiles.push({ kind: 'date', label: f.date.label, weeks: f.date.weeks, line: dateLine(f.date), where: !f.date.classic, opens: f.date.classic && (!f.date.headliner || f.date.headlinerOut) ? 'headliner' : 'goals' });
  if (f.courier) tiles.push({ kind: 'courier' });
  return {
    big: { state, night: [state === 'office-first' || !f.pair ? null : pairLabelOf(f), nightLine(f.night)].filter((x) => x).join(' · ') || null, line: bigLine(f, state), pair: state === 'office-first' ? null : f.pair, chips,
      end: f.plannedEnd && (state === 'call' || state === 'building') && f.call === 'open' ? `${f.plannedEnd.booker} ends the feud tonight` : null },
    tiles,
    empty: calls.length === 0 ? 'Nothing needs you this week. The office has it in hand.' : null,
  };
}
