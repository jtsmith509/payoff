import { RngStream, seedKeyedStream } from '../core/rng';
import { pronouns, type Character, type Pronouns } from '../model/types';
import { CITIES, citiesInRegion, type City, type CityTier } from './naming/cities';
import { isMaskedRingName, territoryRegion } from './ring';
import type { SpecialistSkill } from './specialist';

/**
 * The profile catalog (D161, D164 step 4): a wrestler's permanent identity in the program. His ring style, billed height
 * and weight, where he's billed from, and a short "From the program" passage, assembled from the hand-written phrases
 * below and picked by his traits, style and alignment.
 *
 * It's read-only. It resolves from the world's seed and the character's id with its own keyed source (`profile`, keyed
 * by the catalog's version and the id), never a game stream, so opening a card draws nothing, and the same wrestler
 * reads the same across reloads, signing, release and retirement. Nothing is stored: worlds, saves and fingerprints are
 * unchanged, and an older save gets its cards with no migration. No simulation rule reads it.
 *
 * Writing rules (PROFILES-PLAN): no invented history (title runs, former employers, accomplishments), and no grade
 * restated in prose. Only physical traits (athleticism, constitution, creativity, work ethic) shape the style and size;
 * the hidden ones that matter to the office (ego, loyalty, business sense) never reach the program.
 */
export const PROFILE_CATALOG_VERSION = 1;

/** Five ring styles, the same in every division (D164): how he works, not how good he is. */
export const RING_STYLES = ['technical', 'brawler', 'power', 'aerial', 'allRounder'] as const;
export type RingStyle = (typeof RING_STYLES)[number];

export const RING_STYLE_WORDS: Readonly<Record<RingStyle, { readonly label: string; readonly how: string }>> = Object.freeze({
  technical: { label: 'Technical', how: 'holds, counters, a struggle for control that builds with time' },
  brawler: { label: 'Brawler', how: 'a heated, physical fight' },
  power: { label: 'Power', how: 'big throws, a strong comeback, a decisive finish' },
  aerial: { label: 'Aerial', how: 'speed, movement and a few big risks' },
  allRounder: { label: 'All-rounder', how: 'adapts to the opponent and the assignment' },
});

/** The period's weight classes, from the billed weight (men's division). */
export type SizeLabel = 'Giant' | 'Heavyweight' | 'Light Heavyweight';
export const SIZE = Object.freeze({ GIANT_LB: 285, HEAVY_LB: 200 });
export const sizeLabel = (weightLb: number): SizeLabel => (weightLb >= SIZE.GIANT_LB ? 'Giant' : weightLb >= SIZE.HEAVY_LB ? 'Heavyweight' : 'Light Heavyweight');

/**
 * A role is a description on the card, not a style (D164): a specialist's skill, Road's authored great talker, or a
 * Special Attraction billed as a giant (his record says so, step 5).
 */
export type ProfileRole = { readonly kind: 'specialist'; readonly skill: SpecialistSkill } | { readonly kind: 'roadTalker' } | { readonly kind: 'giant' };
/** A billed giant's role label (D164 step 5). */
export const ATTRACTION_LABEL = 'Special attraction';
export const ROLE_LABEL: Readonly<Record<SpecialistSkill, string>> = Object.freeze({ storytelling: 'Talker', physicality: 'Ring general', persona: 'Showstopper' });

export interface ProfileSubject {
  /** The world's seed: with the id, it fixes the profile. */
  readonly seed: number;
  readonly character: Character;
  /** The name he's billed under (his ring name, else his name). A masked name is billed from Parts Unknown. */
  readonly billedName: string;
  /** His side now; null when unsigned. Only the manner sentence follows it, so a turn reads in the program. */
  readonly alignment: 'face' | 'heel' | null;
  readonly role?: ProfileRole;
}

export interface WrestlerProfile {
  readonly style: RingStyle;
  readonly heightIn: number;
  readonly weightLb: number;
  /** The men's weight class; null in the women's division, where the period's programs gave none. */
  readonly size: SizeLabel | null;
  /** "Pittsburgh, Pennsylvania", or "Parts Unknown" under a mask. */
  readonly billedFrom: string;
  readonly masked: boolean;
  readonly pronouns: Pronouns;
  /** The role's label ("Talker"), when he has one. */
  readonly role: string | null;
  /** "From the program": one or two sentences. */
  readonly blurb: readonly string[];
}

/**
 * A wrestler's pronouns, in one place (D164 step 4): their own field in the profile. Nothing sets them apart from the
 * division yet, so they default from it, as older saves need.
 */
export const pronounsOf = (ch: Pick<Character, 'division'> | undefined): Pronouns => pronouns(ch?.division);

/** Height as the programs printed it: 6′1″. */
export const heightText = (inches: number): string => `${Math.floor(inches / 12)}′${inches % 12}″`;

const STATES: Readonly<Record<string, string>> = Object.freeze({
  AL: 'Alabama', AR: 'Arkansas', AZ: 'Arizona', CA: 'California', CO: 'Colorado', CT: 'Connecticut', DC: 'D.C.', DE: 'Delaware', FL: 'Florida', GA: 'Georgia',
  IA: 'Iowa', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', MA: 'Massachusetts', MD: 'Maryland', ME: 'Maine',
  MI: 'Michigan', MN: 'Minnesota', MO: 'Missouri', MS: 'Mississippi', MT: 'Montana', NC: 'North Carolina', ND: 'North Dakota', NE: 'Nebraska', NH: 'New Hampshire',
  NJ: 'New Jersey', NM: 'New Mexico', NV: 'Nevada', NY: 'New York', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania', RI: 'Rhode Island',
  SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VA: 'Virginia', VT: 'Vermont', WA: 'Washington', WI: 'Wisconsin',
  WV: 'West Virginia', WY: 'Wyoming',
});
const cityText = (c: City): string => (c.state === 'DC' ? 'Washington, D.C.' : `${c.name}, ${STATES[c.state] ?? c.state}`);
/** Billed hometowns lean to the bigger places, as the programs did. */
const HOME_TIER_WEIGHT: Readonly<Record<CityTier, number>> = { metro: 3, large: 3, city: 2, town: 1.5 };
/** The share billed from the territory's own region; the rest from anywhere. */
export const HOME_REGION_SHARE = 0.6;

// ---- the phrase catalog ---------------------------------------------------------------------------------------------
// Tokens: {He} {he} {him} {his} {His}. Present tense, how the wrestler works and carries himself, never a record.

const STYLE_LINES: Readonly<Record<RingStyle, readonly string[]>> = {
  technical: [
    '{He} wrestles a patient match, hold for hold, and lets the struggle for control build.',
    '{He} works from the mat: a wristlock, a counter, then the counter to the counter.',
    'Watch {his} hands: {he} is a step ahead of a hold before it\'s locked in.',
    '{He} likes a long contest, the kind decided by who tires first.',
    '{He} works on an arm or a leg until the whole match turns on it.',
    '{He} has a counter for most things, and a way of making a hold look like a trap.',
    '{He} slows the match down to the pace {he} wants, and keeps it there.',
    '{He} can make a headlock look like a fight for survival.',
  ],
  brawler: [
    '{He} would rather fight than wrestle, and the crowd can feel it from the first punch.',
    '{He} takes the fight to the floor whenever the referee looks away.',
    '{He} comes out swinging and asks questions later.',
    'There\'s nothing fancy about {him}: fists, forearms and a hard head.',
    '{He} works best when it\'s personal, and somehow it always is.',
    '{He} trades blows like {he} enjoys taking them.',
    '{He} uses the ring posts, the ropes and anything else in reach.',
    '{He} fights like the bell is a suggestion.',
  ],
  power: [
    '{He} throws people around the ring, and a slam from {him} rattles the front row.',
    '{He} can take a beating and come back with the one big move that ends it.',
    'When {he} gets an opponent up on {his} shoulders, the building stands.',
    '{He} doesn\'t need to hurry: one throw at the right moment does the work.',
    '{He} settles most arguments by lifting {his} opponent off the canvas.',
    '{He} shrugs off the first flurry and saves {his} strength for the finish.',
    '{He} makes the ring look small.',
    '{He} lets an opponent wear out against {him}, then ends it in one move.',
  ],
  aerial: [
    '{He} is quick on {his} feet and quicker off the top rope.',
    '{He} takes chances other wrestlers won\'t, and the crowd holds its breath every time.',
    '{He} keeps moving: a dropkick, a roll-up, and {he} is gone before {his} opponent turns around.',
    '{He} goes to the top rope when the match needs a moment, and usually gets one.',
    '{He} wins on speed, and on the one big leap {he} saves for the end.',
    '{He} spends as much of a match in the air as on the mat.',
    '{He} bounces off the ropes faster than the eye can follow.',
    '{He} wrestles on the move and never stands still long enough to be caught.',
  ],
  allRounder: [
    '{He} wrestles the match in front of {him}: holds with a wrestler, fists with a brawler.',
    '{He} adapts: give {him} a big opponent or a quick one and {he} finds the way through.',
    '{He} can work any spot on the card and make it fit.',
    '{He} has a little of everything and leans on whatever the night needs.',
    '{He} changes {his} plan mid-match, and it usually works.',
    '{He} reads an opponent in the first minute and works from there.',
    '{He} can go hold for hold, or trade punches, whichever the crowd wants.',
    '{He} has no favorite way to win, only a way that works tonight.',
  ],
};

const MANNER_LINES: Readonly<Record<'face' | 'heel' | 'unsigned', readonly string[]>> = {
  face: [
    'The fans take {him} to heart, and {he} gives them a reason to cheer every night.',
    '{He} shakes hands before the bell and means it.',
    '{He} plays it straight, and the crowd trusts {him} to.',
    '{He} always looks up at the cheap seats and waves to the kids.',
    '{He} never ducks a challenge, and the crowd loves {him} for it.',
    '{He} stops at the curtain to sign every program held out to {him}.',
    '{He} fights hardest when the crowd is with {him}, and it usually is.',
    '{He} wins the crowd over with a fair fight and a wave on the way out.',
  ],
  heel: [
    '{He} plays to the boos and enjoys every one of them.',
    '{He} has a word for the ringside fans, and none of them is kind.',
    '{He} bends the rules as far as the referee allows, and then a little further.',
    '{He} struts before the bell and sulks after it.',
    'The crowd comes to see {him} lose, and {he} makes them wait.',
    '{He} takes the long way to the ring, so the fans have more time to boo.',
    '{He} gloats over every advantage, however small.',
    '{He} jaws at the referee more than at {his} opponent.',
  ],
  unsigned: [
    '{He} tapes {his} wrists the same way before every match.',
    '{He} is in the gym before anyone else on the card.',
    '{He} keeps {his} own counsel in the dressing room.',
    '{He} travels light: a bag, a robe and a pair of boots.',
  ],
};

const MASK_LINES: readonly string[] = [
  'Nobody in the crowd has seen {his} face, and {he} means to keep it that way.',
  'The mask stays on, win or lose.',
  '{He} arrives masked and leaves the same way.',
];

const ROLE_LINES: Readonly<Record<SpecialistSkill, readonly string[]>> = {
  storytelling: [
    'Put a microphone in front of {him} and the building goes quiet to listen.',
    '{He} can sell a ticket in a sentence, and the papers quote {him} the next morning.',
    '{He} talks the way other people wrestle: every word lands.',
  ],
  physicality: [
    'The rest of the card comes out to the curtain to watch {him} work.',
    '{He} can have a good match with anyone, and a great one with someone good.',
    'Ask the others in the dressing room who they\'d learn from, and they name {him}.',
  ],
  persona: [
    '{He} turns heads before {he} reaches the ring.',
    'The crowd is on its feet before the bell, just to get a look at {him}.',
    '{He} looks like a star from the back row, and knows it.',
  ],
};

/** A touring giant (D164 step 5): the program sells the size and the rarity of the date. */
const GIANT_LINES: readonly string[] = [
  'The program prints {his} measurements in type a size larger than the rest of the card.',
  '{He} is only in the territory for a few dates, and the posters make sure everyone knows it.',
  'Ring crews raise the ropes and check the turnbuckles twice the night {he} is booked.',
];

/** A billed giant's height and weight (D164 step 5): from his own body draw, raised to a giant's billing. */
const GIANT = Object.freeze({ MIN_IN: 82, MAX_IN: 88, ADD_IN: 9, MIN_LB: 330, LB_PER_IN: 6 });

/** Road to December's great talker (opening 2): his own lines, written for Port Quinlan. */
const ROAD_TALKER_LINES: readonly string[] = [
  'Port Quinlan knows {his} voice before it knows {his} face: hand {him} a microphone and the hall leans in.',
  'On a Tuesday in Port Quinlan {he} can talk a half-empty hall into coming back on Saturday.',
  'When {he} picks up the microphone in Port Quinlan, the beer line stops moving.',
];

// ---- the generator ----------------------------------------------------------------------------------------------------

const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));
const z = (v: number) => (v - 50) / 20;
const pickOf = <T>(rng: RngStream, xs: readonly T[]): T => xs[Math.floor(rng.nextFloat() * xs.length)]!;
const fill = (line: string, p: Pronouns): string => line.replace(/\{(He|he|him|his|His)\}/g, (_, k: keyof Pronouns) => p[k]);

/** The style's pull, from physical traits and size, so the five land near a 1950s card's mix (I196's catalog harness). */
const STYLE_BIAS: Readonly<Record<RingStyle, number>> = { technical: 0.55, brawler: -0.05, power: -0.45, aerial: -0.7, allRounder: 0.15 };
const STYLE_NOISE = 0.7;

function chooseStyle(rng: RngStream, t: Character['traits'], weightZ: number): RingStyle {
  const a = z(t.athleticism.start), k = z(t.constitution.start), cr = z(t.creativity.start), we = z(t.workEthic.start);
  const score: Record<RingStyle, number> = {
    technical: 0.7 * cr + 0.4 * we - 0.2 * weightZ,
    brawler: 0.6 * k - 0.4 * cr + 0.2 * weightZ,
    power: 0.5 * k + 0.9 * weightZ - 0.3 * a,
    aerial: 1.0 * a - 0.8 * weightZ,
    allRounder: 0.6 - 0.35 * (Math.abs(a) + Math.abs(cr) + Math.abs(k)),
  };
  let best: RingStyle = 'allRounder', top = -Infinity;
  for (const s of RING_STYLES) {
    const v = score[s] + STYLE_BIAS[s] + STYLE_NOISE * rng.normal();
    if (v > top) { top = v; best = s; }
  }
  return best;
}

/**
 * A wrestler's profile. Every draw comes from his own keyed stream, in a fixed order: body, style, hometown, then the
 * lines, so a later change to one line's list moves only what follows it. The catalog's version is in the key.
 */
/** A profile's own seeded stream: with the world's seed and his ID, it fixes everything in it. */
const profileStream = (seed: number, id: string) => new RngStream(seedKeyedStream(seed, 'profile', `v${PROFILE_CATALOG_VERSION}/${id}`));

/**
 * His billed body, the profile's first two draws: height from a normal draw, weight from height, constitution and
 * athleticism. A billed giant (D164 step 5): the program adds to the man, as it did; the same draws either way.
 */
function bodyOf(rng: RngStream, ch: Character, giantRole: boolean): { heightIn: number; weightLb: number; weightZ: number } {
  const t = ch.traits, women = ch.division === 'women';
  const hz = rng.normal(), wz = rng.normal();
  const giant = giantRole && !women;
  const naturalIn = Math.round(women ? clamp(66 + 2 * hz, 61, 72) : clamp(71 + 2.3 * hz + 0.4 * z(t.constitution.start), 66, 81));
  const heightIn = giant ? clamp(naturalIn + GIANT.ADD_IN, GIANT.MIN_IN, GIANT.MAX_IN) : naturalIn;
  const weightRaw = women
    ? 140 + 4 * (heightIn - 66) + 6 * z(t.constitution.start) - 4 * z(t.athleticism.start) + 9 * wz
    : 224 + 8 * (heightIn - 71) + 14 * z(t.constitution.start) - 9 * z(t.athleticism.start) + 26 * wz;
  const weightLb = Math.round(women ? clamp(weightRaw, 115, 190) : giant ? clamp(weightRaw, GIANT.MIN_LB + GIANT.LB_PER_IN * (heightIn - GIANT.MIN_IN), 460) : clamp(weightRaw, 170, 400));
  return { heightIn, weightLb, weightZ: women ? (weightLb - 140) / 15 : (weightLb - 224) / 32 };
}

/**
 * His billed weight, the same number as his profile's (D178: Cut Him Down to Size reads it). A Special Attraction billed
 * as a giant (`giant`) is billed as one. Draws only from the profile's own stream, never a game stream.
 */
export function billedWeight(seed: number, character: Character, giant: boolean): number {
  return bodyOf(profileStream(seed, character.id), character, giant).weightLb;
}

/**
 * His ring style, the same as his profile's (D182 release 3: the style rules read it). A Special Attraction billed as a
 * giant (`giant`) is billed as one. Draws only from the profile's own stream, never a game stream.
 */
export function ringStyleOf(seed: number, character: Character, giant: boolean): RingStyle {
  const rng = profileStream(seed, character.id);
  const { weightZ } = bodyOf(rng, character, giant);
  return chooseStyle(rng, character.traits, weightZ);
}

export function wrestlerProfile(s: ProfileSubject, deal?: (list: string, size: number) => number): WrestlerProfile {
  const ch = s.character, t = ch.traits, women = ch.division === 'women';
  const rng = profileStream(s.seed, ch.id);
  const giant = s.role?.kind === 'giant' && !women;
  const { heightIn, weightLb, weightZ } = bodyOf(rng, ch, s.role?.kind === 'giant');
  const style = chooseStyle(rng, t, weightZ);
  // hometown: a mask is billed from Parts Unknown; the draw is made either way, so the lines after it never move
  const masked = isMaskedRingName(s.billedName);
  const local = rng.nextFloat() < HOME_REGION_SHARE;
  const towns = local ? citiesInRegion(territoryRegion(s.seed)) : CITIES;
  const total = towns.reduce((x, c) => x + HOME_TIER_WEIGHT[c.tier], 0);
  let u = rng.nextFloat() * total, home = towns[towns.length - 1]!;
  for (const c of towns) { u -= HOME_TIER_WEIGHT[c.tier]; if (u < 0) { home = c; break; } }
  // Only the two printed lines can be dealt across a promotion. The original single-person draws stay available.
  const p = pronounsOf(ch), styles = STYLE_LINES[style];
  const styleLine = deal ? styles[deal(`style/${style}`, styles.length)]! : pickOf(rng, styles);
  const mannerIdx = rng.nextFloat(), maskLine = pickOf(rng, MASK_LINES), roleIdx = rng.nextFloat();
  let role: string | null = null;
  const blurb = [styleLine];
  if (s.role) {
    const lines = s.role.kind === 'roadTalker' ? ROAD_TALKER_LINES : s.role.kind === 'giant' ? GIANT_LINES : ROLE_LINES[s.role.skill];
    role = s.role.kind === 'roadTalker' ? ROLE_LABEL.storytelling : s.role.kind === 'giant' ? ATTRACTION_LABEL : ROLE_LABEL[s.role.skill];
    const key = s.role.kind === 'specialist' ? s.role.skill : s.role.kind;
    blurb.unshift(lines[deal ? deal(key, lines.length) : Math.floor(roleIdx * lines.length)]!);
  } else if (masked) blurb.push(deal ? MASK_LINES[deal('mask', MASK_LINES.length)]! : maskLine);
  else {
    const side = s.alignment ?? 'unsigned', lines = MANNER_LINES[side];
    blurb.push(lines[deal ? deal(side, lines.length) : Math.floor(mannerIdx * lines.length)]!);
  }
  return {
    style, heightIn, weightLb, size: women ? null : giant ? 'Giant' : sizeLabel(weightLb),
    billedFrom: masked ? 'Parts Unknown' : cityText(home), masked, pronouns: p, role,
    blurb: blurb.map((x) => fill(x, p)),
  };
}

/** "Brawler · Heavyweight" (the women's division: the style alone). */
export const styleLine = (pr: Pick<WrestlerProfile, 'style' | 'size'>): string => [RING_STYLE_WORDS[pr.style].label, pr.size].filter(Boolean).join(' · ');
/** "Billed from Pittsburgh, Pennsylvania · 6′1″ · 238 lb". */
export const billingLine = (pr: Pick<WrestlerProfile, 'billedFrom' | 'heightIn' | 'weightLb'>): string => `Billed from ${pr.billedFrom} · ${heightText(pr.heightIn)} · ${pr.weightLb} lb`;
