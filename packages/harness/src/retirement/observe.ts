import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { World, stepWeek, Championship, LongevityWeek, LongevityWeekInput, MatchBooking } from '@payoff/engine';
import { play, same, check, type Path, type Frame } from './scenarios';
export const pins = {
  'sim/hooks.ts': '76abfbf6951deb25578f1439e3f02249a92670617e5d4de28195ebb375798af2',
  'sim/stipulation.ts': 'e112fef90d9e87685d867124c261c69dae54536a61aa2d2b5f8e5380cde5083d',
  'dev/ratings.ts': 'bf05a061e103ccafe0a10995b570e88111902e8a240769603bac3b95591545d4',
  'sim/tick.ts': '46ca41c0de8825e8fcb7d9546dbd398c7c27b2c959d81fbabf72cf4c4d5b3cb2',
  'sim/disclosure.ts': '5a365e501531c6dfe0607c0c5df7db0c0e1e62ff8302f09625038fc90c04bc9b',
  'sim/talent.ts': '1936d092edfb5fe76baf88613fa67f1c09109dce242a81ddb48345a0942b4cab',
  'sim/title.ts': 'ec5c2a7b8a5090ef61e1df4d115e5faaa08d967c1c9d22c103690f69d1dcb9ce',
  'econ/payroll.ts': '83dcc4ff7c6e549dd08087be271c42ede16428793a4647fa802f51a74651d268',
  'ai/owner.ts': 'c48d82d8c02f1bc7abaf592682fdeb7899b64f4c40ca0e86874bae8610f9c36d',
  'play/session.ts': '0d972e627561b7e50a6ccc8518201f8df5c3a1a0e6ffff1a128c98f7e6348b51',
  'info/channels.ts': '73912087361711088e79f12acbf2c617ed31aba7d39470f2b543c2efd75f98f4',
  'core/rng.ts': '84730d476ab96899cfde340dd14427d2da1558dbf5626fcd6d0acf41f3c500fd',
};

export type Trace = {
  nights: { day: string; card: string; prior: string[]; effective: readonly MatchBooking[] }[];
  searches: { day: string; match: string; out: string; kept: string | null; candidates: string[] }[];
  rolls: {
    day: string;
    match: string;
    worker: string;
    recent: number;
    constitution: number;
    multiplier: number;
    chance: number;
    u: number;
    v: number;
    drop: number | null;
  }[];
  drift: {
    worker: string;
    input: LongevityWeekInput;
    z: number;
    result: LongevityWeek;
    pendingBefore: boolean;
    pendingAfter: boolean;
  }[];
  gates: { worker: string; reason: 'retirement' | 'away' | 'tested'; draw: number | null }[];
  exits: { worker: string; retirement: boolean; departure: boolean; leaving: string | null }[];
  vacancies: { before: Championship; after: Championship }[];
  mail: World['inbox'];
};
export type Observed = Frame & { trace: Trace };
type Engine = { stepWeek: typeof stepWeek; attach: (v: Trace | null) => void };
function inject(file: string, src: string) {
  if (file !== 'sim/tick.ts' && file !== 'sim/hooks.ts') return src;
  const swap = (at: string, value: string) => {
    check(src.split(at).length === 2, 'observer pin ' + at);
    src = src.replace(at, () => value);
  };
  const after = (at: string, extra: string) => swap(at, at + '\n' + extra);

  if (file === 'sim/hooks.ts') {
    // Reuse the real two floats for each injury test, including negative outcomes.
    swap(
      'if (u < Math.min(1, injuryChance(fw.nightsLast4, fw.constitution, ctx.constants) * stipInjuryMult(ctx.match))) out.push({ wrestlerId: id, drop: injuryDrop(v) });',
      'const multiplier=stipInjuryMult(ctx.match),chance=Math.min(1,injuryChance(fw.nightsLast4,fw.constitution,ctx.constants)*multiplier),drop=u<chance?injuryDrop(v):null;__rec.rolls.push({day:ctx.night.day,match:ctx.match.id,worker:id,recent:fw.nightsLast4,constitution:fw.constitution,multiplier,chance,u,v,drop}); if(drop!==null)out.push({wrestlerId:id,drop});',
    );
    swap(
      'weeklyLongevityDrift: (ctx) => longevityWeek({ longevity: ctx.wrestler.longevity, longevityStart: ctx.wrestler.longevityStart, ageYears: ctx.ageYears, physicality: ctx.wrestler.grades.physicality.value, matches: ctx.matches, nightsWorked: ctx.nightsWorked }, ctx.rng.normal(), ctx.constants).next - ctx.wrestler.longevity,',
      'weeklyLongevityDrift:(ctx)=>{const x=ctx.wrestler,input={longevity:x.longevity,longevityStart:x.longevityStart,ageYears:ctx.ageYears,physicality:x.grades.physicality.value,matches:ctx.matches,nightsWorked:ctx.nightsWorked},z=ctx.rng.normal(),result=longevityWeek(input,z,ctx.constants);__rec.drift.push({worker:x.id,input,z,result,pendingBefore:x.pendingRetirement,pendingAfter:null});return result.next-x.longevity;},',
    );
    return src;
  }
  swap(
    'if (x.pendingRetirement) {',
    'if(x.pendingRetirement||x.pendingDeparture)__rec.exits.push({worker:id,retirement:x.pendingRetirement,departure:x.pendingDeparture,leaving:x.leaving??null});if (x.pendingRetirement) {',
  );
  swap(
    'title = vacateTitle(title, cal.week, why);',
    'const __prior=title;title = vacateTitle(title, cal.week, why);__rec.vacancies.push({before:__prior,after:title});',
  );
  swap(
    'const tonight = effectiveCard(locked, night);',
    'const __priorDrops=locked.matches.filter(m=>dropped.has(m.id)).map(m=>m.id);const tonight = effectiveCard(locked, night);__rec.nights.push({day:night.day,card:locked.id,prior:__priorDrops,effective:tonight.map(x=>x.match)});',
  );
  after(
    'const tiers = substitutionTiers(opponentAlignment, candidates);',
    '__rec.searches.push({day:night.day,match:m.id,out:orig,kept:kept??null,candidates:candidates.map(x=>x.id)});',
  );
  after(
    'drift[id] = x.longevity - before;\n      if (x.longevity < RETIREMENT_THRESHOLD) x.pendingRetirement = true;',
    '__rec.drift.at(-1).pendingAfter=x.pendingRetirement;',
  );
  swap(
    'if (x.pendingRetirement) continue;',
    'if(x.pendingRetirement||x.status==="away")__rec.gates.push({worker:id,reason:x.pendingRetirement?"retirement":"away",draw:null});if(x.pendingRetirement)continue;',
  );
  after('const u = rng.talent.nextFloat();', '__rec.gates.push({worker:id,reason:"tested",draw:u});');
  after(
    '.filter((it) => !world.inbox.some((x) => x.id === it.id));',
    '__rec.mail=newItems.filter(m=>["injured_in_match","injury_report","retirement","title_change","title_vacated","title_defense","match_dropped","program_end","departure","deal"].includes(m.claim));',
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
        name: 'retirement-study',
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
        nights: [],
        searches: [],
        rolls: [],
        drift: [],
        gates: [],
        exits: [],
        vacancies: [],
        mail: [],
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
