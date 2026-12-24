/** Review 06. Explain the choices already on the sheet and the results that actually came back. */
import type { FinishType } from '@payoff/engine';
import type { WeekReport } from './report';
import type { Difficulty } from './save';

export const basics = {
  finish: ['Call the main event', 'A clean win can build a name. Dirty wins and disqualifications cost goodwill and leave room for a rematch. When time runs out, neither wrestler takes Drawing Power from the other. A rematch can settle it. Feud heat measures interest in the pair. It can change even when neither wrestler wins.'],
  price: ['Admission and expenses', 'A higher price earns more per seat but usually draws fewer people. Multiply paid attendance by admission for the gate. Add concessions and deduct payroll, rent, travel and other expenses to get net income. December money comes out when committed.'],
  card: ['Complete the card', 'The undercard gives newcomers experience without risking the main event. Booking a special attraction uses up a date. The booker fills the open slots around your locked bouts. Check the running order before approval.'],
  result: ['Read the results', 'Compare the call with the decision in the ring. Stars rate a bout. A draw and a clean win can earn the same stars and leave different business for next week. Check Goals for the result that counts.'],
} as const;

export const later = {
  injury: ['An injury', 'Check the dates lost before counting on a return. If a substitute worked, the result belongs to the pair who wrestled.', 'Check the next card for a replacement.'],
  contract: ['A pay dispute', 'A complaint concerns the current deal. A raise adds to weekly costs. Leaving a grievance unsettled can cost the office a wrestler.', 'Check the weekly payroll before offering a raise.'],
  refusal: ['A refused finish', 'The proposed loser objects. Changing the finish changes the result you asked for. Standing firm risks a different finish in the ring.', 'Check whether a change would also cancel the feud payoff.'],
  title: ['A championship opportunity', 'A title bout can crown a champion. A draw or disqualification leaves the belt where it was, even if vacant.', 'Check the title mark and choose a decisive finish to crown someone.'],
  major: ['A major show', 'Saturday has its own bill. The road card and Saturday can have different headliners. Approval covers both.', 'Check both running orders before approval.'],
  feud: ['The end of a feud', 'A blowoff settles a feud in the ring. A feud can also lapse or be dropped without a payoff. A quick repeat after a clean win can draw less interest.', 'Look for a fresh opponent in Feuds.'],
} as const;
export type Tip = keyof typeof later;

interface PickFacts { walk?: boolean; canDraw?: boolean; winner?: string; gain?: number; heat?: { now: number; after: number; ends: boolean } | null }
export function finishLesson(finish: FinishType | undefined, level: Difficulty, facts: PickFacts = {}): string {
  const { winner, gain, heat } = facts;
  if (!finish) return basics.finish[1];
  const result = facts.walk ? {
    clean: 'A clean win gives the crowd a clear answer. An upset can make a name. A wrestler who loses well gives up little Drawing Power.',
    dirty: 'A dirty win gives the winner less Drawing Power than a clean fall. The loser has grounds for a rematch.',
    dq: 'A disqualification settles little. The decision counts less for both wrestlers than a clean fall.',
    draw: 'A draw leaves room for a return. Both wrestlers can still gain Drawing Power from their work and the crowd’s reaction.',
  }[finish] : finish === 'draw' ? 'With no winner, neither wrestler takes Drawing Power from the other. The crowd may want a return.'
    : finish === 'dq' ? 'A disqualification gives a winner but settles little. The crowd takes a dim view of it. Less Drawing Power changes hands than on a clean fall.'
    : finish === 'dirty' ? 'A dirty win costs some goodwill with the crowd. The winner gains less Drawing Power than on a clean fall and the loser has grounds for a rematch.'
    : 'A clean win gives the crowd a clear answer. It can build the winner’s Drawing Power at the loser’s expense. Fewer people may want a rematch.';
  const swing = level === 'easy' && winner && gain !== undefined && finish !== 'draw'
    ? facts.walk ? `I expect ${winner} to ${gain < 0 ? 'lose' : 'gain'} about ${Math.abs(gain).toFixed(1)} Drawing Power this week, counting the crowd.`
      : `${winner} stands to gain about ${gain.toFixed(1)} Drawing Power from the wins alone this week.` : '';
  const interest = heat?.ends ? 'A blowoff ends the feud.' : heat && level === 'easy'
    ? `I expect feud heat to go from ${heat.now.toFixed(2)} to ${heat.after.toFixed(2)}.`
    : heat && level === 'standard' && Math.abs(heat.after - heat.now) > 0.05
      ? `I expect interest in a return to ${heat.after > heat.now ? 'rise' : 'fall'} with the feud’s heat.`
      : 'Feud heat tracks interest in another meeting.';
  const advice = level !== 'easy' || heat?.ends ? ''
    : finish === 'clean' ? facts.canDraw === false ? 'I’d use it to build a name.' : 'I’d use a draw to keep both names strong for a return.'
    : 'I’d use a clean fall when you want a clear decision.';
  return [result, swing, interest, advice].filter(Boolean).join(' ');
}

const count = (n: number) => Math.round(n).toLocaleString('en-US');
const cash = (cents: number) => '$' + count(cents / 100);
interface Admission { price: number; commitment?: number; crowd?: { low: number; mid: number; high: number } }
export function officeLesson(level: Difficulty, { price, commitment, crowd }: Admission): string {
  const estimate = !crowd || level === 'hard' ? '' : level === 'easy'
    ? ` At the office estimate of ${count(crowd.mid)} paid on the road, that’s about ${cash(price * Math.round(crowd.mid))} at the gate.`
    : ` The office puts road attendance at ${count(crowd.low)}–${count(crowd.high)}.`;
  const budget = commitment === undefined ? '' : ` Committing ${cash(commitment)} to December takes it out of this week’s cash. Production improves the show and promotion sells seats.`;
  return `Road admission is $${(price / 100).toFixed(2)}. A higher price earns more per seat but usually draws fewer people.${estimate} A smaller crowd also buys fewer concessions. The gate plus concessions still has to cover payroll, rent, travel and other expenses before you clear a net profit.${budget}`;
}

/** Quote the final call as the Courier recorded it. A delegated week can have no call or no forecast. */
export function reviewLesson(r: WeekReport, level: Difficulty): string[] {
  const lines: string[] = [];
  const call = r.call;
  if (call?.lead.length) lines.push(...(level === 'hard' ? call.lead.slice(0, 1) : call.lead));
  const mains = r.nights.flatMap(n => n.matches.filter(m => m.slot === 'main').map(m => ({ n, m })));
  // A single broken finish matters even when the rest of the loop went as planned.
  const pair = call?.heatPair;
  const called = pair ? mains.filter(({ m }) => m.ids && [...m.ids].sort().join('|') === pair) : [];
  const nights = called.length ? called : mains;
  const main = nights.find(({ m }) => m.broken) ?? nights.at(-1);
  if (main) {
    const { n, m } = main;
    const decision = m.finish === 'draw' ? 'a draw' : m.finish === 'no_contest' ? 'no contest' : !m.winner ? 'no decision'
      : `${m.winner} won${m.finish === 'dq' ? ' by disqualification' : m.finish === 'dirty' ? ' on a dirty finish' : m.finish === 'clean' ? ' clean' : ''}`;
    const rating = m.critic === null ? '' : ` · Critic ${m.critic}★`;
    lines.push(`${n.town} · ${m.a} against ${m.b} · ${decision}${rating}.`);
    if (!call && level !== 'hard') {
      const town = r.nights.find(x => x.kind === 'loop' && r.forecast?.towns?.[x.town]);
      if (town) {
        const f = r.forecast!.towns![town.town]!;
        const range = f.floorOnly ? 'at least ' + count(f.low) : count(f.low) + '–' + count(f.high);
        lines.push(`The office expected ${range} paid in ${town.town}. The house was ${count(town.attendance)}.`);
      }
    }
    if (m.broken) lines.push('The finish broke down. The decision in the ring counts.');
    if (m.blowoff) lines.push('That was the feud payoff. The feud is over.');
    else if (m.finish === 'draw') lines.push('The crowd saw no winner. A return could settle it. Neither wrestler took Drawing Power from the other, though both can earn it from the match itself.');
    else if (m.finish === 'clean' && m.winner) lines.push('A clean fall gave the crowd an answer. Demand for a return can cool even after a fine match.');
    else if (m.winner) lines.push('That finish leaves room for a rematch.');
    else lines.push('There was no winner to take Drawing Power from the opponent.');
  }
  const change = r.cashAfter - r.cashBefore;
  const spent = r.budget && !r.budget.adjusted ? `, including ${cash(r.budget.production + r.budget.promotion)} paid toward December` : '';
  lines.push(`Cash for the whole week ${change < 0 ? '−' : change ? '+' : ''}${cash(Math.abs(change))}${spent}.`);
  return lines;
}

export function tipsFor(r: WeekReport): Tip[] {
  const tips: Tip[] = [];
  if (r.injured) tips.push('injury');
  if (r.feudsEnded?.length || r.nights.some(n => n.matches.some(m => m.blowoff))) tips.push('feud');
  return tips;
}
