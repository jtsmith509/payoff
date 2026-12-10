/**
 * Period prose for inbox items [overrides O91, O97]. Pure: the same item gives the same words.
 *
 * The engine decides what each sender knows (facts and channels); this package decides only how he says it, and it
 * says nothing the item doesn't hold (Codex review: no packed halls, promised rematches or interviews that never
 * happened). Names come from the item as published, so a later name change leaves the archive intact. Every claim a
 * channel carries has its own renderer; an unsupported claim is an error, not a dump of its data.
 *
 * Voices (1950s): the town paper reports the work as sport (in character); the booker writes the owner a plain memo
 * in the business's own terms; a phone message slip records what an outside promoter said, attributed to him.
 */
import { calendarWeek, pronouns, type Division, type FactClaim, type InboxItem } from '@payoff/engine';

export interface Rendered {
  /** e.g. "The Millbrook Courier · Thursday, year 3, week 1 (Jan)" */
  readonly masthead: string;
  readonly headline: string;
  readonly body: string;
}

/** What the renderer needs besides the item: town names and an office's label (the item carries people's names). */
export interface Directory {
  readonly townName: (townId: string) => string;
  readonly officeOf: (contactId: string) => string | undefined;
  /**
   * A wrestler's division in a mixed world (D143, backlog 34), so prose about her reads she/her. Undefined (or no
   * function) is an undivided world: every word reads as it always has.
   */
  readonly divisionOf?: (id: string) => Division | undefined;
}

const DAY_NAMES: Readonly<Record<string, string>> = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday' };
const PAPERS = ['Courier', 'Gazette', 'Ledger', 'Herald', 'Sentinel', 'Evening Star', 'Register', 'Daily News'];
const POSITION_WORDS: Readonly<Record<string, string>> = { main: 'main event', semi: 'semi-final', third: 'third bout', fourth: 'fourth bout', fifth: 'fifth bout', opener: 'opening bout' };
const FINISH_WORDS: Readonly<Record<string, string>> = { clean: 'clean', dirty: 'with a dirty finish', dq: 'by disqualification', count_out: 'by count-out', no_contest: 'in a no contest' };

/** A stable small number from a string, to pick a paper's name. */
const pickIndex = (s: string, n: number) => [...s].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7) % n;

export function paperName(townName: string): string {
  return `The ${townName} ${PAPERS[pickIndex(townName, PAPERS.length)]}`;
}

/** When the item was delivered, in words: "Thursday, year 3, week 1 (Jan)", "Monday morning, …" or "End of the week, …". */
export function deliveredWhen(it: InboxItem): string {
  const cal = calendarWeek(it.deliveredWeek);
  const when = it.deliveredPhase === 'night' && it.deliveredDay ? DAY_NAMES[it.deliveredDay] : it.deliveredPhase === 'end_of_week' ? 'End of the week' : 'Monday morning';
  return `${when}, year ${cal.year}, week ${cal.weekOfYear} (${cal.monthName})`;
}

/** The night of an incident, from its key `W<week>-<day>/<match>`: "Monday night" (or "that night"). */
export const incidentNight = (key: unknown): string => {
  const d = typeof key === 'string' ? /^W\d+-(\w{3})\//.exec(key)?.[1] : undefined;
  return d && DAY_NAMES[d] ? `${DAY_NAMES[d]} night` : 'that night';
};

/** The claims this package can render: exactly those the channels carry. */
export const RENDERED_CLAIMS: readonly FactClaim[] = ['match_result', 'title_change', 'title_vacated', 'finish_deviation', 'outside_account', 'recovery_deferred', 'booker_finding', 'locker_room_reaction', 'case_closed', 'deal', 'jumped', 'allowance_refund'];

/** Cents in dollars, as the office writes them. */
const usd = (c: unknown) => `$${Math.round(Number(c) / 100).toLocaleString('en-US')}`;
const pts = (p: unknown) => Number(p).toFixed(2);

export function renderItem(it: InboxItem, dir: Directory): Rendered {
  const name = (id: unknown): string => (typeof id === 'string' ? it.names[id] ?? 'someone' : 'nobody');
  const pro = (id: unknown) => pronouns(typeof id === 'string' ? dir.divisionOf?.(id) : undefined);
  const memo = (headline: string, body: string): Rendered => ({ masthead: `Office memo · from ${name(it.sender)} · ${deliveredWhen(it)}`, headline, body });
  const c = it.content;
  switch (it.claim) {
    case 'match_result': {
      const town = it.sender.startsWith('press:') ? dir.townName(it.sender.slice(6)) : 'town';
      const [a, b] = it.subjects.map(name);
      const what = POSITION_WORDS[String(c.position)] ?? 'bout';
      const night = it.occurredDay ? `${DAY_NAMES[it.occurredDay]} night` : 'last night';
      const masthead = `${paperName(town)} · ${deliveredWhen(it)}`;
      if (c.finish === 'no_contest') {
        return { masthead, headline: 'NO DECISION IN MAT FEATURE', body: `The ${what} at the ${town} arena ${night} between ${a} and ${b} ended without a decision after ${c.minutes} minutes, when the referee stopped the contest.` };
      }
      return { masthead, headline: `${name(c.winnerId).toUpperCase()} WINS`, body: `${name(c.winnerId)} won the ${what} at the ${town} arena ${night} in ${c.minutes} minutes, ${FINISH_WORDS[String(c.finish)] ?? ''}.`.replace(' ,', ',').replace(', .', '.') };
    }
    // The championship on the sports page (D138; Codex R11): a new champion the morning after, a vacancy when it's announced.
    case 'title_change': {
      const town = it.sender.startsWith('press:') ? dir.townName(it.sender.slice(6)) : 'town';
      const night = it.occurredDay ? `${DAY_NAMES[it.occurredDay]} night` : 'last night';
      const belt = String(c.title ?? 'championship');
      const how = c.finish === 'dirty' ? ', with help the referee never saw' : '';
      return {
        masthead: `${paperName(town)} · ${deliveredWhen(it)}`, headline: `${name(c.to).toUpperCase()} NEW ${belt.toUpperCase()} HOLDER`,
        body: c.from ? `${name(c.to)} took the ${belt} from ${name(c.from)} at the ${town} arena ${night}${how}.` : `${name(c.to)} won the vacant ${belt} at the ${town} arena ${night}${how}.`,
      };
    }
    case 'title_vacated': {
      const belt = String(c.title ?? 'championship');
      const why = c.reason === 'retired' ? 'has retired' : c.reason === 'released' ? 'is no longer with the promotion' : 'has left the territory';
      return { masthead: `Sports wire · ${deliveredWhen(it)}`, headline: `${belt.toUpperCase()} VACANT`, body: `${name(c.holder)} ${why}, and the ${belt} ${pro(c.holder).he} held is vacant until it's won at a big show.` };
    }
    case 'finish_deviation': {
      const booked = c.booked as { winner: string | null; finish: string };
      const offenders = (c.offenders as string[]).map(name).join(' and ');
      return memo('Re: tonight\'s finish', `It was booked for ${name(booked.winner)} to go over, ${FINISH_WORDS[booked.finish] ?? booked.finish}. ${offenders} wouldn't do business: fought it at the finish, and the referee threw it out. Your call on what we do about it. I'll need to know before I book next week.`);
    }
    case 'outside_account': {
      const who = name(c.about);
      const office = typeof c.contactId === 'string' ? dir.officeOf(c.contactId) : undefined;
      const caller = `${name(c.contactId)}${office ? `, ${office}` : ''}`;
      return {
        masthead: `While you were out · ${deliveredWhen(it)}`,
        headline: `${caller} called re: ${who}`,
        body: `Heard about the trouble in your town. ${c.account === 'unreliable' ? `Says ${who} is trouble and you shouldn't trust ${pro(c.about).him} with a finish.` : `Says ${who} is a reliable hand.`} Wants you to call him back.`,
      };
    }
    case 'recovery_deferred':
      return memo('Re: looking into it', `I'll ask around about ${(c.offenders as string[]).map(name).join(' and ')} and have something for you next week. ${pro((c.offenders as string[])[0]).He} keeps working in the meantime.`);
    case 'booker_finding':
      return memo(`Re: ${name(c.about)}`, c.account === 'unreliable' ? `I asked around. My read: ${pro(c.about).he}'s trouble.` : `I asked around. My read: ${pro(c.about).he}'s reliable. Whatever happened ${incidentNight(c.incident)} isn't ${pro(c.about).his} habit.`);
    case 'locker_room_reaction':
      // A mixed dressing room isn't "the boys" (backlog 34); an undivided one reads as it always has.
      return memo('Re: the dressing room', `${typeof c.wrestlerId === 'string' && dir.divisionOf?.(c.wrestlerId) !== undefined ? 'Plenty in the dressing room think' : 'A lot of the boys think'} ${name(c.wrestlerId)} got a raw deal.`);
    // Deals (D157): the booker's heads-up that one ends in four weeks, how a renewal went, and a jump for money.
    case 'deal': {
      const who = name(c.wrestlerId), x = pro(c.wrestlerId);
      const wk = typeof c.endsWeek === 'number' ? `week ${calendarWeek(c.endsWeek).weekOfYear}` : 'a few weeks';
      if (c.kind === 'ending') {
        const want = c.trend === 'more' ? `${x.He}'ll want more than ${x.he}'s on.` : c.trend === 'less' ? `${x.He} may take less than ${x.he}'s on.` : `${x.He}'ll likely ask about what ${x.he}'s on.`;
        return memo(`Re: ${who}'s deal`, `${who}'s deal runs out in ${wk}. ${x.He}'s on ${usd(c.guarantee)} a week and ${pts(c.points)} points. ${want} You'll have to decide that week, before I book.`);
      }
      if (c.kind === 'renewed') {
        return memo(`Re: ${who}'s deal`, c.how === 'countered'
          ? `${who} took your offer: ${usd(c.guarantee)} a week and ${pts(c.points)} points for another year. ${x.He} wanted ${usd(c.ask)}.`
          : c.how === 'raised'
          ? `${who} has a new deal: ${usd(c.guarantee)} a week and ${pts(c.points)} points for a year, up from ${usd(c.from)}. That settles what ${x.he}'s owed.`
          : `${who} is signed for another year at ${usd(c.guarantee)} a week and ${pts(c.points)} points.`);
      }
      const belt = c.holdsTitle ? ` ${x.He} takes the belt with ${x.him}: it's vacant when ${x.he} goes.` : '';
      const offer = c.offer && typeof c.offer === 'object' ? (c.offer as { guarantee?: unknown }).guarantee : undefined;
      return memo(`Re: ${who}'s deal`, c.how === 'refused'
        ? `${who} turned down ${usd(offer)} a week. ${x.He} works this week as advertised and leaves at the end of it.${belt}`
        : `You let ${who} go. ${x.He} works this week as advertised and leaves at the end of it.${belt}`);
    }
    case 'jumped': {
      const who = name(c.wrestlerId), x = pro(c.wrestlerId);
      const where = typeof c.office === 'string' ? `${c.office}${typeof c.promoter === 'string' ? ` (${c.promoter})` : ''}` : 'another territory';
      return memo(`Re: ${who}`, `${who} has gone to ${where}. Word is the money's better there. ${x.He} hadn't been happy with what ${x.he} was getting here for a while.`);
    }
    case 'allowance_refund': {
      // The opening allowance (Parking lot 70): a man who went without the office choosing it returns his charge.
      const who = name(c.wrestlerId), x = pro(c.wrestlerId);
      const how = c.why === 'retired' ? `${who} has retired` : c.why === 'jumped' ? `${who} has jumped to another office` : `${who} has left the promotion`;
      return memo(`Re: ${who}'s charge`, `${how}, so the ${usd(c.charge)} ${x.he} was charged comes back to the hiring allowance: ${usd(c.left)} left for signings through week ${c.until}.`);
    }
    case 'case_closed':
      return memo(`Re: ${incidentNight(c.incident)}`, c.reason === 'fold' ? 'With the doors closing, that matter goes no further.' : 'That matter is closed.');
    default:
      throw new Error(`renderItem: no renderer for the claim "${it.claim}"`);
  }
}

/**
 * The paper's lead on a big night's main event (D182 release 1): what happened, by how the feud got here. A blowoff leads
 * with what got settled; a third escape running (dirty or DQ wins for the same man) with the pattern; a first win over a
 * bigger name with the upset; anything else stays short. It reads only what that paper printed (the pair's earlier
 * results it reported, oldest first) and what it can see (Star Power is public), and the wording among a development's
 * leads is chosen by the event's own key, so a clipping reads the same after a reload.
 */
export type LeadKind = 'settled' | 'caught' | 'escape' | 'upset' | 'routine';
export interface LeadBout {
  /** The event's key, as stable as the result: `<week>/<day>/<match id>`. */
  readonly key: string;
  readonly winner: string;
  readonly loser: string;
  readonly finish: string;
  /** The feud's planned blowoff, as billed. */
  readonly blowoff: boolean;
  /** The winner came in the smaller name by Star Power (the margin is the caller's). */
  readonly upset: boolean;
}
/** One of the pair's earlier results the paper printed. */
export interface LeadPast {
  readonly winner: string | null;
  readonly finish: string;
}

const ESCAPED: ReadonlySet<string> = new Set(['dirty', 'dq', 'count_out']);
const ORDINAL = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'];
const ord = (n: number) => ORDINAL[n - 1] ?? `${n}th`;

export function paperLead(b: LeadBout, past: readonly LeadPast[]): { kind: LeadKind; headline: string } {
  const W = b.winner, L = b.loser;
  const pick = (xs: readonly string[]) => xs[pickIndex(b.key, xs.length)]!;
  // His escapes in a row before tonight: the loser's dirty or DQ wins over him, most recent first.
  let ranFrom = 0;
  for (let k = past.length - 1; k >= 0; k--) { const m = past[k]!; if (m.winner !== L || !ESCAPED.has(m.finish)) break; ranFrom++; }
  if (b.blowoff) {
    if (ranFrom >= 2 && b.finish === 'clean') return { kind: 'caught', headline: pick([`${W} finally catches ${L}`, `No escape this time: ${W} beats ${L}`, `${W} gets ${L} at last`]) };
    return { kind: 'settled', headline: pick([`${W} settles it with ${L}`, `${W} ends the feud with ${L}`, `It's over: ${W} beats ${L}`]) };
  }
  let mine = 0;
  for (let k = past.length - 1; k >= 0; k--) { const m = past[k]!; if (m.winner !== W || !ESCAPED.has(m.finish)) break; mine++; }
  if (ESCAPED.has(b.finish) && mine >= 2) {
    const n = mine + 1;
    return { kind: 'escape', headline: pick([`${W} gets away with it again`, `${W} escapes ${L} a ${ord(n)} time`, `${L} robbed again`]) };
  }
  if (b.upset && !past.some((m) => m.winner === W)) return { kind: 'upset', headline: pick([`${W} upsets ${L}`, `Upset: ${W} beats ${L}`, `${L} falls to ${W}`]) };
  return { kind: 'routine', headline: `${W} beats ${L}` };
}
