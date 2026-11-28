/**
 * Period prose for inbox items [override O91]. Pure: the same item and world give the same words. The engine
 * decides what each sender knows (its facts and channels); this package only decides how he says it. Every
 * name, paper and office is fictional.
 *
 * Voices (1950s): the town paper reports the work as sport (in character); the booker writes the owner a
 * plain memo in the business's own terms; a phone message slip records what an outside promoter said.
 */
import { calendarWeek, type InboxItem, type World } from '@payoff/engine';

export interface Rendered {
  /** e.g. "The Millbrook Courier · Thursday, March 6" */
  readonly masthead: string;
  readonly headline: string;
  readonly body: string;
}

const DAY_NAMES: Readonly<Record<string, string>> = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday' };
const PAPERS = ['Courier', 'Gazette', 'Ledger', 'Herald', 'Sentinel', 'Evening Star', 'Register', 'Daily News'];
const POSITION_WORDS: Readonly<Record<string, string>> = { main: 'main event', semi: 'semi-final', third: 'third bout', fourth: 'fourth bout', fifth: 'fifth bout', opener: 'opening bout' };

/** A stable small number from a string, to pick a paper's name. */
const pickIndex = (s: string, n: number) => [...s].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7) % n;

export function paperName(townName: string): string {
  return `The ${townName} ${PAPERS[pickIndex(townName, PAPERS.length)]}`;
}

/** When the item was delivered, in words: "Thursday, year 3, week 1" or "Monday morning, …" (the start of the week). */
export function deliveredWhen(it: InboxItem): string {
  const cal = calendarWeek(it.deliveredWeek);
  const when = it.deliveredPhase === 'night' && it.deliveredDay ? DAY_NAMES[it.deliveredDay] : it.deliveredPhase === 'end_of_week' ? 'End of the week' : 'Monday morning';
  return `${when}, year ${cal.year}, week ${cal.weekOfYear} (${cal.monthName})`;
}

/** The night of an incident, from its key `W<week>-<day>/<match>`: "Monday night" (or "that night"). */
const incidentDay = (key: unknown): string => {
  const d = typeof key === 'string' ? /^W\d+-(\w{3})\//.exec(key)?.[1] : undefined;
  return d && DAY_NAMES[d] ? `${DAY_NAMES[d]} night` : 'that night';
};

export function renderItem(it: InboxItem, world: World): Rendered {
  const name = (id: unknown) => (typeof id === 'string' ? world.characters[id]?.name ?? world.contacts.find((x) => x.id === id)?.name ?? id : 'someone');
  const promo = world.promotion;
  const booker = promo ? name(promo.staff.booker.id) : 'the booker';
  const c = it.content;
  switch (it.claim) {
    case 'match_result': {
      const townId = it.sender.startsWith('press:') ? it.sender.slice(6) : null;
      const town = world.towns.find((t) => t.id === townId)?.name ?? 'town';
      const [a, b] = it.subjects.map(name);
      const what = POSITION_WORDS[String(c.position)] ?? 'featured bout';
      const day = it.publishedDay ? DAY_NAMES[it.publishedDay]! : 'last night';
      if (c.finish === 'no_contest') {
        return {
          masthead: `${paperName(town)} · ${deliveredWhen(it)}`,
          headline: 'NO DECISION IN MAT FEATURE',
          body: `The ${what} at the ${town} arena ${day} night between ${a} and ${b} ended without a decision after ${c.minutes} minutes, when the referee was unable to restore order and stopped the contest. Fans who packed the hall to see a winner went home without one. Officials said the two would be matched again.`,
        };
      }
      const winner = name(c.winnerId);
      return { masthead: `${paperName(town)} · ${deliveredWhen(it)}`, headline: `${winner.toUpperCase()} WINS`, body: `${winner} won the ${what} at the ${town} arena ${day} night in ${c.minutes} minutes.` };
    }
    case 'finish_deviation': {
      const offenders = (c.offenders as string[]).map(name).join(' and ');
      const booked = c.booked as { winner: string | null; finish: string };
      return {
        masthead: `Office memo · from ${booker} · ${deliveredWhen(it)}`,
        headline: `Re: tonight's finish`,
        body: `It was supposed to go ${name(booked.winner)}, ${booked.finish === 'clean' ? 'clean' : `by ${booked.finish}`}. ${offenders} wouldn't do business: fought it at the finish, and the ref had to throw it out. The crowd didn't get its finish. ${it.subjects.length === 1 ? 'The other fellow did his part.' : ''} Your call on what we do about it. I'll need to know before I book next week.`.replace('  ', ' '),
      };
    }
    case 'outside_account': {
      const x = world.contacts.find((y) => y.id === c.contactId);
      const who = name(c.about);
      const said = c.account === 'unreliable'
        ? `"Watch ${who}. He pulled the same stunt on us. I wouldn't book him to lose to anybody he doesn't like."`
        : `"${who} never gave me a lick of trouble. Did every job I asked. Somebody must have crossed him first."`;
      return {
        masthead: `While you were out · ${deliveredWhen(it)}`,
        headline: `${x ? `${x.name}, ${x.office}` : 'An outside office'} called re: ${who}`,
        body: `Heard about the trouble in your town. Says: ${said} Wants you to call him back.`,
      };
    }
    case 'recovery_deferred':
      return { masthead: `Office memo · from ${booker} · ${deliveredWhen(it)}`, headline: 'Re: looking into it', body: `I'll ask around the dressing room about ${(c.offenders as string[]).map(name).join(' and ')} and have something for you next week. He keeps working in the meantime.` };
    case 'booker_finding':
      return {
        masthead: `Office memo · from ${booker} · ${deliveredWhen(it)}`,
        headline: `Re: ${name(c.about)}`,
        body: c.account === 'unreliable'
          ? `I asked around. The boys say he's given trouble before: he's hard to get to lie down, and two of them won't work with him. I'd believe it.`
          : `I asked around. Nobody has a bad word for him: he's done every job here and elsewhere. Whatever happened ${incidentDay(c.incident)}, it isn't his habit.`,
      };
    case 'locker_room_reaction':
      return { masthead: `Office memo · from ${booker} · ${deliveredWhen(it)}`, headline: `Re: the dressing room`, body: `The boys didn't take ${name(c.wrestlerId)}'s firing well. The talk is he got a raw deal. Some of them are asking who's next.` };
    default:
      return { masthead: `${it.channel} · ${deliveredWhen(it)}`, headline: it.claim, body: JSON.stringify(c) };
  }
}
