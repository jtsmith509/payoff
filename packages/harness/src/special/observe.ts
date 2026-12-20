import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { LedgerEntry, stepWeek, World } from '@payoff/engine';
import { check, same, play, type Frame, type Lane } from './scenarios';
type Office = NonNullable<World['promotion']>;
export const pins = {
  'sim/tick.ts': '46ca41c0de8825e8fcb7d9546dbd398c7c27b2c959d81fbabf72cf4c4d5b3cb2',
  'play/session.ts': '0d972e627561b7e50a6ccc8518201f8df5c3a1a0e6ffff1a128c98f7e6348b51',
  'sim/attraction.ts': '67968acb58317c937c90fc6b8701617049d166a7079cb54b13499bec8910e227',
  'econ/event.ts': '9abb19c7a358fcabc0141bcf7ded509e86a8f9ca368e32a58c63ba9fc8d0a2fe',
  'econ/allowance.ts': 'f2ed88366759a308b64f599a476d299d687d1103bf357d71cdb884a5ab15c61d',
};
type Trace = {
  lines: LedgerEntry[];
  hiring?: Office['allowance'] | null;
  exits: { id: string; why: string; charge: number | null; leaving: string | null }[];
  budget?: { before: Office['eventBudget']; cash: number; seq: number };
  adjust?: { rates: { raise: number; refund: number }; cash: number; seq: number };
  shows: {
    day: string;
    town: string;
    kind: string;
    card: string;
    planned: string[];
    actual: string[];
    advertised: number[];
    lockedAppeals: number[];
    promise: { spend: number; advertisedAppeal: number };
    prepaid?: number;
  }[];
  ask?: {
    local: string;
    datesLeft: number;
    askedBefore: boolean;
    bars: { house: number; stars: number; fee: number };
    first: { id: string; house: number; stars: number } | null;
  };
  fees: {
    id: string;
    day: string;
    town: string;
    seq: number;
    gate: number;
    deal: { guarantee: number; share: number; over: number };
    bonus: number;
    fee: number;
  }[];
  checks: { id: string; day: string; town: string; worked: boolean; paid: boolean; defer: boolean }[];
  payroll?: { id: string; status: string; guarantee: number | null; visitor: boolean }[];
};
export type Observed = Frame & { trace: Trace };
type Suppression = 'refund' | 'meeting' | 'exit' | 'prepaid' | 'fee' | 'skipped';
type Engine = { attach: (t: Trace | null, loss?: Suppression) => void; stepWeek: typeof stepWeek };
// The trace lives in the in-memory copy only. Attach at the actual calculation,
// before the working variables leave scope. No extra simulation calls or draws.
function inject(file: string, src: string) {
  function insert(at: string, stmt: string, first = false) {
    check(src.split(at).length === 2, 'ambiguous observation site ' + at);
    src = src.replace(at, () => (first ? stmt + '\n' + at : at + '\n' + stmt));
  }

  if (file === 'sim/tick.ts') {
    insert(
      'ledger.push({ seq: ledgerSeq++, week: cal.week, day, townId, account, amount, party });',
      "if(!(__loss==='refund'&&account==='event_budget'&&amount>0))__sp.lines.push({...ledger.at(-1)})",
    );
    insert(
      'const charge = refunded?.charged?.[id];',
      "if(__loss!=='exit')__sp.exits.push({id,why,leaving:leaving??null,charge:charge??null})",
    );
    insert('const allowance0 = refunded;', '__sp.hiring=structuredClone(allowance0??null)');
    insert('let lastTentpole = promo0.lastTentpole;', '__sp.budget={before:eventBudget,cash,seq:ledgerSeq}');
    insert('const rates = eventAdjustRates(cal, c);', '__sp.adjust={rates,cash,seq:ledgerSeq}');
    insert(
      'const emergency = card.length < c.MIN_CARD_MATCHES;',
      '__sp.shows.push(structuredClone({day:night.day,card:locked.id,kind:night.cardKind,town:town.id,planned:locked.matches.map(m=>m.id),actual:card.map(m=>m.id),promise,advertised,lockedAppeals}))',
      true,
    );
    insert(
      "const prepaid = night.cardKind === 'tentpole' && eventBudget ? eventBudget.production + eventBudget.promotion : 0;",
      "if(__loss!=='prepaid')__sp.shows.at(-1).prepaid=prepaid",
    );
    insert(
      "if (!d || !wrestledTonight.has(id) || feePaid.has(id) || (cal.isBigShowWeek && night.card !== 'big')) continue;",
      "if(d&&(!feePaid.has(id)||__loss!=='skipped'))__sp.checks.push({id,day:night.day,town:town.id,worked:wrestledTonight.has(id),paid:feePaid.has(id),defer:cal.isBigShowWeek&&night.card!=='big'})",
      true,
    );
    insert(
      "post('attraction_fee', cents(-fee), night.day, town.id, id);",
      "if(__loss!=='fee')__sp.fees.push({id,day:night.day,town:town.id,seq:ledger.at(-1).seq,gate:rev.gate,deal:d,bonus:agreed?.week===cal.week?agreed.fee:0,fee})",
    );
    insert(
      'const staff = staffSalaries(c);',
      '__sp.payroll=roster.map(id=>({id,status:w(id).status,guarantee:w(id).deal?.guarantee??null,visitor:!!w(id).attraction?.deal}))',
    );
  }
  if (file === 'sim/attraction.ts') {
    insert(
      'const r = managerAnswer({ datesLeft: left ?? Infinity, askedBefore: !!a.lossAsked, first }, a.manager);',
      "if(__loss!=='meeting')__sp.ask=structuredClone({local:ask.loss.local,datesLeft:left,askedBefore:!!a.lossAsked,bars:a.manager,first})",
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
    banner: { js: 'let __sp,__loss;export function attach(t,l){__sp=t;__loss=l}' },
    plugins: [
      {
        name: 'special-study',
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
    const traces: Trace[] = [];
    const parallel = play(lane, (...args) => {
      const trace: Trace = { lines: [], fees: [], exits: [], checks: [], shows: [] };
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
