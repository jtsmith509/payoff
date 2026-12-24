import { slotTitle, starText, Cap, cellText } from './formatters';
import { bookFeudNow, openFeudBout, openPlan } from './feud-actions';
import { ROAD_TO_DECEMBER, barsOf, sameSide, stepWeek, heatPath, feudGrade, type BoutForecast, type HeatPathWeek, type HeatForecast, type BookerView, type Card, type WeekCards, PREMISE_TITLE, premiseOf, type PremiseKind, type FeudEndReason, BLOWOFF_MIN_MEETINGS, feudRestLine, FEUD_ROUTES, routeLead, type FeudRoute } from '@payoff/engine';
import { replaceFeudSlot } from '../book-feud';
import { blockedWords, classicField, classicNotice, endedPairs, feudBlockers, feudDeskCards, feudOrigin, feudsEmpty, foldLines, labelsOf, offScriptWeek, startCandidates, type FeudDesk, type FeudOrigin } from '../feud-table';
import { matchesShort } from '../repeat-words';
import { FIT_WORD, premiseGuide, premiseReads } from '../premise';
import { fitWords } from '../fit';
import { h } from '../dom';
import { dateShort, nightDate } from '../civil';
import { feudsHelp } from '../help-copy';
import { pairKey, scriptActive, type FeudScript } from '../plans';
import { withoutFactor } from '../running-order';
import { payoffLimit, payoffWarning, reachableEnds } from '../plan-status';
import { startItems } from '../phone-rows';
import { phoneNow, simTable, type SimCol } from './table';
import { feudRows, plannerView, turnsThisWeek, type FeudRow, payoffDate, heatBar, builtBar, statusChip, slotsThisWeek, decemberWords } from './board-rows';
import { comparisonBlock, feudComparison } from '../then-now';
import { hottestFeud } from '../hub/model';
import { board as page, type CardsDecision } from './board-page';

// ---- kept from Book a Feud (D160): the first match, the booker's payoff show ---------------------------------------

/** One side of a pairing as the comparison reads it: the first match's forecast and the heat after its opening week. */
interface FbPair {
  a: string; b: string; f: BoutForecast | null; minutes: number | null; hf: HeatForecast | null; heat: number | null; weeks: number | null;
  /**
   * A pair not in a feud now that has met before (the review after I218): the week their feud was blown off (`ended`),
   * or the week of their last meeting outside one (`met`), and the heat the booker reckons is left (`left`). The table
   * calls them a restart or a rematch, never a new pair.
   */
  ended: number | null; met: number | null; left: number | null;
}
/** The forecast context every row shares (FEUD-PLAN step 2; I203): the main event of this week's loop, at the booker's length. */
const FB_SLOT = 0, FB_SIZE = 6;
let fbMemo: { key: string; pairs: Map<string, FbPair> } | null = null;
/** The pair's first match on this week's loop and the heat after the week (the booker's forecast), memoized per view. */
function fbPair(pv: BookerView, a: string, b: string): FbPair {
  const g = page.game!, key = `${g.world.identity.seed}|${g.world.week}|${page.step?.kind === 'decision' ? page.step.decision.key : page.step?.kind}|${pv.calendar.week}|${turnsThisWeek().join()}`;
  if (fbMemo?.key !== key) fbMemo = { key, pairs: new Map() };
  const k = page.pairKeyOf(a, b), had = fbMemo.pairs.get(k);
  if (had) return had.a === a ? had : { ...had, a, b };
  const pair = pv.pairs.get(k);
  const f0 = page.forecastBout({ view: pv }, 'loop', [a, b], FB_SLOT, FB_SIZE, 20);
  const f = f0 ? page.forecastBout({ view: pv }, 'loop', [a, b], FB_SLOT, FB_SIZE, f0.recommended) : null;
  const hf = f ? page.heatAfter({ view: pv } as CardsDecision, [a, b], [{ card: 'loop', stars: f.stars.mid, finish: 'clean', blowoff: false }], null) : null;
  const last = !pair?.program ? pair?.recent?.at(-1) ?? null : null;
  const out: FbPair = { a, b, f, minutes: f0?.recommended ?? null, hf, heat: pair?.program ? pair.estHeat : null, weeks: pair?.program?.weeks ?? null,
    ended: last?.blowoff ? last.week : null, met: last && !last.blowoff ? last.week : null, left: last && pair ? pair.estHeat : null };
  fbMemo.pairs.set(k, out);
  return out;
}
/** How long ago a week was, from the week being played: "last week", "3 weeks ago". */
const agoWords = (wk: number): string => { const n = page.game!.world.week + 1 - wk; return n <= 0 ? 'this week' : n === 1 ? 'last week' : `${n} weeks ago`; };
/**
 * What a recent payoff settled (D187), in words: who won it clean and when, what the crowd holds back for the rematch
 * (a share on Normal and Easy, words on Hard) and what would reopen it. Null without the settled rules or nothing settled.
 */
export const settledWords = (view: BookerView, a: string, b: string, name: (id: string) => string): string | null => {
  const cost = view.pairs.get(pairKey(a, b))?.settledCost;
  const st = cost ? page.game!.world.relationships.find((r) => pairKey(r.a, r.b) === pairKey(a, b))?.settled : undefined;
  if (!cost || !st) return null;
  const loser = st.winner === a ? b : a;
  const less = page.blind() ? 'a good deal less' : `about ${Math.round(cost * 100)}% less`;
  return `Settled ${agoWords(st.week)}: ${name(st.winner)} beat ${name(loser)} clean in the blowoff. The crowd pays ${less} to see it again; that fades over the months, and a turn or a new champion between them reopens it.`;
};
/** A show a pairing could end at, booked every week from now: the heat going in by the booker's path, and whether it'd be stale by then. */
interface FbPlanShow { wk: number; heatIn: number; stale: boolean }
/** The shows the pair could end at (`endOptions`), each with the booker's heat going in (heatPath, his first-match stars every loop night). */
function fbPlanShows(pv: BookerView, a: string, b: string, ends: number[]): FbPlanShow[] {
  const now = page.game!.world.week + 1;
  if (!ends.length) return [];
  const p = fbPair(pv, a, b), running = !!pv.pairs.get(page.pairKeyOf(a, b))?.program;
  const path = running ? heatPath(pv, a, b, pv.calendar.week, ends.at(-1)!, p.f?.stars.mid ?? 2.25, page.C, page.loopNightsOf)
    : heatPath(page.startedView(pv, a, b, now), a, b, now, ends.at(-1)!, p.f?.stars.mid ?? 2.25, page.C, page.loopNightsOf);
  return ends.map((wk) => ({ wk, heatIn: path.find((q) => q.week === wk)?.heatIn ?? 0, stale: path.find((q) => q.week === wk)?.staleIn ?? false }));
}
/** The booker's payoff show (the designer's choice): the most heat going in before it goes stale; ties go to the sooner show. */
function fbBookerEnd(shows: readonly FbPlanShow[]): number | null {
  const fresh = shows.filter((x) => !x.stale), pool = fresh.length ? fresh : shows.slice(0, 1);
  return pool.reduce<FbPlanShow | null>((best, x) => (!best || x.heatIn > best.heatIn + 1e-9 ? x : best), null)?.wk ?? null;
}
/** Where the week is for a first match: at the Cards (book it now), before them (hold it), or past them. */
export function fbStage(): 'cards' | 'before' | 'past' {
  if (page.step?.kind !== 'decision') return 'past';
  return page.step.decision.kind === 'cards' ? 'cards' : 'before';
}

// ---- the Feuds table (D209) ------------------------------------------------------------------------------------------

/** A storyline and an ending being chosen (D209): Start a feud's pair, or Take it over on a running feud. */
export interface FeudForm { a: string; b: string; route: FeudRoute | null; end: number | null; start?: number;
  /** The premise desk's word on the pair before this form changed it, null for the booker's call; absent when it hasn't (I502). */
  premiseWas?: PremiseKind | 'none' | null }
/** The run plays under the feud rules (D209). */
export const feudRulesOn = (): boolean => !!page.game?.world.feuds;
/** The Classic's blowoff mark: the Road's bar moves with the rules (3.25★ under the feud rules, D209); another game's Classic keeps 4★. */
export const classicMark = (): number => (page.game!.scenario.id === ROAD_TO_DECEMBER.id ? barsOf(ROAD_TO_DECEMBER, page.game!.world).blowoffStars : 4);
/** The owner's script for a pair, if one runs (or slipped and waits to be rescheduled). */
export const scriptOfPair = (a: string, b: string): FeudScript | undefined => (page.game!.scripts ?? []).find((s) => (scriptActive(s) || s.state === 'missed') && pairKey(s.who[0], s.who[1]) === pairKey(a, b));
/** The owner's feud calls this week (D209). */
export function feudDeskNow(): FeudDesk {
  const g = page.game!, wk = g.world.week + 1;
  return g.feudDesk?.week === wk ? g.feudDesk : { week: wk, declare: [], drop: [] };
}
export const calledOn = (kind: 'declare' | 'drop', a: string, b: string): boolean => feudDeskNow()[kind].some((x) => pairKey(x.a, x.b) === pairKey(a, b));
/**
 * Declare or drop a pair this week, or take the call back (D209): merged into the week's cards, and into an open edit of
 * them, so the cards being edited say what he chose. The step again, so the cards decision's proposal carries it.
 */
export function setFeudCall(kind: 'declare' | 'drop', a: string, b: string, on: boolean): void {
  const g = page.game!, wk = g.world.week + 1, k = pairKey(a, b), cur = feudDeskNow();
  const d: FeudDesk = { week: wk, declare: cur.declare.filter((x) => pairKey(x.a, x.b) !== k), drop: cur.drop.filter((x) => pairKey(x.a, x.b) !== k) };
  if (on) d[kind].push({ a, b });
  g.feudDesk = d;
  if (g.draft?.key === 'cards') {
    const { feuds: _f, ...bare } = g.draft.value as WeekCards;
    const base = page.bookerFeuds.week === wk && page.bookerFeuds.feuds ? { ...bare, feuds: page.bookerFeuds.feuds } : bare;
    // A storyline his call frees to start is declared in the draft too, as in the proposal (BACKLOG 78).
    const tries = g.world.feuds ? page.deskTries(g.world, d, base) : [d];
    const fits = tries.map((t) => feudDeskCards(base, t, wk)).find((p) => stepWeek(g.world, page.C, { ...g.answers, cards: p }).kind !== 'invalid');
    g.draft = { ...g.draft, value: fits ?? feudDeskCards(base, d, wk) };
  }
  page.step = page.stepScripted(g.world, g.answers);
}
/**
 * Start a feud (D209): under the rules the owner declares it this week and lays it out along its storyline to its ending;
 * under the old rule the laid-out script is the feud, and the old heat rule decides when it runs.
 */
function startFeud(f: FeudForm): void {
  if (f.end === null) return;
  const now = page.game!.world.week + 1;
  if (feudRulesOn()) setFeudCall('declare', f.a, f.b, true);
  page.feudStart = null;
  page.feudOpen = pairKey(f.a, f.b);
  page.focusAfter = `feud-row-${f.a}-${f.b}`;
  page.addScript(f.a, f.b, feudRulesOn() ? now : f.start ?? now, f.end, false, f.route ?? undefined);
}
/** Take over a feud the booker runs (D209): the owner's storyline and ending, and (under the rules) his declaration. */
function takeFeud(f: FeudForm): void {
  if (f.end === null) return;
  const prog = page.game!.world.relationships.find((r) => pairKey(r.a, r.b) === pairKey(f.a, f.b))?.program;
  if (feudRulesOn() && prog && prog.by !== 'owner') setFeudCall('declare', f.a, f.b, true);
  page.feudTake = null;
  page.focusAfter = `feud-row-${f.a}-${f.b}`;
  page.addScript(f.a, f.b, page.game!.world.week + 1, f.end, false, f.route ?? undefined);
}
/** Drop a feud (D209): under the rules, dropped on this week's cards; its storyline goes, and the booker books nothing more for it. */
function dropFeud(a: string, b: string): void {
  const s = scriptOfPair(a, b);
  if (feudRulesOn()) setFeudCall('drop', a, b, true);
  page.focusAfter = `feud-row-${a}-${b}`;
  if (s) page.removeScript(s.id); else { page.save(); page.render(); }
}
/** What the premise desk says for a pair this week: the owner's choice, or null for the booker's call. */
const premiseMine = (a: string, b: string): PremiseKind | 'none' | null => {
  const g = page.game!;
  return (g.premiseDesk?.week === g.world.week + 1 ? g.premiseDesk.set[pairKey(a, b)] : undefined) ?? null;
};
/** Put a pair's premise back as it was before the feud's form changed it (I502, the owner's testing: undone, a feud kept its premise for the next one). */
function premiseBack(a: string, b: string, was: PremiseKind | 'none' | null | undefined): void {
  if (was !== undefined && premiseMine(a, b) !== was) page.setPremise(a, b, was);
}
/** Close the start form, or turn it to another pair: a premise picked on it goes with it. */
function leaveForm(st: { form: FeudForm | null }, next: FeudForm | null): void {
  const f = st.form;
  st.form = next;
  if (f) premiseBack(f.a, f.b, f.premiseWas);
}
/** Take back a feud started or dropped this week (D209): the call goes, and so does a storyline started with it. */
function undoFeudCall(kind: 'declare' | 'drop', a: string, b: string): void {
  setFeudCall(kind, a, b, false);
  const s = kind === 'declare' ? scriptOfPair(a, b) : undefined;
  page.focusAfter = kind === 'declare' ? 'feud-start' : `feud-row-${a}-${b}`;
  if (s && s.start >= page.game!.world.week + 1) page.removeScript(s.id); else { page.save(); page.render(); }
}
/** The pair is the Classic's headliner, laid out week by week: the office ends a feud of its own that's in the way (I498). */
const officeYields = (a: string, b: string): boolean => { const s = page.game ? scriptOfPair(a, b) : undefined; return !!s?.headliner && scriptActive(s); };
/** What keeps a pair's feud from starting (D209, one feud each), as this week's cards stand: none under the old rule. `headliner`: as it would be once pinned. */
export const blockersOf = (a: string, b: string, headliner = officeYields(a, b)) => (feudRulesOn() && page.game ? feudBlockers(page.game.world.relationships, feudDeskNow().drop, a, b, headliner) : []);
/** The office's own feuds that end so a headliner can start (I498), in words: "Otis Colter vs Bulldog Crane". Null with none. */
export function officeEnds(a: string, b: string): string | null {
  const own = new Set(blockersOf(a, b, true).map((x) => pairKey(x.a, x.b)));
  const pairs = new Map(blockersOf(a, b, false).filter((x) => !own.has(pairKey(x.a, x.b))).map((x) => [pairKey(x.a, x.b), `${page.nameOf(x.a)} vs ${page.nameOf(x.b)}`]));
  return pairs.size ? [...pairs.values()].join(' and ') : null;
}
/**
 * The one-click end (the 0.64.0 playtest): every feud that keeps the pair's from starting is dropped this week, its
 * storyline with it, so the pair's own declaration goes through.
 */
export function clearBlockers(a: string, b: string, focus: string): void {
  const g = page.game!;
  for (const x of blockersOf(a, b)) {
    const s = scriptOfPair(x.a, x.b);
    setFeudCall('drop', x.a, x.b, true);
    if (s) g.scripts = (g.scripts ?? []).filter((y) => y.id !== s.id);
    // Its plans go with it (a storyline's, a keep): he chose to end that feud.
    g.plans = (g.plans ?? []).filter((y) => y.result || !(y.who.length === 2 && pairKey(y.who[0]!, y.who[1]!) === pairKey(x.a, x.b)));
  }
  page.focusAfter = focus;
  page.afterScriptChange();
}
/** A pair's block on the page (D209): who's still feuding with whom, and the button that ends it. */
export function blockNote(a: string, b: string, where: string, focus = `feud-row-${a}-${b}`): HTMLElement | null {
  const bl = blockersOf(a, b);
  if (!bl.length) return null;
  const w = blockedWords(bl, page.nameOf);
  return h('span', { class: 'cell-stack feud-block', id: `feud-block-${where}-${a}-${b}` },
    h('span', { class: 'bad' }, `${where === 'row' ? '' : 'Can\'t start: '}${w.why}.`),
    h('button', { class: 'link', id: `feud-clear-${where}-${a}-${b}`, onclick: () => clearBlockers(a, b, focus) }, w.act));
}
/** Change the ending (D209): the storyline laid out again from this week to the new show, on the same route. */
function setFeudEnd(s: FeudScript, end: number): void {
  page.focusAfter = `feud-end-${s.who[0]}-${s.who[1]}`;
  page.addScript(s.who[0], s.who[1], Math.max(s.start, page.game!.world.week + 1), end, s.headliner === true, s.route);
}

// The date on a row, the December list and the booker's advice all read the same path.
function reachableRows(): FeudRow[] {
  const now = page.game!.world.week + 1, end = page.feudEndWeek();
  return feudRows().rows.map(r => {
    if (!payoffLimit(r.a, r.b, now, end)) return r;
    const path = r.path.map(p => p.canEnd && payoffLimit(r.a, r.b, now, p.week) ? { ...p, canEnd: false } : p);
    const next = path.find(p => p.canEnd)?.week ?? reachableEnds(r.a, r.b)[0] ?? null;
    return { ...r, path, timing: { ...r.timing, next, december: false, eligible: r.timing.eligible && next !== null } };
  });
}

function rowWarning(a: string, b: string): string | null {
  const plan = page.game!.plans?.find(p => !p.result && p.kind === 'end' && p.who.includes(a) && p.who.includes(b));
  return plan ? payoffWarning(plan) : null;
}

/** The feuds in the running: neither on hold nor being dropped this week. */
const liveFeuds = (rows: readonly FeudRow[]): FeudRow[] => rows.filter((r) => r.status !== 'hold' && !calledOn('drop', r.a, r.b));
/** The pair every page calls the hottest feud (I488). */
export const hottestPair = (): string | null => hottestFeud(liveFeuds(feudRows().rows))?.key ?? null;
/** The Feud column's labels and the Classic's picks (D131 J3), worked out once for the table and This week. */
interface FeudTags { hottest?: string; paper?: string; eligible: Set<string>; saved: Set<string> }
function feudTags(rows: readonly FeudRow[]): FeudTags {
  const g = page.game!, now = g.world.week + 1, pv = plannerView();
  const end = page.noClassic() ? Math.min(page.classicWeek(), page.horizon()) : page.classicWeek();
  const live = liveFeuds(rows), hottest = hottestFeud(live);
  const nextBig = (() => { let wk = now; while (wk <= end && !page.calendarWeek(wk).isBigShowWeek) wk++; return wk <= end ? wk : null; })();
  const bigKind: Card['kind'] = nextBig === end ? 'tentpole' : 'big';
  const paperOf = (r: FeudRow) => (pv ? ((f0) => (f0 ? page.forecastBout({ view: pv } as CardsDecision, bigKind, [r.a, r.b], 0, 6, f0.recommended)?.stars.mid ?? -1 : -1))(page.forecastBout({ view: pv } as CardsDecision, bigKind, [r.a, r.b], 0, 6, 20)) : -1);
  const paper = page.blind() ? null : live.reduce<{ r: FeudRow; v: number } | null>((b, x) => { const v = paperOf(x); return v > (b?.v ?? -1) ? { r: x, v } : b; }, null);
  const classicOf = (r: FeudRow) => r.path.find((p) => p.week === end);
  const heatRank = (r: FeudRow) => (page.blind() ? GRADE_ORDER.indexOf(feudGrade(r.heat ?? 1)) : classicOf(r)?.heatIn ?? 0);
  const atClassic = live.filter((r) => classicOf(r)?.canEnd).sort((x, y) => heatRank(y) - heatRank(x) || (page.nameOf(x.a) < page.nameOf(y.a) ? -1 : 1));
  const saved = new Set((now === end ? atClassic : atClassic.filter((r) => !classicOf(r)!.staleIn)).slice(0, 2).map((r) => r.key));
  return { ...(hottest ? { hottest: hottest.key } : {}), ...(paper ? { paper: paper.r.key } : {}), eligible: new Set(live.filter((r) => r.timing.eligible).map((r) => r.key)), saved };
}
/** Heat grades low to high, for orders on Hard by what the office can see. */
const GRADE_ORDER = ['F-', 'F', 'F+', 'D-', 'D', 'D+', 'C-', 'C', 'C+', 'B-', 'B', 'B+', 'A-', 'A', 'A+'];

/** A whole week is available for starting a feud. Give its dates alongside its number. */
export const buildWeek = (week: number) => `Week ${page.wkNo(week)} · ${page.spanOf(week).replace(/, \d{4}$/, '')}`;

/** The Classic strip (D131 J3): eligibility and freshness at the show, and whom the booker would save. */
export function classicStrip(): HTMLElement | null {
  const rows = reachableRows().filter((r) => !calledOn('drop', r.a, r.b));
  if (!rows.length && !page.decemberOpen()) return null;
  const g = page.game!, now = g.world.week + 1, end = page.feudEndWeek(), tonight = now === end;
  const tags = feudTags(rows), heatText = (v: number) => (page.blind() ? feudGrade(v) : v.toFixed(2));
  const classicOf = (r: FeudRow) => r.path.find((p) => p.week === end);
  const { eligible, fresh, stale } = classicField(rows, end);
  const notice = page.decemberOpen() && !page.noClassic() ? classicNotice({
    now, end, minWeeks: page.C.BLOWOFF_MIN_WEEKS, fresh: fresh.length, canStart: !fresh.length && !!startPairs()?.some(p => !payoffLimit(p.a, p.b, now, end)),
  }, buildWeek) : null;
  const names = (r: FeudRow) => `${page.nameOf(r.a)} vs ${page.nameOf(r.b)}`;
  const list = (xs: readonly FeudRow[], withHeat: boolean) => xs.map((x, k) => [k ? ', ' : '', h('span', { class: 'cand' }, names(x)), withHeat && !page.blind() ? h('span', { class: 'note num' }, ` (heat ${heatText(classicOf(x)!.heatIn)} going in)`) : null]);
  const byKey = (k?: string) => rows.find((r) => r.key === k);
  const hot = byKey(tags.hottest), paper = byKey(tags.paper);
  return h('div', { class: 'stack', id: 'week-feuds' },
    !page.decemberOpen() ? null : h('div', { class: 'classic-strip', id: 'classic-strip' }, h('b', {}, `${page.classic()} · week ${page.wkNo(end)} · ${payoffDate(end)}`),
      (tonight ? eligible : fresh).length ? h('p', { id: 'classic-eligible' }, tonight ? 'Eligible for a payoff tonight: ' : 'Fresh in December · ', list(tonight ? eligible : fresh, true), '.') : null,
      notice ? h('p', { class: 'note' }, notice) : null,
      tags.saved.size ? h('p', { id: 'classic-recommended' }, h('b', {}, tonight ? 'The booker would end tonight: ' : 'The booker would save: '), list(eligible.filter((r) => tags.saved.has(r.key)), false), '.') : null,
      stale.length ? h('p', { class: 'warn-line', id: 'classic-stale' }, `${tonight ? 'Stale, its heat draining' : `Stale ${page.byEnd()}`}: `, stale.length > 3 && !tonight ? `${stale.length} feuds` : list(stale, false), tonight ? '. Tonight is the last chance to pay off.' : '.') : null),
    hot || paper ? h('p', { class: 'note three-questions', id: 'three-questions' },
      hot ? [h('b', {}, 'Hottest feud'), ` · ${names(hot)}`] : null,
      paper ? [hot ? h('br', {}) : null, h('b', {}, 'Best match on paper'), ` · ${names(paper)}`] : null) : null);
}

/** Who started a feud, on its row (D209). */
const ORIGIN_WORD: Record<FeudOrigin, string | null> = { owner: 'Yours', booker: 'The booker\'s', grown: 'Grown', program: null };

/** The storyline buttons (D182, D209): the three routes, the one it's on pressed, the booker's pick marked and his reason. */
function routeButtons(a: string, b: string, cur: FeudRoute | null, end: number | null, pick: (r: FeudRoute) => void): HTMLElement | null {
  const pv = plannerView();
  if (!pv) return null;
  const bp = page.routePick(pv, a, b), on = cur ?? bp.route;
  return h('div', { class: 'route-row' },
    h('div', { class: 'row route-buttons', role: 'group', 'aria-label': 'Storyline' }, FEUD_ROUTES.map((r) => {
      const { lead } = routeLead(pv, a, b, r, bp);
      return h('button', { id: `feud-route-${a}-${b}-${r}`, class: r === on ? 'primary' : '', 'aria-pressed': String(r === on), onclick: () => { if (r !== on) pick(r); } }, page.routeLabel(r, lead), r === bp.route ? h('span', { class: 'route-pick' }, ' · booker\'s pick') : null);
    })),
    end !== null ? h('p', { class: 'note' }, on === bp.route ? 'The booker\'s pick. ' : 'Your storyline. The booker\'s pick: ', page.routeReason(bp, end)) : null);
}
/** The ending shows (D209): the big shows the feud can end at if it's booked every week, the booker's marked. */
function endSelect(id: string, a: string, b: string, cur: number | null, ends: number[], pick: (wk: number) => void): HTMLElement {
  const pv = plannerView(), bk = pv ? fbBookerEnd(fbPlanShows(pv, a, b, ends)) : null;
  // No show left to end it at (audit pass 2): the field says so in a word, no greyed select.
  if (!ends.length) return h('div', { class: 'field' }, h('span', { class: 'label' }, 'Ending'), h('span', { class: 'note status-word', id: `${id}-none` }, 'No big show left'));
  return h('label', { class: 'field' }, h('span', { class: 'label' }, 'Ending'),
    h('select', { id, onchange: (e: Event) => pick(Number((e.target as HTMLSelectElement).value)) },
      cur !== null && !ends.includes(cur) ? h('option', { value: '', disabled: true, selected: true }, 'Choose another show') : null,
      ends.map((wk) => h('option', { value: wk, selected: wk === cur }, `${Cap(page.showWords(wk))} (${dateShort(nightDate(wk, 'Sat'))})${wk === bk ? ' · booker\'s pick' : ''}`))));
}
/** Where a feud's choices are made: a storyline, an ending and, under the premise rules, the premise; then the action. */
function feudChoices(f: FeudForm, act: { id: string; label: string; go: () => void; cancel: () => void; cancelId: string }): HTMLElement {
  const g = page.game!, pv = plannerView(), start = !feudRulesOn() && f.start ? f.start : g.world.week + 1;
  const ends = reachableEnds(f.a, f.b, start);
  if (f.end === null || !ends.includes(f.end)) f.end = (pv ? fbBookerEnd(fbPlanShows(pv, f.a, f.b, ends)) : null) ?? ends[0] ?? null;
  const reads = g.world.premises && pv ? premiseReads(pv, f.a, f.b) : null, chosen = page.premiseChosen(f.a, f.b);
  const first = page.endOptions(f.a, f.b)[0] ?? page.feudEndWeek();
  const limit = ends.length ? null : payoffLimit(f.a, f.b, start, first);
  if (limit) {
    return h('div', { class: 'feud-choices stack' },
      h('p', { role: 'status', class: 'warn-line' }, `No big show fits. ${limit.why}`),
      h('p', { class: 'note' }, h('b', {}, "The booker's call · "), "I'd give them one night on the road. Keep the big show for another pair."),
      h('button', { class: 'ghost', style: 'min-height: 44px', id: act.cancelId, onclick: act.cancel }, 'Cancel'));
  }
  const why = !ends.length ? 'There\'s no big show left that this feud would be ready for.' : null;
  // The main event's own warning, given while the pair is easy to change (I488), and the turn behind it named.
  const same = pv ? sameSide(pv, f.a, f.b) : null, turning = [f.a, f.b].filter((id) => turnsThisWeek().includes(id)).map(page.nameOf);
  return h('div', { class: 'feud-choices stack' },
    same ? h('p', { class: 'warn-line booking-warn', id: `feud-side-${f.a}-${f.b}` }, page.ic('alert', 12), ' ', ((said) => (page.blind() ? withoutFactor(said) : said))(same.text(turning.length ? `once ${turning.join(' and ')} turn${turning.length === 1 ? 's' : ''}` : undefined))) : null,
    h('div', {}, h('span', { class: 'label' }, 'Storyline'), routeButtons(f.a, f.b, f.route, f.end, (r) => { f.route = r; page.focusAfter = `feud-route-${f.a}-${f.b}-${r}`; page.render(); })),
    endSelect(`feud-end-${f.a}-${f.b}`, f.a, f.b, f.end, ends, (wk) => { f.end = wk; page.focusAfter = `feud-end-${f.a}-${f.b}`; page.render(); }),
    f.start !== undefined && !feudRulesOn() ? h('p', { class: 'note' }, `Starts week ${page.wkNo(f.start)}, the shortlist's best start: started sooner, it runs stale by ${page.classicShort()}.`) : null,
    reads ? h('label', { class: 'field' }, h('span', { class: 'label' }, 'Premise'),
      h('select', { id: `feud-premise-${f.a}-${f.b}`, onchange: (e: Event) => { const v = (e.target as HTMLSelectElement).value; if (f.premiseWas === undefined) f.premiseWas = premiseMine(f.a, f.b); page.focusAfter = `feud-premise-${f.a}-${f.b}`; page.setPremise(f.a, f.b, v === '' ? null : v as PremiseKind | 'none'); } },
        h('option', { value: '', selected: chosen === null }, 'The booker\'s call'),
        reads.map((x) => h('option', { value: x.kind, selected: chosen === x.kind }, `${PREMISE_TITLE[x.kind]} · ${FIT_WORD[x.fit].toLowerCase()}`)),
        h('option', { value: 'none' }, 'No premise'))) : null,
    h('div', { class: 'row' },
      why !== null || f.end === null ? null : h('button', { class: 'primary', id: act.id, onclick: act.go }, act.label),
      h('button', { class: 'ghost', id: act.cancelId, onclick: act.cancel }, 'Cancel')),
    why ? h('p', { class: 'note' }, why) : null);
}

/**
 * A greyed control's reason (audit pass 2): `span.why#why-<forId>` beside it, the control pointing at it with
 * aria-describedby. With `to`, the words are a link to what unlocks it: an element's id (focused, its step opened, on
 * the next render) or an action of its own.
 */
export function whyNote(forId: string, text: string, to?: string | (() => void)): HTMLElement {
  return h('span', { class: 'why', id: `why-${forId}` },
    to ? h('button', { type: 'button', class: 'link', onclick: typeof to === 'string' ? () => { page.focusAfter = to; page.render(); } : to }, text) : text);
}
/** A greyed control and its reason side by side. */
export const whyPair = (ctl: HTMLElement, why: HTMLElement) => h('span', { class: 'why-pair' }, ctl, why);
/** The Office again (a reason's link while it's open): its tab, Confirm focused. */
export const toOffice = () => { page.view = 'office'; page.focusAfter = 'confirm-owner'; page.render(); };

/** Book this feud (D209): on a cards step, the pair goes on this week's card; off one, the reason. */
const bookFeudWhy = (): string | null => (officeOrCards() === 'cards' ? null : 'Opens once the cards are open');
/**
 * Book this feud's place on a feud on hold (final review): one of them can't work this week, so there is nothing to book.
 * Why, in a word (suspended, else out this week), with the status line's full sentence as its title.
 */
function feudActCell(x: { kind: string; a: string; b: string; r?: { status: string; statusText: string } }): HTMLElement {
  if (x.r?.status !== 'hold') return bookFeudButton(x.a, x.b);
  const d = page.deskRoster(), out = [x.a, x.b].find((id) => d && !d.available.has(id));
  const word = out && d?.entries.find((e) => e.id === out)?.status === 'suspended' ? 'Suspended' : 'Out this week';
  return h('span', { class: 'note status-word', id: `feud-hold-${x.a}-${x.b}`, title: x.r.statusText }, word);
}
function bookFeudButton(a: string, b: string): HTMLElement {
  const why = bookFeudWhy(), id = `feud-book-${a}-${b}`;
  const btn = h('button', { class: 'chip', id, disabled: why !== null, ...(why ? { 'aria-describedby': `why-${id}` } : { title: `Book ${page.nameOf(a)} vs ${page.nameOf(b)} on this week's card` }), onclick: () => bookFeudNow(page, a, b) }, 'Book this feud');
  return why ? whyPair(btn, whyNote(id, why, officeOrCards() === 'owner' ? toOffice : undefined)) : btn;
}
/** The shared feud row (D209): the pair, its heat bar, built bar and status, wherever a feud is chosen. */
export function feudShareRow(a: string | undefined, b: string | undefined, rowOf: ReadonlyMap<string, FeudRow>, lead?: HTMLElement | null, act?: HTMLElement | null): HTMLElement {
  const r = a && b ? rowOf.get(pairKey(a, b)) ?? null : null;
  return h('div', { class: 'feud-share' },
    lead ?? null,
    a && b ? h('span', { class: 'row share-pair', style: 'gap: 6px; flex-wrap: nowrap' }, page.pairFaces(a, b, 22), h('b', {}, `${page.nameOf(a)} vs ${page.nameOf(b)}`)) : h('span', { class: 'note share-pair' }, 'Not set yet'),
    r ? heatBar(r) : h('span', { class: 'note' }, '—'),
    r ? builtBar(r.weeks) : h('span', { class: 'note' }, '—'),
    r ? statusChip(r.status, r.timing.next, r.statusText) : h('span', { class: 'note' }, a && b ? 'Not feuding' : ''),
    act ?? null);
}
/** The full card's question (D209), above the table: this week's bouts in the shared row, each with Replace. */
function feudAskPanel(): HTMLElement | null {
  const q = page.feudAsk;
  if (!q || page.step?.kind !== 'decision' || page.step.decision.kind !== 'cards') return null;
  const rowOf = new Map(reachableRows().map((r) => [r.key, r]));
  const size = q.base.length; // the whole card's, so a conflict's one bout keeps its place's name
  const cancel = () => { page.feudAsk = null; page.focusAfter = `feud-book-${q.a}-${q.b}`; page.render(); };
  const replace = (at: number) => {
    const cur = page.touched(page.builds[q.which]) ? page.builds[q.which]! : null;
    openFeudBout(page, q.which, replaceFeudSlot(q.fromCard ? q.base : cur?.slots ?? q.base, at, [q.a, q.b], q.beat, q.blowoff), at, q.fromCard ? null : cur, q.fromCard, !!q.beat);
  };
  const locked = q.confirm !== undefined ? q.bouts.find((x) => x.at === q.confirm) : undefined;
  return h('div', { class: 'feud-start feud-ask', id: 'feud-ask', role: 'region', 'aria-labelledby': 'feud-ask-title' },
    h('div', { class: 'row', style: 'justify-content: space-between' }, h('h3', { id: 'feud-ask-title', tabindex: -1 }, q.conflict
        ? `${q.bouts.length > 1 ? `${page.nameOf(q.a)} and ${page.nameOf(q.b)} each work` : 'One of them already works'} a locked bout on the ${q.which === 'big' ? 'big show\'s' : 'loop'} card: a wrestler works one bout a card.${q.bouts.length > 1 ? ' Unlock one of them first.' : ''}`
        : `The ${q.which === 'big' ? 'big show\'s' : 'loop'} card is full: which bout does ${page.nameOf(q.a)} vs ${page.nameOf(q.b)} replace?`),
      h('button', { class: 'ghost', id: 'feud-ask-cancel', onclick: cancel }, 'Cancel')),
    locked ? h('div', { class: 'msg warn', role: 'alert' },
      h('p', {}, `${slotTitle(locked.at, size)} is locked${locked.wrestlers ? ` (${page.nameOf(locked.wrestlers[0])} vs ${page.nameOf(locked.wrestlers[1])})` : ''}. Replace it${q.conflict ? ` with ${page.nameOf(q.a)} vs ${page.nameOf(q.b)}` : ''}?`),
      h('div', { class: 'row' }, h('button', { class: 'primary', id: 'feud-replace-confirm', onclick: () => replace(locked.at) }, 'Replace it'),
        h('button', { class: 'ghost', id: 'feud-replace-keep', onclick: () => { delete q.confirm; page.focusAfter = 'feud-ask-title'; page.render(); } }, 'Keep it'))) : null,
    h('ul', { class: 'plain feud-ask-list', id: 'feud-ask-list' }, q.bouts.map((x) => h('li', {},
      feudShareRow(x.wrestlers?.[0], x.wrestlers?.[1], rowOf, h('span', { class: 'label' }, slotTitle(x.at, size), x.locked ? ' · locked' : ''),
        q.conflict && q.bouts.length > 1 ? null : h('button', { class: 'chip', id: `feud-replace-${q.which}-${x.at}`, onclick: () => { if (x.locked) { q.confirm = x.at; page.focusAfter = 'feud-replace-confirm'; page.render(); } else replace(x.at); } }, 'Replace'))))));
}

/**
 * A row opened (D209): the storyline and ending, the next weeks' results, the booker's call, the last result; and the
 * owner's actions. A feud the booker runs (grown, or declared by him) shows his call and Take it over.
 */
function feudFold(r: FeudRow, tags: FeudTags): HTMLElement {
  const g = page.game!, now = g.world.week + 1, { a, b } = r, s = scriptOfPair(a, b);
  const prog = g.world.relationships.find((x) => pairKey(x.a, x.b) === r.key)?.program ?? null;
  const end = page.noClassic() ? Math.min(page.classicWeek(), page.horizon()) : page.classicWeek();
  const call = feudPlan(r, r.path, end, tags.saved.has(r.key));
  const dropped = calledOn('drop', a, b);
  const comparison = prog && feudComparison(g.reports, prog.startWeek, r.key, pairKey(page.nameOf(a), page.nameOf(b)), page.blind());
  const last = [r.last ? h('p', { class: 'note' }, `Last time: ${r.last.text}`, r.last.id ? [' ', page.boutLink(r.last.week, r.last.id, `feud-last-${r.key}`)] : null) : null,
    comparisonBlock('feud-then', 'This feud then and now', comparison, page.blind() ? 'Each night’s crowd is in that night’s report.' : null)];
  const warning = rowWarning(a, b);
  const bookerCall = warning ? null : h('p', { class: `fp-plan ${call.cls}` }, h('b', {}, 'The booker\'s call: '), call.text);
  if (dropped) return h('div', { class: 'feud-fold', id: `feud-fold-${a}-${b}` },
    h('p', {}, h('b', {}, 'Dropped this week. '), 'It ends when the week runs.', ' ', h('button', { class: 'link', id: `feud-undrop-${a}-${b}`, onclick: () => undoFeudCall('drop', a, b) }, 'Undo')), last);
  if (!s || page.feudTake?.a === a && page.feudTake.b === b) {
    const taking = page.feudTake && pairKey(page.feudTake.a, page.feudTake.b) === r.key ? page.feudTake : null;
    return h('div', { class: 'feud-fold', id: `feud-fold-${a}-${b}` },
      bookerCall, premiseStrip(a, b, r.weeks), last,
      taking ? feudChoices(taking, { id: `feud-take-go-${a}-${b}`, label: 'Take it over', go: () => takeFeud(taking), cancel: () => { premiseBack(a, b, taking.premiseWas); page.feudTake = null; page.focusAfter = `feud-take-${a}-${b}`; page.render(); }, cancelId: `feud-take-cancel-${a}-${b}` })
        : h('div', { class: 'row' },
          h('button', { class: 'primary', id: `feud-take-${a}-${b}`, onclick: () => { page.feudTake = { a, b, route: null, end: null }; page.focusAfter = `feud-route-${a}-${b}-${plannerView() ? page.routePick(plannerView()!, a, b).route : 'escape'}`; page.render(); } }, 'Take it over'),
          feudRulesOn() && prog ? h('button', { class: 'ghost', id: `feud-drop-${a}-${b}`, onclick: () => dropFeud(a, b) }, 'Drop') : null,
          h('button', { class: 'link pin', id: `pin-${a}-${b}`, onclick: () => openPlan(page, [a, b]) }, page.ic('flag', 12), 'Pin a plan')),
      h('p', { class: 'note' }, prog?.how === 'grown' ? 'It grew from their matches: the booker books it, and ends it where he calls it.' : prog?.how === 'declared' ? 'The booker declared it: he books it, and ends it where he calls it.' : 'The booker books it, and ends it where he calls it.'));
  }
  if (s.state === 'missed') {
    const move = page.reschedulePlan(s.id);
    const limit = 'end' in move && payoffLimit(a, b, now, move.end);
    const why = 'why' in move ? move.why : limit ? `No big show fits. ${limit.why}` : null;
    return h('div', { class: 'feud-fold', id: `feud-fold-${a}-${b}` },
      h('div', { class: 'msg warn script-missed', id: `script-missed-${s.id}`, role: 'status' },
        h('p', {}, h('b', {}, `Off script since week ${page.wkNo(s.settled?.week ?? now)}: `), s.settled?.why ?? 'it slipped.', ' The booker books nothing more for it until you reschedule.'),
        h('div', { class: 'row' }, why ? h('span', { class: 'note', id: `script-reschedule-why-${s.id}` }, why)
          : h('button', { class: 'primary', id: `script-reschedule-${s.id}`, onclick: () => page.rescheduleScript(s.id) }, 'Reschedule from this week'),
          h('button', { class: 'ghost', id: `feud-drop-${a}-${b}`, onclick: () => dropFeud(a, b) }, 'Drop'))), last);
  }
  const lines = warning ? [] : foldLines({ script: s, week: now, ahead: 4, name: page.nameOf, end: s.end, wk: page.wkNo });
  return h('div', { class: 'feud-fold', id: `feud-fold-${a}-${b}` },
    h('p', {}, h('b', {}, 'Storyline: '), s.route ? page.routeLabel(s.route, plannerView() ? routeLead(plannerView()!, a, b, s.route, page.routePick(plannerView()!, a, b)).lead : a) : 'laid out week by week', h('span', { class: 'note' }, ` · ends at ${page.showWords(s.end)} (${dateShort(nightDate(s.end, 'Sat'))})${s.headliner ? ', your headliner' : ''}`)),
    s.start > now ? h('p', { class: 'note' }, `It starts in week ${page.wkNo(s.start)}: until then the booker books his own cards.`) : null,
    lines.length ? h('p', { class: 'num fold-lines', id: `feud-lines-${a}-${b}` }, lines.join(' · ')) : null,
    bookerCall, premiseStrip(a, b, r.weeks), last,
    h('div', { class: 'stack fold-acts' },
      warning ? null : h('div', {}, h('span', { class: 'label' }, 'Change storyline'), routeButtons(a, b, s.route ?? null, s.end, (rt) => page.setRoute(s.id, rt))),
      h('div', { class: 'row', style: 'align-items: flex-end' }, endSelect(`feud-end-${a}-${b}`, a, b, s.end, reachableEnds(a, b, s.start), (wk) => setFeudEnd(s, wk)),
        h('button', { class: 'ghost', id: `feud-drop-${a}-${b}`, onclick: () => dropFeud(a, b) }, 'Drop'))));
}

/** A feud started this week, before its first week has run (D209): on the table, with its storyline and Undo. */
interface PendingFeud { a: string; b: string; key: string; script?: FeudScript }
function pendingFeuds(): PendingFeud[] {
  const g = page.game!, now = g.world.week + 1, running = new Set(g.world.relationships.filter((r) => r.program).map((r) => pairKey(r.a, r.b)));
  const out = new Map<string, PendingFeud>();
  if (feudRulesOn()) for (const d of feudDeskNow().declare) { const k = pairKey(d.a, d.b); if (!running.has(k)) out.set(k, { a: d.a, b: d.b, key: k, ...(scriptOfPair(d.a, d.b) ? { script: scriptOfPair(d.a, d.b)! } : {}) }); }
  for (const s of g.scripts ?? []) { const k = pairKey(s.who[0], s.who[1]); if (scriptActive(s) && s.end >= now && !running.has(k) && !out.has(k)) out.set(k, { a: s.who[0], b: s.who[1], key: k, script: s }); }
  return [...out.values()];
}

/** Start a feud (D209): pairs that aren't feuding, in the table's format, and the storyline, ending and premise for one. */
/** The pairs that could start a feud this week (Start a feud's list), or null before the booker has a read on the roster. */
export function startPairs(): ReturnType<typeof startCandidates> | null {
  const g = page.game!, now = g.world.week + 1, pv = plannerView(), desk = page.deskRoster();
  if (!pv) return null;
  const ids = desk ? desk.entries.map((x) => x.id) : pv.roster.map((x) => x.id);
  const busy = new Set(pendingFeuds().flatMap((p) => [p.a, p.b]));
  const roster = ids.map((id) => ({ id, division: page.divOfId(id), available: !busy.has(id) && (desk ? desk.available.has(id) : true) }));
  return startCandidates({ roster, rels: g.world.relationships, week: now, legal: page.canMeet });
}
/** Start a feud with nobody free (audit pass 2): the one sentence the chooser and the empty board both say. */
const NONE_FREE = 'Everyone available is already in a rivalry.';
function feudStartPanel(): HTMLElement {
  const pv = plannerView();
  const st = page.feudStart!;
  const close = h('button', { class: 'ghost', id: 'feud-start-close', onclick: () => { leaveForm(st, null); page.feudStart = null; page.focusAfter = 'feud-start'; page.render(); } }, 'Close');
  const pairs = startPairs();
  if (!pv || !pairs) return h('div', { class: 'feud-start', id: 'feud-start-panel' }, h('p', { class: 'note' }, 'The booker has no read on the roster yet.'), close);
  // A pair laid out from the shortlist keeps its form though nobody else is free (check 77).
  if (!pairs.length && !st.form) return h('div', { class: 'feud-start stack', id: 'feud-start-panel' },
    h('div', { class: 'row', style: 'justify-content: space-between' }, h('h3', { id: 'feud-start-title', tabindex: -1 }, 'Start a feud'), close),
    h('p', { id: 'feud-start-none' }, NONE_FREE), page.shortlistBack ? page.shortlistBackLink() : null);
  interface StartRow { a: string; b: string; cooling?: true; p: FbPair; heat: number | null; fit: ReturnType<typeof page.pairFit> }
  const rows: StartRow[] = pairs.map((x) => { const p = fbPair(pv, x.a, x.b); return { ...x, p, heat: pv.pairs.get(page.pairKeyOf(x.a, x.b))?.estHeat ?? null, fit: page.pairFit(pv, [x.a, x.b]) }; });
  const f = st.form;
  const pairCell = (r: StartRow) => h('span', { class: 'row', style: 'gap: 6px; flex-wrap: nowrap' }, page.pairFaces(r.a, r.b, 24), h('span', { class: 'cell-stack' }, h('span', { class: 'feud-names' }, page.who(r.a), h('span', { class: 'note' }, ' vs '), page.who(r.b)), r.cooling ? h('span', { class: 'note' }, 'Cooling down: only you can start it') : null));
  const startBtn = (r: StartRow) => h('button', { class: 'chip', id: `feud-start-pick-${r.a}-${r.b}`, 'aria-pressed': String(f?.a === r.a && f.b === r.b), onclick: () => { leaveForm(st, { a: r.a, b: r.b, route: null, end: null }); page.focusAfter = reachableEnds(r.a, r.b).length ? 'feud-start-go' : 'feud-start-cancel'; page.render(); } }, 'Start');
  return h('div', { class: 'feud-start stack', id: 'feud-start-panel' },
    h('div', { class: 'row', style: 'justify-content: space-between' }, h('h3', { id: 'feud-start-title', tabindex: -1 }, 'Start a feud'), close),
    h('p', { class: 'note' }, feudRulesOn() ? 'Pairs that aren\'t feuding, in the same division and both able to work. Starting one declares it this week; the booker books it every week to the ending you choose.' : 'Pairs that aren\'t feuding, in the same division and both able to work. The booker books it every week to the ending you choose.'),
    page.shortlistBack ? page.shortlistBackLink() : null,
    f ? h('div', { class: 'feud-start-form', id: 'feud-start-form' },
      h('div', { class: 'fp-head' }, page.pairFaces(f.a, f.b, 22), h('b', {}, `${page.nameOf(f.a)} vs ${page.nameOf(f.b)}`)),
      feudChoices(f, { id: 'feud-start-go', label: 'Start this feud', go: () => startFeud(f), cancel: () => { leaveForm(st, null); page.focusAfter = 'feud-start-title'; page.render(); }, cancelId: 'feud-start-cancel' })) : null,
    simTable<StartRow>('feud-start-table', rows, [
      { key: 'pair', label: 'Pair', sort: (x, y) => (page.nameOf(y.a) < page.nameOf(x.a) ? 1 : -1), cell: pairCell },
      { key: 'heat', label: 'Heat', title: 'Their heat now, the booker\'s estimate', sort: (x, y) => (x.heat ?? 0) - (y.heat ?? 0), cell: (r) => h('span', { class: 'num' }, r.heat === null ? '—' : page.blind() ? feudGrade(r.heat) : r.heat.toFixed(2)) },
      // Hard shows no projections (D128 H3): no first-match column, and the list by heat.
      ...(page.blind() ? [] : [{ key: 'stars', label: 'First match', title: 'The booker\'s forecast for their first match, as this week\'s loop main event', sort: (x: StartRow, y: StartRow) => (x.p.f?.stars.mid ?? 0) - (y.p.f?.stars.mid ?? 0), cell: (r: StartRow) => (r.p.f ? h('span', { class: 'stars num' }, page.starRange(r.p.f)) : h('span', { class: 'note' }, '—')) }]),
      ...(pv.styleFit ? [{ key: 'fit', label: 'Styles', title: 'How their ring styles fit', cell: (r: StartRow) => (r.fit ? h('span', { class: 'note' }, fitWords(r.fit, page.nameOf)) : h('span', { class: 'note' }, '—')) }] : []),
      { key: 'act', label: '', cls: 'pin-act', cell: startBtn },
    ], { sort: page.blind() ? 'heat' : 'stars',
      // On a phone (Version 227): the pair and Start on line 1, heat and the first match on line 2, how their styles fit under.
      phone: { key: (r) => `${r.a}-${r.b}`, name: (r) => `${page.nameOf(r.a)} vs ${page.nameOf(r.b)}`, title: pairCell, skip: ['pair', 'act', 'fit'], noCompare: true,
        items: (r) => startItems({ heat: r.heat === null ? null : page.blind() ? feudGrade(r.heat) : r.heat.toFixed(2), first: page.blind() || !r.p.f ? null : page.starRange(r.p.f) }),
        actions: (r) => ({ row: [startBtn(r)], menu: [] }),
        note: (r) => (pv.styleFit && r.fit ? fitWords(r.fit, page.nameOf) : null) }, caption: 'Pairs that could start a feud', empty: f ? 'No other pair is free to start a feud.' : 'No pair is free to start a feud: every wrestler who can work is feuding.', search: (r) => `${page.nameOf(r.a)} ${page.nameOf(r.b)}`, page: 25, noMatch: 'No pair matches this search.' }));
}

/** A row of the Feuds table (D209): a running feud, one started this week, or (the Ended filter) one that ended. */
type BoardRow = { kind: 'run'; key: string; a: string; b: string; r: FeudRow } | { kind: 'pending'; key: string; a: string; b: string; p: PendingFeud }
  | { kind: 'ended'; key: string; a: string; b: string; week: number; reason: FeudEndReason };
const END_WORDS: Record<FeudEndReason, string> = { blowoff: 'blown off', dropped: 'dropped', lapsed: 'lapsed: not booked', faded: 'faded: its heat ran out', left: 'one of them left' };
/** The pending feud's fold: its storyline and ending, the next weeks, and Undo. */
function pendingFold(p: PendingFeud): HTMLElement {
  const now = page.game!.world.week + 1, s = p.script, { a, b } = p;
  const blockers = blockersOf(a, b);
  const warning = rowWarning(a, b);
  const options = s && warning && !s.headliner ? reachableEnds(a, b, s.start) : [];
  const lines = s && !warning ? foldLines({ script: s, week: now, ahead: 4, name: page.nameOf, end: s.end, wk: page.wkNo }) : [];
  const undo = () => { premiseBack(a, b, premiseMine(a, b) === null ? undefined : null); return undoStart(); };
  const undoStart = () => (feudRulesOn() && calledOn('declare', a, b) ? undoFeudCall('declare', a, b) : s ? (page.focusAfter = 'feud-start', page.removeScript(s.id)) : undefined);
  return h('div', { class: 'feud-fold', id: `feud-fold-${a}-${b}` },
    s ? h('p', {}, h('b', {}, 'Storyline: '), s.route ? page.routeLabel(s.route, plannerView() ? routeLead(plannerView()!, a, b, s.route, page.routePick(plannerView()!, a, b)).lead : a) : 'laid out week by week', h('span', { class: 'note' }, ` · ends at ${page.showWords(s.end)} (${dateShort(nightDate(s.end, 'Sat'))})`)) : null,
    lines.length ? h('p', { class: 'num fold-lines', id: `feud-lines-${a}-${b}` }, lines.join(' · ')) : null,
    s && options.length ? endSelect(`feud-end-${a}-${b}`, a, b, s.end, options, wk => setFeudEnd(s, wk)) : null,
    h('p', { class: 'note' }, blockers.length ? `${blockedWords(blockers, page.nameOf).why}.` : s && s.start > now ? `Starts in ${buildWeek(s.start)}.` : feudRulesOn() ? 'Declared this week: it starts when the week runs.' : 'It starts with their first match.', ' ',
      h('button', { class: 'link', id: `feud-undo-${a}-${b}`, onclick: undo }, 'Undo')));
}

/**
 * The Feuds tab (D125 E3, D209): the All feuds table, with Start a feud above it, an Ended filter, a pinned Book this feud
 * on every row, and a row's fold with its storyline, ending and Drop.
 */
/**
 * A feud's plan as a sheet (D227): on a phone, the board's fold opens as a full-width modal over the board, the feud's
 * names, premise and origin at its head. Closing it (Close or Escape) closes the feud and puts focus back on its name;
 * a redraw that removes it closes nothing.
 */
function feudSheet(x: BoardRow, fold: HTMLElement, origin: string | null): HTMLElement {
  const premise = x.kind === 'run' ? x.r.premise : null;
  const dlg = h('dialog', { class: 'feud-sheet', id: 'feud-sheet', 'aria-labelledby': 'feud-sheet-title', onclose: () => {
    if (!dlg.isConnected) return;
    page.feudOpen = null; page.feudTake = null; page.focusAfter = `feud-toggle-${x.a}-${x.b}`; page.render();
  } },
    h('div', { class: 'fs-head' },
      h('div', { class: 'row', style: 'justify-content: space-between; flex-wrap: nowrap' },
        h('h2', { id: 'feud-sheet-title', tabindex: -1 }, `${page.nameOf(x.a)} vs ${page.nameOf(x.b)}`),
        h('button', { class: 'ghost', id: 'feud-sheet-close', onclick: () => (dlg as HTMLDialogElement).close() }, 'Close')),
      premise || origin ? h('p', { class: 'note' }, origin ? h('span', { class: 'badge' }, origin) : null, origin && premise ? ' ' : null, premise) : null),
    h('div', { class: 'fs-body' }, fold));
  return dlg;
}
/** Keep the original cells and sort controls. Measure the full table again when the available width changes. */
function fitFeudPairs(box: HTMLElement): void {
  box.id = 'fb-pairs';
  const columns = [...box.querySelectorAll<HTMLTableCellElement>('.fb-detail')].map(cell => ({
    cell, pair: cell.parentElement!.firstElementChild!, contents: [...cell.childNodes],
  }));
  let width = 0;
  const observer = new ResizeObserver(() => {
    if (!box.isConnected) { observer.disconnect(); return; }
    if (width === box.clientWidth) return;
    width = box.clientWidth;
    if (box.classList.contains('compact')) {
      box.classList.remove('compact');
      for (const { cell, contents } of columns) cell.append(...contents);
      box.querySelectorAll('.fb-line').forEach(line => line.remove());
    }
    if (phoneNow() || window.innerWidth >= 1280 || box.scrollWidth <= width) return;
    box.classList.add('compact');
    for (const { pair, contents } of columns) {
      let line = pair.querySelector('.fb-line');
      if (!line) { line = h('span', { class: 'row fb-line' }); pair.append(line); }
      line.append(...contents);
    }
  });
  observer.observe(box);
}
export function feudsBoard(): HTMLElement {
  const rows = reachableRows();
  const g = page.game!, now = g.world.week + 1, tags = feudTags(rows);
  const rels = feudRulesOn() ? g.world.relationships : [];
  const board: BoardRow[] = [
    ...rows.map((r): BoardRow => ({ kind: 'run', key: r.key, a: r.a, b: r.b, r })),
    ...pendingFeuds().map((p): BoardRow => ({ kind: 'pending', key: p.key, a: p.a, b: p.b, p })),
    ...endedPairs(rels, now).map((e): BoardRow => ({ kind: 'ended', key: pairKey(e.a, e.b), a: e.a, b: e.b, week: e.week, reason: e.reason })),
  ];
  const run = (x: BoardRow) => (x.kind === 'run' ? x.r : null);
  const rank = (x: BoardRow) => (x.kind === 'run' ? 0 : x.kind === 'pending' ? 1 : 2);
  const origin = (x: BoardRow): string | null => {
    const prog = g.world.relationships.find((y) => pairKey(y.a, y.b) === x.key)?.program;
    return x.kind === 'run' && prog ? ORIGIN_WORD[feudOrigin(prog)] : x.kind === 'pending' ? 'Yours' : null;
  };
  const strays = page.strayPairs();
  const offFlag = (x: BoardRow): HTMLElement | null => {
    const s = x.kind === 'ended' ? null : scriptOfPair(x.a, x.b), w = s ? offScriptWeek(s, now, strays.has(x.key)) : null;
    return w === null ? null : h('span', { class: 'bad off-script', id: `feud-off-${x.a}-${x.b}` }, `⚑ Week ${page.wkNo(w)} off script`);
  };
  const toggle = (x: BoardRow) => { page.feudOpen = page.feudOpen === x.key ? null : x.key; if (page.feudOpen === null) page.feudTake = null; page.focusAfter = `feud-toggle-${x.a}-${x.b}`; page.render(); };
  const feudName = (x: BoardRow) => (x.kind === 'ended' ? h('span', { class: 'feud-names' }, page.who(x.a), h('span', { class: 'note' }, ' vs '), page.who(x.b))
    : h('button', { class: 'link feud-toggle', id: `feud-toggle-${x.a}-${x.b}`, 'aria-expanded': String(page.feudOpen === x.key), 'aria-controls': `feud-fold-${x.a}-${x.b}`, onclick: () => toggle(x) }, `${page.nameOf(x.a)} vs ${page.nameOf(x.b)}`));
  const labelBadge = (l: string) => h('span', { class: `badge ${l === 'Eligible for a payoff' ? 'ok tag-ends' : l === 'Hottest feud' ? 'tag-hot' : 'tag-paper'}` }, l);
  const labelsFor = (x: BoardRow) => (x.kind === 'run' && x.r.status !== 'hold' ? labelsOf(x.key, tags) : []);
  const fold = (x: BoardRow) => (x.kind === 'ended' || page.feudOpen !== x.key ? null : x.kind === 'pending' ? pendingFold(x.p) : feudFold(x.r, tags));
  // On a phone (D227) an open feud's plan is a sheet over the board, in Rows and in Compare, never a fold in the table.
  const phone = phoneNow();
  const sheetRow = phone ? board.find((x) => x.kind !== 'ended' && x.key === page.feudOpen) ?? null : null;
  const slotText = (x: BoardRow) => {
    if (x.kind === 'ended') return '';
    const booked = slotsThisWeek().get(x.key);
    if (booked) return booked.join(', ');
    const note = page.step?.kind === 'decision' && page.step.decision.kind === 'cards' ? page.step.decision.notes?.loop : null;
    // A gap alone could be an injury or the owner's edit. Only attribute the booker's own call.
    if (note && [feudRestLine(page.nameOf(x.a), page.nameOf(x.b)), feudRestLine(page.nameOf(x.b), page.nameOf(x.a))].some(line => note.includes(line))) {
      return "not booked · They met last week. The booker called for a promo instead.";
    }
    return 'not booked';
  };
  const feudCell = (x: BoardRow) => h('span', { class: 'row', style: 'gap: 6px; flex-wrap: nowrap' }, page.pairFaces(x.a, x.b, 24),
    h('span', { class: 'cell-stack' },
      feudName(x),
      x.kind === 'run' && x.r.premise ? h('span', { class: 'note feud-premise', title: 'The premise this feud is sold on' }, x.r.premise) : null,
      ((o, ls) => (o || ls.length ? h('span', { class: 'row feud-labels', style: 'gap: 4px' }, o ? h('span', { class: 'badge' }, o) : null,
        ls.map(labelBadge)) : null))(origin(x), labelsFor(x))));
  const statusCol = (x: BoardRow): HTMLElement => {
    if (x.kind === 'ended') return h('span', { class: 'cell-stack' }, h('span', { class: 'fresh stale' }, 'Ended'), h('span', { class: 'note num' }, `Week ${page.wkNo(x.week)} · ${END_WORDS[x.reason]}`));
    const warning = !calledOn('drop', x.a, x.b) && rowWarning(x.a, x.b);
    if (warning) return h('span', { class: 'bad', id: `feud-dates-${x.a}-${x.b}` }, warning);
    if (x.kind === 'pending') {
      const block = blockNote(x.a, x.b, 'row'), start = x.p.script?.start ?? now;
      return h('span', { class: 'cell-stack' },
        block ? statusChip('blocked', null) : h('span', { class: 'fresh fresh-ok' }, start > now ? `Starts in ${buildWeek(start)}` : 'Starts this week'),
        block, offFlag(x));
    }
    if (calledOn('drop', x.a, x.b)) return h('span', { class: 'fresh stale' }, 'Dropped this week');
    if (x.r.status !== 'hold' && !x.r.timing.next && payoffLimit(x.a, x.b, now, page.feudEndWeek())) {
      return h('span', { class: 'cell-stack' }, 'No big show fits', offFlag(x));
    }
    return h('span', { class: 'cell-stack' }, statusChip(x.r.status, x.r.timing.next, x.r.statusText), offFlag(x));
  };
  const heatCol: SimCol<BoardRow> = { key: 'heat', label: 'Heat', title: 'The booker\'s estimate, and its change since last week', sort: (x, y) => rank(y) - rank(x) || (run(x)?.heat ?? 0) - (run(y)?.heat ?? 0), cell: (x) => (x.kind === 'run' ? heatBar(x.r) : h('span', { class: 'note' }, '—')) };
  const builtCol: SimCol<BoardRow> = { key: 'weeks', label: 'Built', title: 'Completed weeks; marks where it\'s eligible for a payoff and where it goes stale', sort: (x, y) => rank(y) - rank(x) || (run(x)?.weeks ?? 0) - (run(y)?.weeks ?? 0), cell: (x) => (x.kind === 'run' ? builtBar(x.r.weeks) : h('span', { class: 'note' }, '—')) };
  // Nothing in it (audit pass 2): one sentence and the action, no search, chips, count or table; only ended feuds, the
  // sentence and the ended rows shown as they are, with the saved filter left alone, so a feud started next is listed.
  const running = board.filter((x) => x.kind !== 'ended').length;
  const state = feudsEmpty({ running, ended: board.length - running, candidates: running ? 1 : startPairs()?.length ?? 0 });
  const help = page.helpCard('feuds-help', 'How feuds work', feudsHelp({ minWeeks: page.C.BLOWOFF_MIN_WEEKS, staleWeeks: page.C.MAX_RUN, ...(page.game?.world.repeatRules ? { minMatches: BLOWOFF_MIN_MEETINGS } : {}) }).filter((x) => feudRulesOn() || x.title !== 'How a feud starts and ends'));
  return h('div', { class: 'stack' },
    h('div', { class: 'row section-head', style: 'justify-content: space-between' }, h('div', { class: 'row', style: 'gap: 8px' }, h('h2', { id: 'feuds-board-title', tabindex: -1 }, 'All feuds'), help),
      page.feudStart || state === 'none-blocked' ? null : h('button', { class: 'primary', id: 'feud-start', onclick: () => { page.feudStart = { form: null }; page.focusAfter = 'feud-start-title'; page.render(); } }, page.ic('edit', 13), 'Start a feud')),
    state === 'table' ? null : h('p', { class: 'feuds-empty', id: 'feuds-empty' }, state === 'none-blocked' ? NONE_FREE : 'No feuds running.'),
    page.feudStart ? feudStartPanel() : null,
    feudAskPanel(),
    state === 'none-start' || state === 'none-blocked' ? null : simTable<BoardRow>('feuds-board', board, [
      { key: 'feud', label: 'Feud', sort: (x, y) => rank(y) - rank(x) || (page.nameOf(y.a) < page.nameOf(x.a) ? 1 : -1), cell: feudCell },
      heatCol,
      builtCol,
      { key: 'status', label: 'Status', sort: (x, y) => rank(y) - rank(x) || (run(x) && run(y) ? ['hold', 'late', 'december', 'now'].indexOf(run(x)!.status) - ['hold', 'late', 'december', 'now'].indexOf(run(y)!.status) || (run(y)!.timing.next ?? 999) - (run(x)!.timing.next ?? 999) : 0),
        cell: statusCol },
      ...(page.noClassic() ? [] : [{ key: 'december', cls: 'fb-detail', label: 'December', title: 'Fresh or stale at the Classic, for a feud eligible by then', cell: (x: BoardRow) => ((d) => (d ? h('span', { class: `fresh ${d[1]}` }, d[0]) : h('span', { class: 'note' }, '—')))(x.kind === 'run' ? decemberWords(x.r) : null) }]),
      { key: 'last', cls: 'fb-detail', label: 'Last result', sort: (x, y) => (run(x)?.last?.stars ?? -1) - (run(y)?.last?.stars ?? -1), cell: (x) => (x.kind === 'run' && x.r.last ? h('span', { class: 'cell-stack', title: x.r.last.text }, h('span', { class: 'stars' }, starText(x.r.last.stars)), h('span', { class: 'note' }, x.r.last.short)) : h('span', { class: 'note' }, '—')) },
      { key: 'slot', label: 'This week', sort: (x, y) => Number(slotsThisWeek().has(x.key)) - Number(slotsThisWeek().has(y.key)), cell: (x) => (x.kind === 'ended' ? h('span', { class: 'note' }, '—') : h('span', { class: slotsThisWeek().has(x.key) ? '' : 'note' }, slotText(x))) },
      { key: 'act', label: '', cls: 'pin-act', cell: (x) => (x.kind === 'ended' ? null : feudActCell(x)) },
    ], {
      fitTable: fitFeudPairs, sort: 'heat', caption: 'Feuds', empty: 'No feuds match.', noMatch: 'No feud matches this search or these filters.',
      search: (x) => `${page.nameOf(x.a)} ${page.nameOf(x.b)}`,
      rowId: (x) => `feud-row-${x.a}-${x.b}`,
      fold: (x) => (phone ? null : fold(x)),
      // On a phone (D227): the two faces, the name (it opens the sheet) and at most the first label on line 1, Book this
      // feud beside them; line 2 heat, weeks built, status and where it's booked, as the table's cells say them.
      phone: {
        key: (x) => `${x.a}-${x.b}`, name: (x) => `${page.nameOf(x.a)} vs ${page.nameOf(x.b)}`, skip: ['feud'],
        title: (x) => h('span', { class: 'row', style: 'gap: 6px; flex-wrap: nowrap' }, page.pairFaces(x.a, x.b, 28),
          h('span', { class: 'cell-stack' }, feudName(x), ((l) => (l ? h('span', { class: 'row feud-labels' }, labelBadge(l)) : null))(labelsFor(x)[0]))),
        items: (x) => [
          { key: 'heat', label: 'Heat', text: x.kind === 'run' ? cellText(heatCol.cell(x)) : '' },
          { key: 'weeks', label: 'built', text: x.kind === 'run' ? cellText(builtCol.cell(x)) : '' },
          { key: 'status', label: '', text: ((el) => (el.querySelectorAll('button').forEach((b) => b.remove()), cellText(el)))(statusCol(x)) },
          { key: 'slot', label: '', text: slotText(x) },
        ],
        // A storyline that can't start keeps its one-click end of the other feud, in the row's ⋯ menu (the table has it in Status).
        actions: (x) => ({ row: x.kind === 'ended' ? [] : [feudActCell(x)], menu: x.kind === 'pending' ? [...(blockNote(x.a, x.b, 'row', `feuds-board-row-${x.a}-${x.b}`)?.querySelectorAll('button') ?? [])] : [] }),
      },
      ...(feudRulesOn() && state !== 'ended-only' ? { only: { key: 'ended', test: (x: BoardRow) => x.kind === 'ended' } } : {}),
      filters: [
        { key: 'now', label: 'Eligible for a payoff', group: 'status', test: (x) => run(x)?.status === 'now' },
        { key: 'december', label: `Eligible ${page.byEnd()}`, group: 'status', test: (x) => run(x)?.status === 'december' || run(x)?.status === 'now' },
        { key: 'stale', label: 'Going stale', test: (x) => run(x)?.fresh === 'stale' || run(x)?.fresh === 'peaking' },
        { key: 'booked', label: 'On the card', test: (x) => x.kind !== 'ended' && slotsThisWeek().has(x.key) },
        ...(feudRulesOn() ? [{ key: 'ended', label: 'Ended', group: 'status', test: (x: BoardRow) => x.kind === 'ended' }] : []),
      ],
    }),
    sheetRow ? feudSheet(sheetRow, fold(sheetRow)!, origin(sheetRow)) : null);
}
/** Where the week stands: the Office step, the Cards step, or neither. */
const officeOrCards = () => (page.step?.kind === 'decision' ? page.step.decision.kind : null);

/** The booker's plan for a feud, in one line (D130; Codex I138: the Classic week, the two featured bouts, heat going in). */
function feudPlan(r: FeudRow, path: readonly HeatPathWeek[], end: number, saved: boolean): { text: string; cls: string } {
  if (r.status === 'hold') return { text: `${r.statusText}. It can't build until both can work.`, cls: 'warn' };
  const warn = officeOrCards() === 'cards' && !r.slot ? (feudRulesOn() ? "It isn't on this week's cards. " : "It isn't on this week's cards, so it will end unless you book it. ") : '';
  const wk = (w: number) => page.calendarWeek(w).weekOfYear;
  const show = (w: number) => (w === end ? page.classicShort() : `the week-${wk(w)} big show`);
  const at = (p: HeatPathWeek) => (page.blind() ? '' : ` (heat about ${p.heatIn.toFixed(2)} going in)`);
  const ends = path.filter((p) => p.canEnd), first = ends[0];
  const limit = !first && payoffLimit(r.a, r.b, page.game!.world.week + 1, end);
  if (limit) return { text: `${limit.why} No big show fits. I'd give them one match and move on.`, cls: 'warn' };
  const atClassic = path.find((p) => p.week === end);
  // A payoff at the Classic itself is no later than its peak while it goes in fresh (I501).
  const staleFrom = path.find((p) => p.stale && !(p.week === end && p.canEnd && !p.staleIn))?.week;
  const earlier = ends.filter((p) => !p.staleIn && p.week !== end);
  const best = earlier.reduce<HeatPathWeek | null>((b, p) => (!b || p.heatIn > b.heatIn ? p : b), null);
  const ready = r.timing.eligible, short = r.weeks >= page.C.BLOWOFF_MIN_WEEKS ? matchesShort(page.matchesOwed(page.programNow(r.a, r.b))) : null;
  const from = first && !ready && first.week !== end ? `Next payoff date: ${payoffDate(first.week)}, ${show(first.week)}. ` : '';
  let text: string;
  if (!path.length) text = 'No read yet: the booker projects feuds once he has a read on both wrestlers.';
  else if (path[0]!.week === end) text = !first ? `Not eligible for a payoff tonight: it ${short ?? `needs ${page.C.BLOWOFF_MIN_WEEKS} completed weeks`}.`
    : `Eligible for a payoff tonight at ${page.classicShort()}${path[0]!.staleIn ? ', and should: it\'s stale and its heat is draining' : ''}.${saved ? ' The booker would end it tonight.' : ' The booker would give the featured bouts to hotter feuds.'}`;
  else if (!first) text = `Not eligible ${page.byEnd()} (${r.weeks} wk built): ${page.noClassic() ? 'it can still build heat, but it can\'t be paid off before the run ends' : 'use it to build heat for next year, or let it go'}.`;
  else if (path[0]!.stale) text = `Past its peak at ${r.weeks} weeks: its heat is draining. End it at ${show(first.week)}.`;
  else if (atClassic?.canEnd && !atClassic.staleIn && saved) text = `${from}Save it for ${page.classicShort()}: it's eligible there and fresh ${page.atEnd()}${at(atClassic)}.`;
  else if (best) text = `${from}Blow it off at ${show(best.week)}${at(best)}${staleFrom ? `, before it goes stale in week ${wk(staleFrom)}` : atClassic?.canEnd && !atClassic.staleIn ? `: ${page.classicShort()}'s featured bouts go to hotter feuds` : ''}.`;
  else if (atClassic?.canEnd && !atClassic.staleIn) text = `${from}It's eligible at ${page.classicShort()} too, lower on the card${at(atClassic)}.`;
  else text = `It goes stale${staleFrom ? ` from week ${wk(staleFrom)}` : ''}: end it at ${show(first.week)}.`;
  return { text: warn + text, cls: warn ? 'bad' : '' };
}

/**
 * A premise feud on the Feuds tab (D178): the premise beside the heat, its route as the plan, and its weeks so far, each
 * marked on its route, stalled (on the week it happened) or neither.
 */
function premiseStrip(a: string, b: string, weeks: number): HTMLElement | null {
  const g = page.game!, k = page.pairKeyOf(a, b);
  const pm = premiseOf(g.world.relationships.find((x) => x.key === k));
  if (!pm) return null;
  const since = g.world.week - weeks;
  const past = g.reports.filter((r) => r.week > since).flatMap((r) => (r.premises ?? []).filter((x) => page.pairKeyOf(...x.ids) === k).map((x) => ({ week: r.week, verdict: x.verdict })));
  const guide = premiseGuide(pm, a, b, page.nameOf);
  const MARK = { route: '✓', stall: '✗', neither: '·' } as const, WORD = { route: 'on its route', stall: 'stalled', neither: 'neither' } as const;
  return h('div', { class: 'fp-premise', id: `fp-premise-${a}-${b}` },
    h('p', {}, h('b', {}, `Sold as ${PREMISE_TITLE[pm.kind]}`), h('span', { class: 'note' }, ` · ${FIT_WORD[pm.fit].toLowerCase()} · ${pm.routes} week${pm.routes === 1 ? '' : 's'} on its route${pm.stalls ? `, stalled ${pm.stalls}` : ''}`)),
    h('p', { class: 'note' }, h('b', {}, 'The plan: '), guide.route, ' ', h('b', {}, 'The payoff: '), guide.payoff),
    past.length ? h('ol', { class: 'plain premise-weeks', 'aria-label': 'Its weeks so far' }, past.map((x) => h('li', { class: `premise-mark ${x.verdict}`, id: `fp-premise-${a}-${b}-${x.week}`, title: `Week ${page.wkNo(x.week)}: ${WORD[x.verdict]}` },
      h('span', { class: 'num' }, String(page.calendarWeek(x.week).weekOfYear)), ' ', MARK[x.verdict], x.verdict === 'stall' ? ' stalled' : ''))) : null);
}
