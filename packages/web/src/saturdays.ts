/**
 * Three Saturdays at the Office (D192): the owner's word on the visiting star, from the page's draft to the engine's
 * ask, and the lines that say his terms and his manager's answer. Pure, so it can be tested on its own.
 */
import { attractionDatesLeft, attractionFee, calendarWeek, lossAgreedFor, managerAnswer, managerProblems, type Attraction, type AttractionDeal, type ManagerAnswer, type VisitorAsk } from '@payoff/engine';
import { goalMoney } from './story-goals';

/** The Office's draft of the owner's word: a town per Saturday moved (week → town index), the counter, a loss asked. */
export interface VisitorDraft { towns?: Record<string, number>; counter?: boolean; loss?: string }

interface Sat { readonly week: number; readonly townIndex: number }

const dollars = (cents: number) => `$${Math.round(cents / 100).toLocaleString('en-US')}`;
const n = (x: number) => x.toLocaleString('en-US');
/** A match's stars as the office writes them: two places at most (1.7★, 1.52★). */
export const starsText = (x: number): string => `${Math.round(x * 100) / 100}★`;

/** The Saturdays after this week whose town can still be moved: his later dates and the Saturday after he leaves. */
export const movableSaturdays = (saturdays: readonly Sat[] | undefined, now: number): Sat[] => (saturdays ?? []).filter((s) => s.week > now);

/** Whether his manager's counteroffer can still be taken: offered, not taken, and before his first date. */
export const counterOpen = (a: Attraction | undefined): boolean => !!a?.counter && !a.countered && !(a.worked ?? []).length;

/** Whether a loss can be asked for this week: his last date, and not asked before. */
export const lossOpen = (a: Attraction | undefined, now: number): boolean =>
  !!a?.deal && !!a.manager && !a.lossAsked && now >= a.from && now <= a.to && attractionDatesLeft(a, now) === 1;

/** The locals the manager would hear about: those who faced him, still on the roster. */
export const facedHim = (a: Attraction | undefined, onRoster: (id: string) => boolean) => (a?.met ?? []).filter((m) => onRoster(m.id));

/** The engine's ask from the Office's draft, or null when the draft changes nothing this week. */
export function visitorAskOf(id: string, d: VisitorDraft | undefined, a: Attraction | undefined, saturdays: readonly Sat[] | undefined, now: number): VisitorAsk | null {
  if (!d) return null;
  const towns = movableSaturdays(saturdays, now)
    .filter((s) => d.towns?.[s.week] !== undefined && d.towns[s.week] !== s.townIndex)
    .map((s) => ({ week: s.week, townIndex: d.towns![s.week]! }));
  const counter = !!d.counter && counterOpen(a);
  const loss = d.loss && lossOpen(a, now) ? d.loss : null;
  if (!towns.length && !counter && !loss) return null;
  return { id, ...(towns.length ? { towns } : {}), ...(counter ? { counter: true as const } : {}), ...(loss ? { loss: { local: loss } } : {}) };
}

/** The Office's draft from an ask already made, so Change reopens it as it was set. */
export const visitorDraftOf = (ask: VisitorAsk): VisitorDraft => ({
  ...(ask.towns?.length ? { towns: Object.fromEntries(ask.towns.map((t) => [String(t.week), t.townIndex])) } : {}),
  ...(ask.counter ? { counter: true } : {}), ...(ask.loss ? { loss: ask.loss.local } : {}),
});

export const termsText = (d: AttractionDeal, counter = false): string =>
  `${dollars(d.guarantee)} a date plus ${Math.round(d.share * 100)}%${counter ? '' : ' of each gate'} above ${dollars(d.over)}`;

/** The Cards see the Office's answer before the world records it, including on the first date itself. */
export function bookingTerms(a: Attraction, takeCounter: boolean): string {
  const changed = takeCounter && counterOpen(a);
  return termsText(changed ? a.counter! : a.deal!, changed || a.countered);
}

/** What a gate pays him under these terms. */
export const feeFor = (d: AttractionDeal, gate: number): number => attractionFee(d, gate as never);

/** What his manager reads, in his words: the bars a local's first match with his man has to have cleared. */
export const managerTerms = (m: NonNullable<Attraction['manager']>): string =>
  `The manager has the star put a local over once, on the last date, for ${dollars(m.fee)} on top of the terms: a local whose first match with the star drew ${n(m.house)} and rated ${m.stars}★ or better.`;

/** The manager's answer, worked out from the record he reads (the same rule the engine applies). */
export function answerFor(a: Attraction, local: string, now: number): ManagerAnswer | null {
  if (!a.manager) return null;
  const first = (a.met ?? []).find((m) => m.id === local) ?? null;
  return managerAnswer({ datesLeft: attractionDatesLeft(a, now) ?? Infinity, askedBefore: !!a.lossAsked, first }, a.manager);
}

/**
 * What his manager won't allow on this week's cards, read before the week runs (D192): the engine's own rule, with a
 * loss his manager agreed at this week's Office counted. The committed world gets that answer only when the week runs;
 * the cards decision's view, the engine's after the Office's word, already says it (`lossAgreed`), so it is read there
 * (check 129: an agreed loss was refused on the card and the week could not run).
 */
export function cardManagerProblems(cards: Parameters<typeof managerProblems>[0], attraction: (id: string) => Attraction | undefined,
  view: { readonly roster: readonly { readonly id: string; readonly attraction?: { readonly lossAgreed?: true } | null }[] }, week: number, bigWeek: boolean,
  name?: (id: string) => string): string[] {
  const agreed = (id: string) => view.roster.some((r) => r.id === id && r.attraction?.lossAgreed === true);
  const at = (id: string): Attraction | undefined => {
    const a = attraction(id);
    return a?.manager && !lossAgreedFor(a, week) && agreed(id) ? { ...a, lossAgreed: { week, fee: a.manager.fee } } : a;
  };
  return managerProblems(cards, at, week, bigWeek, name);
}

/** Why the manager said no, in a sentence. */
export function refusalWords(r: Exclude<ManagerAnswer, { agreed: true }>['reason'], a: Attraction, local: string, name: (id: string) => string): string {
  const first = (a.met ?? []).find((m) => m.id === local);
  const m = a.manager!;
  switch (r) {
    case 'asked_before': return 'The manager was asked once already, and that was the answer.';
    case 'not_last_date': return 'The manager only talks about it on the last date.';
    case 'never_met': return `${name(local)} never faced the star.`;
    case 'drew_poorly': return `${name(local)}'s first match with the star drew ${n(first?.house ?? 0)}; the manager wanted ${n(m.house)}.`;
    case 'poor_match': return `${name(local)}'s first match with the star rated ${starsText(first?.stars ?? 0)}; the manager wanted ${starsText(m.stars)}.`;
  }
}

/** The owner's word on him, as the week's results tell it (the 'visitor' event). */
export function visitorEventLine(p: { wrestlerId?: string; towns?: readonly Sat[]; counter?: boolean; deal?: AttractionDeal; local?: string; agreed?: boolean; fee?: number; reason?: string }, name: (id: string) => string, town: (i: number) => string): string {
  const who = name(p.wrestlerId ?? '');
  const out: string[] = [];
  for (const t of p.towns ?? []) out.push(`Week ${calendarWeek(t.week).weekOfYear}'s Saturday moved to ${town(t.townIndex)}.`);
  if (p.counter && p.deal) out.push(`The office took ${who}'s counteroffer: ${termsText(p.deal, true)}.`);
  if (p.local !== undefined) out.push(p.agreed ? `${who}'s manager agreed to put ${name(p.local)} over, for ${dollars(p.fee ?? 0)}.` : `${who}'s manager wouldn't put ${name(p.local)} over.`);
  return out.join(' ');
}

/** His date, as the week's results tell it: the house, the gate, his cut and what the office kept before production and
 * travel (the measure of the money ending; the night's own result takes them too, so the line says where it stops). */
export const visitorDateLine = (who: string, d: { townName: string; attendance: number; gate: number; fee: number; net: number }, his: string): string =>
  `${who} in ${d.townName}: ${n(d.attendance)} paid ${dollars(d.gate)}; ${his} cut ${dollars(d.fee)}, and the office kept ${d.net < 0 ? '−' : ''}${dollars(Math.abs(d.net))} before production and travel.`;

/** Rank raw gains, breaking ties by wrestler ID as the final Saturday does. */
export function leadingLocal(ids: readonly string[], gain: (id: string) => number): { id: string; gain: number } | undefined {
  return ids.map((id) => ({ id, gain: gain(id) })).sort((a, b) => b.gain - a.gain || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))[0];
}

/** Keep whole signed points except when rounding would turn a miss into a qualifying gain. */
export function gainWords(gain: number, target?: number): string {
  const whole = Math.round(gain);
  if (target !== undefined && gain < target && whole >= target) {
    const tenth = Math.round(gain * 10) / 10;
    return tenth < target ? `+${tenth}` : `under +${target}`;
  }
  return `${whole < 0 ? '−' : '+'}${Math.abs(whole)}`;
}

export const tourSurplus = (net: number, without: number): string => `${net < without ? '' : '+'}${goalMoney(net - without)}`;

/** One line of the accountant's settlement: money in is positive, money out negative. */
export interface SettlementRow { readonly key: string; readonly label: string; readonly cents: number }

/**
 * The accountant's settlement of one of his dates (D192 paper): the gate and concessions in; the boys' payoff, the
 * hall, his guarantee, his share over the line and any fee for the finish out; what the office kept. The same sum the
 * engine nets in `visitorDates`.
 */
export function settlementRows(show: { gate: number; concessions: number; payoffPool: number; rent: number }, deal: AttractionDeal, lossFee: number, who: string, his: string): SettlementRow[] {
  const share = feeFor(deal, show.gate) - deal.guarantee || 0;
  const over = Math.max(0, show.gate - deal.over);
  const rows: SettlementRow[] = [
    { key: 'gate', label: 'Gate', cents: show.gate },
    { key: 'concessions', label: 'Concessions', cents: show.concessions },
    { key: 'payoff', label: 'The boys\' payoff', cents: -show.payoffPool },
    { key: 'rent', label: 'Rent of the hall', cents: -show.rent },
    { key: 'guarantee', label: `${who}'s guarantee`, cents: -deal.guarantee },
    { key: 'share', label: over > 0 ? `${who}'s share: ${Math.round(deal.share * 100)}% of ${dollars(over)} over ${dollars(deal.over)}` : `${who}'s share: the gate didn't pass ${dollars(deal.over)}`, cents: share ? -share : 0 },
  ];
  if (lossFee > 0) rows.push({ key: 'loss', label: `${his[0]!.toUpperCase()}${his.slice(1)} manager's fee for the finish`, cents: -lossFee });
  rows.push({ key: 'net', label: 'The office kept, before production and travel', cents: rows.reduce((s, r) => s + r.cents, 0) });
  return rows;
}

const ORDINAL = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth'];
const COUNT = ['no', 'one', 'two', 'three', 'four', 'five', 'six'];
/** The Courier on one of his dates: "Jack Vane drew 4,000 to Port Quinlan, the second of three Saturdays on the tour." */
export const courierVisitorLine = (who: string, k: number, of: number, town: string, attendance: number): string =>
  `${who} drew ${n(attendance)} to ${town}, the ${ORDINAL[k] ?? `${k + 1}th`} of ${COUNT[of] ?? of} Saturdays on the tour.`;
/** The Courier on the first Saturday after he left: the house without him, against his average. */
export const courierAfterLine = (who: string, town: string, attendance: number, withHim: number): string =>
  `The first house without ${who}: ${n(attendance)} in ${town}, against ${n(withHim)} a Saturday during the tour.`;

/** Both money and the takeover price are in cents. Older saves can lack the original ticket price. */
export interface SatEndingFacts { money: number; hall: string; without3: number | undefined; originalPrice: number | undefined; starGain: number; starHouse: number; town: string; townHouse: number }
const originalHouses = (f: SatEndingFacts): string => f.without3 === undefined ? ''
  : ` Three full houses${f.originalPrice ? ` at $${(f.originalPrice / 100).toFixed(2)}` : ''} net ${goalMoney(f.without3)}.`;
/** The three endings, written once for the opening and for Goals (TEXT-PLAN §1): title, then the condition. */
export const satEndings = (f: SatEndingFacts): Array<{ id: 'money' | 'star' | 'town'; title: string; text: string }> => [
  { id: 'money', title: 'The money', text: `After the visitor’s cut, beat three full ${f.hall} houses at the original price by at least ${goalMoney(f.money)}.${originalHouses(f)}` },
  { id: 'star', title: 'A local star', text: `Have a local who faced the visitor gain at least ${f.starGain} Drawing Power since takeover and headline the return before ${n(f.starHouse)} or more.` },
  { id: 'town', title: f.town, text: `Run one of the visitor’s dates in ${f.town} and draw at least ${n(f.townHouse)} there on the return.` },
];

/**
 * The booker at the opening (TEXT-PLAN §1): on Easy, while the star plan is the one the Office shows, its hedge (D202);
 * otherwise judgment, not a plan. None without a prospect.
 */
export function satBookerLine(o: { easy: boolean; prospect: string | null; hedgeTown: string | null }): string | null {
  if (!o.prospect) return null;
  if (o.easy && o.hedgeTown) return `Put ${o.prospect} across from the star, and send the second date to ${o.hedgeTown}: if the manager won't put ${o.prospect} over, we can still make a Saturday there.`;
  return `Put ${o.prospect} across from the star. Whoever shares that poster comes out bigger for it.`;
}

/** The Office's booking slip (TEXT-PLAN §2): the live issue's action and its deadline, or none after his last date. */
export function satSlip(o: { now: number; dates: readonly [number, number, number]; counterOpen: boolean; townsMovable: boolean; lossOpen: boolean; words: (wk: number) => string }): { action: 'Review terms' | 'Review the dates'; when: string } | null {
  const [first] = o.dates;
  if (o.now < first) {
    if (o.counterOpen) return { action: 'Review terms', when: `Counter closes Sat. ${o.words(first)}` };
    return o.townsMovable ? { action: 'Review the dates', when: `Towns set by Sat. ${o.words(first)}` } : null;
  }
  if (o.dates.includes(o.now)) return { action: 'Review the dates', when: o.lossOpen ? 'The manager hears a loss ask this week' : `The star works Sat. ${o.words(o.now)}` };
  return null;
}

type SatEndingId = 'money' | 'star' | 'town';
const SAT_ENDING_IDS: SatEndingId[] = ['money', 'star', 'town'];
/**
 * Which ending the call's goal line names (BACKLOG 95): the pinned route while it's open, at any level; on Easy the
 * recommended route, then the first open one; else every ending still open (`open` null: not known, on Hard).
 */
export function satGoalPick(o: { easy: boolean; chosen: SatEndingId | null; recommended: SatEndingId | null; open: Record<SatEndingId, boolean> | null }): { one: SatEndingId } | { all: SatEndingId[] } {
  const live = o.open ? SAT_ENDING_IDS.filter((id) => o.open![id]) : SAT_ENDING_IDS;
  if (o.chosen && live.includes(o.chosen)) return { one: o.chosen };
  if (live.length === 1) return { one: live[0]! };
  if (o.easy && live.length) return { one: o.recommended && live.includes(o.recommended) ? o.recommended : live[0]! };
  return { all: live.length ? live : SAT_ENDING_IDS };
}
/** The endings still open, in one line. */
export const satGoalsLine = (titles: string[]): string => `Any one wins: ${titles.join(' · ')}`;
/** What a full house pays the star, at the hall of his next date (BACKLOG 95); nothing once his dates are done. */
export const fullHouseLine = (o: { left: number; hall: string; price: string; fee: string }): string =>
  o.left > 0 ? ` A full ${o.hall} house at ${o.price} pays the star ${o.fee}.` : '';
