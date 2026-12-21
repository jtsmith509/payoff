import { referenceRevision } from './baseline';
import { loadPinnedConstants } from '@payoff/constants';
import { stepWeek, takeProposal, type WeekAnswers } from '@payoff/engine';
import { NEW_GAME, PROMOTION } from '../../../web/src/scenarios';
import { request, item, expected, type TrialCase, type TrialRequest } from './protocol';

export const settings = {
  ...NEW_GAME,
  economy: { version: 2 },
  style: { featureStyle: 'balanced', rosterStyle: 'mixed' },
  premises: true,
  presence: true,
  townMemory: true,
  styleFit: true,
  settledMemory: true,
  tvOffers: true,
} as const;
export function referenceCase(
  seed: number,
  weeks: 52 | 416,
): TrialCase & { offer?: { cost: number; forecast: number } } {
  let offer: { cost: number; forecast: number } | undefined;
  const c = loadPinnedConstants();
  let { world } = PROMOTION.start(seed, c, undefined, settings);
  const requests: TrialRequest[] = [];
  const name = 'reference-' + weeks;
  const publicPage: string[] = [];
  for (let n = 1; n <= weeks; n++) {
    let answers: WeekAnswers = {};
    for (;;) {
      const step = stepWeek(world, c, answers);
      if (step.kind === 'decision') {
        const d = step.decision;
        if (n === 21 && d.kind === 'refusal' && d.situation.wrestlerId === 'C0034') {
          offer = { cost: d.situation.payoffCost, forecast: d.situation.expectedGate };
        }
        answers = takeProposal(answers, step.decision);
        continue;
      }
      if (step.kind !== 'done') throw new Error(step.message);
      const { events, facts, ledger } = step.result;
      world = step.result.world;
      const items = [
        ...events.map((e) => item(e.id, 'event', e, e.type)),
        ...facts.map((f) => {
          // A public page exposes only the in-character match claim, never the original event.
          const release =
            f.audience === 'public' && f.claim === 'match_result'
              ? JSON.stringify([n, f.matchOccurrence, f.content.winnerId, f.content.finish])
              : undefined;
          if (release) publicPage.unshift(release);
          return item(f.id, 'fact', f, 'fact', release);
        }),
        ...ledger.map((l) => item('L' + l.seq, 'ledger', l, l.account)),
      ];
      const req = request(n, n, items, { world });
      req.input = JSON.stringify(answers);
      requests.push(req);
      break;
    }
  }
  return {
    offer,
    workload: { name, requests, origin: referenceRevision.slice(0, 7) + ' / Promotion ' + seed },
    expected: expected(name, requests, { public: publicPage.slice(0, 25) }),
  };
}
