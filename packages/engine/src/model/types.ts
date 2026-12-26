/**
 * Simulation model types used from build step 2 on (brief §5). Fields arrive
 * with the step that needs them; this is the minimum the weekly loop, the
 * ledger and the worked week require. Character core traits, relationships,
 * estimates and AI views are added in steps 3, 4 and 8.
 */
import type { NightResult } from '../match/night';
import type { CrowdState } from '../sim/crowd';
import type { MoveCall, SignatureMove } from '../sim/moves';
import type { TownBeat } from '../rel/towns';
import type { TastePair, TasteScore, TownTaste } from '../rel/tastes';
import type { Settlement } from '../rel/settled';
import type { Cents } from '../core/money';
import type { PromotionProfile } from '../gen/identity';
import type { Attraction } from '../sim/attraction';
import type { PremiseChoice, ProgramPremise } from '../rel/premise';

export type Alignment = 'face' | 'heel';
export type Weekday = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat';
export type DialLevel = 'low' | 'normal' | 'high';
export type OwnerArchetype = 'old_schooler' | 'money_man' | 'showman' | 'expansionist';

/** One town on the loop with its single venue (spec §5.1). Towns are listed in loop order: A (largest, Monday) … E (Friday). */
export interface Town {
  readonly id: string;
  readonly name: string;
  readonly population: number;
  readonly capacity: number;
  /** Short-term buzz in [−1, 1] (spec §5.4). */
  readonly buzz: number;
  /** Longer-term popularity (goodwill toward the promotion) in [0, 100] (spec §5.8). */
  readonly popularity: number;
  /** Promotion reputation in [0, 100]: how far the town's fans trust the promotion to deliver what it advertises (D98, D109) [override O103]. Separate from popularity. */
  readonly reputation: number;
  /**
   * The crowd's taste (D158, D110's first piece; the style plan's step 4): its Smart grade on 0–100, how much it wants a
   * result. Under the style rules a finish's buzz cost scales with it (SMART_FINISH_K); absent means 50, an ordinary crowd.
   */
  readonly smart?: number;
  /** Towns with tastes (I418): what the town loves and hates, dealt with the world. Absent without the town rules. */
  readonly taste?: TownTaste;
  /**
   * The promo ends (D218): the share a closing promo here lifts the town's next show's demand by, spent and cleared at
   * that show. Absent: none waiting.
   */
  readonly closerLift?: number;
}

/** A town as given to a new world: buzz defaults to 0, popularity and reputation to 50 (spec §5.8: a new promotion). */
export type TownInput = Omit<Town, 'buzz' | 'popularity' | 'reputation'> & Partial<Pick<Town, 'buzz' | 'popularity' | 'reputation'>>;

// ---- characters (spec §2) ---------------------------------------------------

export const TRAIT_NAMES = ['athleticism', 'constitution', 'charisma', 'creativity', 'businessSense', 'workEthic', 'loyalty', 'ego'] as const;
export type TraitName = (typeof TRAIT_NAMES)[number];

/** A core trait's hidden start, floor and ceiling on 0–100. Fixed after generation in M1 (spec §2.1); the start is the trait's value. */
export interface TraitTriple {
  readonly start: number;
  readonly floor: number;
  readonly ceiling: number;
}

export type CharacterSource = 'school' | 'other' | 'veteran' | 'staff';

/** A persistent person. Roles are hats: wrestler state and staff grades are kept separately, keyed by the character ID. */
export interface Character {
  readonly id: string;
  readonly name: string;
  /** Week of birth on the world's week scale (negative = before week 0). Age at week w = (w − birthWeek) / 52. */
  readonly birthWeek: number;
  readonly source: CharacterSource;
  /** For "other" recruits: the per-person boom (true) or bust (false) draw (spec §2.2). */
  readonly boom: boolean | null;
  readonly traits: Readonly<Record<TraitName, TraitTriple>>;
  /** Hidden alignment leans, U(0, 1) (spec §2.2). */
  readonly faceLean: number;
  readonly heelLean: number;
  /**
   * The booking division (D143): set on every wrestler of a mixed world (draft recipe 3). Absent means the men's
   * division, so older records resolve without rewriting saved data. Eligibility reads this, never a name.
   */
  readonly division?: Division;
}

/** A booking division (D143). */
export type Division = 'men' | 'women';
/** A character's booking division: absent is the men's (D143). */
export const divisionOf = (ch: Pick<Character, 'division'> | undefined): Division => ch?.division ?? 'men';

/** The words that stand for one wrestler in prose (backlog 34): set by the division, never by a name. */
export interface Pronouns {
  readonly he: string;
  readonly him: string;
  readonly his: string;
  readonly himself: string;
  readonly He: string;
  readonly His: string;
}
const HE: Pronouns = Object.freeze({ he: 'he', him: 'him', his: 'his', himself: 'himself', He: 'He', His: 'His' });
const SHE: Pronouns = Object.freeze({ he: 'she', him: 'her', his: 'her', himself: 'herself', He: 'She', His: 'Her' });
/**
 * The one place a wrestler's pronouns come from (backlog 34): the women's division reads she/her, the men's (and an
 * undivided world, where the division is absent) keeps exactly the words it always had. Office staff are not wrestlers.
 */
export const pronouns = (division: Division | undefined): Pronouns => (division === 'women' ? SHE : HE);

/** A grade with its hidden floor and ceiling (spec §1.4). Floor ≤ ceiling always (overrides O7, O8). */
export interface BoundedGrade {
  readonly value: number;
  readonly floor: number;
  readonly ceiling: number;
}

export interface WrestlerGrades {
  readonly physicality: BoundedGrade;
  readonly persona: BoundedGrade;
  readonly storytelling: BoundedGrade;
  readonly face: BoundedGrade;
  readonly heel: BoundedGrade;
}

/**
 * 'prospect': in the talent pool, unsigned; 'unsigned': left after the signing window (spec §9); 'away': lost a
 * loser-leaves-town match and is out of the territory for a while, still under contract (D150).
 */
export type WrestlerStatus = 'prospect' | 'active' | 'suspended' | 'away' | 'retired' | 'released' | 'departed' | 'unsigned';

export interface WrestlerState {
  readonly face?: string;
  /** The character's ID. */
  readonly id: string;
  /** His legal name (on the office's records). */
  readonly name: string;
  /** The name he's billed under, from the naming generator (D118); absent on worlds made before ring names. */
  readonly ringName?: string;
  /**
   * His camera term for TV Presence (D178 slice 2), 0–100, when a scenario authored it; absent: drawn from his own stream
   * (sim/presence.ts). Read only under the Presence rules.
   */
  readonly camera?: number;
  readonly alignment: Alignment;
  /** The week the owner last turned him (D128 H4) [override O108]; absent if never. */
  readonly turnedWeek?: number;
  readonly grades: WrestlerGrades;
  /** Standing rating, ≥ 0 (spec §1.2, §6.5). */
  readonly starPower: number;
  /** Short-term results and crowd memory in walk-v1 only. */
  readonly crowd?: CrowdState;
  /** Under the promo rules (D211): weeks in a row he has pushed himself on the microphone; absent: none (never 0). */
  readonly selfPromos?: number;
  /** Longevity grade (spec §6.4). Retirement below the F− edge (override O11). */
  readonly longevity: number;
  /** Longevity on entry; its soft ceiling is longevityStart + 5 (spec §6.4). */
  readonly longevityStart: number;
  readonly promoterLoyalty: number;
  readonly doBusiness: number;
  /** Refusal precedent p_i (spec §4.12). */
  readonly refusalPrecedent: number;
  readonly status: WrestlerStatus;
  /** Full weeks of suspension still to serve after this one (spec §4.13); 0 when not suspended. */
  readonly suspendedWeeksLeft: number;
  /** Full weeks still away after a loser-leaves-town loss (D150); absent when he isn't away. */
  readonly awayWeeksLeft?: number;
  /** The week he came back from being away (D150), for the return's fading lift; absent if he never left. */
  readonly returnedWeek?: number;
  /** Set when Longevity falls below the retirement threshold; takes effect at the start of next week (spec §0). */
  readonly pendingRetirement: boolean;
  /** Set by the weekly off-map departure roll (spec §9); takes effect at the start of next week. */
  readonly pendingDeparture: boolean;
  /** He isn't staying (D157): not renewed, or he jumped for money; or a Special Attraction's tour is over (D164 step 5). He works out this week and leaves at its end. Absent otherwise. */
  readonly leaving?: 'not_renewed' | 'jumped' | 'tour_ended';
  /** Under the living market, with `leaving: 'not_renewed'`: the owner let him go, rather than being turned down (I428). */
  readonly letGo?: true;
  /** Economy 1 (D157): consecutive weeks his guarantee has been materially below his worth; absent when not short. */
  readonly weeksShort?: number;
  /** Economy 1 (D157): the share of his Promoter Loyalty lost to underpay, still unfaded; absent when none. */
  readonly payPull?: number;
  /** Salary talks (D257): what he has gone without under this deal, past the grace period, in cents. A new deal clears it. */
  readonly owed?: number;
  /** Salary talks (D257): the week the owner turned down his raise, under this deal. */
  readonly saidNo?: number;
  /** He jumped for money (D157): the outside office he went to (an `OutsideContact` id), until he leaves. */
  readonly jumpedTo?: string;
  /** Consecutive weeks on neither card (suspension weeks neither count nor reset it), for §9 departures. */
  readonly weeksUnbooked: number;
  readonly careerMatches: number;
  readonly lifetimeAppearances: number;
  /** Nights worked in each of the last four completed weeks, oldest first (for the injury chance, spec §6.4). */
  readonly recentNights: readonly number[];
  /** A personal deal (D156, D157) in economies 1 and 2. A visitor has separate terms. */
  readonly deal?: Deal;
  /** A Special Attraction (D164 step 5): an authored record with its hook, market and appearance window; absent for everyone else. */
  readonly attraction?: Attraction;
  /** His signature move (D196), under the move rules; seeded the first week the rules see him. Absent otherwise. */
  readonly move?: SignatureMove;
}

/**
 * A wrestler's personal deal (D156, D157): a weekly guarantee in place of the flat retainer, and points, his negotiated
 * share of the nightly payoff. Both are held for the deal's term.
 */
export interface Deal {
  /** Stable: "<wrestler id>/<signing number>", for the decision log and the keyed draws. */
  readonly key: string;
  /** Per week, paid like the retainer (not while suspended or away). Positive, whole dollars. */
  readonly guarantee: Cents;
  /** A weight in the nightly split (economy 1) or a percentage of the gate (economy 2). */
  readonly points: number;
  /** Opening guarantee given up for points, in cents. Negative for a higher guarantee. */
  readonly traded?: Cents;
  /** The week it was signed (0 for a world's opening roster). */
  readonly signedWeek: number;
  /** The week it ends: its renewal is settled at the start of that week, before booking. */
  readonly endsWeek: number;
  /** Under salary talks (D253): how far under his ask he signed, as a share (0: he got it). Absent: nobody bargained over it. */
  readonly cut?: number;
  /** Under salary talks: his Drawing Power when he signed it, and the week he first signed here. */
  readonly power?: number;
  readonly since?: number;
}

// ---- staff (spec §2.4) ------------------------------------------------------

export interface OwnerGrades {
  readonly talentEvaluation: number;
  readonly negotiation: number;
  readonly promotion: number;
  readonly financialMgmt: number;
  readonly lockerRoomLeadership: number;
}

export interface BookerGrades {
  readonly matchMaking: number;
  readonly longTermPlanning: number;
  readonly talentEvaluation: number;
  readonly crowdReading: number;
  readonly lockerRoomMgmt: number;
}

export interface AnnouncerGrades {
  readonly framing: number;
  readonly sellingTheStory: number;
  readonly credibility: number;
  readonly damageControl: number;
  readonly starMaking: number;
  readonly promoterLoyalty: number;
}

/** Fixed staff in M1 calibration runs (spec §2.4: no aging, growth or succession). Each is a character in `World.characters`. */
export interface StaffSet {
  readonly owner: { readonly id: string; readonly archetype: OwnerArchetype; readonly yearsInBusiness: number; readonly grades: OwnerGrades };
  readonly booker: { readonly id: string; readonly yearsInBusiness: number; readonly grades: BookerGrades };
  readonly announcer: { readonly id: string; readonly yearsInBusiness: number; readonly grades: AnnouncerGrades };
}

export interface Dials {
  readonly production: DialLevel;
  readonly promotion: DialLevel;
}

/**
 * What the promotion features (D158, docs/STYLE-PLAN.md): each style decides one kind of close call. Ring-first, the
 * featured bout by the match the pair should have; Feud-first, a running feud over a standalone match, and one more
 * week for a proven feud; Attraction-led, the big card's advertised bout by Star Power and Look; Balanced, nothing.
 */
export type FeatureStyle = 'ring' | 'feud' | 'attraction' | 'balanced';
/** How a promotion builds its roster (D158): Veteran-led, Mixed (today's) or Develop prospects. */
export type RosterStyle = 'veteran' | 'mixed' | 'develop';

export interface Promotion {
  readonly id: string;
  readonly name: string;
  readonly staff: StaffSet;
  /** Roster wrestler IDs, sorted. */
  readonly roster: readonly string[];
  readonly cash: Cents;
  readonly dials: Dials;
  /** Ticket price in cents (floor and step: spec §12): the road's, and Saturday's unless it has its own. */
  readonly ticketPrice: Cents;
  /**
   * Saturday's own price (D199), under the admission rules: every big show (the monthly show, the Classic, an added
   * Saturday, Port Adair's) charges it. Absent: Saturday charges `ticketPrice`.
   */
  readonly saturdayPrice?: Cents;
  /**
   * Who last set Saturday's price (the 0.54.0 review), under the admission rules: 'office' when it was the office's own
   * call, 'owner' when the owner chose it (a price, or the road's). The office reprices Saturday only while it's its own
   * to price: never set, or set by the office. Absent with a price set (an older world): the owner's.
   */
  readonly saturdayBy?: 'office' | 'owner';
  /**
   * The office's Saturday record (the 0.54.0 review), under the admission rules: each town's last two Saturday shows,
   * oldest first, with the price each charged. The books keep eight weeks; a town's Saturdays come a month or more
   * apart, so its pricing evidence is kept here. Absent in an older world: rebuilt from its books at its next week.
   */
  readonly saturdayHouses?: Readonly<Record<string, readonly SaturdayHouse[]>>;
  /** The booking philosophy (D158): read only under the style rules (`World.style`); absent is Balanced. */
  readonly featureStyle?: FeatureStyle;
  /** How the promotion builds its roster (D158, the style plan's step 2): read only under the style rules; absent is Mixed. */
  readonly rosterStyle?: RosterStyle;
  /** The town the booker is winning over (I418), under the town rules, and the wrestlers in the owner's own plans he leaves alone. */
  readonly winOver?: { readonly town: string; readonly keep?: readonly string[] };
  /** The owner's own cap on points (I525), below the game's limit; absent is none. */
  readonly pointsCap?: number;
  /** Organization Prestige, a standing rating ≥ 0 (spec §6.7; updated from step 7). */
  readonly prestige: number;
  /** Roster-wide refusal precedent from story angles (spec §4.12–4.13), added to every wrestler's p_i; decays 50%/year. */
  readonly rosterPrecedent: number;
  /** This year's December event budget, once the owner commits it in the autumn; null before then (D98, D109) [override O103]. */
  readonly eventBudget: EventBudget | null;
  /** The most recent tentpole's crowd, for the owner's next budget (a sellout needs no more ads) [override O104]. */
  readonly lastTentpole: { readonly year: number; readonly attendance: number; readonly capacity: number } | null;
  /** Who the promotion is (D128 H1): descriptive only. Absent in worlds made before it; `promotionProfile` defaults it. */
  readonly profile?: PromotionProfile;
  /**
   * The sandbox's opening allowance (D135): what the draft drew on and what signings draw on through `until`. Absent
   * outside the sandbox, and dropped once its weeks are over.
   */
  readonly allowance?: Allowance;
  /** The promotion's local championship (D138). Absent in promotions without one (Road to December, the stock run). */
  readonly title?: Championship;
  /** The week each stipulation last ran (D150), for its freshness; absent until one has. */
  readonly stipLastRun?: Readonly<Partial<Record<StipulationKind, number>>>;
}

/**
 * A local championship (D138): it changes hands only on a decisive win (clean or dirty) in a title match at a big show;
 * a disqualification, a no contest or a cancelled show leaves it where it is, and the champion's leaving vacates it.
 */
export interface Championship {
  /** Its stable ID ('heavyweight'). Absent on belts made by 0.19.0, which read as `DEFAULT_TITLE_ID` (`titleIdOf`). */
  readonly id?: string;
  readonly name: string;
  /** Who may hold it (D138, the designer, 2026-12-02): the Heavyweight Championship is the men's title. Absent: 'men'. */
  readonly division?: TitleDivision;
  /** The champion, or null while it's vacant. */
  readonly holder: string | null;
  /** 0–100. Grows with good title matches and falls with poor ones and with a vacancy. Descriptive only: no draw bonus until one is measured (D138). */
  readonly prestige: number;
  /** Every reign, oldest first; while the title is held, the last is the current one (no `ended`). */
  readonly lineage: readonly TitleReign[];
  /**
   * The advertised crowning night (D168): the absolute week of the big show where a commissioned belt is first put on
   * the line. Until then it can't be booked. Absent on a belt a promotion opened with (the sandbox's), which can be
   * contested at once.
   */
  readonly crowning?: number;
}

/** A title's division. A women's title comes once that division can sustain defenses (D138 build 2). */
export type TitleDivision = 'men' | 'open';

/** One reign in a championship's lineage (D138). */
export interface TitleReign {
  readonly holder: string;
  /** The absolute week, night and town he won it. */
  readonly won: number;
  readonly day: Weekday;
  readonly townId: string;
  /** The champion he beat, or null when he won the vacant title. */
  readonly from: string | null;
  readonly finish: 'clean' | 'dirty';
  /** The official (raw) star rating of the match he won it in. */
  readonly starsRaw: number | null;
  /** Title matches he came out of still champion. */
  readonly defenses: number;
  /** The absolute week the reign ended, and how; absent while it lasts. */
  readonly ended?: number;
  readonly endedBy?: 'lost' | 'retired' | 'departed' | 'released';
}

/** The opening allowance (D135): a fixed charge by tier against what's left, for each signing while it lasts. */
export interface Allowance {
  /** What's left, in cents. */
  readonly left: Cents;
  /** Signings draw on it through this week (absolute); after it, the usual rules apply. */
  readonly until: number;
  /** Card-rank cuts (O30's score): at least `star` is a star, at least `regular` a regular, otherwise a prospect. */
  readonly cuts: { readonly star: number; readonly regular: number };
  readonly charges: { readonly star: Cents; readonly regular: Cents; readonly prospect: Cents };
  /**
   * What each drafted or signed wrestler was charged (Parking lot 70): a retirement or a departure the office didn't
   * choose returns it while the allowance is open. Absent in runs saved before engine 0.61.0, which return nothing.
   */
  readonly charged?: Readonly<Record<string, Cents>>;
}

/** The owner's December event budget (D98, D109) [override O103]: paid when committed, spent on the tentpole. */
export interface EventBudget {
  /** The calendar year whose tentpole it pays for. */
  readonly year: number;
  /** Production: lifts match quality on the night, with diminishing returns. */
  readonly production: Cents;
  /** Promotion: part spread over the build weeks as buzz in the tentpole town, the rest spent on the night. */
  readonly promotion: Cents;
}

/** 'draw': a time-limit draw (D150), with no winner. */
export type FinishType = 'clean' | 'dirty' | 'dq' | 'draw';
/** A stipulation (D150): two out of three falls, no disqualification, the steel cage, loser leaves town. */
export type StipulationKind = 'falls' | 'nodq' | 'cage' | 'llt';

/** A two-out-of-three-falls match's score (D207): the winner's falls to the loser's, or a fall apiece on time. */
export type FallScore = '2-1' | '2-0' | '1-1';
export type CardKind = 'loop' | 'big' | 'tentpole';

/** A booked match. Card matches are listed in running order: index 0 is the opener, the last is the main event. */
export interface MatchBooking {
  readonly id: string;
  readonly wrestlers: readonly [string, string];
  readonly plannedWinner: string;
  readonly finish: FinishType;
  readonly minutes: number;
  /** The planned blowoff of this pair's program (spec §3.2). Only on big-show and tentpole cards. */
  readonly blowoff?: boolean;
  /**
   * The championship on the line (D138), by the belt's ID. Only on big-show and tentpole cards, at most one a card, with
   * the champion in it unless the title is vacant, and both wrestlers eligible for its division. `true`, as 0.19.0 booked
   * it, means the promotion's one belt.
   */
  readonly title?: string | true;
  /** The stipulation (D150). Only on big-show and tentpole cards; a substitute drops it. */
  readonly stip?: StipulationKind;
  /**
   * The fall score (D207), only on a two-out-of-three-falls match: 1–1 if and only if it's booked a draw. Absent on a falls
   * match reads as 2–1, or 1–1 for a draw.
   */
  readonly falls?: FallScore;
  /**
   * The owner's call on each wrestler's signature move in this bout (D196), by wrestler id: go for it, or save it. A
   * wrestler without a call gets the booker's routine. Read only under the move rules.
   */
  readonly moves?: Readonly<Record<string, MoveCall>>;
}

/** One match's share of the show's three finite resources (spec §4.7). Each sums to 1 across the card. */
export interface AllocationShare {
  /** Announcer focus f_m. */
  readonly focus: number;
  /** Production p_m. */
  readonly production: number;
  /** Hype h_m. */
  readonly hype: number;
}

/**
 * A promo segment: a wrestler, optionally aimed at a target (spec §4.11). Without the promo rules it runs before the
 * matches each night. Under them (D211) the speaker need not wrestle that night, and the promo has a focus, a tone and a
 * place on the card.
 */
export interface SegmentBooking {
  readonly id: string;
  readonly wrestlerId: string;
  readonly targetId?: string;
  /** What it pushes (D211): the speaker himself (Star Power now) or the match (the feud's heat). Absent: the match. */
  readonly focus?: 'self' | 'match';
  /** Which way (D211): trying to get over (cheers) or to get heat (boos). Absent: his own side's. */
  readonly tone?: 'over' | 'heat';
  /** Its place (D211): before or after a match on this card, by the match's ID. Absent: before the first match. */
  readonly at?: { readonly before: string } | { readonly after: string };
}

export interface Card {
  readonly id: string;
  readonly kind: CardKind;
  readonly matches: readonly MatchBooking[];
  /** Per-match resource shares, aligned with `matches`. Omitted: proportional to card-position weight (spec §4.7 default). */
  readonly allocation?: readonly AllocationShare[];
  readonly segments?: readonly SegmentBooking[];
}

/** The cards the booker builds at the start of the week (brief §3a). */
export interface WeekCards {
  readonly loop: Card;
  /** Present in big-show weeks: the big show or, in December, the tentpole. */
  readonly big?: Card;
  /** The booker's one line for each card where his booking philosophy changed something (D158). Never stored. */
  readonly notes?: { readonly loop?: string; readonly big?: string };
  /**
   * Premises for programs that start this week (D178), under the premise rules only: the owner's from Book a Feud, or
   * the booker's pick. Each pair must be booked against each other this week, and a running program keeps its premise.
   */
  readonly premises?: readonly PremiseChoice[];
  /**
   * Under the feud rules (D209): feuds declared and dropped this week. An owner's declaration needn't be booked this
   * week; a booker's names a pair booked against each other.
   */
  readonly feuds?: { readonly declare?: readonly FeudDeclaration[]; readonly drop?: readonly FeudDrop[] };
  /**
   * What the booker did to win over the town the owner named (I418), when he named one: how hard he leaned (0: not at
   * all, and the week is his usual one), the tastes his card moved on, the matches that aren't on his usual card, what his
   * usual card gave on each pair of tastes, for every card he leaned, and the kind of wrestler he's short of. Never stored.
   */
  readonly lean?: { readonly k: number; readonly did: readonly TastePair[]; readonly bouts: readonly string[]; readonly was: { readonly loop?: TasteScore; readonly big?: TasteScore }; readonly short?: 'style' | 'side' | 'names' };
}

/** Why a feud ended under the feud rules (D209). */
export type FeudEndReason = 'blowoff' | 'dropped' | 'lapsed' | 'faded' | 'left';
/** A feud declared on the week's cards (D209). */
export interface FeudDeclaration { readonly a: string; readonly b: string; readonly by: 'owner' | 'booker' }
/** A feud dropped on the week's cards (D209). */
export interface FeudDrop { readonly a: string; readonly b: string; readonly by: 'owner' | 'booker' }

/** One wrestler's choice in each of the four phases (opening, heat, comeback, finish): true = cooperate. */
export type PhaseChoices = readonly [boolean, boolean, boolean, boolean];

/** The announcer's choice in one phase (spec §4.5). */
export type BoothChoice = 'call' | 'sell';

/**
 * What actually happened in a match. `winnerId` is null for a no contest and a time-limit draw.
 * Test resolvers may leave out the optional parts; the real match model (§4) fills them all.
 */
export interface MatchOutcome {
  readonly winnerId: string | null;
  readonly finish: FinishType | 'no_contest';
  readonly minutes: number;
  /** Unrounded star rating (every downstream rule uses this; brief §3.7). Null from stand-in resolvers. */
  readonly starsRaw: number | null;
  /** Each wrestler's per-phase choices, keyed by wrestler ID. */
  readonly choices?: Readonly<Record<string, PhaseChoices>>;
  /** Stars rounded to the nearest ¼, for output only. */
  readonly starsDisplay?: number;
  /** Raw match quality after noise (spec §4.8). */
  readonly mOut?: number;
  /** The announcer's call/sell choice per phase. */
  readonly booth?: readonly [BoothChoice, BoothChoice, BoothChoice, BoothChoice];
  /** Individual performance per wrestler (spec §4.10). */
  readonly perf?: Readonly<Record<string, number>>;
  /** Wrestlers who competed at the finish, causing a no contest (spec §4.9). */
  readonly offenders?: readonly string[];
  /** Under the style rules (D182 release 3): the phase their styles fit in, and the factor it took (1: it didn't land). */
  readonly fit?: { readonly phase: 'heat' | 'comeback' | 'finish'; readonly factor: number };
  /** A falls match's score as it went (D207): the booked one, unless the finish broke. */
  readonly falls?: FallScore;
  /** Under the night's rules (I411): how far the night itself moved the match, and why. Absent on a broken finish. */
  readonly night?: NightResult;
  /** The length a cut main event was judged at, when that's less than its booking (I411). */
  readonly judged?: number;
}

/** A prospect in the talent pool and the week he arrived (spec §9). */
export interface PoolEntry {
  readonly listing?: import('../sim/market').Listing;
  readonly id: string;
  readonly arrivedWeek: number;
}

/** A prospect who left unsigned (spec §9): archived with his state when he left [override O75]. */
export interface PastProspect {
  readonly character: Character;
  readonly wrestler: WrestlerState;
  readonly arrivedWeek: number;
  readonly leftWeek: number;
}

/** One calendar year's scoring metrics (spec §10), written at week 52 (or at a fold). */
export interface YearRecord {
  readonly year: number;
  /** Weeks of the year simulated (52 for a complete year; fewer if the run started mid-year or folded). */
  readonly weeks: number;
  /** True when the promotion folded this year. */
  readonly folded: boolean;
  /** Owner: the year's profit, Δcash in cents. */
  readonly profit: Cents;
  /** Booker: Organization Prestige at year end. */
  readonly prestige: number;
  /** Announcer: Σ starsRaw × attendance/1000 over the matches he called. */
  readonly announcer: number;
  /** Wrestlers: Σ perf × attendance/1000, for everyone who worked this year. */
  readonly wrestlers: Readonly<Record<string, number>>;
  /** Wrestlers on the roster at the end of every week of the year, sorted (their year counts for scoring). */
  readonly fullYear: readonly string[];
}

/** Running totals for the year in progress. */
export interface YearToDate {
  readonly openingCash: Cents;
  readonly weeks: number;
  readonly announcer: number;
  readonly wrestlers: Readonly<Record<string, number>>;
  /** Weeks each wrestler ended on the roster this year. */
  readonly rosterWeeks: Readonly<Record<string, number>>;
}

// ---- the promotion's recent records (for the owner's decisions, spec §7.1) ----

/** One show as the promotion's books record it. */
export interface ShowRecord {
  readonly week: number;
  readonly townId: string;
  readonly kind: CardKind;
  readonly capacity: number;
  readonly attendance: number;
  readonly price: Cents;
  readonly gate: Cents;
  readonly concessions: Cents;
  readonly payoffPool: Cents;
  readonly rent: Cents;
  /** Card slots in running order: position label and the two wrestlers. */
  readonly lineup: ReadonlyArray<{ readonly label: string; readonly wrestlers: readonly [string, string] }>;
  /** The share more, or less, who wanted in because of a broadcast (I439). Absent: none. */
  readonly air?: number;
}

/** One Saturday show in the office's record (the 0.54.0 review): its week, the price it charged and its house. */
export interface SaturdayHouse {
  readonly week: number; readonly price: Cents; readonly attendance: number; readonly capacity: number;
  /** What the office added to the price for a broadcast that sold this Saturday (I439): the next one starts without it. */
  readonly bump?: Cents;
  /** The share more, or less, who wanted in because of a broadcast (I439). */
  readonly air?: number;
}

/** One week of the promotion's books: its shows, total outflow and net, and each wrestler's pay. */
export interface WeekRecord {
  readonly week: number;
  readonly shows: readonly ShowRecord[];
  readonly outflow: Cents;
  readonly net: Cents;
  /** One-time outflows included in `outflow` (the December event budget), kept out of the owner's recurring forecast [override O104]. Gross: what was paid, never net of a refund (I138). */
  readonly oneTime?: Cents;
  /** One-time inflows included in `net` (a refund from a cut to the event budget, O107), kept out of the recurring forecast too; absent when none. */
  readonly oneTimeIn?: Cents;
  /** Payoffs plus retainer per wrestler this week. */
  readonly pay: Readonly<Record<string, Cents>>;
  /** Under personal deals (D156), the week's guarantees included in `pay`. */
  readonly guarantees?: Cents;
}

// ---- relationships (spec §3) -----------------------------------------------

/** A per-direction value: `a` held by the pair's lower ID, `b` by the higher. */
export interface PairValues {
  readonly a: number;
  readonly b: number;
}

/**
 * One record per pair, keyed by the sorted pair of IDs (brief §3.6). Created at
 * first interaction (spec §3.1). Per-direction values have fixed fields: `.a` is
 * held by the lower ID toward the higher, `.b` the reverse. So `affinity.a` is
 * A_a←b (a's affinity toward b) and `coopMemory.a` is C_a←b (a's memory of b's
 * cooperation). Use `affinityOf` / `coopOf` to read by holder ID.
 */
export interface Relationship {
  readonly key: string;
  /** The lower ID. */
  readonly a: string;
  /** The higher ID. */
  readonly b: string;
  readonly createdWeek: number;
  /** Wrestler pairs only: Heat = base ^ exponent (spec §3.2). Null when either side is not a wrestler. */
  readonly heat: { readonly base: number; readonly exponent: number } | null;
  readonly affinity: PairValues;
  /** Wrestler pairs only. */
  readonly coopMemory: PairValues | null;
  /**
   * The pair's current program: the week it started and how many weeks it has run, and the premise it's sold on under the
   * premise rules (D178; absent: none).
   */
  readonly program: {
    readonly startWeek: number;
    readonly weeks: number;
    readonly premise?: ProgramPremise;
    /** Under the feud rules (D209): declared (by the owner or the booker) or grown from the pair's heat. Absent: the old rule. */
    readonly how?: 'declared' | 'grown';
    readonly by?: 'owner' | 'booker';
    /** A declared feud's weeks in a row without a match between them (D209); it lapses at FEUD_LAPSE_WEEKS. */
    readonly unbooked?: number;
    /** The rotate loop (I410): weeks of this program with a match between them on the weeknight card. Only under the rules. */
    readonly loopMeetings?: number;
  } | null;
  /** How the pair's last feud ended, under the feud rules (D209): a blowoff or a drop cools the pair down. */
  readonly feudEnd?: { readonly week: number; readonly reason: FeudEndReason };
  /** Weeks left in a double-cross story angle (spec §4.13; step 9). */
  readonly storyAngleWeeksLeft: number;
  readonly lastWorkedWeek: number | null;
  /**
   * The pair's last meetings, oldest first, at most MEETINGS_KEPT (D165): one a week they met, the week's last night
   * (Saturday's when they worked it). Public results, for the booker's read of what happened last time. Absent: never met
   * since 0.29.0.
   */
  readonly meetings?: readonly Meeting[];
  /**
   * The rotate loop (I410): the average rating of the pair's last week of weeknight matches in the running program, which
   * a promo-only week builds on. Only under the rules; absent: no program, or no weeknight match in it yet.
   */
  readonly lastLoopStars?: number;
  /**
   * Under the town rules (D182 release 2): the last beat each town saw from the pair and how many visits in a row, sorted by
   * town. Absent: no town rules, or nothing remembered.
   */
  readonly townBeats?: readonly TownBeat[];
  /**
   * Under the settled rules (D187): what the pair's last clean blowoff settled, until it runs its course. Absent: no
   * settled rules, nothing settled, or a disputed result since.
   */
  readonly settled?: Settlement;
}

/** One week's meeting of a pair as the crowd saw it (D165): its last night that week. */
export interface Meeting {
  readonly week: number;
  /** The rotate loop (I410): they met on the weeknight card this week (whatever the big show did). Only under the rules. */
  readonly loop?: true;
  /** Null: no winner (a draw or a no contest). */
  readonly winner: string | null;
  readonly finish: FinishType | 'no_contest';
  readonly minutes: number;
  /** A big-show or tentpole night. */
  readonly big: boolean;
  readonly blowoff: boolean;
  /** A falls match's score (D207). */
  readonly falls?: FallScore;
}

/** How many meetings a pair keeps (D165). */
export const MEETINGS_KEPT = 3;
