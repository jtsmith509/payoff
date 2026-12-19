import { namesFor, type RosterMoves } from './contracts';
/**
 * The Office's talent choices (D208): nobody is signed or released unless the owner chooses it. The office's own picks
 * are advice shown beside the choice, never a choice made in the owner's name. Pure, so the rule is tested.
 */

/** The office's proposed signing and release, or the owner's choices, by wrestler ID. */
export type TalentPicks = Readonly<RosterMoves>;

/**
 * An Office draft saved before this rule started with the office's picks filled in. On load, a pick that only echoes
 * the office's is dropped; a different choice is the owner's own and stays. `own` marks a draft already checked.
 */
export function clearEchoedPicks<T extends TalentPicks & { own?: boolean }>(draft: T, proposal: TalentPicks): T & { own: true } {
  if (draft.own) return draft as T & { own: true };
  return { ...draft, hire: draft.hire === proposal.hire ? null : draft.hire, release: draft.release === proposal.release ? null : draft.release, own: true };
}

/** What the office would do with the roster that the owner hasn't done, in one sentence; null when there's nothing. */
export function officeTalentAdvice(proposal: TalentPicks, draft: TalentPicks, nameOf: (id: string) => string): string | null {
  const sign = proposal.hire && !namesFor(draft, 'hire').includes(proposal.hire) ? `sign ${nameOf(proposal.hire)}` : null;
  const release = proposal.release && !namesFor(draft, 'release').includes(proposal.release) ? `release ${nameOf(proposal.release)}` : null;
  const moves = [sign, release].filter((x): x is string => !!x);
  return moves.length ? `The office would ${moves.join(' and ')}.` : null;
}

/**
 * Whether the owner changed the Office's answer: a television answer always counts, and otherwise the two answers are
 * compared whole, so the belt, the Saturday price, the visitor and the bids count too. Both answers must be built by the
 * same builder, which writes its keys in a fixed order.
 */
export function officeEdited(mine: unknown, stans: unknown, television: boolean): boolean {
  return television || JSON.stringify(mine) !== JSON.stringify(stans);
}
