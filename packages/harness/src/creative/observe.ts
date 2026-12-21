import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type {
  Alignment,
  SignatureMove,
  TitleCommission,
  Championship,
  TitleResult,
  MatchBooking,
  BookerView,
  Relationship,
  stepWeek,
  Weekday,
} from '@payoff/engine';
import { check, same, play, type Lane, type Frame } from './scenarios';
export const pins = {
  'sim/tick.ts': '46ca41c0de8825e8fcb7d9546dbd398c7c27b2c959d81fbabf72cf4c4d5b3cb2',
  'sim/title.ts': 'ec5c2a7b8a5090ef61e1df4d115e5faaa08d967c1c9d22c103690f69d1dcb9ce',
  'sim/moves.ts': 'd51ef0da0e63fb13aaf3c7889105dcdfcaa5c9dd3ac36a98e1423cf908a4eea3',
  'sim/disclosure.ts': '5a365e501531c6dfe0607c0c5df7db0c0e1e62ff8302f09625038fc90c04bc9b',
  'rel/turn.ts': '6bd7e6b36781becb29876d8a9da1b8696db8f6b558a50f03c571ef82bd1efac1',
  'rel/settled.ts': '96903e281f1add873a8b7ecc30863497d79cd635ae9bd4bfaa16c2d4b517944d',
  'play/session.ts': '0d972e627561b7e50a6ccc8518201f8df5c3a1a0e6ffff1a128c98f7e6348b51',
  'core/rng.ts': '84730d476ab96899cfde340dd14427d2da1558dbf5626fcd6d0acf41f3c500fd',
};
type Side = { id: string; alignment: Alignment; turnShare: number | null; power: number; story: number };
export type Trace = {
  status: string;
  turns: { id: string; from: Alignment; to: Alignment; prior: number | null; event: string }[];
  seeds: { id: string; move: SignatureMove; experience: number; giant: boolean }[];
  switches: { id: string; before: SignatureMove; after: SignatureMove; experience: number; event: string }[];
  pairs: {
    key: string;
    cost: number;
    pair: [string, string];
    settled: Relationship['settled'] | null;
    program: boolean;
    holder: string | null;
  }[];
  gate: { input: TitleCommission; existing: Championship | null; problems: string[] } | null;
  belt: { after: Championship; event: string } | null;
  vacancy: { after: Championship; event: string } | null;
  view: {
    roster: Pick<BookerView['roster'][number], 'id' | 'alignment' | 'turnShare'>[];
    title: BookerView['title'] | null;
  } | null;
  matches: { event: string; day: Weekday; town: string; m: MatchBooking; sides: Side[]; featured: boolean }[];
  moves: {
    event: string;
    id: string;
    move: string;
    setup: number;
    tried: boolean;
    hit: boolean;
    rec: number;
    lift: number;
    before: SignatureMove;
    after: SignatureMove;
    source: 'explicit' | 'routine';
    deciding: boolean;
    cross: string | null;
  }[];
  draws: { key: string; chance: number; u: number }[];
  resolutions: { match: string; before: Championship; after: Championship; result: TitleResult }[];
};
export type Observed = Frame & { trace: Trace; attempts: Trace[] };
export type Suppression =
  | 'turn'
  | 'switch'
  | 'seed'
  | 'cost'
  | 'gate'
  | 'commission'
  | 'held'
  | 'saved'
  | 'sample'
  | 'resolution'
  | 'vacancy';
type Engine = { attach: (t: Trace | null, loss?: Suppression) => void; stepWeek: typeof stepWeek };
// The trace lives in the in-memory copy only. Attach at the actual calculation,
// before the working variables leave scope. No extra simulation calls or draws.
function inject(file: string, src: string) {
  function insert(at: string, stmt: string, first = false) {
    check(src.split(at).length === 2, 'ambiguous observation site ' + at);
    src = src.replace(at, () => (first ? stmt + '\n' + at : at + '\n' + stmt));
  }

  function swap(at: string, to: string) {
    check(src.split(at).length === 2, 'ambiguous expression ' + at);
    src = src.replace(at, () => to);
  }
  if (file === 'sim/tick.ts') {
    insert(
      "const from = w(id).alignment, to = from === 'face' ? 'heel' : 'face';",
      'const __prior=w(id).turnedWeek??null',
    );
    insert(
      "emit('turn', null, [ownerId, id], { wrestlerId: id, from, to });",
      "if(__loss!=='turn')__rec.turns.push({id,from,to,prior:__prior,event:events.at(-1).id})",
    );
    insert(
      'x.careerMatches, townIds, cal.week);',
      "if(__loss!=='seed')__rec.seeds.push({id,move:x.move,experience:x.careerMatches,giant:x.attraction?.kind==='giant'})",
    );
    insert(
      "emit('move_change', null, [ownerId, sw.id], { wrestlerId: sw.id, from: m0.id, to: sw.move });",
      "if(__loss!=='switch')__rec.switches.push({id:sw.id,before:m0,after:w(sw.id).move,experience:w(sw.id).careerMatches,event:events.at(-1).id})",
    );
    insert(
      'const problems = commissionProblems(decisions.commission, cal.week, title, world.career);',
      "if(__loss!=='gate')__rec.gate={input:decisions.commission,existing:title??null,problems}",
    );
    insert(
      "emit('title_commissioned', null, [ownerId], { titleId: titleIdOf(title), title: title.name, crowning: title.crowning });",
      "if(__loss!=='commission')__rec.belt={after:title,event:events.at(-1).id}",
    );
    insert(
      "emit('title_vacated', null, [holder], { titleId: titleIdOf(title), title: title.name, holder, reason: why, ...(characters[holder] ? { age: Math.floor(ageAt(characters[holder]!, cal.week)) } : {}) });",
      "if(__loss!=='vacancy')__rec.vacancy={after:title,event:events.at(-1).id}",
    );
    insert(
      'const settled = settledShare(r);',
      "if(__loss!=='cost'||!r.settled)__rec.pairs.push({key:r.key,pair:[r.a,r.b],settled:r.settled??null,program:!!r.program,cost:settled,holder:title?.holder??null})",
    );
    insert(
      'const proposed = hooks.bookCards({ constants: c, calendar: cal, view, rng: rng.ai, check: checkCards });',
      '__rec.view={roster:view.roster.map(({id,alignment,turnShare})=>({id,alignment,...(turnShare!==undefined?{turnShare}:{})})),title:view.title??null}',
      true,
    );
    insert(
      '// The moves learn from the night:',
      `
const __event=events.at(-1).id
if(__loss!=="held")__rec.matches.push({event:__event,day:night.day,town:town.id,m,featured,sides:m.wrestlers.map(id=>{
const s=frozen.wrestlers[id]??w(id)
return {id,alignment:s.alignment,turnShare:s.turnShare??null,power:s.starPower,story:s.grades.storytelling.value}
})})
`,
      true,
    );
    insert(
      'const cross = townCrossing(before.towns[town.id] ?? 0, after.towns[town.id] ?? 0);',
      "if(__loss!=='saved'||t.tried)__rec.moves.push({event:__event,...t,before,after,source:m.moves?.[t.id]?'explicit':'routine',deciding:moveWin?.id===t.id,cross})",
    );
    insert(
      'title = t.title;',
      "if(__loss!=='resolution')__rec.resolutions.push({match:__event,before:title,after:t.title,result:t.result})",
      true,
    );
  }
  if (file === 'sim/moves.ts') {
    swap(
      "return new RngStream(seedKeyedStream(seed, 'move', key)).nextFloat() < chance;",
      "const u=new RngStream(seedKeyedStream(seed,'move',key)).nextFloat(); if(__loss!=='sample')__rec.draws.push({key,chance,u});return u<chance;",
    );
  }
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
    banner: { js: 'let __rec,__loss;export function attach(t,l){__rec=t;__loss=l}' },
    plugins: [
      {
        name: 'creative-study',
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
  return (lane: Lane, loss?: Suppression): Observed[] => {
    const control = play(lane);

    const weeks: Trace[][] = [];
    let calls: Trace[] = [];
    const parallel = play(lane, (...args) => {
      const trace: Trace = {
        status: '',
        turns: [],
        seeds: [],
        switches: [],
        pairs: [],
        gate: null,
        belt: null,
        vacancy: null,
        view: null,
        matches: [],
        moves: [],
        draws: [],
        resolutions: [],
      };
      engine.attach(trace, loss);
      try {
        const r = engine.stepWeek(...args);
        trace.status = r.kind;
        calls.push(trace);
        if (r.kind === 'done') {
          weeks.push(calls);
          calls = [];
        }
        return r;
      } finally {
        engine.attach(null);
      }
    });
    same(parallel, control, 'recorder affected simulation ' + lane);
    same(weeks.length, control.length, 'settlement traces');
    return control.map((f, i) => ({ ...f, attempts: weeks[i]!.slice(0, -1), trace: weeks[i]!.at(-1)! }));
  };
}
