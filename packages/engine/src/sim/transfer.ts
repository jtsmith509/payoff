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

export interface BoutWork {
  winnerPerf: number;
  loserPerf: number;
  minutes: number;
  /** Actual stars less the booker's centre, zero if no forecast was possible. */
  surprise: number;
}

/** A squash takes precedence over the pair beating a low forecast. */
export function lossQuality(x: BoutWork, c: Constants): 'good' | 'squash' | 'ordinary' {
  if (x.minutes <= c.WALK_SHORT || x.winnerPerf - x.loserPerf >= c.WALK_PERF_GAP || x.loserPerf < c.WALK_WEAK) return 'squash';
  return x.loserPerf >= c.WALK_GOOD_PERF || x.surprise > 0 ? 'good' : 'ordinary';
}

/** In walk-v1 the payoff, move and sweep are prizes for the winner. Both sides still respect the finish. */
export function splitTransfer(x: WinTransferInput, work: BoutWork, c: Constants) {
  const gap = (x.sLoser - x.sWinner) / (x.sLoser + x.sWinner + 1);
  const win = winTransfer(x, c) * Math.max(0.1, 1 + c.WALK_WIN_GAP * gap + c.WALK_WIN_QUALITY * work.surprise);
  const quality = lossQuality(work, c);
  const share = quality === 'squash' ? 1 : quality === 'good' ? c.WALK_GOOD_LOSS : (1 + c.WALK_GOOD_LOSS) / 2;
  const loss = starPowerTransfer(x.sWinner, x.sLoser, x.finish, x.kind, c) * share;
  return { win, loss, quality };
}
