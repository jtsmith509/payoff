/**
 * Three Saturdays at the Office (D192): the owner's word on the visiting star, from the page's draft to the engine's
 * ask, and the lines that say his terms and his manager's answer. Pure, so it can be tested on its own.
 */
import { attractionDatesLeft, attractionFee, calendarWeek, managerAnswer, type Attraction, type AttractionDeal, type ManagerAnswer, type VisitorAsk } from '@payoff/engine';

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

/** His terms in one line: "$1,000 a date, plus 15% of each gate over $7,000". */
export const termsText = (d: AttractionDeal): string => `${dollars(d.guarantee)} a date, plus ${Math.round(d.share * 100)}% of each gate over ${dollars(d.over)}`;

/** What a gate pays him under these terms. */
export const feeFor = (d: AttractionDeal, gate: number): number => attractionFee(d, gate as never);

/** What his manager reads, in his words: the bars a local's first match with his man has to have cleared. */
export const managerTerms = (m: NonNullable<Attraction['manager']>): string =>
  `He puts a local over once, on the last date, for ${dollars(m.fee)} on top of the terms: a man whose first match with him drew ${n(m.house)} and rated ${m.stars}★ or better.`;

/** The manager's answer, worked out from the record he reads (the same rule the engine applies). */
export function answerFor(a: Attraction, local: string, now: number): ManagerAnswer | null {
  if (!a.manager) return null;
  const first = (a.met ?? []).find((m) => m.id === local) ?? null;
  return managerAnswer({ datesLeft: attractionDatesLeft(a, now) ?? Infinity, askedBefore: !!a.lossAsked, first }, a.manager);
}

/** Why the manager said no, in a sentence. */
export function refusalWords(r: Exclude<ManagerAnswer, { agreed: true }>['reason'], a: Attraction, local: string, name: (id: string) => string): string {
  const first = (a.met ?? []).find((m) => m.id === local);
  const m = a.manager!;
  switch (r) {
    case 'asked_before': return 'He was asked once already, and that was his answer.';
    case 'not_last_date': return 'He only talks about it on the last date.';
    case 'never_met': return `${name(local)} never faced his man.`;
    case 'drew_poorly': return `${name(local)}'s first match with his man drew ${n(first?.house ?? 0)}; he wanted ${n(m.house)}.`;
    case 'poor_match': return `${name(local)}'s first match with his man rated ${starsText(first?.stars ?? 0)}; he wanted ${starsText(m.stars)}.`;
  }
}

/** The owner's word on him, as the week's results tell it (the 'visitor' event). */
export function visitorEventLine(p: { wrestlerId?: string; towns?: readonly Sat[]; counter?: boolean; deal?: AttractionDeal; local?: string; agreed?: boolean; fee?: number; reason?: string }, name: (id: string) => string, town: (i: number) => string): string {
  const who = name(p.wrestlerId ?? '');
  const out: string[] = [];
  for (const t of p.towns ?? []) out.push(`Week ${calendarWeek(t.week).weekOfYear}'s Saturday moved to ${town(t.townIndex)}.`);
  if (p.counter && p.deal) out.push(`The office took ${who}'s counteroffer: ${termsText(p.deal)}.`);
  if (p.local !== undefined) out.push(p.agreed ? `${who}'s manager agreed to put ${name(p.local)} over, for ${dollars(p.fee ?? 0)}.` : `${who}'s manager wouldn't put ${name(p.local)} over.`);
  return out.join(' ');
}

/** His date, as the week's results tell it: the house, the gate, his cut and what the office kept. */
export const visitorDateLine = (who: string, d: { townName: string; attendance: number; gate: number; fee: number; net: number }): string =>
  `${who} in ${d.townName}: ${n(d.attendance)} paid ${dollars(d.gate)}; his cut ${dollars(d.fee)}, and the office netted ${d.net < 0 ? '−' : ''}${dollars(Math.abs(d.net))} on the night.`;
