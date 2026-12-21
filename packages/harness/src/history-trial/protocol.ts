/** Disposable study vocabulary. One operation can contain many original items. */
export type Item = { key: string; kind: string; type: string; value: unknown; release?: string };
export type TrialRequest = {
  world: string;
  branch: string;
  prior: number;
  generation: number;
  id: string;
  week: number;
  input: string;
  items: Item[];
  state: Record<string, unknown>;
  draft: unknown;
  boundary?: 'opening' | 'conversion' | 'terminal';
};
export type Receipt = { id: string; head: number };
export type Pages = Record<string, string[]>;
export type Observation = {
  head: number;
  state: TrialRequest['state'];
  draft: unknown;
  inventory: Item[];
  receipts: Receipt[];
  pages: Pages;
  version: number;
  disposableIds?: number[];
};
export type ExpectedAnswers = Observation & { name: string };
export type Workload = { name: string; origin: string; requests: TrialRequest[] };
export type TrialCase = { workload: Workload; expected: ExpectedAnswers };
export function request(
  n: number,
  week: number,
  items: Item[],
  state: TrialRequest['state'],
  draft: unknown = null,
): TrialRequest {
  return {
    world: 'study',
    branch: 'local',
    prior: n - 1,
    generation: n,
    id: 'r' + n,
    week,
    input: 'accept-' + n,
    items,
    state,
    draft,
    ...(n === 1 ? { boundary: 'opening' as const } : {}),
  };
}
export function item(key: string, kind: string, value: unknown, type = kind, release?: string): Item {
  return { key, kind, type, value, ...(release === undefined ? {} : { release }) };
}
export function expected(name: string, requests: TrialRequest[], pages: Pages): ExpectedAnswers {
  const last = requests.at(-1)!;
  return {
    name,
    head: requests.length,
    version: 1,
    state: last.state,
    draft: last.draft,
    inventory: requests.flatMap((r) => r.items),
    pages,
    receipts: requests.map((r, i) => ({ id: r.id, head: i + 1 })),
  };
}
