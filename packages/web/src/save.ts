/**
 * The saved game and its checks (D114, D115). A save is the world as JSON plus the scenario, this week's answers, the
 * weekly reports, the verdict and the decision draft. Everything a screen reads is checked here, so a damaged save is
 * turned away with a reason instead of breaking the page. Pure: no DOM or storage, tested directly.
 */
import type { ScenarioVerdict, ScenarioState, WeekAnswers, World } from '@payoff/engine';
import type { WeekReport } from './report';

export interface Draft { key: string; value: unknown }
export interface Save { v: 2; engine: string; world: World; scenario: ScenarioState; answers: WeekAnswers; reports: WeekReport[]; verdict: ScenarioVerdict | null; draft: Draft | null }

export interface SaveIdentity { readonly engine: string; readonly constantsHash: string; readonly rulesetVersion: string; readonly scenarioId: string }

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const isNum = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const isStr = (x: unknown): x is string => typeof x === 'string';
const isArr = Array.isArray;

function checkReport(r: unknown, k: number): void {
  const bad = (what: string) => new Error(`week report ${k + 1} is damaged (${what})`);
  if (!isObj(r)) throw bad('not a report');
  if (!isNum(r.week) || !isStr(r.label) || !isNum(r.cashBefore) || !isNum(r.cashAfter)) throw bad('week or cash');
  if (!isArr(r.nights) || !isArr(r.cancelled) || !isArr(r.items) || !isArr(r.feudsEnded ?? [])) throw bad('lists');
  for (const n of r.nights) {
    if (!isObj(n) || !isStr(n.day) || !isStr(n.town) || !isNum(n.attendance) || !isNum(n.capacity) || !isNum(n.gate) || !isArr(n.matches)) throw bad('a show night');
    for (const m of n.matches) if (!isObj(m) || !isStr(m.a) || !isStr(m.b) || !isStr(m.finish) || !isNum(m.minutes)) throw bad('a match');
  }
  for (const it of r.items) if (!isObj(it) || !isStr(it.masthead) || !isStr(it.headline) || !isStr(it.body)) throw bad('an inbox item');
}

function checkVerdict(v: unknown): void {
  if (v === null || v === undefined) return;
  if (!isObj(v) || typeof v.won !== 'boolean' || !isArr(v.goals)) throw new Error('the verdict is damaged');
  for (const g of v.goals) if (!isObj(g) || !isStr(g.label) || typeof g.met !== 'boolean' || !isStr(g.detail)) throw new Error('a goal in the verdict is damaged');
}

/** The save, if it is whole and from this build; otherwise the reason it can't be used. */
export function checkSave(raw: unknown, id: SaveIdentity): Save | string {
  try {
    if (!isObj(raw)) throw new Error('it is not a saved game');
    if (raw.v !== 2 || raw.engine !== id.engine) throw new Error('it was made by an older version of the game');
    const w = raw.world;
    if (!isObj(w) || !isObj(w.identity) || !isArr(w.towns) || !isNum(w.week) || !isObj(w.wrestlers) || !isArr(w.inbox)) throw new Error('the saved territory is incomplete');
    if (w.identity.constantsHash !== id.constantsHash || w.identity.rulesetVersion !== id.rulesetVersion) throw new Error('it was made with different rules');
    if (w.status !== 'folded' && !isObj(w.promotion)) throw new Error('the saved promotion is missing');
    const sc = raw.scenario;
    if (!isObj(sc) || sc.id !== id.scenarioId || !isNum(sc.startCash) || !isNum(sc.endWeek) || !isNum(sc.startWeek)) throw new Error('the scenario is missing');
    if (!isArr(raw.reports)) throw new Error('the saved weeks are missing');
    raw.reports.forEach(checkReport);
    if (!isObj(raw.answers)) throw new Error('this week\'s decisions are damaged');
    checkVerdict(raw.verdict);
    const draft = raw.draft;
    if (draft !== null && draft !== undefined && (!isObj(draft) || !isStr(draft.key))) throw new Error('the unsaved edit is damaged');
    return {
      v: 2, engine: id.engine, world: w as unknown as World, scenario: sc as unknown as ScenarioState, answers: raw.answers as WeekAnswers,
      reports: (raw.reports as WeekReport[]).map((r) => ({ ...r, feudsEnded: r.feudsEnded ?? [] })), verdict: (raw.verdict ?? null) as ScenarioVerdict | null, draft: (draft ?? null) as Draft | null,
    };
  } catch (e) {
    return e instanceof Error ? e.message : 'it could not be read';
  }
}
