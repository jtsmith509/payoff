import type { RngSource } from '../../core/rng';
import { containsForbiddenPersonaWord, isBlockedRingName } from './blocklist';
import type { PersonName } from './people';
import { chance, drawUnique, pick, pickWeighted, type Weighted } from './random';
import { formProblems } from './text';
import { eraAllows, type Alignment, type CultureId, type Era, type NamingContext, type RegionId } from './types';

/*
 * Ring-name grammar (docs/NAMING.md):
 *
 *   real          Jack Dolan                    the legal name, as most 1950s workers used
 *   nickname      "Iron" Jack Dolan             quoted nickname + legal name
 *   moniker       Mad Dog Mullins               moniker + surname
 *   title         Sailor Jack Dolan / Professor Varga
 *   theNoun       The Sabre                     single gimmick noun
 *   masked        The Crimson Executioner       masked identity, legal name hidden
 *   foreignMenace Baron Kurt von Stahlberg      heel-only invented "foreign" persona
 *
 * A ring name carries at most ONE decoration (nickname, moniker or title);
 * gimmick, masked and persona names carry none. Every decoration has an
 * alignment tag and may be limited to cultures, regions or eras, so a
 * nickname always fits the person and the gimmick.
 */

export type RingNameStyle = 'real' | 'nickname' | 'moniker' | 'title' | 'theNoun' | 'masked' | 'foreignMenace';

export const RING_NAME_STYLES: readonly RingNameStyle[] = ['real', 'nickname', 'moniker', 'title', 'theNoun', 'masked', 'foreignMenace'];

/** Style weights by alignment for the 1950s. Faces skew to clean real names; heels to menace and pomp. */
export const RING_STYLE_WEIGHTS: Readonly<Record<Era, Readonly<Record<Alignment, Readonly<Record<RingNameStyle, number>>>>>> = {
  '1950s': {
    face: { real: 38, nickname: 28, moniker: 12, title: 10, theNoun: 6, masked: 6, foreignMenace: 0 },
    heel: { real: 18, nickname: 22, moniker: 16, title: 14, theNoun: 8, masked: 12, foreignMenace: 10 },
  },
};

/** Where a nickname may go: quoted before the full name, or as a moniker before the surname. */
export type NicknameForm = 'quoted' | 'moniker';

export interface NicknameDef {
  readonly text: string;
  readonly align: Alignment | 'any';
  readonly forms: readonly NicknameForm[];
  readonly weight?: number;
  /** Only for people of these heritages ("Irish", "Dutch", "Swede", "Frenchy"). */
  readonly cultures?: readonly CultureId[];
  /** Only in these regions ("Tex", "Bronco"). */
  readonly regions?: readonly RegionId[];
  /** Only with a name starting with the same letter ("Jumping Joe", "Dandy Dan"). */
  readonly alliterative?: boolean;
  readonly eras?: readonly Era[];
}

const WEST: readonly RegionId[] = ['texas', 'mountainWest', 'plains', 'midSouth', 'california', 'pacificNorthwest'];

/** Nickname and moniker pool. */
export const NICKNAMES: readonly NicknameDef[] = [
  // Clean-cut and neutral
  { text: 'Iron', align: 'any', forms: ['quoted'], weight: 2 },
  { text: 'Gentleman', align: 'any', forms: ['quoted'], weight: 1.5 },
  { text: "Smilin'", align: 'face', forms: ['quoted'] },
  { text: 'Honest', align: 'face', forms: ['quoted'] },
  { text: 'Lucky', align: 'face', forms: ['quoted'] },
  { text: 'Flash', align: 'face', forms: ['quoted', 'moniker'] },
  { text: 'Sunny', align: 'face', forms: ['quoted'] },
  { text: 'Steady', align: 'face', forms: ['quoted'] },
  { text: 'Battling', align: 'face', forms: ['quoted'] },
  { text: 'Fighting', align: 'face', forms: ['quoted'] },
  { text: 'Rugged', align: 'face', forms: ['quoted'] },
  { text: 'Whirlwind', align: 'face', forms: ['quoted'] },
  { text: 'Pistol', align: 'face', forms: ['quoted'] },
  { text: 'Scrappy', align: 'face', forms: ['quoted'] },
  { text: 'Flying', align: 'face', forms: ['quoted'] },
  { text: 'Jumping', align: 'face', forms: ['quoted'], alliterative: true },
  { text: 'Rocky', align: 'face', forms: ['quoted', 'moniker'] },
  { text: 'Ace', align: 'face', forms: ['quoted', 'moniker'] },
  { text: 'Buster', align: 'face', forms: ['moniker'] },
  { text: 'Big', align: 'any', forms: ['quoted'], weight: 2 },
  { text: 'Red', align: 'any', forms: ['quoted', 'moniker'], weight: 1.5 },
  { text: 'Lefty', align: 'any', forms: ['quoted', 'moniker'] },
  { text: 'Tiger', align: 'any', forms: ['quoted', 'moniker'], weight: 1.5 },
  { text: 'Cyclone', align: 'any', forms: ['quoted', 'moniker'], weight: 1.5 },
  { text: 'Tornado', align: 'any', forms: ['moniker'] },
  { text: 'Bulldog', align: 'any', forms: ['quoted', 'moniker'] },
  { text: 'Cannonball', align: 'any', forms: ['moniker'] },
  { text: 'Moose', align: 'any', forms: ['moniker'] },
  { text: 'Bull', align: 'any', forms: ['quoted', 'moniker'] },
  { text: 'Brick', align: 'any', forms: ['moniker'] },
  { text: 'Duke', align: 'any', forms: ['moniker'] },
  { text: 'Doc', align: 'any', forms: ['moniker'] },
  // Heritage and regional (era-typical, affectionate; gated to fit the person)
  { text: 'Irish', align: 'face', forms: ['quoted'], cultures: ['irish'] },
  { text: 'Dutch', align: 'any', forms: ['quoted', 'moniker'], cultures: ['german'] },
  { text: 'Swede', align: 'any', forms: ['moniker'], cultures: ['scandinavian'] },
  { text: 'Frenchy', align: 'face', forms: ['quoted', 'moniker'], cultures: ['french'] },
  { text: 'Tex', align: 'any', forms: ['quoted', 'moniker'], regions: ['texas'] },
  { text: 'Bronco', align: 'face', forms: ['quoted', 'moniker'], regions: WEST },
  { text: 'Rawhide', align: 'any', forms: ['quoted'], regions: ['texas', 'mountainWest', 'plains'] },
  // Menacing or pompous (heels)
  { text: 'Mad Dog', align: 'heel', forms: ['quoted', 'moniker'], weight: 2 },
  { text: 'Killer', align: 'heel', forms: ['quoted', 'moniker'], weight: 2 },
  { text: 'Dirty', align: 'heel', forms: ['quoted'] },
  { text: 'Rough House', align: 'heel', forms: ['quoted', 'moniker'] },
  { text: 'Wild', align: 'heel', forms: ['quoted'] },
  { text: 'Pretty Boy', align: 'heel', forms: ['quoted'] },
  { text: 'Handsome', align: 'heel', forms: ['quoted'] },
  { text: 'Dandy', align: 'heel', forms: ['quoted'], alliterative: true },
  { text: 'Slippery', align: 'heel', forms: ['quoted'] },
  { text: 'Sneaky', align: 'heel', forms: ['quoted'] },
  { text: 'Crafty', align: 'heel', forms: ['quoted'] },
  { text: 'Bad', align: 'heel', forms: ['quoted'] },
  { text: 'Mean', align: 'heel', forms: ['quoted'] },
  { text: 'Butcher', align: 'heel', forms: ['moniker'] },
  { text: 'Brute', align: 'heel', forms: ['moniker'] },
  { text: 'Hangman', align: 'heel', forms: ['moniker'] },
  { text: 'Mauler', align: 'heel', forms: ['moniker'] },
  { text: 'Wild Man', align: 'heel', forms: ['moniker'] },
  { text: 'Bulldozer', align: 'heel', forms: ['moniker'] },
  { text: 'Stomper', align: 'heel', forms: ['moniker'] },
];

/** Whether a title goes before the full name or the surname alone. */
export type TitleForm = 'full' | 'surname';

export interface TitleDef {
  readonly text: string;
  readonly align: Alignment | 'any';
  readonly forms: readonly TitleForm[];
  readonly weight?: number;
  readonly cultures?: readonly CultureId[];
  readonly regions?: readonly RegionId[];
  readonly eras?: readonly Era[];
}

/** Titles: nobility (pompous heels, gated to a fitting heritage), professions and roles. */
export const TITLES: readonly TitleDef[] = [
  { text: 'Baron', align: 'heel', forms: ['full'], cultures: ['german', 'hungarian'] },
  { text: 'Count', align: 'heel', forms: ['full'], cultures: ['italian', 'french', 'hungarian'] },
  { text: 'Lord', align: 'heel', forms: ['full', 'surname'], cultures: ['anglo', 'scottish'] },
  { text: 'Sir', align: 'heel', forms: ['full'], cultures: ['anglo', 'scottish'] },
  { text: 'Professor', align: 'any', forms: ['full', 'surname'], weight: 2 },
  { text: 'Doctor', align: 'heel', forms: ['surname'], weight: 1.5 },
  { text: 'Sailor', align: 'any', forms: ['full'], weight: 2 },
  { text: 'Sergeant', align: 'face', forms: ['full', 'surname'] },
  { text: 'Captain', align: 'any', forms: ['full'] },
  {
    text: 'Cowboy', align: 'any', forms: ['full'], weight: 2, regions: WEST,
    cultures: ['anglo', 'irish', 'scottish', 'german', 'scandinavian', 'czechSlovak', 'mexicanAmerican', 'blackAmerican'],
  },
  { text: 'Farmer', align: 'face', forms: ['full', 'surname'], regions: ['plains', 'greatLakes', 'south', 'midSouth', 'texas'] },
  { text: 'Lumberjack', align: 'face', forms: ['full'], regions: ['pacificNorthwest', 'greatLakes', 'northeast'] },
];

export interface GimmickWord {
  readonly text: string;
  readonly align: Alignment | 'any';
}

const gw = (align: Alignment | 'any', spec: string): GimmickWord[] => spec.split(/\s+/).filter(Boolean).map((text) => ({ text, align }));

/** Single-noun gimmick names: "The Sabre". */
export const GIMMICK_NOUNS: readonly GimmickWord[] = [
  ...gw('face', 'Sabre Falcon Thunderbolt Comet Mustang Stallion Eagle'),
  ...gw('any', 'Panther Cougar Locomotive Steamroller Juggernaut Avalanche Grizzly Wolverine Badger Bison Gladiator Centurion Spartan Tempest'),
  ...gw('heel', 'Cobra Viper Python Jackal Hyena Vulture Wolf Weasel Menace Mangler'),
];

/** Masked-name adjectives: "The Crimson ...". */
export const MASK_ADJECTIVES: readonly GimmickWord[] = [
  ...gw('face', 'Golden Silver Emerald Copper'),
  ...gw('any', 'Midnight Crimson Scarlet Black Iron Hooded Phantom'),
  ...gw('heel', 'Grim Sinister'),
];

/** Masked-name nouns: "... Executioner". */
export const MASK_NOUNS: readonly GimmickWord[] = [
  ...gw('face', 'Avenger Sentinel Knight Defender Guardian Challenger Comet'),
  ...gw('any', 'Phantom Spectre Panther Condor Stranger Shadow'),
  ...gw('heel', 'Executioner Marauder Raider Inquisitor Mangler Hangman Terror Menace Viper Cobra'),
];

/** "Mr. ___" masked names. */
export const MASK_MISTER: readonly string[] = ['Midnight', 'Mystery', 'Phantom'];

/** Invented German-aristocrat heel personas (era-typical "foreign menace"; no Nazi references). */
export const GERMAN_PERSONA_FIRST: readonly string[] = [
  'Otto', 'Kurt', 'Hans', 'Karl', 'Wolfgang', 'Ludwig', 'Heinrich', 'Gunther', 'Klaus', 'Ernst', 'Wilhelm', 'Manfred',
  'Siegfried', 'Helmut', 'Rudolf', 'Konrad', 'Dietrich', 'Friedrich', 'Gustav', 'Werner',
];
export const GERMAN_PERSONA_ROOTS: readonly string[] = [
  'Stahlberg', 'Brandenhoff', 'Richterhof', 'Adlerstein', 'Falkenrath', 'Holtzmann', 'Dornbach', 'Steinach', 'Bremerhof',
  'Hagenau', 'Wolffhausen', 'Eisenfeld', 'Kranzler', 'Lindenau', 'Rittersdorf', 'Hartwald', 'Reinholt', 'Falkenberg',
  'Rosenau', 'Lichtenfels', 'Hohenwald', 'Steinhardt', 'Grauburg', 'Dornfeld', 'Ehrenwald', 'Schwanau', 'Kronach',
  'Eberstein', 'Wildenau', 'Greifenstein',
];
/** Invented Russian heel personas (era "Ivan" gimmicks; no real Soviet figures). */
export const RUSSIAN_PERSONA_FIRST: readonly Weighted<string>[] = [
  { value: 'Ivan', weight: 4 }, { value: 'Boris', weight: 3 }, { value: 'Igor', weight: 1 }, { value: 'Dmitri', weight: 1 },
  { value: 'Sergei', weight: 1 }, { value: 'Yuri', weight: 1 }, { value: 'Grigori', weight: 1 }, { value: 'Alexei', weight: 1 },
  { value: 'Pyotr', weight: 1 }, { value: 'Mikhail', weight: 1 }, { value: 'Vasili', weight: 1 }, { value: 'Fyodor', weight: 1 },
  { value: 'Oleg', weight: 1 }, { value: 'Anatoli', weight: 1 },
];
export const RUSSIAN_PERSONA_SURNAMES: readonly string[] = [
  'Petrov', 'Sokolov', 'Morozov', 'Orlov', 'Kuznetsov', 'Zaitsev', 'Gromov', 'Belov', 'Kozlov', 'Lebedev', 'Popov', 'Volkov',
  'Stepanov', 'Fedorov', 'Nikitin', 'Bogdanov', 'Vorobyov', 'Golubev', 'Vinogradov', 'Sobolev', 'Komarov', 'Krylov',
  'Tarasov', 'Baranov', 'Grachev',
];

/** A generated ring name. */
export interface RingName {
  /** As billed: `"Iron" Jack Dolan`, `Baron Kurt von Stahlberg`, `The Crimson Executioner`. */
  readonly display: string;
  /** What a booking sheet or announcer uses on second mention: a surname, or the gimmick itself. */
  readonly shortName: string;
  readonly style: RingNameStyle;
  readonly alignment: Alignment;
  /** True when the person's legal name (or surname) appears in the ring name. */
  readonly usesLegalName: boolean;
  readonly masked: boolean;
  /** The single decoration on a legal-name style, if any. */
  readonly decoration?: { readonly kind: 'nickname' | 'moniker' | 'title'; readonly text: string };
  /** The invented persona behind a foreign-menace name. */
  readonly persona?: 'german' | 'russian';
}

export interface RingNameOptions {
  readonly alignment: Alignment;
  /** Force a style; otherwise drawn from `RING_STYLE_WEIGHTS`. */
  readonly style?: RingNameStyle;
}

const fitsAlign = (a: Alignment | 'any', alignment: Alignment): boolean => a === 'any' || a === alignment;
const initial = (s: string): string => s.charAt(0).toUpperCase();

/** True when a nickname may decorate this person in this context, in this form. */
export function nicknameFits(def: NicknameDef, form: NicknameForm, person: PersonName, ctx: NamingContext, alignment: Alignment): boolean {
  if (!def.forms.includes(form) || !fitsAlign(def.align, alignment) || !eraAllows(def, ctx.era)) return false;
  if (def.cultures && !def.cultures.includes(person.culture)) return false;
  if (def.regions && !def.regions.includes(ctx.region)) return false;
  if (def.alliterative && initial(def.text) !== initial(form === 'moniker' ? person.last : person.first)) return false;
  return true;
}

/** True when a title may decorate this person in this context. */
export function titleFits(def: TitleDef, person: PersonName, ctx: NamingContext, alignment: Alignment): boolean {
  if (!fitsAlign(def.align, alignment) || !eraAllows(def, ctx.era)) return false;
  if (def.cultures && !def.cultures.includes(person.culture)) return false;
  if (def.regions && !def.regions.includes(ctx.region)) return false;
  return true;
}

/** Alliteration bonus: "Mad Dog Mullins", "Iron Jack". */
const ALLITERATION_BONUS = 3;

/**
 * Draw a nickname that fits the person, context and alignment, or undefined
 * when none fits. Alliterative pairings are weighted up.
 */
export function generateNickname(rng: RngSource, ctx: NamingContext, person: PersonName, alignment: Alignment, form: NicknameForm = 'quoted'): string | undefined {
  const target = form === 'moniker' ? person.last : person.first;
  const options: Weighted<string>[] = NICKNAMES.filter((d) => nicknameFits(d, form, person, ctx, alignment)).map((d) => ({
    value: d.text,
    weight: (d.weight ?? 1) * (initial(d.text) === initial(target) ? ALLITERATION_BONUS : 1),
  }));
  return options.length ? pickWeighted(rng, options) : undefined;
}

function buildLegal(rng: RngSource, ctx: NamingContext, person: PersonName, alignment: Alignment, style: RingNameStyle): RingName | undefined {
  const base = { alignment, usesLegalName: true, masked: false } as const;
  switch (style) {
    case 'real':
      return { ...base, style, display: person.full, shortName: person.last };
    case 'nickname': {
      const nick = generateNickname(rng, ctx, person, alignment, 'quoted');
      if (!nick) return undefined;
      return { ...base, style, display: `"${nick}" ${person.full}`, shortName: person.last, decoration: { kind: 'nickname', text: nick } };
    }
    case 'moniker': {
      const nick = generateNickname(rng, ctx, person, alignment, 'moniker');
      if (!nick) return undefined;
      return { ...base, style, display: `${nick} ${person.last}`, shortName: person.last, decoration: { kind: 'moniker', text: nick } };
    }
    case 'title': {
      const options = TITLES.filter((d) => titleFits(d, person, ctx, alignment)).map((d) => ({ value: d, weight: d.weight ?? 1 }));
      if (!options.length) return undefined;
      const def = pickWeighted(rng, options);
      const form = pick(rng, def.forms);
      const display = form === 'full' ? `${def.text} ${person.full}` : `${def.text} ${person.last}`;
      return { ...base, style, display, shortName: form === 'full' ? person.last : display, decoration: { kind: 'title', text: def.text } };
    }
    default:
      return undefined;
  }
}

function buildGimmick(rng: RngSource, ctx: NamingContext, alignment: Alignment, style: RingNameStyle): RingName | undefined {
  const fits = (w: GimmickWord) => fitsAlign(w.align, alignment);
  switch (style) {
    case 'theNoun': {
      const noun = pick(rng, GIMMICK_NOUNS.filter(fits)).text;
      const display = `The ${noun}`;
      return { style, alignment, display, shortName: display, usesLegalName: false, masked: false };
    }
    case 'masked': {
      const r = rng.nextFloat();
      let display: string;
      if (r < 0.65) display = `The ${pick(rng, MASK_ADJECTIVES.filter(fits)).text} ${pick(rng, MASK_NOUNS.filter(fits)).text}`;
      else if (r < 0.85) display = `The Masked ${pick(rng, MASK_NOUNS.filter(fits)).text}`;
      else display = `Mr. ${pick(rng, MASK_MISTER)}`;
      return { style, alignment, display, shortName: display, usesLegalName: false, masked: true };
    }
    case 'foreignMenace': {
      if (alignment !== 'heel' || ctx.era !== '1950s') return undefined;
      if (chance(rng, 0.6)) {
        const first = pick(rng, GERMAN_PERSONA_FIRST);
        const root = pick(rng, GERMAN_PERSONA_ROOTS);
        const r = rng.nextFloat();
        const title = r < 0.45 ? 'Baron ' : r < 0.6 ? 'Count ' : '';
        return { style, alignment, display: `${title}${first} von ${root}`, shortName: `von ${root}`, usesLegalName: false, masked: false, persona: 'german' };
      }
      const surname = pick(rng, RUSSIAN_PERSONA_SURNAMES);
      return { style, alignment, display: `${pickWeighted(rng, RUSSIAN_PERSONA_FIRST)} ${surname}`, shortName: surname, usesLegalName: false, masked: false, persona: 'russian' };
    }
    default:
      return undefined;
  }
}

const MAX_ATTEMPTS = 64;

/**
 * Generate a ring name for a person. The result always passes the nonsense
 * guard (`formProblems`) and the real-wrestler blocklist.
 */
export function generateRingName(rng: RngSource, ctx: NamingContext, person: PersonName, opts: RingNameOptions): RingName {
  const weights = RING_STYLE_WEIGHTS[ctx.era][opts.alignment];
  const styleOptions = RING_NAME_STYLES.map((s) => ({ value: s, weight: weights[s] }));
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const style = opts.style ?? pickWeighted(rng, styleOptions);
    const isLegal = style === 'real' || style === 'nickname' || style === 'moniker' || style === 'title';
    const ring = isLegal ? buildLegal(rng, ctx, person, opts.alignment, style) : buildGimmick(rng, ctx, opts.alignment, style);
    if (!ring) continue;
    if (formProblems(ring.display).length || isBlockedRingName(ring.display) || containsForbiddenPersonaWord(ring.display)) continue;
    return ring;
  }
  throw new Error(`generateRingName: no acceptable ${opts.style ?? ''} ring name for ${person.full}`);
}

/** `generateRingName`, redrawn until the display name is not in `taken`. */
export function generateUniqueRingName(rng: RngSource, ctx: NamingContext, person: PersonName, taken: ReadonlySet<string>, opts: RingNameOptions): RingName {
  return drawUnique(rng, taken, (r) => generateRingName(r, ctx, person, opts), (x) => x.display);
}
