import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import type { Championship, Incident, RecoveryPlan, WeekCards, World, tick, Relationship } from '@payoff/engine';
import { lanes, check, opening, play, run, same, type Frame } from './scenarios';

export const tickPin = '46ca41c0de8825e8fcb7d9546dbd398c7c27b2c959d81fbabf72cf4c4d5b3cb2';
type Worker = World['wrestlers'][string];
export type Trace = {
  clock: Worker;
  book: Worker;
  active: string[];
  members: string[];
  actions: { event: string; incident: Incident; plan: RecoveryPlan; before: Worker; after: Worker }[];
  cases: { incident: string; bout: string; broken: string }[];
  memory: { bout: string; before: Relationship; after: Relationship }[];
  cards: WeekCards;
  release: string | null;
  bouts: { event: string; sides: [string, string]; title: boolean }[];
  title?: {
    before: Championship;
    after: Championship;
    kind: 'crowned' | 'changed' | 'vacated' | 'defended' | 'still_vacant';
    event: string;
    bout: string | null;
  };
  feud?: {
    paused: boolean;
    start: boolean;
    end: string | null;
    before: Relationship['program'];
    after: Relationship['program'];
  };
};
export type Recorded = Frame & { trace: Trace };

// Compile a private copy. Every injection is anchored once in a pinned source.
// Even on a failed week, discard the observer before permitting the next tick.
function instrument(src: string) {
  same(createHash('sha256').update(src).digest('hex'), tickPin, 'unreviewed suspension rules');
  function insert(at: string, extra: string, prior = false) {
    check(src.split(at).length === 2, 'source anchor ' + at);
    src = src.replace(at, () => (prior ? extra + '\n' + at : at + '\n' + extra));
  }
  insert('// Away after a loser-leaves-town loss', '__wh.clock=structuredClone(wrestlers.W08);', true);

  insert('if (plan.fire) {', 'const whBefore=structuredClone(x);', true);
  insert(
    'if (plan.storyAngle && victim !== null) {',
    String.raw`
 if (plan.fire || plan.suspendWeeks>0) {
 const action=events.findLast(e=>e.payload.incident===incident.id && (e.type==='release'||e.type==='suspension') && e.payload.wrestlerId===o);
 __wh.actions.push(structuredClone({incident,plan,before:whBefore,after:x,event:action.id}));
 }`,
    true,
  );
  insert(
    'const decisions = hooks.ownerDecisions({ constants: c, view: ownerViewNow });',
    '__wh.release=decisions.release;',
  );
  insert('title = vacateTitle(title, cal.week, why);', 'const whOld=title;', true);

  insert(
    '...(characters[holder] ? { age: Math.floor(ageAt(characters[holder]!, cal.week)) } : {}) });',
    "__wh.title=structuredClone({kind:'vacated',before:whOld,after:title,event:events.at(-1).id,bout:null});",
  );
  insert(
    'const activeSet = new Set(activeRoster);',
    'Object.assign(__wh,structuredClone({book:wrestlers.W08,active:activeRoster,members:roster}));',
  );
  insert('checkCards(proposed);', '__wh.cards=structuredClone(proposed);');
  insert(
    '// The moves learn from the night:',
    'const whBout=events.at(-1).id;__wh.bouts.push({event:whBout,sides:[...m.wrestlers],title:!!m.title});',
    true,
  );
  insert('title = t.title;', 'const whDefending=title;', true);
  insert(
    "emit('title_defense', night.day, m.wrestlers, { ...base, holder: null, challenger: null });",
    '__wh.title=structuredClone({kind:r.kind,before:whDefending,after:title,event:events.at(-1).id,bout:whBout});',
  );
  insert(
    'const pair = [r.a, r.b];',
    "if(k==='W01|W08')__wh.feud=structuredClone({paused:paused(r.a)||paused(r.b),start:h.programStarted,end:fw?.ended??h.programEnded??null,before:r.program,after:h.program});",
  );
  // The same match object can run five times. Carry the occurrence on
  // this night's incident and on each separate set of match choices.
  insert('const newIncidents: PendingRecovery[] = [];', 'const whBroken=new WeakMap(),whChoice=new WeakMap();');
  insert(
    'offenders: outcome.offenders, booked: { winner: m.plannedWinner, finish: m.finish } });',
    'whBroken.set(incidents.at(-1),{bout:whBout,broken:events.at(-1).id});',
  );
  insert(
    'victim, crew: recipients.length + 2, decideWeek: cal.week + 1, verifying: false });',
    '__wh.cases.push({...whBroken.get(inc),incident:newIncidents.at(-1).incident});',
  );
  insert(
    'matchChoices.push({ i, j, ci, cj, offenders: outcome.offenders ?? [] });',
    'whChoice.set(matchChoices.at(-1),whBout);',
  );
  const loop = 'for (const { i, j, ci, cj, offenders } of matchChoices) {';
  check(src.split(loop).length === 2, 'choice source');
  src = src.replace(loop, 'for (const whRow of matchChoices) {const {i,j,ci,cj,offenders}=whRow;');
  insert(
    '// §4.9 blown finish:',
    "if(k==='W01|W08')__wh.memory.push(structuredClone({bout:whChoice.get(whRow),before:r,after:rels[idx]}));",
    true,
  );
  return src;
}
type Game = { tick: typeof tick; attach: (v: Partial<Trace> | null) => void };
async function observer(): Promise<Game> {
  const file = fileURLToPath(new URL('../../../engine/src/sim/tick.ts', import.meta.url));
  const bundle = await build({
    stdin: {
      contents: instrument(readFileSync(file, 'utf8')),
      loader: 'ts',
      resolveDir: fileURLToPath(new URL('../../../engine/src/sim/', import.meta.url)),
    },
    banner: { js: 'let __wh;export function attach(v){__wh=v}' },
    bundle: true,
    write: false,
    platform: 'node',
    target: 'node22',
    format: 'esm',
    logLevel: 'silent',
  });
  return import(
    /* @vite-ignore */ 'data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0]!.contents).toString('base64')
  );
}
export function verifyFrame(x: Recorded, base: Frame) {
  same([x.lane, x.week, x.before], [base.lane, base.week, base.before], 'opening');
  same(x.result, base.result, 'result changed under recording');
  const t = x.trace;
  const es = base.result.events;
  same(
    t.bouts.map((b) => b.event),
    es.filter((e) => e.type === 'match_result').map((e) => e.id),
    'bout coverage',
  );
  same(
    t.actions.map((a) => a.event),
    es
      .filter((e) => e.type === 'suspension' || (e.type === 'release' && e.payload.reason === 'double_cross'))
      .map((e) => e.id),
    'action coverage',
  );
  same(
    t.title ? [t.title.event] : [],
    es.filter((e) => e.type.startsWith('title_')).map((e) => e.id),
    'title coverage',
  );
  check(t.clock && t.book && t.cards, 'missing phase');
}
export async function capture() {
  const engine = await observer();
  const all: Recorded[] = [];
  for (const lane of lanes) {
    let w = opening(lane);
    for (const control of run(lane)) {
      const trace: Partial<Trace> = { actions: [], bouts: [], cases: [], memory: [] };
      engine.attach(trace);
      try {
        const x = { ...play(lane, w, engine.tick), trace: trace as Trace };
        verifyFrame(x, control);
        all.push(x);
        w = x.result.world;
      } finally {
        engine.attach(null);
      }
    }
  }
  return all;
}
