/**
 * The story endings' cash line and loss headings (copy audit §1, Version 231). The cash line takes its pass or fail
 * from the judge's cash goal, says "Broke even" for an exact tie, and keeps cents that rounding to dollars would erase.
 * A loss heading names the miss that decided the story.
 */

/** Dollars from cents, whole dollars unless rounding would turn a real amount into $0. */
export function amount(cents: number): string {
  const c = Math.abs(cents);
  return c > 0 && Math.round(c / 100) === 0 ? `$${(c / 100).toFixed(2)}` : `$${Math.round(c / 100).toLocaleString('en-US')}`;
}

/** The ending's cash figure and its tone: the judge's verdict when the story has a cash goal (`met`), else the sign. */
export function cashCell(gained: number, met?: boolean): { text: string; tone: 'good' | 'bad' | 'even' } {
  const text = gained === 0 ? 'Broke even' : `${gained > 0 ? '+' : '−'}${amount(gained)}`;
  const tone = met !== undefined ? (met ? 'good' : 'bad') : gained > 0 ? 'good' : gained < 0 ? 'bad' : 'even';
  return { text, tone };
}

interface Goal { readonly id: string; readonly met: boolean; readonly detail: string }
const missed = (goals: readonly Goal[], id: string): Goal | undefined => goals.find((g) => g.id === id && !g.met);

/**
 * The First Champion's heading. Losses lead with the decisive miss: the crowning, then the defense (none held, or
 * held and short), then the cash. The engine's defense detail starts "no champion defended" when no title match ran.
 */
export function championHeading(x: {
  won: boolean; folded: boolean; titled: boolean; crowned: boolean; goals: readonly Goal[]; gained: number; defenseMonth: string;
}): string {
  if (x.won) return 'The territory has its champion';
  if (x.folded) return 'The promotion went out of business';
  if (!x.titled) return 'The territory never had a champion';
  if (!x.crowned) return 'The belt never found its champion';
  const defense = missed(x.goals, 'defense');
  if (defense) return /^no champion defended/.test(defense.detail) ? `No title defense in ${x.defenseMonth}` : 'The first defense fell short';
  if (missed(x.goals, 'cash')) return x.gained === 0 ? 'The office broke even' : x.gained < 0 ? `The office lost ${amount(x.gained)}` : 'The office finished behind';
  return 'The first defense fell short';
}

/** The Television Bids' heading: a short Classic says by how much (or that it didn't run), not who to blame. */
export function bidsHeading(x: { won: boolean; folded: boolean; left: string; houseMet: boolean; classicGate: number | undefined; floor: number }): string {
  if (x.folded) return 'The promotion went out of business';
  if (x.won) return `The deal left ${x.left}`;
  if (x.houseMet) return 'The Classic held, but the deal didn\'t pay';
  if (x.classicGate === undefined) return 'The Classic didn\'t run';
  return `The Classic fell ${amount(Math.max(0, x.floor - x.classicGate))} short`;
}
