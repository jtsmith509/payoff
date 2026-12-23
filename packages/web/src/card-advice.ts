/** Advice above the bouts. Callers supply the current card's public facts and bookerShort's name. */
import { cardsBefore, nightLabel } from './civil';
import { roadChip } from './crowd-scope';
import { blockedWords } from './feud-table';
import type { ScriptBeat } from './plans';
import type { Difficulty } from './save';
import { starsText } from './saturdays';

export interface Advice {
  short: string;
  why?: string;
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const says = (stan: string, words: string) => `${cap(stan)} says, “${words}”`;
const weeks = (n: number) => n === 1 ? 'week' : 'weeks';

/** used includes all drafts. A null promo cost means the game has no add/drop controls. */
export function promoTime(stan: string, t: { used: number; limit: number; mic: number; promoMinutes: number | null }): Advice & { add?: string; notes: string[] } {
  const { used, limit, mic, promoMinutes } = t;
  const over = used - limit;
  const split = `In the ring · ${used - mic} min` + (mic ? ` · On the microphone · ${mic} min` : '');
  const notes = [`${split} · ${Math.abs(over)} min ${over > 0 ? 'over' : 'to spare'}`];
  const short = `${used} of ${limit} min`;
  const add = promoMinutes === null ? undefined : `+ Add a promo · ${promoMinutes} min`;
  if (over > 0) return {
    short: `${short} · Cut ${over} min to approve`, add, notes,
    why: says(stan, add && mic ? 'Shorten a bout or drop a promo.' : 'Shorten a bout.'),
  };
  const extra = over + (promoMinutes ?? 0);
  if (extra > 0) return {
    short, add: `${add} · Would run ${extra} min over`, notes,
    why: says(stan, `Find me ${extra} minute${extra === 1 ? '' : 's'} in the bouts and I can fit it in.`),
  };
  return { short, add, notes };
}

/** Pass null without a bookable Saturday belt. */
export function titleAdvice(stan: string, title: { belt: string; champion: string | null; booked: boolean; onLine: boolean } | null): Advice | null {
  if (!title || title.onLine) return null;
  const { belt, champion, booked } = title;
  if (champion === null) return {
    short: `No title match · ${belt} stays vacant`,
    why: says(stan, 'Pick an eligible pair and mark Title. Give them a decisive finish.'),
  };
  return {
    short: `${champion} ${booked ? 'booked' : 'off the card'} · No title defense`,
    why: says(stan, booked ? 'Mark Title on the champion’s bout to put the belt up.' : `Book ${champion} and mark Title on that bout.`),
  };
}

export function blowoffAdvice(stan: string, eligibleOnClassic: boolean, hasSemi: boolean): (Advice & { notes: string[] }) | null {
  if (!eligibleOnClassic) return null;
  return {
    short: 'Blowoff · Ends the feud tonight', why: says(stan, 'Mark the feud you mean to end tonight.'),
    notes: hasSemi ? ['The main event and the semi-final share the night’s focus.'] : [],
  };
}

type Refusal =
  | { reason: 'asked_before' | 'not_last_date' }
  | { reason: 'never_met'; local: string }
  | { reason: 'drew_poorly'; house: number; required: number }
  | { reason: 'poor_match'; stars: number; required: number };

interface Visitor {
  /** bookingTerms with the accepted counter, and one live reply (including this week's Office). */
  terms: string;
  reply?: { agreed: true; fee: string; local?: string; night?: string } | ({ agreed: false } & Refusal);
  /** On Three Saturdays, the champion's name and the visitor's pronouns. */
  champion?: { name: string; pronouns: { He: string } };
}

export interface CardAttraction {
  name: string;
  hook: string;
  week: number;
  from: number;
  to: number;
  span: string;
  endDate: string;
  /** Before this week, null for unlimited dates. */
  dates: { left: number; total: number } | null;
  /** Billing is per card. A date is used once across the whole week. */
  booked: boolean;
  bookedElsewhere?: boolean;
  bigWeek: boolean;
  /** The result of neededDate for this roster. */
  needed?: boolean;
  /** The rounded estimate from attractionPct. */
  lift: number;
  level: Difficulty;
  visitor?: Visitor;
  barred?: 'saturday-only' | 'loss';
}

type Urgency = 'last-date' | 'final-week' | 'save' | 'short-roster' | 'terms' | 'saturday-only' | 'loss';

/** Every applicable reason, in reading order. An empty list leaves just the ordinary tour note. */
export function attractionUrgency(t: CardAttraction): Urgency[] {
  const reasons: Urgency[] = [];
  if (t.dates?.left === 1) reasons.push('last-date');
  if (t.week === t.to) reasons.push('final-week');
  if (t.visitor) reasons.push('terms');
  else if (t.booked && !t.bigWeek && t.dates && t.dates.left < t.to - t.week + 1) {
    reasons.push(t.needed ? 'short-roster' : 'save');
  }
  if (t.barred) reasons.push(t.barred);
  return reasons;
}

function refusalReason(name: string, r: Refusal): string {
  switch (r.reason) {
    case 'asked_before': return 'The manager already turned it down.';
    case 'not_last_date': return 'The manager only considers a loss on the last date.';
    case 'never_met': return `${r.local} never faced ${name}.`;
    case 'drew_poorly': return `First meeting · ${r.house.toLocaleString('en-US')} paid. The manager wanted ${r.required.toLocaleString('en-US')}.`;
    case 'poor_match': return `First meeting · ${starsText(r.stars)}. The manager wanted ${starsText(r.required)}.`;
  }
}

function visitorFinish(stan: string, name: string, reply: Visitor['reply']): Advice {
  if (!reply) return {
    short: `${name} · Win, draw or DQ only`,
    why: says(stan, 'For a clean or dirty loss we need the manager’s word.'),
  };
  if (!reply.agreed) return {
    short: `Manager refused · ${name} must win, draw or finish by DQ`,
    why: `${refusalReason(name, reply)} ${says(stan, 'I’d change the finish.')}`,
  };
  const agreed = reply.local && reply.night ? `${reply.night} · ${reply.local} can beat ${name}` : `${name} · Loss agreed tonight`;
  return { short: `${agreed} · Extra ${reply.fee}`, why: says(stan, 'I’d put that one on top.') };
}

/** Pass null if no attraction is open. The tour window belongs in the notes once, even on a last date. */
export function attractionAdvice(stan: string, t: CardAttraction | null): { inView: Advice[]; notes: string[] } {
  const inView: Advice[] = [], notes: string[] = [];
  if (!t) return { inView, notes };
  const { name, dates, booked, visitor } = t;
  const idle = !booked && !t.bookedElsewhere;
  for (const reason of attractionUrgency(t)) {
    switch (reason) {
      case 'last-date':
        inView.push({ short: `${name} · ${idle ? 'One date left' : 'Last date'}` });
        break;
      case 'final-week':
        inView.push({ short: `${name} · Tour ends ${t.endDate}`, why: idle ? says(stan, `This is our last chance to book ${name}.`) : undefined });
        break;
      case 'save':
        inView.push({ short: `${name} · Uses a date · ${stan} would wait`, why: says(stan, `We’ve fewer dates than weeks left. I’d save ${name} for a big show.`) });
        break;
      case 'short-roster':
        inView.push({ short: `Short roster · ${name} needed to fill the card`, why: says(stan, `I’d save the date if I could. Take ${name} out and I’m a bout short.`) });
        break;
      case 'terms':
        inView.push({ short: `${name} · ${visitor!.terms} · No title match for ${name}` }, visitorFinish(stan, name, visitor!.reply));
        break;
      case 'saturday-only':
        inView.push({ short: `${name} · Saturday only · Change the loop` });
        break;
      case 'loss':
        inView.push({ short: `Loss barred · Book ${name} to win, draw or finish by DQ` });
        break;
    }
  }
  if (booked) {
    notes.push(`${visitor ? 'In person' : 'Special attraction'} · ${name}, ${t.hook}`);
    notes.push(t.level === 'hard' ? 'On the poster · The house should rise where there’s room'
      : `On the poster · About +${t.lift}% on the house where there’s room`);
  } else notes.push(`Special attraction · ${name} is off this card`);
  const window = t.from === t.to ? `Week ${t.from}` : `Weeks ${t.from}–${t.to}`;
  notes.push(`${window} · ${t.span}` + (dates ? ` · ${dates.left} of ${dates.total} date${dates.total === 1 ? '' : 's'} left` : ''));
  if (booked && dates && !visitor) notes.push('This week uses one date.');
  if (idle && t.week !== t.to && !visitor) notes.push(says(stan, 'I’m saving those dates for the big shows.'));
  if (visitor?.champion) {
    const { He } = visitor.champion.pronouns;
    notes.push(`${visitor.champion.name}: “${He} can have the Saturdays. ${He} ${He === 'They' ? 'don’t' : 'doesn’t'} get near the belt.”`);
  }
  return { inView, notes };
}

type Blocker = readonly [who: string, rival: string];
type DatedWeek = { week: number; label: string };
export type Headliner =
  | { kind: 'open'; event: string; night: string }
  | { kind: 'running'; pair: string; classic: string; now: number; end: number }
  | { kind: 'new'; pair: string; classic: string; now: number; start: DatedWeek; lastStart: DatedWeek; blockers?: readonly Blocker[] };

/** Use the first actual candidate. The best start for heat and the last possible start can differ. */
export function headlinerAdvice(stan: string, h: Headliner): Advice & { action: string; deadline?: string; blocked?: Advice } {
  const action = 'Choose a headliner';
  if (h.kind === 'open') return { short: `${h.event} · ${h.night}`, why: 'The Office follows the feud week by week.', action };
  const { pair, classic, now } = h;
  if (h.kind === 'running') {
    const left = h.end - now;
    return {
      short: `${cap(classic)} · ${nightLabel(h.end, 'Sat')} · ${cardsBefore(left)}`, action,
      why: says(stan, `The feud’s already running. I’d keep ${pair} together for ${classic}.`),
    };
  }
  const { start, lastStart, blockers } = h;
  const when = start.week === now ? 'this week' : start.week === now + 1 ? 'next week' : `in ${start.label}`;
  const cutoff = `Last start · ${lastStart.label}`;
  const why = says(stan, `Work them together every week from then and I reckon they’ll bring the most heat into ${classic}.`);
  return {
    short: `${cap(stan)} would start ${pair} ${when} for ${classic}.`, action,
    why: lastStart.week > now ? `${why} ${cutoff}` : why,
    deadline: lastStart.week === now ? cutoff : undefined,
    blocked: blockers?.length ? planClash(stan, { kind: 'blocked', pair, blockers }) : undefined,
  };
}

interface HouseRange { low: number; mid: number; high: number }

/** The same tolerance as the booker's qualitative call. Touching ranges have no clear favourite. */
export function compareHouses(mine: HouseRange, base: HouseRange): 'close' | 'overlap' | 'higher' | 'lower' {
  if (Math.abs(mine.mid - base.mid) < 0.03 * Math.max(1, base.mid)) return 'close';
  if (mine.low > base.high) return 'higher';
  if (mine.high < base.low) return 'lower';
  return 'overlap';
}

/** The page's cardCrowdRange (Easy's easyBand or Normal's Office range). Only pass a comparison when
 * shownCrowd says the cards differ, with crowdRange(base) and the rounded midpoint change for those towns. */
export type HouseForecast =
  | { level: 'easy' | 'standard'; lo: number; hi: number; nights: number; towns?: number; missing?: readonly string[];
      edited: boolean; comparison?: { base: string; pct: number } }
  | { level: 'hard'; edited: boolean; draw: 'same' | 'bigger' | 'smaller' };

/** Null for Saturday or an unavailable forecast. */
export function houseForecast(stan: string, f: HouseForecast | null): (Advice & { gap?: string; notes: string[] }) | null {
  if (!f) return null;
  if (f.level === 'hard') {
    if (!f.edited) return null;
    const words = f.draw === 'same' ? 'About the same draw as' : `A ${f.draw} draw than`;
    return { short: `Office forecast · ${words} ${stan}’s card`, notes: [] };
  }
  const { label, value, gap } = roadChip({ kind: 'range', ...f });
  const notes = ['Based on recent weeks’ cards.'];
  if (f.edited && f.comparison) {
    const { base, pct } = f.comparison;
    const diff = pct === 0 ? 'about the same' : `${pct < 0 ? '−' : '+'}${Math.abs(pct)}%`;
    notes.unshift(`${cap(stan)}’s card · ${base} paid · Your card · ${diff}`);
  } else if (f.edited) notes.push(`Same draw as ${stan}’s card.`);
  return { short: `${label} · ${value}`, gap, notes };
}

/** Facts from the existing plan and script checks, after the commitment and its date. Fixes stay with the caller. */
export type PlanClash =
  | { kind: 'unavailable'; name: string; reason: string; departed?: boolean }
  | { kind: 'below-main' | 'layout-gone' | 'no-show' }
  | { kind: 'early'; show: string }
  | { kind: 'idle'; feudRules: boolean }
  | { kind: 'last-start'; min: number; show: string; headliner?: boolean }
  | { kind: 'too-late'; left: number; min: number; night: string; headliner?: boolean }
  | { kind: 'due'; booked: boolean }
  | { kind: 'protected'; name: string; opponents: readonly string[]; bothCards?: boolean; bothProtected?: boolean }
  | { kind: 'clean-win'; name: string; booked: boolean }
  | { kind: 'too-short'; built: number; min: number }
  | { kind: 'missing-pair'; beat: string }
  | { kind: 'off-script'; winner: string; finish: ScriptBeat['finish']; canReplan?: boolean }
  | { kind: 'blocked'; pair: string; blockers: readonly Blocker[] }
  | { kind: 'dates-clash'; pair: string };

export function planClash(stan: string, c: PlanClash): Advice {
  const advice = (short: string, words: string): Advice => ({ short, why: says(stan, words) });
  switch (c.kind) {
    case 'unavailable': return advice(
      `${c.name} ${c.reason} · ${c.departed ? 'Plan can’t be kept' : 'Pair unavailable'}`,
      c.departed ? 'I’d make another plan.' : 'I can’t book them together this week.',
    );
    case 'below-main': return advice('Blowoff below the main event', 'You wanted this one on top. Swap the two bouts.');
    case 'early': return advice('Early blowoff · Feud ends this week', `I’d keep them going and save the blowoff for ${c.show}.`);
    case 'idle': return advice(`No bout or promo · Feud ${c.feudRules ? 'at risk' : 'ends'}`, 'Give them a bout or let one cut a promo on the other.');
    case 'last-start': return advice(
      `Last start this week · ${c.headliner ? 'Headliner' : 'Blowoff'} at risk`,
      `I need ${c.min} full ${weeks(c.min)} before ${c.show}. We can’t miss this one.`,
    );
    case 'too-late': return {
      short: `Too late · No blowoff by ${c.night}`,
      why: `${c.left} of ${c.min} ${weeks(c.min)} available. ` + says(stan, c.headliner ? 'I’d choose another headliner.' : 'I’d move the blowoff to a later show.'),
    };
    case 'due': return c.booked
      ? { short: 'Booked · Blowoff missing', why: 'This sets a clean finish and ends the feud.' }
      : advice('Blowoff due tonight · Missing', 'Check Feuds first. If they’re ready, put them on Saturday’s card and mark Blowoff.');
    case 'protected': return advice(
      `${c.bothProtected ? 'Both protected' : 'Protected'} · ${c.name} loses to ${c.opponents.join(' and ')}${c.bothCards ? ' on both cards' : ''}`,
      c.bothProtected ? 'Switch the winner and you break the other plan. I’d change the pairing.' : `You promised ${c.name} wouldn’t lose. I’d change the winner.`,
    );
    case 'clean-win': return advice(c.booked ? `No clean win for ${c.name}` : `Clean win due · ${c.name} off the card`, 'It has to be clean tonight.');
    case 'too-short': return advice(`${c.built} of ${c.min} ${weeks(c.min)} · Blowoff blocked`, 'We’re short of time. Move it to a later show or run this week without it.');
    case 'missing-pair': return {
      short: 'Pair missing · Off script', why: `This week’s script · ${c.beat}. ${says(stan, 'Put the pair on the card first.')}`,
    };
    case 'off-script': {
      const result = c.finish === 'draw' ? 'Draw' : c.finish === 'dq' ? `${c.winner}’s win by DQ` : `${c.winner}’s ${c.finish} win`;
      return advice(`Off script · ${result} due`,
        'I can put the planned finish back.' + (c.canReplan ? ' Or keep this result and I’ll lay out the rest again.' : ''));
    }
    case 'blocked': {
      const { why } = blockedWords(c.blockers.map(([who, b]) => ({ who, a: who, b })), name => name);
      return advice(`${why} · Can’t start ${c.pair}`, c.blockers.length > 1 ? 'Both feuds have to end first.' : 'End that feud first.');
    }
    case 'layout-gone': return { short: 'Layout gone · Can’t reschedule' };
    case 'no-show': return { short: 'No later show in time' };
    case 'dates-clash': return advice(`${c.pair} booked · Dates clash`, 'Move the other feud or take it off first.');
  }
}
