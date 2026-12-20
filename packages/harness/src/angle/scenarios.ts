import { isDeepStrictEqual } from 'node:util';
import {
  stepWeek,
  takeProposal,
  bookerRecoveryAdvice,
  bookerTrustLabel,
  reliabilityBelief,
  divisionOf,
  type RecoveryPlan,
  type WeekAnswers,
  type Decision,
  type TickResult,
  type World,
  type StepResult,
} from '@payoff/engine';
import { play as prior, constants, type Issue, type Frame as Parent } from '../recovery/scenarios';
import { recordView } from '../television/scenarios';

export function check(ok: unknown, why: string): asserts ok {
  if (!ok) throw Error('Angle · ' + why);
}
export function same(a: unknown, b: unknown, why: string) {
  check(isDeepStrictEqual(a, b), why);
}
function shadow(end: number) {
  return { parent: 'shadowNow', start: 21, end, pair: 'C0015|C0034', offender: 'C0034', victim: 'C0015' } as const;
}
function lab(parent: 'overlap' | 'both' | 'early' = 'overlap', end = 24) {
  return { parent, start: 24, end, pair: 'W01|W08', offender: 'W08', victim: 'W01' } as const;
}
export const plans = {
  story: shadow(31),
  town: shadow(31),
  wait: shadow(32),
  discipline: shadow(26),
  suspend: shadow(31),
  fire: shadow(23),
  advice: shadow(23),
  edit: shadow(23),
  double: lab('overlap', 26),
  refresh: lab('overlap', 26),
  showman: lab(),
  mutual: lab('both'),
  gone: lab('early'),
  missing: lab(),
  divided: lab(),
};
export type Path = keyof typeof plans;
export const paths = Object.keys(plans) as Path[];
export const rules = (p: Path) => constants(plans[p].parent);
const roots = new Map<string, Parent>();
// Cache only the earlier experiment's clean controls. The fixture incidents
// precede the window. Shadow's original Saturday is itself played here.
export function origin(path: Path) {
  const slot = plans[path].parent;
  if (!roots.has(slot)) roots.set(slot, prior(slot)[0]!);
  return structuredClone(roots.get(slot)!);
}
export function opening(path: Path) {
  const p = origin(path);
  if (plans[path].parent === 'shadowNow') return p.before;
  const w = p.result.world,
    office = w.promotion!;
  if (path === 'missing')
    return { ...w, wrestlers: { ...w.wrestlers, W01: { ...w.wrestlers.W01!, pendingRetirement: true } } };
  if (path === 'divided')
    return {
      ...w,
      divisions: { version: 1, prospects: { version: 1, from: 50, every: 15 } },
      characters: { ...w.characters, W01: { ...w.characters.W01!, division: 'women' } },
    } satisfies World;
  if (path === 'showman')
    return {
      ...w,
      promotion: { ...office, staff: { ...office.staff, owner: { ...office.staff.owner, archetype: 'showman' } } },
    } satisfies World;
  return w;
}
function plan(p: Partial<RecoveryPlan>): RecoveryPlan {
  return { storyAngle: false, suspendWeeks: 0, makeItRight: false, fire: false, ...p };
}
export type Review = Pick<Issue, 'key' | 'incident' | 'items' | 'proposal'> & {
  advice: ReturnType<typeof bookerRecoveryAdvice>;
  reply: RecoveryPlan;
  method: 'proposal' | 'script' | 'advice';
  call: number;
  beliefs: { worker: string; belief: number }[];
  label: string;
};
export type Frame = {
  path: Path;
  week: number;
  before: World;
  answers: WeekAnswers;
  calls: number;
  choices: { key: string; kind: Decision['kind']; call: number; issue: unknown; after: WeekAnswers }[];
  rejected: { call: number; attempt: WeekAnswers; answer: Extract<StepResult, { kind: 'invalid' }> }[];
  previews: { call: number; attempt: WeekAnswers; issue: unknown }[];
  reviews: Review[];
  result: TickResult;
};

function review(path: Path, before: World, d: Issue, call: number): Review {
  const { key, incident, items, proposal } = d,
    c = rules(path);
  const advice = bookerRecoveryAdvice(
    incident,
    c,
    (id) => before.wrestlers[id]?.ringName ?? before.characters[id]?.name ?? id,
    (id) => divisionOf(before.characters[id]),
  );
  const beliefs = incident.offenders.map((worker) => ({ worker, belief: reliabilityBelief(worker, incident, c) }));
  const label = bookerTrustLabel(incident.bookerAccuracy);
  let reply: RecoveryPlan;
  if (path === 'advice') reply = advice.plan;
  else if (path === 'discipline' || path === 'showman') reply = proposal;
  else if (incident.phase === 'first' && (path === 'wait' || (path === 'refresh' && incident.id.includes('Fri'))))
    reply = plan({ verify: true });
  else
    reply = plan({
      storyAngle: incident.legal.storyAngle && !['town', 'edit'].includes(path),
      makeItRight: true,
      fire: path === 'fire',
      suspendWeeks: path === 'suspend' ? 4 : 0,
    });
  return {
    key,
    incident,
    items,
    proposal,
    advice,
    reply,
    call,
    method: reply === proposal ? 'proposal' : reply === advice.plan ? 'advice' : 'script',
    beliefs,
    label,
  };
}
export function play(path: Path, step: typeof stepWeek = stepWeek, from: World = opening(path)): Frame[] {
  const frames: Frame[] = [];
  let before = from;
  while (before.week < plans[path].end) {
    const week = before.week + 1,
      choices: Frame['choices'] = [],
      reviews: Review[] = [],
      rejected: Frame['rejected'] = [],
      previews: Frame['previews'] = [];
    let answers: WeekAnswers = {},
      calls = 0;
    function run(a: WeekAnswers) {
      check(++calls < 60, 'session limit');
      return step(before, rules(path), a);
    }
    for (;;) {
      const r = run(answers);
      if (r.kind === 'done') {
        frames.push({ path, week, before, answers, calls, choices, reviews, rejected, previews, result: r.result });
        before = r.result.world;
        break;
      }
      check(r.kind === 'decision', 'unexpected rejection ' + path + '/' + week);
      const d = r.decision,
        call = calls;
      if (d.kind === 'recovery') {
        const q = review(path, before, d, call);
        const respond = (p: RecoveryPlan) => ({ ...answers, recoveries: { ...answers.recoveries, [d.key]: p } });
        function reject(p: RecoveryPlan) {
          const attempt = respond(p),
            answer = run(attempt);
          check(answer.kind === 'invalid' && answer.key === q.key, 'expected invalid plan');
          rejected.push({ attempt, answer, call: calls });
        }
        if (!q.incident.legal.storyAngle) reject(plan({ storyAngle: true }));
        if (path === 'edit') {
          reject(plan({ storyAngle: true, verify: true }));
          reject(plan({ storyAngle: true, suspendWeeks: 4, fire: true }));
          const attempt = respond(plan({ storyAngle: true, makeItRight: true })),
            trial = run(attempt);
          check(trial.kind === 'decision', 'preview');
          previews.push({ attempt, call: calls, issue: recordView(trial.decision) });
        }
        reviews.push(q);
        answers = respond(q.reply);
      } else answers = takeProposal(answers, d);
      choices.push({ key: d.key, kind: d.kind, call, issue: recordView(d), after: answers });
    }
  }
  return frames;
}

// The frozen V4.2 policy comparison is an isolated diagnostic. No writer
// treats these counterfactual accuracy values as reports from the scenario.
export function trustProbe() {
  const base = play('wait').find((f) => f.week === 23)!.reviews[0]!.incident;
  const worker = base.offenders[0]!;
  return [0.699999, 0.7, 0.700001, 0.75, 0.8, 0.849999, 0.85, 0.850001].map((accuracy) => {
    const i = {
      ...base,
      bookerAccuracy: accuracy,
      reliability: { [worker]: 'doubts' },
      accounts: { [worker]: 'unreliable' },
      findings: { [worker]: 'reliable' },
    } as const;
    return {
      accuracy,
      label: bookerTrustLabel(accuracy),
      belief: reliabilityBelief(worker, i, rules('wait')),
      advice: bookerRecoveryAdvice(i, rules('wait')),
    };
  });
}
