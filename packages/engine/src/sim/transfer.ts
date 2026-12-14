import type { Constants } from '@payoff/constants';
import { starPowerTransfer } from '../dev/ratings';
import { PREMISE_PAYOFF } from '../rel/premise';
import type { CardKind, FallScore, FinishType } from '../model/types';
import { movePayoffLift } from './moves';
import { fallsTransfer } from './stipulation';

export interface WinTransferInput {
  sWinner: number;
  sLoser: number;
  finish: FinishType | 'no_contest';
  kind: CardKind;
  /** The falls score of a falls bout (a 2-0 sweep takes more, D207). */
  falls?: FallScore | undefined;
  /** The bout is the planned blowoff. */
  blowoff: boolean;
  /** At a blowoff, the premise's payoff was the result (D178). */
  paidOff: boolean;
  /** At a blowoff, the town's recognition of the move the winner took the deciding fall with (D196). */
  moveWin?: number | undefined;
}

/** What one win moves from loser to winner: the week's own sum, also what the booking page shows before it is played. */
export function winTransfer(x: WinTransferInput, c: Constants): number {
  const lift = (x.blowoff && x.paidOff ? 1 + PREMISE_PAYOFF : 1) * (x.blowoff && x.moveWin !== undefined ? movePayoffLift(x.moveWin) : 1);
  return lift * fallsTransfer(x.falls) * starPowerTransfer(x.sWinner, x.sLoser, x.finish, x.kind, c);
}
