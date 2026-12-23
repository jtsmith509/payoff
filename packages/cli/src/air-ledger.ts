/** Q82. Replay each specialist's career from one save, taking out one channel at a time.
 * The desk stays on its actual rules. All money in the weekly ledger is in cents. */
import type { Constants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, attendanceModel, countsOn, heatMoved, pairKey, tick, worldHash,
  type AirOffer, type AttendanceContext, type SimHooks, type World,
} from '@payoff/engine';

type Plan = 'show' | 'star';
type Cut = 'none' | 'first' | 'heat' | 'tickets';
const cash = (w: World) => w.promotion!.cash;
const aired = (w: World) => {
  const e = w.tv?.episodes.at(-1);
  return e?.week === w.week ? e.offer : undefined;
};

/** Attribute paid seats to this person's Star Power on the card the office actually ran.
 * Hold all other inputs including the night's luck fixed, with no second draw from the stream. */
function house(ctx: AttendanceContext, track: Track) {
  const { id, last } = track;
  if (!ctx.card.some((m) => m.wrestlers.includes(id))) return DEFAULT_HOOKS.attendance(ctx);
  track.nights++;
  track.mains += Number(ctx.card.at(-1)!.wrestlers.includes(id));
  const { frozen } = ctx, now = frozen.calendar.week;
  if (now < last - 3) return DEFAULT_HOOKS.attendance(ctx);
  const z = ctx.rng.normal(), rng = { nextUint32: () => ctx.rng.nextUint32(), nextFloat: () => ctx.rng.nextFloat(), normal: () => z };
  const actual = attendanceModel({ ...ctx, rng });
  const at = (starPower: number) => {
    const wrestlers = { ...frozen.wrestlers, [id]: { ...frozen.wrestlers[id]!, starPower } };
    return attendanceModel({ ...ctx, frozen: { ...frozen, wrestlers }, rng }).attendance;
  };
  track.month++;
  track.paid += actual.attendance;
  const seats = actual.attendance - at(0);
  track.seats += seats;
  if (now === last) track.year += seats;
  const other = track.twin?.[now];
  if (other !== undefined) {
    const difference = actual.attendance - at(other);
    track.common++;
    track.same += difference;
    if (now === last) { track.matched++; track.sameYear += difference; }
  }
  return actual;
}

interface Track {
  id: string;
  nights: number;
  mains: number;
  month: number;
  paid: number;
  seats: number;
  last: number;
  year: number;
  twin?: Record<number, number>;
  common: number;
  same: number;
  matched: number;
  sameYear: number;
}

/** Run one week. A substitution takes the first audience match without the subject, on this week's desk only. */
function advance(w: World, plan: Plan, c: Constants, cut: Cut, track?: Track, replace?: string): World {
  if (w.status !== 'running') return w;
  let selected: AirOffer | undefined;
  const hooks: SimHooks = {
    ...DEFAULT_HOOKS,
    ownerDecisions(input) {
      const { sold: _sold, ...view } = input.view;
      const d = DEFAULT_HOOKS.ownerDecisions(plan === 'show' && cut !== 'none' ? { ...input, view } : input);
      return w.tv?.status === 'offered' && w.tv.offered === w.week + 1 ? { ...d, television: 'accept' } : d;
    },
    chooseAir({ offers }) {
      if (replace) {
        for (const offer of offers) {
          const other = offer.options.find((o) => !o.names.includes(replace));
          if (other) return { reason: offer.reason, option: other.id };
        }
        throw new Error('No substitute without the new star');
      }
      selected = offers.find((o) => o.reason === plan) ?? offers.find((o) => o.reason === 'audience')!;
      return { reason: selected.reason, option: selected.options[0]!.id };
    },
    attendance(input) {
      if (track) return house(input, track);
      if (cut !== 'tickets' || input.airLift === undefined) return DEFAULT_HOOKS.attendance(input);
      // Remove this week's own effect, preserving older audience giveaways. An audience fallback
      // can itself be on the air when a previously sold Saturday arrives.
      const earlier = input.night.card === 'big' ? countsOn(w.tv?.waiting, w.week + 1, input.card) : [];
      const lift = selected?.reason === plan
        ? earlier.reduce((n, x) => n + (x.kind === 'given' ? x.lift : 0), 0)
        : input.airLift - earlier.reduce((n, x) => n + (x.kind === 'sold' ? x.lift : 0), 0);
      return DEFAULT_HOOKS.attendance({ ...input, airLift: lift });
    },
  };
  let next = tick(w, { constants: c, hooks }).world;
  const o = aired(next);
  if (cut === 'none' || o?.reason !== plan) return next;
  const [id, rival] = o.names;
  // The office applies walk-v1 decay after the broadcast. Undo only the change actually applied.
  if (plan === 'star' && o.did.power && next.promotion?.roster.includes(id!)) {
    const x = next.wrestlers[id!]!;
    next = { ...next, wrestlers: { ...next.wrestlers, [id!]: { ...x, starPower: Math.max(0, x.starPower - o.did.power * (1 - c.WALK_DECAY)) } } };
  }
  if (cut !== 'first' && o.did.heat && rival) {
    const key = pairKey(id!, rival);
    next = { ...next, relationships: next.relationships.map((r) => r.key === key && r.heat
      ? { ...r, heat: { ...r.heat, exponent: heatMoved(r.heat, -o.did.heat!, c) } } : r) };
  }
  // Retain sales promises for booking. Only the attendance hook strips their lift.
  if (cut === 'tickets' && plan === 'star' && next.tv?.waiting) {
    next = { ...next, tv: { ...next.tv, waiting: next.tv.waiting.filter((x) => x.from !== next.week) } };
  }
  return next;
}

function follow(start: World, id: string, c: Constants, twin?: Record<number, number>) {
  let w = start;
  const powers: Record<number, number> = {};
  const track: Track = { id, nights: 0, mains: 0, month: 0, paid: 0, seats: 0, last: start.week + 52, year: 0, twin, common: 0, same: 0, matched: 0, sameYear: 0 };
  while (w.week < track.last && w.status === 'running') {
    if (w.week + 1 >= track.last - 3 && w.promotion?.roster.includes(id)) powers[w.week + 1] = w.wrestlers[id]!.starPower;
    w = advance(w, 'star', c, 'none', track);
  }
  const kept = !!w.promotion?.roster.includes(id);
  return { ...track, powers, complete: w.week === track.last, kept, power: kept ? w.wrestlers[id]!.starPower : null, cash: cash(w) };
}

/** Receipts change on the night a Saturday runs, even if its broadcast was a week or more ago.
 * Keep the price effect net of people put off by it, with volume measured at the posted price. */
function receipts(before: World, after: World, plan: Plan) {
  let count = 0, volume = 0, premium = 0, settled = 0;
  if (before === after) return { count, volume, premium, settled };
  for (const { week, offer } of after.tv?.episodes ?? []) {
    if (offer?.reason !== plan || !offer.tickets) continue;
    const old = before.tv?.episodes.find((e) => e.week === week)?.offer?.tickets;
    const delta = offer.tickets.cents - (old?.cents ?? 0), more = offer.tickets.count - (old?.count ?? 0);
    if (old && !delta && !more) continue;
    if (week < after.week) settled++;
    const price = offer.tickets.dearer
      ? after.history.at(-1)!.shows.find((s) => s.townId === offer.show!.townId && s.kind !== 'loop')!.price : 0;
    count += more;
    volume += price ? price * more : delta;
    premium += price ? delta - price * more : 0;
  }
  return { count, volume, premium, settled };
}

export function tracePlan(start: World, plan: Plan, c: Constants, weeks = 104) {
  const from = start.tv!.from, rows = [], fires = [];
  let full = start, first = start, heat = start, bare = start;
  for (let week = start.week + 1; week < from + weeks; week++) {
    const before = full, prior = [full, first, heat, bare].map(cash);
    full = advance(full, plan, c, 'none');
    first = advance(first, plan, c, 'first');
    heat = advance(heat, plan, c, 'heat');
    bare = advance(bare, plan, c, 'tickets');
    if (week < from) continue;
    const offer = before !== full ? aired(full) : undefined;
    if (plan === 'star' && offer?.reason === 'star' && offer.result === 'fire') {
      const id = offer.names[0]!, alt = advance(before, plan, c, 'none', undefined, id);
      const substitute = aired(alt);
      if (!substitute || substitute.names.includes(id)) throw new Error('Replacement still featured the star');
      const off = follow(alt, id, c);
      fires.push({ week, id, gain: offer.did.power, substitute: substitute.reason, on: follow(full, id, c, off.powers), off });
    }
    const [a, b, d, e] = [full, first, heat, bare].map((w, i) => cash(w) - prior[i]!) as [number, number, number, number];
    const target = offer?.reason === plan ? offer : undefined;
    rows.push({ week, aired: target !== undefined, heatPoints: target?.did.heat ?? 0, powerPoints: target?.did.power ?? 0,
      ...receipts(before, full, plan), cash: a, price: plan === 'show' ? a - b : 0, power: plan === 'star' ? a - b : 0,
      heat: b - d, tickets: d - e, other: e });
  }
  return { plan, seed: start.identity.seed, hash: worldHash(full), weeks: rows, fires };
}

/** One row per broadcast-relative week and plan, averaged across the same seeds including early closures. */
export function weeklyLedger(rows: readonly ReturnType<typeof tracePlan>[]): string {
  const fields = ['count', 'volume', 'premium', 'heatPoints', 'powerPoints', 'tickets', 'price', 'heat', 'power', 'other', 'cash'] as const;
  const lines = ['plan,week,careers,airs,extra_seats,volume_usd,price_usd,heat_points,power_points,ticket_net_usd,price_net_usd,heat_net_usd,power_net_usd,other_net_usd,total_net_usd'];
  for (const plan of ['show', 'star']) {
    const group = rows.filter((r) => r.plan === plan);
    if (!group.length) continue;
    for (const i of group[0]!.weeks.keys()) {
      const weeks = group.map((r) => r.weeks[i]!);
      const means = fields.map((k) => {
        const scale = k === 'count' || k.endsWith('Points') ? 1 : 100;
        return (weeks.reduce((sum, w) => sum + w[k], 0) / weeks.length / scale).toFixed(5);
      });
      lines.push([plan, i + 1, group.length, weeks.filter((w) => w.aired).length, ...means].join(','));
    }
  }
  return lines.join('\n') + '\n';
}
