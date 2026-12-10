import type { Character } from '../model/types';
import type { World } from '../model/world';
import { ringStyleOf, type RingStyle } from '../gen/profile';
import { clamp } from '../core/numeric';
import { RngStream, seedKeyedStream } from '../core/rng';
import { defineEntry } from '../registry/types';

/**
 * Signature moves (D196, docs/MOVES-PLAN.md): every wrestler has one move the crowd learns to look for.
 *
 * - **The move** comes from a period list, each of a kind (a hold, a throw, a strike or a high-flying move) that suits
 *   some ring styles. Stan suggests two for each wrestler, from his style (`moveChoicesOf`, a stream keyed by his ID);
 *   he starts on the first, and the owner can switch him to the other.
 * - **Reliability**, 0–1: how surely he hits it. Every try teaches it, faster against a reliable opponent (his Talk:
 *   the opponent's storytelling) and in a bout long enough to set it up.
 * - **Recognition, town by town**, 0–1: how well each crowd knows it. It grows only where he's seen to hit it, more in
 *   a featured bout (a main event, a semi-main, a big show) than on the undercard.
 * - **What it does:** a hit lifts the bout by MOVE_POP × the town's recognition × how much the opponent matters (never
 *   a flat bonus: a move nobody knows lifts nothing); a miss costs MOVE_MISS. A known finish (MOVE_KNOWN in the town,
 *   MOVE_RELIABLE in the ring) that hits and doesn't win the bout loses some of the town's belief in it. Winning a
 *   blowoff with it lifts the payoff's Star Power by MOVE_PAYOFF × the town's recognition.
 * - **The booker's routine** (a bout without the owner's call): he tries a move the town doesn't know as a finish yet,
 *   and saves a known finish for the bouts its man is booked to win clean, so it never hits without finishing.
 *
 * A world carries the move rules (`World.moves`) or doesn't; without them nothing here is read, no draw is made and
 * every older world plays as before. The tick seeds a wrestler's move the first week the rules see him. Hits are drawn
 * from a stream keyed by the week, the night, the bout and the wrestler, so they never move another draw.
 */
export interface MoveRules {
  readonly version: 1;
}

export type MoveKind = 'hold' | 'throw' | 'strike' | 'aerial';

export interface MoveDef {
  readonly id: string;
  /** As the Courier writes it: "with his airplane spin". */
  readonly name: string;
  readonly kind: MoveKind;
}

/** The period's moves (1950–52 reports: the airplane spin, the piledriver, the Boston crab, the body slam and press, the flying head scissors). */
export const MOVES: readonly MoveDef[] = Object.freeze([
  { id: 'boston_crab', name: 'Boston crab', kind: 'hold' },
  { id: 'sleeper', name: 'sleeper hold', kind: 'hold' },
  { id: 'abdominal_stretch', name: 'abdominal stretch', kind: 'hold' },
  { id: 'indian_deathlock', name: 'Indian deathlock', kind: 'hold' },
  { id: 'airplane_spin', name: 'airplane spin', kind: 'throw' },
  { id: 'piledriver', name: 'piledriver', kind: 'throw' },
  { id: 'slam_and_press', name: 'body slam and press', kind: 'throw' },
  { id: 'backbreaker', name: 'backbreaker', kind: 'throw' },
  { id: 'forearm_smash', name: 'forearm smash', kind: 'strike' },
  { id: 'knee_drop', name: 'knee drop', kind: 'strike' },
  { id: 'flying_tackle', name: 'flying tackle', kind: 'strike' },
  { id: 'dropkick', name: 'dropkick', kind: 'aerial' },
  { id: 'flying_head_scissors', name: 'flying head scissors', kind: 'aerial' },
  { id: 'flying_body_press', name: 'flying body press', kind: 'aerial' },
].map((m) => Object.freeze(m as MoveDef)));

const BY_ID: ReadonlyMap<string, MoveDef> = new Map(MOVES.map((m) => [m.id, m]));
export const moveDef = (id: string): MoveDef | undefined => BY_ID.get(id);

/** The kinds that suit each ring style: a technician's hold, a strong man's throw, a brawler's strike, a flier's dropkick. */
export const STYLE_KINDS: Readonly<Record<RingStyle, readonly MoveKind[]>> = Object.freeze({
  technical: ['hold'],
  power: ['throw'],
  brawler: ['strike'],
  aerial: ['aerial'],
  allRounder: ['hold', 'throw', 'strike'],
});

/** A wrestler's signature move and what it has earned (D196). */
export interface SignatureMove {
  /** A `MOVES` id. */
  readonly id: string;
  /** Stan's two suggestions for him, the first his starting move. */
  readonly choices: readonly [string, string];
  /** How surely he hits it, 0–1. */
  readonly reliability: number;
  /** How well each town knows it, by town id, 0–1; a town that has never seen him hit it is absent. */
  readonly towns: Readonly<Record<string, number>>;
  /** Bouts he has tried it in, hits, and wins with it (the deciding fall), since he took it up. */
  readonly tries: number;
  readonly hits: number;
  readonly wins: number;
  /** The week he took it up (0: the world's start, or the week the rules first saw him). */
  readonly since: number;
}

/** The owner's call on one wrestler's move in one bout: go for it, or keep it out of sight. */
export type MoveCall = 'try' | 'save';

// ---- the numbers (`sim moves` tunes them) ------------------------------------------------------------------------

/** Reliability of a move just taken up by a green wrestler, and of a veteran's own (MOVE_VETERAN_MATCHES or more). */
export const MOVE_RELIABILITY_START = 0.3;
export const MOVE_RELIABILITY_VETERAN = 0.85;
/** Recognition of a veteran's move in every town of the territory on the day the rules first see him. */
export const MOVE_RECOGNITION_VETERAN = 0.6;
/** Career matches that make a veteran. */
export const MOVE_VETERAN_MATCHES = 1000;
/** The share of his experience a wrestler brings to a new move. */
export const MOVE_SWITCH_KEEP = 0.5;
/** Each try closes this share of the gap to 1, at a full setup. */
export const MOVE_LEARN = 0.04;
/** Each hit closes this share of the town's gap to 1, in a featured bout; MOVE_UNDERCARD of it on the undercard. */
export const MOVE_TOWN = 0.12;
export const MOVE_UNDERCARD = 0.5;
/** A hit lifts the bout by this much at full recognition, against an opponent who matters as much as he does. */
export const MOVE_POP = 0.08;
/** A miss costs the bout this much. */
export const MOVE_MISS = 0.015;
/** A town knows it from here, and a move this reliable is a finish. */
export const MOVE_KNOWN = 0.5;
export const MOVE_RELIABLE = 0.7;
/** A town is catching on from here (the road's line). */
export const MOVE_CATCHING = 0.25;
/** A known finish that hits and doesn't win loses this share of the town's recognition. */
export const MOVE_SPOIL = 0.08;
/** Winning a blowoff with it lifts the payoff's Star Power transfer by this much at full recognition. */
export const MOVE_PAYOFF = 0.15;

export function withMoves<T extends Pick<World, 'moves'>>(world: T): T {
  return Object.freeze({ ...world, moves: Object.freeze({ version: 1 as const }) });
}

/** Stan's two suggestions for a wrestler of this style: drawn from his own stream, the same every time. */
export function moveChoicesOf(seed: number, character: Pick<Character, 'id'>, style: RingStyle): readonly [string, string] {
  const rng = new RngStream(seedKeyedStream(seed, 'move', `choice/${character.id}`));
  const kinds = STYLE_KINDS[style];
  const pool = MOVES.filter((m) => kinds.includes(m.kind)).map((m) => m.id);
  const first = pool[Math.floor(rng.nextFloat() * pool.length)]!;
  const rest = pool.filter((x) => x !== first);
  const second = rest[Math.floor(rng.nextFloat() * rest.length)]!;
  return [first, second];
}

/** His experience, 0 (green) to 1 (a veteran). */
export const moveExperience = (careerMatches: number): number => clamp(careerMatches / MOVE_VETERAN_MATCHES, 0, 1);

/**
 * His signature move's ID, as information (D203: the move rules parked for new games): the move he works under the
 * rules, else the one Stan would suggest first (`moveChoicesOf`, a stream keyed by his ID, so reading it moves no other
 * draw). Null for an ID with no character.
 */
export function signatureMoveId(world: Pick<World, 'identity' | 'characters' | 'wrestlers'>, id: string): string | null {
  const worked = world.wrestlers[id]?.move;
  if (worked) return worked.id;
  const ch = world.characters[id];
  if (!ch) return null;
  return moveChoicesOf(world.identity.seed, ch, ringStyleOf(world.identity.seed, ch, world.wrestlers[id]?.attraction?.kind === 'giant'))[0];
}

/** The move a wrestler has on the day the rules first see him: Stan's first suggestion, known as well as his experience. */
export function seedMove(choices: readonly [string, string], careerMatches: number, townIds: readonly string[], week: number): SignatureMove {
  const e = moveExperience(careerMatches);
  const known = MOVE_RECOGNITION_VETERAN * e;
  return Object.freeze({
    id: choices[0], choices: Object.freeze([...choices]) as unknown as readonly [string, string],
    reliability: MOVE_RELIABILITY_START + (MOVE_RELIABILITY_VETERAN - MOVE_RELIABILITY_START) * e,
    towns: Object.freeze(known > 0 ? Object.fromEntries([...townIds].sort().map((t) => [t, known])) : {}),
    tries: 0, hits: 0, wins: 0, since: week,
  });
}

/** The owner switches him to his other suggestion: a new move, learned with half his experience, that no town knows yet. */
export function switchMove(m: SignatureMove, to: string, careerMatches: number, week: number): SignatureMove {
  if (!m.choices.includes(to)) throw new Error(`switchMove: ${to} isn't one of Stan's suggestions (${m.choices.join(', ')})`);
  if (to === m.id) throw new Error(`switchMove: he already works the ${moveDef(to)?.name ?? to}`);
  const e = moveExperience(careerMatches) * MOVE_SWITCH_KEEP;
  return Object.freeze({ ...m, id: to, reliability: MOVE_RELIABILITY_START + (MOVE_RELIABILITY_VETERAN - MOVE_RELIABILITY_START) * e, towns: Object.freeze({}), tries: 0, hits: 0, wins: 0, since: week });
}

/** How well the bout sets the move up, 0.525–1: a reliable opponent (his storytelling, 0–100) and the time to build to it. */
export function moveSetup(opponentStory: number, minutes: number): number {
  return (0.75 + 0.25 * clamp(opponentStory, 0, 100) / 100) * (0.7 + 0.3 * clamp((minutes - 4) / 6, 0, 1));
}

/** The chance he hits it tonight. */
export const moveHitChance = (reliability: number, setup: number): number => clamp(reliability * setup, 0.02, 0.97);

/** A move this reliable, known this well in the town: a finish. */
export const isFinish = (reliability: number, recognition: number): boolean => reliability >= MOVE_RELIABLE && recognition >= MOVE_KNOWN;

/**
 * The booker's routine call (no call from the owner): try a move the town doesn't know as a finish yet; save a known
 * finish for the bouts its man is booked to win clean, so the town never sees it hit without finishing.
 */
export function routineCall(reliability: number, recognition: number, winsClean: boolean): MoveCall {
  return !isFinish(reliability, recognition) || winsClean ? 'try' : 'save';
}

/** How much the opponent matters, 0.5–1: hitting it on a man the crowd doesn't care about means less. */
export const opponentWeight = (selfStarPower: number, oppStarPower: number): number => 0.5 + 0.5 * Math.min(1, Math.max(0, oppStarPower) / Math.max(1, selfStarPower));

/** The bout's factor from his try: a hit lifts it by what the town knows, a miss costs a little, a saved move nothing. */
export function moveLift(tried: boolean, hit: boolean, recognition: number, oppWeight: number): number {
  if (!tried) return 1;
  return hit ? 1 + MOVE_POP * recognition * oppWeight : 1 - MOVE_MISS;
}

/** One draw: does he hit it? Keyed by the week, the night, the bout and the man. */
export function drawHit(seed: number, key: string, chance: number): boolean {
  return new RngStream(seedKeyedStream(seed, 'move', key)).nextFloat() < chance;
}

/** What one bout did to his move: reliability from the try, the town's recognition from a hit. */
export function moveAfter(m: SignatureMove, b: { townId: string; tried: boolean; hit: boolean; deciding: boolean; featured: boolean; setup: number }): SignatureMove {
  if (!b.tried) return m;
  const reliability = m.reliability + MOVE_LEARN * b.setup * (1 - m.reliability);
  const r0 = m.towns[b.townId] ?? 0;
  let r = r0;
  if (b.hit) {
    if (isFinish(m.reliability, r0) && !b.deciding) r = r0 * (1 - MOVE_SPOIL);
    else r = r0 + MOVE_TOWN * (b.featured ? 1 : MOVE_UNDERCARD) * (1 - r0);
  }
  const towns = r === r0 ? m.towns : Object.freeze({ ...m.towns, [b.townId]: r });
  return Object.freeze({ ...m, reliability, towns, tries: m.tries + 1, hits: m.hits + (b.hit ? 1 : 0), wins: m.wins + (b.deciding ? 1 : 0) });
}

/** The road's word when a town's recognition crosses a line upward: it's catching on, or the town knows it. */
export function townCrossing(before: number, after: number): 'catching' | 'known' | null {
  if (before < MOVE_KNOWN && after >= MOVE_KNOWN) return 'known';
  if (before < MOVE_CATCHING && after >= MOVE_CATCHING) return 'catching';
  return null;
}

/** The blowoff payoff's lift when its winner takes the deciding fall with his move. */
export const movePayoffLift = (recognition: number): number => 1 + MOVE_PAYOFF * recognition;

export const moveHitEntry = defineEntry<{ reliability: number; opponentStory: number; minutes: number }, number>({
  id: 'match.move.hit',
  specSection: '4.3',
  description: 'Under the move rules (D196), the chance a wrestler hits his signature move: his reliability, set up by a reliable opponent and a bout long enough to build to it.',
  formulaText: [
    'setup = (0.75 + 0.25 × Story_opp/100) × (0.7 + 0.3 × clamp((t − 4)/6, 0, 1))',
    'P(hit) = clamp(reliability × setup, 0.02, 0.97)',
  ].join('\n'),
  constants: [],
  compute: ({ reliability, opponentStory, minutes }) => moveHitChance(reliability, moveSetup(opponentStory, minutes)),
  boundaryCases: [
    { input: { reliability: 0.85, opponentStory: 100, minutes: 12 }, expected: 0.85, note: 'a veteran\'s move against a reliable hand with time: as sure as he is' },
    { input: { reliability: 0.3, opponentStory: 0, minutes: 4 }, expected: 0.3 * 0.75 * 0.7, note: 'a green man\'s new move, a green opponent, no time: about one in six' },
    { input: { reliability: 1, opponentStory: 100, minutes: 20 }, expected: 0.97, note: 'never certain' },
  ],
});

export const moveLiftEntry = defineEntry<{ tried: boolean; hit: boolean; recognition: number; oppWeight: number }, number>({
  id: 'match.move.lift',
  specSection: '4.6',
  description: 'Under the move rules (D196), a signature move the town knows lifts the bout when he hits it, scaled by how much the opponent matters; a miss costs a little; a saved move nothing.',
  formulaText: [
    'hit: × (1 + MOVE_POP × recognition_town × w_opp);  MOVE_POP = 0.08;  w_opp = 0.5 + 0.5 × min(1, SP_opp / SP_self)',
    'miss: × (1 − MOVE_MISS);  MOVE_MISS = 0.015;  saved: × 1',
  ].join('\n'),
  constants: [],
  compute: ({ tried, hit, recognition, oppWeight }) => moveLift(tried, hit, recognition, oppWeight),
  boundaryCases: [
    { input: { tried: true, hit: true, recognition: 1, oppWeight: 1 }, expected: 1.08, note: 'a finish the town knows, on a man who matters' },
    { input: { tried: true, hit: true, recognition: 0, oppWeight: 1 }, expected: 1, note: 'a move nobody knows yet lifts nothing' },
    { input: { tried: true, hit: false, recognition: 0.8, oppWeight: 1 }, expected: 1 - MOVE_MISS, note: 'he went for it and missed' },
    { input: { tried: false, hit: false, recognition: 0.8, oppWeight: 1 }, expected: 1, note: 'saved for another night' },
  ],
});

export const moveGrowthEntry = defineEntry<{ reliability: number; recognition: number; setup: number; hit: boolean; deciding: boolean; featured: boolean }, { reliability: number; recognition: number }>({
  id: 'dev.move',
  specSection: '6.1',
  description: 'Under the move rules (D196), every try makes a signature move more reliable, and a hit teaches the town to look for it; a known finish that hits and doesn\'t win loses some of the town\'s belief.',
  formulaText: [
    'reliability += MOVE_LEARN × setup × (1 − reliability);  MOVE_LEARN = 0.04',
    'hit: recognition += MOVE_TOWN × (featured ? 1 : 0.5) × (1 − recognition);  MOVE_TOWN = 0.12',
    'a finish (reliability ≥ 0.7, recognition ≥ 0.5) that hits without the deciding fall: recognition × (1 − MOVE_SPOIL);  MOVE_SPOIL = 0.08',
  ].join('\n'),
  constants: [],
  compute: ({ reliability, recognition, setup, hit, deciding, featured }) => {
    const m = moveAfter({ id: 'x', choices: ['x', 'y'], reliability, towns: { t: recognition }, tries: 0, hits: 0, wins: 0, since: 0 }, { townId: 't', tried: true, hit, deciding, featured, setup });
    return { reliability: m.reliability, recognition: m.towns.t ?? 0 };
  },
  boundaryCases: [
    { input: { reliability: 0.3, recognition: 0, setup: 1, hit: true, deciding: false, featured: true }, expected: { reliability: 0.3 + 0.04 * 0.7, recognition: 0.12 }, note: 'a new move hit in a main event: a little surer, and the town starts to notice' },
    { input: { reliability: 0.3, recognition: 0.2, setup: 1, hit: false, deciding: false, featured: true }, expected: { reliability: 0.328, recognition: 0.2 }, note: 'a miss still teaches him; the town learns nothing' },
    { input: { reliability: 0.8, recognition: 0.6, setup: 1, hit: true, deciding: false, featured: false }, expected: (o) => Math.abs(o.recognition - 0.6 * 0.92) < 1e-12, note: 'his finish hit and didn\'t finish: the town believes it a little less' },
    { input: { reliability: 0.8, recognition: 0.6, setup: 1, hit: true, deciding: true, featured: true }, expected: (o) => Math.abs(o.recognition - 0.648) < 1e-12, note: 'his finish won it: the town believes it more' },
  ],
});
