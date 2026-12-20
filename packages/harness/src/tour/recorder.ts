import type { Card, MatchBooking, NightPlan, SimEvent, SubCandidate, BookerRosterEntry } from '@payoff/engine';

export function need(ok: unknown, label: string): asserts ok {
  if (!ok) throw Error('Tour evidence rejected · ' + label);
}
type Predicate = { name: string; input: string | boolean; pass: boolean };
export type Check = { person: string; tests: Predicate[]; skipped: string[] };
type Score = {
  person: string;
  opponent: string;
  heat: number | null;
  value: number;
  leads: boolean;
  candidate: BookerRosterEntry | null;
  against: BookerRosterEntry | null;
};
type Tier = {
  name: 'opposite' | 'any';
  members: SubCandidate[];
  state: 'skipped' | 'empty' | 'offered';
  scores: Score[];
  pick: string | null;
};
export type Search = {
  id: string;
  other: string;
  alignment: string | null;
  otherCheck: Check;
  pool: Check[];
  tiers: Tier[];
  pick: string | null;
  rule: 'max-value/lower-id';
};
export type Side = {
  id: string;
  original: string;
  side: number;
  use: 'original' | 'skipped' | 'failed' | 'released' | 'confirmed' | 'pending';
  stoppedBy?: number;
  check?: Check;
  cause?: string;
  carry?: { origin: string; eligible: boolean; check: Check; cause?: string };
  search?: Search;
  selection?: string;
  origin?: string;
  change?: string;
};
type Credit = { person: string; side: number; career: number; lifetime: number };
type Performance = { event: string; position: number; credits: Credit[]; injuries: string[] };
export type Resolution = {
  id: string;
  booking: string;
  alias: string;
  date: string;
  sides: Side[];
  effective?: MatchBooking;
  performance?: Performance;
  removal?: { event: string; through: string; side: number; person: string; failedSearch: string; cause: string };
};
type Scheduled = NightPlan & { id: string; town: string };
type Booking = { id: string; slot: string; version: string; plan: MatchBooking };
type Night = { date: string; live: string[]; held: string };
export type Trace = {
  bill: string;
  host: string;
  dates: Scheduled[];
  lock: { event: string; card: string; answer: string; bookings: Booking[] };
  nights: Night[];
  resolutions: Resolution[];
};

// A proposed object keeps its keys even if a second array orders it differently.
// IDs exist only inside this one trial. Engine match IDs stay as draw aliases.
export class Book {
  private refs = new WeakMap<MatchBooking, Booking>();
  constructor(
    readonly bill: string,
    card: Card,
  ) {
    let next = 0;
    for (const m of card.matches) {
      need(!this.refs.has(m), 'duplicate proposed object');
      const key = bill + '/proposal/' + ++next;
      this.refs.set(m, { id: key, slot: key + '/slot', version: key + '/lock', plan: structuredClone(m) });
    }
  }
  lookup(m: MatchBooking) {
    const ref = this.refs.get(m);
    need(ref, 'unbound booking');
    return ref;
  }
}

// The game replays the whole week when a decision is answered. Scratch state
// for an attempt is never shared with the next attempt.
export class Recorder {
  private dates: Scheduled[] = [];
  private host = '';
  private lock?: Trace['lock'];
  private nights: Night[] = [];
  private resolutions: Resolution[] = [];
  private current!: Resolution;
  private side!: Side;
  private day!: Night;
  private watch?: Check;
  private scoring?: Tier;
  private out = new Map<string, string>();
  private prior = new Map<string, { person: string; origin: string }>();
  private work = new WeakMap<MatchBooking, Resolution>();
  constructor(
    readonly bill: string,
    private book?: Book,
  ) {}
  schedule(host: string, nights: NightPlan[], towns: Map<string, string>) {
    this.host = host;
    this.dates = nights.map((n, i) => ({ ...n, id: this.bill + '/engagement/' + (i + 1), town: towns.get(n.day)! }));
  }
  locked(card: Card, e: SimEvent) {
    need(this.book && !this.lock && this.book.bill === this.bill, 'lock');
    this.lock = {
      event: e.id,
      card: card.id,
      answer: 'cards',
      bookings: card.matches.map((m) => this.book!.lookup(m)),
    };
  }
  enter(n: NightPlan, live: MatchBooking[]) {
    const dates = this.dates.filter((d) => d.day === n.day && d.card === n.card && d.townIndex === n.townIndex);
    need(dates.length === 1, 'ambiguous engagement');
    this.day = { date: dates[0]!.id, live: live.map((m) => this.book!.lookup(m).id), held: '' };
    this.nights.push(this.day);
  }
  show(e: SimEvent) {
    this.day.held = e.id;
  }
  begin(m: MatchBooking) {
    const booking = this.book!.lookup(m).id;
    const id = this.day.date + '@' + booking;
    this.current = {
      id,
      booking,
      alias: m.id,
      date: this.day.date,
      sides: m.wrestlers.map((original, k) => ({
        id: id + '/side/' + (k + 1) + '/' + original,
        original,
        side: k + 1,
        use: 'skipped',
      })),
    };
    this.resolutions.push(this.current);
  }
  private checking(person: string, kind: 'original' | 'other' | 'candidate' = 'candidate') {
    const skipped = ['roster', 'status', 'out'];
    if (kind === 'other') skipped.push('onCard', 'reserved');
    if (kind === 'candidate') skipped.push('visitor', 'booked', 'provisional', 'division');
    const c: Check = { person, tests: [], skipped };
    this.watch = c;
    return c;
  }
  startSide(k: number, original: string) {
    this.side = this.current.sides[k]!;
    need(this.side.original === original, 'scheduled side');
    this.side.check = this.checking(original, 'original');
  }
  // Return the exact observed outcome to preserve short-circuit evaluation.
  test(person: string, name: string, input: string | boolean, pass: boolean) {
    if (this.watch) {
      need(this.watch.person === person, 'predicate subject');
      need(this.watch.skipped.shift() === name, 'predicate order');
      this.watch.tests.push({ name, input, pass });
    }
    return pass;
  }
  private cause(id: string) {
    const injury = this.out.get(id);
    need(injury, 'unsupported unavailability');
    return injury;
  }
  original(available: boolean) {
    this.watch = undefined;
    if (available) this.side.use = 'original';
    else this.side.cause = this.cause(this.side.original);
  }
  private slot() {
    return this.current.booking + '/' + this.side.original;
  }
  carry(person: string | undefined) {
    const prev = this.prior.get(this.slot());
    need(prev?.person === person, 'carry origin');
    if (person && prev) this.side.carry = { origin: prev.origin, eligible: false, check: this.checking(person) };
  }
  carried(eligible: boolean) {
    this.watch = undefined;
    const c = this.side.carry;
    if (c) {
      c.eligible = eligible;
      if (!eligible && this.out.has(c.check.person)) c.cause = this.out.get(c.check.person);
    }
  }
  search(other: string) {
    this.side.search = {
      id: this.side.id + '/search',
      other,
      otherCheck: this.checking(other, 'other'),
      alignment: null,
      pool: [],
      tiers: [],
      pick: null,
      rule: 'max-value/lower-id',
    };
  }
  candidate(person: string) {
    this.side.search!.pool.push(this.checking(person));
    return true;
  }
  tiers(alignment: string | null, sets: Record<Tier['name'], SubCandidate[]>) {
    this.watch = undefined;
    const s = this.side.search!;
    s.alignment = alignment;
    for (const name of ['opposite', 'any'] as const)
      s.tiers.push({ name, members: structuredClone(sets[name]), state: 'skipped', scores: [], pick: null });
  }
  tier(name: Tier['name']) {
    const t = this.side.search!.tiers.find((x) => x.name === name)!;
    t.state = t.members.length ? 'offered' : 'empty';
    this.scoring = t.state === 'offered' ? t : undefined;
  }
  score(
    person: string,
    opponent: string,
    candidate: BookerRosterEntry | null,
    against: BookerRosterEntry | null,
    heat: number | null,
    value: number,
    leads: boolean,
  ) {
    need(this.scoring?.state === 'offered', 'score outside tier');
    this.scoring.scores.push(structuredClone({ person, opponent, candidate, against, heat, value, leads }));
  }
  pick(person: string | null) {
    this.scoring!.pick = person;
    this.side.search!.pick = person;
    this.scoring = undefined;
  }
  provisional(person: string, continuing: boolean) {
    this.side.selection = person;
    this.side.origin = continuing ? this.side.carry!.origin : this.side.search!.id;
    this.side.use = 'pending';
  }
  drop(e: SimEvent) {
    const r = this.current,
      side = this.side;
    side.use = 'failed';
    for (const x of r.sides) {
      if (x.use === 'pending') x.use = 'released';
      if (x.use === 'skipped') x.stoppedBy = side.side;
    }
    r.removal = {
      event: e.id,
      through: this.dates.at(-1)!.id,
      side: side.side,
      person: side.original,
      failedSearch: side.search!.id,
      cause: side.cause!,
    };
  }
  confirm(original: string, person: string, e: SimEvent) {
    const side = this.current.sides.find((x) => x.original === original);
    need(side?.origin && side.use === 'pending' && side.selection === person, 'confirmed replacement');
    side.use = 'confirmed';
    side.change = e.id;
    this.prior.set(this.current.booking + '/' + original, { person, origin: side.origin });
  }
  resolve(m: MatchBooking) {
    this.current.effective = structuredClone(m);
    this.work.set(m, this.current);
  }
  result(m: MatchBooking, index: number, event: SimEvent) {
    const r = this.work.get(m);
    need(r && !r.performance, 'actual booking');
    r.performance = { event: event.id, position: index, credits: [], injuries: [] };
  }
  credit(m: MatchBooking, person: string, career: number, lifetime: number) {
    this.work.get(m)!.performance!.credits.push({ person, side: m.wrestlers.indexOf(person) + 1, career, lifetime });
  }
  injured(m: MatchBooking, e: SimEvent, person: string, out: boolean) {
    this.work.get(m)!.performance!.injuries.push(e.id);
    if (out) this.out.set(person, e.id);
  }
  finish(): Trace {
    need(this.lock && !this.watch && !this.scoring, 'incomplete attempt');
    return {
      bill: this.bill,
      host: this.host,
      dates: this.dates,
      lock: this.lock,
      nights: this.nights,
      resolutions: this.resolutions,
    };
  }
}
