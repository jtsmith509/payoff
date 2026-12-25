/** Private, dated correspondence. Only the facts the office can give this player go on file. */
import { attractionOpen, calendarWeek, type WrestlerState } from '@payoff/engine';
import { dateFull, dayDate, saturdayOf } from './civil';
import { shortDate } from './inbox-desk';
import { goalMoney } from './story-goals';
import type { Difficulty } from './save';
import type { Plan } from './plans';

const places = ['file', 'feud', 'books', 'card', 'goals', 'plans'] as const;
export interface ReportNote {
  title: string; text: string; to: typeof places[number];
  who?: string[]; until?: number;
}
interface Letterhead { week: number; office: string; from: string }
export interface Issue extends Letterhead {
  notes: ReportNote[];
  /** The baseline for the next report, even when nothing changed this month. */
  draw?: string; rivals?: string; balance?: number;
  alert?: string;
  closed?: boolean;
  dismissed?: boolean;
}
export interface Brief extends Letterhead {
  level: Difficulty; takeover: boolean;
  newDraw?: boolean; newFeud?: boolean;
  star?: { id: string; name: string; power: number };
  pair?: { ids: string[]; names: string[]; weeks: number; last?: string; forecast?: string };
  show?: { week: number; town: string };
  /** The last Saturday run, and its week: the note under the next show's date looks back on it (I521). */
  saturday?: { week: number; town: string; attendance: number; capacity: number; a: string; b: string; stars: number };
  cash: number; costs?: number; change?: number;
  classic?: { name?: string; needed: number; target: number; week: number; margin: string };
  objective?: string;
}
export interface Threat { key: string; who: string[]; until: number; reason: string }

export function reportPick(mail: Issue[]): Issue | undefined {
  return mail.findLast(x => x.alert && !x.closed && !x.dismissed) ?? mail.findLast(x => !x.alert) ?? mail.at(-1);
}

/** Between Play Ahead weeks the owner view isn't available yet. Use the opening roster rules. */
export function availableAtOpening(x: Pick<WrestlerState, 'status' | 'pendingDeparture' | 'pendingRetirement'
  | 'suspendedWeeksLeft' | 'awayWeeksLeft' | 'attraction'>, week: number): boolean {
  if (x.pendingDeparture || x.pendingRetirement || !attractionOpen(x.attraction, week)) return false;
  return x.status === 'active' || (x.status === 'suspended' && !x.suspendedWeeksLeft) || (x.status === 'away' && !x.awayWeeksLeft);
}

export function reportDue(mail: readonly Issue[], week: number, takeover: boolean): boolean {
  return (takeover || calendarWeek(week).weekOfMonth === 1) && !mail.some(r => !r.alert && r.week === week);
}

const bill = ({ week, from, office }: Letterhead): Letterhead => ({ week, from, office });
const date = (week: number) => dayDate(saturdayOf(week));
const prose = (...sentences: (string | undefined)[]) => sentences.filter(Boolean).join(' ');

/** The last line on the books, by level, turned over each month (I516). */
const BOOKS_WORDS: Readonly<Record<'up' | 'down', ReadonlyArray<readonly [string, string, string]>>> = {
  up: [
    ['I’d keep a week’s expenses back before adding to the payroll.', 'We have more room, but another guarantee stays on the books.', 'I’d sooner have it in the bank than in the paper.'],
    ['I’d leave it where it is until the next big Saturday is paid for.', 'That’s one good month. The hall wants its rent in the bad ones too.', 'One good month.'],
    ['I’d put it toward whoever is going on last, if anybody.', 'If you mean to spend it, spend it on the main event. That’s what they buy.', 'It’ll spend. It always does.'],
  ],
  down: [
    ['I’d check the weekly guarantees before signing anyone. We pay them even on a thin house.', 'A new name could help the gate. The guarantee comes due either way.', 'The guarantees come due whatever the house.'],
    ['I’d look at the towns that don’t cover their rent before I looked at the price.', 'Some of those halls cost us more to open than they take. The Books will tell you which.', 'Look at which halls paid for themselves.'],
    ['I’d get our best pair in front of the biggest hall and leave the rest alone.', 'A full house in the biggest hall pays for a lot of quiet Fridays. We should see to that first.', 'Fill the big hall first.'],
  ],
};

function saturdayNote(b: Brief): string | undefined {
  const s = b.saturday;
  if (!s) return undefined;
  const paid = s.attendance.toLocaleString('en-US'), pair = s.a + ' and ' + s.b;
  const full = s.capacity > 0 && s.attendance >= s.capacity;
  const strong = s.stars >= 4;
  const advice = strong ? (full ? 'There’s a return bout worth saving for a big night.' : 'That rating belongs on the next bill.')
    : full ? 'That crowd might go for a fresh challenger.' : 'We could try another pair on top.';
  const rating = s.stars + (s.stars === 1 ? ' star' : ' stars'), day = shortDate(dateFull(saturdayOf(s.week)));
  return [
    `We had ${paid} through the door in ${s.town} on ${day} for ${pair}. The main event took ${rating}.`,
    `I’ve got ${paid} on the gate sheet for ${day} in ${s.town}. ${pair} earned ${rating} on top.`,
    `${pair} went on last in ${s.town} on ${day}. We drew ${paid} and the bout got ${rating}.`,
    `My figures for ${day} in ${s.town} come to ${paid} paid and ${rating} for ${pair}.`,
  ][(calendarWeek(b.week).month - 1) % 4] + ' ' + advice;
}

export function issueReport(b: Brief): Issue {
  const { star, pair, show, classic, change, takeover } = b;
  const notes: ReportNote[] = [];
  const say = (easy: string, normal: string, hard: string) => b.level === 'easy' ? easy : b.level === 'standard' ? normal : hard;
  if (star && (takeover || b.newDraw)) {
    const lead = b.level === 'hard' ? 'Top of the active list.' : `${star.power} Drawing Power, ${takeover ? '' : 'now '}the best on the active list.`;
    notes.push({ title: 'The draw', to: 'file', who: [star.id], text: prose(say(
      `I’d put ${star.name} on the big bill.`, `${star.name} could draw on Saturday.`, `${star.name} can carry a bill.`), lead) });
  }
  if (pair && (takeover || b.newFeud)) {
    const [a, c] = pair.names;
    const record = pair.weeks ? 'The feud has run ' + pair.weeks + (pair.weeks === 1 ? ' week.' : ' weeks.') : 'There’s no feud running between them.';
    notes.push({ title: a + ' and ' + c, to: pair.weeks ? 'feud' : 'card', who: pair.ids,
      text: prose(pair.weeks ? say('I’d save the payoff for Saturday. Too many return bouts on the road could wear it out.',
          'A rematch could build the gate, but another week of the same finish could wear it out.', 'There’s unfinished business here.')
          : say('I’d try them on the road before staking a Saturday gate on them.',
            'We could try them on the road or hold the match back for Saturday.', 'There might be a bill in this pair.'),
        pair.last, record, pair.forecast && b.level !== 'hard' ? 'For fifteen minutes on the road I make it ' + pair.forecast + '.' : '') });
  }
  const money = change ? 'Cash ' + (change < 0 ? 'fell ' : 'rose ') + goalMoney(Math.abs(change)) + ' since my last report.' : '';
  if (takeover || change) {
    const cost = b.costs && b.level !== 'hard' ? 'Recurring expenses have averaged ' + goalMoney(Math.round(b.costs)) + ' a week lately.' : '';
    const short = b.level !== 'hard' && b.costs && b.cash < b.costs;
    notes.push({ title: 'The books', to: 'books', text: prose(goalMoney(b.cash) + ' on hand.', money,
      cost, short ? 'That won’t cover an average week.' : '',
      say(...BOOKS_WORDS[change && change > 0 ? 'up' : 'down'][(calendarWeek(b.week).month - 1) % 3]!)) });
  }
  if (show && show.week !== classic?.week) {
    notes.push({ title: 'Next: ' + show.town + ' · ' + date(show.week), to: 'card', until: show.week,
      text: saturdayNote(b) ?? say(star ? 'I’d save a fresh opponent for ' + star.name + '. We can sell a return bout on the road.'
        : 'I’d hold our best match for Saturday. That leaves us a thinner bill on the road.',
        `A fresh pair in ${show.town} would give us a return bout to sell.`, 'That’s our next big gate.'),
      ...(!b.saturday && star && b.level === 'easy' ? { who: [star.id] } : {}) });
  }
  if (classic && (takeover || show?.week === classic.week)) {
    notes.push({ title: (classic.name ?? 'Lamplight Classic') + ' · ' + date(classic.week), to: 'goals', until: classic.week,
      text: prose('We need ' + classic.needed.toLocaleString('en-US') + ' paid and a feud payoff worth ' + classic.target + ' official stars.',
        'Cash against the opening balance · ' + classic.margin + '.',
        say('I’d check the payoff bout first. A better match elsewhere on the card won’t count.',
          'A full house alone won’t carry us.', 'The payoff is the one that counts.')) });
  } else if (b.objective) notes.push({ title: 'On the calendar', text: b.objective, to: 'goals' });
  if (!notes.length) notes.push({ title: 'The books', text: goalMoney(b.cash) + ' on hand.', to: 'books' });
  return { ...bill(b), notes, balance: b.cash, ...(star ? { draw: star.id } : {}),
    ...(pair ? { rivals: JSON.stringify([...pair.ids].sort()) } : {}) };
}

/** A week away does not cost a future booking. A departure, or missing the date itself, does. */
export function planThreat(plan: Plan, week: number, out: (id: string) => { reason: string; gone: boolean; returns?: number } | undefined,
  timing?: { minimum: number; built: number; openKey?: string }): Threat | null {
  if (!plan.headliner || plan.result?.met || plan.until < week) return null;
  for (const id of plan.who) {
    const why = out(id);
    if (!why) continue;
    const lastStart = plan.until - (timing ? Math.max(0, timing.minimum - timing.built) : 0);
    const returns = why.returns ?? week + 1;
    if (!why.gone && (returns <= week || returns <= lastStart)) continue;
    const key = JSON.stringify([plan.id, plan.made, plan.until, plan.who, id]);
    // Losing the wrestler can settle the plan before the next morning's post. Don't revive a previous loss.
    if (plan.result && (key !== timing?.openKey && (plan.result.week !== week - 1 || !why.gone))) continue;
    return { key, who: plan.who, until: plan.until, reason: why.reason };
  }
  return null;
}

export function watchPlans(mail: Issue[], head: Letterhead & { level: Difficulty; minimum: number }, threats: Threat[]): Issue[] {
  const next = mail.map(r => r.alert && !r.closed && !threats.some(t => t.key === r.alert) ? { ...r, closed: true } : r);
  for (const t of threats) {
    const previous = next.findIndex(r => r.alert === t.key && (!r.closed || r.week === head.week));
    if (previous >= 0) {
      const r = next[previous]!;
      if (r.closed) {
        const reopened = { ...r };
        delete reopened.closed;
        delete reopened.dismissed;
        next[previous] = reopened;
      }
      continue;
    }
    const late = t.until - head.week < head.minimum;
    const advice = head.level === 'hard' ? '' : head.level === 'easy'
      ? late ? 'I’d look for a running feud. There’s no time to build one from scratch.' : 'I’d pick a new pair now. We’ll have less time to build the feud if we wait.'
      : late ? 'Only a running feud can be ready in time.' : 'A new pair could carry the bill, but there’s less time to build a feud.';
    next.push({ ...bill(head), alert: t.key, notes: [{ title: 'The Classic · ' + date(t.until), to: 'plans', until: t.until,
      text: prose(t.reason, 'That puts our main event in doubt.', advice) }] });
  }
  return next;
}

export function activeNote(n: ReportNote, week: number, available: Set<string>, headline: string[] | undefined): boolean {
  if (n.until && n.until < week) return false;
  if (!n.who) return true;
  return n.who.every(id => available.has(id)) && (n.who.length !== 2 || !headline || n.who.every(id => headline.includes(id)));
}

/** Bad optional mail cannot strand the player or introduce an executable action. */
export function readBookerMail(raw: unknown, week: number): Issue[] | undefined {
  if (!Array.isArray(raw)) return;
  const keys = new Set<string>();
  const ok = (n: ReportNote) => n && typeof n.title === 'string' && typeof n.text === 'string' && places.includes(n.to)
    && (n.until === undefined || Number.isSafeInteger(n.until))
    && (n.who === undefined || (Array.isArray(n.who) && n.who.every(s => typeof s === 'string')))
    && (n.to !== 'file' || n.who?.length === 1) && (n.to !== 'feud' || n.who?.length === 2);
  const kept = raw.filter(r => {
    if (!r || !Number.isSafeInteger(r.week) || r.week < 1 || r.week > week || typeof r.from !== 'string' || typeof r.office !== 'string'
      || [r.closed, r.dismissed].some(v => v !== undefined && typeof v !== 'boolean')
      || [r.alert, r.draw, r.rivals].some(v => v !== undefined && typeof v !== 'string')
      || (r.balance !== undefined && !Number.isFinite(r.balance)) || !Array.isArray(r.notes) || !r.notes.length || r.notes.length > 5 || !r.notes.every(ok)) return false;
    const key = r.week + ':' + (r.alert ?? '');
    if (keys.has(key)) return false;
    keys.add(key);
    return true;
  });
  return kept.length ? kept.sort((a, b) => a.week - b.week) : undefined;
}
