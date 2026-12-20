import { build } from 'esbuild';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve, relative } from 'node:path';
import type {
  CoopInput,
  InboxItem,
  DoubleCrossInput,
  LedgerEntry,
  MatchBooking,
  MatchOutcome,
  NightPlan,
  PendingRecovery,
  RecoveryPlan,
  RefusalInput,
  RefusalSituation,
  RngStreamState,
  stepWeek,
  takeProposal,
  WeekCards,
} from '@payoff/engine';

// One recorded career. These are trial-local keys. Never recover a missing key by
// joining on a price, a name or a position in tonight's running order.
export class TokenBook {
  private readonly refs = new WeakMap<object, Map<string, string>>();
  private next: number;
  constructor(private readonly previous?: TokenBook) {
    this.next = previous?.next ?? 0;
  }
  fork() {
    return new TokenBook(this);
  }
  private find(obj: object, kind: string): string | undefined {
    return this.refs.get(obj)?.get(kind) ?? this.previous?.find(obj, kind);
  }
  bind(obj: object, kind: string) {
    const keys = this.refs.get(obj) ?? new Map<string, string>();
    if (this.find(obj, kind)) throw Error('duplicate ' + kind);
    const id = kind + '/' + ++this.next;
    keys.set(kind, id);
    this.refs.set(obj, keys);
    return id;
  }
  get(obj: object, kind: string) {
    const id = this.find(obj, kind);
    if (!id) throw Error('unbound ' + kind);
    return id;
  }
}

type Roll<T> = { inputs: T; noise: number; sample: number; p: number; before: RngStreamState; after: RngStreamState };
export type Sources = {
  schedule: { host: string; night: NightPlan; town: string; assignment: string };
  plan: {
    answer: string;
    document: string;
    slot: string;
    card: string;
    assignment: string;
    booking: string;
    position: number;
    match: MatchBooking;
  };
  checkRoll: Roll<RefusalInput>;
  check: { event: string; booking: string; setting: string; stakes: number; personal: number; roster: number };
  refusalPolicy: { policy: string; record: number; threshold: number; choice: string };
  ownerPolicy: {
    policy: string;
    canSideline: boolean;
    canVerify: boolean;
    fire: boolean;
    beliefs: { subject: string; prior: number; account: string; finding: string | null; probability: number }[];
  };
  hold: {
    payRoll: boolean;
    threatRoll: boolean;
    choices: string[];
    event: string;
    answer: string;
    booking: string;
    hold: string;
    response: string;
    situation: RefusalSituation;
    night: number;
    sample: number;
    trailingPay: number;
    gatePerShow: number;
    nights: number;
  };
  locked: { document: string; event: string; booking: string; match: MatchBooking };
  show: { event: string; assignment: string; occurrence: string; day: string; town: string };
  gateRoll: Roll<DoubleCrossInput>;
  gate: { event: string; booking: string; hold: string; cardNight: number; scheduled: number; decision: boolean };
  finish: {
    people: string[];
    inputs: Omit<CoopInput, 'phase'>[];
    natural: boolean[];
    samples: number[];
    forced: { wrestlerId: string; cooperate: boolean };
  };
  bout: {
    slot: string;
    event: string;
    occurrence: string;
    booking: string;
    bout: string;
    match: MatchBooking;
    outcome: MatchOutcome;
  };
  deviation: { event: string; bout: string; offenders: string[] };
  impacts: {
    bout: string;
    victim: string;
    offender: string;
    shifts: { holder: string; other: string; delta: number; prior: number; after: number }[];
  };
  recordChange: { bout: string; person: string; ordinary: number; afterPenalty: number };
  incident: { case: string; bout: string; pending: PendingRecovery };
  callDraw: { truth: string; honesty: number; u: number; v: number; before: RngStreamState; after: RngStreamState };
  call: {
    event: string;
    case: string;
    contact: string;
    name: string;
    stake: string;
    report: { account: string; honest: boolean };
  };
  remedy: {
    findingRun: boolean;
    verifyRequested: boolean;
    action: string;
    answer: string;
    case: string;
    items: string[];
    plan: RecoveryPlan;
  };
  effect: { before: RngStreamState; after: RngStreamState; loyalty: number; ego: number; z1: number; z2: number };
  term: { answer: string; action: string; event: string; weeks: number; restriction: string; person: string };
  components: { rentBase: number; travelC: number; productionC: number };
  charge: { action: string; case: string; charge: string; cost: number; townId: string; crew: number; order: number };
  recovery: { answer: string; action: string; event: string };
  post: LedgerEntry & { charge: string };
  end: { event: string; scope: 'combined'; status: string; person: string; before: number };
};

// Each replay gets a scratch buffer. A partially played tick may raise a
// decision after consuming draws. Only a completed tick can supply these rows.
export class Attempt {
  routes?: InboxItem[];
  readonly data: Partial<Sources> = {};
  payRoll = false;
  threatRoll = false;
  findingRun = false;
  reasoning = false;
  beliefs: Sources['ownerPolicy']['beliefs'] = [];
  nightSample?: number;
  beforeEffect?: RngStreamState;
  draws?: { snapshot: () => RngStreamState };
  choiceSource?: object;
  shifts: Sources['impacts']['shifts'] = [];
  shifting = false;
  checking = false;
  settling = false;
  crossing = false;
  calling = false;
  constructor(
    readonly week: number,
    readonly keys: TokenBook,
    readonly replies: Map<string, string>,
  ) {}
  selected(match: MatchBooking) {
    return this.week === 21 && match.id === 'C21-B-1';
  }
  put<K extends keyof Sources>(name: K, value: Sources[K]) {
    if (this.data[name]) throw Error('unexpected second ' + name);
    this.data[name] = structuredClone(value);
  }
  booking(m: MatchBooking) {
    return this.keys.get(m, 'booking');
  }
  answer(key: string) {
    const id = this.replies.get(key);
    if (!id) throw Error('no chosen answer');
    return id;
  }
  proposal(cards: WeekCards) {
    if (this.week !== 21) return;
    const card = cards.big!;
    card.matches.forEach((m, i) => {
      if (this.selected(m))
        this.put('plan', {
          answer: this.answer('cards'),
          document: this.keys.get(card, 'document'),
          slot: this.keys.get(m, 'slot'),
          match: m,
          position: i,
          assignment: this.data.schedule!.assignment,
          card: card.id,
          booking: this.booking(m),
        });
    });
  }
}

// Compile a separate, in-memory copy of the actual producers. Each insertion
// requires one unambiguous site. No replacement formula, file on disk, global
// callback, page change or branch in the shipped engine. Only trusted checkout
// sources enter the compiler. The reference path imports the untouched game.
type Edit = [string, string];
const after = (needle: string, code: string): Edit => [needle, needle + '\n' + code];
const before = (needle: string, code: string): Edit => [needle, code + '\n' + needle];
const edits: Record<string, Edit[]> = {
  'sim/tick.ts': [
    before('const pendingNext: PendingRecovery[] =', '__s.routes=structuredClone(newItems);'),
    after(
      'const cal = calendarOf(world, world.week + 1);',
      `
   if(cal.week===21){
     const night=weekNights(cal).find(n=>n.card==='big');
     __s.put('schedule',{host:promo0.id,night,town:townAtIndex(world,night.townIndex).id,assignment:__s.keys.bind(cal,'bill')});
   }`,
    ),
    before('const f = bookerFinding({', "if(cal.week===22&&p.matchId==='C21-B-1')__s.findingRun=true;"),
    before('outcome = rng.refusal.nextFloat() < PAYOFF_RESOLVES', 'if(__s.selected(match))__s.payRoll=true;'),
    before(
      'const comply = rng.refusal.nextFloat() < threatComplyProbability',
      'if(__s.selected(match))__s.threatRoll=true;',
    ),
    after('checkCards(proposed);', '__s.proposal(proposed);'),
    before('const r = hooks.refusalCheck({', '__s.checking=__s.selected(match);'),
    after(
      'refused: r.refused, p: r.p ?? null });',
      `
    if(__s.checking)__s.put('check',{event:events.at(-1).id,booking:__s.booking(match),setting,stakes,personal:x.refusalPrecedent,roster:rosterPrecedent});
    __s.checking=false;`,
    ),
    [
      "if (!['change_finish', 'pay', 'threaten', 'call_bluff'].includes(response))",
      "const __options=['change_finish', 'pay', 'threaten', 'call_bluff']; if (!__options.includes(response))",
    ],
    [
      'const night = Math.floor(rng.refusal.nextFloat() * nightsOf(card.kind));',
      'const __sample=rng.refusal.nextFloat(); const night = Math.floor(__sample * nightsOf(card.kind)); if(__s.selected(match)) __s.nightSample=__sample;',
    ],
    after(
      'stakes, response, outcome, cost });',
      `
    if(__s.selected(match)){
     const h=calledBluffs.get(match.id);
     __s.put('hold',{payRoll:__s.payRoll,threatRoll:__s.threatRoll,choices:__options,event:events.at(-1).id,answer:__s.answer('refusal:'+match.id+':'+loser),booking:__s.booking(match),
       hold:__s.keys.bind(h,'hold'),response,situation,night:h.night,sample:__s.nightSample,trailingPay:trailingPay(loser),gatePerShow,nights:nightsOf(card.kind)});
    }`,
    ),
    after(
      "emit('cards_locked', null, [], { loop: cards.loop.id, big: cards.big?.id ?? null });",
      `
    if(cal.week===21)for(const m of cards.big.matches)if(__s.selected(m))__s.put('locked',{document:__s.keys.get(proposed.big,'document'),event:events.at(-1).id,booking:__s.booking(m),match:m});`,
    ),
    before(
      "if (night.cardKind === 'tentpole') lastTentpole =",
      `
    if(cal.week===21 && night.card==='big')__s.put('show',{event:events.at(-1).id,assignment:__s.keys.get(cal,'bill'),
      occurrence:__s.keys.bind(night,'occurrence'),day:night.day,town:town.id});`,
    ),
    before('const dc = rollDoubleCross(', '__s.crossing=__s.selected(m);'),
    after(
      'doubleCross: dc.doubleCross, p: dc.p });',
      `
    if(__s.crossing)__s.put('gate',{event:events.at(-1).id,booking:__s.booking(m),hold:__s.keys.get(bluff,'hold'),cardNight,scheduled:bluff.night,decision:dc.doubleCross});
    __s.crossing=false;`,
    ),
    before(
      '// The moves learn from the night:',
      `
    if(__s.selected(m)) __s.put('bout',{slot:__s.keys.get(locked.matches[tonight[i].index],'slot'),event:events.at(-1).id,occurrence:__s.keys.get(night,'occurrence'),booking:__s.booking(m),
       bout:__s.keys.bind(m,'bout'),match:m,outcome});`,
    ),
    after(
      'offenders: outcome.offenders, booked: { winner: m.plannedWinner, finish: m.finish } });',
      `
    if(__s.selected(m))__s.put('deviation',{event:events.at(-1).id,bout:__s.keys.get(m,'bout'),offenders:outcome.offenders});`,
    ),
    after(
      'matchChoices.push({ i, j, ci, cj, offenders: outcome.offenders ?? [] });',
      'if(__s.selected(m))__s.choiceSource=outcome.offenders;',
    ),
    before('shiftAffinity(o === i ? j : i, o, -20);', '__s.shifting=offenders===__s.choiceSource;'),
    after(
      'rels[idx] = { ...r, affinity: aff };',
      `
    if(__s.shifting)__s.shifts.push({holder,other,delta,prior:holder===r.a?r.affinity.a:r.affinity.b,after:holder===r.a?aff.a:aff.b});`,
    ),
    after(
      'shiftAffinity(promo0.staff.owner.id, o, -25);',
      `
    if(__s.shifting)__s.put('impacts',{bout:__s.data.bout.bout,victim:o===i?j:i,offender:o,shifts:__s.shifts});
    __s.shifting=false;`,
    ),
    before('if (wm.outcome.offenders?.includes(id)) db -= 35;', 'const __ordinary=db;'),
    after(
      'if (wm.outcome.offenders?.includes(id)) db -= 35;',
      `
    if(__s.selected(wm.match)&&wm.outcome.offenders?.includes(id))__s.put('recordChange',{bout:__s.keys.get(wm.match,'bout'),person:id,ordinary:__ordinary,afterPenalty:db});`,
    ),
    after(
      'crew: recipients.length + 2, decideWeek: cal.week + 1, verifying: false });',
      `
    if(__s.selected(inc.match)){
      const pending=newIncidents.at(-1);
      __s.put('incident',{case:__s.keys.bind(pending,'case'),bout:__s.keys.get(inc.match,'bout'),pending});
    }`,
    ),
    before('const a = contactAccount(', "__s.calling=cal.week===21 && p.matchId==='C21-B-1';"),
    after(
      'account: a.account, honest: a.honest, stake: tie.stake });',
      `
    if(__s.calling)__s.put('call',{event:events.at(-1).id,case:__s.keys.get(p,'case'),contact:tie.contact.id,name:tie.contact.name,stake:tie.stake,report:a});
    __s.calling=false;`,
    ),
    after(
      'const plan = hooks.recoveryDecision({ constants: c, view, incident, items });',
      `
    __s.settling=cal.week===22 && p.matchId==='C21-B-1';
    if(__s.settling)__s.put('remedy',{findingRun:__s.findingRun,verifyRequested:!!plan.verify,action:__s.keys.bind(plan,'remedy'),answer:__s.answer('recovery:'+incident.id+':'+incident.phase),
        case:__s.keys.get(p,'case'),items:items.map(i=>i.id),plan});`,
    ),
    before(
      'const fx = suspensionEffects(',
      'if(__s.settling){__s.beforeEffect=rng.refusal.snapshot();__s.draws=rng.refusal;}',
    ),
    after(
      'doBusiness: fx.doBusiness, promoterLoyalty: fx.promoterLoyalty });',
      `
    if(__s.settling)__s.put('term',{answer:__s.data.remedy.answer,action:__s.keys.get(plan,'remedy'),event:events.at(-1).id,
        restriction:__s.keys.bind(events.at(-1),'restriction'),person:o,weeks:plan.suspendWeeks});`,
    ),
    after(
      'production(promo0.dials.production, c))) });',
      `
    if(__s.settling){
      const charge=makeItRightCosts.at(-1);
      __s.put('charge',{case:__s.keys.get(p,'case'),action:__s.keys.get(plan,'remedy'),charge:__s.keys.bind(charge,'charge'),
          order:makeItRightCosts.length-1,cost:charge.cost,townId:charge.townId,crew:p.crew});
    }`,
    ),
    after(
      "...(offenders.length ? {} : { closed: 'offenders_gone' }),\n    });",
      `
    if(__s.settling)__s.put('recovery',{event:events.at(-1).id,action:__s.keys.get(plan,'remedy'),answer:__s.data.remedy.answer});
    __s.settling=false;`,
    ),
    [
      "for (const m of makeItRightCosts) post('make_it_right', cents(-m.cost), null, m.townId);",
      `
    for (const m of makeItRightCosts) {
      post('make_it_right', cents(-m.cost), null, m.townId);
      if(cal.week===22)__s.put('post',{charge:__s.keys.get(m,'charge'),...ledger.at(-1)});
    }`,
    ],
    after(
      "emit('suspension_end', null, [id], {});",
      `
    if(cal.week===26 && id==='C0034')__s.put('end',{event:events.at(-1).id,scope:'combined',person:id,before:world.wrestlers[id].suspendedWeeksLeft,status:x.status});`,
    ),
  ],
  'sim/refusal.ts': [
    ...(['refusal', 'doubleCross'] as const).map((rule): Edit => {
      const refusal = rule === 'refusal',
        coefficient = refusal ? '0.5' : '0.8',
        flag = refusal ? 'checking' : 'crossing',
        field = refusal ? 'refused' : 'doubleCross';
      return [
        `const p = logistic(${rule}Logit(i, c) + ${coefficient} * rng.normal());\n  return { ${field}: rng.nextFloat() < p, p };`,
        `const beforeDraw=__s.${flag} ? rng.snapshot() : null;
     const logit=${rule}Logit(i,c),noise=rng.normal(),p=logistic(logit+${coefficient}*noise),sample=rng.nextFloat();
     if(__s.${flag})__s.put('${refusal ? 'checkRoll' : 'gateRoll'}',{inputs:i,before:beforeDraw,after:rng.snapshot(),noise,p,sample});
     return { ${field}: sample < p, p };`,
      ];
    }),
    before(
      'return { doBusiness: 4 + 6 * z1',
      "if(__s.settling)__s.put('effect',{before:__s.beforeEffect,after:__s.draws.snapshot(),loyalty,ego,z1,z2});",
    ),
    before(
      'return rentBase + travelC + productionC;',
      "if(__s.settling)__s.put('components',{rentBase,travelC,productionC});",
    ),
  ],
  'ai/backstage.ts': [
    [
      "case 'old_schooler': return s.doBusiness >= 50 ? 'call_bluff' : 'threaten';",
      `case 'old_schooler': {
       const threshold=50,choice=s.doBusiness>=threshold?'call_bluff':'threaten';
       if(__s?.week===21 && s.matchId==='C21-B-1')__s.put('refusalPolicy',{policy:archetype,record:s.doBusiness,threshold,choice});
       return choice;
      }`,
    ],
    before('if (findingDecides(i, c))', "__s.reasoning=__s.week===22&&i.id==='W21-Sat/C21-B-1';"),
    before(
      'return odds / (1 + odds);',
      `if(__s?.reasoning)__s.beliefs.push({subject:o,prior,account:i.accounts[o],finding:i.findings[o]??null,probability:odds/(1+odds)});`,
    ),
    after(
      'const fire = i.offenders.every((o) => believedUnreliable(o, i, c));',
      `if(__s.reasoning)__s.put('ownerPolicy',{policy:archetype,canSideline:sideline,canVerify:i.canVerify,fire,beliefs:__s.beliefs});
      __s.reasoning=false;`,
    ),
  ],
  'info/contacts.ts': [
    before('const u = rng.nextFloat(), v = rng.nextFloat();', 'const beforeDraw=__s.calling?rng.snapshot():null;'),
    before(
      'if (u < input.honesty / 100)',
      "if(__s.calling)__s.put('callDraw',{truth,honesty:input.honesty,u,v,before:beforeDraw,after:rng.snapshot()});",
    ),
  ],
  'match/resolve.ts': [
    before('const ci: boolean[] = [], cj: boolean[] = [];', 'const samples=[];'),
    [
      'ci.push(ctx.aiRng.nextFloat() < coopProbability({ ...ini, phase }, c));',
      "const first=ctx.aiRng.nextFloat();ci.push(first < coopProbability({ ...ini, phase }, c));if(phase==='finish')samples.push(first);",
    ],
    [
      'cj.push(ctx.aiRng.nextFloat() < coopProbability({ ...inj, phase }, c));',
      "const second=ctx.aiRng.nextFloat();cj.push(second < coopProbability({ ...inj, phase }, c));if(phase==='finish')samples.push(second);",
    ],
    after(
      'const f = ctx.forcedFinish;',
      "if(__s.selected(match))__s.put('finish',{people:[i,j],inputs:[ini,inj],natural:[ci[3],cj[3]],samples,forced:f});",
    ),
  ],
};
export function instrument(path: string, source: string) {
  for (const [needle, change] of edits[path] ?? []) {
    const i = source.indexOf(needle);
    if (i < 0 || source.indexOf(needle, i + 1) !== -1)
      throw Error('producer site drift ' + path + ' ' + needle.slice(0, 44));
    source = source.slice(0, i) + change + source.slice(i + needle.length);
  }
  return source;
}

export type Session = {
  attach: (attempt: Attempt | null) => void;
  stepWeek: typeof stepWeek;
  takeProposal: typeof takeProposal;
};
export async function compileSession(): Promise<Session> {
  const root = fileURLToPath(new URL('../../../engine/src/', import.meta.url));
  const visited = new Set<string>();
  const result = await build({
    entryPoints: [resolve(root, 'play/session.ts')],
    write: false,
    bundle: true,
    format: 'esm',
    target: 'node22',
    platform: 'node',
    banner: { js: 'let __s; export function attach(next){ __s=next; }' },
    logLevel: 'silent',
    plugins: [
      {
        name: 'isolated-observation',
        setup(build) {
          build.onLoad({ filter: /\.ts$/ }, ({ path }) => {
            const key = relative(root, path).replaceAll('\\', '/');
            if (!Object.hasOwn(edits, key)) return;
            visited.add(key);
            return { loader: 'ts', contents: instrument(key, readFileSync(path, 'utf8')) };
          });
        },
      },
    ],
  });
  if (visited.size !== Object.keys(edits).length) throw Error('missing producer');
  const source = Buffer.from(result.outputFiles[0]!.contents).toString('base64');
  return import(/* @vite-ignore */ 'data:text/javascript;base64,' + source);
}
