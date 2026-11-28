/**
 * Text helpers: a normalized comparison key and the "nonsense guard" checks
 * every generated name must pass (sane capitalization and spacing, no repeated
 * words).
 */

/**
 * Comparison key: accents stripped, lowercase, punctuation and quotes removed,
 * hyphens and dashes treated as spaces, single spaces. "O'Brien" and "OBrien"
 * share a key, as do `"Iron" Jack Dolan` and `iron jack dolan`.
 */
export function nameKey(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/['’‘".“”]/g, '')
    .replace(/[-–—]/g, ' ')
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Words of a name as compared (after `nameKey`). */
export function keyWords(s: string): string[] {
  const k = nameKey(s);
  return k ? k.split(' ') : [];
}

/** Small words that may legitimately repeat in a phrase and may be lowercase. */
export const PARTICLES: ReadonlySet<string> = new Set(['the', 'of', 'and', 'von', 'van', 'der', 'de', 'la', 'del', 'di', 'da', 'du', 'le', 'y', 'vs', 'at']);

/** True when a non-particle word appears twice ("Iron Iron", "Thomas Thomas"). */
export function hasDuplicateWord(s: string): boolean {
  const seen = new Set<string>();
  for (const w of keyWords(s)) {
    if (PARTICLES.has(w)) continue;
    if (seen.has(w)) return true;
    seen.add(w);
  }
  return false;
}

/**
 * One capitalized name token: starts uppercase; may contain internal capitals
 * after a prefix (McCarthy, DeLuca, O'Brien, LeBlanc), apostrophes (Smilin',
 * Year's), hyphenated capitalized parts (Tri-County) and a trailing period
 * (St., Mr.).
 */
const TOKEN = /^[A-Z][a-z']*(?:[A-Z][a-z']+)*(?:-[A-Z][a-z']*)*\.?$/;
const NUMBER_TOKEN = /^[0-9]+(?:st|nd|rd|th)?$/;
/** All-capital words allowed inside names. */
const ACRONYMS_OK: ReadonlySet<string> = new Set(['VFW']);

/** Problems with a generated name's form; empty when it is well formed. */
export function formProblems(s: string): string[] {
  const problems: string[] = [];
  if (s.length === 0) return ['empty'];
  if (s !== s.trim()) problems.push('leading or trailing space');
  if (/\s{2,}/.test(s)) problems.push('double space');
  if (/[\t\n\r]/.test(s)) problems.push('control whitespace');
  const quotes = (s.match(/"/g) ?? []).length;
  if (quotes !== 0 && quotes !== 2) problems.push('unbalanced quotes');
  if (/""/.test(s) || /" "/.test(s)) problems.push('empty quotes');
  const tokens = s.split(' ');
  tokens.forEach((raw, i) => {
    const t = raw.replace(/^"/, '').replace(/"$/, '').replace(/,$/, '');
    if (t === '&' || NUMBER_TOKEN.test(t) || t === 'vs.' || ACRONYMS_OK.has(t)) return;
    if (PARTICLES.has(t) && i > 0) return;
    if (!TOKEN.test(t)) problems.push(`badly formed word "${raw}"`);
  });
  if (hasDuplicateWord(s)) problems.push('repeated word');
  return problems;
}

/** True when `formProblems` finds nothing. */
export function isWellFormed(s: string): boolean {
  return formProblems(s).length === 0;
}

/** Initials of a multi-word name ("Big Sky Sports Club" → "BSSC"), skipping particles and "&". */
export function initials(s: string): string {
  return s
    .split(/[\s-]+/)
    .filter((w) => w && w !== '&' && !PARTICLES.has(w.toLowerCase()))
    .map((w) => w[0]!.toUpperCase())
    .join('');
}
