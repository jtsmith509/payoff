/**
 * What the paper needs that no item stores (Parking lot 73, display only): the people who type, sign and take messages,
 * a station's street and telephone exchange, a rival office's home town, a clock time, a wire's routing code. Each is
 * made up from a stable id, so the same paper always reads the same, and none of it reaches the engine or a save.
 */
import { RngStream, drawName, drawWomanName, seedKeyedStream } from '@payoff/engine';
import type { LetterPaper } from './paper';

/** A seed as the keyed streams accept it: every other character spelled by its code. */
const key = (seed: string) => [...seed].map((c) => (/[A-Za-z0-9_.-]/.test(c) ? c : `/${c.charCodeAt(0).toString(16)}`)).join('') || '_';
const stream = (seed: string) => new RngStream(seedKeyedStream(0, 'naming', key(seed)));
/** A stable whole number in [0, n) from a seed. */
const pick = (seed: string, n: number) => stream(seed).nextUint32() % n;
const choose = <T>(seed: string, xs: readonly T[]): T => xs[pick(seed, xs.length)]!;

/** A man's name of the time, never one already in `taken` (the world's names, and those this paper already used). */
export function madeUpName(seed: string, taken: ReadonlySet<string>): string {
  return drawName(stream(`name:${seed}`), taken);
}

/** A woman's name of the time (a switchboard operator, a typist), never one already in `taken`. */
export function madeUpWomanName(seed: string, taken: ReadonlySet<string>): string {
  return drawWomanName(stream(`woman:${seed}`), taken);
}

/** "Walt Becker" → "WB". */
export const initialsOf = (name: string): string => name.split(/\s+/).filter(Boolean).map((w) => w.charAt(0).toUpperCase()).join('');

const STREETS = ['Front Street', 'Main Street', 'State Street', 'Market Street', 'Water Street', 'Broad Street', 'Center Street', 'Commerce Street', 'Union Avenue', 'Grand Avenue', 'Elm Street', 'Washington Avenue'];
/** "1140 Front Street". */
export const streetAddress = (seed: string): string => `${100 + pick(`street-no:${seed}`, 1800)} ${choose(`street:${seed}`, STREETS)}`;

/** The exchange names of the time, spelled out before the number. */
const EXCHANGES = ['MAin', 'ATlantic', 'CEntral', 'FRanklin', 'GArfield', 'HUdson', 'LIncoln', 'MOhawk', 'PLaza', 'REgent', 'TRinity', 'WAbash'];
/** "MAin 4-2210". */
export const exchange = (seed: string): string => `${choose(`exch:${seed}`, EXCHANGES)} ${2 + pick(`exch-d:${seed}`, 8)}-${String(pick(`exch-n:${seed}`, 10_000)).padStart(4, '0')}`;

/** A clock time between two minutes of the day, on the five minutes: "10:40 a.m.". */
export function clockTime(seed: string, from: number, to: number): string {
  const m = from + 5 * pick(`time:${seed}`, Math.max(1, Math.floor((to - from) / 5)));
  const h = Math.floor(m / 60), mm = m % 60;
  return `${((h + 11) % 12) + 1}:${String(mm).padStart(2, '0')} ${h < 12 ? 'a.m.' : 'p.m.'}`;
}

/** A wire's routing line: "NB214 PD". */
export const routingCode = (seed: string): string => `${choose(`route-a:${seed}`, ['NB', 'NA', 'CB', 'CA', 'DL', 'SB'])}${10 + pick(`route-n:${seed}`, 290)} ${choose(`route-b:${seed}`, ['PD', 'PD', 'NL', 'DL'])}`;

/** Towns no scenario uses, for an office the game names but never places. */
const RIVAL_TOWNS = ['Ashbury', 'Bellport', 'Calloway', 'Dunmore', 'Easton Falls', 'Granger', 'Halston', 'Kirby Junction', 'Marlow', 'New Bethel', 'Redfield', 'Stanbridge', 'Tolland', 'Wexley', 'Clayburn', 'Oakhurst'];
/** A rival office's home town, from its id: never one of the game's towns. */
export function rivalTown(seed: string, gameTowns: ReadonlySet<string>): string {
  const open = RIVAL_TOWNS.filter((t) => !gameTowns.has(t));
  return open.length ? choose(`rival:${seed}`, open) : 'the West';
}

/**
 * A business letter from an organisation to the promotion: letterhead, inside address, "Dear Sir:", the paragraphs,
 * "Very truly yours," and the signer (made up from the seed) with his title and a typist's initials.
 */
export function letterFrom(o: {
  readonly seed: string; readonly org: string; readonly sub: string; readonly town: string; readonly signerTitle: string;
  readonly to: { readonly name: string; readonly building: string; readonly town: string };
  readonly date: string; readonly subject: string; readonly paragraphs: readonly string[]; readonly taken: ReadonlySet<string>;
}): LetterPaper {
  const signer = madeUpName(`signer:${o.seed}`, o.taken);
  const typist = madeUpWomanName(`typist:${o.seed}:${o.subject}`, new Set([...o.taken, signer]));
  return {
    kind: 'letter', date: o.date, subject: o.subject, from: o.org,
    letterhead: { name: o.org, sub: o.sub, address: `${streetAddress(o.seed)} · ${o.town} · ${exchange(o.seed)}` },
    inside: [o.to.name, o.to.building, o.to.town].filter(Boolean),
    salutation: 'Dear Sir:', paragraphs: o.paragraphs, close: 'Very truly yours,',
    signature: signer, signer, title: o.signerTitle, initials: `${initialsOf(signer)}:${initialsOf(typist).toLowerCase()}`,
  };
}
