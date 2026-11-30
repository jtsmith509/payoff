/**
 * The saved game and its checks (D114, I111). A save is the world as JSON plus the scenario, this week's answers, the
 * weekly reports, the verdict and the decision draft. Everything a screen reads is checked here, so a damaged save is
 * turned away with a reason instead of breaking the page. Pure: no DOM or storage, tested directly.
 */
import type { BoutPlan } from '@payoff/engine';
import type { ScenarioVerdict, ScenarioState, WeekAnswers, World } from '@payoff/engine';
import type { WeekReport } from './report';

/** An unsubmitted edit of one decision, bound to the week it belongs to (I114). */
export interface Draft { key: string; week: number; value: unknown }
/** `answersWeek`: the absolute week this week's answers (and draft) belong to; they apply only to that week (I114). */
/** A card being built bout by bout, saved for its week (I120): the slots, the slot being booked, how he's picking. */
export interface SavedBuildCard { slots: Array<BoutPlan | null>; active: number; pick: 'feuds' | 'wrestlers' }
export interface SavedBuild { week: number; loop?: SavedBuildCard; big?: SavedBuildCard }
export interface Save { v: 2; engine: string; world: World; scenario: ScenarioState; answers: WeekAnswers; answersWeek: number; reports: WeekReport[]; verdict: ScenarioVerdict | null; draft: Draft | null; build?: SavedBuild }

/** What `checkSave` dropped because it belonged to another week (I114, I116), for the notice on load. */
export interface Dropped { answers: boolean; draft: boolean; keptAnswers: boolean }

/** The notice for a load that dropped something, saying what was dropped and what was kept (I116). */
export function droppedNotice(d: Dropped): string {
  if (d.answers) return `Your unsubmitted decisions${d.draft ? ' and an unsaved edit' : ''} in the save belonged to another week, so this week starts from the office's proposals.`;
  return `An unsaved edit in the save belonged to another week, so it was dropped${d.keptAnswers ? '; the decisions you made this week are kept' : ''}.`;
}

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
    for (const m of n.matches) {
      if (!isObj(m) || !isStr(m.slot) || !isStr(m.a) || !isStr(m.b) || !isStr(m.finish) || !isNum(m.minutes)) throw bad('a match');
      if (!(m.winner === null || isStr(m.winner)) || typeof m.blowoff !== 'boolean' || typeof m.broken !== 'boolean') throw bad('a match');
      if (!(m.critic === null || isNum(m.critic)) || !(m.official === null || isNum(m.official))) throw bad('a match\'s ratings');
    }
  }
  for (const it of r.items) if (!isObj(it) || !isStr(it.masthead) || !isStr(it.headline) || !isStr(it.body)) throw bad('an inbox item');
  for (const c of r.cancelled as unknown[]) if (!isStr(c)) throw bad('a cancelled show');
  for (const f of (r.feudsEnded ?? []) as unknown[]) if (!isObj(f) || !isStr(f.a) || !isStr(f.b) || (f.how !== 'blowoff' && f.how !== 'apart')) throw bad('an ended feud');
  if (!(r.budget === null || r.budget === undefined || (isObj(r.budget) && isNum(r.budget.production) && isNum(r.budget.promotion)))) throw bad('the December budget');
}

function checkVerdict(v: unknown): void {
  if (v === null || v === undefined) return;
  if (!isObj(v) || typeof v.won !== 'boolean' || !isArr(v.goals)) throw new Error('the verdict is damaged');
  for (const g of v.goals) if (!isObj(g) || !isStr(g.label) || typeof g.met !== 'boolean' || !isStr(g.detail)) throw new Error('a goal in the verdict is damaged');
}

const isStrNum = (x: unknown) => x === undefined || (typeof x === 'number');
/** A saved build, if it is whole and belongs to `week`; otherwise nothing (an older save has none). */
function checkBuild(b: unknown, week: number): SavedBuild | undefined {
  if (!isObj(b) || b.week !== week) return undefined;
  const card = (c: unknown): SavedBuildCard | undefined => {
    if (!isObj(c) || !isArr(c.slots) || !isNum(c.active) || (c.pick !== 'feuds' && c.pick !== 'wrestlers')) return undefined;
    if (c.active < 0 || c.active >= c.slots.length || c.slots.length < 1 || c.slots.length > 6) return undefined;
    for (const s of c.slots) {
      if (s === null) continue;
      if (!isObj(s)) return undefined;
      if (s.wrestlers !== undefined && !(isArr(s.wrestlers) && s.wrestlers.length === 2 && s.wrestlers.every(isStr))) return undefined;
      if (s.one !== undefined && !isStr(s.one)) return undefined;
      if (!isStrNum(s.minutes) && s.minutes !== null) return undefined;
    }
    return { slots: (c.slots as Array<Record<string, unknown> | null>).map((s) => (s === null ? null : { ...s, ...(s.minutes === null ? { minutes: Number.NaN } : {}) } as BoutPlan)), active: c.active, pick: c.pick };
  };
  const loop = card(b.loop), big = card(b.big);
  return loop || big ? { week, ...(loop ? { loop } : {}), ...(big ? { big } : {}) } : undefined;
}

/** The save, if it is whole and from this build; otherwise the reason it can't be used. */
export function checkSave(raw: unknown, id: SaveIdentity): (Save & { dropped?: Dropped }) | string {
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
    // This week's answers and draft count only for the week they were made in (I114): from another week, they're dropped.
    const thisWeek = (w.week as number) + 1;
    const answersFit = raw.answersWeek === thisWeek;
    const draftFits = answersFit && isObj(draft) && draft.week === thisWeek;
    const hadAnswers = Object.keys(raw.answers as object).length > 0;
    const dropped: Dropped = { answers: !answersFit && hadAnswers, draft: isObj(draft) && !draftFits, keptAnswers: answersFit && hadAnswers };
    return {
      v: 2, engine: id.engine, world: w as unknown as World, scenario: sc as unknown as ScenarioState,
      answers: answersFit ? raw.answers as WeekAnswers : {}, answersWeek: thisWeek,
      reports: (raw.reports as WeekReport[]).map((r) => ({ ...r, feudsEnded: r.feudsEnded ?? [] })), verdict: (raw.verdict ?? null) as ScenarioVerdict | null,
      draft: draftFits ? draft as unknown as Draft : null,
      ...(answersFit && checkBuild(raw.build, thisWeek) ? { build: checkBuild(raw.build, thisWeek)! } : {}),
      ...(dropped.answers || dropped.draft ? { dropped } : {}),
    } as Save & { dropped?: Dropped };
  } catch (e) {
    return e instanceof Error ? e.message : 'it could not be read';
  }
}
