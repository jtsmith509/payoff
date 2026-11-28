import type { Constants } from '@payoff/constants';
import { BAND_EDGES } from '../core/grades';
import { cents, type Cents } from '../core/money';
import { assertFinite, clamp } from '../core/numeric';
import { openStreams, snapshotStreams } from '../core/rng';
import { showRevenue, payoffDialForArchetype, payoffPool, splitPayoffs, rent, travel, production, retainer, staffSalaries, promotionSpend, overhead, isValidPrice } from '../econ/settlement';
import type { Card, MatchBooking, MatchOutcome, PhaseChoices, Promotion, Relationship, Weekday, WrestlerState } from '../model/types';
import { affinityMatchDelta, coopPrivate, heatValue, heatWeek, pairKey, affinityDrift, type PairWeek, type PairWeekMatch } from '../rel/relationships';
import { byKey, employees, ensureRelationships, freezeRelationship } from '../rel/employment';
import type { World } from '../model/world';
import { calendarWeek, weekNights, type CalendarWeek, type NightPlan } from './calendar';
import { checkCard, positionLabel, positionWeight, refusalStakes, significantMatches, substitutionTiers, type PositionLabel, type SubCandidate } from './card';
import type { EventType, LedgerAccount, LedgerEntry, SimEvent } from './events';
import type { BookerView, FrozenWeek, SimHooks } from './hooks';

/**
 * The weekly tick (brief §3a, with overrides O1–O6). Pure: the input world is
 * never mutated, and the same world and context always give the same result.
 *
 * Order within a week:
 *  start   retirements from last week → booker builds cards → refusal checks → cards lock → freeze inputs
 *  nights  substitutions for unavailable wrestlers → attendance → matches in card order
 *          (each followed by its injury roll, charged at once, O3) → nightly settlement
 *  end     weekly settlement → fold check → weekly drift
 * Heat, Star Power, development, buzz, popularity and Prestige join the end of
 * the week in steps 4, 6 and 7; owner decisions, talent flow and recovery in 8–10.
 */

export interface TickContext {
  readonly constants: Constants;
  readonly hooks: SimHooks;
}

export interface NightSummary {
  readonly day: Weekday;
  readonly townId: string;
  readonly cardId: string;
  readonly matches: number;
  readonly emergency: boolean;
  readonly attendance: number;
  readonly gate: Cents;
  readonly concessions: Cents;
  readonly payoffPool: Cents;
  readonly rent: Cents;
  readonly travel: Cents;
  readonly production: Cents;
  readonly net: Cents;
}

export interface WeekSummary {
  readonly calendar: CalendarWeek;
  readonly nights: readonly NightSummary[];
  /** Nights worked this week, per wrestler who worked. */
  readonly appearances: Readonly<Record<string, number>>;
  /** Longevity lost to injuries this week and the separate end-of-week drift, per roster wrestler. */
  readonly longevity: Readonly<Record<string, { readonly injury: number; readonly drift: number }>>;
  readonly openingCash: Cents;
  readonly closingCash: Cents;
  readonly folded: boolean;
}

export interface TickResult {
  readonly world: World;
  readonly events: readonly SimEvent[];
  readonly ledger: readonly LedgerEntry[];
  readonly summary: WeekSummary;
}

type MutableWrestler = { -readonly [K in keyof WrestlerState]: WrestlerState[K] };

const RETIREMENT_THRESHOLD = BAND_EDGES[1]!; // F− edge, 100/15 (O11)

function byId(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function deepFreeze<T>(o: T): T {
  if (o && typeof o === 'object' && !Object.isFrozen(o)) {
    Object.freeze(o);
    for (const v of Object.values(o as Record<string, unknown>)) deepFreeze(v);
  }
  return o;
}

export function tick(world: World, ctx: TickContext): TickResult {
  if (world.status !== 'running') throw new Error(`tick: the promotion has ${world.status}; the run is over`);
  const promo0 = world.promotion;
  if (!promo0) throw new Error('tick: world has no promotion');
  const c = ctx.constants;
  const hooks = ctx.hooks;
  if (!isValidPrice(promo0.ticketPrice, c)) throw new Error(`tick: illegal ticket price ${promo0.ticketPrice}¢`);

  const cal = calendarWeek(world.week + 1);
  const rng = openStreams(world.rng);

  // ---- working copy (the input world is never touched) ----------------------
  const wrestlers: Record<string, MutableWrestler> = {};
  for (const id of Object.keys(world.wrestlers).sort()) wrestlers[id] = { ...world.wrestlers[id]! };
  let roster = [...promo0.roster].sort(byId);
  let rels: Relationship[] = [...world.relationships]; // key-ordered
  let cash: number = promo0.cash;
  const openingCash = promo0.cash;
  let eventSeq = world.nextEventSeq;
  let ledgerSeq = world.nextLedgerSeq;
  const events: SimEvent[] = [];
  const ledger: LedgerEntry[] = [];

  const emit = (type: EventType, day: Weekday | null, participants: readonly string[], payload: Record<string, unknown>): void => {
    events.push({ id: `E${eventSeq++}`, week: cal.week, day, type, participants: [...participants].sort(byId), payload });
  };
  const post = (account: LedgerAccount, amount: Cents, day: Weekday | null, townId: string | null, party: string | null = null): void => {
    ledger.push({ seq: ledgerSeq++, week: cal.week, day, townId, account, amount, party });
    cash += amount;
    if (!Number.isSafeInteger(cash)) throw new Error('tick: cash left the safe-integer range');
  };
  const w = (id: string): MutableWrestler => {
    const x = wrestlers[id];
    if (!x) throw new Error(`tick: unknown wrestler ${id}`);
    return x;
  };

  // ---- start of week ---------------------------------------------------------
  emit('week_start', null, [], { calendar: cal });
  for (const id of roster) {
    const x = w(id);
    if (x.pendingRetirement) {
      x.status = 'retired';
      x.pendingRetirement = false;
      emit('retirement', null, [id], { longevity: x.longevity });
    }
  }
  roster = roster.filter((id) => w(id).status !== 'retired');
  // (Talent arrivals: step 10. Owner decisions: step 8.)
  const staffIds = employees({ roster, staff: promo0.staff });
  const employed = new Set(staffIds);
  // New pairs can only involve people not employed last week (a full pass if the world has none yet).
  const lastWeek = new Set(employees(promo0));
  const newcomers = world.relationships.length === 0 ? undefined : new Set(staffIds.filter((id) => !lastWeek.has(id)));
  if (!newcomers || newcomers.size > 0) {
    const map = new Map(rels.map((r) => [r.key, r] as const));
    ensureRelationships(map, staffIds, world.characters, wrestlers, cal.week, rng.relationship, newcomers);
    rels = [...map.values()].sort(byKey);
  }
  const relIndex = new Map<string, number>();
  rels.forEach((r, i) => relIndex.set(r.key, i));
  const active: number[] = []; // indices of relationships between current employees
  rels.forEach((r, i) => { if (employed.has(r.a) && employed.has(r.b)) active.push(i); });

  const view: BookerView = deepFreeze({
    calendar: cal,
    roster: roster.filter((id) => w(id).status === 'active').map((id) => ({ id, name: w(id).name, alignment: w(id).alignment, starPower: w(id).starPower })),
  });
  const cards = hooks.bookCards({ calendar: cal, view, rng: rng.ai });
  validateCards(cards.loop, cards.big, cal, roster, wrestlers, c);

  for (const card of [cards.loop, cards.big].filter((x): x is Card => x !== undefined)) {
    for (const { match, setting } of significantMatches(card.kind, card.matches)) {
      const loser = match.wrestlers[0] === match.plannedWinner ? match.wrestlers[1] : match.wrestlers[0];
      const stakes = refusalStakes(setting, match.finish);
      const r = hooks.refusalCheck({ wrestlerId: loser, match, card, stakes, rng: rng.refusal });
      emit('refusal_check', null, [loser, match.plannedWinner], { matchId: match.id, cardId: card.id, loser, stakes, refused: r.refused });
      if (r.refused) throw new Error('tick: refusals and owner responses arrive in build step 9');
    }
  }
  emit('cards_locked', null, [], { loop: cards.loop.id, big: cards.big?.id ?? null });

  const frozen: FrozenWeek = deepFreeze({
    calendar: cal,
    wrestlers: Object.fromEntries(roster.map((id) => [id, { alignment: w(id).alignment, starPower: w(id).starPower }])),
    towns: world.towns.map((t) => ({ ...t })),
    ticketPrice: promo0.ticketPrice,
    dials: { ...promo0.dials },
    relationships: new Map(
      active.map((i) => {
        const r = rels[i]!; // frozen: its affinity and memory objects can be shared, not copied
        return [r.key, Object.freeze({ a: r.a, b: r.b, heat: r.heat ? heatValue(r.heat.base, r.heat.exponent) : null, affinity: r.affinity, coopMemory: r.coopMemory })] as const;
      }),
    ),
  });

  // ---- show nights -----------------------------------------------------------
  const outForWeek = new Set<string>();
  const subs = new Map<string, Map<string, string>>(); // matchId → (out → in), kept for the rest of the week
  const dropped = new Set<string>();
  const shortageLogged = new Set<string>();
  const appearances: Record<string, number> = {};
  const injuryLoss: Record<string, number> = {};
  const nights: NightSummary[] = [];
  const pairWeeks = new Map<string, { matches: PairWeekMatch[]; segment: boolean }>();
  const matchChoices: Array<{ i: string; j: string; ci: PhaseChoices; cj: PhaseChoices }> = [];
  const rosterSet = new Set(roster);
  const available = (id: string): boolean => rosterSet.has(id) && w(id).status === 'active' && !outForWeek.has(id);
  const payoffDial = payoffDialForArchetype(promo0.staff.owner.archetype);

  for (const night of weekNights(cal)) {
    const town = world.towns[night.townIndex];
    if (!town) throw new Error(`tick: no town at loop position ${night.townIndex}`);
    const locked = night.card === 'loop' ? cards.loop : cards.big!;
    const card = effectiveCard(locked, night);
    const emergency = card.length < c.MIN_CARD_MATCHES;
    if (emergency && !shortageLogged.has(locked.id)) {
      shortageLogged.add(locked.id);
      emit('roster_shortage', night.day, [], { cardId: locked.id, matches: card.length, minimum: c.MIN_CARD_MATCHES });
    }

    const attendance = hooks.attendance({ night, town, card, frozen, rng: rng.draw });
    if (!Number.isSafeInteger(attendance) || attendance < 0 || attendance > town.capacity) {
      throw new Error(`tick: attendance ${attendance} in ${town.id} must be an integer in [0, ${town.capacity}]`);
    }
    emit('show', night.day, [], { townId: town.id, cardId: locked.id, kind: night.cardKind, attendance, matches: card.length, emergency });

    const recipients: Array<{ id: string; wPos: number; starPower: number }> = [];
    card.forEach((m, i) => {
      const label: PositionLabel = positionLabel(i, card.length);
      const outcome = hooks.resolveMatch({ match: m, night, frozen, rng: rng.match });
      validateOutcome(m, outcome);
      emit('match_result', night.day, m.wrestlers, { matchId: m.id, townId: town.id, position: label, winnerId: outcome.winnerId, finish: outcome.finish, minutes: outcome.minutes, starsRaw: outcome.starsRaw });
      const key = pairKey(m.wrestlers[0], m.wrestlers[1]);
      if (!pairWeeks.has(key)) pairWeeks.set(key, { matches: [], segment: false });
      pairWeeks.get(key)!.matches.push({ stars: outcome.starsRaw, finish: outcome.finish, blowoff: m.blowoff === true, townId: town.id });
      if (outcome.choices) {
        const [i, j] = m.wrestlers;
        const ci = outcome.choices[i], cj = outcome.choices[j];
        if (!ci || !cj) throw new Error(`tick: ${m.id}: choices must cover both wrestlers`);
        matchChoices.push({ i, j, ci, cj });
      }
      for (const id of m.wrestlers) {
        appearances[id] = (appearances[id] ?? 0) + 1;
        const x = w(id);
        x.careerMatches += 1;
        x.lifetimeAppearances += 1;
        recipients.push({ id, wPos: positionWeight(label, c), starPower: frozen.wrestlers[id]?.starPower ?? x.starPower });
      }
      for (const inj of hooks.rollInjuries({ match: m, outcome, night, frozen, rng: rng.longevity })) {
        if (!m.wrestlers.includes(inj.wrestlerId)) throw new Error(`tick: injury to ${inj.wrestlerId}, who was not in ${m.id}`);
        if (!(assertFinite(inj.drop, 'injury drop') > 0)) throw new Error(`tick: injury drop must be positive, got ${inj.drop}`);
        const x = w(inj.wrestlerId);
        const before = x.longevity;
        x.longevity = Math.max(0, before - inj.drop); // charged now, once (O3)
        const lost = before - x.longevity;
        injuryLoss[x.id] = (injuryLoss[x.id] ?? 0) + lost;
        const unavailable = inj.drop >= c.INJURY_UNAVAILABLE_THRESHOLD;
        if (unavailable) outForWeek.add(x.id);
        if (x.longevity < RETIREMENT_THRESHOLD) x.pendingRetirement = true;
        emit('injury', night.day, [x.id], { matchId: m.id, drop: inj.drop, longevityBefore: before, longevityAfter: x.longevity, unavailableRestOfWeek: unavailable, retiresNextWeek: x.pendingRetirement });
      }
    });
    // (Double-cross recovery decisions, right after the night: step 9, O5.)

    // nightly settlement
    const rev = showRevenue({ attendance, ticketPrice: promo0.ticketPrice }, c);
    post('gate', rev.gate, night.day, town.id);
    post('concessions', rev.concessions, night.day, town.id);
    const pool = payoffPool(rev.gate, payoffDial, c);
    for (const p of splitPayoffs(pool, recipients)) post('payoff', cents(-p.amount), night.day, town.id, p.id);
    const rentC = rent(rev.gate, c);
    const travelC = travel(recipients.length + 2, promo0.staff.owner.grades.financialMgmt, c);
    const prodC = production(promo0.dials.production, c);
    post('rent', cents(-rentC), night.day, town.id);
    post('travel', cents(-travelC), night.day, town.id);
    post('production', cents(-prodC), night.day, town.id);
    const net = cents(rev.gate + rev.concessions - pool - rentC - travelC - prodC);
    emit('night_settled', night.day, [], { townId: town.id, gate: rev.gate, concessions: rev.concessions, payoffPool: pool, rent: rentC, travel: travelC, production: prodC, net });
    nights.push({ day: night.day, townId: town.id, cardId: locked.id, matches: card.length, emergency, attendance, gate: rev.gate, concessions: rev.concessions, payoffPool: pool, rent: rentC, travel: travelC, production: prodC, net });
  }

  // ---- end of week -----------------------------------------------------------
  // Heat: one update per pair (spec §3.2; brief §3a). Pairs of current employees only.
  const staffForHeat = { longTermPlanning: promo0.staff.booker.grades.longTermPlanning, framing: promo0.staff.announcer.grades.framing };
  for (const idx of active) {
    const r = rels[idx]!;
    if (!r.heat) continue;
    const k = r.key;
    const record: PairWeek | null = pairWeeks.get(k) ?? null;
    const h = heatWeek(r, cal.week, record, staffForHeat, c);
    const pair = [r.a, r.b];
    if (h.programStarted) emit('program_start', null, pair, { key: k });
    if (record) emit('heat', null, pair, { key: k, exponentBefore: h.before, exponentAfter: h.heat.exponent, chapter: h.chapter, reset: h.reset, stale: h.stale, rated: h.rated, programWeeks: h.program?.weeks ?? null });
    if (h.programEnded === 'blowoff') emit('blowoff', null, pair, { key: k, exponentBefore: h.before, exponentAfter: h.heat.exponent, reset: h.reset });
    if (h.programEnded === 'apart') emit('program_end', null, pair, { key: k, reason: 'apart', weeks: r.program?.weeks ?? 0 });
    rels[idx] = { ...r, heat: h.heat, program: h.program, lastWorkedWeek: record ? cal.week : r.lastWorkedWeek };
  }
  // (Star Power, development, payoffs: step 7.)
  // Affinity (spec §3.3) and private cooperation memory (spec §3.4), in match order.
  for (const { i, j, ci, cj } of matchChoices) {
    const k = pairKey(i, j);
    const idx = relIndex.get(k);
    if (idx === undefined) throw new Error(`tick: no relationship for ${k}`);
    const r = rels[idx]!;
    if (!r.coopMemory) throw new Error(`tick: ${k} has no cooperation memory`);
    // Orient the choices to the record's fixed fields: a = lower ID.
    const [ca, cb] = i === r.a ? [ci, cj] : [cj, ci];
    rels[idx] = {
      ...r,
      affinity: { a: clamp(r.affinity.a + affinityMatchDelta(ca, cb), 0, 100), b: clamp(r.affinity.b + affinityMatchDelta(cb, ca), 0, 100) },
      coopMemory: { a: 0.9 * r.coopMemory.a + 0.1 * coopPrivate(cb), b: 0.9 * r.coopMemory.b + 0.1 * coopPrivate(ca) },
    };
  }
  // (Do Business, estimates, buzz, popularity and Prestige: steps 6, 7, 8.)
  const retainerC = retainer(promo0.staff.owner.grades.negotiation, c);
  for (const id of roster) if (w(id).status !== 'suspended') post('retainer', cents(-retainerC), null, null, id);
  const staff = staffSalaries(c);
  post('staff_booker', cents(-staff.booker), null, null, promo0.staff.booker.id);
  post('staff_announcer', cents(-staff.announcer), null, null, promo0.staff.announcer.id);
  post('promotion', cents(-promotionSpend(promo0.dials.promotion, c)), null, null);
  post('overhead', cents(-overhead(promo0.staff.owner.grades.financialMgmt, c)), null, null);
  emit('week_settled', null, [], { openingCash, closingCash: cash });

  const folded = cash < 0;
  const drift: Record<string, number> = {};
  if (folded) {
    emit('fold', null, [promo0.staff.owner.id], {
      cash,
      settlement: { week: cal.week, openingCash, closingCash: cash, roster: [...roster], entries: ledger.length },
    });
  } else {
    for (const id of roster) {
      const x = w(id);
      const d = assertFinite(hooks.weeklyLongevityDrift({ wrestler: { ...x }, nightsWorked: appearances[id] ?? 0, rng: rng.longevity }), 'longevity drift');
      const before = x.longevity;
      x.longevity = clamp(before + d, 0, 100);
      drift[id] = x.longevity - before;
      if (x.longevity < RETIREMENT_THRESHOLD) x.pendingRetirement = true;
    }
    // Affinity drift and reversion (spec §3.3), both directions, current employees only.
    for (const idx of active) {
      const r = rels[idx]!;
      const aa = affinityDrift(r.affinity.a, rng.relationship.normal());
      const ab = affinityDrift(r.affinity.b, rng.relationship.normal());
      rels[idx] = { ...r, affinity: { a: aa, b: ab }, storyAngleWeeksLeft: Math.max(0, r.storyAngleWeeksLeft - 1) };
    }
    // (Promoter Loyalty, precedent and Star Power decay: steps 7, 9. Week-52 scoring: step 11.)
  }

  // ---- ledger check: opening + Σ entries = closing, to the cent -------------
  const sum = ledger.reduce((a, e) => a + e.amount, 0);
  if (openingCash + sum !== cash) throw new Error(`tick: ledger out of balance by ${openingCash + sum - cash}¢`);

  const promotion: Promotion = { ...promo0, roster: Object.freeze(roster), cash: cents(cash) };
  const frozenWrestlers: Record<string, WrestlerState> = {};
  for (const id of Object.keys(wrestlers)) frozenWrestlers[id] = Object.freeze({ ...wrestlers[id]! });
  const next: World = Object.freeze({
    ...world,
    week: cal.week,
    rng: snapshotStreams(rng),
    status: folded ? 'folded' : 'running',
    nextEventSeq: eventSeq,
    nextLedgerSeq: ledgerSeq,
    wrestlers: Object.freeze(frozenWrestlers),
    relationships: Object.freeze(rels.map(freezeRelationship)),
    promotion: Object.freeze(promotion),
  });
  const longevity: Record<string, { injury: number; drift: number }> = {};
  for (const id of [...new Set([...promo0.roster, ...Object.keys(injuryLoss)])].sort(byId)) longevity[id] = { injury: injuryLoss[id] ?? 0, drift: drift[id] ?? 0 };

  return {
    world: next,
    events,
    ledger,
    summary: { calendar: cal, nights, appearances, longevity, openingCash, closingCash: cents(cash), folded },
  };

  // ---- substitution: the legal-card fallback for tonight (O4) ----------------
  function effectiveCard(locked: Card, night: NightPlan): MatchBooking[] {
    const live = locked.matches.filter((m) => !dropped.has(m.id));
    const tonight = new Set<string>();
    for (const m of live) for (const id of m.wrestlers) if (available(id)) tonight.add(id);
    const out: MatchBooking[] = [];
    for (const m of live) {
      const ws: [string, string] = [m.wrestlers[0], m.wrestlers[1]];
      let winner = m.plannedWinner;
      let ok = true;
      for (const k of [0, 1] as const) {
        const orig = m.wrestlers[k];
        if (available(orig)) continue;
        const kept = subs.get(m.id)?.get(orig);
        let sub: string | null = kept !== undefined && available(kept) && !tonight.has(kept) ? kept : null;
        const continuing = sub !== null;
        if (sub === null) {
          const other = ws[1 - k]!;
          const opponentAlignment = available(other) || tonight.has(other) ? w(other).alignment : null;
          const candidates: SubCandidate[] = roster.filter((id) => available(id) && !tonight.has(id)).map((id) => ({ id, alignment: w(id).alignment }));
          const tiers = substitutionTiers(opponentAlignment, candidates);
          for (const tier of ['opposite', 'any'] as const) {
            const offer = tiers[tier];
            if (offer.length === 0) continue;
            const pick = hooks.chooseSubstitute({ match: m, outId: orig, tier, candidates: offer, view, rng: rng.ai });
            if (pick !== null) {
              if (!offer.some((s) => s.id === pick)) throw new Error(`tick: substitute ${pick} was not offered`);
              sub = pick;
              break;
            }
          }
        }
        if (sub === null) {
          ok = false;
          break;
        }
        if (!subs.has(m.id)) subs.set(m.id, new Map());
        subs.get(m.id)!.set(orig, sub);
        tonight.add(sub);
        ws[k] = sub;
        if (winner === orig) winner = sub;
        const sameAlignment = w(ws[0]).alignment === w(ws[1]).alignment;
        emit('substitution', night.day, [orig, sub], { matchId: m.id, out: orig, in: sub, continuing, sameAlignment });
      }
      if (!ok) {
        dropped.add(m.id);
        emit('match_dropped', night.day, m.wrestlers, { matchId: m.id, cardId: locked.id, reason: 'no legal substitute' });
        continue;
      }
      out.push(ws[0] === m.wrestlers[0] && ws[1] === m.wrestlers[1] ? m : { ...m, wrestlers: ws, plannedWinner: winner });
    }
    return out;
  }
}

function validateCards(loop: Card, big: Card | undefined, cal: CalendarWeek, roster: readonly string[], wrestlers: Record<string, MutableWrestler>, c: Constants): void {
  if (loop.kind !== 'loop') throw new Error(`tick: loop card has kind ${loop.kind}`);
  if (cal.isBigShowWeek && !big) throw new Error(`tick: week ${cal.week} is a big-show week but no big card was booked`);
  if (!cal.isBigShowWeek && big) throw new Error(`tick: week ${cal.week} has no big show, but a big card was booked`);
  if (big && big.kind !== (cal.isTentpole ? 'tentpole' : 'big')) throw new Error(`tick: big card kind ${big.kind} doesn't match the calendar`);
  const ids = new Set<string>();
  for (const card of [loop, big].filter((x): x is Card => x !== undefined)) {
    const check = checkCard(card.matches, c);
    if (check.problems.length) throw new Error(`tick: illegal card ${card.id}: ${check.problems.join('; ')}`);
    if (check.emergency) throw new Error(`tick: card ${card.id} is below the minimum at booking (${card.matches.length} < ${c.MIN_CARD_MATCHES})`);
    for (const m of card.matches) {
      if (m.blowoff && card.kind === 'loop') throw new Error(`tick: ${m.id}: a planned blowoff belongs on a big-show card, not the loop`);
      if (ids.has(m.id)) throw new Error(`tick: duplicate match id ${m.id}`);
      ids.add(m.id);
      for (const id of m.wrestlers) {
        if (!roster.includes(id)) throw new Error(`tick: ${id} is booked but not on the roster`);
        if (wrestlers[id]!.status !== 'active') throw new Error(`tick: ${id} is booked but ${wrestlers[id]!.status}`);
      }
    }
  }
}

function validateOutcome(m: MatchBooking, o: MatchOutcome): void {
  if (o.winnerId !== null && !m.wrestlers.includes(o.winnerId)) throw new Error(`tick: winner ${o.winnerId} was not in ${m.id}`);
  if ((o.winnerId === null) !== (o.finish === 'no_contest')) throw new Error(`tick: ${m.id}: a no contest has no winner, and only a no contest`);
  if (!(o.minutes > 0)) throw new Error(`tick: ${m.id}: minutes must be positive`);
}
