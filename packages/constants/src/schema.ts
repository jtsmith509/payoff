/**
 * Constants schema: the list of every tunable constant, with its spec section,
 * calibration status, documentation and the valid range used by startup validation.
 *
 * Values live ONLY in `constants.json` (brief §4). This file holds metadata and
 * validation rules, never values.
 */

export interface ConstantSpec {
  /** Formula Spec section that defines the constant. */
  readonly section: string;
  /** True when the spec marks the value [CAL] (a calibration placeholder). */
  readonly cal: boolean;
  /** One plain-English sentence. */
  readonly description: string;
  /** Inclusive lower bound. */
  readonly min: number;
  /** Inclusive upper bound. */
  readonly max: number;
  /** Optional unit label for docs. */
  readonly unit?: string;
  /** If true, the value must be a whole number. */
  readonly integer?: boolean;
  /** Override in design/m1a-overrides.md that sets or changes this constant, e.g. "O3". */
  readonly override?: string;
}

/** A required ordering between two constants, e.g. a floor must not exceed a ceiling. */
export interface ConstantRelation<K extends string = string> {
  readonly lower: K;
  readonly upper: K;
  /** If true, lower < upper is required; otherwise lower ≤ upper. */
  readonly strict: boolean;
  readonly note: string;
}

export const CONSTANT_SCHEMA = {
  K_CEIL: {
    section: '1.4',
    cal: false,
    description: 'Weekly pull back toward the hidden ceiling, per point a grade sits above it.',
    min: 0,
    max: 1,
    unit: 'per week',
  },
  K_FLOOR: {
    section: '1.4',
    cal: false,
    description: 'Weekly push back toward the hidden floor, per point a grade sits below it.',
    min: 0,
    max: 1,
    unit: 'per week',
  },
  SIGMA_BASE: {
    section: '1.5',
    cal: true,
    description: 'Upside standard deviation of skewed execution noise at skill 0.',
    min: 0,
    max: 1,
  },
  KAPPA: {
    section: '1.5',
    cal: true,
    description: 'Extra downside spread of skewed noise at low skill (σ_down = σ_up × (1 + KAPPA × (1 − s))).',
    min: 0,
    max: 10,
  },

  // ---- §5.2 card positions -------------------------------------------------
  W_POS_MAIN: { section: '5.2', cal: false, description: 'Card-position weight of the main event (appeal and payoff split).', min: 0, max: 5 },
  W_POS_SEMI: { section: '5.2', cal: false, description: 'Card-position weight of the semi-main.', min: 0, max: 5 },
  W_POS_THIRD: { section: '5.2', cal: false, description: 'Card-position weight of the third match from the top.', min: 0, max: 5 },
  W_POS_FOURTH: { section: '5.2', cal: false, description: 'Card-position weight of the fourth match from the top.', min: 0, max: 5 },
  W_POS_FIFTH: { section: '5.2', cal: false, description: 'Card-position weight of the fifth match from the top.', min: 0, max: 5 },
  W_POS_OPENER: { section: '5.2', cal: false, description: 'Card-position weight of the opener (always the first match run).', min: 0, max: 5 },

  // ---- §5.5 revenue and §12 price ------------------------------------------
  CONCESSION_PER_HEAD: { section: '5.5', cal: false, description: 'Concession revenue per paying attendee.', min: 0, max: 100, unit: '$' },
  PRICE_FLOOR: { section: '12', cal: false, description: 'Lowest allowed ticket price.', min: 0.01, max: 100, unit: '$' },
  PRICE_STEP: { section: '12', cal: false, description: 'Ticket prices move in steps of this size.', min: 0.01, max: 100, unit: '$' },

  // ---- §5.6 costs (the whole section is [CAL]: 1950s nominal placeholders) -
  CONTRACT_POINT_CAP: { section: '5.6', cal: true, description: 'Maximum contract points committed in a new promotion (economy 2).', min: 1, max: 100, unit: 'points' },
  CONTRACT_POINT_SCALE: { section: '5.6', cal: true, description: 'Scale of point asks when one point earns one percent of the gate (economy 2).', min: 0.1, max: 10 },
  CONTRACT_GUARANTEE_BASE: { section: '5.6', cal: true, description: 'Weekly guarantee per unit of asking weight in new promotions (economy 2).', min: 1, max: 100 },
  PAYOFF_PCT_LOW: { section: '5.6', cal: true, description: 'Share of the gate paid to that night\'s card at the low payoff dial.', min: 0, max: 1, override: 'O13' },
  PAYOFF_PCT_NORMAL: { section: '5.6', cal: true, description: 'Share of the gate paid to that night\'s card at the normal payoff dial.', min: 0, max: 1, override: 'O13' },
  PAYOFF_PCT_HIGH: { section: '5.6', cal: true, description: 'Share of the gate paid to that night\'s card at the high payoff dial.', min: 0, max: 1, override: 'O13' },
  RETAINER_WEEKLY: { section: '5.6', cal: true, description: 'Weekly retainer per roster wrestler before the Negotiation factor (none while suspended).', min: 0, max: 10000, unit: '$', override: 'O87' },
  STAFF_BOOKER_WEEKLY: { section: '5.6', cal: true, description: 'Booker salary per week.', min: 0, max: 100000, unit: '$', override: 'O87' },
  STAFF_ANNOUNCER_WEEKLY: { section: '5.6', cal: true, description: 'Announcer salary per week.', min: 0, max: 100000, unit: '$', override: 'O87' },
  RENT_PER_SHOW: { section: '5.6', cal: true, description: 'Flat venue rent per show.', min: 0, max: 100000, unit: '$', override: 'O87' },
  RENT_GATE_SHARE: { section: '5.6', cal: true, description: 'Venue\'s share of the gate, on top of the flat rent.', min: 0, max: 1 },
  TRAVEL_PER_CREW: { section: '5.6', cal: true, description: 'Travel cost per crew member per show before the Financial Mgmt factor.', min: 0, max: 10000, unit: '$', override: 'O87' },
  PRODUCTION_PER_SHOW: { section: '5.6', cal: true, description: 'Production cost per show before the production dial.', min: 0, max: 100000, unit: '$', override: 'O87' },
  PRODUCTION_DIAL_LOW: { section: '5.6', cal: true, description: 'Production cost multiplier at the low dial.', min: 0, max: 10 },
  PRODUCTION_DIAL_NORMAL: { section: '5.6', cal: true, description: 'Production cost multiplier at the normal dial.', min: 0, max: 10 },
  PRODUCTION_DIAL_HIGH: { section: '5.6', cal: true, description: 'Production cost multiplier at the high dial.', min: 0, max: 10 },
  PROMOTION_SPEND_LOW: { section: '5.6', cal: true, description: 'Weekly promotion spend at the low dial.', min: 0, max: 100000, unit: '$', override: 'O87' },
  PROMOTION_SPEND_NORMAL: { section: '5.6', cal: true, description: 'Weekly promotion spend at the normal dial.', min: 0, max: 100000, unit: '$', override: 'O87' },
  PROMOTION_SPEND_HIGH: { section: '5.6', cal: true, description: 'Weekly promotion spend at the high dial.', min: 0, max: 100000, unit: '$', override: 'O87' },
  OVERHEAD_WEEKLY: { section: '5.6', cal: true, description: 'Weekly overhead before the Financial Mgmt factor.', min: 0, max: 100000, unit: '$', override: 'O87' },

  // ---- cards and availability ----------------------------------------------
  MIN_CARD_MATCHES: { section: '7.2', cal: false, description: 'Smallest legal card; below this the card is a roster-shortage emergency.', min: 1, max: 20, integer: true, override: 'O4' },
  SHOW_MINUTES_LOOP: { section: '7.2', cal: false, description: 'Running time of a loop show: its matches plus PROMO_MINUTES per promo must fit (D116).', min: 1, max: 600, unit: 'minutes', override: 'O105' },
  SHOW_MINUTES_BIG: { section: '7.2', cal: false, description: 'Running time of a big show or the tentpole (D116).', min: 1, max: 600, unit: 'minutes', override: 'O105' },
  PROMO_MINUTES: { section: '7.2', cal: false, description: 'Minutes a promo segment takes from the show\'s running time (D116).', min: 0, max: 60, unit: 'minutes', override: 'O105' },
  MAX_CARD_MATCHES: { section: '7.2', cal: false, description: 'Largest card the booker may build.', min: 1, max: 20, integer: true },
  INJURY_UNAVAILABLE_THRESHOLD: { section: '6.4', cal: false, description: 'An injury drop of at least this much Longevity sidelines the wrestler for the rest of the week.', min: 0, max: 100, override: 'O3' },

  // ---- §2 generation and the starting world ----------------------------------
  STARTING_ROSTER_SIZE: { section: '2.2', cal: false, description: 'Veterans on the starting roster [override O25].', min: 2, max: 60, integer: true },
  STARTING_CASH: { section: '5.6', cal: true, description: 'Promotion cash at week 0 (difficulty will scale it later).', min: 0, max: 100000000, unit: '$' },
  PRICE_REF: { section: '5.3', cal: false, description: 'Reference ticket price; the starting price.', min: 0.01, max: 100, unit: '$' },
  PHYS_AGING_START_AGE: { section: '2.3', cal: true, description: 'Age at which the Physicality ceiling starts to decline.', min: 0, max: 100, unit: 'years' },
  PHYS_AGING_RATE: { section: '2.3', cal: true, description: 'Yearly Physicality-ceiling decline from PHYS_AGING_START_AGE.', min: 0, max: 20, unit: 'per year' },
  PHYS_AGING_LATE_AGE: { section: '2.3', cal: true, description: 'Age at which the decline speeds up.', min: 0, max: 100, unit: 'years' },
  PHYS_AGING_LATE_RATE: { section: '2.3', cal: true, description: 'Yearly Physicality-ceiling decline from PHYS_AGING_LATE_AGE.', min: 0, max: 20, unit: 'per year' },

  // ---- §3 relationships ------------------------------------------------------
  HEAT_G: { section: '3.2', cal: true, description: 'Weekly heat buildup rate G (the E increment at E = 0, average planning, chapter 1).', min: 0, max: 20 },
  HEAT_E_MAX: { section: '3.2', cal: true, description: 'Asymptote of the heat exponent E: buildup shrinks as E nears it.', min: 0.01, max: 100 },
  FINISH_BUILD_CLEAN: { section: '3.2', cal: true, description: 'In an ongoing feud, a clean finish settles a little of the score: the week\'s heat buildup is multiplied by this.', min: 0, max: 2, override: 'O106' },
  FINISH_BUILD_DIRTY: { section: '3.2', cal: true, description: 'In an ongoing feud, a dirty finish leaves it unresolved: the week\'s heat buildup is multiplied by this.', min: 0, max: 2, override: 'O106' },
  FINISH_BUILD_DQ: { section: '3.2', cal: true, description: 'In an ongoing feud, a DQ or count-out leaves it most unresolved: the week\'s heat buildup is multiplied by this.', min: 0, max: 2, override: 'O106' },
  HEAT_R_MIN: { section: '3.2', cal: false, description: 'Minimum share of heat a planned blowoff spends, before the finish factor.', min: 0, max: 1 },
  MAX_RUN: { section: '3.2', cal: false, description: 'Weeks a program can run without a blowoff before it goes stale.', min: 1, max: 520, integer: true, unit: 'weeks' },

  // ---- §4 matches --------------------------------------------------------------
  STAR_MID: { section: '4.8', cal: true, description: 'Match quality M_out at the midpoint of the star curve (2.65★).', min: 0, max: 10, override: 'O85' },
  STAR_WIDTH: { section: '4.8', cal: true, description: 'Width of the star curve: smaller is steeper.', min: 0.001, max: 10, override: 'O85' },
  FIVE_STAR_DISPLAY_THRESHOLD: { section: '4.8', cal: false, description: 'Unrounded stars at which a match displays as 5★ and counts as a five-star match.', min: 0, max: 5, override: 'O10' },
  HEAT_MULT_EXP: { section: '4.6', cal: true, description: 'Exponent turning Heat into the match-quality multiplier (Heat ^ exp).', min: 0, max: 5 },
  COOP_BETA_0: { section: '4.4', cal: true, description: 'Intercept of the cooperation logit.', min: -20, max: 20 },
  COOP_PHASE_BIAS_OPENING: { section: '4.4', cal: true, description: 'Cooperation-logit bias in the opening.', min: -20, max: 20 },
  COOP_PHASE_BIAS_HEAT: { section: '4.4', cal: true, description: 'Cooperation-logit bias in the heat/control phase.', min: -20, max: 20 },
  COOP_PHASE_BIAS_COMEBACK: { section: '4.4', cal: true, description: 'Cooperation-logit bias in the comeback.', min: -20, max: 20 },
  COOP_PHASE_BIAS_FINISH: { section: '4.4', cal: true, description: 'Cooperation-logit bias at the finish (large: unannounced double-crosses are extremely rare).', min: -20, max: 40 },
  COOP_W_EGO: { section: '4.4', cal: false, description: 'Cooperation-logit weight on low Ego: (50 − Ego)/50.', min: -20, max: 20 },
  COOP_W_AFFINITY: { section: '4.4', cal: false, description: 'Cooperation-logit weight on Affinity toward the opponent: (A − 50)/50.', min: -20, max: 20 },
  COOP_W_MEMORY: { section: '4.4', cal: false, description: 'Cooperation-logit weight on remembered opponent cooperation: (C − 0.5) × 2.', min: -20, max: 20 },
  COOP_W_LOYALTY: { section: '4.4', cal: false, description: 'Cooperation-logit weight on Promoter Loyalty: (PL − 50)/50.', min: -20, max: 20 },
  COOP_W_LOCKER_ROOM: { section: '4.4', cal: false, description: "Cooperation-logit weight on the booker's Locker Room Mgmt: (LRM − 50)/50.", min: -20, max: 20 },
  COOP_W_TEMPTATION: { section: '4.4', cal: false, description: 'Cooperation-logit weight on temptation (the Ego-scaled gain from competing).', min: -20, max: 20 },
  ANNOUNCER_LOGIT_SCALE: { section: '4.5', cal: false, description: 'Scale of the announcer\'s call/sell logit.', min: 0, max: 100 },
  PROMO_VALUE: { section: '4.5', cal: true, description: 'Value to the announcer of selling the promotion in one phase (gain_sell = 0.2 × PROMO_VALUE) [derived, D13].', min: 0, max: 1000 },
  QUALITY_SCALE: { section: '4.5', cal: true, description: 'Weight the announcer puts on the match-quality gain of calling a phase [derived, D13].', min: 0, max: 100000 },

  // ---- §5.2–5.4, §5.8 draw and towns ---------------------------------------------
  HEAT_APPEAL_EXP: { section: '5.2', cal: true, description: 'Exponent turning Heat into drawing power in match appeal (Heat ^ exp).', min: 0, max: 5 },
  PROMO_BASE: { section: '5.2', cal: true, description: 'Promotion spend at which the spend term reaches ln 2 (set to the normal weekly spend, D13).', min: 0.01, max: 100000, unit: '$', override: 'O87' },
  LAMBDA: { section: '5.3', cal: false, description: 'Price elasticity of demand at the reference price (exponential demand).', min: 0, max: 10 },
  APPEAL_SCALE: { section: '5.3', cal: true, description: 'Scales show appeal into demand; derived so a profit-maximizing launch territory fills ~60% of the circuit (D13).', min: 0, max: 100 },
  FAN_SHARE: { section: '5.8', cal: false, description: "Share of a town's population that are wrestling fans (1950s).", min: 0, max: 1 },

  // ---- §6 ratings over time --------------------------------------------------------
  AGE_BASE: { section: '6.4', cal: true, description: 'Base weekly Longevity loss to age.', min: 0, max: 1, unit: 'per week' },
  WEAR_PER_NIGHT: { section: '6.4', cal: true, description: 'Longevity worn away by a 15-minute match (scaled by length and Physicality).', min: 0, max: 1, override: 'O84' },
  INJ_P: { section: '6.4', cal: true, description: 'Base chance of an injury in one match.', min: 0, max: 1, override: 'O84' },
  SIGMA_L: { section: '6.4', cal: true, description: 'Weekly random-walk σ of Longevity.', min: 0, max: 10 },
  TAU_LOOP: { section: '6.5', cal: true, description: 'Share of the loser\'s Star Power transferred by a clean loop-match loss (before the upset factor).', min: 0, max: 1 },
  TAU_BIG: { section: '6.5', cal: true, description: 'Share transferred by a clean big-show or tentpole loss.', min: 0, max: 1 },
  WALK_AGE: { section: '6.5', cal: true, description: 'Extra cold pressure per decade above 30.', min: 0, max: 3 },
  WALK_BAD_LOSS: { section: '6.5', cal: true, description: 'Extra cold pressure for each successive squash, up to three.', min: 0, max: 2 },
  WALK_BIG_RATE: { section: '6.5', cal: true, description: 'Base chance of a big reaction before the bout and the crowd shift the odds.', min: 0, max: 0.2 },
  WALK_BIG_SHARE: { section: '6.5', cal: true, description: 'Share of the remaining gap to the roster leader closed by a big night.', min: 0, max: 1 },
  WALK_CENTRE: { section: '6.5', cal: true, description: 'Shift in the ordinary performance multiplier per point of crowd response.', min: 0, max: 0.1 },
  WALK_CLASSIC: { section: '6.5', cal: true, description: 'Stars above forecast that make a classic.', min: 0, max: 5 },
  WALK_COLD_RATE: { section: '6.5', cal: true, description: 'Base chance of a cold reaction before the bout and the crowd shift the odds.', min: 0, max: 0.2 },
  WALK_COLD_SHARE: { section: '6.5', cal: true, description: 'Share of own Star Power lost to a cold reaction.', min: 0, max: 1 },
  WALK_COLD_WEIGHT: { section: '6.5', cal: true, description: 'How strongly a poor reception raises the cold risk.', min: 0, max: 2 },
  WALK_DECAY: { section: '6.5', cal: true, description: 'Weekly decay on Star Power after a week of uneven wins and crowd reactions.', min: 0, max: 0.1 },
  WALK_FEATURE: { section: '6.5', cal: true, description: 'Weight of a main event or semi in the crowd response.', min: 0, max: 4 },
  WALK_FORECAST: { section: '6.5', cal: true, description: 'Crowd response per star above or below forecast.', min: 0, max: 6 },
  WALK_FRESH: { section: '6.5', cal: true, description: 'Below this number of dates in four weeks an act is fresh.', min: 0, max: 24, integer: true },
  WALK_GOOD_LOSS: { section: '6.5', cal: true, description: 'Share of the regular transfer charged on a good loss.', min: 0, max: 1 },
  WALK_GOOD_PERF: { section: '6.5', cal: true, description: 'Individual performance that protects a loss.', min: 0, max: 2 },
  WALK_GRADE: { section: '6.5', cal: true, description: 'Crowd response per point of Persona and Storytelling averaged.', min: 0, max: 0.1 },
  WALK_HOME: { section: '6.5', cal: true, description: 'Crowd response in the billed home town.', min: 0, max: 3 },
  WALK_MARK: { section: '6.5', cal: true, description: 'Initial shift in crowd response from a hot or cold mark.', min: 0, max: 3 },
  WALK_MARK_WEEKS: { section: '6.5', cal: true, description: 'Weeks for a hot or cold mark to fade.', min: 4, max: 6, integer: true },
  WALK_MEMORY: { section: '6.5', cal: true, description: 'Crowd response in a town that remembers the wrestler.', min: 0, max: 3 },
  WALK_MOVE: { section: '6.5', cal: true, description: 'Crowd response to winning with a signature move.', min: 0, max: 3 },
  WALK_PERF_GAP: { section: '6.5', cal: true, description: 'Performance deficit that counts as a one-sided loss.', min: 0, max: 1 },
  WALK_RUN: { section: '6.5', cal: true, description: 'Straight wins or losses that count as a run in the results.', min: 2, max: 10, integer: true },
  WALK_SHORT: { section: '6.5', cal: true, description: 'Minutes at or below which the loser is squashed.', min: 0, max: 20, integer: true },
  WALK_SLIDE: { section: '6.5', cal: true, description: 'Extra cold pressure on an upset loss during an overexposed featured wrestler’s losing run.', min: 0, max: 5 },
  WALK_STALE: { section: '6.5', cal: true, description: 'Penalty to the crowd response for an overexposed act.', min: 0, max: 3 },
  WALK_STALE_NIGHTS: { section: '6.5', cal: true, description: 'Dates in four weeks at which the crowd has seen a featured act too often.', min: 1, max: 24, integer: true },
  WALK_SWING: { section: '6.5', cal: true, description: 'Share of the leader’s power that qualifies as a sharp move over four weeks.', min: 0, max: 1 },
  WALK_UPSET: { section: '6.5', cal: true, description: 'Extra crowd response for beating a bigger star.', min: 0, max: 5 },
  WALK_UPSET_BILLING: { section: '6.5', cal: true, description: 'Exponent on the beaten wrestler’s share of the leader’s Star Power in the extra upset award.', min: 0, max: 12 },
  WALK_UPSET_SHARE: { section: '6.5', cal: true, description: 'Extra share of the remaining Star Power gap earned for a clean upset. Other finishes reduce this award.', min: 0, max: 0.1 },
  WALK_WEAK: { section: '6.5', cal: true, description: 'Performance below which the loser pays the full share.', min: 0, max: 1 },
  WALK_WIN: { section: '6.5', cal: true, description: 'Weight of a win or loss in the crowd response.', min: 0, max: 3 },
  WALK_WIN_GAP: { section: '6.5', cal: true, description: 'Weight of the relative Star Power gap in the winner’s reward.', min: 0, max: 6 },
  WALK_WIN_QUALITY: { section: '6.5', cal: true, description: 'Extra share of the winner’s reward per star above forecast.', min: 0, max: 1 },
  WIN_BONUS: { section: '6.5', cal: true, description: 'Extra Star Power for a decisive winner, as a share of his match gain.', min: 0, max: 10 },
  VETERAN_WARMUP_WEEKS: { section: '2.2', cal: false, description: 'Length of the discarded warm-up run that measures typical_weekly_gain for veteran Star Power.', min: 1, max: 104, integer: true, unit: 'weeks', override: 'O9' },

  // ---- §7 AI ---------------------------------------------------------------------------
  OWNER_BUFFER_WEEKS_OLD_SCHOOLER: { section: '7.1', cal: false, description: 'Cash buffer, in weeks of costs, below which an Old-Schooler releases a wrestler.', min: 0, max: 104, unit: 'weeks' },
  OWNER_BUFFER_WEEKS_MONEY_MAN: { section: '7.1', cal: false, description: 'Cash buffer, in weeks of costs, for a Money Man.', min: 0, max: 104, unit: 'weeks' },
  OWNER_BUFFER_WEEKS_SHOWMAN: { section: '7.1', cal: false, description: 'Cash buffer, in weeks of costs, for a Showman.', min: 0, max: 104, unit: 'weeks', override: 'O58' },
  OWNER_BUFFER_WEEKS_EXPANSIONIST: { section: '7.1', cal: false, description: 'Cash buffer, in weeks of costs, for an Expansionist.', min: 0, max: 104, unit: 'weeks', override: 'O58' },
  ROSTER_TARGET: { section: '7.1', cal: false, description: 'The owner hires while the roster is below this.', min: 0, max: 60, integer: true },
  ROSTER_TARGET_EXPANSIONIST: { section: '7.1', cal: false, description: 'Roster target for an aggressively hiring Expansionist.', min: 0, max: 60, integer: true, override: 'O58' },
  PROGRAMS_MIN: { section: '7.2', cal: false, description: 'The booker keeps at least this many feuds running.', min: 0, max: 10, integer: true },
  PROGRAMS_MAX: { section: '7.2', cal: false, description: 'The booker runs at most this many feuds.', min: 0, max: 10, integer: true },
  BLOWOFF_MIN_WEEKS: { section: '7.2', cal: false, description: 'A program blows off at the next big show once it has built at least this many weeks.', min: 1, max: 52, integer: true, unit: 'weeks', override: 'O61' },
  TENTPOLE_BUILD_MONTHS: { section: '7.2', cal: true, description: 'Months before the December tentpole in which the booker saves programs for it (no blowoffs on those months\' big shows); the event budget is committed in the first week of the first of them (week 40 at 2). At 0 the commitment falls in December\'s first week (48, three build weeks); at 11 in week 1, before an AI owner has the four weeks of books he needs to spend.', min: 0, max: 11, integer: true, override: 'O98' },
  OWNER_SKILL_PIVOT: { section: '5.6', cal: true, description: 'The owner grade at which his skill neither saves nor costs money; above it he saves, below it he pays more.', min: 0, max: 100, override: 'O102' },
  NEGOTIATION_COST_K: { section: '5.6', cal: true, description: 'How strongly the owner\'s Negotiation moves retainers: × (1 + k × (pivot − Negotiation)/100).', min: 0, max: 5, override: 'O102' },
  NEGOTIATION_PAYOFF_K: { section: '5.6', cal: true, description: 'How strongly the owner\'s Negotiation moves the talent\'s share of the gate: × (1 + k × (pivot − Negotiation)/100).', min: 0, max: 5, override: 'O102' },
  PAYOFF_SHARE_CAP: { section: '5.6', cal: true, description: 'The talent\'s share of the gate never exceeds this, however poor the negotiator (D112).', min: 0, max: 1, override: 'O104' },
  FINANCE_COST_K: { section: '5.6', cal: true, description: 'How strongly the owner\'s Financial Mgmt moves travel and overhead: × (1 + k × (pivot − Financial Mgmt)/100).', min: 0, max: 5, override: 'O102' },
  AGE_ACCEL: { section: '6.4', cal: true, description: 'How fast aging wears Longevity past AGE_ACCEL_FROM: × (age − AGE_ACCEL_FROM)^1.5 a week (spec 0.0015).', min: 0, max: 0.01, override: 'O101' },
  AGE_ACCEL_FROM: { section: '6.4', cal: true, description: 'The age at which aging starts to accelerate (spec 30).', min: 18, max: 60, override: 'O101' },
  ROSTER_FLOOR: { section: '7.1', cal: true, description: 'The soft floor (O104): Active wrestlers an AI owner always keeps: below this he hires from the pool whatever his cash, and he never releases down to it.', min: 1, max: 40, integer: true, override: 'O101' },
  ROSTER_FLOOR_HARD: { section: '7.1', cal: true, description: 'Below this many active wrestlers an AI owner always hires, whatever his cash (enough for a minimum card with cover).', min: 0, max: 30, integer: true, override: 'O104' },
  FLOOR_RUNWAY_WEEKS: { section: '7.1', cal: true, description: 'Between the hard and soft floors, a losing AI owner hires only with this many weeks of recurring outflow in cash.', min: 0, max: 104, unit: 'weeks', override: 'O104' },
  OTHER_BOOM_P: { section: '2.2', cal: true, description: 'Chance an "other" recruit is a boom (his ceilings drawn around OTHER_BOOM_MEAN) rather than a bust.', min: 0, max: 1, override: 'O101' },
  OTHER_BOOM_MEAN: { section: '2.2', cal: true, description: 'Mean trait ceiling of a boom "other" recruit (spread 8).', min: 0, max: 100, override: 'O101' },
  LENGTH_RULE: { section: '4.6', cal: false, description: 'How a bout\'s length is judged (D165 step 3): 0, the slot\'s ideal length (the ladder, opener 8 to main 20 minutes); 1, the pair\'s range (from their storytelling, persona and pace, with a pull toward the slot), the default since 0.29.0 after measurement against the ladder (docs/BOOKER-REPORT.md).', min: 0, max: 1, integer: true },
  TENTPOLE_SAVED_FEUDS: { section: '7.2', cal: true, description: 'At most this many feuds the booker saves for the December tentpole (only feuds that can reach it without going stale; the rest blow off on schedule).', min: 0, max: 6, integer: true, override: 'O100' },
  TENTPOLE_OCCASION_MULT: { section: '4.8', cal: true, description: 'The ceiling of the tentpole\'s quality lift: production spend from the event budget approaches it with diminishing returns.', min: 1, max: 3, override: 'O103' },
  EVENT_PROD_SCALE: { section: '7.2', cal: true, description: 'Event production spend at which the tentpole lift reaches 63% of its ceiling: × (1 + (TENTPOLE_OCCASION_MULT − 1) × (1 − e^(−spend/scale))).', min: 1, max: 10000000, unit: '$', override: 'O103' },
  EVENT_RAISE_EARLY: { section: '7.2', cal: false, description: 'The share of a raise to the event budget that buys effect the week after it is committed (a rush premium grows toward the tentpole).', min: 0, max: 1, override: 'O107' },
  EVENT_RAISE_LATE: { section: '7.2', cal: false, description: 'The share of a raise to the event budget that buys effect the week before the tentpole.', min: 0, max: 1, override: 'O107' },
  EVENT_REFUND_EARLY: { section: '7.2', cal: false, description: 'The share of a cut to the event budget refunded the week after it is committed (the rest is already spent or contracted).', min: 0, max: 1, override: 'O107' },
  EVENT_REFUND_LATE: { section: '7.2', cal: false, description: 'The share of a cut to the event budget refunded the week before the tentpole.', min: 0, max: 1, override: 'O107' },
  TURN_START_SHARE: { section: '4.6', cal: false, description: 'A wrestler turned by the owner works his new side at this share of his skill for it in the turn\'s first week, rising to full over TURN_RAMP_WEEKS while crowds come round.', min: 0, max: 1, override: 'O108' },
  TURN_RAMP_WEEKS: { section: '4.6', cal: false, description: 'Weeks after a turn until a wrestler works his new side at his full skill for it.', min: 1, max: 52, integer: true, override: 'O108' },
  TURN_COOLDOWN_WEEKS: { section: '4.6', cal: false, description: 'Weeks after a turn before the owner may turn the same wrestler again.', min: 1, max: 520, integer: true, override: 'O108' },
  EVENT_PROMO_NIGHT_SHARE: { section: '7.2', cal: true, description: 'Share of the event promotion budget spent on the tentpole night; the rest is spread over the build weeks as buzz.', min: 0, max: 1, override: 'O103' },
  EVENT_SELLOUT_PROMO_KEEP: { section: '7.1', cal: true, description: 'After a sold-out tentpole, an AI owner keeps this share of his event promotion (the build-up) and moves the rest to production.', min: 0, max: 1, override: 'O104' },
  EVENT_BUZZ_K: { section: '7.2', cal: true, description: 'Buzz a build week\'s event promotion adds in the tentpole town: K × ln(1 + weekly spend/PROMO_BASE) × trust.', min: 0, max: 1, override: 'O103' },
  EVENT_SPEND_SHARE_OLD_SCHOOLER: { section: '7.1', cal: true, description: 'An AI Old-Schooler\'s event budget as a share of his spare cash (cash above his buffer): rich promotions go bigger.', min: 0, max: 1, override: 'O103' },
  EVENT_SPEND_SHARE_MONEY_MAN: { section: '7.1', cal: true, description: 'An AI Money Man\'s event budget as a share of his spare cash.', min: 0, max: 1, override: 'O103' },
  EVENT_SPEND_SHARE_SHOWMAN: { section: '7.1', cal: true, description: 'An AI Showman\'s event budget as a share of his spare cash.', min: 0, max: 1, override: 'O103' },
  EVENT_SPEND_SHARE_EXPANSIONIST: { section: '7.1', cal: true, description: 'An AI Expansionist\'s event budget as a share of his spare cash.', min: 0, max: 1, override: 'O103' },
  EVENT_PROD_SHARE_OLD_SCHOOLER: { section: '7.1', cal: false, description: 'Share of an AI Old-Schooler\'s event budget put into production (the rest is promotion).', min: 0, max: 1, override: 'O103' },
  EVENT_PROD_SHARE_MONEY_MAN: { section: '7.1', cal: false, description: 'Share of an AI Money Man\'s event budget put into production.', min: 0, max: 1, override: 'O103' },
  EVENT_PROD_SHARE_SHOWMAN: { section: '7.1', cal: false, description: 'Share of an AI Showman\'s event budget put into production.', min: 0, max: 1, override: 'O103' },
  EVENT_PROD_SHARE_EXPANSIONIST: { section: '7.1', cal: false, description: 'Share of an AI Expansionist\'s event budget put into production.', min: 0, max: 1, override: 'O103' },
  REP_PROMISE_BASE: { section: '5.8', cal: true, description: 'Stars a show with no promotion and a plain card promises (promotion reputation, D109).', min: 0, max: 5, unit: '★', override: 'O103' },
  REP_PROMISE_PER_LOG: { section: '5.8', cal: true, description: 'Stars promised per unit of ln(1 + promotion spend/PROMO_BASE).', min: 0, max: 5, unit: '★', override: 'O103' },
  REP_PROMISE_CARD: { section: '5.8', cal: true, description: 'Stars promised per unit of ln(advertised appeal/2), the plain card\'s appeal.', min: 0, max: 5, unit: '★', override: 'O103' },
  REP_K: { section: '5.8', cal: true, description: 'Reputation points per star of shortfall, per unit of √(promotion spend/PROMO_BASE).', min: 0, max: 100, override: 'O103' },
  REP_GAIN_SHARE: { section: '5.8', cal: true, description: 'Beating the promise earns this share of what missing it by as much costs.', min: 0, max: 1, override: 'O103' },
  REP_REVERSION: { section: '5.8', cal: true, description: 'Weekly reversion of every town\'s reputation toward 50.', min: 0, max: 1, override: 'O103' },
  REP_CROWD: { section: '5.8', cal: true, description: 'Demand in a town × (1 + REP_CROWD × (reputation − 50)/50).', min: 0, max: 1, override: 'O103' },
  REP_CANCEL_STARS: { section: '5.8', cal: true, description: 'A cancelled show costs reputation as if it fell this many stars short, × √(spend/PROMO_BASE).', min: 0, max: 5, unit: '★', override: 'O104' },
  MONEY_MAN_PAYOFF_GATE_SHARE: { section: '4.12', cal: false, description: 'A Money Man pays off a refuser when the payoff is at most this share of the gate the match\'s card is expected to draw this week.', min: 0, max: 10, override: 'O68' },

  // ---- §4.12–4.13 refusals and recovery ---------------------------------------------
  REFUSAL_R0: { section: '4.12', cal: true, description: 'Intercept of the backstage refusal logit.', min: -20, max: 5, override: 'O86' },
  DOUBLE_CROSS_D0: { section: '4.12', cal: true, description: 'Intercept of the double-cross logit after a called bluff.', min: -20, max: 5, override: 'O86' },
  STORY_ANGLE_WEEKS: { section: '4.13', cal: false, description: 'Weeks a double-cross story angle boosts the offender–victim pair\'s heat buildup and hype.', min: 0, max: 52, integer: true, unit: 'weeks' },
  SUSPENSION_WEEKS_MIN: { section: '4.13', cal: false, description: 'Shortest suspension the owner may impose.', min: 1, max: 52, integer: true, unit: 'weeks' },
  // ---- §10 scoring ------------------------------------------------------------------
  SCORE_FLOOR_PROFIT: { section: '10', cal: true, description: 'Method B FLOOR for the owner\'s annual profit: 5% of the era\'s median (dollars).', min: 0.01, max: 1e9, unit: '$', override: 'O78' },
  SCORE_FLOOR_PRESTIGE: { section: '10', cal: true, description: 'Method B FLOOR for year-end Organization Prestige: 5% of the era\'s median.', min: 1e-6, max: 1e9, override: 'O78' },
  SCORE_FLOOR_ANNOUNCER: { section: '10', cal: true, description: 'Method B FLOOR for the announcer\'s yearly Σ stars × attendance/1000: 5% of the era\'s median.', min: 1e-6, max: 1e9, override: 'O78' },
  SCORE_FLOOR_WRESTLER: { section: '10', cal: true, description: 'Method B FLOOR for a wrestler\'s yearly Σ perf × attendance/1000: 5% of the era\'s median.', min: 1e-6, max: 1e9, override: 'O78' },

  // ---- §5.4 buzz, §4.8 finish crowd costs, §5.8 town popularity (named for tuning; spec values) ----------
  BUZZ_RETENTION: { section: '5.4', cal: true, description: 'Share of last week\'s buzz a town keeps (buzz ← retention × buzz + …).', min: 0, max: 1 },
  BUZZ_STARS_WEIGHT: { section: '5.4', cal: true, description: 'Buzz per star above the pivot, times occupancy, at a town\'s show.', min: 0, max: 10 },
  BUZZ_STARS_PIVOT: { section: '5.4', cal: true, description: 'Average stars at which a show neither raises nor lowers buzz.', min: 0, max: 5 },
  FINISH_COST_DIRTY: { section: '4.8', cal: true, description: 'Buzz a dirty finish costs the town it happens in (spec 0.015; tuned).', min: 0, max: 1, override: 'O83' },
  FINISH_COST_DQ: { section: '4.8', cal: true, description: 'Buzz a DQ or count-out finish costs the town it happens in (spec 0.03; tuned).', min: 0, max: 1, override: 'O83' },
  FINISH_COST_NO_CONTEST: { section: '4.8', cal: true, description: 'Buzz a no contest costs the town, before Damage Control softens it.', min: 0, max: 1 },
  PLUG_VALUE: { section: '5.4', cal: true, description: 'Buzz from a fully credible announcer selling every phase of a town\'s show.', min: 0, max: 1 },
  POP_BUZZ_WEIGHT: { section: '5.8', cal: true, description: 'Weekly popularity change per unit of buzz.', min: 0, max: 100 },
  POP_REVERSION: { section: '5.8', cal: true, description: 'Weekly reversion of town popularity toward 50 (spec 0.005; tuned).', min: 0, max: 1, override: 'O83' },
  POP_NOISE: { section: '5.8', cal: true, description: 'Standard deviation of the weekly popularity noise.', min: 0, max: 10 },

  // ---- §6.3 Do Business (named for tuning; spec values) ---------------------------------------
  DB_RATE: { section: '6.3', cal: true, description: 'Share of the gap to 100 × coop_public that Do Business closes per match (× audience weight).', min: 0, max: 1, override: 'O86' },
  DB_FINISH_MULT: { section: '6.3', cal: true, description: 'How many times the finish counts in coop_public, relative to its phase weight.', min: 0, max: 100 },

  // ---- §9 talent flow ----------------------------------------------------------------
  ARRIVAL_SCHOOL_RATE: { section: '9', cal: true, description: 'Mean local-school graduates arriving per week (Poisson).', min: 0, max: 10 },
  ARRIVAL_OTHER_RATE: { section: '9', cal: true, description: 'Mean "other" recruits (bouncers, collegiates) arriving per week (Poisson).', min: 0, max: 10 },
  UNSIGNED_WEEKS: { section: '9', cal: false, description: 'Weeks a prospect stays available to sign before leaving unsigned.', min: 1, max: 104, integer: true, unit: 'weeks' },
  DEPART_BASE: { section: '9', cal: true, description: 'Weekly off-map departure chance for an average wrestler (Promoter Loyalty 50, fairly paid, booked).', min: 0, max: 1, override: 'O84' },
  SUSPENSION_WEEKS_MAX: { section: '4.13', cal: false, description: 'Longest suspension the owner may impose.', min: 1, max: 52, integer: true, unit: 'weeks' },
  RELIABILITY_TROUBLE_LINE: { section: '4.13', cal: true, description: 'A wrestler is truly reliable when his trouble score (the persistent part of the refusal logit: record, Ego, Promoter Loyalty) is at or below this.', min: -10, max: 10, override: 'O95' },
  OWNER_PRIOR_RELIABLE_HIGH: { section: '4.13', cal: true, description: 'How likely an owner thinks a wrestler with a "reliable" record truly is.', min: 0, max: 1, override: 'O95' },
  OWNER_PRIOR_RELIABLE_DOUBTS: { section: '4.13', cal: true, description: 'How likely an owner thinks a wrestler with a "some doubts" record truly is reliable.', min: 0, max: 1, override: 'O95' },
  OWNER_PRIOR_RELIABLE_LOW: { section: '4.13', cal: true, description: 'How likely an owner thinks a wrestler with a "trouble" record truly is reliable.', min: 0, max: 1, override: 'O95' },
  OWNER_ASSUMED_OFFICE_ACCURACY: { section: '4.13', cal: true, description: 'How often an owner assumes an outside office he has no history with tells him the truth.', min: 0.5, max: 1, override: 'O95' },
  LOCKER_ROOM_READ: { section: '4.13', cal: true, description: 'How often a wrestler reads a firing right (believes a truly reliable man got a raw deal, or a truly unreliable one had it coming).', min: 0.5, max: 1, override: 'O96' },
  LOCKER_ROOM_AFFINITY_SWAY: { section: '4.13', cal: true, description: 'How far a wrestler\'s Affinity with the fired man sways his read (×Affinity/100 on the chance he calls it a raw deal).', min: 0, max: 1, override: 'O96' },
  RELIABILITY_BAND_LOW: { section: '4.13', cal: true, description: 'Do Business below which the owner\'s view shows a wrestler as "trouble".', min: 0, max: 100, override: 'O92' },
  RELIABILITY_BAND_HIGH: { section: '4.13', cal: true, description: 'Do Business at or above which the owner\'s view shows a wrestler as "reliable" (in between: "some doubts").', min: 0, max: 100, override: 'O92' },
  CONTACT_OFFICES: { section: '9', cal: true, description: 'Outside booking offices in neighbouring territories, generated with the world.', min: 1, max: 20, integer: true, override: 'O91' },
  CONTACT_TIE_P_OTHER: { section: '9', cal: true, description: 'Chance an "other" recruit worked for an outside office before arriving (every starting veteran did).', min: 0, max: 1, override: 'O91' },
  CONTACT_STAKE_FRIEND: { section: '9', cal: true, description: 'Chance an outside office is friendly to a wrestler who worked for it (vouches for him).', min: 0, max: 1, override: 'O91' },
  CONTACT_STAKE_GRUDGE: { section: '9', cal: true, description: 'Chance an outside office holds a grudge against a wrestler who worked for it (runs him down); the rest are neutral.', min: 0, max: 1, override: 'O91' },
  CONTACT_HONESTY_MEAN: { section: '9', cal: true, description: 'Mean honesty of an outside promoter: the chance, ×1/100, that his account of a wrestler is the truth rather than his stake talking.', min: 0, max: 100, override: 'O91' },
  CONTACT_HONESTY_SD: { section: '9', cal: true, description: 'Spread of outside promoters\' honesty.', min: 0, max: 50, override: 'O91' },
  UNJUST_FIRING_LOYALTY: { section: '4.13', cal: true, description: 'Promoter Loyalty every remaining roster wrestler loses when the owner fires a wrestler whose true record is reliable.', min: 0, max: 50, override: 'O93' },
} as const satisfies Record<string, ConstantSpec>;

export type ConstantKey = keyof typeof CONSTANT_SCHEMA;

const chain = (keys: readonly ConstantKey[], note: string): ConstantRelation<ConstantKey>[] =>
  keys.slice(1).map((upper, i) => ({ lower: keys[i]!, upper, strict: false, note }));

/** Ordering rules between constants (validated at startup). */
export const CONSTANT_RELATIONS: readonly ConstantRelation<ConstantKey>[] = [
  ...chain(['W_POS_OPENER', 'W_POS_FIFTH', 'W_POS_FOURTH', 'W_POS_THIRD', 'W_POS_SEMI', 'W_POS_MAIN'], 'card-position weights rise toward the main event'),
  ...chain(['PAYOFF_PCT_LOW', 'PAYOFF_PCT_NORMAL', 'PAYOFF_PCT_HIGH'], 'payoff dial levels are ordered'),
  ...chain(['PRODUCTION_DIAL_LOW', 'PRODUCTION_DIAL_NORMAL', 'PRODUCTION_DIAL_HIGH'], 'production dial levels are ordered'),
  ...chain(['PROMOTION_SPEND_LOW', 'PROMOTION_SPEND_NORMAL', 'PROMOTION_SPEND_HIGH'], 'promotion dial levels are ordered'),
  { lower: 'MIN_CARD_MATCHES', upper: 'MAX_CARD_MATCHES', strict: false, note: 'minimum card size must not exceed the maximum' },
  { lower: 'SHOW_MINUTES_LOOP', upper: 'SHOW_MINUTES_BIG', strict: false, note: 'a big show runs at least as long as a loop show' },
  { lower: 'PRICE_STEP', upper: 'PRICE_FLOOR', strict: false, note: 'the price floor must be at least one price step' },
  { lower: 'PRICE_FLOOR', upper: 'PRICE_REF', strict: false, note: 'the reference price must be at or above the floor' },
  { lower: 'PHYS_AGING_START_AGE', upper: 'PHYS_AGING_LATE_AGE', strict: false, note: 'aging speeds up later, not earlier' },
  { lower: 'PHYS_AGING_RATE', upper: 'PHYS_AGING_LATE_RATE', strict: false, note: 'the late decline is at least the early one' },
  { lower: 'TAU_LOOP', upper: 'TAU_BIG', strict: false, note: 'a big-show loss transfers at least as much as a loop loss' },
  { lower: 'PROGRAMS_MIN', upper: 'PROGRAMS_MAX', strict: false, note: 'minimum feuds must not exceed the maximum' },
  { lower: 'ROSTER_TARGET', upper: 'ROSTER_TARGET_EXPANSIONIST', strict: false, note: 'an Expansionist hires at least as aggressively as the rule' },
  { lower: 'WALK_WEAK', upper: 'WALK_GOOD_PERF', strict: true, note: 'a poor performance must fall below a good loss' },
  { lower: 'WALK_FRESH', upper: 'WALK_STALE_NIGHTS', strict: false, note: 'a fresh act cannot also be overexposed' },
  { lower: 'BLOWOFF_MIN_WEEKS', upper: 'MAX_RUN', strict: false, note: 'a program must be able to blow off before it goes stale' },
  { lower: 'EVENT_RAISE_LATE', upper: 'EVENT_RAISE_EARLY', strict: false, note: 'a raise buys no more as the tentpole nears' },
  { lower: 'EVENT_REFUND_LATE', upper: 'EVENT_REFUND_EARLY', strict: false, note: 'a cut refunds no more as the tentpole nears' },
  { lower: 'SUSPENSION_WEEKS_MIN', upper: 'SUSPENSION_WEEKS_MAX', strict: false, note: 'the shortest suspension must not exceed the longest' },
  { lower: 'FINISH_COST_DIRTY', upper: 'FINISH_COST_DQ', strict: false, note: 'a DQ costs the crowd at least as much as a dirty finish' },
  { lower: 'FINISH_COST_DQ', upper: 'FINISH_COST_NO_CONTEST', strict: false, note: 'a no contest costs the crowd at least as much as a DQ' },
  { lower: 'ROSTER_FLOOR', upper: 'ROSTER_TARGET', strict: false, note: 'an owner\'s floor sits at or below his target roster' },
  { lower: 'ROSTER_FLOOR_HARD', upper: 'ROSTER_FLOOR', strict: false, note: 'the hard floor sits at or below the soft floor' },
  { lower: 'PAYOFF_PCT_HIGH', upper: 'PAYOFF_SHARE_CAP', strict: false, note: 'the highest payoff dial stays within the cap on the talent\'s share of the gate' },
  { lower: 'RELIABILITY_BAND_LOW', upper: 'RELIABILITY_BAND_HIGH', strict: false, note: 'the "trouble" band sits below the "reliable" band' },
  { lower: 'OWNER_PRIOR_RELIABLE_LOW', upper: 'OWNER_PRIOR_RELIABLE_DOUBTS', strict: false, note: 'a "trouble" record makes an owner less trusting than "some doubts"' },
  { lower: 'OWNER_PRIOR_RELIABLE_DOUBTS', upper: 'OWNER_PRIOR_RELIABLE_HIGH', strict: false, note: '…and "some doubts" less than "reliable"' },
];

/** A validated constants table. Only produced by `validateConstants`. */
export type Constants = Readonly<Record<ConstantKey, number>>;
