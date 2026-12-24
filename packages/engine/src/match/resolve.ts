import { skewedNoise } from '../core/skewed-noise';
import { clamp } from '../core/numeric';
import type { BoothChoice, MatchOutcome, PhaseChoices } from '../model/types';
import type { MatchContext } from '../sim/hooks';
import { PHASES, PHASE_WEIGHTS } from '../sim/phases';
import { pairKey } from '../rel/relationships';
import { boothCall, boothSkill, boothValue, sellProbability } from './booth';
import { coopProbability } from './dilemma';
import { occasionLift } from '../econ/event';
import { alignMult, build, damageControlled, dilemmaMult, fTime, heatMult, lengthRange, perfMult, qbasePair, qbaseSolo, starsDisplay, starsFrom, type WorkGrades } from './quality';
import { fallScoreOf, pacedMatch, stipStarsMult } from '../sim/stipulation';
import { FIT_PHASE_INDEX, fitFactor, styleFit } from './fit';
import { NIGHT, averageNoise, isGamble, nightMinutes, nightNoise, nightPushes, nightResult, nightValue, plannedMinutes, type NightCause, type NightFactor } from './night';

// Signed hundredths of a star. The threshold is applied before rounding.
export type RatingCause = 'heat' | 'partner' | 'sides' | 'repeat' | 'time' | 'pace' | 'cut' | 'luck';
export type RatingEffects = Partial<Record<RatingCause, number>>;
export interface MatchRead extends MatchContext { readonly compare?: true }

/**
 * The match (spec §4). One call resolves one match on one night.
 *
 * Draws, always in this order (fixed counts, so stream positions never depend on values):
 *   ai:    8 floats: each phase k, wrestler i then j, cooperate if u < P(C)  (§4.4)
 *          4 floats: each phase, the announcer sells if u < P(sell)        (§4.5)
 *   match: 3 normals: match noise, then performance noise for i, then j     (§4.8, §4.10)
 * Under the night's rules (I411) the match noise's normal is the night's roll, and it sets the length too.
 * A competed finish (either wrestler) is a blown finish: no contest, stars
 * capped at 2.0 (§4.9). The shocks it causes are applied by the weekly tick.
 */
export function resolveMatchModel(ctx: MatchRead): MatchOutcome & { effects?: RatingEffects } {
  const c = ctx.constants;
  const { match, frozen, shares, matchCount } = ctx;
  const [i, j] = match.wrestlers;
  const wi = frozen.wrestlers[i], wj = frozen.wrestlers[j];
  if (!wi || !wj) throw new Error(`resolveMatchModel: ${match.id}: no frozen state for ${wi ? j : i}`);
  const booker = frozen.staff.booker.grades;
  const ann = frozen.staff.announcer.grades;
  const rel = frozen.relationships.get(pairKey(i, j));
  if (!rel || !rel.coopMemory) throw new Error(`resolveMatchModel: ${match.id}: no wrestler relationship for ${i}|${j}`);
  const iIsA = i === rel.a;

  const work = (g: typeof wi.grades): WorkGrades => ({ physicality: g.physicality.value, storytelling: g.storytelling.value, persona: g.persona.value });
  const gi = work(wi.grades), gj = work(wj.grades);
  const qb = qbasePair(gi, gj);

  // §4.4 the dilemma: each wrestler's choice per phase, from his own state.
  const coopIn = (self: typeof wi, selfIsA: boolean) => ({
    ego: self.ego,
    affinity: selfIsA ? rel.affinity.a : rel.affinity.b,
    memory: selfIsA ? rel.coopMemory!.a : rel.coopMemory!.b,
    promoterLoyalty: self.promoterLoyalty,
    lockerRoomMgmt: booker.lockerRoomMgmt,
  });
  const ini = coopIn(wi, iIsA), inj = coopIn(wj, !iIsA);
  const ci: boolean[] = [], cj: boolean[] = [];
  for (const phase of PHASES) {
    ci.push(ctx.aiRng.nextFloat() < coopProbability({ ...ini, phase }, c));
    cj.push(ctx.aiRng.nextFloat() < coopProbability({ ...inj, phase }, c));
  }
  // A called bluff (§4.12): the refuser's finish is the double-cross decision, drawn by the tick (the normal draw still happens).
  if (ctx.forcedFinish) {
    const f = ctx.forcedFinish;
    if (f.wrestlerId === i) ci[3] = f.cooperate;
    else if (f.wrestlerId === j) cj[3] = f.cooperate;
    else throw new Error(`resolveMatchModel: ${match.id}: forced finish for ${f.wrestlerId}, who isn't in the match`);
  }

  // §4.5 the booth: call or sell each phase, judged on the announcer's own estimates.
  const est = (id: string): WorkGrades => ({
    physicality: ctx.announcerEstimate(id, 'physicality'),
    storytelling: ctx.announcerEstimate(id, 'storytelling'),
    persona: ctx.announcerEstimate(id, 'persona'),
  });
  const qbHat = qbasePair(est(i), est(j));
  const callValue = boothCall(boothSkill(ann.framing, ann.sellingTheStory), shares.focus, matchCount);
  const booth: BoothChoice[] = [];
  const boothK: number[] = [];
  PHASES.forEach((_, k) => {
    const pSell = sellProbability({ weight: PHASE_WEIGHTS[k]!, qbaseEstimate: qbHat[k]!, callValue, promoterLoyalty: ann.promoterLoyalty }, c);
    const choice: BoothChoice = ctx.aiRng.nextFloat() < pSell ? 'sell' : 'call';
    booth.push(choice);
    boothK.push(boothValue(choice, callValue, shares.focus));
  });

  // §4.6 multipliers.
  const same = wi.alignment === wj.alignment;
  const face = wi.alignment === 'face' ? wi : wj;
  const heel = wi.alignment === 'heel' ? wi : wj;
  const ALIGN = alignMult(face.grades.face.value * (face.turnShare ?? 1), heel.grades.heel.value * (heel.turnShare ?? 1), same);
  const heat = heatMult(rel.heat ?? 1, c);
  const HEAT = ctx.heatLift === undefined ? heat : heat * ctx.heatLift;
  // The night decides (I411): the length factor judges the booking, or what was left of the show for a cut main event.
  const roll = ctx.roll;
  const clock = { ...(match.finish === 'draw' ? { draw: true } : {}), ...(match.stip === 'falls' ? { falls: true } : {}) };
  const left = roll?.left === undefined ? {} : { left: roll.left };
  const range = c.LENGTH_RULE === 1 ? lengthRange(gi, gj, ctx.position) : undefined;
  const paced = pacedMatch(match, frozen.finishes);
  const buildAt = (minutes: number): number => build({
    minutes,
    label: ctx.position,
    meanPhysicality: (gi.physicality + gj.physicality) / 2,
    production: shares.production,
    hype: shares.hype,
    matchCount,
    dial: frozen.dials.production,
    storyAngle: rel.storyAngle,
    ...(range ? { range } : {}),
    // A falls match or a draw is paced under the finishes rules (D207).
    ...(paced ? { paced: true } : {}),
  });
  const judged = roll ? plannedMinutes(match.minutes, { ...clock, ...left }) : match.minutes;
  const BUILD = buildAt(judged);

  // Ring styles that fit (D182 release 3): under the rules, one phase lifts if both work it together and there's time.
  const fitPhase = frozen.ringStyles ? styleFit(frozen.ringStyles[i], frozen.ringStyles[j]) : null;
  const fitK = fitPhase ? FIT_PHASE_INDEX[fitPhase] : -1;
  const fit = fitPhase ? fitFactor(fitPhase, match.minutes, ci[fitK]! && cj[fitK]!) : 1;

  // §4.8 result.
  // Raise only the weaker contribution to each work grade to the stronger one's level.
  // The booth, effort, time, fit and noise are the ones that actually ran.
  const level = ctx.compare ? qbaseSolo({ physicality: Math.max(gi.physicality, gj.physicality),
    storytelling: Math.max(gi.storytelling, gj.storytelling), persona: Math.max(gi.persona, gj.persona) }) : null;
  let raw = 0, even = 0;
  PHASES.forEach((_, k) => {
    const dm = damageControlled(dilemmaMult(ci[k]!, cj[k]!), ann.damageControl);
    if (level) even += PHASE_WEIGHTS[k]! * level[k]! * dm * boothK[k]! * (k === fitK ? fit : 1);
    raw += PHASE_WEIGHTS[k]! * qb[k]! * dm * boothK[k]! * (k === fitK ? fit : 1);
  });
  // The annual tentpole lifts its matches by the event budget's production spend, with diminishing returns [override O103, replacing O98].
  const ev = frozen.eventBudget;
  const OCCASION = ctx.cardKind === 'tentpole' && ev && ev.year === frozen.calendar.year ? occasionLift(ev.production / 100, c) : 1;
  // A stipulation lifts the match, faded by how recently it ran (D150); 1 without one. Under the finishes rules falls
  // doesn't fade, and a straight-falls sweep rates lower (D207).
  const STIP = stipStarsMult(match, frozen.stipFresh, frozen.finishes);
  // Signature moves (D196): a hit the town knows lifts the bout, a miss costs a little; 1 without the rules.
  const MOVE = ctx.moves?.lift ?? 1;
  // The promo ends (D218): a promo that opened the show warms the house for its first bout; 1 otherwise.
  const OPENER = ctx.openerLift ?? 1;
  // The rotate loop (I410): a weeknight repeat costs the bout and a fresh pairing gets a lift. Without the rules the factor is 1.
  const REPEAT = ctx.repeat ?? 1;
  const qualityOf = (work: number, built: number): number => work * HEAT * ALIGN * built * OCCASION * STIP * MOVE * OPENER * REPEAT;
  const M = qualityOf(raw, BUILD);
  const s = clamp(0.8 * ((gi.storytelling + gj.storytelling) / 2 / 100) + 0.2 * (booker.matchMaking / 100), 0, 1);
  const swing = isGamble(match.stip) ? NIGHT.GAMBLE : 1;
  const push = roll ? nightPushes(roll) : { house: 0, after: 0 };
  const z = roll ? ctx.rng.normal() : 0;
  /** The roll as it fell, with one of the night's pushes taken out. */
  const rolled = (gone: NightFactor | null = null): number => nightValue(z, roll!.wide, (gone === 'house' ? 0 : push.house) + (gone === 'after' ? 0 : push.after));
  const minutesAt = (gone: NightFactor | null = null): number => nightMinutes(match.minutes, rolled(gone), { ...clock, against: roll!.against, ...(gone === 'cut' ? {} : left) });
  const noise = 1 + (roll ? nightNoise(rolled(), s, swing, c) : skewedNoise(s, c, ctx.rng));
  const mOut = M * noise;
  let stars = starsFrom(mOut, c);

  // §4.10 individual performance (own grades, own choices against the opponent's).
  const perfOf = (g: WorkGrades, mine: boolean[], theirs: boolean[]) => {
    const solo = qbaseSolo(g);
    const si = clamp(0.8 * (g.storytelling / 100) + 0.2 * (booker.matchMaking / 100), 0, 1); // [override O39]
    let sum = 0;
    PHASES.forEach((_, k) => { sum += PHASE_WEIGHTS[k]! * solo[k]! * perfMult(mine[k]!, theirs[k]!) * boothK[k]!; });
    return sum * ALIGN * (1 + skewedNoise(si, c, ctx.rng));
  };
  const perfI = perfOf(gi, ci, cj) * (ctx.moves?.perf[i] ?? 1);
  const perfJ = perfOf(gj, cj, ci) * (ctx.moves?.perf[j] ?? 1);

  // §4.9 blown finish: anyone who competed at the finish.
  const offenders = [ci[3] ? null : i, cj[3] ? null : j].filter((x): x is string => x !== null);
  const blown = offenders.length > 0;
  if (blown) stars = Math.min(stars, 2);

  const effects: RatingEffects = {};
  if (ctx.compare) {
    const compare = (cause: RatingCause, other: number) => {
      const delta = stars - Math.min(blown ? 2 : 5, starsFrom(other, c));
      if (Math.abs(delta) >= 0.25) effects[cause] = Math.round(delta * 100);
    };
    if (heat !== 1) compare('heat', mOut / heat);
    compare('partner', qualityOf(even, BUILD) * noise);
    compare('sides', mOut / ALIGN);
    if (REPEAT !== 1) compare('repeat', mOut / REPEAT);
    const duration = fTime(judged, ctx.position, (gi.physicality + gj.physicality) / 2, range, paced);
    if (duration !== 1 && duration > 0) compare('time', mOut / duration);
    // The same minutes at an ordinary pace. A draw or a falls match can make a long booking work.
    if (paced && duration > 0) compare('pace', mOut / duration * fTime(judged, ctx.position, (gi.physicality + gj.physicality) / 2, range));
    if (judged < match.minutes) compare('cut', qualityOf(raw, buildAt(match.minutes)) * noise);
    compare('luck', roll ? M * (1 + nightNoise(nightValue(0, roll.wide, push.house + push.after), s, swing, c)) : M);
  }

  // The night's own part (I411): against the same match on an average night, with the pair working as they usually do.
  const night = roll && !blown ? ((): MatchOutcome['night'] => {
    let usual = 0;
    PHASES.forEach((phase, k) => {
      const pi = coopProbability({ ...ini, phase }, c), pj = coopProbability({ ...inj, phase }, c);
      const both = k === fitK ? fitFactor(fitPhase!, match.minutes, true) : 1;
      const dm = (a: boolean, b: boolean): number => damageControlled(dilemmaMult(a, b), ann.damageControl);
      const mean = pi * pj * dm(true, true) * both + pi * (1 - pj) * dm(true, false) + (1 - pi) * pj * dm(false, true) + (1 - pi) * (1 - pj) * dm(false, false);
      usual += PHASE_WEIGHTS[k]! * qb[k]! * mean * boothK[k]!;
    });
    const base = starsFrom(qualityOf(usual, buildAt(match.minutes)) * (1 + averageNoise(s, c)), c);
    const inForce: Array<readonly [NightFactor, NightCause]> = [
      ...(left.left !== undefined && !clock.draw ? [['cut', 'cut'] as const] : []),
      ...(push.house !== 0 ? [['house', push.house > 0 ? 'full' : 'thin'] as const] : []),
      ...(push.after !== 0 ? [['after', 'after'] as const] : []),
      ['work', raw > usual ? 'together' : 'apart'],
    ];
    return nightResult(match.minutes, base, (gone) => ({
      stars: starsFrom(qualityOf(gone === 'work' ? usual : raw, gone === 'cut' ? buildAt(match.minutes) : BUILD) * (1 + nightNoise(rolled(gone), s, swing, c)), c),
      minutes: minutesAt(gone),
    }), inForce);
  })() : undefined;

  return {
    // A time-limit draw has no winner (D150).
    winnerId: blown || match.finish === 'draw' ? null : match.plannedWinner,
    finish: blown ? 'no_contest' : match.finish,
    minutes: roll ? minutesAt() : match.minutes,
    starsRaw: stars,
    starsDisplay: starsDisplay(stars),
    mOut,
    choices: { [i]: ci as unknown as PhaseChoices, [j]: cj as unknown as PhaseChoices },
    booth: booth as unknown as readonly [BoothChoice, BoothChoice, BoothChoice, BoothChoice],
    perf: { [i]: perfI, [j]: perfJ },
    offenders,
    ...(fitPhase ? { fit: { phase: fitPhase, factor: fit } } : {}),
    // A falls match's score as booked (D207), unless the finish broke.
    ...(!blown && match.stip === 'falls' && match.falls !== undefined ? { falls: fallScoreOf(match)! } : {}),
    ...(night ? { night } : {}),
    ...(roll && judged < match.minutes ? { judged } : {}),
    ...(ctx.compare ? { effects } : {}),
  };
}
