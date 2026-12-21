import { loadPinnedConstants } from '@payoff/constants';
import { divisionOf, matchValue, pairKey, type MatchBooking } from '@payoff/engine';
import { type Trial, equal } from './capture';
import { need, type Check, type Search, type Side } from './recorder';

// Independent expectations from the booker's original estimates, the opening
// roster, the observed release, prior injury events and the locked plans.
// Never use a recorded search, filter result or pick to calculate an answer.
export function examiner(trial: Trial) {
  const { opening, settled, calls } = trial;
  const offer = calls[1]!.offer;
  need(offer.kind === 'cards', 'booker offer');
  const game = loadPinnedConstants();
  const roster = opening.promotion!.roster.filter((id) => id !== 'C0007').sort();
  equal(
    settled.events.filter((e) => e.type === 'release').map((e) => [e.id, e.payload.wrestlerId]),
    [['E399', 'C0007']],
    'roster change',
  );
  equal(roster, settled.world.promotion!.roster, 'week roster');
  const people = new Map(offer.view.roster.map((x) => [x.id, x]));
  const pairs = new Map(offer.view.pairs);
  equal([...people.keys()], roster, 'roster inventory');
  equal(pairs.size, offer.view.pairs.length, 'pair inventory');
  const worker = (id: string) => opening.wrestlers[id]!;
  const division = (id: string) => divisionOf(opening.characters[id]);
  for (const id of roster) {
    equal(
      [worker(id).status, worker(id).alignment, !!worker(id).attraction],
      ['active', people.get(id)!.alignment, false],
      'supported roster',
    );
  }
  const out = new Map<string, string>();
  const prior = new Map<string, { person: string; origin: string }>();
  let onCard = new Set<string>();
  let taken = new Set<string>();

  function predicate(person: string, kind: 'original' | 'candidate' | 'other', original: string): Check {
    const tests: Check['tests'] = [],
      skipped: string[] = [];
    let done = false;
    function add(name: string, input: string | boolean, pass: boolean, stop = false) {
      if (done) {
        skipped.push(name);
        return;
      }
      tests.push({ name, input, pass });
      done = stop;
    }
    add('roster', roster.includes(person), roster.includes(person), !roster.includes(person));
    add('status', worker(person).status, worker(person).status === 'active', worker(person).status !== 'active');
    add('out', out.has(person), !out.has(person), kind === 'other' ? !out.has(person) : out.has(person));
    if (kind === 'other') {
      add('onCard', onCard.has(person), onCard.has(person), onCard.has(person));
      add('reserved', taken.has(person), taken.has(person));
    }
    if (kind === 'candidate') {
      const guest = !!worker(person).attraction;
      add('visitor', guest, !guest, guest);
      add('booked', onCard.has(person), !onCard.has(person), onCard.has(person));
      add('provisional', taken.has(person), !taken.has(person), taken.has(person));
      add('division', division(person), division(person) === division(original));
    }
    return { person, tests, skipped };
  }
  const qualifies = (c: Check) => c.tests.every((t) => t.pass);
  function search(side: Side, other: string, opponent: string): Search {
    const alignment = out.has(other) && !onCard.has(other) && !taken.has(other) ? null : worker(other).alignment;
    const pool = roster.map((p) => predicate(p, 'candidate', side.original));
    const any = pool.filter(qualifies).map(({ person: id }) => ({ id, alignment: worker(id).alignment }));
    const opposite = any.filter((c) => c.alignment !== alignment);
    const tiers: Search['tiers'] = [];
    let pick: string | null = null;
    for (const name of ['opposite', 'any'] as const) {
      const members = name === 'any' ? any : opposite;
      const state = pick !== null ? 'skipped' : members.length ? 'offered' : 'empty';
      const scores: Search['tiers'][number]['scores'] = [];
      let best: number | null = null;
      if (state === 'offered')
        for (const { id: person } of members) {
          const candidate = people.get(person)!,
            against = people.get(opponent)!;
          const heat = pairs.get(pairKey(person, opponent))?.estHeat ?? 1;
          const value = matchValue(candidate, against, heat, game);
          const leads = best === null || value > best;
          if (leads) {
            best = value;
            pick = person;
          }
          scores.push({ person, opponent, candidate, against, heat, value, leads });
        }
      tiers.push({ name, state, members, scores, pick: state === 'offered' ? pick : null });
    }
    return {
      id: side.id + '/search',
      other,
      alignment,
      otherCheck: predicate(other, 'other', side.original),
      pool,
      tiers,
      pick,
      rule: 'max-value/lower-id',
    };
  }
  return {
    start(plans: MatchBooking[]) {
      onCard = new Set(plans.flatMap((m) => m.wrestlers).filter((p) => !out.has(p)));
    },
    injury(person: string, event: string) {
      out.set(person, event);
    },
    resolve(booking: string, id: string, plan: MatchBooking) {
      taken = new Set();
      const actual = [...plan.wrestlers];
      const sides: Side[] = [];
      let failed: Side | undefined;
      let winner = plan.plannedWinner;
      for (const [index, original] of plan.wrestlers.entries()) {
        const side: Side = {
          id: id + '/side/' + (index + 1) + '/' + original,
          original,
          side: index + 1,
          use: 'original',
        };
        sides.push(side);
        if (failed) {
          side.use = 'skipped';
          side.stoppedBy = failed.side;
          continue;
        }
        side.check = predicate(original, 'original', original);
        if (qualifies(side.check)) continue;
        side.cause = out.get(original)!;
        const prev = prior.get(booking + '/' + original);
        if (prev) {
          const check = predicate(prev.person, 'candidate', original);
          const eligible = qualifies(check);
          side.carry = {
            origin: prev.origin,
            check,
            eligible,
            ...(out.has(prev.person) ? { cause: out.get(prev.person)! } : {}),
          };
          if (eligible) {
            side.origin = prev.origin;
            side.selection = prev.person;
          }
        }
        if (!side.selection) {
          side.search = search(side, actual[1 - index]!, plan.wrestlers[1 - index]!);
          if (!side.search.pick) {
            side.use = 'failed';
            failed = side;
            continue;
          }
          side.origin = side.search.id;
          side.selection = side.search.pick;
        }
        if (winner === original) winner = side.selection;
        actual[index] = side.selection;
        taken.add(side.selection);
      }
      if (failed) for (const person of plan.wrestlers) onCard.delete(person);
      for (const s of sides)
        if (s.selection) {
          s.use = failed ? 'released' : 'confirmed';
          if (!failed) {
            onCard.add(s.selection);
            prior.set(booking + '/' + s.original, { person: s.selection, origin: s.origin! });
          }
        }
      const effective = { ...plan, wrestlers: actual, plannedWinner: winner };
      if (taken.size) {
        Reflect.deleteProperty(effective, 'stip');
        Reflect.deleteProperty(effective, 'falls');
        Reflect.deleteProperty(effective, 'blowoff');
      }
      return { sides, failed, effective };
    },
  };
}
