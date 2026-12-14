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

/** The week's calls, ordered: owed, then waiting, then optional, each group in the order the week reaches them. */
export function callsFor(f: WeekFacts): Call[] {
  const owed: Call[] = [];
  const waiting: Call[] = [];
  const optional: Call[] = [];
  const beforeCards = f.step === 'renewal' || f.step === 'recovery' || f.step === 'owner';

  if (f.step === 'renewal') {
    owed.push({ key: 'renewal', kind: 'renewal', stamp: 'owed', title: f.who ? `Renewal — ${f.who}` : 'Renewals', line: 'A contract is up', panel: 'step', ...(f.who ? { who: f.who } : {}) });
  }
  if (f.step === 'recovery') {
    owed.push({ key: 'recovery', kind: 'recovery', stamp: 'owed', title: 'Recovery', line: 'Someone is hurt or worn down', panel: 'step' });
  }
  if (f.office) {
    owed.push({
      key: 'office', kind: 'office', stamp: 'owed', title: OFFICE_TITLE[f.office],
      line: f.office === 'changing' ? 'Confirm or undo them' : `${f.bookerName} needs your answer`,
      panel: f.step === 'owner' ? 'step' : 'office',
    });
  }
  if (f.step === 'cards' && f.call === 'open') {
    owed.push({ key: 'call', kind: 'call', stamp: 'owed', title: 'Call the main event', line: 'Pick the finish, or book every bout yourself', panel: 'call' });
  } else if (f.step === 'cards' && f.call === 'building') {
    owed.push({ key: 'call', kind: 'call', stamp: 'owed', title: 'Card in progress', line: 'Finish the card', panel: 'step' });
  } else if (beforeCards && (f.call === 'open' || f.call === 'building')) {
    waiting.push({ key: 'call', kind: 'call', stamp: 'waiting', title: 'Call the main event', line: f.step === 'renewal' ? 'After the deals' : 'After the office', panel: 'call' });
  }
  if (f.step === 'broadcast') {
    owed.push({ key: 'broadcast', kind: 'broadcast', stamp: 'owed', title: 'The broadcast pick', line: 'Choose what goes on air', panel: 'step' });
  } else if (f.broadcastLater) {
    waiting.push({ key: 'broadcast', kind: 'broadcast', stamp: 'waiting', title: 'The broadcast pick', line: 'After the card', panel: 'step' });
  }
  if (f.step === 'refusal') {
    owed.push({ key: 'refusal', kind: 'refusal', stamp: 'owed', title: f.who ? `Refusal — ${f.who}` : 'A refusal', line: 'A wrestler turned the booking down', panel: 'step', ...(f.who ? { who: f.who } : {}) });
  }

  for (const p of f.underpaid) {
    optional.push({ key: `underpaid:${p.id}`, kind: 'underpaid', stamp: 'optional', title: `Underpaid — ${p.name}`, line: 'Short on pay or sore about it', panel: 'office', who: p.name });
  }
  if (f.pricesDiffer) {
    optional.push({ key: 'prices', kind: 'prices', stamp: 'optional', title: 'Ticket prices', line: `${f.bookerName} suggests a different price`, panel: 'office' });
  }
  if (f.headliner) {
    optional.push({ key: 'headliner', kind: 'headliner', stamp: 'optional', title: 'December headliner', line: 'No headliner plan yet', panel: 'headliner' });
  }
  if (f.planWarnings > 0) {
    optional.push({ key: 'plans', kind: 'plans', stamp: 'optional', title: 'Your plans', line: f.planWarnings === 1 ? '1 plan needs a look' : `${f.planWarnings} plans need a look`, panel: 'plans' });
  }

  return [...owed, ...waiting, ...optional];
}
