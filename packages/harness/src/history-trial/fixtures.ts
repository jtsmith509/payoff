import { expected, item, request, type TrialCase } from './protocol';

// Anchors match the observed trace. Keys, missing private links and office work are synthetic.
export function incidentCase(): TrialCase {
  const requests = [
    request(
      1,
      20,
      [
        item('bill', 'schedule', { host: 'A', assignment: 'big', week: 21, docs: ['discarded', 'final'] }),
        item('cancel', 'schedule', { host: 'B', assignment: 'big', week: 21, canceled: true }),
        item('pair', 'attitude', { from: 'Jade', to: 'Rain', value: -7 }),
        ...[49, 51].map((w) =>
          item('advice' + w, 'advice', { private: w, band: 'Doubts', method: 'Old-Schooler', action: 'threaten' }),
        ),
        item('tour', 'dates', ['contest', 'removed', 'omitted', 'omitted', 'omitted']),
        item('absence', 'terms', { inherited: 8, added: 2, blocked: true }),
        item('lineage', 'runs', { feuds: ['f1', 'f2'], reigns: ['t1', null, 't2'] }),
      ],
      { roster: ['Jade', 'Rain', 'Shadow'], rng: [8, 5] },
    ),
    request(
      2,
      21,
      [
        item('plan', 'booking', { bill: 'bill', loser: 'C0034', winner: 'C0015' }),
        item('motive', 'private', { reason: 'protect standing', loss: 'plan' }),
        item('offer', 'choice', { cost: 55775, forecast: 255707.5, spent: false }),
        item('replyA', 'reply', { method: 'Player', status: 'superseded' }),
        item('replyB', 'reply', { supersedes: 'replyA', method: 'Player', status: 'accepted', choice: 'call_bluff' }),
        item('result', 'match', { decision: 'replyB', result: 'no contest', stars: 1.25 }, 'match', 'no contest'),
        item('inquiry', 'pending', { cause: 'result', investigator: 'X1' }),
      ],
      { case: 'open', rng: [2, 1] },
      { offer: 'offer', reply: 'replyB', pending: 'inquiry' },
    ),
    request(
      3,
      22,
      [
        item('term', 'suspension', { weeks: 4, cause: 'result' }),
        item('remedy', 'action', { incident: 'result' }),
        item('movement', 'cash', { amount: -137154, cause: 'remedy', seq: 1972 }),
        item('waiting', 'choice', { answer: null }),
      ],
      { case: 'suspended', remaining: 4 },
      { answer: 'A', display: 'interrupted', pending: 'waiting' },
    ),
    request(
      4,
      24,
      [item('edit', 'draft', { order: ['Jade', 'Rain'] })],
      { remaining: 2, rng: [5, 8] },
      { paused: true, pending: 'waiting' },
    ),
    request(5, 25, [item('resume', 'draft', { copy: 'edit' })], { remaining: 1 }, { pending: 'waiting' }),
    request(6, 26, [item('clear', 'clearance', { term: 'term' })], { remaining: 0 }),
    request(7, 52, [item('season', 'close', { season: 1 })], { season: 1, closed: true }),
    request(8, 53, [item('intent', 'win', { pending: 'grant1' })], { closed: true, win: true }, { proof: 'intent' }),
  ];
  requests[7]!.boundary = 'terminal';
  const pages = {
    public: ['no contest', 'no contest', 'no contest'],
    owner: ['refusal', '4 weeks', 'clearance'],
    booker: ['plan', 'plan', 'plan'],
  };
  return {
    workload: { name: 'incident', origin: 'synthetic with E1291, E1310, L1972 anchors', requests },
    expected: structuredClone(expected('incident', requests, pages)),
  };
}
