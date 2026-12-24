// Star power in numbers (spec 2026-12-13): the Finish step's words for what each wrestler gains or loses.
import type { Constants } from '@payoff/constants';
import {
  alignMult, expectedNight, pairKey, PHASE_WEIGHTS, positionWeight, qbaseSolo, recommendedMinutes, splitTransfer,
  starPowerGain, TYPICAL_WORK_FACTOR, winTransfer, type BookerView, type CrowdState, type PositionLabel, type WinTransferInput,
} from '@payoff/engine';
export type SpFinish = 'clean' | 'dirty' | 'dq' | 'draw';

const WIN = { clean: 'with a clean win', dirty: 'with a dirty win', dq: 'winning by DQ' } as const;

export const SP_NOTE = 'Drawing Power before gains from the match itself.';

/** Easy one decimal, otherwise whole numbers. */
export const spNum = (x: number, easy: boolean): string => (easy ? x.toFixed(1) : String(Math.round(x)));

/** A signed change: "+10.5", "−10.5" (U+2212, as the heat column), or a bare "0" when it rounds to nothing. */
export const spSigned = (x: number, easy: boolean): string => {
  const n = spNum(Math.abs(x), easy);
  return Number(n) === 0 ? '0' : `${x < 0 ? '−' : '+'}${n}`;
};

export const spSides = (winner: string, loser: string, t: number, easy: boolean, loserChange = -t): [string, string] =>
  [`${winner} ${spSigned(t, easy)}`, `${loser} ${spSigned(loserChange, easy)}`];

export const spHead = (winner: string | null): string => (winner ? `Drawing Power, if ${winner} wins` : 'Drawing Power');

/** What the bout moves this week: the engine's own transfer (its falls, payoff and move factors), for each night it runs. */
export const spMoved = (nights: number, x: WinTransferInput, c: Constants): number => nights * winTransfer(x, c);

export const spNowAfter = (now: number, t: number, finish: SpFinish, easy: boolean): string =>
  Math.abs(t) < 0.05 || finish === 'draw' || spNum(now, easy) === spNum(now + t, easy) ? `Drawing Power ${spNum(now, easy)}` : `Drawing Power ${spNum(now, easy)} → ${spNum(now + t, easy)} ${WIN[finish]}`;


export interface PowerForm {
  age: number;
  nights: number;
  crowd?: CrowdState | undefined;
}
interface ExpectedHouse {
  attendance: number;
  local: (id: string) => { home: boolean; remembered: boolean };
}

/** Predict the two changes separately, using the booker's grades and the office's expected houses.
 * Later nights spend the expected remaining gap. No future mark, surprise or signature is known. */
export function powerForecast(view: BookerView, pair: readonly [string, string], winner: string, label: PositionLabel,
  minutes: number | undefined, houses: ExpectedHouse[], form: (id: string) => PowerForm, x: WinTransferInput, c: Constants) {
  const a = view.roster.find(r => r.id === pair[0])!, b = view.roster.find(r => r.id === pair[1])!;
  const face = a.alignment === 'face' ? a : b, heel = a.alignment === 'heel' ? a : b;
  const align = alignMult(face.est.face * (face.turnShare ?? 1), heel.est.heel * (heel.turnShare ?? 1), a.alignment === b.alignment);
  const heat = view.pairs.get(pairKey(a.id, b.id))?.estHeat ?? 1;
  const leader = Math.max(...view.roster.map(r => r.starPower));
  const perf = (r: typeof a) => {
    const solo = qbaseSolo(r.est);
    return PHASE_WEIGHTS.reduce((sum, weight, i) => sum + weight * solo[i]!, 0) * TYPICAL_WORK_FACTOR * align;
  };
  const win = winner === a.id ? a : b, lose = win === a ? b : a;
  const winnerPerf = perf(win), loserPerf = perf(lose);
  const split = x.finish === 'draw' ? null : splitTransfer(x, { winnerPerf, loserPerf, leader,
    minutes: minutes ?? recommendedMinutes(a, b, label, c), surprise: 0 }, c);
  function side(r: typeof a, other: typeof b, work: number) {
    const result = !split ? 0 : r === win ? 1 : -1;
    const { age, nights, crowd } = form(r.id);
    let state = crowd, power = r.starPower, change = 0;
    for (const house of houses) {
      const week = view.calendar.week;
      const { expected, expectedGain, facts } = expectedNight({
        week, ...house.local(r.id), age, nights, persona: r.est.persona, storytelling: r.est.storytelling,
        featured: label === 'main' || label === 'semi', result, upset: result > 0 && r.starPower < other.starPower,
        lostUpset: result < 0 && r.starPower > other.starPower && split?.quality !== 'good',
        squash: result < 0 && split?.quality === 'squash', goodLoss: result < 0 && split?.quality === 'good',
        signature: result > 0 && x.moveWin !== undefined, surprise: 0, power, leader,
        base: starPowerGain(work, house.attendance, positionWeight(label, c), heat),
      }, state, c);
      change += expected + (!split ? 0 : r === win ? split.win + c.WIN_BONUS * expectedGain : -split.loss);
      power += expected - expectedGain;
      state = { ...state, run: facts.run, badLosses: facts.badLosses, lastWeek: week, recent: [] };
    }
    return change;
  }
  return { winner: side(win, lose, winnerPerf), loser: side(lose, win, loserPerf) };
}
