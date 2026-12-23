import type { Constants } from '@payoff/constants';
import { boutMidpoint } from '../ai/forecast';
import type { BookerView } from '../ai/view';
import { starPowerGain } from '../dev/ratings';
import { occasionLift } from '../econ/event';
import { ageAt } from '../gen/character';
import { wrestlerProfile, type ProfileSubject } from '../gen/profile';
import { NIGHT } from '../match/night';
import type { AllocationShare, CardKind, Character, MatchBooking, MatchOutcome, Town, Weekday, WrestlerState } from '../model/types';
import { pairKey } from '../rel/relationships';
import type { PositionLabel } from './card';
import { advanceMark, react, reactionLine, reactionReason, sharpSwing, type ReactionFacts, type Reaction } from './crowd';
import type { FrozenWeek } from './hooks';
import { pacedMatch } from './stipulation';
import { splitTransfer } from './transfer';

export interface PlayedMatch {
  match: MatchBooking; outcome: MatchOutcome; attendance: number; wPos: number; position: number; kind: CardKind;
  focused: boolean; moveWin?: number;
  day: Weekday; town: Town; label: PositionLabel; matchCount: number; shares: AllocationShare;
}

interface WalkWeek {
  home: ReturnType<typeof homeLookup>;
  seed: number;
  characters: Readonly<Record<string, Character>>;
  frozen: FrozenWeek;
  view: BookerView;
  towns: ReadonlyMap<string, ReadonlySet<string>>;
  paidOff: ReadonlySet<string>;
  matches: readonly PlayedMatch[];
  wrestler: (id: string) => Pick<WrestlerState, 'ringName' | 'name' | 'alignment' | 'starPower'> & { crowd?: WrestlerState['crowd'] };
  delta: (id: string) => { gain: number; transfer: number };
}

/** Remember only immutable characters. The next world receives this lookup
 * privately, so a replay, reload or new draft starts cold. */
export function homeLookup() {
  type Billing = Pick<ProfileSubject, 'seed' | 'billedName' | 'alignment'>;
  const homes = new WeakMap<Character, Billing & { town: string }>();
  return (subject: Billing & { character: Character }) => {
    const { character, seed, billedName, alignment } = subject;
    const known = homes.get(character);
    if (known && known.seed === seed && known.billedName === billedName && known.alignment === alignment) return known.town;
    const town = wrestlerProfile(subject).billedFrom.split(',')[0]!;
    if (Object.isFrozen(character)) homes.set(character, { seed, billedName, alignment, town });
    return town;
  };
}

/** Judge the played bout on the pre-show booker's estimates. Only the results step gets a draw. */
export function walkMatches(ctx: WalkWeek, c: Constants) {
  const { seed, frozen, wrestler, characters, view, delta } = ctx;
  const { week, year } = frozen.calendar;
  const leader = Math.max(0, ...Object.values(frozen.wrestlers).map(x => x.starPower));
  const power: Record<string, number> = {};
  const homes: Record<string, string> = {};
  const name = (id: string) => wrestler(id).ringName ?? wrestler(id).name;
  for (const [id, x] of Object.entries(frozen.wrestlers)) {
    power[id] = x.starPower;
    const w = wrestler(id);
    homes[id] = ctx.home({ seed, character: characters[id]!, billedName: name(id), alignment: w.alignment });
    if (w.crowd) {
      const { mark: old, ...rest } = w.crowd;
      const mark = advanceMark(old, week, null, 'luck', c);
      w.crowd = Object.freeze({ ...rest, ...(mark ? { mark } : {}) });
    }
  }
  const reactions: Reaction[] = [];
  const last = new Map<string, { index: number; town: string; facts: ReactionFacts }>();
  const explained = new Set<string>();
  for (const wm of ctx.matches) {
    const { match, outcome, kind, label, matchCount, shares, day, town } = wm;
    const [a, b] = match.wrestlers;
    const key = pairKey(a, b);
    const heat = frozen.relationships.get(key)?.heat ?? 1;
    const ev = frozen.eventBudget;
    const occasion = kind === 'tentpole' && ev?.year === year ? occasionLift(ev.production / 100, c) : 1;
    const forecast = boutMidpoint(view, { kind, wrestlers: match.wrestlers, label, matchCount, shares, minutes: match.minutes,
      productionDial: frozen.dials.production, occasion, paced: pacedMatch(match, frozen.finishes), blowoff: match.blowoff === true, bout: match }, c);
    // Under the night's rules (I411) a night swings wider, so less of each surprise may count (NIGHT.SURPRISE_SHARE).
    const surprise = (forecast !== null && outcome.starsRaw !== null ? outcome.starsRaw - forecast.mid : 0) * (view.nightRules ? NIGHT.SURPRISE_SHARE : 1);
    const winner = outcome.winnerId, loser = winner === a ? b : a;
    const perf = (id: string) => outcome.perf?.[id] ?? 0;
    const sp = (id: string) => frozen.wrestlers[id]!.starPower;
    const split = winner ? splitTransfer({
      sWinner: sp(winner), sLoser: sp(loser), finish: outcome.finish, kind, falls: outcome.falls,
      blowoff: !!match.blowoff, paidOff: ctx.paidOff.has(key), moveWin: wm.moveWin,
    }, { winnerPerf: perf(winner), loserPerf: perf(loser), minutes: match.minutes, surprise, leader }, c) : null;
    for (const id of match.wrestlers) {
      const opponent = id === a ? b : a;
      const me = frozen.wrestlers[id]!, w = wrestler(id);
      const result = !winner ? 0 : id === winner ? 1 : -1;
      const remembered = (frozen.tv?.recognition[id]?.[town.id] ?? 0) > 0
        || ctx.towns.get(id)?.has(town.id) === true;
      const { state, reaction, facts } = react({
        seed, week, day, matchId: match.id, id, opponent, name: name(id), opponentName: name(opponent),
        town: town.name, home: homes[id] === town.name, remembered, age: ageAt(characters[id]!, week),
        persona: me.grades.persona.value, storytelling: me.grades.storytelling.value, nights: me.nightsLast4,
        lostUpset: result < 0 && sp(id) > sp(opponent) && split?.quality !== 'good', featured: label === 'main' || label === 'semi', result, surprise, upset: result > 0 && sp(id) < sp(opponent),
        signature: id === winner && wm.moveWin !== undefined, goodLoss: result < 0 && split?.quality === 'good',
        squash: result < 0 && split?.quality === 'squash', base: starPowerGain(perf(id), wm.attendance, wm.wPos, heat),
        power: power[id]!, leader,
      }, w.crowd, c);
      w.crowd = Object.freeze(state);
      last.set(id, { index: reactions.length, town: town.name, facts });
      if (reaction.tail) explained.add(id);
      reactions.push(reaction);
      // Only lumps spend the gap. Ordinary gains and both sides of the transfer settle together, as before.
      power[id] = power[id]! + reaction.lump;
      const d = delta(id);
      d.gain += reaction.gain + reaction.lump;
      if (split) d.transfer += id === winner ? split.win + c.WIN_BONUS * reaction.gain : -split.loss;
    }
  }
  // Wait for the actual closing values, including promotions, firing and decay.
  return function closeWeek(elsewhere?: ReadonlySet<string>): Reaction[] {
    // Whoever's Star Power moved by something else this week (the broadcast, I439): no match explains it, now or later.
    for (const id of elsewhere ?? []) explained.add(id);
    // A sharp move without a tail still gets a line on an actual bout. Do not re-tell the
    // same move on each overlapping four-week window, or claim a cheer that never happened.
    for (const [id, x] of Object.entries(frozen.wrestlers)) {
      const w = wrestler(id);
      if (!w.crowd) continue;
      const recent = [...w.crowd.recent, x.starPower];
      const night = last.get(id);
      if (night && !explained.has(id)) {
        const after = w.starPower;
        const direction = sharpSwing(recent, after, leader, c);
        if (direction) {
          const r = reactions[night.index]!;
          const reason = reactionReason(night.facts, direction, c);
          const line = reactionLine(reason, direction, name(id), name(r.opponent), night.town, night.facts.run, true);
          reactions[night.index] = { ...r, swing: { direction, reason, line, size: Math.abs(after - recent[0]!) } };
          explained.add(id);
        }
      }
      w.crowd = Object.freeze({ ...w.crowd, recent: Object.freeze(explained.has(id) ? [] : recent.slice(-3)) });
    }
    return reactions;
  };
}
