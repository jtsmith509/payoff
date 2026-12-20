import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { BroadcastPick, LedgerEntry, stepWeek, NetworkOffer, Card } from '@payoff/engine';
import { check, same, play, open, type Frame, type Lane } from './scenarios';

export const pins = {
  'sim/tick.ts': '46ca41c0de8825e8fcb7d9546dbd398c7c27b2c959d81fbabf72cf4c4d5b3cb2',
  'sim/tv.ts': '3d62a3ae63cbfd70a668964d3515d5e0b08f042aa6d4b986edcf72ccbcd81e51',
  'sim/bids.ts': '8cf9fdc0aa04b9959d7a75148e7f9bc86e83a7de076b16a0faf2a38037f5025f',
  'play/session.ts': '0d972e627561b7e50a6ccc8518201f8df5c3a1a0e6ffff1a128c98f7e6348b51',
};
export type Trace = {
  air?: { pick: BroadcastPick; pickedBy: string; protect: string[][]; card: Card };
  audience?: { raw: number; home: string; faces: string[]; familiar: number; rerunPair: boolean; rerunVoice: boolean };
  charges: (LedgerEntry & { source: string; from: number; status: string })[];
  gains: { id: string; town: string; before: number; after: number; reach: number; teach: number; gain: number }[];
  window?: { weeks: number[]; kind: string };
  counter?: number[];
  taken?: NetworkOffer;
  market?: { town: string; capacity: number; card: { wrestlers: [string, string] }[]; attendance: number };
  due?: { next: number; week: number; cash: number; due: boolean };
};
export type Observed = Frame & { trace: Trace };
type Suppression = 'quiet' | 'charge' | 'face';
type Engine = { attach: (t: Trace | null, loss?: Suppression) => void; stepWeek: typeof stepWeek };
// The trace lives in the in-memory copy only. Attach at the actual calculation,
// before the working variables leave scope. No extra simulation calls or draws.
function inject(file: string, src: string) {
  function insert(at: string, stmt: string, first = false) {
    check(src.split(at).length === 2, 'ambiguous observation site ' + at);
    src = src.replace(at, () => (first ? stmt + '\n' + at : at + '\n' + stmt));
  }
  if (file === 'sim/tick.ts') {
    insert("pickedBy: 'booker' };", '__tv.air=structuredClone({...broadcast,protect,card:cards.loop});');
    insert(
      'ledger.push({ seq: ledgerSeq++, week: cal.week, day, townId, account, amount, party });',
      "if(account==='tv_production'||account==='tv_rights') __tv.charges.push({...ledger.at(-1),...(__loss==='charge'?{}:{source:tv0.network?.id??'local'}),from:tv0.from,status:tv0.status});",
    );
    insert(
      "const attendance = typeof drawn === 'number' ? drawn : drawn.attendance;",
      'if(inMarket)__tv.market=structuredClone({town:town.id,capacity:town.capacity,card:card.map(m=>({wrestlers:m.wrestlers})),attendance});',
    );
    const due =
      'offerDue(station, tvNext, cal.week + 1, [...world.history.slice(-(HISTORY_WEEKS - 1)), weekRecord], cash)';
    check(src.split(due).length === 2, 'station check');
    src = src.replace(
      due,
      '((due)=>{if(due||__loss!=="quiet")__tv.due={next:station.next,week:cal.week+1,cash,due};return due})(' +
        due +
        ')',
    );
  }
  if (file === 'sim/tv.ts') {
    insert(
      'return Object.freeze({ week: input.week, day: input.day, townId: input.townId, pickedBy: input.pickedBy,',
      '__tv.audience={raw:audience,home,faces,familiar,rerunPair,rerunVoice};',
      true,
    );
    insert(
      '(out[id] ??= {})[t] = v + (1 - v) * Math.min(1, g * teach * r);',
      'if(__loss!=="face")__tv.gains.push({id,town:t,before:v,after:out[id][t],reach:r,teach,gain:g});',
    );
    insert(
      'const score = pool.length ? round2(pool.reduce((a, e) => a + e.audience, 0) / pool.length) : 0;',
      '__tv.window={weeks:pool.map(e=>e.week),kind};',
    );
  }
  if (file === 'sim/bids.ts') {
    insert(
      'const eps = (tv?.episodes ?? []).filter((e) => e.week >= letters && e.week <= week);',
      '__tv.counter=eps.map(e=>e.week);',
    );
    // bidsProblems also constructs a hypothetical deal. Only the last call
    // from the end-of-week handover is an agreement.
    insert('const from = week + 1, until = from + offer.weeks - 1;', '__tv.taken=structuredClone(offer);');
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
    banner: { js: 'let __tv,__loss;export function attach(t,l){__tv=t;__loss=l}' },
    plugins: [
      {
        name: 'tv-study',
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
  same(loaded.size, 4, 'incomplete build');
  return (await import(
    /* @vite-ignore */ 'data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0]!.contents).toString('base64')
  )) as Engine;
}
export async function observer() {
  const engine = await isolated();
  return (lane: Lane, loss?: Suppression): Observed[] => {
    const control = play(lane, open(lane));
    const traces: Trace[] = [];
    const parallel = play(lane, open(lane), (...args) => {
      const trace: Trace = { charges: [], gains: [] };
      engine.attach(trace, loss);
      try {
        const r = engine.stepWeek(...args);
        if (r.kind === 'done') traces.push(trace);
        return r;
      } finally {
        engine.attach(null);
      }
    });
    same(parallel, control, 'recorder affected simulation ' + lane);
    same(traces.length, control.length, 'one trace per settlement');
    return control.map((f, i) => ({ ...f, trace: traces[i]! }));
  };
}
