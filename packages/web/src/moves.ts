/**
 * Signature moves on the page (D196 step 3): the move's name and kind, its two judgments as grades (D195), its record
 * as numbers, the road's line when a town catches on, and the feature bout's call. Pure, so it can be tested on its own.
 */
import {
  LETTER_BANDS, MOVE_CATCHING, MOVE_KNOWN, isFinish, letterBand, moveChoicesOf, moveDef, ringStyleOf, routineCall, seedMove,
  type MoveCall, type MoveKind, type Pronouns, type SignatureMove, type World,
} from '@payoff/engine';
import type { Difficulty } from './save';

/** The move's name as the reports print it: "airplane spin", "Boston crab". */
export const moveName = (id: string): string => moveDef(id)?.name ?? id.replace(/_/g, ' ');
const KIND: Record<MoveKind, string> = { hold: 'a hold', throw: 'a throw', strike: 'a strike', aerial: 'a high-flying move' };
/** The move's name as a billing prints it: "Airplane Spin", "Boston Crab". */
export const moveTitle = (id: string): string => moveName(id).replace(/(^|[\s-])([a-z])/g, (_, s: string, c: string) => s + c.toUpperCase());
/** The picture card's billing for a man who won a feud with his move (D196 step 4): "Master of the Airplane Spin". */
export const masterLine = (id: string): string => `Master of the ${moveTitle(id)}`;
/** What kind of move it is, in words: "a throw". */
export const moveKindWords = (id: string): string => { const k = moveDef(id)?.kind; return k ? KIND[k] : 'a move'; };

/**
 * His move as the office reads it: the one he works, or, under the move rules before the week seeds it (a new run's
 * first Office, a man just signed), the one he'd take up: Stan's first suggestion, as the engine will seed it.
 */
export function moveOf(world: World, id: string): SignatureMove | null {
  const x = world.wrestlers[id];
  if (!world.moves || !x) return null;
  if (x.move) return x.move;
  const ch = world.characters[id];
  if (!ch || !world.promotion?.roster.includes(id)) return null;
  const choices = moveChoicesOf(world.identity.seed, ch, ringStyleOf(world.identity.seed, ch, x.attraction?.kind === 'giant'));
  return seedMove(choices, x.careerMatches, world.towns.map((t) => t.id), world.week + 1);
}

/** Stan's other suggestion: the move a switch would take up. */
export const otherChoice = (m: SignatureMove): string => m.choices.find((c) => c !== m.id) ?? m.choices[1];

/**
 * A judgment (0–1: how surely he hits it, how well a town knows it) as a grade (D195): a letter on Easy and Normal, and
 * on Hard the office's range, a band either side ("B- to B+").
 */
export function moveGrade(x: number, level: Difficulty): string {
  const g = letterBand(Math.max(0, Math.min(1, x)) * 100);
  if (level !== 'hard') return g;
  const k = LETTER_BANDS.indexOf(g);
  return `${LETTER_BANDS[Math.max(0, k - 1)]} to ${LETTER_BANDS[Math.min(LETTER_BANDS.length - 1, k + 1)]}`;
}

/** A town's read of his move, in words. */
export type TownRead = 'knows it' | 'catching on' | 'has seen it' | 'hasn\'t seen it';
export function townRead(m: SignatureMove, townId: string): TownRead {
  const r = m.towns[townId] ?? 0;
  return r >= MOVE_KNOWN ? 'knows it' : r >= MOVE_CATCHING ? 'catching on' : r > 0 ? 'has seen it' : 'hasn\'t seen it';
}

/** Whether it's a finish in a town: sure enough in the ring, and known there. */
export const finishIn = (m: SignatureMove, townId: string): boolean => isFinish(m.reliability, m.towns[townId] ?? 0);

const times = (n: number) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);
/** His record with it, as numbers: "Tried in 14 bouts since week 12: hit it 10 times, won with it 3 times." */
export function moveRecord(m: SignatureMove, since: string): string {
  if (!m.tries) return `Not tried yet${since ? ` (he took it up ${since})` : ''}.`;
  return `Tried in ${m.tries} bout${m.tries === 1 ? '' : 's'} since ${since}: hit it ${times(m.hits)}, won with it ${m.wins ? times(m.wins) : 'never'}.`;
}

/** Where it's a finish, where it's catching on, in one line. */
export function moveTownsLine(m: SignatureMove, towns: ReadonlyArray<{ id: string; name: string }>, he: Pronouns): string {
  const list = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);
  const finish = towns.filter((t) => finishIn(m, t.id)).map((t) => t.name);
  const known = towns.filter((t) => !finishIn(m, t.id) && townRead(m, t.id) === 'knows it').map((t) => t.name);
  const catching = towns.filter((t) => townRead(m, t.id) === 'catching on').map((t) => t.name);
  const out: string[] = [];
  if (finish.length) out.push(`A finish in ${finish.length === towns.length ? 'every town' : list(finish)}.`);
  if (known.length) out.push(`${list(known)} ${known.length === 1 ? 'knows' : 'know'} it; ${he.he} isn't sure enough of it yet for it to finish there.`);
  if (catching.length) out.push(`Catching on in ${list(catching)}.`);
  if (!out.length) out.push(`No town knows it yet: it's ${he.his} to teach them, by hitting it where they can see.`);
  return out.join(' ');
}

/** The road's word when a town crosses a line (the `move_town` event): "Millbrook started hollering when Calder went for the airplane spin." */
export function moveTownLine(p: { wrestlerId?: string; move?: string; level?: string }, name: (id: string) => string, town: string, he: Pronouns): string {
  const who = name(p.wrestlerId ?? ''), mv = moveName(p.move ?? '');
  return p.level === 'known'
    ? `${town} knows ${who}'s ${mv} now: when ${he.he} hits it there, the crowd expects the finish.`
    : `${town} started hollering when ${who} went for the ${mv}. Try it again there.`;
}
/** A switch to Stan's other suggestion (the `move_change` event). */
export const moveChangeLine = (p: { wrestlerId?: string; from?: string; to?: string }, name: (id: string) => string, he: Pronouns): string =>
  `${name(p.wrestlerId ?? '')} will work on the ${moveName(p.to ?? '')} instead of the ${moveName(p.from ?? '')}; ${he.he} starts it over.`;

/** The feature bout's call on his move (D196): the booker's routine, try it, or save it. */
export type MoveChoice = 'booker' | MoveCall;
/** What the booker would do with the move in this town if left to him. */
export const bookerCall = (m: SignatureMove, townId: string, winsClean: boolean): MoveCall => routineCall(m.reliability, m.towns[townId] ?? 0, winsClean);
/**
 * What a call means for this bout, in a sentence: a try that would win it (he's booked to win clean), a known finish
 * hit in a bout he doesn't win (it costs the town's belief), or a save.
 */
export function callWords(call: MoveCall, m: SignatureMove, townId: string, winsClean: boolean, he: Pronouns): string {
  const mv = moveName(m.id);
  if (call === 'save') return finishIn(m, townId) ? `${he.He} keeps the ${mv} for a night that matters.` : `${he.He} doesn't go for the ${mv} tonight.`;
  if (winsClean) return `If ${he.he} hits the ${mv}, ${he.he} wins with it.`;
  return finishIn(m, townId)
    ? `${he.He} goes for the ${mv} and doesn't win: if ${he.he} hits it, the town sees its finish fail.`
    : `${he.He} goes for the ${mv} to show it off; it won't decide the bout.`;
}

/**
 * The Courier's how-he-won line (D196 step 4), as the 1950–52 reports put it: "Calder took the deciding fall with his
 * airplane spin in 14 minutes."
 */
export const fallLine = (winner: string, move: string, minutes: number, he: Pronouns): string =>
  `${winner} took the deciding fall with ${he.his} ${moveName(move)} in ${Math.round(minutes)} minute${Math.round(minutes) === 1 ? '' : 's'}.`;
/** The program's word on a man whose move the town knows going in: "Famed here for his airplane spin." */
export const programMoveLine = (move: string, he: Pronouns): string => `Famed here for ${he.his} ${moveName(move)}.`;
/** A master card's pitch: the feud he ended with it. */
export const masterPitch = (move: string, loser: string): string => `Took the deciding fall from ${loser} with the ${moveName(move)} to end their feud.`;
