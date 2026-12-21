import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Deal, RenewalAnswer, StepResult, World, stepWeek } from '@payoff/engine';
import { play, same, check, type Path, type Frame } from './scenarios';
export const pins = {
  'sim/tick.ts': '46ca41c0de8825e8fcb7d9546dbd398c7c27b2c959d81fbabf72cf4c4d5b3cb2',
  'sim/disclosure.ts': '5a365e501531c6dfe0607c0c5df7db0c0e1e62ff8302f09625038fc90c04bc9b',
  'sim/talent.ts': '1936d092edfb5fe76baf88613fa67f1c09109dce242a81ddb48345a0942b4cab',
  'sim/title.ts': 'ec5c2a7b8a5090ef61e1df4d115e5faaa08d967c1c9d22c103690f69d1dcb9ce',
  'econ/payroll.ts': '83dcc4ff7c6e549dd08087be271c42ede16428793a4647fa802f51a74651d268',
  'ai/owner.ts': '7cd5d5632f1a3c440f5c956be528c3db0a35af6b1baf44241b98f4d190ff2035',
  'play/session.ts': '0d972e627561b7e50a6ccc8518201f8df5c3a1a0e6ffff1a128c98f7e6348b51',
  'info/channels.ts': '73912087361711088e79f12acbf2c617ed31aba7d39470f2b543c2efd75f98f4',
  'core/rng.ts': '84730d476ab96899cfde340dd14427d2da1558dbf5626fcd6d0acf41f3c500fd',
};
export type Round = {
  worker: string;
  from: Deal;
  ask: Deal;
  room: number;
  committed: number;
  market: number;
  answer: RenewalAnswer;
  check: { promoter: number; loyalty: number; gap: number; p: number; u: number; points: number } | null;
};
export type Trace = {
  notices: { worker: string; deal: string; ratio: number; market: number }[];
  rounds: Round[];
  raises: { worker: string; from: Deal; to: Deal; market: number }[];
  pay: {
    worker: string;
    seq: number;
    account: 'payoff' | 'guarantee';
    day: string | null;
    town: string | null;
    gate: number | null;
    amount: number;
    deal: Deal;
  }[];
  pressure: { worker: string; key: string; u: number; weeks: number; pull: number; kept: number }[];
  risk: {
    worker: string;
    deal: string;
    u: number;
    p: number;
    loyalty: number;
    longUnbooked: boolean;
    prior: string | null;
    without: number | null;
    office: string | null;
  }[];
  exits: { worker: string; leaving: string | null; deal: string; office: string | null }[];
  mail: World['inbox'];
};
export type Attempt = { call: number; status: StepResult['kind']; rounds: Round[] };
export type Observed = Frame & { trace: Trace; attempts: Attempt[] };
type Engine = { stepWeek: typeof stepWeek; attach: (v: Trace | null) => void };
function inject(file: string, src: string) {
  if (file !== 'sim/tick.ts') return src;
  const swap = (at: string, value: string) => {
    check(src.split(at).length === 2, 'observer pin ' + at);
    src = src.replace(at, () => value);
  };
  const after = (at: string, extra: string) => swap(at, at + '\n' + extra);
  after(
    'const r = worthOf(world.identity.seed, x, characters[id]!, market, payroll).guarantee / x.deal.guarantee;',
    '__rec.notices.push({worker:id,deal:x.deal.key,ratio:r,market});',
  );
  after(
    'const room = renewalRoom(ownerViewNow, id);',
    'const __round={worker:id,from,ask,room,committed,market,answer:a,check:null};__rec.rounds.push(__round);',
  );
  // Name the existing computations so the private observation consumes no second sample.
  swap(
    "const p = counterChance({ promoterLoyalty: x.promoterLoyalty, loyalty: traitValue(characters[id]!, 'loyalty'), gap: counterGap(ask, { guarantee: a.guarantee, points }, payroll) }, payroll);",
    "const __loyalty=traitValue(characters[id]!, 'loyalty'),__gap=counterGap(ask,{guarantee:a.guarantee,points},payroll); const p=counterChance({promoterLoyalty:x.promoterLoyalty,loyalty:__loyalty,gap:__gap},payroll);",
  );
  swap(
    'if (counterDraw(world.identity.seed, from.key) < p) {',
    'const __sample=counterDraw(world.identity.seed,from.key);__round.check={promoter:x.promoterLoyalty,loyalty:__loyalty,gap:__gap,p,u:__sample,points};if (__sample < p) {',
  );
  after('x.deal = ask;\n    delete x.weeksShort;', '__rec.raises.push({worker:id,from,to:ask,market});');
  swap(
    "for (const p of payments) post('payoff', cents(-p.amount), night.day, town.id, p.id);",
    "for(const p of payments){__rec.pay.push({worker:p.id,seq:ledgerSeq,account:'payoff',day:night.day,town:town.id,gate:rev.gate,amount:-p.amount,deal:w(p.id).deal});post('payoff', cents(-p.amount), night.day, town.id, p.id);}",
  );
  swap(
    "post('guarantee', cents(-w(id).deal!.guarantee), null, null, id);",
    "{__rec.pay.push({worker:id,seq:ledgerSeq,account:'guarantee',day:null,town:null,gate:null,amount:-w(id).deal!.guarantee,deal:w(id).deal});post('guarantee', cents(-w(id).deal!.guarantee), null, null, id);}",
  );
  after(
    'const kept = (x.payPull ?? 0) * (1 - payroll.UNDERPAY_FADE) + pull[id]!;',
    '__rec.pressure.push({worker:id,key:x.deal.key,u,weeks:weeksShort,pull:pull[id],kept});',
  );
  after(
    'const p = departureProbability({ promoterLoyalty: x.promoterLoyalty, bottomQuartilePay: !payroll && payRank[id]! <= 0.25, longUnbooked }, c);',
    'const __gate={worker:id,deal:x.deal.key,u,p,loyalty:x.promoterLoyalty,longUnbooked,prior:x.leaving??null,without:null,office:null};__rec.risk.push(__gate);',
  );
  swap('if (jumpedForMoney(u, p, without)) {', '__gate.without=without; if (jumpedForMoney(u, p, without)) {');
  after('const office = jumpOffice(contacts, world.identity.seed, id, x.deal.key);', '__gate.office=office?.id??null;');
  swap(
    'delete x.jumpedTo;',
    '__rec.exits.push({worker:id,leaving:leaving??null,deal:x.deal.key,office:office?.id??null});delete x.jumpedTo;',
  );
  after(
    '.filter((it) => !world.inbox.some((x) => x.id === it.id));',
    '__rec.mail=newItems.filter(m=>["deal","jumped","title_vacated","title_change"].includes(m.claim));',
  );
  return src;
}
async function isolated() {
  const path = (f: string) => fileURLToPath(new URL('../../../engine/src/' + f, import.meta.url));
  const loaded = new Set<string>();
  const bundle = await build({
    entryPoints: [path('play/session.ts')],
    platform: 'node',
    target: 'node22',
    format: 'esm',
    write: false,
    bundle: true,
    logLevel: 'silent',
    banner: { js: 'let __rec;export function attach(t){__rec=t}' },
    plugins: [
      {
        name: 'contracts-study',
        setup(builder) {
          builder.onLoad({ filter: /\.ts$/ }, (args) => {
            const f = (Object.keys(pins) as (keyof typeof pins)[]).find((k) => path(k) === args.path);
            if (!f) return;
            const src = readFileSync(args.path, 'utf8');
            same(createHash('sha256').update(src).digest('hex'), pins[f], f);
            loaded.add(f);
            return { contents: inject(f, src), loader: 'ts' };
          });
        },
      },
    ],
  });
  same(loaded.size, Object.keys(pins).length, 'incomplete build');
  return (await import(
    /* @vite-ignore */ 'data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0]!.contents).toString('base64')
  )) as Engine;
}

export async function observer() {
  const engine = await isolated();
  return (path: Path) => {
    const ordinary = play(path);
    const captures: { trace: Trace; attempts: Attempt[] }[] = [];
    let attempts: Attempt[] = [];
    const parallel = play(path, (...args) => {
      const trace: Trace = {
        notices: [],
        rounds: [],
        raises: [],
        pay: [],
        pressure: [],
        risk: [],
        exits: [],
        mail: [],
      };
      engine.attach(trace);
      try {
        const result = engine.stepWeek(...args);
        if (result.kind === 'done') {
          captures.push({ trace, attempts });
          attempts = [];
        } else attempts.push({ call: attempts.length + 1, status: result.kind, rounds: trace.rounds });
        return result;
      } finally {
        engine.attach(null);
      }
    });
    same(parallel, ordinary, 'parallel session changed ' + path);
    same(captures.length, parallel.length, 'source weeks');
    return parallel.map((f, i): Observed => ({ ...f, ...captures[i]! }));
  };
}
