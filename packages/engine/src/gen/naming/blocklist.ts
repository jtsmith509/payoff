/** Matching a generated name against the blocked lists (`blocked-names.ts`, which holds nothing but the lists). */
import {
  REAL_WRESTLING_PEOPLE, REAL_FAMOUS_PEOPLE, REAL_RING_NAMES, BLOCKED_NICKNAMES, REAL_PROMOTIONS, BLOCKED_ORG_PHRASES,
  BLOCKED_ACRONYMS, REAL_VENUES, BLOCKED_VENUE_WORDS, REAL_EVENTS, REAL_PROMOTER_SURNAMES, FORBIDDEN_PERSONA_WORDS,
} from './blocked-names';
import { keyWords, nameKey } from './text';

export * from './blocked-names';

// ---- matching ------------------------------------------------------------

const keySet = (xs: readonly string[]): ReadonlySet<string> => new Set(xs.map(nameKey));

const PEOPLE_KEYS = keySet([...REAL_WRESTLING_PEOPLE, ...REAL_FAMOUS_PEOPLE]);
const RING_KEYS = keySet(REAL_RING_NAMES);
const NICKNAME_KEYS = [...keySet(BLOCKED_NICKNAMES)];
const PROMOTION_KEYS = keySet(REAL_PROMOTIONS);
const ORG_PHRASE_KEYS = [...keySet(BLOCKED_ORG_PHRASES)];
const ACRONYMS: ReadonlySet<string> = new Set(BLOCKED_ACRONYMS);
const VENUE_KEYS = keySet(REAL_VENUES);
const VENUE_WORD_KEYS = [...keySet(BLOCKED_VENUE_WORDS)];
const EVENT_KEYS = keySet(REAL_EVENTS);
const PROMOTER_SURNAME_KEYS = keySet(REAL_PROMOTER_SURNAMES);
const PERSONA_WORD_KEYS = [...keySet(FORBIDDEN_PERSONA_WORDS)];

/** True when `phrase` (a key) occurs in `key` as whole words. */
export function containsPhrase(key: string, phrase: string): boolean {
  return ` ${key} `.includes(` ${phrase} `);
}

const stripThe = (k: string): string => (k.startsWith('the ') ? k.slice(4) : k);

/** A real famous person's name (case-insensitive, punctuation-insensitive). */
export function isBlockedPersonName(fullName: string): boolean {
  return PEOPLE_KEYS.has(nameKey(fullName));
}

/**
 * A ring name that reproduces a real wrestler, a famous ring name or gimmick,
 * or a famous non-wrestling figure. Checks the whole name, the name without
 * its quoted nickname, the nickname plus surname ("Killer Kowalski" from
 * `"Killer" Walter Kowalski`), the name without a leading title, and any
 * blocked nickname phrase or forbidden persona word inside it.
 */
export function isBlockedRingName(display: string): boolean {
  const full = nameKey(display);
  const candidates = new Set<string>([full, stripThe(full)]);
  const quoted = /"([^"]+)"/.exec(display);
  const words = keyWords(display);
  if (quoted) {
    const rest = nameKey(display.replace(/"[^"]+"/, ''));
    candidates.add(rest);
    const last = words[words.length - 1];
    if (last) candidates.add(`${nameKey(quoted[1]!)} ${last}`);
  }
  if (words.length >= 3 && words[0] !== 'the') {
    candidates.add(words.slice(1).join(' ')); // without a leading title or moniker word
    candidates.add(`${words[0]} ${words[words.length - 1]}`); // title/moniker + surname
  }
  for (const c of candidates) {
    if (PEOPLE_KEYS.has(c) || RING_KEYS.has(c) || RING_KEYS.has(`the ${c}`)) return true;
  }
  if (NICKNAME_KEYS.some((p) => containsPhrase(full, p))) return true;
  return PERSONA_WORD_KEYS.some((p) => containsPhrase(full, p));
}

/** True when a persona or ring name contains a forbidden historical figure or slur-adjacent word. */
export function containsForbiddenPersonaWord(display: string): boolean {
  const full = nameKey(display);
  return PERSONA_WORD_KEYS.some((p) => containsPhrase(full, p));
}

/** A real promotion, or a name carrying a distinctive real brand phrase or a real promotion's initials. */
export function isBlockedPromotionName(name: string, abbreviation?: string): boolean {
  const key = nameKey(name);
  if (PROMOTION_KEYS.has(key)) return true;
  if (ORG_PHRASE_KEYS.some((p) => containsPhrase(key, p))) return true;
  return abbreviation !== undefined && ACRONYMS.has(abbreviation.toUpperCase());
}

/** A real named venue, or a name containing a distinctive word of one. */
export function isBlockedVenueName(name: string): boolean {
  const key = nameKey(name);
  if (VENUE_KEYS.has(key)) return true;
  return VENUE_WORD_KEYS.some((w) => containsPhrase(key, w));
}

/** A real wrestling event or show, or a name with a real brand phrase. */
export function isBlockedEventName(name: string): boolean {
  const key = nameKey(name);
  if (EVENT_KEYS.has(key) || EVENT_KEYS.has(stripThe(key))) return true;
  return ORG_PHRASE_KEYS.some((p) => containsPhrase(key, p));
}

/** A surname of a famous real promoter. */
export function isRealPromoterSurname(surname: string): boolean {
  return PROMOTER_SURNAME_KEYS.has(nameKey(surname));
}
