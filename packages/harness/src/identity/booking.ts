import { boutsToMatches, type Card, type WeekCards, type World, type MatchBooking } from '@payoff/engine';
import { cardSlots } from '../../../web/src/book-feud';
import { check, equal, type Slot, type Assignment, type Branch } from './schedule';

type Stage = 'proposal' | 'delete' | 'create' | 'replace' | 'reorder' | 'opponents' | 'terms' | 'approved' | 'locked';
export type Item = {
  key: string;
  id: string;
  prior: string | null;
  alias: string;
  kind: 'segment' | 'match';
  order: number;
  billing: { person: string; name: string }[];
};
export type Version = {
  id: string;
  doc: string;
  bill: string;
  schedule: string;
  stage: Stage;
  prior: string | null;
  replaces: string | null;
  card: Card;
  items: Item[];
  closed: string[];
  actor: string;
  source: string;
  coverage: string[];
};
type Observe = (stage: Stage, card: Card, links: readonly (number | null)[]) => void;
const indexes = (card: Card) => card.matches.map((_, i) => i);

// The same commands run in both games. Each command explicitly carries the
// previous slot or null for a creation. Rebuilding a card produces new objects.
// The observer never uses a pair, an alias or an array diff to infer continuity.
function edit(big: Card, branch: Branch, observe?: Observe) {
  let card = big;
  function rebuild(stage: Stage, rows: MatchBooking[], links: (number | null)[]) {
    card = { ...card, matches: boutsToMatches(card.id, cardSlots(rows)) };
    observe?.(stage, card, links);
  }
  if (branch === 'remade') {
    const [first, ...rest] = card.matches;
    rebuild('delete', rest, indexes(card).slice(1));
    rebuild('create', [structuredClone(first!), ...card.matches], [null, ...indexes(card)]);
  }
  if (branch === 'edited') {
    rebuild(
      'replace',
      [...card.matches],
      card.matches.map(() => null),
    );
    const order = indexes(card);
    [order[0], order[2]] = [2, 0];
    rebuild(
      'reorder',
      order.map((k) => card.matches[k]!),
      order,
    );
    const a = card.matches[0]!,
      b = card.matches[2]!;
    const changed = card.matches.map(
      (m, i): MatchBooking =>
        i === 0 || i === 2 ? { ...m, wrestlers: [m.wrestlers[0], (i === 0 ? b : a).wrestlers[1]] } : m,
    );
    rebuild('opponents', changed, indexes(card));
    rebuild(
      'terms',
      card.matches.map((m, i) => (i === 2 ? { ...m, minutes: m.minutes - 1 } : m)),
      indexes(card),
    );
  }
  return card;
}
export function submit(cards: WeekCards, branch: Branch, book?: Journal): WeekCards {
  check(cards.big, 'no Saturday proposal');
  book?.record('loop', 'proposal', cards.loop, []);
  book?.record('big', 'proposal', cards.big, []);
  const big = edit(cards.big, branch, (s, c, links) => book?.record('big', s, c, links));
  book?.record('loop', 'approved', cards.loop, indexes(cards.loop));
  book?.record('big', 'approved', big, indexes(big));
  return { ...cards, big };
}

export class Journal {
  readonly versions: Version[] = [];
  private last = new Map<Slot, Version>();
  private refs = new WeakMap<object, Item>();
  private counter = 0;
  constructor(
    readonly assignment: Record<Slot, Assignment>,
    private opening: World,
  ) {}
  get(obj: object) {
    const item = this.refs.get(obj);
    check(item, 'unbound production object');
    return item;
  }
  lastVersion(slot: Slot) {
    const v = this.last.get(slot);
    check(v, 'missing document');
    return v;
  }
  record(slot: Slot, stage: Stage, card: Card, links: readonly (number | null)[], event?: string) {
    const a = this.assignment[slot],
      prev = this.last.get(slot);
    const fresh = stage === 'proposal' || stage === 'replace';
    const number = this.versions.length + 1;
    const doc = fresh ? a.bill + '/doc' + number : prev!.doc;
    const id = doc + '/v' + number;
    const covered = stage === 'locked';
    if (covered) equal(card, prev!.card, 'changed on lock');
    const people = (ids: readonly string[]) =>
      ids.map((person) => {
        const w = this.opening.wrestlers[person];
        check(w, 'unqualified billing');
        return { person, name: w.ringName ?? w.name };
      });
    const entries = [
      ...card.matches.map((m, i) => ({ obj: m, billing: people(m.wrestlers), kind: 'match' as const, link: links[i] })),
      ...(card.segments ?? []).map((seg, k) => ({
        obj: seg,
        billing: people(seg.targetId ? [seg.wrestlerId, seg.targetId] : [seg.wrestlerId]),
        kind: 'segment' as const,
        link: card.matches.length + k,
      })),
    ];
    const items = entries.map(({ obj, billing, kind, link }, i): Item => {
      if (!fresh) check(link !== undefined, 'unproved continuity');
      const old = fresh || link == null ? undefined : prev!.items[link];
      if (!fresh && link != null) check(old?.kind === kind, 'bad slot');
      if (covered) equal(this.get(obj).id, old?.id, 'lock reference');
      const key = old?.key ?? doc + '/booking' + ++this.counter;
      const item = { key, id: key + '/v' + number, prior: old?.id ?? null, alias: obj.id, kind, order: i, billing };
      this.refs.set(obj, item);
      return item;
    });
    const live = new Set(items.map((m) => m.key));
    check(live.size === items.length, 'one booking twice');
    const v: Version = {
      id,
      doc,
      bill: a.bill,
      schedule: a.id,
      stage,
      prior: fresh ? null : prev!.id,
      replaces: stage === 'replace' ? prev!.id : null,
      card: structuredClone(card),
      items,
      closed: prev?.items.filter((m) => !live.has(m.key)).map((m) => m.key) ?? [],
      actor: stage === 'proposal' ? this.opening.promotion!.staff.booker.id : covered ? 'engine' : 'study',
      source: event ?? (stage === 'proposal' ? 'cards' : stage),
      coverage: covered ? a.dates.map((d) => d.key) : [],
    };
    this.versions.push(v);
    this.last.set(slot, v);
  }
  lock(cards: WeekCards, event: string) {
    check(cards.big, 'missing big lock');
    this.record('loop', 'locked', cards.loop, indexes(cards.loop), event);
    this.record('big', 'locked', cards.big, indexes(cards.big), event);
  }
}
