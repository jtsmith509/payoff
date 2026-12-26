import { cardsBefore } from '../civil';
import { fixLine } from '../underpay-copy';
import type { Call, OfficeReason, WeekFacts } from './facts';

const OFFICE_TITLE: Record<OfficeReason, string> = {
  opening: 'Opening prices',
  budget: "December's budget",
  tv: "Channel 6's offer",
  commission: 'The championship',
  visitor: "The visitor's dates",
  bids: 'The television bids',
  held: 'The office',
  changing: 'Office changes not confirmed',
};

const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const countWord = (n: number) => WORDS[n] ?? String(n);
const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);

type Short = WeekFacts['underpaid'][number];
/**
 * The underpaid as the week's list and the Inbox group them (the 0.66.0 playtest: six identical calls by week 28): each
 * champion on their own, then one wrestler on their own, or the rest together under `underpaid`.
 */
export function underpaidGroups<T extends Pick<Short, 'id' | 'champ'>>(people: readonly T[]): Array<{ key: string; people: T[] }> {
  const champ = people.filter((p) => p.champ), rest = people.filter((p) => !p.champ);
  const out = champ.map((p) => ({ key: `underpaid:${p.id}`, people: [p] }));
  if (rest.length === 1) out.push({ key: `underpaid:${rest[0]!.id}`, people: [rest[0]!] });
  else if (rest.length > 1) out.push({ key: 'underpaid', people: rest });
  return out;
}

/** One notice never says a whole group was raised when only some were. */
function groupPayLine(people: readonly Short[]): string {
  const raised = people.filter((x) => x.state === 'raised').length;
  if (raised === people.length) return fixLine('raised');
  if (raised) return `${cap(countWord(raised))} raise${raised === 1 ? '' : 's'} approved`;
  if (people.every((x) => x.state === 'answered')) return fixLine('answered');
  const first = people[0]!;
  if ((first.state === 'next-week' || first.state === 'before-office') && people.every((x) => x.state === first.state)) return fixLine(first.state);
  if (people.every((x) => x.state === 'renewal' && x.renewalWeek === first.renewalWeek)) return fixLine('renewal', first.renewalWeek);
  const sore = people.filter((p) => p.sore).length, short = people.length - sore;
  return cap([sore ? `${countWord(sore)} ${sore === 1 ? 'is' : 'are'} sore about it` : '', short ? `${countWord(short)} ${short === 1 ? 'is' : 'are'} short on pay` : ''].filter(Boolean).join(', '));
}

/**
 * The week's calls, ordered: owed, then waiting, then optional, each group in the order the week reaches them. A refused
 * answer comes first and stands for its own step, so that step's card isn't owed twice.
 */
export function callsFor(f: WeekFacts): Call[] {
  const owed: Call[] = [];
  const waiting: Call[] = [];
  const optional: Call[] = [];
  const beforeCards = f.step === 'renewal' || f.step === 'recovery' || f.step === 'owner';
  const own = !f.fault;

  if (f.fault) {
    owed.push({ key: 'fault', kind: 'fault', stamp: 'owed', title: 'That won\'t work', line: f.fault.message, panel: 'step' });
  }
  if (f.step === 'renewal' && own) {
    owed.push({ key: 'renewal', kind: 'renewal', stamp: 'owed', title: f.who ? `${f.who} · Contract up this week` : 'Renewals', line: 'A contract is up', panel: 'step', ...(f.who ? { who: f.who } : {}), ...(f.renewalKey ? { letter: f.renewalKey } : {}) });
  }
  if (f.step === 'recovery' && own) {
    owed.push({ key: 'recovery', kind: 'recovery', stamp: 'owed', title: 'Recovery', line: 'A broken finish to settle', panel: 'step' });
  }
  if (f.office) {
    owed.push({
      key: 'office', kind: 'office', stamp: 'owed', title: OFFICE_TITLE[f.office],
      line: f.office === 'changing' ? 'Confirm them to go on' : `${f.bookerName} needs your answer`,
      panel: f.step === 'owner' ? 'step' : 'office',
    });
  } else if (f.officeNext && (f.step === 'renewal' || f.step === 'recovery')) {
    waiting.push({ key: 'office', kind: 'office', stamp: 'waiting', title: OFFICE_TITLE[f.officeNext], line: f.step === 'renewal' ? 'After the deals' : 'After the broken finish', after: f.step === 'renewal' ? 'deals' : 'recovery', panel: 'office' });
  }
  if (f.step === 'cards' && f.call === 'open') {
    owed.push({ key: 'call', kind: 'call', stamp: 'owed', title: 'Call the main event', line: 'Pick the finish, or book every bout yourself', panel: 'call' });
  } else if (f.step === 'cards' && f.call === 'building') {
    owed.push({ key: 'call', kind: 'call', stamp: 'owed', title: 'Finish card', line: 'The card is started', panel: 'step', tab: 'card' });
  } else if (beforeCards && (f.call === 'open' || f.call === 'building')) {
    const after = f.step === 'owner' || f.officeNext ? 'office' : f.step === 'renewal' ? 'deals' : 'recovery';
    const line = after === 'office' ? 'After the office' : after === 'deals' ? 'After the deals' : 'After the broken finish';
    waiting.push({ key: 'call', kind: 'call', stamp: 'waiting', title: 'Call the main event', line, after, panel: 'call' });
  }
  if (f.step === 'broadcast' && own) {
    owed.push({ key: 'broadcast', kind: 'broadcast', stamp: 'owed', ...(f.live ? { title: 'The live call', line: 'You’re on the air, and they need an answer' } : { title: 'The broadcast pick', line: 'Choose what goes on air' }), panel: 'step' });
  } else if (f.broadcastLater && f.step !== 'broadcast') {
    waiting.push({ key: 'broadcast', kind: 'broadcast', stamp: 'waiting', title: 'The broadcast pick', line: f.step === 'refusal' ? 'After the refusal' : 'After the card', after: f.step === 'refusal' ? 'refusal' : 'card', panel: 'step' });
  }
  if (f.step === 'refusal' && own) {
    owed.push({ key: 'refusal', kind: 'refusal', stamp: 'owed', title: f.who ? `Refusal — ${f.who}` : 'A refusal', line: 'A wrestler turned the booking down', panel: 'step', ...(f.who ? { who: f.who } : {}), ...(f.refusalKey ? { letter: f.refusalKey } : {}) });
  }

  // Last week's big news (I501) changes what can be booked, so it comes first: one row, to the file, the letter or the paper.
  const [news, ...more] = f.news ?? [];
  if (news) {
    optional.push({ key: 'news', kind: 'news', stamp: 'optional', title: news.head, panel: 'step', ...(news.id ? { who: news.id } : {}),
      line: !more.length ? news.brief : more.length === 1 ? `And ${more[0]!.head}` : `And ${countWord(more.length)} more stories in the paper`,
      act: more.length ? 'Read the paper' : news.id ? 'Open file' : news.letter ? 'Read letter' : 'Read the paper' });
  }
  // The underpaid (the 0.66.0 playtest: six identical calls by week 28): the champion's own call, then one wrestler's
  // own, or the rest as one call to the Office's list. Each row says what can be done now (copy audit §1, Version 231: a
  // "Review pay" opened a complaint that had to wait for the renewal), and a row with nothing to do is left off.
  for (const grp of underpaidGroups(f.underpaid)) {
    // Preserve the key of the dated letter even when a release leaves just one eligible name on a group notice.
    const rest = grp.people.filter((x) => x.state !== 'none');
    const [p] = rest;
    if (!p) continue;
    const state = (x: Short) => x.state ?? 'raise';
    if (rest.length === 1) {
      const st = state(p);
      if (st === 'none') continue;
      const line = st !== 'raise' ? fixLine(st, p.renewalWeek) : p.named ? 'Named a last price'
        : p.champ ? (p.sore ? 'The champion is sore about the pay' : 'The champion is short on pay') : p.sore ? 'Sore about the pay' : 'Short on pay';
      const title = st === 'raised' || st === 'answered' ? p.name : grp.people.length === 1 ? `${p.name} wants a raise` : `${p.name} · Below market rate`;
      optional.push({ key: grp.key, kind: 'underpaid', stamp: 'optional', title, line, panel: 'office', who: p.name, letter: grp.key, act: st === 'raise' ? (p.talks ? 'Answer letter' : 'Offer raise') : 'Read letter' });
      continue;
    }
    const line = groupPayLine(rest);
    optional.push({ key: grp.key, kind: 'underpaid', stamp: 'optional', title: `${cap(countWord(rest.length))} wrestlers below market rate`, line, panel: 'office', letter: grp.key, act: rest.some((x) => state(x) === 'raise') ? (p.talks ? 'Answer letter' : 'Offer raises') : 'Read letter' });
  }
  if (f.pricesDiffer && !f.pricesKept) {
    optional.push({ key: 'prices', kind: 'prices', stamp: 'optional', title: 'Ticket prices', line: `${f.bookerName} suggests a different price`, panel: 'office', letter: 'prices' });
  }
  if (f.headliner) {
    // One row for the Classic (copy pass release 1): the weeks to it, or the planned headliner who is out.
    const h = f.headliner;
    const line = h.out ? `${h.out} ${/ and /.test(h.out) ? 'are' : 'is'} out` : cardsBefore(h.weeks);
    optional.push({ key: 'headliner', kind: 'headliner', stamp: 'optional', title: h.label, line, panel: 'headliner', act: h.out ? 'Replace headliner' : 'Choose headliner' });
  }
  // A Play ahead stop on a plan is owed, as the week button says (the 0.66.0 playtest (proposal A): the list called it
  // optional). Stopgap: proposal B's plan check replaces this.
  if (f.planAsk && f.classicAsk) {
    owed.push({ key: 'plans', kind: 'plans', stamp: 'owed', title: 'The Classic', line: 'Nothing left to settle there', panel: 'plans' });
  } else if (f.planAsk) {
    owed.push({ key: 'plans', kind: 'plans', stamp: 'owed', title: 'Your plans', line: 'Play ahead stopped: answer your plans', panel: 'plans' });
  } else if (f.planWarnings > 0) {
    optional.push({ key: 'plans', kind: 'plans', stamp: 'optional', title: 'Your plans', line: f.planWarnings === 1 ? '1 plan needs a look' : `${f.planWarnings} plans need a look`, panel: 'plans' });
  }

  return [...owed, ...waiting, ...optional];
}
