/**
 * Period prose for inbox items [overrides O91, O97]. Pure: the same item gives the same words.
 *
 * The engine decides what each sender knows (facts and channels); this package decides only how he says it, and it
 * says nothing the item doesn't hold (Codex review: no packed halls, promised rematches or interviews that never
 * happened). Names come from the item as published, so a later name change leaves the archive intact. Every claim a
 * channel carries has its own renderer; an unsupported claim is an error, not a dump of its data.
 *
 * Voices (1950s): the town paper reports the work as sport (in character); the booker writes the owner a plain memo
 * in the business's own terms; a phone message slip records what an outside promoter said, attributed to him; a rival
 * office that signed one of the owner's men wires him in telegraphese (D205).
 */
import { pronouns, type Division, type FactClaim, type InboxItem } from '@payoff/engine';
import { dateShort, deliveredDate, deliveredOn, nightDate } from './civil';
import type { ClippingPaper, MemoPaper, Paper, SlipPaper, WirePaper } from './paper';
import { clockTime, exchange, madeUpWomanName, rivalTown, routingCode } from './stationery';

export * from './paper';
export * from './stationery';

/** What the renderer needs besides the item: town names, an office's label, the promotion (the item carries people's names). */
export interface Directory {
  readonly townName: (townId: string) => string;
  readonly officeOf: (contactId: string) => string | undefined;
  /**
   * A wrestler's division in a mixed world (D143, backlog 34), so prose about her reads she/her. Undefined (or no
   * function) is an undivided world: every word reads as it always has.
   */
  readonly divisionOf?: (id: string) => Division | undefined;
  /** The promotion as the memo's header and a letter's inside address give it (Parking lot 73). */
  readonly office: { readonly name: string; readonly town: string; readonly building: string };
  /** A town's building, for the paper's story; absent, "the <town> arena". */
  readonly buildingOf?: (townId: string) => string;
  /** Every name in the world, so a made-up name (a switchboard operator, a typist) never matches one. */
  readonly taken: ReadonlySet<string>;
  /** The names of the game's towns, so a rival office's home town on a wire is never one of them. */
  readonly gameTowns?: ReadonlySet<string>;
}

const DAY_NAMES: Readonly<Record<string, string>> = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday' };
const PAPERS = ['Courier', 'Gazette', 'Ledger', 'Herald', 'Sentinel', 'Evening Star', 'Register', 'Daily News'];
const POSITION_WORDS: Readonly<Record<string, string>> = { main: 'main event', semi: 'semi-final', third: 'third bout', fourth: 'fourth bout', fifth: 'fifth bout', opener: 'opening bout' };
/** How the booker names a finish. */
const FINISH_WORDS: Readonly<Record<string, string>> = { clean: 'clean', dirty: 'with a dirty finish', dq: 'by disqualification', count_out: 'by count-out', no_contest: 'in a no contest' };

/** A stable small number from a string, to pick a paper's name. */
/** A stable choice among n wordings from a key, so a reload reads the same. */
export const pickIndex = (s: string, n: number) => [...s].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7) % n;

export function paperName(townName: string): string {
  return `The ${townName} ${PAPERS[pickIndex(townName, PAPERS.length)]}`;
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
/** Points of the house as the office writes them: "2 points", "1.5 points". */
const pts = (p: unknown) => `${Number(Number(p).toFixed(2))} point${Number(p) === 1 ? '' : 's'}`;
/** A game week as a date: "the week of March 10". */
const weekOf = (w: unknown, otherwise: string) => (typeof w === 'number' ? `the week of ${dateShort(nightDate(w, 'Mon'))}` : otherwise);
const Cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
/** Headline capitals: every word, and each part of a hyphened one ("Semi-Final"). */
const Title = (x: string) => x.replace(/(^|[\s-])([a-z])/g, (_m, sep: string, c: string) => sep + c.toUpperCase());
const list = (xs: readonly string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);
/** A whole age in years, when the item holds one. */
const ageIn = (c: Readonly<Record<string, unknown>>): number | undefined => (typeof c.age === 'number' && Number.isFinite(c.age) && c.age > 0 ? Math.floor(c.age) : undefined);
const WIRE_MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

/**
 * An item as the paper it came on (Parking lot 73): the town paper's clipping, the booker's memo, the switchboard's
 * slip. Each says only what the item holds, in the words of 1952; the date is the civil date it arrived.
 */
export function renderItem(it: InboxItem, dir: Directory): Paper {
  const name = (id: unknown): string => (typeof id === 'string' ? it.names[id] ?? 'someone' : 'nobody');
  const pro = (id: unknown) => pronouns(typeof id === 'string' ? dir.divisionOf?.(id) : undefined);
  const date = deliveredDate(it);
  const c = it.content;
  const memo = (re: string, ...paragraphs: string[]): MemoPaper => {
    const fromName = name(it.sender);
    return { kind: 'memo', date, subject: re, from: fromName, office: dir.office.name, to: 'The Boss', fromName, re, paragraphs, initial: fromName.charAt(0).toUpperCase() };
  };
  const townOf = () => (it.sender.startsWith('press:') ? it.sender.slice(6) : undefined);
  const clipping = (headline: string, story: string[], deck?: string): ClippingPaper => {
    const t = townOf();
    const paper = t ? paperName(dir.townName(t)) : 'The Sports Wire';
    return { kind: 'clipping', date, subject: headline, from: paper, paper, headline, ...(deck ? { deck } : {}), story };
  };
  const building = () => { const t = townOf(); return t ? dir.buildingOf?.(t) ?? `the ${dir.townName(t)} arena` : 'the arena'; };
  const night = () => (it.occurredDay ? `${DAY_NAMES[it.occurredDay]} night` : 'last night');
  switch (it.claim) {
    case 'match_result': {
      const [a, b] = it.subjects.map(name);
      const what = POSITION_WORDS[String(c.position)] ?? 'bout';
      const mins = typeof c.minutes === 'number' ? c.minutes : null;
      if (c.finish === 'no_contest') {
        return clipping('NO DECISION IN MAT FEATURE', [`The ${what} at ${building()} ${night()} between ${a} and ${b} ended without a decision${mins ? ` after ${mins} minutes` : ''}, when the referee stopped the contest.`]);
      }
      const W = name(c.winnerId), L = c.winnerId === it.subjects[0] ? b : a;
      const how = c.finish === 'dirty' ? ', with help the referee never saw' : c.finish === 'dq' ? ` when the referee disqualified ${L}` : c.finish === 'count_out' ? `, ${L} counted out on the floor` : '';
      return clipping(`${W.toUpperCase()} WINS`, [`${W} won the ${what} at ${building()} ${night()} over ${L}${mins ? ` in ${mins} minutes` : ''}${how}.`], mins ? `${Title(what)} Goes ${mins} Minutes` : undefined);
    }
    // The championship on the sports page (D138; Codex R11): a new champion the morning after, a vacancy when it's announced.
    case 'title_change': {
      const belt = String(c.title ?? 'championship');
      const how = c.finish === 'dirty' ? ', with help the referee never saw' : '';
      return clipping(`${name(c.to).toUpperCase()} NEW ${belt.toUpperCase()} HOLDER`,
        [c.from ? `${name(c.to)} took the ${belt} from ${name(c.from)} at ${building()} ${night()}${how}.` : `${name(c.to)} won the vacant ${belt} at ${building()} ${night()}${how}.`]);
    }
    case 'title_vacated': {
      const belt = String(c.title ?? 'championship');
      const why = c.reason === 'retired' ? 'has retired from the ring' : c.reason === 'released' ? 'is no longer with the promotion' : 'has left the territory';
      const age = ageIn(c);
      return clipping(`${belt.toUpperCase()} VACANT`, [`${name(c.holder)}${age ? `, ${age},` : ''} ${why}, and the ${belt} ${pro(c.holder).he} held is vacant until it is won at a big show.`]);
    }
    case 'finish_deviation': {
      const booked = (c.booked ?? {}) as { winner?: string | null; finish?: string };
      const offenders = list(((c.offenders as string[] | undefined) ?? []).map(name)) || 'Somebody';
      const plan = booked.winner ? `It was booked for ${name(booked.winner)} to go over, ${FINISH_WORDS[booked.finish ?? ''] ?? 'clean'}.` : 'It was booked to end without a winner.';
      return memo(`${Cap(night())}'s finish`, `${plan} ${offenders} wouldn't do business: fought it at the finish, and the referee threw it out.`, 'Your call on what we do about it. I need to know before I book next week.');
    }
    case 'outside_account': {
      const who = name(c.about);
      const caller = name(c.contactId);
      const office = typeof c.contactId === 'string' ? dir.officeOf(c.contactId) : undefined;
      const said = c.account === 'unreliable' ? `Says ${who} is trouble, wouldn't trust ${pro(c.about).him} with a finish.` : `Says ${who} is a reliable hand.`;
      const slip: SlipPaper = {
        kind: 'slip', date, subject: `Re: ${who}`, from: caller, for: 'The Boss', time: clockTime(it.id, 9 * 60, 17 * 60), caller, of: office ?? '',
        phone: typeof c.contactId === 'string' ? exchange(`contact:${c.contactId}`) : '', boxes: ['telephoned', 'please_call'],
        message: `Heard about the trouble in your town. ${said} Wants you to call back.`, takenBy: madeUpWomanName(`switchboard:${dir.office.name}`, dir.taken),
      };
      return slip;
    }
    case 'recovery_deferred': {
      const offs = (c.offenders as string[] | undefined) ?? [];
      return memo(list(offs.map(name)) || 'Looking into it', `I'll ask around about ${list(offs.map(name)) || 'it'} and have something for you next week. ${pro(offs[0]).He} keeps working in the meantime.`);
    }
    case 'booker_finding':
      return memo(name(c.about), c.account === 'unreliable' ? `I asked around. My read: ${pro(c.about).he}'s trouble.` : `I asked around. My read: ${pro(c.about).he}'s reliable. Whatever happened ${incidentNight(c.incident)} isn't ${pro(c.about).his} habit.`);
    case 'locker_room_reaction':
      // A mixed dressing room isn't "the boys" (backlog 34); an undivided one reads as it always has.
      return memo('The dressing room', `${typeof c.wrestlerId === 'string' && dir.divisionOf?.(c.wrestlerId) !== undefined ? 'Plenty in the dressing room think' : 'A lot of the boys think'} ${name(c.wrestlerId)} got a raw deal.`);
    // Deals (D157): the booker's heads-up that one ends in four weeks, how a renewal went, and a jump for money.
    case 'deal': {
      const who = name(c.wrestlerId), x = pro(c.wrestlerId);
      const re = `${who}'s contract`;
      // Salary talks (D253): what he was offered, and the last price he named.
      type Terms = { readonly guarantee?: unknown; readonly points?: unknown; readonly weeks?: unknown };
      const said = (v: unknown) => (v && typeof v === 'object' ? (v as Terms) : undefined), offered = said(c.offer), last = said(c.last);
      const terms = (o: Terms | undefined) => `${usd(o?.guarantee)} a week and ${pts(o?.points)}`;
      if (c.kind === 'ending') {
        const want = c.trend === 'more' ? `${x.He}'ll want more than ${x.he}'s on.` : c.trend === 'less' ? `${x.He} may take less than ${x.he}'s on.` : `${x.He}'ll likely ask about what ${x.he}'s on.`;
        // When he signed it, if he signed with this office (an opening roster's deals date from before the books).
        const since = typeof c.signedWeek === 'number' && c.signedWeek > 0 ? `, signed ${weekOf(c.signedWeek, '')}` : '';
        return memo(re, `${who}'s contract runs out ${weekOf(c.endsWeek, 'in a few weeks')}. ${x.He}'s on ${usd(c.guarantee)} a week and ${pts(c.points)}${since}. ${want}`, `You'll have to decide that week, before I book.`);
      }
      if (c.kind === 'renewed') {
        return memo(re, c.how === 'countered' && last
          ? `${who} wouldn't sign for ${terms(offered)}. ${x.He} named ${x.his} last price, ${terms(last)}, and you paid it. ${x.He}'s signed for ${last.weeks ? 'half a year' : 'another year'}.`
          : c.how === 'countered'
          ? `${who} took your offer: ${usd(c.guarantee)} a week and ${pts(c.points)} for ${offered?.weeks ? 'half a year' : 'another year'}. ${x.He} wanted ${usd(c.ask)}.`
          : c.how === 'raised'
          ? `${who} has a new contract: ${usd(c.guarantee)} a week and ${pts(c.points)} for a year, up from ${usd(c.from)}. That settles what ${x.he}'s owed.`
          : `${who} is signed for another year at ${usd(c.guarantee)} a week and ${pts(c.points)}.`);
      }
      const belt = c.holdsTitle ? ` ${x.He} takes the belt with ${x.him}: it's vacant when ${x.he} goes.` : '';
      const offer = offered?.guarantee;
      return memo(re, c.how === 'refused' && c.insult === true
        ? `${who} took ${terms(offered)} as an insult and walked out. ${x.He} works this week as advertised and leaves at the end of it.${belt}`
        : c.how === 'let_go' && last
        ? `${who} named ${x.his} last price, ${terms(last)}, and you let ${x.him} go. ${x.He} works this week as advertised and leaves at the end of it.${belt}`
        : c.how === 'refused' && offer !== undefined
        ? `${who} turned down ${usd(offer)} a week. ${x.He} works this week as advertised and leaves at the end of it.${belt}`
        : c.how === 'refused' ? `${who} turned down our offer. ${x.He} works this week as advertised and leaves at the end of it.${belt}`
        : `You let ${who} go. ${x.He} works this week as advertised and leaves at the end of it.${belt}`);
    }
    case 'jumped': {
      const who = name(c.wrestlerId), x = pro(c.wrestlerId);
      // The office that signed him wires the news (D205): its promoter, from his own town, in capitals with STOP.
      if (it.channel === 'telegram') {
        const officeId = typeof c.officeId === 'string' ? c.officeId : it.sender;
        const promoter = it.names[it.sender] ?? (typeof c.promoter === 'string' ? c.promoter : 'the promoter');
        const office = (typeof c.office === 'string' ? c.office : 'the office').replace(/^the /i, '');
        const d = deliveredOn(it);
        const [hm = '9:00', ap = 'a.m.'] = clockTime(`wire:${it.id}`, 8 * 60, 18 * 60).split(' ');
        const m = ap.charAt(0).toUpperCase();
        const wire: WirePaper = {
          kind: 'wire', date, subject: who, from: promoter,
          stamp: `${d.getUTCFullYear()} ${WIRE_MONTHS[d.getUTCMonth()]} ${d.getUTCDate()} ${m}M ${hm.replace(':', ' ')}`,
          routing: `${routingCode(it.id)}=${rivalTown(officeId, dir.gameTowns ?? new Set()).toUpperCase()} ${d.getUTCDate()} ${hm.replace(':', '')}${m}=`,
          to: `${dir.office.name} ${dir.office.town}`.toUpperCase(),
          strips: [`HAVE SIGNED ${who.toUpperCase()} STOP`, `${x.He.toUpperCase()} WORKS FOR US FROM THIS DATE STOP`],
          signed: `${promoter} ${office}`.toUpperCase(),
        };
        return wire;
      }
      const where = typeof c.office === 'string' ? `${c.office}${typeof c.promoter === 'string' ? ` (${c.promoter}'s outfit)` : ''}` : 'another territory';
      return memo(who, `${who} has gone to ${where}. Word is the money's better there. ${x.He} hadn't been happy with what ${x.he} was getting here for a while.`);
    }
    case 'allowance_refund': {
      // The opening allowance (Parking lot 70): a man who went without the office choosing it returns his charge.
      const who = name(c.wrestlerId), x = pro(c.wrestlerId);
      const age = ageIn(c);
      const how = c.why === 'retired' ? `${age ? `At ${age}, ` : ''}${who} has retired` : c.why === 'jumped' ? `${who} has jumped to another office` : `${who} has left the promotion`;
      return memo(`${who}'s signing`, `${how}, so the ${usd(c.charge)} we put against the signing money for ${x.him} comes back to us: ${usd(c.left)} left to sign with, through ${weekOf(c.until, 'the end of the signing weeks')}.`);
    }
    case 'case_closed':
      return memo(Cap(incidentNight(c.incident)), c.reason === 'fold' ? 'With the doors closing, that matter goes no further.' : 'That matter is closed.');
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
