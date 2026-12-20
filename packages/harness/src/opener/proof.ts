import {
  DEFAULT_HOOKS,
  stepWeek,
  RngStream,
  skewedNoise,
  starsFrom,
  placeOf,
  promoLifts,
  openingWorth,
  positionWeight,
  segmentExposure,
  pairKey,
  promoExposureMult,
  toneDrivers,
  traitValue,
  focusOf,
  toneOf,
  PROMO_BEFORE_LIFT,
  type FrozenWeek,
  type Decision,
} from '@payoff/engine';
import { play, plans, same, check, C, assertUnique, type Path, type Frame } from './scenarios';
import type { Observed, Trace } from './observe';

// Recover the booker's comparison from the offered card, before the script
// edits it. Only paired match promos in the opening bout get this comparison.
function issued(d: Extract<Decision, { kind: 'cards' }>): Trace['worth'] {
  const {
      view,
      proposal: { loop },
    } = d,
    m = loop.matches[0]!;
  if (!view.promoEnds) return [];
  return (loop.segments ?? []).flatMap((s) => {
    if (!s.targetId || !m.wrestlers.includes(s.targetId) || !m.wrestlers.includes(s.wrestlerId)) return [];
    const w = openingWorth(view, loop.matches, s, C);
    same(s.at, w.opening > w.after ? { before: m.id } : { after: m.id }, 'proposal placement');
    return [{ slot: s.id, match: m.id, ...w }];
  });
}
function account(f: Frame, t: Trace, frozen: FrozenWeek) {
  const {
      before,
      result: { summary, events },
    } = f,
    ends = promoLifts(before);
  const sums = new Map<string, { sum: number; count: number }>();
  const matches = events.filter((e) => e.type === 'match_result');
  same(matches.length, t.ratings.length, 'rating count');
  for (const show of t.shows) {
    const { day, card, effective, labels, attendance } = show;
    const scheduled = summary.cards.loop.id === card ? summary.cards.loop : summary.cards.big!;
    const placements = events.filter((e) => e.day === day && e.type === 'segment');
    same(placements.length, scheduled.segments?.length ?? 0, 'segment count');
    for (const event of placements) {
      const s = scheduled.segments!.find((v) => v.id === event.payload.segmentId)!;
      const key = card + '/' + s.id,
        who = s.wrestlerId,
        p = placeOf(s),
        anchor = effective.find((m) => m.id === p?.matchId);
      const target = s.targetId && event.participants.includes(s.targetId) ? s.targetId : null;
      const ran = event.payload.ran === true;
      const placed =
        ran &&
        !!anchor &&
        (anchor.wrestlers.includes(who) ||
          (p!.when === 'before' && target !== null && anchor.wrestlers.includes(target)));
      same(placed, event.payload.placed, 'placement');
      const opened = !!ends && placed && p!.when === 'before' && anchor === effective[0];
      const closed = !!ends && placed && p!.when === 'after' && anchor === effective.at(-1);
      t.segments.push({
        key,
        day,
        first: effective[0]!.id,
        anchor: anchor?.id ?? null,
        ran,
        target,
        placed,
        opened,
        closed,
      });
      if (!ran) continue;
      const slot = effective.findIndex((m) => m.wrestlers.includes(who)),
        actor = frozen.wrestlers[who]!;
      const weight = positionWeight(slot < 0 ? 'opener' : labels[slot]!, C);
      const base = segmentExposure(
        actor.grades.persona.value,
        before.promotion!.staff.announcer.grades.framing,
        attendance,
        weight,
      );
      const focus = focusOf(s),
        tone = toneOf(s, actor.alignment);
      const afterWin =
        placed &&
        p!.when === 'after' &&
        matches.some((e) => e.day === day && e.payload.matchId === anchor!.id && e.payload.winnerId === who);
      const mult = promoExposureMult({ focus, streak: before.wrestlers[who]?.selfPromos ?? 0, afterWin });
      const rival =
        focus === 'self' && target && before.relationships.find((r) => r.key === pairKey(who, target))?.program
          ? target
          : null;
      const { face, heel } = toneDrivers({
        side: actor.alignment,
        tone,
        charisma: traitValue(before.characters[who]!, 'charisma'),
      });
      t.exposure.push({ day, key, weight, mult, base, amount: base * mult, rival, face, heel });
    }
    const tonight = t.segments.filter((s) => s.day === day);
    for (const r of t.ratings.filter((r) => r.day === day)) {
      const beforeMatch = tonight.filter(
        (s) =>
          s.placed &&
          s.anchor === r.match &&
          placements.find((e) => card + '/' + e.payload.segmentId === s.key)!.payload.at === 'before',
      );
      same(r.heat, beforeMatch.length ? PROMO_BEFORE_LIFT : null, 'before lift');
      const qualifying = beforeMatch.filter((s) => s.opened);
      same(r.opener, qualifying.length ? ends!.opener : null, 'first bout lift');
      if (r.opener === null) continue;
      const m = matches.find((e) => e.day === day && e.payload.matchId === r.match)!;
      const bare = starsFrom(r.mOut / r.opener, C),
        cap = (m.payload.offenders as string[]).length > 0;
      const added = r.stars - (cap ? Math.min(2, bare) : bare);
      for (const { key } of qualifying) {
        const v = sums.get(key) ?? { sum: 0, count: 0 };
        v.count++;
        v.sum += added;
        sums.set(key, v);
        t.credits.push({ day, match: r.match, key, bare, added, count: v.count, sum: v.sum });
      }
    }
  }
}

// Independent ordinary sessions. No submitted evidence enters this replay.
// Sample only a copy of the match stream. The real hooks consume it as usual.
export function source(path: Path): Observed[] {
  check(Object.hasOwn(plans, path), 'unknown path');
  const offers = new Map<number, Trace['worth']>();
  const calls: { trace: Trace; frozen?: FrozenWeek }[] = [];
  const frames = play(path, (w, c, a) => {
    const t: Trace = { worth: [], shows: [], segments: [], ratings: [], credits: [], exposure: [] };
    const call: { trace: Trace; frozen?: FrozenWeek } = { trace: t };
    calls.push(call);
    const r = stepWeek(w, c, a, {
      ...DEFAULT_HOOKS,
      attendance(ctx) {
        const v = DEFAULT_HOOKS.attendance(ctx);
        call.frozen = ctx.frozen;
        const { night, town, card, labels } = ctx;
        const booked = night.card === 'loop' ? a!.cards!.loop : a!.cards!.big!;
        t.shows.push({
          day: night.day,
          card: booked.id,
          town: town.id,
          crowd: ctx.crowdLift ?? null,
          attendance: typeof v === 'number' ? v : v.attendance,
          effective: card,
          labels,
        });
        return v;
      },
      resolveMatch(ctx) {
        const { match, frozen } = ctx;
        const [i, j] = match.wrestlers,
          story = (id: string) => frozen.wrestlers[id]!.grades.storytelling.value;
        const skill = Math.min(
          1,
          Math.max(0, 0.8 * ((story(i) + story(j)) / 2 / 100) + 0.2 * (frozen.staff.booker.grades.matchMaking / 100)),
        );
        const state = (ctx.rng as RngStream).snapshot(),
          z = new RngStream(state).normal(),
          noise = skewedNoise(skill, c, new RngStream(state));
        const o = DEFAULT_HOOKS.resolveMatch(ctx);
        const mOut = o.mOut!,
          uncapped = starsFrom(mOut, c),
          stars = o.starsRaw!;
        same(stars, o.offenders?.length ? Math.min(uncapped, 2) : uncapped, 'capped stars');
        t.ratings.push({
          day: ctx.night.day,
          match: match.id,
          index: ctx.indexFromOpener,
          winner: match.plannedWinner,
          heat: ctx.heatLift ?? null,
          opener: ctx.openerLift ?? null,
          skill,
          z,
          noise,
          mOut,
          uncapped,
          stars,
        });
        return o;
      },
    });
    if (r.kind === 'decision' && r.decision.kind === 'cards') offers.set(w.week + 1, issued(r.decision));
    return r;
  });
  let pos = 0;
  return frames.map((f) => {
    pos += f.calls;
    const { trace, frozen } = calls[pos - 1]!;
    trace.worth = offers.get(f.week)!;
    account(f, trace, frozen!);
    return { ...f, trace };
  });
}
export function qualify(g: Observed[]) {
  check(g.length, 'missing path');
  const ref = source(g[0]!.path);
  same(g.length, ref.length, 'missing week');
  for (const [i, r] of ref.entries()) {
    const { trace, ...plain } = r,
      { trace: actual, ...candidate } = g[i]!,
      key = r.path + '/' + r.week + '/';
    assertUnique(candidate.answers.cards!);
    same(candidate, plain, key + 'session');
    same(Object.keys(actual), Object.keys(trace), key + 'families');
    for (const k of Object.keys(trace) as (keyof Trace)[]) same(actual[k], trace[k], key + k);
  }
  return ref;
}
