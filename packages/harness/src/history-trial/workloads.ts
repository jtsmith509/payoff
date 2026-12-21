import { request, item, type Item, type TrialRequest } from './protocol';
import { incidentCase } from './fixtures';

export function edited(r: TrialRequest): TrialRequest {
  const actions = ['reorder', 'reorder', 'supersede', 'reject', 'interrupted', 'withdraw', 'supersede', 'acknowledge'];
  const edits = Array.from({ length: 64 }, (_, i) =>
    item(r.id + '/edit/' + i, 'edit', {
      action: actions[i % 8],
      revision: i,
      order: i % 2 ? ['B', 'A'] : ['A', 'B'],
      previous: i ? i - 1 : null,
    }),
  );
  return { ...r, items: [...edits, ...r.items], draft: { accepted: 63 } };
}
// Scaled records are deliberately synthetic. No claim of a full engine world per host.
export function* scale(weeks: number, hosts: number) {
  for (let n = 1; n <= weeks; n++) {
    const items: Item[] = [];
    const cash: number[] = [];
    for (let h = 0; h < hosts; h++) {
      const prefix = 'p' + h + '/' + n + '/';
      const actor = 'person-' + ((Math.floor((n - 1) / 52) + h) % hosts);
      if (n % 52 === 1)
        items.push(item(prefix + 'move', 'transfer', { actor, host: h, prior: n > 1 ? (h + 1) % hosts : null }));
      for (let m = 0; m < 28; m++) {
        const key = prefix + 'bout/' + m;
        const opponent = 'opp-' + h + '-' + m;
        const occurrence = {
          host: h,
          week: n,
          day: m % 5,
          assignment: 'loop',
          slot: Math.floor(m / 5),
          actor,
          opponent,
        };
        items.push(
          item(key, 'event', { ...occurrence, finish: 'clean', stars: ((n + m) % 21) / 4 }, 'match_result'),
          item(
            key + '/fact',
            'fact',
            { event: key, subjects: [actor, opponent] },
            'fact',
            JSON.stringify([n, key, actor, 'clean']),
          ),
          item(key + '/pay', 'ledger', { account: 'payoff', amount: -5000, cause: key }, 'payoff'),
        );
        for (let j = 0; j < 5; j++)
          items.push(item(key + '/check/' + j, 'check', { ...occurrence, cause: key, step: j, passed: true }));
      }
      cash.push(1e9 - 140000 * n);
    }
    yield request(n, n, items, {
      week: n,
      hosts,
      cash,
      rng: [n, n * 7],
      roster: Array.from({ length: hosts * 40 }, (_, i) => 'person-' + i),
    });
  }
}
export function trialMatrix() {
  return [
    { name: 'incident', weeks: 8, hosts: 1, real: false, heavy: false },
    ...[52, 416].flatMap((weeks) =>
      [false, true].map((heavy) => ({
        name: (heavy ? 'edited-' : 'reference-') + weeks,
        weeks,
        hosts: 1,
        real: true,
        heavy,
      })),
    ),
    ...[520, 1300, 2600, 1560].map((weeks) => ({
      name: 'synthetic-' + weeks,
      weeks,
      hosts: weeks === 1560 ? 10 : 1,
      real: false,
      heavy: false,
    })),
  ];
}
export function* batches(spec: ReturnType<typeof trialMatrix>[number], ref: TrialRequest[]) {
  if (spec.name === 'incident') yield* incidentCase().workload.requests;
  else if (!spec.real) yield* scale(spec.weeks, spec.hosts);
  else for (const r of ref.slice(0, spec.weeks)) yield spec.heavy ? edited(r) : r;
}
