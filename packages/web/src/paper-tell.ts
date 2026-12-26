/** Prints one of the paper's stories (paper-stories.ts) from its facts. A saved paper keeps the facts, so it always reads the same. */
import { mentions } from './courier';
import { PAPER_STORIES } from './paper-stories';

export type Facts = Readonly<Record<string, string | number>>;
/** The marks that stand for people. Their full names are saved. */
export const PEOPLE = ['a', 'b', 'p', 'q'] as const;

const ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const TENS = '. ten twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
const ORDER: Readonly<Record<string, string>> = { one: 'first', two: 'second', three: 'third', five: 'fifth', eight: 'eighth', nine: 'ninth', twelve: 'twelfth' };
const cap = (s: string) => s.replace(/^./, (c) => c.toUpperCase());
export function numberWords(n: number): string {
  if (n >= 200) return n.toLocaleString('en-US');
  if (n >= 100) return n === 100 ? 'a hundred' : `a hundred and ${numberWords(n - 100)}`;
  return n < 20 ? ONES[n]! : TENS[Math.floor(n / 10)]! + (n % 10 ? `-${ONES[n % 10]!}` : '');
}
export const timesWords = (n: number): string => n === 1 ? 'once' : n === 2 ? 'twice' : `${numberWords(n)} times`;
export function ordinal(n: number): string {
  if (n >= 200) return `${n.toLocaleString('en-US')}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
  return numberWords(n).replace(/[a-z]+$/, (last) => ORDER[last] ?? `${last.replace(/y$/, 'ie')}th`);
}
/** Quarter stars the way people say them, with the word or without it. */
export function starWords(n: number, bare = false): string {
  const whole = Math.floor(n), part = ['', 'a quarter', 'a half', 'three quarter'][Math.round((n - whole) * 4)]!;
  if (bare) return whole ? numberWords(whole) + (part && ` and ${part}${part.startsWith('three') ? 's' : ''}`) : part || 'none';
  if (!whole) return part === 'a half' ? 'half a star' : part ? `${part}${part.startsWith('three') ? 's' : ''} of a star` : 'no stars';
  if (whole === 1) return part ? `a star and ${part}${part.startsWith('three') ? 's' : ''}` : 'one star';
  return `${numberWords(whole)}${part && ` and ${part}`} stars`;
}

/** One mark's words: {n} a number in words, {N} with a capital, {#n} figures, {x:n} how many times, {o:n} which one, {p:n} one decimal, {0:n} "nothing" for none, {*n} stars, {+n} without the word. */
function word(pre: string, how: string | undefined, key: string, v: Facts): string {
  const x = v[key.toLowerCase()] ?? '';
  if (typeof x === 'string') return key < 'a' ? cap(x) : x;
  const said = pre === '#' ? x.toLocaleString('en-US') : pre === '*' ? starWords(x) : pre === '+' ? starWords(x, true)
    : how === 'x' ? timesWords(x) : how === 'o' ? ordinal(x) : how === 'p' ? (Math.round(x * 10) / 10).toFixed(1) : how === '0' && !x ? 'nothing' : numberWords(x);
  return key < 'a' ? cap(said) : said;
}
export const fill = (text: string, v: Facts) => text
  .replace(/\[([a-z])\?([^|\]]*)\|([^\]]*)\]/g, (_, key: string, yes: string, no: string) => (v[key] ? yes : no))
  .replace(/\{([#*+]?)(?:([xop0]):)?([a-zA-Z])\}/g, (_, pre: string, how: string | undefined, key: string) => word(pre, how, key, v));

/** The names of the people a story is about. */
export const peopleIn = (v: Facts): string[] => PEOPLE.map((k) => v[k]).filter((x): x is string => typeof x === 'string');

export const tell = (n: number, v: Facts): { headline: string; story: string } => tellAs(PAPER_STORIES[n - 1]!, v);
export function tellAs([head, text]: readonly [string, string], v: Facts): { headline: string; story: string } {
  const names = peopleIn(v);
  // A headline has room for the short name only, so its names read as if the story had already said them in full.
  const brief = mentions(names, true);
  brief(names.join('. '));
  return { headline: brief(fill(head, v)), story: mentions(names, true)(fill(text, v)) };
}
