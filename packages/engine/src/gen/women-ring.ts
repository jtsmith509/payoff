import type { RngSource } from '../core/rng';
import type { Alignment } from '../model/types';
import { isBlockedRingName } from './naming/blocklist';
import { formProblems } from './naming/text';
import type { RingName } from './naming/ring-names';

/**
 * Billed names for the women's division (D143): an authored, original set in the era's style. The naming generator's
 * nicknames, titles and masks are written for men, so women draw from these instead: the plain legal name, a quoted
 * nickname ("Wildcat" Wanda Pike), a title (Lady Vera Crane) or a moniker (Wicked Marge Slade). Each name is checked
 * against the blocklist of real wrestlers and famous people and for form, and keeps the territory's rule that no two
 * billed names share a gimmick word. Drawn only from the stream it's given. Every authored word is tested to pass the
 * blocklist with any legal name (Codex R15 removed one that couldn't).
 */
type Side = Alignment | 'any';
interface Word { readonly text: string; readonly align: Side }

export const WOMEN_NICKNAMES: readonly Word[] = [
  { text: 'Sunny', align: 'face' }, { text: 'Dimples', align: 'face' }, { text: 'Peaches', align: 'face' }, { text: 'Cricket', align: 'face' },
  { text: 'Rosebud', align: 'face' }, { text: 'Sparky', align: 'face' }, { text: 'Lucky', align: 'face' }, { text: 'Sweetpea', align: 'face' },
  { text: 'Buttons', align: 'face' }, { text: 'Freckles', align: 'face' },
  { text: 'Wildcat', align: 'heel' }, { text: 'Hellcat', align: 'heel' }, { text: 'Bobcat', align: 'heel' }, { text: 'Viper', align: 'heel' },
  { text: 'Stinger', align: 'heel' }, { text: 'Spitfire', align: 'heel' }, { text: 'Hatchet', align: 'heel' },
  { text: 'Scratch', align: 'heel' }, { text: 'Tigress', align: 'heel' },
  { text: 'Ginger', align: 'any' }, { text: 'Slugger', align: 'any' }, { text: 'Kid', align: 'any' }, { text: 'Tex', align: 'any' },
];
export const WOMEN_TITLES: readonly Word[] = [
  { text: 'Lady', align: 'any' }, { text: 'Miss', align: 'face' }, { text: 'Madame', align: 'heel' }, { text: 'Duchess', align: 'heel' },
];
export const WOMEN_MONIKERS: readonly Word[] = [
  { text: 'Lovely', align: 'face' }, { text: 'Darling', align: 'face' }, { text: 'Sweet', align: 'face' }, { text: 'Smiling', align: 'face' },
  { text: 'Wicked', align: 'heel' }, { text: 'Mean', align: 'heel' }, { text: 'Bad', align: 'heel' }, { text: 'Terrible', align: 'heel' },
  { text: 'Fighting', align: 'any' }, { text: 'Rough', align: 'any' },
];

/** Style weights out of 100: about half plain, as the men's. */
const STYLES: ReadonlyArray<{ style: 'real' | 'nickname' | 'title' | 'moniker'; weight: number }> = [
  { style: 'real', weight: 45 }, { style: 'nickname', weight: 30 }, { style: 'title', weight: 12 }, { style: 'moniker', weight: 13 },
];
const DISTINCT_TRIES = 60;
const PARTICLES = new Set(['the', 'of', 'mr', 'and']);
const words = (s: string): string[] => s.toLowerCase().replace(/["'“”.,]/g, '').split(/\s+/).filter((x) => x && !PARTICLES.has(x));

const fits = (w: Word, alignment: Alignment): boolean => w.align === 'any' || w.align === alignment;
const pick = <T>(rng: RngSource, xs: readonly T[]): T => xs[Math.min(xs.length - 1, Math.floor(rng.nextFloat() * xs.length))]!;

/** The billed name a style and word make from a legal name: the one template for draws and tests. */
export function decorate(legal: string, kind: 'nickname' | 'title' | 'moniker', word: string): string {
  const [first = legal, ...rest] = legal.split(' ');
  const last = rest.join(' ') || legal;
  return kind === 'nickname' ? `"${word}" ${first} ${last}` : `${word} ${first} ${last}`;
}

/** One draw: a style by weight, then a word that fits her side. */
function drawOne(rng: RngSource, legal: string, alignment: Alignment): RingName {
  const last = legal.split(' ').slice(1).join(' ') || legal;
  const r = rng.nextFloat() * 100;
  let acc = 0;
  let style: (typeof STYLES)[number]['style'] = 'real';
  for (const s of STYLES) { acc += s.weight; if (r < acc) { style = s.style; break; } }
  const base = { shortName: last, alignment, usesLegalName: true, masked: false } as const;
  switch (style) {
    case 'nickname': {
      const w = pick(rng, WOMEN_NICKNAMES.filter((x) => fits(x, alignment)));
      return { ...base, display: decorate(legal, 'nickname', w.text), style: 'nickname', decoration: { kind: 'nickname', text: w.text } };
    }
    case 'title': {
      const w = pick(rng, WOMEN_TITLES.filter((x) => fits(x, alignment)));
      return { ...base, display: decorate(legal, 'title', w.text), style: 'title', decoration: { kind: 'title', text: w.text } };
    }
    case 'moniker': {
      const w = pick(rng, WOMEN_MONIKERS.filter((x) => fits(x, alignment)));
      return { ...base, display: decorate(legal, 'moniker', w.text), style: 'moniker', decoration: { kind: 'moniker', text: w.text } };
    }
    default:
      return { ...base, display: legal, style: 'real' };
  }
}

/** Whether a drawn name can be billed: well formed, not a real person's or famous ring name. */
export const womanNameUsable = (display: string): boolean => formProblems(display).length === 0 && !isBlockedRingName(display);

/**
 * A billed name for a woman with this legal name and side, not already billed in the territory and sharing no gimmick
 * word with a billed name (as the men's `billedName`). After DISTINCT_TRIES draws it settles for one merely unbilled,
 * then for her legal name. Legal names are unique in the territory, and men are billed from men's names, so the last
 * resort can't repeat a billed name in practice; the draft harness counts billed-name collisions to be sure.
 */
export function billedWomanName(rng: RngSource, legal: string, alignment: Alignment, taken: ReadonlySet<string>): RingName {
  const billed = new Set([...taken].map((t) => t.toLowerCase()));
  const used = new Set([...taken].flatMap(words));
  const own = new Set(words(legal));
  let unbilled: RingName | null = null;
  for (let i = 0; i < DISTINCT_TRIES; i++) {
    const x = drawOne(rng, legal, alignment);
    if (!womanNameUsable(x.display) || billed.has(x.display.toLowerCase())) continue;
    if (!words(x.display).some((t) => !own.has(t) && used.has(t))) return x;
    unbilled ??= x;
  }
  return unbilled ?? { display: legal, shortName: legal.split(' ').slice(1).join(' ') || legal, style: 'real', alignment, usesLegalName: true, masked: false };
}
