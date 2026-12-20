import { build } from 'esbuild';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import type {
  LedgerEntry,
  SimEvent,
  World,
  PendingRecovery,
  stepWeek,
  takeProposal,
  Decision,
  WeekAnswers,
} from '@payoff/engine';

export function check(ok: unknown, reason: string): asserts ok {
  if (!ok) throw Error('WH05 rejected · ' + reason);
}
export function equal(a: unknown, b: unknown, reason: string) {
  check(isDeepStrictEqual(a, b), reason);
}

type Refusal = Extract<Decision, { kind: 'refusal' }>['situation'];
type Recovery = Extract<Decision, { kind: 'recovery' }>['incident'];
type Action = {
  id: string;
  use: string;
  key: string;
  event: string;
  answer: unknown;
  incident: string | null;
  match: string;
  quoted: number | null;
  outcome: string;
};
export type Charge = {
  id: string;
  issuer: string;
  week: number;
  action: string;
  use: string;
  incident: string | null;
  account: 'refusal_payoff' | 'make_it_right';
  town: string | null;
  party: string | null;
  amount: number;
  currency: 'USD';
  status: 'assessed';
  inputs: Record<string, unknown>;
};
type Discharge = { charge: string; action: string; use: string; posting: string; seq: number };
export type Movement = {
  id: string;
  book: string;
  host: string;
  charge: string | null;
  direct: string | null;
  line: LedgerEntry;
  currency: 'USD';
  before: number;
  after: number;
};
type Night = {
  day: string;
  town: string;
  price: number;
  attendance: number;
  recipients: { id: string; points: number }[];
};
export type Trace = {
  actions: Action[];
  admissions: Charge[];
  discharges: Discharge[];
  movements: Movement[];
  nights: Night[];
  payroll: { id: string; status: string; deal: NonNullable<World['wrestlers'][string]['deal']> }[];
};
export class Probe {
  readonly trace: Trace = { actions: [], admissions: [], discharges: [], movements: [], nights: [], payroll: [] };
  private tokens = new WeakMap<object, Charge>();
  private active?: Action;
  private inputs?: Record<string, unknown>;
  private source: { town: string | null; party: string | null } = { town: null, party: null };
  constructor(
    private scope: string,
    private w: World,
    private answers: WeekAnswers,
  ) {}
  private start(key: string, match: string, answer: unknown, incident: string | null, quoted: number | null) {
    check(!this.active, 'overlapping use');
    this.active = {
      id: this.scope + '/action/' + key,
      use: this.scope + '/use/' + key,
      key,
      event: '',
      answer: structuredClone(answer),
      incident,
      match,
      quoted,
      outcome: '',
    };
  }
  refusal(s: Refusal, response: string, pay: number[]) {
    const key = 'refusal:' + s.matchId + ':' + s.wrestlerId;
    equal(this.answers.refusals?.[key], response, 'response');
    this.start(key, s.matchId, response, null, s.payoffCost);
    this.source = { town: null, party: s.wrestlerId };
    this.inputs = { rule: 'payoffCost', pay, opponent: s.opponentId, cardKind: s.cardKind, finish: s.finish };
  }
  recovery(i: Recovery, plan: unknown, p: PendingRecovery, terms: Record<string, unknown>) {
    const key = 'recovery:' + i.id + ':' + i.phase;
    equal(this.answers.recoveries?.[key], plan, 'plan');
    this.start(key, p.matchId, plan, p.incident, null);
    this.source = { town: p.townId, party: null };
    this.inputs = { rule: 'makeItRightCost', crew: p.crew, ...terms };
  }
  // Called with the new queue object BEFORE the native push. A token is
  // available only by object identity, never by value, recipient or position.
  enqueue(entry: { cost: number }, expenses: Record<string, number> = {}) {
    const a = this.active;
    check(a && this.inputs && !this.tokens.has(entry), 'charge without use');
    const q: Charge = {
      id: this.scope + '/charge/' + a.key,
      action: a.id,
      use: a.use,
      issuer: this.w.promotion!.id,
      week: this.w.week + 1,
      account: a.incident ? 'make_it_right' : 'refusal_payoff',
      incident: a.incident,
      ...this.source,
      amount: -entry.cost,
      currency: 'USD',
      status: 'assessed',
      inputs: { ...this.inputs, ...expenses },
    };
    this.tokens.set(entry, q);
    this.trace.admissions.push(q);
  }
  emitted(e: SimEvent) {
    if (e.type !== 'refusal' && e.type !== 'recovery') return;
    const a = this.active;
    check(a, 'no active action');
    const p = e.payload;
    a.event = e.id;
    a.outcome = e.type === 'refusal' ? String(p.outcome) : p.fire ? 'free' : p.makeItRight ? 'restitution' : 'declined';
    this.trace.actions.push(a);
    this.active = undefined;
  }
  night(day: string, town: string, price: number, attendance: number, people: Night['recipients']) {
    this.trace.nights.push({
      day,
      town,
      price,
      attendance,
      recipients: people.map(({ id, points }) => ({ id, points })),
    });
  }
  posted(line: LedgerEntry, before: number, entry?: object) {
    const book = this.scope + '/books',
      id = book + '/' + line.seq;
    let charge: string | null = null;
    if (entry) {
      const q = this.tokens.get(entry);
      check(q, 'missing or already consumed token');
      this.tokens.delete(entry);
      charge = q.id;
      this.trace.discharges.push({ charge, action: q.action, use: q.use, posting: id, seq: line.seq });
    }
    const direct = charge
      ? null
      : [this.scope, 'terms', line.day ?? 'week', line.account, line.party ?? 'office'].join('/');
    this.trace.movements.push({
      id,
      book,
      host: this.w.promotion!.id,
      charge,
      direct,
      line: structuredClone(line),
      currency: 'USD',
      before,
      after: before + line.amount,
    });
  }
}

// Build only the study copy in memory. Unknown source revisions stop the run.
export function attachTaps(source: string) {
  function replace(needle: string, sub: string) {
    const fields = source.split(needle);
    check(fields.length === 2, 'anchor ' + needle.slice(0, 60));
    source = fields.join(sub);
  }
  function after(needle: string, add: string) {
    replace(needle, needle + add);
  }
  after(
    'const response = hooks.refusalResponse({ constants: c, view: ownerViewNow, situation });',
    '__wh?.refusal(situation,response,recentBooks.map(b=>b.pay[loser]??0));',
  );
  after(
    'const illegal = checkRecoveryPlan(incident.legal, plan);',
    '__wh?.recovery(incident,plan,p,{capacity:town.capacity,hall:hallFee(world.halls,town.capacity)??null,financialMgmt:promo0.staff.owner.grades.financialMgmt,dial:promo0.dials.production});',
  );
  const due =
    'rent(cents(0), c, hallFee(world.halls, town.capacity)), travel(p.crew, promo0.staff.owner.grades.financialMgmt, c), production(promo0.dials.production, c)';
  replace(
    'makeItRightCosts.push({ townId: town.id, day: null, cost: cents(makeItRightCost(' + due + ')) });',
    'const [rentBase,trip,prod]=[' +
      due +
      '];const entry={townId:town.id,day:null,cost:cents(makeItRightCost(rentBase,trip,prod))};__wh?.enqueue(entry,{rent:rentBase,travel:trip,production:prod});makeItRightCosts.push(entry);',
  );
  replace('cost = payoffCost(trailingPay(loser));', 'const average=trailingPay(loser);cost=payoffCost(average);');
  const guarantee = "post('guarantee', cents(-w(id).deal!.guarantee), null, null, id);";
  replace(
    guarantee,
    '{__wh?.trace.payroll.push({id,status:w(id).status,deal:structuredClone(w(id).deal)});' + guarantee + '}',
  );
  replace(
    'refusalPayoffs.push({ id: loser, cost: cents(cost) });',
    'const entry={id:loser,cost:cents(cost)};__wh?.enqueue(entry,{average});refusalPayoffs.push(entry);',
  );
  after('participants: [...participants].sort(byId), payload });', '__wh?.emitted(events.at(-1));');
  after(
    'const rev = showRevenue({ attendance, ticketPrice: price }, c);',
    '__wh?.night(night.day,town.id,price,attendance,recipients);',
  );
  replace('party: string | null = null): void => {', 'party: string | null = null, payment?:object): void => {');
  after(
    'ledger.push({ seq: ledgerSeq++, week: cal.week, day, townId, account, amount, party });',
    '__wh?.posted(ledger.at(-1),cash,payment);',
  );
  replace(
    "post('refusal_payoff', cents(-p.cost), null, null, p.id);",
    "post('refusal_payoff', cents(-p.cost), null, null, p.id,p);",
  );
  replace(
    "post('make_it_right', cents(-m.cost), null, m.townId);",
    "post('make_it_right', cents(-m.cost), null, m.townId,null,m);",
  );
  return source;
}
export type Game = { stepWeek: typeof stepWeek; takeProposal: typeof takeProposal; attach?: (x: Probe | null) => void };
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
        name: 'cash',
        setup(builder) {
          builder.onLoad({ filter: /tick\.ts$/ }, ({ path }) => {
            if (path !== file('sim/tick.ts')) return;
            loaded++;
            return { loader: 'ts', contents: attachTaps(readFileSync(path, 'utf8')) };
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
