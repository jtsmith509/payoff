/** Backlog 128. From the root run pnpm exec tsx packages/cli/src/engine-audit.ts */
import { mkdirSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  DEFAULT_HOOKS as ai, ENGINE_VERSION, markStrength,
  tick, ageAt, pairKey, heatBase, heatValue, heatDisplay, defaultAllocation, positionLabel, payoffDialForArchetype, ScriptedRng, cameraOf, presenceOf, heatWeek, personalFactor, readPremise,
  TRAIT_NAMES, RING_STYLES, cents, cardMinutes, settlementOf, wrestlerProfile, marketOf, worthOf, PAYROLL,
  pairGrade, alignMult, styleFit, starsDisplay, PHASE_WEIGHTS, qbasePair, qbaseSolo,
  deriveWrestler, refusalLogit, injuryChance, departureProbability, type World, type TickResult, type MatchContext, type MatchOutcome, type SimHooks, type WeekCards,
  type Relationship, type WrestlerState, type Promotion, type Card, type MatchBooking, type SegmentBooking,
  type FrozenTv, type RingStyle, type BookerView, type OwnerDecisions, type Town,
} from '@payoff/engine';
import { VARIABLES } from '@payoff/engine/interactions';
import { measureSeed, report as samenessReport, sandbox as freshSandbox } from './sameness-harness';

const c = loadPinnedConstants();
const hash = constantsHash(c);
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const grades = ['physicality', 'storytelling', 'persona', 'face', 'heel'] as const;
type Grade = typeof grades[number];
type Level = string | number;
type Features = Record<string, Level>;
const flag = (x: unknown) => x ? 'yes' : 'no';

export function sandbox(seed: number): World {
  return freshSandbox(seed, true, c);
}

interface Seen {
  view: BookerView;
  decisions: OwnerDecisions;
  proposal: WeekCards;
  matches: { ctx: MatchContext; out: MatchOutcome; noFit: number }[];
  result: TickResult;
}

const unexpected = (): never => { throw Error('match draw schedule changed'); };
const unused = { nextFloat: unexpected, normal: unexpected, nextUint32: unexpected };

export function observe(world: World): Seen {
  let view!: BookerView, decisions!: OwnerDecisions, proposal!: WeekCards;
  const matches: Seen['matches'] = [];
  const result = tick(world, { constants: c, hooks: {
    ...ai,
    ownerDecisions(x) { return decisions = ai.ownerDecisions(x); },
    bookCards(x) { view = x.view; return proposal = ai.bookCards(x); },
    resolveMatch(ctx) {
      const normals: number[] = [], floats: number[] = [];
      const out = ai.resolveMatch({ ...ctx,
        rng: { ...unused, normal() { const z = ctx.rng.normal(); normals.push(z); return z; } },
        aiRng: { ...unused, nextFloat() { const u = ctx.aiRng.nextFloat(); floats.push(u); return u; } },
      });
      const rng = new ScriptedRng({ normals, floats });
      const noFit = (out.fit?.factor ?? 1) > 1
        ? ai.resolveMatch({ ...ctx, rng, aiRng: rng, frozen: { ...ctx.frozen, ringStyles: undefined } }).starsRaw!
        : out.starsRaw!;
      matches.push({ ctx, out, noFit });
      return out;
    },
  } });
  return { view, decisions, proposal, matches, result };
}

// Correlation ratio squared. Ties stay together. At most ten equal-frequency
// groups for continuous inputs, actual categories for small discrete inputs.
export function share(x: Level[], y: number[]): number | null {
  if (x.length !== y.length) throw Error('unaligned measurements');
  const values = [...new Set(x)];
  if (values.length < 2) return null;
  const cuts: number[] = [];
  if (values.length > 10 && x.every(v => typeof v === 'number')) {
    const sorted = [...x].sort((a, b) => a - b);
    for (let k = 1; k < 10; k++) cuts.push(sorted[Math.floor(sorted.length * k / 10)]!);
    // A mass at the maximum should not swallow the entire lower tail.
    if (cuts[0] === sorted.at(-1)) cuts[0] = sorted.findLast(v => v < cuts[0]!)!;
  }
  const groups = new Map<Level, number[]>();
  const m = mean(y);
  let total = 0;
  for (const [i, v] of x.entries()) {
    const key = cuts.length ? cuts.filter(t => Number(v) > t).length : v;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(y[i]!);
    total += (y[i]! - m) ** 2;
  }
  if (groups.size < 2 || !total || y.every(v => v === y[0])) return null;
  return [...groups.values()].reduce((s, g) => s + g.length * (mean(g) - m) ** 2, 0) / total;
}

type Measures = { stars: number; heat: number; exponent: number; crowd: number; gate: number; sp: number };
type Sample = { x: Features; y: Measures; lastPair: boolean; lastWorker: boolean; noFit: number };
const relation = (w: World, k: string) => w.relationships.find(r => r.key === k);
const multip = (r: Relationship | undefined) => r?.heat ? heatValue(r.heat.base, r.heat.exponent) : 1;
const work = (w: { grades: WrestlerState['grades'] }) => ({
  physicality: w.grades.physicality.value, storytelling: w.grades.storytelling.value, persona: w.grades.persona.value,
});
const weighted = (q: number[]) => q.reduce((s, v, k) => s + v * PHASE_WEIGHTS[k]!, 0);
function collect(w: World, seen: Seen, samples: Sample[]) {
  const { result: { summary, world: next }, view } = seen;
  const p = w.promotion!, seed = w.identity.seed;
  const market = marketOf(w, PAYROLL[1]);
  const common: Features = {
    'o.prestige': p.prestige, 'o.cash': p.cash / 100, 'o.rosterPrecedent': p.rosterPrecedent, 'o.roster': p.roster.length,
    'o.market': market, 'o.titlePrestige': p.title!.prestige, 'o.productionDial': p.dials.production, 'o.promotionDial': p.dials.promotion,
    'o.style': p.featureStyle!, 'o.rosterStyle': p.rosterStyle!, 's.archetype': p.staff.owner.archetype,
    'o.eventProduction': (p.eventBudget?.production ?? 0) / 100, 'o.eventPromotion': (p.eventBudget?.promotion ?? 0) / 100,
    'o.saturdayBy': p.saturdayBy ?? 'unset',
    'o.hallTerms': w.halls!.perSeat, 'o.payoffDial': payoffDialForArchetype(p.staff.owner.archetype),
  };
  for (const [job, s] of Object.entries(p.staff)) {
    common[job + '.years'] = s.yearsInBusiness;
    for (const [key, v] of Object.entries(s.grades)) {
      const name = key === 'promoterLoyalty' ? 'announcerLoyalty' : key === 'talentEvaluation' && job === 'owner' ? 'ownerEvaluation' : key;
      common['s.' + name] = Number(v);
    }
  }
  const pairs = new Set<string>(), workers = new Set<string>();
  for (const { ctx, out, noFit } of seen.matches.toReversed()) {
    const { match: m, frozen: f, town: t, position, cardKind } = ctx;
    const [i, j] = m.wrestlers;
    const a = f.wrestlers[i]!, b = f.wrestlers[j]!, key = pairKey(i, j), r = relation(w, key);
    const h = f.relationships.get(key)!, after = relation(next, key);
    const person = w.characters[i], state = w.wrestlers[i];
    if (!person || !state || !after?.heat || !h.heat) continue;
    const night = summary.nights.find(n => n.day === ctx.night.day)!;
    const card = cardKind === 'loop' ? summary.cards.loop : summary.cards.big!;
    const promo = card.segments?.find(s => (s.wrestlerId === i && s.targetId === j) || (s.wrestlerId === j && s.targetId === i));
    const role = a.alignment === 'face' ? [a, b] as const : [b, a] as const;
    const profile = wrestlerProfile({ seed, character: person, billedName: state.ringName ?? state.name, alignment: a.alignment });
    const est = view.roster.find(e => e.id === i)?.est;
    const recent = r?.meetings?.at(-1), tv = f.tv;
    const reaction = summary.reactions?.find(q => q.id === i && q.day === night.day && q.matchId === m.id);
    if (!reaction) throw Error('missing walk reaction');
    const x: Features = {
      'w.mark': markStrength(state.crowd?.mark, next.week, c), 'w.run': state.crowd?.run ?? 0,
      'w.badLosses': state.crowd?.badLosses ?? 0, 'w.home': flag(profile.billedFrom.split(',')[0] === t.name),
      'n.tail': reaction.tail ?? 'ordinary', 'n.goodLoss': flag(reaction.goodLoss),
      'n.baseGain': reaction.base, 'n.reaction': reaction.gain + reaction.lump, 'n.expected': reaction.expected,
      ...common, 'o.price': night.price / 100, 'o.saturdayPrice': (f.saturdayPrice ?? f.ticketPrice) / 100, 'o.station': tv?.reach[t.id] ?? 0, 'o.roadSetting': f.ticketPrice / 100,
      'o.saturdayHouses': p.saturdayHouses?.[t.id]?.at(-1)?.attendance ?? 0,
      'w.age': ageAt(person, next.week), 'w.alignment': a.alignment, 'w.division': person.division ?? 'men',
      'w.source': person.source, 'w.boom': String(person.boom), 'w.faceLean': person.faceLean, 'w.heelLean': person.heelLean,
      'w.height': profile.heightIn, 'w.weight': profile.weightLb, 'w.size': profile.size ?? 'none', 'w.ringStyle': f.ringStyles![i]!,
      'w.starPower': a.starPower, 'opponent.SP': b.starPower, 'w.careerMatches': state.careerMatches,
      'w.lifetimeAppearances': state.lifetimeAppearances, 'w.turnShare': a.turnShare ?? 1, 'w.workload': a.nightsLast4,
      'w.doBusiness': a.doBusiness, 'w.promoterLoyalty': a.promoterLoyalty, 'w.refusalPrecedent': state.refusalPrecedent,
      'w.longevity': state.longevity, 'w.longevityStart': state.longevityStart, 'w.weeksShort': state.weeksShort ?? 0,
      'w.weeksUnbooked': state.weeksUnbooked, 'w.payPull': state.payPull ?? 0, 'w.selfPromos': state.selfPromos ?? 0,
      'w.pay': (state.deal?.guarantee ?? 0) / 100, 'w.points': state.deal?.points ?? 0,
      'w.worth': worthOf(seed, state, person, market, PAYROLL[1]).guarantee / 100,
      'w.camera': cameraOf(seed, state), 'w.personal': personalFactor(seed, i, PAYROLL[1]), 'w.presence': presenceOf(seed, state), 'w.recognition': tv?.recognition[i]?.[t.id] ?? 0,
      'w.return': a.returnFade ?? 0, 'w.attraction': flag(a.attraction), 'w.available': 'yes', 'w.statusBefore': state.status,
      'b.pairing': !recent ? 'new' : recent.week === w.week ? 'repeat' : 'return',
      'b.broadcast': flag(tv?.aired.some(v => v.pair && pairKey(...v.pair) === key)),
      'w.signed': state.deal ? next.week - state.deal.signedWeek : 0, 'w.termLeft': state.deal ? state.deal.endsWeek - next.week : 0,
      'o.stipLastRun': m.stip ? f.stipFresh?.[m.stip] ?? 1 : 1,
      'p.streak': r?.program?.premise?.streak ?? 0, 'p.favoured': r?.program?.premise ? flag(r.program.premise.favoured === i) : 'none',
      'p.unbooked': r?.program?.unbooked ?? 0, 'p.premiseFit': r?.program?.premise?.fit ?? 'none',
      'p.estimateError': (view.pairs.get(key)?.estBase ?? 1) - after.heat.base,
      'p.sameSide': flag(a.alignment === b.alignment), 'p.weightGap': Math.abs((view.roster.find(e => e.id === i)?.weightLb ?? 0) - (view.roster.find(e => e.id === j)?.weightLb ?? 0)),
      'p.meetings': r?.meetings?.length ?? 0, 'p.programAge': r?.program ? next.week - r.program.startWeek : 0,
      'p.sinceMeeting': recent ? next.week - recent.week : 0,
      'o.allowance': (p.allowance?.left ?? 0) / 100, 'o.titleHolder': flag(p.title?.holder === i),
      'o.lastTentpole': p.lastTentpole?.attendance ?? 0, 'o.history': w.history.length, 'o.pool': w.talentPool.length,
      'p.heatBase': after.heat.base, 'p.exponent': r?.heat?.exponent ?? 0, 'p.heat': h.heat,
      'p.affinity': h.affinity[i === h.a ? 'a' : 'b'], 'p.coopMemory': h.coopMemory![i === h.a ? 'a' : 'b'],
      'p.recent': recent?.finish ?? 'none', 'p.programWeeks': r?.program?.weeks ?? 0, 'p.premise': r?.program?.premise?.kind ?? 'none',
      'p.storyAngle': flag(h.storyAngle), 'p.settled': h.settled ?? 0, 'p.townBeats': r?.townBeats?.find(v => v.townId === t.id)?.count ?? 0,
      'p.how': r?.program?.how ?? 'none', 'p.fit': styleFit(f.ringStyles![i], f.ringStyles![j]) ?? 'none',
      'p.styles': [f.ringStyles![i], f.ringStyles![j]].sort().join('+'), 'p.fitLanded': flag((out.fit?.factor ?? 1) > 1),
      'p.align': alignMult(role[0].grades.face.value * (role[0].turnShare ?? 1), role[1].grades.heel.value * (role[1].turnShare ?? 1), a.alignment === b.alignment),
      'p.baseQuality': weighted(qbasePair(work(a), work(b))),
      'p.lowerSolo': Math.min(weighted(qbaseSolo(work(a))), weighted(qbaseSolo(work(b)))),
      'p.higherSolo': Math.max(weighted(qbaseSolo(work(a))), weighted(qbaseSolo(work(b)))),
      'p.baseEstimate': view.pairs.get(key)?.estBase ?? 1, 'w.estimates': est ? weighted(qbaseSolo(est)) : 0,
      't.population': t.population, 't.popularity': t.popularity, 't.capacity': t.capacity, 't.buzz': t.buzz, 't.smart': t.smart ?? 50,
      't.reputation': t.reputation, 't.exposure': tv?.exposure?.[t.id] ?? 0, 't.closerLift': t.closerLift ?? 0,
      'b.cardKind': cardKind, 'b.position': position, 'b.minutes': m.minutes, 'b.winner': m.finish === 'draw' ? 'draw' : flag(i === m.plannedWinner),
      'b.finish': m.finish, 'b.titleMatch': flag(m.title), 'b.blowoff': flag(m.blowoff), 'b.stipulation': m.stip ?? 'none', 'b.falls': m.falls ?? 'none',
      'b.segment': promo?.focus ?? (promo ? 'match' : 'none'), 'b.speaker': promo ? flag(promo.wrestlerId === i) : 'none',
      'b.tone': promo?.tone ?? 'none', 'b.at': promo?.at ? ('before' in promo.at ? 'before' : 'after') : 'none',
      'b.hype': ctx.shares.hype, 'b.focus': ctx.shares.focus, 'b.production': ctx.shares.production,
      'n.cooperation': out.choices![i]!.filter(Boolean).length + out.choices![j]!.filter(Boolean).length,
      'n.boothCall': out.booth!.filter(v => v === 'sell').length, 'n.quality': out.mOut!, 'n.stars': out.starsRaw!,
      'n.appeal': night.appeal!, 'n.attendance': night.attendance, 'n.gate': night.gate / 100,
      'n.costs': (night.rent + night.production + night.travel) / 100, 'n.payoffs': night.payoffPool / 100,
      'n.doubleCross': flag(out.finish === 'no_contest'), 'n.injury': flag(summary.longevity[i]?.injury),
      'n.refusal': flag(seen.result.events.some(e => e.type === 'refusal' && e.payload.matchId === m.id)),
    };
    for (const k of TRAIT_NAMES) {
      const trait = person.traits[k];
      x['w.' + k] = trait.start;
      x['floor.' + k] = trait.floor;
      x['ceiling.' + k] = trait.ceiling;
    }
    for (const k of grades) {
      const u = a.grades[k], v = b.grades[k].value;
      x['w.' + k] = u.value;
      x['floor.' + k] = u.floor;
      x['ceiling.' + k] = u.ceiling;
      x['opponent.' + k] = v;
      x['lower.' + k] = Math.min(u.value, v);
      x['upper.' + k] = Math.max(u.value, v);
      x['estimate.' + k] = est?.[k] ?? 0;
      const rec = w.estimates.find(v => v.key === [p.staff.booker.id, i, k].join('|'));
      x['error.' + k] = rec?.e ?? 0;
      x['seen.' + k] = rec?.nObs ?? 0;
      if (k !== 'face' && k !== 'heel') x['pair.' + k] = pairGrade(u.value, v);
    }
    samples.push({ x, noFit, lastPair: !pairs.has(key), lastWorker: !workers.has(i), y: {
      stars: out.starsRaw!, heat: multip(after), exponent: after.heat.exponent - (r?.heat?.exponent ?? 0),
      sp: next.wrestlers[i]!.starPower - a.starPower, crowd: night.attendance, gate: night.gate / 100,
    } });
    pairs.add(key); workers.add(i);
  }
}

type Reading = Measures & { otherSP: number; physicality: number; storytelling: number; pay: number; displayedHeat: number; buzz: number; cash: number; loyalty: number; wear: number; persona: number; face: number; heel: number };
type Difference = Reading & { id: string; from: string; level: string; changed: number; absoluteStars: number; spChanged: number; otherChanged: number };
interface Arm {
  world?: World;
  owner?: Partial<OwnerDecisions>;
  main?: Partial<MatchBooking>;
  segments?: SegmentBooking[];
  slot?: number;
  allocation?: Card['allocation'];
  styles?: Record<string, RingStyle>;
  tv?: FrozenTv;
  extraShows?: number;
  long?: boolean;
  rebook?: boolean;
  view?: (v: BookerView) => BookerView;
  phase?: 'cooperate' | 'compete' | 'sell' | 'call' | 'broken';
  opponent?: string;
  opener?: boolean;
  ratingLift?: number;
}

// Re-run a whole week. Only the subject match changes slots, exchanging
// places with the occupant. Keep execution and cooperation draws with the
// match, even when that changes the order in which matches resolve.
export function sweep(w: World, seen: Seen): Difference[] {
  const rows: Difference[] = [];
  const { proposal, decisions } = seen;
  const card = proposal.big ?? proposal.loop, big = card.kind !== 'loop';
  const main = card.matches.at(-1)!, last = card.matches.length - 1;
  const [i, j] = main.wrestlers, key = pairKey(i, j), p = w.promotion!, week = w.week + 1;
  const r = relation(w, key);
  if (!r?.heat || !w.wrestlers[i] || !w.wrestlers[j]) return [];
  const subject: MatchBooking = { id: main.id, wrestlers: main.wrestlers, plannedWinner: i, minutes: 20, finish: big ? 'clean' : 'dirty' };
  const ordinary: Card = { ...card, segments: [], matches: [...card.matches.slice(0, -1), subject] };
  if (cardMinutes(ordinary, c) + 3 > (big ? c.SHOW_MINUTES_BIG : c.SHOW_MINUTES_LOOP)) return [];
  const tapes = new Map<string, { floats: number[]; normals: number[] }>();
  function read(arm: Arm): { y: Reading; displays: number[] } {
    const world = arm.world ?? w;
    const ms = [...ordinary.matches];
    ms[last] = { ...subject, ...arm.main };
    if (arm.opponent) {
      const occupant = ms.findIndex(m => m.wrestlers.includes(arm.opponent!));
      const old = ms[occupant]!;
      ms[occupant] = { ...old, wrestlers: [old.wrestlers[0], j], plannedWinner: old.plannedWinner === arm.opponent ? j : old.plannedWinner };
      ms[last] = { ...subject, wrestlers: [i, arm.opponent] };
    }
    if (arm.long) for (let k = 0; k < last; k++) {
      const m = ms[k]!;
      ms[k] = { id: m.id, wrestlers: m.wrestlers, plannedWinner: m.plannedWinner, finish: 'clean', minutes: 8 };
    }
    if (arm.slot !== undefined) [ms[last], ms[arm.slot]] = [ms[arm.slot]!, ms[last]!];
    const edited = { ...ordinary, matches: ms, segments: arm.segments ?? [], allocation: arm.allocation };
    const ratings: number[] = [];
    const hooks: SimHooks = {
      ...ai,
      ownerDecisions: () => ({ ...decisions, raises: [], ...arm.owner }),
      bookCards(x) {
        const auto = ai.bookCards({ ...x, view: arm.view ? arm.view(x.view) : arm.rebook ? x.view : seen.view });
        if (arm.rebook) return auto;
        return { ...proposal, [big ? 'big' : 'loop']: edited };
      },
      attendance(x) {
        return ai.attendance({ ...x, extraShows: arm.extraShows ?? x.extraShows, frozen: arm.tv ? { ...x.frozen, tv: arm.tv } : x.frozen });
      },
      resolveMatch(x) {
        const id = x.night.day + '/' + x.match.id;
        const draws = { floats: Array.from({ length: 12 }, () => x.aiRng.nextFloat()), normals: Array.from({ length: 3 }, () => x.rng.normal()) };
        if (!tapes.has(id)) tapes.set(id, draws);
        const tape = arm.rebook ? draws : tapes.get(id)!;
        const floats = [...tape.floats];
        if (arm.phase && x.match.id === main.id) {
          if (arm.phase === 'call' || arm.phase === 'sell') floats.fill(arm.phase === 'call' ? 0.999999999 : 0, 8);
          else floats.fill(arm.phase === 'compete' ? 0.999999999 : 0, 0, 6);
        }
        const rng = new ScriptedRng({ floats, normals: tape.normals });
        const frozen = arm.styles ? { ...x.frozen, ringStyles: { ...x.frozen.ringStyles, ...arm.styles } } : x.frozen;
        const forcedFinish = arm.phase === 'broken' && x.match.id === main.id ? { wrestlerId: j, cooperate: false } : x.forcedFinish;
        let out = ai.resolveMatch({ ...x, rng, aiRng: rng, frozen, forcedFinish });
        // Isolate the response to beating the forecast. Leave solo performances,
        // the finish, the booked minutes and every draw exactly as played.
        if (arm.ratingLift && x.match.id === main.id && out.starsRaw !== null && out.finish !== 'no_contest') {
          const starsRaw = Math.min(5, out.starsRaw + arm.ratingLift);
          out = { ...out, starsRaw, starsDisplay: starsDisplay(starsRaw) };
        }
        if (!rng.exhausted()) throw Error('match draw schedule changed');
        if (x.cardKind === card.kind && (arm.opener ? x.position === 'opener' : arm.rebook ? x.position === 'main' : x.match.id === main.id)) ratings.push(out.starsRaw!);
        return out;
      },
    };
    const { world: after, summary } = tick(world, { constants: c, hooks });
    const nights = summary.nights.filter(n => n.cardId === card.id || (arm.rebook && n.cardId === summary.cards.loop.id));
    if (!ratings.length || !nights.length) throw Error('missing main event');
    const rel = relation(after, arm.opponent ? pairKey(i, arm.opponent) : key)!, end = after.wrestlers[i]!, start = world.wrestlers[i]!;
    const opener = ordinary.matches[0]!;
    const measured = arm.opener ? relation(after, pairKey(...opener.wrestlers))! : rel;
    const y = {
      stars: mean(ratings), heat: multip(measured), displayedHeat: heatDisplay(multip(measured)), exponent: measured.heat!.exponent,
      crowd: mean(nights.map(n => n.attendance)), gate: mean(nights.map(n => n.gate)) / 100,
      otherSP: after.wrestlers[j]!.starPower - world.wrestlers[j]!.starPower,
      sp: end.starPower - start.starPower, buzz: mean(summary.towns.map(t => t.buzzAfter)),
      cash: (summary.closingCash - summary.openingCash) / 100, loyalty: end.promoterLoyalty - start.promoterLoyalty,
      physicality: end.grades.physicality.value - start.grades.physicality.value, storytelling: end.grades.storytelling.value - start.grades.storytelling.value,
      pay: (after.history.at(-1)!.pay[i] ?? 0) / 100,
      wear: end.longevity - start.longevity, persona: end.grades.persona.value - start.grades.persona.value,
      face: end.grades.face.value - start.grades.face.value, heel: end.grades.heel.value - start.grades.heel.value,
    };
    return { y, displays: ratings.map(starsDisplay) };
  }
  const base = read({});
  function compare(id: string, levels: [Level, Arm][]) {
    const [from, low] = levels[0]!;
    const before = Object.keys(low).length ? read(low) : base;
    for (const [level, arm] of levels.slice(1)) {
      const { y, displays } = read(arm);
      const diff = { ...y };
      for (const k of Object.keys(diff) as (keyof Reading)[]) diff[k] -= before.y[k];
      rows.push({ id, from: String(from), level: String(level), ...diff, absoluteStars: Math.abs(diff.stars),
        spChanged: Number(Math.abs(diff.sp) > 1e-9), otherChanged: Number(Math.abs(diff.otherSP) > 1e-9),
        changed: mean(displays.map((d, k) => Number(d !== before.displays[k]))) });
    }
  }
  function vary<T extends Level>(id: string, levels: readonly T[], edit: (v: T) => Arm) {
    compare(id, levels.map(v => [v, edit(v)]));
  }
  const worker = (id: string, patch: Partial<WrestlerState>): Arm => ({ world: { ...w, wrestlers: { ...w.wrestlers, [id]: { ...w.wrestlers[id]!, ...patch } } } });
  const promo = (patch: Partial<Promotion>): Arm => ({ world: { ...w, promotion: { ...p, ...patch } } });
  const pair = (patch: Partial<Relationship>): Arm => ({ world: { ...w, relationships: w.relationships.map(a => a.key === key ? { ...a, ...patch } : a) } });
  const towns = (patch: Partial<Town>): Arm => ({ world: { ...w, towns: w.towns.map(t => ({ ...t, ...patch })) } });
  const price = [50, 100, 150, 175, 200, 225, 250, 300, 400];
  if (big) {
    vary('o.saturdayPrice', price, v => ({ owner: { saturdayPrice: cents(v) } }));
    compare('b.stipulation', [['plain', {}], ['falls', { main: { stip: 'falls', falls: '2-1' } }], ['nodq', { main: { stip: 'nodq' } }], ['cage', { main: { stip: 'cage' } }]]);
    compare('o.stipLastRun', [['last week', { ...promo({ stipLastRun: { cage: w.week } }), main: { stip: 'cage' } }],
      ['fresh', { ...promo({ stipLastRun: {} }), main: { stip: 'cage' } }]]);
    if (main.title) compare('b.titleMatch', [['off', {}], ['on', { main: { title: true } }]]);
    if (main.blowoff) {
      compare('b.blowoff', [['off', {}], ['on', { main: { blowoff: true } }]]);
      if (main.title || !main.wrestlers.includes(p.title?.holder ?? '')) compare('b.llt', [['plain', { main: { blowoff: true, title: main.title } }], ['llt', { main: { blowoff: true, title: main.title, stip: 'llt' } }]]);
    }
    if (card.kind === 'tentpole') for (const dial of ['production', 'promotion'] as const) {
      vary(dial === 'production' ? 'o.eventProduction' : 'o.eventPromotion', [0, 5000, 20000], v =>
        promo({ eventBudget: { year: seen.result.summary.calendar.year, production: cents(0), promotion: cents(0), [dial]: cents(v * 100) } }));
    }
    return rows;
  }

  vary('n.stars', [0, 0.25, 0.5], ratingLift => ({ ratingLift }));
  const crowd = w.wrestlers[i]!.crowd ?? { run: 0, badLosses: 0, lastWeek: w.week, recent: [] };
  vary('w.mark', ['none', 'hot', 'cold'] as const, direction => {
    const { mark: _old, ...rest } = crowd;
    return worker(i, { crowd: direction === 'none' ? rest : { ...rest,
      mark: { first: w.week, week: w.week, count: 1, direction, reason: 'luck' } } });
  });
  vary('w.run', [0, -5, 5], run => worker(j, { crowd: {
    ...(w.wrestlers[j]!.crowd ?? { badLosses: 0, lastWeek: w.week, recent: [] }), run,
  } }));
  vary('w.badLosses', [0, 1, 3], badLosses => worker(j, { crowd: {
    ...(w.wrestlers[j]!.crowd ?? { run: 0, lastWeek: w.week, recent: [] }), badLosses,
  } }));
  const full = [0, 25, 50, 75, 100];
  const grade = (id: string, k: Grade, value: number) => {
    const g = w.wrestlers[id]!.grades;
    return worker(id, { grades: { ...g, [k]: { ...g[k], value } } });
  };
  for (const k of grades) {
    const active = k === 'face' || k === 'heel' ? main.wrestlers.find(id => w.wrestlers[id]!.alignment === k) : i;
    if (active) vary('w.' + k, full, v => grade(active, k, v));
    vary('estimate.' + k, [0, 100], value => ({ rebook: true, view: v => ({ ...v,
      roster: v.roster.map(a => a.id === i ? { ...a, est: { ...a.est, [k]: value } } : a) }) }));
    const x = w.wrestlers[i]!.grades[k];
    vary('floor.' + k, [0, 100], v => worker(i, { grades: { ...w.wrestlers[i]!.grades, [k]: { ...x, floor: v, ceiling: 100 } } }));
    vary('ceiling.' + k, [0, 100], v => worker(i, { grades: { ...w.wrestlers[i]!.grades, [k]: { ...x, floor: 0, ceiling: v } } }));
    if (k === 'face' || k === 'heel') continue;
    vary('short.' + k, [25, 50, 75], v => ({ ...grade(i, k, v), main: { minutes: 14 } }));
    for (const weaker of [true, false]) {
      const id = (w.wrestlers[i]!.grades[k].value <= w.wrestlers[j]!.grades[k].value) === weaker ? i : j;
      const g = w.wrestlers[id]!.grades[k].value;
      const gap = Math.abs(w.wrestlers[i]!.grades[k].value - w.wrestlers[j]!.grades[k].value);
      if (gap >= 10 && Math.min(w.wrestlers[i]!.grades[k].value, w.wrestlers[j]!.grades[k].value) >= 10)
        compare((weaker ? 'gapLower.' : 'gapUpper.') + k, [['actual', {}], ['minus10', grade(id, k, g - 10)]]);
      if (g >= 10) compare((weaker ? 'lower.' : 'upper.') + k, [['actual', {}], ['minus10', grade(id, k, g - 10)]]);
    }
  }
  const deal = w.wrestlers[i]!.deal;
  if (deal && deal.endsWeek > week) {
    vary('w.pay', [25, 100, 300], v => worker(i, { deal: { ...deal, guarantee: cents(v * 100) } }));
    vary('w.points', [1, 2, 4], points => worker(i, { deal: { ...deal, points } }));
  }
  const person = w.characters[i]!;
  for (const k of ['faceLean', 'heelLean'] as const) vary('w.' + k, [0, 1], v => ({ world: { ...w, characters: { ...w.characters, [i]: { ...person, [k]: v } } } }));
  const record = (finish: 'clean' | 'dq') => ({ week: w.week, winner: i, finish, big: false, minutes: 20, blowoff: false });
  vary('p.recent', ['clean', 'dq'] as const, finish => ({ ...pair({ meetings: [record(finish)] }), rebook: true }));
  const alternative = ordinary.matches[0]!.wrestlers[1];
  if (!proposal.premises?.length && !proposal.feuds?.declare?.length && !proposal.feuds?.drop?.length) {
    compare('b.pairing', [['original', {}], ['opener opponent', { opponent: alternative }]]);
  }
  compare('n.cooperation', [['first three phases together', { phase: 'cooperate' }], ['both compete', { phase: 'compete' }]]);
  compare('n.boothCall', [['sell all', { phase: 'sell' }], ['call all', { phase: 'call' }]]);
  compare('n.doubleCross', [['ordinary finish', { phase: 'cooperate' }], ['broken', { phase: 'broken' }]]);
  const first = ordinary.matches[0]!;
  const intro = { id: 'intro', wrestlerId: first.wrestlers[0] };
  compare('b.opener', [['loose', { opener: true, segments: [intro] }], ['before', { opener: true, segments: [{ ...intro, at: { before: first.id } }] }]]);

  for (const k of TRAIT_NAMES) vary('w.' + k, full, start => ({ world: { ...w, characters: { ...w.characters,
    [i]: { ...person, traits: { ...person.traits, [k]: { ...person.traits[k], start } } },
  } } }));
  vary('w.age', [18, 30, 45, 60], v => ({ world: { ...w, characters: { ...w.characters, [i]: { ...person, birthWeek: week - v * 52 } } } }));
  for (const k of ['doBusiness', 'promoterLoyalty', 'longevity', 'longevityStart', 'camera'] as const) vary('w.' + k, full, v => worker(i, { [k]: v }));
  vary('loser.doBusiness', full, v => worker(j, { doBusiness: v }));
  vary('w.refusalPrecedent', [0, 1, 3], v => worker(j, { refusalPrecedent: v }));
  vary('w.weeksUnbooked', [0, 8, 26], v => worker(i, { weeksUnbooked: v }));
  vary('w.weeksShort', [0, 8, 26], v => worker(i, { weeksShort: v }));
  vary('w.workload', [0, 12, 20], v => worker(i, { recentNights: [v / 4, v / 4, v / 4, v / 4] }));
  vary('w.careerMatches', [0, 500, 1500, 3000], v => worker(i, { careerMatches: v }));
  vary('w.starPower', [0, 100, 300, 600, 1000], v => worker(i, { starPower: v }));
  vary('opponent.SP', [0, 100, 300, 600, 1000], v => worker(j, { starPower: v }));
  vary('w.return', [6, 3, 0], ago => worker(i, { returnedWeek: week - ago }));
  vary('w.turnShare', [0, 1, 2, 3, 4], ago => worker(i, { turnedWeek: week - ago }));
  const side = w.wrestlers[j]!.alignment;
  compare('w.alignment', [['same', worker(i, { alignment: side })], ['opposite', worker(i, { alignment: side === 'face' ? 'heel' : 'face' })]]);
  compare('w.attraction', [['off', {}], ['on', worker(i, { attraction: { hook: 'Visitor', from: week, to: week + 6 } })]]);
  vary('w.ringStyle', RING_STYLES.toSorted((a, b) => Number(b === 'allRounder') - Number(a === 'allRounder')), v => ({ styles: { [i]: v } }));
  for (const [a, b] of [['brawler', 'technical'], ['technical', 'aerial'], ['power', 'aerial']] as const) {
    for (const minutes of [6, 10, 14, 20]) vary('fit.' + a + '+' + b + '.' + minutes, ['allRounder', a] as const,
      v => ({ styles: { [i]: v, [j]: b }, main: { minutes } }));
  }
  const g = work(w.wrestlers[i]!), o = work(w.wrestlers[j]!);
  vary('p.baseNoise', [-2, -1, 0, 1, 2], z => pair({ heat: { ...r.heat!, base: heatBase(g.storytelling, g.persona, o.storytelling, o.persona, z) } }));
  for (const k of ['storytelling', 'persona'] as const) vary('initial.' + k, full, v =>
    pair({ heat: { ...r.heat!, base: heatBase(k === 'storytelling' ? v : g.storytelling, k === 'persona' ? v : g.persona, o.storytelling, o.persona, 0) } }));
  const dir = i === r.a ? 'a' : 'b';
  vary('p.affinity', full, v => pair({ affinity: { ...r.affinity, [dir]: v } }));
  vary('p.coopMemory', [0, 0.5, 1], v => pair({ coopMemory: { ...r.coopMemory!, [dir]: v } }));
  vary('p.heatBase', [1.02, 1.1, 1.18, 1.25], base => pair({ heat: { ...r.heat!, base } }));
  vary('p.exponent', [0, 2, 4, 6, 8], exponent => pair({ heat: { ...r.heat!, exponent } }));
  vary('p.storyAngle', [0, 1, 8], v => pair({ storyAngleWeeksLeft: v }));
  vary('p.settled', [26, 13, 1], ago => pair({ settled: settlementOf(week - ago, 'clean', i, p.title!.holder)! }));
  if (r.program) {
    vary('p.programWeeks', [1, 9, 10, 12], weeks => pair({ program: { ...r.program!, weeks } }));
    vary('p.premise', ['none', 'size', 'lastWord', 'oldGuard'] as const, kind => pair({ program: { ...r.program!,
      premise: kind === 'none' ? undefined : { kind, fit: 'fair', favoured: i, streak: 0, routes: 0, stalls: 0 } } }));
  }
  const segment: SegmentBooking = { id: 'audit', wrestlerId: i, targetId: j, focus: 'match', tone: 'over' };
  const talk = (patch: Partial<SegmentBooking> = {}): Arm => ({ segments: [{ ...segment, ...patch }] });
  const memory = (count: number) => pair({ townBeats: count ? w.towns.map(t => ({ townId: t.id, week: w.week, winner: i, kind: 'escape', count })) : [] });
  vary('p.townBeats', [0, 1, 2, 3], memory);
  vary('p.townBeats+promo', [0, 1, 2, 3], n => ({ ...memory(n), ...talk() }));
  compare('b.segment', [['none', {}], ['match', talk()], ['self', talk({ focus: 'self' })], ['untargeted', talk({ targetId: undefined })]]);
  compare('b.speaker', [['winner', talk()], ['loser', talk({ wrestlerId: j, targetId: i })]]);
  vary('b.at', ['loose', 'before', 'after'] as const, v => talk({ at: v === 'before' ? { before: main.id } : v === 'after' ? { after: main.id } : undefined }));
  vary('b.tone', ['over', 'heat'] as const, tone => talk({ tone }));
  vary('b.toneAfterLoss', ['over', 'heat'] as const, tone => talk({ tone, wrestlerId: j, targetId: i, at: { after: main.id } }));
  vary('w.selfPromos', [0, 1, 3, 6], v => ({ ...worker(i, { selfPromos: v }), ...talk({ focus: 'self' }) }));
  vary('b.speakerTalk', full, v => ({ ...grade(i, 'storytelling', v), ...talk() }));
  vary('b.toneOnFace', ['over', 'heat'] as const, tone => ({ ...worker(i, { alignment: 'face' }), ...talk({ tone }) }));
  vary('b.toneOnHeel', ['over', 'heat'] as const, tone => ({ ...worker(i, { alignment: 'heel' }), ...talk({ tone }) }));
  compare('b.winner', [['first', {}], ['second', { main: { plannedWinner: j } }]]);
  vary('b.finish', ['clean', 'dirty', 'dq', 'draw'] as const, finish => ({ main: { finish } }));
  vary('b.minutes', [16, 1, 6, 10, 14, 20, 25, 30, 45, 60], minutes => ({ main: { minutes }, long: true }));
  compare('b.falls', [['plain', {}], ['2-1', { main: { stip: 'falls', falls: '2-1' } }], ['2-0', { main: { stip: 'falls', falls: '2-0' } }]]);
  if (last === 5) compare('b.position', [['main', {}], ...Array.from({ length: last }, (_, slot): [string, Arm] => [positionLabel(slot, last + 1), { slot }])]);
  const allocation = defaultAllocation(ordinary.matches.map((_, k) => positionLabel(k, last + 1)), c);
  for (const k of ['focus', 'production', 'hype']) vary('b.' + k, [0, 0.25, 0.5, 1], v => ({
    allocation: allocation.map((s, n) => ({ ...s, [k]: n === last ? v : (1 - v) / last })),
  }));

  vary('o.price', price, v => ({ owner: { ticketPrice: cents(v) } }));
  vary('o.prestige', [0, 100, 500, 1500, 3000], prestige => promo({ prestige }));
  vary('o.rosterPrecedent', [0, 1, 3], rosterPrecedent => promo({ rosterPrecedent }));
  vary('o.cash', [50000, 150000], cash => promo({ cash: cents(cash * 100) }));
  vary('o.titlePrestige', full, prestige => promo({ title: { ...p.title!, prestige } }));
  for (const dial of ['production', 'promotion'] as const) vary('o.' + dial + 'Dial', ['low', 'normal', 'high'], v => promo({ dials: { ...p.dials, [dial]: v } }));
  for (const k of ['smart', 'reputation', 'popularity'] as const) vary('t.' + k, full, v => towns({ [k]: v }));
  vary('t.population', [20000, 50000, 90000, 150000, 400000], population => towns({ population }));
  vary('t.capacity', [600, 1200, 1800, 2500, 4000], capacity => towns({ capacity }));
  vary('t.buzz', [-1, -0.1, 0, 0.1, 1], buzz => towns({ buzz }));
  vary('t.closerLift', [0, 0.02], closerLift => towns({ closerLift }));
  vary('t.extraShows', [0, 1], extraShows => ({ extraShows }));
  const all = (v: number) => Object.fromEntries(w.towns.map(t => [t.id, v]));
  const air = (patch: Partial<FrozenTv>): Arm => ({ tv: { reach: all(1), recognition: {}, aired: [], ...patch } });
  vary('w.recognition', [0, 0.5, 1], v => air({ recognition: { [i]: all(v) } }));
  vary('t.exposure', [0, 0.5, 1], v => air({ recognition: { [i]: all(0.5) }, exposure: all(v), meanRecognition: all(0.1) }));
  const broadcast = { age: 1, pair: main.wrestlers, finish: 'clean' as const, interview: null, talk: 0 };
  vary('b.broadcast', ['none', 'clean', 'dirty', 'dq', 'draw'] as const, finish => air({ aired: finish === 'none' ? [] : [{ ...broadcast, finish }] }));
  vary('w.presence', [0, 50, 100], v => air({ aired: [{ ...broadcast, pairM: 0.5 + v / 100 }] }));
  vary('o.station', [0, 0.5, 1], v => air({ reach: all(v), aired: [broadcast] }));
  for (const [role, staff] of Object.entries(p.staff)) {
    for (const k of Object.keys(staff.grades)) {
      const name = k === 'promoterLoyalty' ? 'announcerLoyalty' : k === 'talentEvaluation' && role === 'owner' ? 'ownerEvaluation' : k;
      vary('s.' + name, [0, 50, 100], v => ({
        ...promo({ staff: { ...p.staff, [role]: { ...staff, grades: { ...staff.grades, [k]: v } } } }),
        rebook: role === 'booker' && (k === 'talentEvaluation' || k === 'crowdReading'),
      }));
    }
  }
  vary('s.archetype', ['old_schooler', 'money_man', 'showman', 'expansionist'] as const,
    archetype => promo({ staff: { ...p.staff, owner: { ...p.staff.owner, archetype } } }));
  vary('o.style', ['balanced', 'ring', 'feud', 'attraction'] as const, featureStyle => ({ ...promo({ featureStyle }), rebook: true }));
  vary('o.rosterStyle', ['mixed', 'veteran', 'develop'] as const, rosterStyle => ({ ...promo({ rosterStyle }), rebook: true }));
  return rows;
}

const dir = 'design/engine-audit/';
type Cell = Level | null;
function csv(file: string, rows: Record<string, Cell>[]) {
  const keys = Object.keys(rows[0]!);
  const field = (v: Cell | undefined) => {
    if (v === null || v === undefined) return '';
    if (typeof v === 'number') {
      if (!Number.isFinite(v)) throw Error('non-finite statistic in ' + file);
      return String(Number(v.toFixed(6)));
    }
    return /[",\n]/.test(v) ? '"' + v.replaceAll('"', '""') + '"' : v;
  };
  writeFileSync(dir + file + '.csv', [keys.join(','), ...rows.map(r => keys.map(k => field(r[k])).join(',')), ''].join('\n'));
}

function report(diffs: Difference[], samples: Sample[]) {
  const groups = new Map<string, Difference[]>();
  for (const row of diffs) {
    const key = JSON.stringify([row.id, row.from, row.level]);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(row);
  }
  csv('sweeps', [...groups.values()].map(g => {
    const { id, from, level, ...y } = g[0]!;
    const values = Object.keys(y) as (keyof typeof y)[];
    return { id, from, level, n: g.length, ...Object.fromEntries(values.map(k => [k, mean(g.map(d => d[k]))])) };
  }));
  const houses = samples.filter(s => s.x['b.position'] === 'main');
  const pairs = samples.filter(s => s.lastPair), workers = samples.filter(s => s.lastWorker);
  const sets = { stars: samples, heat: pairs, exponent: pairs, crowd: houses, gate: houses, sp: workers };
  const outcomes = Object.keys(sets) as (keyof Measures)[];
  const means = new Map<Level, { crowd: number; gate: number }>();
  for (const population of new Set(houses.map(h => h.x['t.population']!))) {
    const ns = houses.filter(h => h.x['t.population'] === population);
    means.set(population, { crowd: mean(ns.map(h => h.y.crowd)), gate: mean(ns.map(h => h.y.gate)) });
  }
  const ids = new Set([...Object.keys(VARIABLES), ...Object.keys(samples[0]!.x)]);
  csv('spread', [...ids].map(id => {
    const row: Record<string, Cell> = { id };
    const xs = samples.map(s => s.x[id]).filter(v => v !== undefined);
    if (xs.length && xs.length !== samples.length) throw Error('missing input for ' + id);
    const unique = new Set(xs);
    row.values = unique.size;
    if (xs.length && xs.every(v => typeof v === 'number')) {
      const sorted = [...xs].sort((a, b) => a - b);
      row.min = sorted[0]!;
      row.p10 = sorted[Math.floor(xs.length / 10)]!;
      row.median = sorted[Math.floor(xs.length / 2)]!;
      row.p90 = sorted[Math.floor(xs.length * 0.9)]!;
      row.max = sorted.at(-1)!;
    }
    for (const k of outcomes) {
      const g = sets[k];
      const ratio = xs.length ? share(g.map(s => s.x[id]!), g.map(s => s.y[k])) : null;
      row[k] = ratio === null ? null : ratio * 100;
    }
    for (const k of ['crowd', 'gate'] as const) {
      const ratio = xs.length ? share(houses.map(h => h.x[id]!), houses.map(h => h.y[k] - means.get(h.x['t.population']!)![k])) : null;
      row[k + 'MinusTownMean'] = ratio === null ? null : ratio * 100;
    }
    return row;
  }));
  csv('outcomes', outcomes.map(k => {
    const y = sets[k].map(s => s.y[k]), m = mean(y);
    return { outcome: k, n: y.length, mean: m, sd: Math.sqrt(mean(y.map(v => (v - m) ** 2))) };
  }));
  const cuts: [string, Sample[]][] = [['all', samples], ['fit', samples.filter(s => s.x['p.fit'] !== 'none')], ['landed', samples.filter(s => s.x['p.fitLanded'] === 'yes')]];
  for (const id of ['p.styles', 'b.position', 'b.finish', 'b.cardKind', 'b.stipulation', 'p.programWeeks', 't.population']) {
    for (const v of new Set(samples.map(s => s.x[id]))) cuts.push([id + '=' + v, samples.filter(s => s.x[id] === v)]);
  }
  csv('cuts', cuts.map(([cut, g]) => ({
    cut, n: g.length, stars: mean(g.map(s => s.y.stars)), landed: g.filter(s => s.x['p.fitLanded'] === 'yes').length,
    gain: mean(g.map(s => s.y.stars - s.noFit)), changed: g.filter(s => starsDisplay(s.y.stars) !== starsDisplay(s.noFit)).length,
    heat: mean(g.map(s => s.y.heat)), exponentDelta: mean(g.map(s => s.y.exponent)),
  })));
}

function main() {
  const samples: Sample[] = [], diffs: Difference[] = [];
  const seasons: Features[] = [];
  const runs: ReturnType<typeof measureSeed>[] = [];
  const openingSkills: number[] = [], openingBases: number[] = [];
  for (let seed = 1; seed <= 12; seed++) {
    let w = sandbox(seed);
    const openingPairs = w.relationships.filter(r => r.heat);
    const bases = openingPairs.map(r => r.heat!.base);
    const skills = openingPairs.map(r => mean([r.a, r.b].flatMap(id => {
      const g = w.wrestlers[id]!.grades;
      return [g.storytelling.value, g.persona.value];
    })));
    openingSkills.push(...skills);
    openingBases.push(...bases);
    const counts = { shows: 0, matches: 0, heatWeeks: 0, charged: 0, cost: 0, injuries: 0, refusals: 0, broken: 0, stories: 0, repeats: 0, booked: 0, full: 0 };
    let previous = new Set<string>();
    const weeks: number[] = [];
    while (w.week < 104 && w.status === 'running') {
      const seen = observe(w);
      collect(w, seen, samples);
      const { world, summary, events } = seen.result;
      const loop = summary.cards.loop.matches.map(m => pairKey(...m.wrestlers));
      counts.booked += loop.length;
      counts.repeats += loop.filter(k => previous.has(k)).length;
      previous = new Set(loop);
      counts.shows += summary.nights.length;
      counts.matches += seen.matches.length;
      counts.full += summary.nights.filter(n => n.attendance === w.towns.find(t => t.id === n.townId)?.capacity).length;
      for (const e of events) {
        if (e.type === 'heat') {
          counts.heatWeeks++;
          if (e.payload.townCost) { counts.charged++; counts.cost += Number(e.payload.townCost); }
        }
        if (e.type === 'refusal') counts.refusals++;
        if (e.type === 'injury') counts.injuries++;
        if (e.type === 'blown_finish') counts.broken++;
      }
      counts.stories += seen.matches.filter(({ ctx }) => ctx.frozen.relationships.get(pairKey(...ctx.match.wrestlers))?.storyAngle).length;
      if ([6, 19, 36, 51, 63, 84].includes(world.week) || (world.week <= 52 && seen.proposal.big?.matches.at(-1)?.blowoff)) {
        const rows = sweep(w, seen);
        if (rows.length) weeks.push(world.week);
        diffs.push(...rows);
      }
      w = world;
    }
    // Independently run the shipped harness with its unwrapped walk hooks.
    const run = measureSeed(seed, true, c, 2);
    if (w.starPowerRules !== 'walk-v1' || run.weeks !== w.week || run.matches !== counts.matches
      || run.shows !== counts.shows || run.cash !== w.promotion!.cash / 100) throw Error('sameness mismatch on seed ' + seed);
    runs.push(run);
    seasons.push({ seed, weeks: w.week, folded: flag(w.status === 'folded'), ...counts, openingPairs: bases.length,
      skillBasePct: 100 * share(skills, bases)!, sweeps: weeks.join(' ') });
    console.log('seed', seed, 'weeks', w.week, 'comparisons so far', diffs.length);
  }
  mkdirSync(dir, { recursive: true });
  csv('seasons', seasons);
  const walk = samenessReport(runs);
  csv('walk', [{ rules: 'walk-v1', engine: ENGINE_VERSION, seeds: runs.length, years: walk.years, matches: walk.matches,
    breaks: walk.breaks, fades: walk.fades, held: walk.held, rho: walk.rho, hot: walk.hot, cold: walk.cold,
    ...Object.fromEntries(Object.entries(walk.rankSources).map(([k, v]) => ['rank_' + k, v])),
    ...Object.fromEntries(Object.entries(walk.sources).map(([k, v]) => ['points_' + k, v])),
  }]);
  const mx = mean(openingSkills), my = mean(openingBases);
  const vx = mean(openingSkills.map(v => (v - mx) ** 2)), vy = mean(openingBases.map(v => (v - my) ** 2));
  const cov = mean(openingSkills.map((v, k) => (v - mx) * (openingBases[k]! - my)));
  csv('opening', [{ n: openingSkills.length, meanGrade: mx, sdGrade: Math.sqrt(vx), meanBase: my, sdBase: Math.sqrt(vy),
    gradeOnlySD: Math.sqrt(vx) * 0.23 * 0.6 / 100, linearPct: 100 * cov ** 2 / (vx * vy), groupedPct: 100 * share(openingSkills, openingBases)! }]);
  probes();
  report(diffs, samples);
  console.log(ENGINE_VERSION, hash, samples.length, 'observations');
}

// Hold grades, styles, the result and the larger worker's reputation fixed.
// Only the Size pitch reads the intervening change in billed pounds.
export function sizeOpening(face: number, heel: number, women = false) {
  const common = { est: { physicality: 50, storytelling: 50 }, careerMatches: 50, women };
  const { kind, favoured, fit } = readPremise('size',
    { ...common, id: 'A', weightLb: face, alignment: 'face', starPower: 200 },
    { ...common, id: 'B', weightLb: heel, alignment: 'heel', starPower: 400 });
  const h = heatWeek({ heat: { base: 1.1, exponent: 0 }, program: null, storyAngleWeeksLeft: 0 }, 1,
    { matches: [{ stars: 3, finish: 'dirty', winner: 'B', blowoff: false, townId: 'T-A' }], segment: false },
    { framing: 50, longTermPlanning: 50 }, c, { kind, favoured, fit, streak: 0, routes: 0, stalls: 0 });
  return { face, heel, women: flag(women), fit, exponent: h.heat.exponent, heat: heatValue(1.1, h.heat.exponent) };
}

// Off-card paths. Set the new hire's independent draws to their median so
// a core trait is measured before, as well as after, grades are written.
function probes() {
  const w = sandbox(1);
  const ch = w.characters[w.promotion!.roster[0]!]!;
  const rows: Features[] = [];
  for (const key of [...TRAIT_NAMES, 'faceLean', 'heelLean'] as const) {
    for (const field of key === 'faceLean' || key === 'heelLean' ? ['lean'] : ['floor', 'start', 'ceiling']) {
      for (const level of [0, 50, 100]) {
        const input = key === 'faceLean' || key === 'heelLean'
          ? { ...ch, [key]: level / 100 }
          : { ...ch, traits: { ...ch.traits, [key]: { ...ch.traits[key], [field]: level } } };
        const d = deriveWrestler(input, 25, false, new ScriptedRng({ normals: Array(13).fill(0) }));
        const result: Features = { key, field, level, longevity: d.longevity, loyalty: d.promoterLoyalty, business: d.doBusiness };
        for (const k of grades) {
          result[k] = d.grades[k].value;
          result[k + 'Ceiling'] = d.grades[k].ceiling;
        }
        result.base = heatBase(d.grades.storytelling.value, d.grades.persona.value, 50, 50, 0);
        rows.push(result);
      }
    }
  }
  csv('entry', rows);
  const risks: Features[] = [];
  for (const level of [0, 25, 50, 75, 100]) {
    const odds = (patch: Partial<Parameters<typeof refusalLogit>[0]>) => 1 / (1 + Math.exp(-refusalLogit({
      ego: 50, doBusiness: 70, promoterLoyalty: 50, stakes: 1, biggerStar: false, precedent: 0, ...patch,
    }, c)));
    const leave = (longUnbooked: boolean) => departureProbability({ promoterLoyalty: level, longUnbooked, bottomQuartilePay: false }, c);
    risks.push({ level, injuryRested: injuryChance(0, level, c), injuryBusy: injuryChance(20, level, c),
      refusalDB: odds({ doBusiness: level }), refusalEgo: odds({ ego: level }), refusalLoyalty: odds({ promoterLoyalty: level }),
      exit: leave(false), exitUnbooked: leave(true) });
  }
  csv('risks', risks);
  const builds: Features[] = [];
  for (const exponent of [0, 2, 4, 6]) for (const finish of ['clean', 'dirty', 'dq', 'draw'] as const) {
    for (const stars of [2, 3, 3.25, 4, 5]) {
      const h = heatWeek({ heat: { base: 1.1, exponent }, program: { startWeek: 1, weeks: 4 }, storyAngleWeeksLeft: 0 }, 5,
        { matches: [{ stars, finish, blowoff: false, townId: 'T-A' }], segment: false }, { framing: 50, longTermPlanning: 50 }, c);
      builds.push({ exponent, finish, stars, chapter: h.chapter!, reset: h.reset, after: h.heat.exponent, multiplier: heatValue(1.1, h.heat.exponent) });
    }
  }
  csv('build', builds);
  csv('size', [
    ...[170, 199, 200].map(lb => sizeOpening(lb, 200)),
    ...[200, 239, 240, 284, 285, 400, 460].map(lb => sizeOpening(200, lb)),
    ...[115, 150, 189, 190].map(lb => sizeOpening(Math.min(lb, 150), Math.max(lb, 150), true)),
  ]);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
