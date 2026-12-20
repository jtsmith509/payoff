import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { stepWeek, DoubleCrossInput, BuildupInput, RefusalInput } from '@payoff/engine';
import { plans, play, same, check, type Path, type Frame } from './scenarios';
export const pins = {
  'info/contacts.ts': '13ba7d0edc92d8fd8b4f2af17fa818a77735312fddd16d723a3f28f430517e9e',
  'sim/refusal.ts': '3ae2d6e9d97b1c83d1d30df363f345089e7fc9c335c66b22c73c0314977285ec',
  'match/resolve.ts': '1abb721b0866794927c3925d9028cc2fe94ccf45552862dfa5c0b4ce9c63fada',
  'match/quality.ts': '4379d498265c047ca20d41f61f98e98da9ed17ee130f716c3d086305344deea9',
  'econ/attendance-model.ts': '389c0b67cb1638f6e9784e553e5431eab40dbf3d6b6d44f1bfcc0939d6f9a544',
  'rel/relationships.ts': 'cb28660dee6d2f44f9b0ceb5ad61b4d3f4e53742f3a82701f3e29afdbefe9414',
  'sim/hooks.ts': '76abfbf6951deb25578f1439e3f02249a92670617e5d4de28195ebb375798af2',
  'sim/stipulation.ts': 'e112fef90d9e87685d867124c261c69dae54536a61aa2d2b5f8e5380cde5083d',
  'dev/ratings.ts': 'bf05a061e103ccafe0a10995b570e88111902e8a240769603bac3b95591545d4',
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

export type Trace = {
  pair: string;
  crosses: { input: DoubleCrossInput; z: number; u: number; p: number; doubleCross: boolean }[];
  reports: {
    type: 'contact_call' | 'booker_finding';
    incident: string;
    worker: string;
    source: string;
    u: number;
    v: number | null;
    account: string;
    correct: boolean;
  }[];
  applied: { incident: string; worker: string; victim: string; pair: string; personal: number; roster: number }[];
  assignments: { pair: string; prior: number | null; set: number | null }[];
  charges: { incident: string; town: string; crew: number; seq: number; amount: number }[];
  checks: {
    card: string;
    match: string;
    worker: string;
    opponent: string;
    input: RefusalInput;
    z: number;
    u: number;
    p: number;
    refused: boolean;
  }[];
  bouts: {
    day: string;
    match: string;
    plannedWinner: string | null;
    share: number;
    count: number;
    enabled: boolean;
    appeal: number;
    drawHype: number;
    matchHype: number | null;
  }[];
  growth: (BuildupInput & { built: number })[];
};
export type Observed = Frame & { trace: Trace };
type Engine = { stepWeek: typeof stepWeek; attach: (v: Trace | null) => void };
function inject(file: string, src: string) {
  const swap = (at: string, value: string) => {
    check(src.split(at).length === 2, 'observer pin ' + at);
    src = src.replace(at, () => value);
  };
  const after = (at: string, extra: string) => swap(at, at + '\n' + extra);

  if (file === 'info/contacts.ts') {
    swap(
      'const correct = rng.nextFloat() < 0.5 + 0.5 * input.lockerRoomMgmt / 100;',
      '__sample={u:rng.nextFloat(),v:null};const correct=__sample.u<0.5+0.5*input.lockerRoomMgmt/100;',
    );
    after('const u = rng.nextFloat(), v = rng.nextFloat();', '__sample={u,v};');
  }
  if (file === 'sim/refusal.ts') {
    swap(
      'const p = logistic(doubleCrossLogit(i, c) + 0.8 * rng.normal());\n  return { doubleCross: rng.nextFloat() < p, p };',
      'const z=rng.normal(),p=logistic(doubleCrossLogit(i,c)+0.8*z),u=rng.nextFloat();__rec.crosses.push({input:i,z,u,p,doubleCross:u<p});return {doubleCross:u<p,p};',
    );

    // Consume exactly the native samples even on negative tests.
    swap(
      'const p = logistic(refusalLogit(i, c) + 0.5 * rng.normal());\n  return { refused: rng.nextFloat() < p, p };',
      'const z=rng.normal(),p=logistic(refusalLogit(i,c)+0.5*z),u=rng.nextFloat();Object.assign(__rec.checks.at(-1),{input:i,z,u,p,refused:u<p});return {refused:u<p,p};',
    );
  }
  if (file === 'match/quality.ts') {
    swap(
      'return clamp(1 + 0.06 * (share * matchCount - 1) + (storyAngle ? 0.05 : 0), 0.95, 1.25);',
      'const factor=clamp(1 + 0.06 * (share * matchCount - 1) + (storyAngle ? 0.05 : 0), 0.95, 1.25);if(__hype)__hype.push(factor);return factor;',
    );
  }
  if (file === 'match/resolve.ts') {
    swap('const BUILD = build({', 'if(pairKey(i,j)===__rec.pair)__hype=[]; const BUILD = build({');
    after(
      '...(pacedMatch(match, frozen.finishes) ? { paced: true } : {}),\n  });',
      'if(__hype){if(__hype.length!==1||__rec.bouts.at(-1).match!==match.id)throw Error("match hype");__rec.bouts.at(-1).matchHype=__hype[0];__hype=null;}',
    );
  }
  if (file === 'rel/relationships.ts') {
    const arg =
      '{ exponent: e, chapter: chapter * fb * pf * (1 + (record.returnBoost ?? 0)), longTermPlanning: staff.longTermPlanning, storyAngle: rel.storyAngleWeeksLeft > 0 }';
    swap(
      'else e = buildup(' + arg + ', c);',
      'else {const input=' + arg + ';e=buildup(input,c);if(__focus)__rec.growth.push({...input,built:e});}',
    );
  }
  if (file !== 'sim/tick.ts') return src;
  after(
    'const a = contactAccount({ disposition: p.disposition[o]!, honesty: tie.contact.honesty, stake: tie.stake }, c, rng.info);',
    '__rec.reports.push({type:"contact_call",incident:p.incident,worker:o,source:tie.contact.id,...__sample,account:a.account,correct:a.honest});',
  );
  after(
    'const f = bookerFinding({ disposition: p.disposition[o]!, lockerRoomMgmt: promo0.staff.booker.grades.lockerRoomMgmt }, c, rng.info);',
    '__rec.reports.push({type:"booker_finding",incident:p.incident,worker:o,source:bookerId,...__sample,account:f.account,correct:f.correct});',
  );
  after(
    'pendingAngles.push(pairKey(o, victim));',
    '__rec.applied.push({incident:p.incident,worker:o,victim,pair:pairKey(o,victim),personal:x.refusalPrecedent,roster:rosterPrecedent});',
  );
  const set = 'if (idx !== undefined) rels[idx] = { ...rels[idx]!, storyAngleWeeksLeft: c.STORY_ANGLE_WEEKS };';
  swap(
    set,
    'const prior=rels[idx]?.storyAngleWeeksLeft??null;' +
      set +
      '__rec.assignments.push({pair:key,prior,set:rels[idx]?.storyAngleWeeksLeft??null});',
  );
  after(
    'const makeItRightCosts: Array<{ townId: string; cost: Cents; day: Weekday | null }> = [];',
    'const __cause=new WeakMap();',
  );
  after(
    'production(promo0.dials.production, c))) });',
    '__cause.set(makeItRightCosts.at(-1),{incident:p.incident,crew:p.crew});',
  );
  swap(
    "for (const m of makeItRightCosts) post('make_it_right', cents(-m.cost), null, m.townId);",
    "for(const m of makeItRightCosts){post('make_it_right', cents(-m.cost), null, m.townId);__rec.charges.push({...__cause.get(m),town:m.townId,seq:ledger.at(-1).seq,amount:m.cost});}",
  );
  swap(
    'const r = hooks.refusalCheck({',
    '__rec.checks.push({card:card.id,match:match.id,worker:loser,opponent:winner});const r = hooks.refusalCheck({',
  );
  const appeal =
    "const appealsTonight = cardAppeals({ constants: c, frozen, card, labels, shares, townId: town.id, tentpole: night.cardKind === 'tentpole', cardKind: night.cardKind });";
  swap(
    appeal,
    '__hype=[];' +
      appeal +
      'if(__hype.length!==card.length)throw Error("draw hype");card.forEach((m,k)=>{if(pairKey(...m.wrestlers)===__rec.pair)__rec.bouts.push({day:night.day,match:m.id,plannedWinner:m.plannedWinner,share:shares[k].hype,count:card.length,enabled:frozen.relationships.get(__rec.pair).storyAngle,appeal:appealsTonight[k],drawHype:__hype[k],matchHype:null});});__hype=null;',
  );
  swap('const fw = feudRules ? feudWeek({', '__focus=k===__rec.pair;const fw = feudRules ? feudWeek({');
  after(' : heatWeek(r, cal.week, record, staffForHeat, c, open);', '__focus=false;');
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
    banner: { js: 'let __sample,__rec,__hype,__focus;export function attach(t){__rec=t;__focus=false;__hype=null}' },
    plugins: [
      {
        name: 'angle-study',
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

    const traces: Trace[] = [];
    const parallel = play(path, (...args) => {
      const trace: Trace = {
        pair: plans[path].pair,
        crosses: [],
        reports: [],
        applied: [],
        assignments: [],
        charges: [],
        checks: [],
        bouts: [],
        growth: [],
      };
      engine.attach(trace);
      try {
        const answer = engine.stepWeek(...args);
        if (answer.kind === 'done') traces.push(structuredClone(trace));
        return answer;
      } finally {
        engine.attach(null);
      }
    });
    same(parallel, ordinary, 'observer changed session ' + path);
    same(traces.length, ordinary.length, 'trace population');
    return parallel.map((f, i) => ({ ...f, trace: traces[i]! }));
  };
}
