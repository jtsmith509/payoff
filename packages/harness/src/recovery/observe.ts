import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { PendingRecovery, InboxItem, Incident, stepWeek, RecoveryPlan } from '@payoff/engine';
import { check, same, play, type Lane, type Frame } from './scenarios';
export const pins = {
  'sim/tick.ts': '46ca41c0de8825e8fcb7d9546dbd398c7c27b2c959d81fbabf72cf4c4d5b3cb2',
  'play/session.ts': '0d972e627561b7e50a6ccc8518201f8df5c3a1a0e6ffff1a128c98f7e6348b51',

  'info/contacts.ts': '13ba7d0edc92d8fd8b4f2af17fa818a77735312fddd16d723a3f28f430517e9e',
  'info/channels.ts': '73912087361711088e79f12acbf2c617ed31aba7d39470f2b543c2efd75f98f4',
  'ai/backstage.ts': 'e9e868e6a438cca2b24519864a95e12f715fa96ba52760867dc1690a17309149',
  'sim/disclosure.ts': '5a365e501531c6dfe0607c0c5df7db0c0e1e62ff8302f09625038fc90c04bc9b',
};
type Trace = {
  opened: PendingRecovery[];
  pending: PendingRecovery[];
  reviews: { incident: Incident; items: InboxItem[]; roster: string[]; booker: string; grade: number }[];
  plans: { incident: string; plan: RecoveryPlan }[];
  assigned: {
    incident: string;
    subject: string;
    booker: string;
    grade: number;
    owner: string;
    disposition: unknown;
    due: number;
  }[];
  calls: {
    incident: string;
    subject: string;
    contact: string;
    honesty: number;
    stake: string;
    account: string;
    honest: boolean;
    u: number;
    v: number;
    offset: number;
  }[];
  findings: {
    incident: string;
    subject: string;
    booker: string;
    grade: number;
    disposition: unknown;
    correct: boolean;
    account: string;
    sample: number;
    offset: number;
  }[];
  room: { firedId: string; id: string; aff: number; unjust: boolean; offset: number; sample: number }[];
  charges: { incident: string; town: string; crew: number; amount: number; seq: number }[];
  deliveries: InboxItem[];
  status: string;
};
export type Observed = Frame & { trace: Trace; attempts: Trace[] };
type Suppression = 'opened' | 'subject' | 'room' | 'charge' | 'delivery' | 'sample' | 'retired' | 'pending';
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
    insert('const rng = openStreams(world.rng);', 'const __causes=new WeakMap()');
    insert(
      'crew: recipients.length + 2, decideWeek: cal.week + 1, verifying: false });',
      'if(__loss!=="opened")__rec.opened.push(structuredClone(newIncidents.at(-1)))',
    );
    insert(
      'const folded = cash < 0;',
      'if(__loss!=="pending")__rec.pending=structuredClone([...carried,...newIncidents])',
    );
    insert(
      'const plan = hooks.recoveryDecision({ constants: c, view, incident, items });',
      'if(offenders.length||__loss!=="retired")__rec.reviews.push(structuredClone({incident,items,roster,booker:bookerId,grade:promo0.staff.booker.grades.lockerRoomMgmt}))',
      true,
    );
    insert('const illegal = checkRecoveryPlan(incident.legal, plan);', '__rec.plans.push({incident:p.incident,plan})');
    insert(
      'carried.push({ ...p, decideWeek: cal.week + 1, verifying: true });',
      'for(const subject of offenders)if(__loss!=="subject"||subject!==offenders.at(-1))__rec.assigned.push({incident:p.incident,subject,booker:bookerId,grade:promo0.staff.booker.grades.lockerRoomMgmt,owner:promo0.staff.owner.id,disposition:p.disposition[subject],due:cal.week+1})',
    );
    insert(
      'const f = bookerFinding({ disposition: p.disposition[o]!, lockerRoomMgmt: promo0.staff.booker.grades.lockerRoomMgmt }, c, rng.info);',
      'if(__loss!=="sample")__rec.findings.push({incident:p.incident,subject:o,booker:bookerId,grade:promo0.staff.booker.grades.lockerRoomMgmt,disposition:p.disposition[o],...f,sample:__value,offset:rng.info.draws-2})',
    );
    swap(
      'if (rng.info.nextFloat() < rawDealChance(unjust, aff, c)) rawDeal++;',
      'const __u=rng.info.nextFloat();if(__loss!=="room")__rec.room.push({firedId,id,aff,unjust,offset:rng.info.draws-2,sample:__u}); if(__u<rawDealChance(unjust,aff,c)) rawDeal++;',
    );
    insert(
      'const a = contactAccount({ disposition: p.disposition[o]!, honesty: tie.contact.honesty, stake: tie.stake }, c, rng.info);',
      '__rec.calls.push({incident:p.incident,subject:o,contact:tie.contact.id,honesty:tie.contact.honesty,stake:tie.stake,...a,...__outside,offset:rng.info.draws-4})',
    );
    insert(
      'production(promo0.dials.production, c))) });',
      '__causes.set(makeItRightCosts.at(-1),{incident:p.incident,crew:p.crew})',
    );
    swap(
      "for (const m of makeItRightCosts) post('make_it_right', cents(-m.cost), null, m.townId);",
      "for(const m of makeItRightCosts){post('make_it_right',cents(-m.cost),null,m.townId);if(__loss!=='charge')__rec.charges.push({...__causes.get(m),town:m.townId,seq:ledger.at(-1).seq,amount:m.cost})}",
    );
    insert(
      'const pendingNext: PendingRecovery[] = folded ? [] : [...carried, ...newIncidents];',
      '__rec.deliveries=newItems.filter(i=>i.incident&&(__loss!=="delivery"||i.claim!=="case_closed"))',
    );
  }
  if (file === 'info/contacts.ts') {
    swap(
      'const correct = rng.nextFloat() < 0.5 + 0.5 * input.lockerRoomMgmt / 100;',
      'const correct=(__value=rng.nextFloat()) < 0.5 + 0.5 * input.lockerRoomMgmt / 100;',
    );
    insert('const u = rng.nextFloat(), v = rng.nextFloat();', '__outside={u,v}');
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
    banner: { js: 'let __rec,__loss,__outside,__value;export function attach(t,l){__rec=t;__loss=l}' },
    plugins: [
      {
        name: 'recovery-study',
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
        opened: [],
        pending: [],
        reviews: [],
        plans: [],
        assigned: [],
        calls: [],
        findings: [],
        room: [],
        charges: [],
        deliveries: [],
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
