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
    owed.push({ key: 'renewal', kind: 'renewal', stamp: 'owed', title: f.who ? `Renewal — ${f.who}` : 'Renewals', line: 'A contract is up', panel: 'step', ...(f.who ? { who: f.who } : {}), ...(f.renewalKey ? { letter: `renewal:${f.renewalKey}` } : {}) });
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
    waiting.push({ key: 'office', kind: 'office', stamp: 'waiting', title: OFFICE_TITLE[f.officeNext], line: f.step === 'renewal' ? 'After the deals' : 'After the broken finish', panel: 'office' });
  }
  if (f.step === 'cards' && f.call === 'open') {
    owed.push({ key: 'call', kind: 'call', stamp: 'owed', title: 'Call the main event', line: 'Pick the finish, or book every bout yourself', panel: 'call' });
  } else if (f.step === 'cards' && f.call === 'building') {
    owed.push({ key: 'call', kind: 'call', stamp: 'owed', title: 'Card in progress', line: 'Finish the card', panel: 'step', tab: 'card' });
  } else if (beforeCards && (f.call === 'open' || f.call === 'building')) {
    const line = f.step === 'owner' || f.officeNext ? 'After the office' : f.step === 'renewal' ? 'After the deals' : 'After the broken finish';
    waiting.push({ key: 'call', kind: 'call', stamp: 'waiting', title: 'Call the main event', line, panel: 'call' });
  }
  if (f.step === 'broadcast' && own) {
    owed.push({ key: 'broadcast', kind: 'broadcast', stamp: 'owed', title: 'The broadcast pick', line: 'Choose what goes on air', panel: 'step' });
  } else if (f.broadcastLater && f.step !== 'broadcast') {
    waiting.push({ key: 'broadcast', kind: 'broadcast', stamp: 'waiting', title: 'The broadcast pick', line: f.step === 'refusal' ? 'After the refusal' : 'After the card', panel: 'step' });
  }
  if (f.step === 'refusal' && own) {
    owed.push({ key: 'refusal', kind: 'refusal', stamp: 'owed', title: f.who ? `Refusal — ${f.who}` : 'A refusal', line: 'A wrestler turned the booking down', panel: 'step', ...(f.who ? { who: f.who } : {}), ...(f.refusalKey ? { letter: `refusal:${f.refusalKey}` } : {}) });
  }

  // The underpaid (the 0.66.0 playtest: six identical calls by week 28): the champion's own call, then one wrestler's
  // own, or the rest as one call to the Office's list.
  const one = (p: WeekFacts['underpaid'][number], line: string): Call =>
    ({ key: `underpaid:${p.id}`, kind: 'underpaid', stamp: 'optional', title: `Underpaid — ${p.name}`, line, panel: 'office', who: p.name, letter: `underpaid:${p.id}` });
  const champ = f.underpaid.filter((p) => p.champ), rest = f.underpaid.filter((p) => !p.champ);
  for (const p of champ) optional.push(one(p, p.sore ? 'The champion is sore about the pay' : 'The champion is short on pay'));
  if (rest.length === 1) optional.push(one(rest[0]!, rest[0]!.sore ? 'Sore about the pay' : 'Short on pay'));
  else if (rest.length > 1) {
    const sore = rest.filter((p) => p.sore).length, short = rest.length - sore;
    const parts = [sore ? `${countWord(sore)} ${sore === 1 ? 'is' : 'are'} sore about it` : '', short ? `${countWord(short)} ${short === 1 ? 'is' : 'are'} short on pay` : ''].filter(Boolean);
    const line = parts.join(', ');
    optional.push({ key: 'underpaid', kind: 'underpaid', stamp: 'optional', title: `${cap(countWord(rest.length))} wrestlers want more money`, line: cap(line), panel: 'office', letter: 'underpaid' });
  }
  if (f.pricesDiffer) {
    optional.push({ key: 'prices', kind: 'prices', stamp: 'optional', title: 'Ticket prices', line: `${f.bookerName} suggests a different price`, panel: 'office', letter: 'prices' });
  }
  if (f.headliner) {
    optional.push({ key: 'headliner', kind: 'headliner', stamp: 'optional', title: 'December headliner', line: 'No headliner plan yet', panel: 'headliner' });
  }
  // A Play ahead stop on a plan is owed, as the week button says (the 0.66.0 playtest (proposal A): the list called it
  // optional). Stopgap: proposal B's plan check replaces this.
  if (f.planAsk) {
    owed.push({ key: 'plans', kind: 'plans', stamp: 'owed', title: 'Your plans', line: 'Play ahead stopped: answer your plans', panel: 'plans' });
  } else if (f.planWarnings > 0) {
    optional.push({ key: 'plans', kind: 'plans', stamp: 'optional', title: 'Your plans', line: f.planWarnings === 1 ? '1 plan needs a look' : `${f.planWarnings} plans need a look`, panel: 'plans' });
  }

  return [...owed, ...waiting, ...optional];
}
