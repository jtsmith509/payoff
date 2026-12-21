import { build } from 'esbuild';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type {
  LedgerEntry,
  NightPlan,
  Card,
  SimEvent,
  MatchBooking,
  SegmentBooking,
  stepWeek,
  takeProposal,
  drawHit,
} from '@payoff/engine';
import { Journal } from './booking';
import { check, equal, scope, type Case } from './schedule';

type Show = {
  host: string;
  id: string;
  alias: string;
  event: string;
  town: string;
  day: string;
  bill: string;
  date: string;
  schedule: string;
  lock: string;
};
type Occurrence = {
  id: string;
  booking: string;
  version: string;
  kind: 'match' | 'segment';
  alias: string;
  show: string;
  event: string;
  index: number;
};
export class Probe {
  readonly shows: Show[] = [];
  readonly occurrences: Occurrence[] = [];
  readonly checks: { event: string; alias: string; version: string; booking: string; schedule: string }[] = [];
  readonly postings: { seq: number; host: string; book: string; show: string | null }[] = [];
  readonly draws: {
    input: string;
    seed: number;
    chance: number;
    hit: boolean;
    booking: string;
    show: string;
    person: string;
  }[] = [];
  private current?: Show;
  constructor(
    private plan: Case,
    private journal: Journal,
  ) {}
  schedule(nights: NightPlan[]) {
    for (const slot of ['loop', 'big'] as const) {
      const a = this.journal.assignment[slot];
      equal(
        nights.filter((n) => n.card === slot),
        a.dates.map((d) => ({ day: d.day, townIndex: d.townIndex, card: d.card, cardKind: d.cardKind })),
        'producer calendar',
      );
    }
  }
  checked(m: MatchBooking, card: Card, e: SimEvent) {
    const slot = card.kind === 'loop' ? 'loop' : 'big';
    const item = this.journal.get(m);
    this.checks.push({
      event: e.id,
      alias: m.id,
      version: item.id,
      booking: item.key,
      schedule: this.journal.assignment[slot].id,
    });
  }
  lock(cards: Parameters<Journal['lock']>[0], e: SimEvent) {
    this.journal.lock(cards, e.id);
  }
  show(night: NightPlan, card: Card, e: SimEvent) {
    const lock = this.journal.lastVersion(night.card);
    const a = this.journal.assignment[night.card];
    const d = a.dates.find((n) => n.day === night.day);
    check(d && e.showId && e.townId && lock.stage === 'locked', 'held show');
    equal(lock.card, card, 'held lock');
    this.current = {
      host: a.host,
      id: d.key + '/show',
      alias: e.showId,
      event: e.id,
      town: e.townId,
      day: night.day,
      bill: a.bill,
      date: d.key,
      schedule: a.id,
      lock: lock.id,
    };
    this.shows.push(this.current);
  }
  occurred(obj: MatchBooking | SegmentBooking, e: SimEvent) {
    const item = this.journal.get(obj);
    const show = this.current!.id;
    this.occurrences.push({
      id: show + '@' + item.key,
      booking: item.key,
      version: item.id,
      kind: item.kind,
      alias: obj.id,
      show,
      event: e.id,
      index: this.occurrences.filter((o) => o.show === show && o.kind === item.kind).length,
    });
  }
  hit(draw: typeof drawHit, m: MatchBooking, person: string, seed: number, input: string, chance: number) {
    const hit = draw(seed, input, chance);
    this.draws.push({ input, seed, chance, hit, booking: this.journal.get(m).key, show: this.current!.id, person });
    return hit;
  }
  post(row: LedgerEntry) {
    if (row.day !== null) check(this.current?.day === row.day, 'posting host');
    this.postings.push({
      seq: row.seq,
      host: this.plan.host,
      book: scope(this.plan) + '/books',
      show: row.day === null ? null : this.current!.id,
    });
  }
  finish() {
    const { shows, occurrences, checks, postings, draws } = this;
    return { shows, occurrences, checks, postings, draws };
  }
}
type Edit = [string, string];
const after = (needle: string, code: string): Edit => [needle, needle + '\n' + code];
const anchors: Edit[] = [
  [
    'const nightTown = new Map(weekNights(cal).map((n) => [n.day, townAtIndex(world, n.townIndex)!.id]));',
    'const __nights=weekNights(cal);__wh?.schedule(__nights);const nightTown=new Map(__nights.map((n)=>[n.day,townAtIndex(world,n.townIndex)!.id]));',
  ],
  after(
    'ledger.push({ seq: ledgerSeq++, week: cal.week, day, townId, account, amount, party });',
    '__wh?.post(ledger.at(-1));',
  ),
  after('refused: r.refused, p: r.p ?? null });', '__wh?.checked(match,card,events.at(-1));'),
  after(
    "emit('cards_locked', null, [], { loop: cards.loop.id, big: cards.big?.id ?? null });",
    '__wh?.lock(cards,events.at(-1));',
  ),
  after('...(crowdLift !== undefined ? { closerLift: crowdLift } : {}) });', '__wh?.show(night,locked,events.at(-1));'),
  after('targetId: seg.targetId ?? null, ran });', '__wh?.occurred(seg,events.at(-1));'),
  after('placed: ran && placed });', '__wh?.occurred(seg,events.at(-1));'),
  [
    'const hit = tried && drawHit(world.identity.seed,',
    'const hit = tried && __wh.hit(drawHit,m,id,world.identity.seed,',
  ],
  ['// The moves learn from the night:', '__wh?.occurred(m,events.at(-1));\n// The moves learn from the night:'],
];
export function instrument(source: string) {
  for (const [needle, replacement] of anchors) {
    const fields = source.split(needle);
    if (fields.length !== 2) throw Error('WH02 anchor drift ' + needle.slice(0, 42));
    source = fields.join(replacement);
  }
  return source;
}
export type Game = {
  stepWeek: typeof stepWeek;
  takeProposal: typeof takeProposal;
  attach?: (probe: Probe | null) => void;
};
export async function observe(): Promise<Game> {
  const file = (path: string) => fileURLToPath(new URL('../../../engine/src/' + path, import.meta.url));
  let loaded = 0;
  const bundle = await build({
    entryPoints: [file('play/session.ts')],
    bundle: true,
    write: false,
    platform: 'node',
    target: 'node22',
    format: 'esm',
    logLevel: 'silent',
    banner: { js: 'let __wh;export function attach(x){__wh=x}' },
    plugins: [
      {
        name: 'identity',
        setup(builder) {
          builder.onLoad({ filter: /tick\.ts$/ }, ({ path }) => {
            if (path !== file('sim/tick.ts')) return;
            loaded++;
            return { loader: 'ts', contents: instrument(readFileSync(path, 'utf8')) };
          });
        },
      },
    ],
  });
  check(loaded === 1, 'tick source');
  return import(
    /* @vite-ignore */ 'data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0]!.contents).toString('base64')
  );
}
