/**
 * The mail as paper (Parking lot 73): a rendered piece of mail is one of five 1952 documents, each with that document's
 * parts as plain data (no HTML), plus what a row in the Inbox's pile shows: its date, subject and sender. The page draws
 * each kind; a report saves it.
 */

export type PaperKind = 'letter' | 'memo' | 'slip' | 'wire' | 'clipping';

/** What every paper shows on its row in the pile. */
interface Row {
  readonly kind: PaperKind;
  /** The civil date it bears: "March 14, 1952" (empty only on an old save's item with no week to date it by). */
  readonly date: string;
  readonly subject: string;
  readonly from: string;
}

/** A business letter (stations, networks): letterhead to typist's initials. */
export interface LetterPaper extends Row {
  readonly kind: 'letter';
  readonly letterhead: { readonly name: string; readonly sub: string; readonly address: string };
  readonly inside: readonly string[];
  readonly salutation: string;
  readonly paragraphs: readonly string[];
  readonly close: string;
  /** The handwritten signature (empty on an old save's letter). */
  readonly signature: string;
  readonly signer: string;
  readonly title: string;
  /** "WB:jt": the signer's initials and the typist's. */
  readonly initials: string;
}

/** The booker's inter-office memorandum. */
export interface MemoPaper extends Row {
  readonly kind: 'memo';
  readonly office: string;
  readonly to: string;
  readonly fromName: string;
  readonly re: string;
  readonly paragraphs: readonly string[];
  /** The booker's handwritten initial. */
  readonly initial: string;
}

export type SlipBox = 'telephoned' | 'please_call' | 'called' | 'will_call';
/** A "While You Were Out" slip from the switchboard. */
export interface SlipPaper extends Row {
  readonly kind: 'slip';
  readonly for: string;
  readonly time: string;
  readonly caller: string;
  readonly of: string;
  readonly phone: string;
  readonly boxes: readonly SlipBox[];
  readonly message: string;
  readonly takenBy: string;
}

/** A telegram: the stamp, the routing line, the message on pasted strips, signed. */
export interface WirePaper extends Row {
  readonly kind: 'wire';
  readonly stamp: string;
  readonly routing: string;
  readonly to: string;
  readonly strips: readonly string[];
  readonly signed: string;
}

/** A clipping from a town paper. */
export interface ClippingPaper extends Row {
  readonly kind: 'clipping';
  readonly paper: string;
  readonly headline: string;
  readonly deck?: string;
  readonly story: readonly string[];
}

export type Paper = LetterPaper | MemoPaper | SlipPaper | WirePaper | ClippingPaper;

/** The kind of paper as a row names it. */
export const PAPER_KIND_LABEL: Readonly<Record<PaperKind, string>> = { letter: 'Letter', memo: 'Memo', slip: 'Phone message', wire: 'Telegram', clipping: 'Clipping' };

const at = (s: string, date: string) => (date ? `${s} · ${date}` : s);

/** A paper as one line of text: for a list's summary, a test, or the text a report keeps beside it. */
export function paperText(p: Paper): { masthead: string; headline: string; body: string } {
  switch (p.kind) {
    case 'letter': return { masthead: at(p.letterhead.name, p.date), headline: p.subject, body: p.paragraphs.join('\n\n') };
    case 'memo': return { masthead: at(`Memo · from ${p.fromName}`, p.date), headline: `Re: ${p.re}`, body: p.paragraphs.join('\n\n') };
    case 'slip': return { masthead: at('While you were out', p.date), headline: `${p.caller}${p.of ? `, ${p.of},` : ''} called`, body: p.message };
    case 'wire': return { masthead: at(`Telegram · from ${p.signed}`, p.date), headline: p.subject, body: p.strips.join(' ') };
    case 'clipping': return { masthead: at(p.paper, p.date), headline: p.headline, body: [p.deck, ...p.story].filter(Boolean).join('\n\n') };
  }
}

const isStr = (x: unknown): x is string => typeof x === 'string';
const isStrs = (x: unknown): x is readonly string[] => Array.isArray(x) && x.every(isStr);
const STR_FIELDS: Readonly<Record<PaperKind, readonly string[]>> = {
  letter: ['salutation', 'close', 'signature', 'signer', 'title', 'initials'],
  memo: ['office', 'to', 'fromName', 're', 'initial'],
  slip: ['for', 'time', 'caller', 'of', 'phone', 'message', 'takenBy'],
  wire: ['stamp', 'routing', 'to', 'signed'],
  clipping: ['paper', 'headline'],
};
const LIST_FIELDS: Readonly<Record<PaperKind, readonly string[]>> = { letter: ['inside', 'paragraphs'], memo: ['paragraphs'], slip: ['boxes'], wire: ['strips'], clipping: ['story'] };

/** A saved paper's shape, as a save is validated: the kind known and every part the kind draws of the right type. */
export function isPaper(x: unknown): x is Paper {
  if (!x || typeof x !== 'object') return false;
  const o = x as Record<string, unknown>;
  const kind = o.kind as PaperKind;
  if (!isStr(kind) || !(kind in STR_FIELDS) || !isStr(o.date) || !isStr(o.subject) || !isStr(o.from)) return false;
  if (!STR_FIELDS[kind].every((f) => isStr(o[f])) || !LIST_FIELDS[kind].every((f) => isStrs(o[f]))) return false;
  if (kind === 'letter') { const l = o.letterhead as Record<string, unknown> | undefined; return !!l && isStr(l.name) && isStr(l.sub) && isStr(l.address); }
  if (kind === 'clipping') return o.deck === undefined || isStr(o.deck);
  return true;
}

/**
 * An item from a report saved before the paper (its masthead, headline and body only), drawn on its channel's paper with
 * all its old text: a clipping, the booker's memo, a phone slip or a station's letter. Anything else reads as a memo.
 */
export function legacyPaper(it: { readonly channel?: string; readonly masthead: string; readonly headline: string; readonly body: string }, date: string): Paper {
  const head = it.masthead.split(' · ')[0] ?? it.masthead;
  switch (it.channel) {
    case 'sports_page':
      return { kind: 'clipping', date, subject: it.headline, from: head, paper: head, headline: it.headline, story: [it.body] };
    case 'phone_call':
      return { kind: 'slip', date, subject: it.headline, from: it.headline.replace(/ called.*$/, ''), for: 'The Boss', time: '', caller: it.headline.replace(/ called.*$/, ''), of: '', phone: '', boxes: ['telephoned', 'please_call'], message: it.body, takenBy: '' };
    case 'tv_letter':
      return { kind: 'letter', date, subject: it.headline, from: head, letterhead: { name: it.masthead, sub: '', address: '' }, inside: [], salutation: '', paragraphs: [it.body], close: '', signature: '', signer: '', title: '', initials: '' };
    default: {
      const from = /from (.+?)(?: · |$)/.exec(it.masthead)?.[1] ?? '';
      const re = it.headline.replace(/^Re: /, '');
      return { kind: 'memo', date, subject: re, from, office: '', to: 'The Boss', fromName: from, re, paragraphs: [it.body], initial: from.charAt(0) };
    }
  }
}
