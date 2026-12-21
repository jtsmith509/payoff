import { it, expect } from 'vitest';
import { history } from '../../src/retirement/history';
import { source } from '../../src/retirement/proof';
it('links the original match and the failed search to the retirement, vacancy and crowning', () => {
  const g = history(source('injury')),
    t = g[2]!,
    x = g[3]!;
  expect(t.hits[0]).toMatchObject({
    id: 'injury/E2423',
    bout: 'injury/E2421',
    worker: 'C0011',
    dropEvent: 'injury/E2425',
    later: ['Wed', 'Thu', 'Fri'],
  });
  expect(t.focus).toMatchObject({ earned: 71443, reason: 'injury', trigger: 'injury/E2423', onRoster: true });
  expect(x.exits.find((e) => e.worker === 'C0011')).toMatchObject({
    id: 'injury/E2460',
    trigger: 'injury/E2423',
    lastWork: 'injury/E2421',
    programs: ['injury/E2514'],
  });
  expect(x.titles[0]).toMatchObject({ trigger: 'injury/E2460', id: 'injury/E2466' });
  expect(g[5]!.titles[0]!.previousVacancy).toBe('injury/E2466');
  expect(x.focus).toMatchObject({ earned: 0, onRoster: false });
});
it('keeps the source of the retirement distinct from a different worker injured in the same week', () => {
  const g = history(source('wear'));
  expect(g[2]!.focus).toMatchObject({ reason: 'drift', trigger: 'wear/40/drift/C0016' });
  expect(g[2]!.hits[0]!.worker).toBe('C0018');
  expect(g[3]!.exits[0]!.trigger).toBe('wear/40/drift/C0016');
});
it('accounts only for the loss actually charged and preserves work after a minor injury', () => {
  const a = history(source('floor'))[0]!.hits[0]!;
  expect(a.applied).toBe(8.02);
  expect(a.event.payload.drop).toBeGreaterThan(a.applied);
  const m = history(source('working'))[0]!;
  expect(m.hits[0]!.laterWork).toHaveLength(3);
  expect(m.focus.reason).toBe('injury');
});
it('keeps facts distinct from routed mail and avoids manufacturing a second exit', () => {
  const w = history(source('both'))[1]!;
  expect(w.exits).toHaveLength(1);
  expect(w.exits[0]).toMatchObject({ kind: 'retirement', competing: 'both/E2212' });
  expect(w.claims.find((v) => v.fact.claim === 'retirement')!.documents).toEqual([]);
  expect(w.claims.find((v) => v.fact.claim === 'title_vacated')!.documents[0]!.channel).toBe('sports_page');
});
