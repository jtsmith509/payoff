import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  CONSTANT_SCHEMA,
  ConstantsValidationError,
  PINNED_CONSTANTS_RAW,
  canonicalConstantsJson,
  constantsHash,
  loadPinnedConstants,
  sha256Hex,
  validateAgainstSchema,
  validateConstants,
  type ConstantSpec,
} from '@payoff/constants';

const problemsOf = (fn: () => unknown): readonly string[] => {
  try {
    fn();
  } catch (e) {
    if (e instanceof ConstantsValidationError) return e.problems;
    throw e;
  }
  return [];
};

describe('constants loader and validation (brief §4)', () => {
  it('the pinned constants validate', () => {
    const c = loadPinnedConstants();
    expect(Object.keys(c).sort()).toEqual(Object.keys(CONSTANT_SCHEMA).sort());
    expect(Object.isFrozen(c)).toBe(true);
  });

  it('pinned values are the Formula Spec initial values (and the designer overrides)', () => {
    expect(loadPinnedConstants()).toEqual({
      // §1.4–1.5
      K_CEIL: 0.2, K_FLOOR: 0.2, SIGMA_BASE: 0.1, KAPPA: 1.0,
      // §5.2 card positions
      W_POS_MAIN: 1.0, W_POS_SEMI: 0.6, W_POS_THIRD: 0.4, W_POS_FOURTH: 0.3, W_POS_FIFTH: 0.2, W_POS_OPENER: 0.15,
      // §5.5, §12
      CONCESSION_PER_HEAD: 0.25, PRICE_FLOOR: 0.5, PRICE_STEP: 0.25,
      // §5.6 costs
      CONTRACT_POINT_CAP: 75, CONTRACT_POINT_SCALE: 2.5, CONTRACT_GUARANTEE_BASE: 40,
      PAYOFF_PCT_LOW: 0.46, PAYOFF_PCT_NORMAL: 0.51, PAYOFF_PCT_HIGH: 0.56,
      RETAINER_WEEKLY: 75, STAFF_BOOKER_WEEKLY: 750, STAFF_ANNOUNCER_WEEKLY: 375,
      RENT_PER_SHOW: 250, RENT_GATE_SHARE: 0.1, TRAVEL_PER_CREW: 15,
      PRODUCTION_PER_SHOW: 100, PRODUCTION_DIAL_LOW: 0.7, PRODUCTION_DIAL_NORMAL: 1.0, PRODUCTION_DIAL_HIGH: 1.5,
      PROMOTION_SPEND_LOW: 125, PROMOTION_SPEND_NORMAL: 375, PROMOTION_SPEND_HIGH: 1000, OVERHEAD_WEEKLY: 500,
      // §7.2 (O4), §6.4 (O3)
      MIN_CARD_MATCHES: 4, MAX_CARD_MATCHES: 6, INJURY_UNAVAILABLE_THRESHOLD: 8,
      // §2 generation and the starting world (§5.3 price, §5.6 cash; roster size O25)
      STARTING_ROSTER_SIZE: 14, STARTING_CASH: 100000, PRICE_REF: 1.5,
      PHYS_AGING_START_AGE: 32, PHYS_AGING_RATE: 1.0, PHYS_AGING_LATE_AGE: 38, PHYS_AGING_LATE_RATE: 1.5,
      // §3.2 heat
      HEAT_G: 1.5, HEAT_E_MAX: 8, HEAT_R_MIN: 0.5, MAX_RUN: 10,
      FINISH_BUILD_CLEAN: 0.9, FINISH_BUILD_DIRTY: 1.05, FINISH_BUILD_DQ: 1.1, // O106
      EVENT_RAISE_EARLY: 0.9, EVENT_RAISE_LATE: 0.4, EVENT_REFUND_EARLY: 0.85, EVENT_REFUND_LATE: 0.2, // O107
      TURN_START_SHARE: 0.7, TURN_RAMP_WEEKS: 4, TURN_COOLDOWN_WEEKS: 13, // O108
      // §4 matches (PROMO_VALUE and QUALITY_SCALE derived per D13)
      STAR_MID: 0.68, STAR_WIDTH: 0.4, FIVE_STAR_DISPLAY_THRESHOLD: 4.875, HEAT_MULT_EXP: 0.41, LENGTH_RULE: 1, // D165
      COOP_BETA_0: 1.5, COOP_PHASE_BIAS_OPENING: 0, COOP_PHASE_BIAS_HEAT: 0.3, COOP_PHASE_BIAS_COMEBACK: 0, COOP_PHASE_BIAS_FINISH: 10.5,
      COOP_W_EGO: 1.5, COOP_W_AFFINITY: 1.0, COOP_W_MEMORY: 1.5, COOP_W_LOYALTY: 0.5, COOP_W_LOCKER_ROOM: 0.5, COOP_W_TEMPTATION: 1.0,
      ANNOUNCER_LOGIT_SCALE: 6, PROMO_VALUE: 5.39, QUALITY_SCALE: 141.5,
      // §5.2–5.3, §5.8 draw (PROMO_BASE and APPEAL_SCALE per D13)
      HEAT_APPEAL_EXP: 0.69, PROMO_BASE: 375, LAMBDA: 0.8, APPEAL_SCALE: 0.052, FAN_SHARE: 0.03,
      // §6 ratings over time; VETERAN_WARMUP_WEEKS provisional (O9)
      AGE_BASE: 0.008, WEAR_PER_NIGHT: 0.0008, INJ_P: 0.00025, SIGMA_L: 0.1, TAU_LOOP: 0.003, TAU_BIG: 0.015, WIN_BONUS: 0.2, VETERAN_WARMUP_WEEKS: 8,
      // §6.5 walk-v1 only
      WALK_AGE: 1.26, WALK_BAD_LOSS: 0.35, WALK_BIG_RATE: 0.0085, WALK_BIG_SHARE: 0.074,
      WALK_CENTRE: 0.08, WALK_CLASSIC: 0.45, WALK_COLD_RATE: 0.0035, WALK_COLD_SHARE: 0.125,
      WALK_COLD_WEIGHT: 0.45, WALK_DECAY: 0.0112, WALK_FEATURE: 1.84, WALK_FORECAST: 1.6,
      WALK_FRESH: 12, WALK_GOOD_LOSS: 0.15, WALK_GOOD_PERF: 0.43, WALK_GRADE: 0.043,
      WALK_HOME: 1, WALK_MARK: 0.85, WALK_MARK_WEEKS: 5, WALK_MEMORY: 0.2,
      WALK_MOVE: 0.5, WALK_PERF_GAP: 0.19, WALK_RUN: 5, WALK_SHORT: 6,
      WALK_SLIDE: 2.15, WALK_STALE: 1.32, WALK_STALE_NIGHTS: 20, WALK_SWING: 0.15,
      WALK_UPSET: 0.55, WALK_UPSET_BILLING: 10, WALK_UPSET_SHARE: 0.081, WALK_WEAK: 0.25,
      WALK_WIN: 1.18, WALK_WIN_GAP: 1.6, WALK_WIN_QUALITY: 0.18,
      // §7 AI (Showman/Expansionist buffers, Expansionist target, blowoff timing and hot-heat threshold provisional)
      OWNER_BUFFER_WEEKS_OLD_SCHOOLER: 12, OWNER_BUFFER_WEEKS_MONEY_MAN: 4, OWNER_BUFFER_WEEKS_SHOWMAN: 8, OWNER_BUFFER_WEEKS_EXPANSIONIST: 8,
      ROSTER_TARGET: 12, ROSTER_TARGET_EXPANSIONIST: 14, PROGRAMS_MIN: 2, PROGRAMS_MAX: 3, BLOWOFF_MIN_WEEKS: 4, // §4.12–4.13 refusals and recovery (the Money Man's payoff threshold provisional)
      REFUSAL_R0: -3.75, DOUBLE_CROSS_D0: -0.5, STORY_ANGLE_WEEKS: 8, SUSPENSION_WEEKS_MIN: 2, SUSPENSION_WEEKS_MAX: 8, MONEY_MAN_PAYOFF_GATE_SHARE: 0.1,
      // owner prototype [overrides O91–O93]
      RELIABILITY_TROUBLE_LINE: 0, OWNER_PRIOR_RELIABLE_HIGH: 0.85, OWNER_PRIOR_RELIABLE_DOUBTS: 0.5, OWNER_PRIOR_RELIABLE_LOW: 0.15, OWNER_ASSUMED_OFFICE_ACCURACY: 0.7,
      LOCKER_ROOM_READ: 0.7, LOCKER_ROOM_AFFINITY_SWAY: 0.3, TENTPOLE_BUILD_MONTHS: 2, ROSTER_FLOOR: 10, SHOW_MINUTES_LOOP: 100, SHOW_MINUTES_BIG: 130, PROMO_MINUTES: 3, ROSTER_FLOOR_HARD: 8, FLOOR_RUNWAY_WEEKS: 8, EVENT_SELLOUT_PROMO_KEEP: 0.5, REP_CANCEL_STARS: 0.5, PAYOFF_SHARE_CAP: 0.75, AGE_ACCEL: 0.0009, AGE_ACCEL_FROM: 32, OWNER_SKILL_PIVOT: 60, NEGOTIATION_COST_K: 1.5, NEGOTIATION_PAYOFF_K: 0.8, FINANCE_COST_K: 1.5, OTHER_BOOM_P: 0.08, OTHER_BOOM_MEAN: 78, TENTPOLE_SAVED_FEUDS: 2, TENTPOLE_OCCASION_MULT: 1.3, EVENT_PROD_SCALE: 10000, EVENT_PROMO_NIGHT_SHARE: 0.5, EVENT_BUZZ_K: 0.02, EVENT_SPEND_SHARE_OLD_SCHOOLER: 0.016, EVENT_SPEND_SHARE_MONEY_MAN: 0.0065, EVENT_SPEND_SHARE_SHOWMAN: 0.024, EVENT_SPEND_SHARE_EXPANSIONIST: 0.013, EVENT_PROD_SHARE_OLD_SCHOOLER: 0.75, EVENT_PROD_SHARE_MONEY_MAN: 0.5, EVENT_PROD_SHARE_SHOWMAN: 0.4, EVENT_PROD_SHARE_EXPANSIONIST: 0.5, REP_PROMISE_BASE: 1.6, REP_PROMISE_PER_LOG: 0.3, REP_PROMISE_CARD: 0.5, REP_K: 1, REP_GAIN_SHARE: 0.3, REP_REVERSION: 0.03, REP_CROWD: 0.05, RELIABILITY_BAND_LOW: 40, RELIABILITY_BAND_HIGH: 60, CONTACT_OFFICES: 4, CONTACT_TIE_P_OTHER: 0.8, CONTACT_STAKE_FRIEND: 0.4, CONTACT_STAKE_GRUDGE: 0.3,
      CONTACT_HONESTY_MEAN: 60, CONTACT_HONESTY_SD: 20, UNJUST_FIRING_LOYALTY: 3,
      // §9 talent flow
      ARRIVAL_SCHOOL_RATE: 0.3, ARRIVAL_OTHER_RATE: 0.1, UNSIGNED_WEEKS: 8, DEPART_BASE: 0.001,
      // §10 scoring FLOORs: 5% of the era's measured median (D80, O78), re-measured after tuning T1–T5
      SCORE_FLOOR_PROFIT: 9600, SCORE_FLOOR_PRESTIGE: 161, SCORE_FLOOR_ANNOUNCER: 224, SCORE_FLOOR_WRESTLER: 7.52,
      // §6.3 Do Business (spec values, named for tuning)
      DB_RATE: 0.001, DB_FINISH_MULT: 10,
      // §5.4, §4.8, §5.8 buzz, finish crowd costs and popularity; dirty/DQ costs and reversion tuned (O83)
      BUZZ_RETENTION: 0.85, BUZZ_STARS_WEIGHT: 0.05, BUZZ_STARS_PIVOT: 2, FINISH_COST_DIRTY: 0.003, FINISH_COST_DQ: 0.006, FINISH_COST_NO_CONTEST: 0.1, PLUG_VALUE: 0.02,
      POP_BUZZ_WEIGHT: 1.5, POP_REVERSION: 0.02, POP_NOISE: 0.2,
    });
  });

  it('the real relations reject an inverted pinned file', () => {
    expect(problemsOf(() => validateConstants({ ...(PINNED_CONSTANTS_RAW as object), W_POS_OPENER: 0.5 }))).toEqual([
      'inverted: W_POS_OPENER (0.5) must be ≤ W_POS_FIFTH (0.2) — card-position weights rise toward the main event',
    ]);
    expect(problemsOf(() => validateConstants({ ...(PINNED_CONSTANTS_RAW as object), MIN_CARD_MATCHES: 7 }))).toHaveLength(1);
    expect(problemsOf(() => validateConstants({ ...(PINNED_CONSTANTS_RAW as object), MIN_CARD_MATCHES: 4.5 }))).toEqual(['MIN_CARD_MATCHES = 4.5 must be a whole number']);
  });

  it('missing keys are fatal', () => {
    const raw = { ...(PINNED_CONSTANTS_RAW as object) } as Record<string, unknown>;
    delete raw.K_CEIL;
    expect(problemsOf(() => validateConstants(raw))).toEqual(['missing key K_CEIL (spec §1.4)']);
  });

  it('unknown keys (typos) are fatal', () => {
    const raw = { ...(PINNED_CONSTANTS_RAW as object), K_CIEL: 0.2 };
    expect(problemsOf(() => validateConstants(raw))).toEqual(['unknown key K_CIEL (not in the constants schema)']);
  });

  it('non-numeric, NaN-like and null values are fatal', () => {
    for (const bad of ['0.2', null, true, [0.2], { v: 0.2 }]) {
      const raw = { ...(PINNED_CONSTANTS_RAW as object), KAPPA: bad };
      expect(problemsOf(() => validateConstants(raw))).toHaveLength(1);
    }
    expect(problemsOf(() => validateConstants({ ...(PINNED_CONSTANTS_RAW as object), KAPPA: Number.NaN }))).toHaveLength(1);
    expect(problemsOf(() => validateConstants({ ...(PINNED_CONSTANTS_RAW as object), KAPPA: Infinity }))).toHaveLength(1);
  });

  it('out-of-range values are fatal', () => {
    expect(problemsOf(() => validateConstants({ ...(PINNED_CONSTANTS_RAW as object), K_FLOOR: 1.5 }))).toEqual(['K_FLOOR = 1.5 is out of range [0, 1]']);
    expect(problemsOf(() => validateConstants({ ...(PINNED_CONSTANTS_RAW as object), SIGMA_BASE: -0.1 }))).toHaveLength(1);
  });

  it('all problems are reported together', () => {
    const missing = Object.keys(CONSTANT_SCHEMA).length - 2;
    const problems = problemsOf(() => validateConstants({ K_CEIL: 'x', K_FLOOR: 9, EXTRA: 1 }));
    expect(problems).toHaveLength(missing + 3); // K_CEIL type, K_FLOOR range, every other key missing, EXTRA unknown
    expect(problems).toContain('unknown key EXTRA (not in the constants schema)');
    expect(problems).toContain('K_FLOOR = 9 is out of range [0, 1]');
  });

  it('non-object input is fatal', () => {
    for (const bad of [null, 3, 'x', [1, 2]]) expect(problemsOf(() => validateConstants(bad))).toHaveLength(1);
  });

  it('inverted relationships are fatal (synthetic schema)', () => {
    const spec = (s: string): ConstantSpec => ({ section: s, cal: true, description: 'test', min: 0, max: 100 });
    const schema = { FLOOR_X: spec('9.9'), CEIL_X: spec('9.9') };
    const rel = [{ lower: 'FLOOR_X' as const, upper: 'CEIL_X' as const, strict: false, note: 'floor must not exceed ceiling' }];
    expect(validateAgainstSchema({ FLOOR_X: 10, CEIL_X: 20 }, schema, rel)).toEqual({ FLOOR_X: 10, CEIL_X: 20 });
    expect(validateAgainstSchema({ FLOOR_X: 20, CEIL_X: 20 }, schema, rel)).toEqual({ FLOOR_X: 20, CEIL_X: 20 });
    expect(problemsOf(() => validateAgainstSchema({ FLOOR_X: 30, CEIL_X: 20 }, schema, rel))).toEqual([
      'inverted: FLOOR_X (30) must be ≤ CEIL_X (20) — floor must not exceed ceiling',
    ]);
    const strict = [{ ...rel[0]!, strict: true }];
    expect(problemsOf(() => validateAgainstSchema({ FLOOR_X: 20, CEIL_X: 20 }, schema, strict))).toHaveLength(1);
  });

  it('every schema entry is documented and has a sane range', () => {
    for (const [k, s] of Object.entries(CONSTANT_SCHEMA) as Array<[string, ConstantSpec]>) {
      expect(s.description.length, k).toBeGreaterThan(10);
      expect(s.section, k).toMatch(/^\d+(\.\d+)*$/);
      expect(s.min, k).toBeLessThanOrEqual(s.max);
    }
  });
});

describe('constants hash', () => {
  it('pure SHA-256 matches node:crypto', () => {
    for (const s of ['', 'abc', 'a'.repeat(55), 'a'.repeat(56), 'a'.repeat(64), 'a'.repeat(1000), 'héllo ★ 𝄞']) {
      expect(sha256Hex(s)).toBe(createHash('sha256').update(s, 'utf8').digest('hex'));
    }
  });

  it('hash is canonical: independent of key order in the file, sensitive to any value change', () => {
    const c = loadPinnedConstants();
    const reordered = validateConstants(Object.fromEntries(Object.entries(PINNED_CONSTANTS_RAW as object).reverse()));
    expect(constantsHash(reordered)).toBe(constantsHash(c));
    const tweaked = validateConstants({ ...(PINNED_CONSTANTS_RAW as object), KAPPA: 1.0000001 });
    expect(constantsHash(tweaked)).not.toBe(constantsHash(c));
    const canon = canonicalConstantsJson(c);
    expect(JSON.parse(canon)).toEqual(c);
    const keys = Object.keys(JSON.parse(canon));
    expect(keys).toEqual([...keys].sort()); // keys in sorted order, whatever the file's order
    expect(canon).toContain('"KAPPA":1,'); // numbers in shortest round-trip form
  });

  it('constants.json on disk is what the package exports', () => {
    const disk = JSON.parse(readFileSync(new URL('../constants.json', import.meta.url), 'utf8'));
    expect(disk).toEqual(PINNED_CONSTANTS_RAW);
  });
});
