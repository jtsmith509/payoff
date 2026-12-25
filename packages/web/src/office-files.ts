/**
 * The words on the Office's files (I519, backlog 211): who the booker would let go or sign, the best of those looking for
 * work, and the next to talk terms. Pure: the page supplies the facts, and a sentence is written only from a fact it has.
 * `**` marks what's set in bold.
 */
import type { Pronouns } from '@payoff/engine';

type Terms = { readonly guarantee: number; readonly points: number };
export interface FileMan {
  readonly id: string; readonly name: string; readonly x: Pronouns;
  readonly side: string | null; readonly style: string; readonly giant: boolean; readonly age: number | null; readonly power: number;
  /** How many on the roster draw more than him, of how many others. */ readonly above: number; readonly others: number;
  /** What he costs and brings in a week, in cents; absent where the level gives no figures. */ readonly figures?: { readonly cost: number; readonly brings: number };
  readonly deal?: Terms & { readonly endsWeek: number }; readonly ask?: Terms;
  /** His Drawing Power when his file was opened, and the month. */ readonly opening?: { readonly power: number; readonly month: string };
  readonly belt?: string; readonly feud?: string; /** In the match being built for the Classic. */ readonly december?: boolean;
  readonly unseen?: boolean; readonly listing?: string | null; readonly leaves?: string | null;
  /** What signing him takes from the opening allowance, in cents. */ readonly charge?: number;
  /** What the office thinks he's worth now, where the level says. */ readonly worth?: string | null;
}
export interface FileContext {
  readonly booker: string; readonly week: number; weekNo(week: number): string;
  /** What everybody together brings in for a dollar of pay; null where the level gives no figures. */ readonly everybody: number | null;
  readonly working: number; readonly wants: number; readonly matches: number; readonly people: 'men' | 'wrestlers'; readonly looking: number;
}
export interface FileWords { tab: string; who: string; why: string; but: string | null; act: string | null; no: string | null; done: string; after: string }

const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
const NTH = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth', 'thirteenth', 'fourteenth', 'fifteenth', 'sixteenth', 'seventeenth', 'eighteenth', 'nineteenth', 'twentieth'];
const word = (n: number) => WORDS[n] ?? String(n);
const Cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
const usd = (cents: number) => `$${Math.round(cents / 100).toLocaleString('en-US')}`;
const n = (x: number) => Math.round(x).toLocaleString('en-US');
const points = (p: number) => `${Number(p.toFixed(1))}¢`;
/** "Sam Wade’s", "Mr. Holmes’s"; straight quotes in a ring name become curled ones. */
const curl = (name: string) => name.replace(/"([^"]*)"/g, '“$1”').replace(/'/g, '’');
const owns = (name: string) => `${curl(name)}’s`;
/** What a dollar of pay brings in: "62¢", "$1.57". */
export const rateText = (r: number): string => (r < 0.995 ? `${Math.round(100 * r)}¢` : `$${r.toFixed(2)}`);

const KINDS: Readonly<Record<string, string>> = { technical: 'technician', brawler: 'brawler', power: 'powerhouse', aerial: 'high flyer', allRounder: 'all-rounder' };
const whoLine = (m: FileMan, draws: string | null) => Cap([
  [m.side && Cap(m.side), KINDS[m.style]].filter(Boolean).join(' '), m.giant ? 'a giant' : null, m.age, `draws ${n(m.power)}${draws ? `, ${draws}` : ''}`,
].filter((x) => x !== null && x !== '').join(' · '));
const onRoster = (m: FileMan) => (m.others < 3 ? null : m.above >= m.others ? 'the least you have' : ['the most you have', 'second on your roster', 'third on your roster'][m.above] ?? null);
const beside = (m: FileMan) => (m.others < 3 ? null : ['more than anybody you have', 'which only one of yours beats', 'which only two of yours beat'][m.above] ?? null);
const asks = (m: FileMan, bold = false) => (m.ask ? `${m.x.He} asks ${bold ? '**' : ''}${usd(m.ask.guarantee)} a week${bold ? '**' : ''} and ${points(m.ask.points)} of each gate dollar.` : null);
const on = (m: FileMan, he = m.x.He) => (m.deal ? `${he}’s on ${usd(m.deal.guarantee)} a week and ${points(m.deal.points)} of each gate dollar.` : null);
const join = (...xs: (string | null | undefined | false)[]) => xs.filter(Boolean).join(' ');

/** The best reason on file for keeping somebody the books would let go, or null. */
function reasonToKeep(m: FileMan, c: FileContext): string | null {
  const { he } = m.x, was = m.opening && Math.round(m.opening.power), now = Math.round(m.power);
  if (m.belt) return `${he} holds the ${m.belt}.`;
  if (m.december) return `${he}’s in the match you’re building for December.`;
  if (m.feud) return `${he}’s in the middle of a feud with ${curl(m.feud)}.`;
  if (c.people === 'men' && c.working % 2 === 0 && c.matches * 2 === c.working && c.matches > 1) return `without ${m.x.him} you have ${word(c.working - 1)} ${c.people} who can work, and that’s ${word(c.matches - 1)} matches instead of ${word(c.matches)}.`;
  if (was !== undefined && now > was) return `${m.age !== null && m.age <= 28 ? `${he}’s ${m.age}, and ` : ''}${he} draws ${now <= 1.15 * was ? 'a little ' : ''}more than ${he} did in ${m.opening!.month}, ${n(now)} against ${n(was)}.`;
  return null;
}
export function releaseFile(m: FileMan, c: FileContext): FileWords {
  const { he, him, His } = m.x, keep = reasonToKeep(m, c);
  return { tab: `${c.booker} would let ${him} go`, who: whoLine(m, onRoster(m)),
    why: m.figures && c.everybody !== null ? `${His} name brings in **${rateText(m.figures.brings / Math.max(1, m.figures.cost))} for every dollar** ${he}’s paid. Everybody together brings in ${rateText(c.everybody)}.`
      : `By the office’s books, nobody brings in less for what ${he}’s paid.`,
    but: keep && `**For keeping ${him}:** ${keep}`, act: `Let ${him} go`, no: `Keep ${him}`, done: 'Released',
    after: m.deal ? `That’s ${usd(m.deal.guarantee)} a week back, and ${points(m.deal.points)} of every gate dollar.` : `${m.x.He}’s gone once you confirm the office.` };
}
const signed = (m: FileMan, c: FileContext) => ({ act: `Sign ${m.x.him}`, done: 'Signed', after: `That makes ${word(c.working + 1)} who can work.` });
export function signFile(m: FileMan, c: FileContext): FileWords {
  const odd = c.people === 'men' && c.working % 2 === 1 && c.matches * 2 === c.working - 1 && c.matches > 0 && c.working + 1 < NTH.length;
  const against = [m.unseen ? `nobody here has seen ${m.x.him} work.` : null, m.listing ? `${m.listing}.` : null, m.leaves ? `${m.leaves}.` : null].filter((x): x is string => !!x);
  return { tab: `${c.booker} would sign ${m.x.him}`, who: whoLine(m, beside(m)),
    why: join(odd ? `**${Cap(word(c.working))} ${c.people} make ${word(c.matches)} match${c.matches === 1 ? '' : 'es'}. A${/^[aeiou]/.test(NTH[c.working + 1]!) ? 'n' : ''} ${NTH[c.working + 1]} makes ${word(c.matches + 1)}.**`
      : `**You have ${word(c.working)} ${c.people} who can work, and ${c.booker} wants ${word(Math.max(c.wants, c.working + 1))}.**`, asks(m),
    m.charge ? `Signing ${m.x.him} takes ${usd(m.charge)} of the opening allowance.` : null),
    but: against.length ? `${m.unseen ? '**Against:** ' : ''}${against.join(' ')}` : null, no: 'Not this week', ...signed(m, c) };
}
export function poolFile(m: FileMan, c: FileContext): FileWords {
  return { tab: c.looking === 1 ? 'The only one looking for work' : `${c.booker}’s pick of the ${c.looking} looking for work`, who: whoLine(m, beside(m)),
    why: join(asks(m, true), m.figures ? `${m.x.He}’d bring in about ${rateText(m.figures.brings / Math.max(1, m.figures.cost))} for every dollar.` : null,
      m.charge ? `Signing ${m.x.him} takes ${usd(m.charge)} of the opening allowance.` : null),
    but: `${c.booker} isn’t asking for anybody this week.`, no: null, ...signed(m, c) };
}
export function termsFile(m: FileMan, c: FileContext): FileWords {
  const was = m.opening && Math.round(m.opening.power);
  return { tab: 'Next to talk terms', who: whoLine(m, onRoster(m)), why: join(`**${m.x.His} deal runs out after week ${c.weekNo(m.deal!.endsWeek)}.**`, on(m)),
    but: join(was !== undefined && was !== Math.round(m.power) ? `${m.x.He} drew ${n(was)} in ${m.opening!.month}.` : null, m.worth ? `${m.worth}.` : null, `${m.x.He}’ll name a new price then.`), act: null, no: null, done: '', after: '' };
}
const ENDS = ['this week', 'next week', 'in two weeks', 'in three weeks', 'in four weeks'];
/** A deal that ends within four weeks, on one line; `more` is how many others do. */
export const dealLine = (m: FileMan, week: number, more: number): string => join(`**${owns(m.name)} deal ends ${ENDS[m.deal!.endsWeek - week] ?? 'soon'}.**`, `${m.x.He} draws ${n(m.power)}, and ${on(m, m.x.he)}`,
  more > 0 ? `${Cap(word(more))} more end${more === 1 ? 's' : ''} within the month.` : null);
/** What a no to the booker does. */
export const dropLine = (m: Pick<FileMan, 'name' | 'x'>, kind: 'hire' | 'release', booker: string): string =>
  `**${kind === 'release' ? `You kept ${m.x.him}` : 'You passed'}.** ${booker} won’t bring up ${curl(m.name)} again for a month, unless something changes.`;
/** The file's name with curled quotes, for its heading. */
export const fileName = curl;

type FileRole = 'release' | 'sign' | 'pool' | 'terms';
/**
 * Which files lie open on the desk: whoever the booker is asking about first, and one nobody is asking about beside him. A
 * no leaves a line where the file was for the rest of that week. With a letter to answer, his move waits on one line.
 */
export function deskFiles(x: { release: string | null; sign: string | null; /** His pick of those looking for work. */ liked: string | null; /** Whose deals run out next, soonest first. */ terms: readonly string[];
  /** Whether the player has said no: this week, or before and it still stands. */ said(id: string, kind: 'hire' | 'release'): 'now' | 'before' | null; letter: boolean; looked: string | null }): {
  files: { id: string; role: FileRole; small: boolean; kept: boolean }[]; waiting: { id: string; role: FileRole } | null } {
  const asks = ([['release', x.release], ['sign', x.sign]] as const).flatMap(([role, id]) => {
    const no = id === null ? 'before' : x.said(id, role === 'release' ? 'release' : 'hire');
    return id === null || no === 'before' ? [] : [{ id, role, small: false, kept: no === 'now' }];
  });
  if (x.letter) {
    const waiting = asks.find((a) => !a.kept && a.id !== x.looked) ?? null;
    return { files: asks.filter((a) => a !== waiting), waiting: waiting && { id: waiting.id, role: waiting.role } };
  }
  const free = (id: string | undefined | null) => (id && !asks.some((a) => a.id === id) ? id : null);
  const terms = free(x.terms.find(free)), liked = x.liked !== null && x.said(x.liked, 'hire') === null ? free(x.liked) : null;
  const beside = ([['terms', terms], ['pool', liked]] as const).flatMap(([role, id]) => (id ? [{ id, role, kept: false }] : []));
  if (asks.length) return { files: [...asks, ...(asks.some((a) => a.role === 'sign') ? beside.filter((b) => b.role === 'terms') : beside.slice(-1)).map((b) => ({ ...b, small: true }))], waiting: null };
  return { files: beside.map((b, i) => ({ ...b, small: i > 0 })), waiting: null };
}
