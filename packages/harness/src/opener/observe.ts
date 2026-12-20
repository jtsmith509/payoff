import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { stepWeek, MatchBooking, PositionLabel } from '@payoff/engine';
import { play, same, check, type Path, type Frame } from './scenarios';
export const pins = {
  'rel/promos.ts': 'ccb2483424999b77726c222246d296c7d41a1a3d437bb02341b2c3cef8abba44',
  'ai/booker.ts': '84df76da418a24ac21981ec0a2d9a509b9a4ef7c11caba1978fb40fa508f2f0d',
  'core/skewed-noise.ts': '350eafd5be10f62d3d1db783c14354fba995ba6e2c1e1f8618aebb9471dd3ce3',
  'sim/card.ts': 'a50c77300347a026b49962c1ad1d58b42a6221915019a8e0643c498b6de7719f',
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
  worth: { slot: string; match: string; opening: number; after: number }[];
  shows: {
    day: string;
    card: string;
    town: string;
    crowd: number | null;
    attendance: number;
    effective: readonly MatchBooking[];
    labels: readonly PositionLabel[];
  }[];
  segments: {
    key: string;
    day: string;
    first: string;
    anchor: string | null;
    ran: boolean;
    target: string | null;
    placed: boolean;
    opened: boolean;
    closed: boolean;
  }[];
  ratings: {
    day: string;
    match: string;
    index: number;
    winner: string;
    heat: number | null;
    opener: number | null;
    skill: number;
    z: number;
    noise: number;
    mOut: number;
    uncapped: number;
    stars: number;
  }[];
  credits: { day: string; match: string; key: string; bare: number; added: number; count: number; sum: number }[];
  exposure: {
    day: string;
    key: string;
    weight: number;
    mult: number;
    base: number;
    amount: number;
    rival: string | null;
    face: number;
    heel: number;
  }[];
};
export type Observed = Frame & { trace: Trace };
type Engine = { stepWeek: typeof stepWeek; attach: (v: Trace | null) => void };
function inject(file: string, src: string) {
  const swap = (at: string, value: string) => {
    check(src.split(at).length === 2, 'observer pin ' + at);
    src = src.replace(at, () => value);
  };

  const after = (at: string, extra: string) => swap(at, at + '\n' + extra);
  if (file === 'ai/booker.ts')
    after('const w = openingWorth(view, matches, seg, c);', '__rec.worth.push({slot:seg.id,match:m.id,...w});');
  if (file === 'core/skewed-noise.ts') after('const z = rng.normal();', 'if(__measure)__measure.z=z;');
  if (file === 'match/resolve.ts') {
    swap(
      'const mOut = M * (1 + skewedNoise(s, c, ctx.rng));',
      '__measure={};const __noise=skewedNoise(s,c,ctx.rng),__z=__measure.z;__measure=null;const mOut=M*(1+__noise);',
    );
    after('let stars = starsFrom(mOut, c);', 'const __uncapped=stars;');
    after(
      'if (blown) stars = Math.min(stars, 2);',
      '__rec.ratings.push({day:ctx.night.day,match:match.id,index:ctx.indexFromOpener,winner:match.plannedWinner,heat:ctx.heatLift??null,opener:ctx.openerLift??null,skill:s,z:__z,noise:__noise,mOut,uncapped:__uncapped,stars});',
    );
  }
  if (file !== 'sim/tick.ts') return src;
  after('const rng = openStreams(world.rng);', 'const __exposure=new WeakMap();');
  after(
    "const attendance = typeof drawn === 'number' ? drawn : drawn.attendance;",
    '__rec.shows.push({day:night.day,card:locked.id,town:town.id,crowd:crowdLift??null,attendance,effective:card,labels});',
  );
  after(
    'promoWeek.set(key, pw0);',
    'const __entry={key,day:night.day,first:card[0].id,anchor:anchor?.id??null,ran,target:target??null,placed:ran&&placed,opened:false,closed:false};__rec.segments.push(__entry);',
  );
  after('openedBy.push(key);', '__entry.opened=true;');
  after('closerLifts.set(town.id, ends.closer);', '__entry.closed=true;');
  after(
    'pw0.face += d.face; pw0.heel += d.heel;',
    '__exposure.set(weekSegments.at(-1),{day:night.day,face:d.face,heel:d.heel});',
  );
  after(
    'pw.exposure += e;',
    'const __v=__exposure.get(sg);__rec.exposure.push({day:__v.day,key:sg.key,weight:sg.wPos,mult:sg.mult,base,amount:e,rival:sg.rival??null,face:__v.face,heel:__v.heel});',
  );
  after(
    'o.stars += added; o.nights += 1;',
    '__rec.credits.push({day:night.day,match:m.id,key:k,bare,added,count:o.nights,sum:o.stars});',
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
    banner: { js: 'let __measure,__rec;export function attach(t){__rec=t;__measure=null}' },
    plugins: [
      {
        name: 'opening-promo-study',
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

    const traces = new Map<number, Trace>();
    const proposals = new Map<number, Trace['worth']>();
    const parallel = play(path, (...args) => {
      const trace: Trace = {
        worth: [],
        shows: [],
        segments: [],
        ratings: [],
        credits: [],
        exposure: [],
      };
      engine.attach(trace);
      try {
        const answer = engine.stepWeek(...args);
        const week = args[0].week + 1;
        if (answer.kind === 'decision' && answer.decision.kind === 'cards')
          proposals.set(week, structuredClone(trace.worth));
        // A completed alternative can be superseded at the same boundary.
        if (answer.kind === 'done') traces.set(week, structuredClone({ ...trace, worth: proposals.get(week)! }));
        return answer;
      } finally {
        engine.attach(null);
      }
    });
    same(parallel, ordinary, 'observer changed session ' + path);
    same(traces.size, ordinary.length, 'trace population');
    return parallel.map((f) => ({ ...f, trace: traces.get(f.week)! }));
  };
}
