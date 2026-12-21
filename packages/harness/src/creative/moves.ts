import {
  moveChoicesOf,
  ringStyleOf,
  seedMove,
  switchMove,
  moveSetup,
  moveHitChance,
  moveLift,
  opponentWeight,
  routineCall,
  moveAfter,
  townCrossing,
  seedKeyedStream,
  RngStream,
  type SignatureMove,
} from '@payoff/engine';
import { booked } from './source';
import { check, same } from './scenarios';
import type { Observed } from './observe';

export function performances(f: Observed) {
  const {
    lane,
    week,
    before,
    trace: t,
    result: { events, world, facts },
  } = f;
  const e = events.filter((e) => e.type === 'match_result');
  same(
    t.matches.map((b) => b.event),
    e.map((m) => m.id),
    'held population',
  );
  return t.matches.map((b, i) => {
    const event = e[i]!,
      p = event.payload;
    const fact = facts.find((q) => q.eventRef === event.id && q.claim === 'match_result')!;
    const occurrence = event.showId + '/' + b.m.id;
    same(
      [b.day, b.town, b.m.id, [...b.m.wrestlers].sort(), b.sides.map((s) => s.id), fact.matchOccurrence],
      [event.day, event.townId, p.matchId, event.participants, b.m.wrestlers, occurrence],
      'occurrence',
    );
    same(p.booked, booked(b.m), 'B01 ' + lane + '/' + week + '/' + event.id + ' trace vs event');
    same(b.featured, p.position === 'main' || p.position === 'semi' || p.cardKind !== 'loop', 'featured');
    for (const side of b.sides) {
      const x = world.wrestlers[side.id]!;
      same(side.alignment, x.alignment, 'side on date');
      const row = t.view!.roster.find((x) => x.id === side.id)!;
      same(side.turnShare, row.turnShare ?? null, 'share on date');
      check(before.characters[side.id] || world.characters[side.id], 'competitor');
    }
    const booking = p.cardKind === 'loop' ? f.answers.cards!.loop : f.answers.cards!.big!;
    const source = booking.matches.find((m) => m.id === b.m.id)!;
    check(source && booking.id === p.cardId, 'accepted card');
    same(b.m.moves ?? null, source.moves ?? null, 'calls as booked');
    same(b.m.title ?? null, source.title ?? null, 'title as booked');
    return {
      key: lane + '/' + occurrence,
      event: event.id,
      fact: fact.id,
      week,
      day: b.day,
      town: b.town,
      match: b.m.id,
      card: booking.id,
      position: p.position,
      workers: b.m.wrestlers,
      sameSide: b.sides[0]!.alignment === b.sides[1]!.alignment,
      title: b.m.title ?? null,
    };
  });
}
export function moveRecord(f: Observed, bouts: ReturnType<typeof performances>, stints: Map<string, string>) {
  const {
    lane,
    before,
    week,
    trace: t,
    answers,
    result: { world, events },
  } = f;
  const enabled = !!before.moves;
  const x = new Map<string, SignatureMove>();
  const roster = world.promotion!.roster;
  for (const id of roster) {
    const prev = before.wrestlers[id]?.move;
    if (prev) {
      x.set(id, prev);
      if (!stints.has(id)) stints.set(id, lane + '/opening/' + id);
    }
  }
  same(
    t.seeds.map((v) => v.id),
    enabled ? roster.filter((id) => !x.has(id)) : [],
    'seed population',
  );
  const seeds = t.seeds.map((s) => {
    const ch = world.characters[s.id]!,
      seed = before.identity.seed;
    same(s.experience, before.wrestlers[s.id]!.careerMatches, 'starting experience');
    same(s.giant, world.wrestlers[s.id]?.attraction?.kind === 'giant', 'giant');
    const style = ringStyleOf(seed, ch, s.giant),
      choices = moveChoicesOf(seed, ch, style);
    same(
      s.move,
      seedMove(
        choices,
        s.experience,
        before.towns.map((z) => z.id),
        week,
      ),
      'first suggestion',
    );
    const key = lane + '/seed/' + s.id + '/' + week;
    x.set(s.id, s.move);
    stints.set(s.id, key);
    return { ...s, style, key };
  });
  const changes = events.filter((e) => e.type === 'move_change');
  same(
    t.switches.map((v) => v.event),
    changes.map((e) => e.id),
    'switch population',
  );
  same(
    t.switches.map((s) => ({ id: s.id, move: s.after.id })),
    answers.owner!.moves ?? [],
    'switch order',
  );
  const switches = t.switches.map((s, i) => {
    const { id, experience, before: old, after } = s;
    same(old, x.get(id), 'old move');
    same(experience, before.wrestlers[id]!.careerMatches, 'career experience');
    same(after, switchMove(old, after.id, experience, week), 'reset');
    same(changes[i]!.payload, { wrestlerId: id, from: old.id, to: after.id }, 'switch event');
    const from = stints.get(id)!,
      to = lane + '/move/' + s.event;
    stints.set(id, to);
    x.set(id, after);
    return { ...s, from, to };
  });
  type Call = {
    id: string;
    event: string;
    key: string;
    stint: string;
    source: string;
    move: string;
    tried: boolean;
    hit: boolean;
    deciding: boolean;
    draw: number | null;
    prior: number;
    next: number;
    cross: string | null;
    notice: string | null;
  };
  const calls: Call[] = [];
  let k = 0,
    j = 0,
    h = 0;
  const towns = events.filter((e) => e.type === 'move_town');
  for (const [index, b] of t.matches.entries()) {
    const bout = bouts[index]!,
      e = events.find((e) => e.id === b.event)!;
    const shown = [];
    for (const [pos, me] of b.sides.entries()) {
      if (!enabled) continue;
      const id = me.id,
        opp = b.sides[1 - pos]!,
        m = b.m,
        v = t.moves[k++],
        prior = x.get(id)!;
      check(v && v.event === e.id && v.id === id, 'call population');
      same([v.before, v.move], [prior, prior.id], 'move continuity');
      const rec = prior.towns[b.town] ?? 0,
        explicit = m.moves?.[id],
        tried =
          (explicit ?? routineCall(prior.reliability, rec, m.plannedWinner === id && m.finish === 'clean')) === 'try';
      const setup = moveSetup(opp.story, m.minutes),
        chance = moveHitChance(prior.reliability, setup);
      const key = [week, b.day, m.id, id].join('/');
      let draw: number | null = null;
      if (tried) {
        draw = new RngStream(seedKeyedStream(before.identity.seed, 'move', key)).nextFloat();
        same(t.draws[j++], { key, chance, u: draw }, 'keyed sample');
      }
      const hit = draw !== null && draw < chance,
        deciding = hit && e.payload.winnerId === id && e.payload.finish === 'clean';
      same(
        [v.source, v.tried, v.hit, v.deciding, v.rec, v.setup, v.lift],
        [
          explicit ? 'explicit' : 'routine',
          tried,
          hit,
          deciding,
          rec,
          setup,
          moveLift(tried, hit, rec, opponentWeight(me.power, opp.power)),
        ],
        'move inputs',
      );
      const after = moveAfter(prior, { townId: b.town, tried, hit, deciding, featured: b.featured, setup });
      same(v.after, after, 'learning');
      x.set(id, after);
      const next = after.towns[b.town] ?? 0,
        cross = townCrossing(rec, next);
      same(v.cross, cross, 'town level');
      let notice: string | null = null;
      if (cross) {
        const q = towns[h++]!;
        same(
          [q.day, q.townId, q.payload],
          [b.day, b.town, { wrestlerId: id, move: v.move, townId: b.town, level: cross, recognition: next }],
          'town signal',
        );
        notice = q.id;
      }
      if (tried) shown.push({ id, move: v.move, hit, deciding });
      calls.push({
        event: e.id,
        key: bout.key,
        id,
        stint: stints.get(id)!,
        move: v.move,
        source: v.source,
        tried,
        hit,
        deciding,
        draw,
        prior: rec,
        next,
        cross,
        notice,
      });
    }
    same(e.payload.moves ?? [], shown, 'visible attempts');
  }
  same([k, j, h], [t.moves.length, t.draws.length, towns.length], 'move count');
  for (const id of roster) same(world.wrestlers[id]!.move, x.get(id), 'closing move');
  return { seeds, switches, calls };
}
