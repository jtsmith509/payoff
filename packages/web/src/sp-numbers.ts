// Star power in numbers (spec 2026-12-13): the Finish step's words for what each wrestler gains or loses.
import type { Constants } from '@payoff/constants';
import { winTransfer, type WinTransferInput } from '@payoff/engine';
export type SpFinish = 'clean' | 'dirty' | 'dq' | 'draw';

const WIN = { clean: 'with a clean win', dirty: 'with a dirty win', dq: 'winning by DQ' } as const;

export const SP_NOTE = 'Star power before what the match itself earns them.';

/** Easy one decimal, otherwise whole numbers. */
export const spNum = (x: number, easy: boolean): string => (easy ? x.toFixed(1) : String(Math.round(x)));

/** A signed change: "+10.5", "−10.5" (U+2212, as the heat column), or a bare "0" when it rounds to nothing. */
export const spSigned = (x: number, easy: boolean): string => {
  const n = spNum(Math.abs(x), easy);
  return Number(n) === 0 ? '0' : `${x < 0 ? '−' : '+'}${n}`;
};

export const spSides = (winner: string, loser: string, t: number, easy: boolean): [string, string] =>
  [`${winner} ${spSigned(t, easy)}`, `${loser} ${spSigned(-t, easy)}`];

export const spHead = (winner: string | null): string => (winner ? `Star Power, if ${winner} wins` : 'Star Power');

/** What the bout moves this week: the engine's own transfer (its falls, payoff and move factors), for each night it runs. */
export const spMoved = (nights: number, x: WinTransferInput, c: Constants): number => nights * winTransfer(x, c);

export const spNowAfter = (now: number, t: number, finish: SpFinish, easy: boolean): string =>
  t < 0.05 || finish === 'draw' || spNum(now, easy) === spNum(now + t, easy) ? `Star power ${spNum(now, easy)}` : `Star power ${spNum(now, easy)} → ${spNum(now + t, easy)} ${WIN[finish]}`;
