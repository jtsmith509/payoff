import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { loadPinnedConstants } from '@payoff/constants';
import { stepWeek, tieOf, type TickResult, type World, type WeekAnswers } from '@payoff/engine';
import { check, same, type Pack } from './contract';

export type Input = { name: string; opening: World; answers: WeekAnswers; result: TickResult };
export type Probe = {
  checks: {
    bout: string;
    day: string;
    match: string;
    sides: string[];
    injuries: { wrestlerId: string; drop: number }[];
  }[];
  calls: { incident: string; about: string; contact: string; stake: string }[];
  payments: { origin: string; seq: number; amount: number }[];
};
type Fault = 'motive' | 'cause' | 'silent';
type Engine = { stepWeek: typeof stepWeek; attach: (v: Probe | null, omit?: Fault) => void };
// A separate engine build, with no prior P2 recorder installed. The only
// injections alter an out-of-band observation. The native arrays stay intact.
function instrument(src: string) {
  function change(from: string, to: string) {
    check(src.split(from).length === 2, 'observer site ' + from.slice(0, 32));
    src = src.replace(from, () => to);
  }
  function after(needle: string, statement: string) {
    change(needle, needle + '\n' + statement);
  }
  after(
    'const makeItRightCosts: Array<{ townId: string; cost: Cents; day: Weekday | null }> = [];',
    'const whKeys=new WeakMap();',
  );
  after(
    'makeItRightCosts.push({ townId: town.id, day: null, cost: cents(makeItRightCost(rent(cents(0), c, hallFee(world.halls, town.capacity)), travel(p.crew, promo0.staff.owner.grades.financialMgmt, c), production(promo0.dials.production, c))) });',
    "whKeys.set(makeItRightCosts.at(-1),'recovery:'+incident.id+':'+incident.phase);",
  );
  after(
    'refusalPayoffs.push({ id: loser, cost: cents(cost) });',
    "whKeys.set(refusalPayoffs.at(-1),'refusal:'+match.id+':'+loser);",
  );
  for (const [name, v] of [
    ['refusalPayoffs', 'p'],
    ['makeItRightCosts', 'm'],
  ] as const) {
    const line = src.split('\n').find((s) => s.includes('for (const ' + v + ' of ' + name + ') post('))!;
    check(line, 'queue');
    change(
      line,
      line.replace(') post(', ') { post(') +
        "const posted=ledger.at(-1);wh.payments.push({seq:posted.seq,amount:posted.amount,...(omit==='cause'?{}:{origin:whKeys.get(" +
        v +
        ')})});whKeys.delete(' +
        v +
        ');}',
    );
  }
  after(
    'const tie = tieOf(contacts, o);',
    "if(tie)wh.calls.push({incident:p.incident,about:o,contact:tie.contact.id,...(omit==='motive'?{}:{stake:tie.stake})});",
  );
  change('// The moves learn from the night:', 'const whBout=events.at(-1).id;\n // The moves learn from the night:');
  const roll = 'hooks.rollInjuries({ constants: c, match: m, outcome, night, frozen, rng: rng.longevity })';
  change(
    'for (const inj of ' + roll + ') {',
    'const whRoll=' +
      roll +
      "; if(omit!=='silent'||whRoll.length)wh.checks.push(structuredClone({bout:whBout,day:night.day,match:m.id,sides:m.wrestlers,injuries:whRoll})); for(const inj of whRoll){",
  );
  return src;
}
export async function probe() {
  const source = (file: string) => fileURLToPath(new URL('../../../engine/src/' + file, import.meta.url));
  let loaded = 0;
  const bundle = await build({
    entryPoints: [source('play/session.ts')],
    platform: 'node',
    target: 'node22',
    format: 'esm',
    bundle: true,
    write: false,
    logLevel: 'silent',
    banner: { js: 'let wh,omit;export function attach(v,o){wh=v;omit=o}' },
    plugins: [
      {
        name: 'wh01',
        setup(builder) {
          builder.onLoad({ filter: /tick\.ts$/ }, ({ path }) => {
            if (path !== source('sim/tick.ts')) return;
            loaded++;
            return { loader: 'ts', contents: instrument(readFileSync(path, 'utf8')) };
          });
        },
      },
    ],
  });
  same(loaded, 1, 'tick build');
  const engine: Engine = await import(
    /* @vite-ignore */ 'data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0]!.contents).toString('base64')
  );
  const c = loadPinnedConstants();
  return (x: Input, fault?: Fault) => {
    const trace: Probe = { checks: [], calls: [], payments: [] };
    const control = stepWeek(x.opening, c, x.answers);
    check(control.kind === 'done', 'untouched control');
    same(control.result, x.result, 'native result');
    engine.attach(trace, fault);
    try {
      const observed = engine.stepWeek(x.opening, c, x.answers);
      same(observed, control, 'observer changed game result');
      return trace;
    } finally {
      engine.attach(null);
    }
  };
}

// Check a second way, without the injected code or any output-derived count.
// A completed match incurs a check, including an empty outcome. For this
// fixture every contact and decision is also independently identifiable.
export function reconcile(x: Input, t: Probe) {
  const { events, ledger } = x.result;
  const matches = events.filter((e) => e.type === 'match_result');
  same(t.checks.length, matches.length, 'missing injury check');
  const found = t.checks.flatMap((r, i) => {
    const m = matches[i]!;
    same(
      [r.bout, r.match, r.day, r.sides.toSorted()],
      [m.id, m.payload.matchId, m.day, m.participants],
      'check identity',
    );
    return r.injuries.map((q) => [r.day, r.match, q.wrestlerId, q.drop]);
  });
  same(
    found,
    events.filter((e) => e.type === 'injury').map((e) => [e.day, e.payload.matchId, e.participants[0], e.payload.drop]),
    'injury outcomes',
  );
  const calls = events.filter((e) => e.type === 'contact_call');
  same(t.calls.length, calls.length, 'call inventory');
  for (const [i, c] of t.calls.entries()) {
    const p = calls[i]!.payload,
      tie = tieOf(x.opening.contacts, c.about);
    check(tie && c.stake === tie.stake && c.stake === p.stake, 'missing or invalid private stake');
    same([c.incident, c.contact, c.about], [p.incident, p.contactId, p.about], 'contact');
  }
  const origins = events.flatMap((e) => {
    const p = e.payload;
    if (e.type === 'refusal' && p.response === 'pay') return ['refusal:' + p.matchId + ':' + p.wrestlerId];
    if (e.type === 'recovery' && p.makeItRight && !p.fire) {
      const pending = x.opening.pendingRecoveries.find((a) => a.incident === p.incident);
      check(pending, 'recovery case');
      return ['recovery:' + p.incident + ':' + (pending.verifying ? 'after_finding' : 'first')];
    }
    return [];
  });
  // The engine discharges the two queues in this order, preserving each order.
  const ordered = ['refusal:', 'recovery:'].flatMap((k) => origins.filter((o) => o.startsWith(k)));
  same(
    t.payments.map((a) => a.origin),
    ordered,
    'missing or crossed payment origin',
  );
  same(
    t.payments.map((a) => [a.seq, a.amount]),
    ledger.filter((l) => ['refusal_payoff', 'make_it_right'].includes(l.account)).map((l) => [l.seq, l.amount]),
    'posting',
  );
}
export function inputs(p: Pack) {
  check(p.key === 'cash', 'cash scope');
  return p.rows
    .filter((r) => r.kind === 'opening')
    .map((row) => {
      const { name, opening } = JSON.parse(row.body);
      const members = (kind: string) =>
        p.rows.filter((r) => r.n === row.n && r.kind === kind).map((r) => JSON.parse(r.body));
      const result = {
        ...members('outcome')[0],
        events: members('event'),
        facts: members('fact'),
        ledger: members('posting').map((x) => x.line),
      };
      return { name, opening, answers: members('choices')[0].answers, result } as Input;
    });
}
