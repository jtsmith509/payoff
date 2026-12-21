import type { ExpectedAnswers, Observation, Item, TrialRequest } from './protocol';
import { expected } from './protocol';
import { incidentCase } from './fixtures';

export type Difference = { name: string; address: string; condition: string };
export function same(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
  const keys = Object.keys(a);
  return (
    keys.length === Object.keys(b).length &&
    keys.every((k) => Object.hasOwn(b, k) && same(Reflect.get(a, k), Reflect.get(b, k)))
  );
}
// No secret values in diagnostics. Compare ordered source addresses independently of totals.
export function compareCase(e: ExpectedAnswers, o: Observation): Difference[] {
  const errors: Difference[] = [];
  const diff = (address: string, condition: string) => errors.push({ name: e.name, address, condition });
  const byKey = new Map(o.inventory.map((row) => [row.key, row]));
  for (const [i, row] of e.inventory.entries()) {
    if (!byKey.has(row.key)) diff(row.key, 'missing');
    else if (!same(row, byKey.get(row.key))) diff(row.key, 'value');
    else if (o.inventory[i]?.key !== row.key) diff(row.key, 'order');
    byKey.delete(row.key);
  }
  for (const key of byKey.keys()) diff(key, 'extra');
  if (o.inventory.length !== e.inventory.length) diff('inventory', 'length');
  for (const key of ['head', 'version', 'state', 'draft', 'receipts', 'pages'] as const)
    if (!same(e[key], o[key])) diff(key, 'value');
  return errors;
}
export function prefix(n: number) {
  const { expected: e, workload } = incidentCase();
  const count = [2, 3, 6].filter((k) => k <= n).length;
  const pages = Object.fromEntries(Object.entries(e.pages).map(([k, v]) => [k, v.slice(0, count)]));
  return n
    ? expected('incident', workload.requests.slice(0, n), pages)
    : { ...e, head: 0, inventory: [], receipts: [], state: {}, draft: null, pages };
}
export function publicPage(rows: Item[]) {
  return rows
    .filter((i) => i.release !== undefined)
    .map((i) => i.release!)
    .reverse()
    .slice(0, 25);
}
export function verifyBatch(want: TrialRequest, got: TrialRequest) {
  if (!same(want, got)) throw Error('evidence mismatch ' + want.id);
}
