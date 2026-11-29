/**
 * Payoff: the playable owner prototype (D102, D113, D114). One week per turn: the owner's decisions, the booker's proposed
 * cards to approve or edit, refusals and broken finishes, then the week's shows. The engine runs in the page; the player
 * sees what an owner would: his own books, the office's estimates, the inbox, attributed advice, and a ringside critic.
 */
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  ENGINE_VERSION, ROAD_TO_DECEMBER, RULESET_VERSION, STANDARD_SCENARIO, bookerRecoveryAdvice, bookerRefusalAdvice, bookerTrustLabel, bufferWeeks,
  calendarWeek, checkRecoveryPlan, isEventBudgetWeek, weekNights, isValidPrice, judgeRoadToDecember, letterBand, occasionLift, positionLabel, startRoadToDecember,
  cardMinutes, showMinutes, stepWeek, weeksToTentpole,
  type BookerView, type Card, type Cents, type Decision, type FinishType, type MatchBooking, type OwnerDecisions, type OwnerRosterEntry, type OwnerView, type RecoveryPlan,
  type RefusalResponse, type StepResult, type TickResult, type WeekAnswers, type WeekCards,
} from '@payoff/engine';
import { renderItem } from '@payoff/media';
import { directory, nameIn, townIn, weekLabel, weekReport, type WeekReport } from './report';
import { checkSave, droppedNotice, type Dropped, type Save } from './save';

const C = loadPinnedConstants();
const SAVE_KEY = 'payoff-road-to-december';
const CONSTANTS_HASH = constantsHash(C);
/** The named starting challenge (Codex review): a territory the office alone can't quite win. */
const CHALLENGE_TERRITORY = 2;

// ---- state -------------------------------------------------------------------


let game: Save | null = null;
let step: StepResult | null = null;
let screen: 'start' | 'busy' | 'play' | 'end' = 'start';
let sideTab: 'calendar' | 'feuds' | 'inbox' | 'roster' | 'books' = 'calendar';
/** On a phone, which view fills the screen (D119 item 13); a desktop shows all three. */
let phoneView: 'desk' | 'files' | 'results' = 'desk';
/** The card editor's open card and open bout (D119 item 6). */
let cardTab: 'loop' | 'big' = 'loop';
let openBout: string | null = null;
let lastOwnerView: OwnerView | null = null;
/** The booker's latest view, and the week it was taken (the Feuds file only borrows its heat estimates). */
let lastBookerView: { week: number; view: BookerView } | null = null;
/** Names known from the decision views (a prospect who arrived this week isn't in the committed world yet). */
const viewNames = new Map<string, string>();
let startNotice = '';
let storageWarning = '';
let rejectedSave: string | null = null;
let cardsNotice = '';
/** Minutes fields holding text that isn't a whole number from 1 to 60, by field ID: shown as typed, and approval waits (D117). */
const badMinutes = new Map<string, string>();
/** Move keyboard focus to the desk's heading after the next render (a new decision is on the desk). */
let focusDesk = false;
/** What "Play to week…" did, shown above the desk until dismissed or the next week is run (D119 item 5). */
interface Recap { rows: Array<{ label: string; gate: number; net: number; notes: string[] }>; stop: string }
let recap: Recap | null = null;
/** The Ready screen's receipt, cached for the answers it was built from. */
let receiptCache: { key: string; rows: ReceiptRow[] } | null = null;

// ---- helpers -----------------------------------------------------------------

type Child = Node | string | number | null | undefined | false | Child[];
function h(tag: string, attrs: Record<string, unknown> = {}, ...kids: Child[]): HTMLElement {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v as EventListener);
    else if (k === 'value') (el as HTMLInputElement).value = String(v);
    else if (k === 'checked') (el as HTMLInputElement).checked = Boolean(v);
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  const add = (c: Child): void => {
    if (c === null || c === undefined || c === false) return;
    if (Array.isArray(c)) { c.forEach(add); return; }
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  };
  kids.forEach(add);
  return el;
}
const dollars = (cents: number) => `$${Math.round(cents / 100).toLocaleString('en-US')}`;
const price = (cents: number) => `$${(cents / 100).toFixed(2)}`;
const nameOf = (id: string | null | undefined) => (id ? viewNames.get(id) ?? nameIn(game!.world, id) : 'nobody');
const grade = (v: number) => letterBand(v);
const starText = (s: number | null) => (s === null ? 'unrated' : `${s.toFixed(2).replace(/\.?0+$/, '')}★`);
const FINISH_WORDS: Record<string, string> = { clean: 'clean', dirty: 'dirty', dq: 'DQ', no_contest: 'no contest' };
const pairKeyOf = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);
const bookerName = () => game!.world.characters[game!.world.promotion?.staff.booker.id ?? '']?.name ?? 'your booker';

// ---- saving ------------------------------------------------------------------

function save(): void {
  if (!game) return;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(game)); storageWarning = ''; } catch { storageWarning = 'This browser isn\'t keeping a save, so refreshing or closing the page will lose this game.'; }
}

/** The saved game, if it is whole and from this build; otherwise null, with the reason in `rejectedSave` (I111). */
function loadSave(): Save | null {
  let raw: string | null;
  try { raw = localStorage.getItem(SAVE_KEY); } catch { return null; }
  if (!raw) return null;
  let parsed: unknown;
  try { parsed = JSON.parse(raw); } catch { rejectedSave = 'it could not be read'; return null; }
  const s = checkSave(parsed, { engine: ENGINE_VERSION, constantsHash: CONSTANTS_HASH, rulesetVersion: RULESET_VERSION, scenarioId: ROAD_TO_DECEMBER.id });
  if (typeof s === 'string') { rejectedSave = s; return null; }
  return s;
}
function clearSave(): void { try { localStorage.removeItem(SAVE_KEY); } catch { /* nothing kept */ } rejectedSave = null; }

/** Resume a save; if anything in it breaks the first screen, turn it away and go back to the picker (I111). */
function resume(saved: Save & { dropped?: Dropped }): void {
  try {
    resetViews();
    if (saved.dropped) startNotice = droppedNotice(saved.dropped);
    game = saved;
    screen = saved.verdict ? 'end' : 'play';
    afterChange();
    focusDesk = false;
    render();
  } catch (e) {
    game = null;
    screen = 'start';
    rejectedSave = `it couldn't be shown (${e instanceof Error ? e.message : String(e)})`;
    render();
  }
}

// ---- the game loop -------------------------------------------------------------

/** A new campaign starts with no views, names or estimates from the last one (I114). */
function resetViews(): void {
  viewNames.clear();
  lastOwnerView = null;
  lastBookerView = null;
  badMinutes.clear();
  cardsNotice = '';
  recap = null;
  receiptCache = null;
  phoneView = 'desk';
  cardTab = 'loop';
  openBout = null;
}

/** Open a side file; on a phone, switch to the Files view (D119 items 10, 12). */
function openFile(tab: typeof sideTab): void {
  sideTab = tab;
  phoneView = 'files';
  render();
  document.getElementById(`tab-${tab}`)?.focus({ preventScroll: true });
  document.getElementById(`tab-${tab}`)?.scrollIntoView({ block: 'nearest' });
}

function newGame(seed: number): void {
  screen = 'busy';
  startNotice = '';
  render();
  setTimeout(() => {
    try {
      const identity = { seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: CONSTANTS_HASH };
      const { world, scenario } = startRoadToDecember(identity, C);
      game = { v: 2, engine: ENGINE_VERSION, world, scenario, answers: {}, answersWeek: world.week + 1, reports: [], verdict: null, draft: null };
      clearSave();
      resetViews();
      afterChange();
      screen = 'play';
      save();
    } catch (e) {
      game = null;
      screen = 'start';
      const folded = e instanceof Error && /folded/.test(e.message);
      startNotice = folded ? `The promotion in territory ${seed} went out of business before you could take it over. Try another number.` : `Territory ${seed} couldn't be set up (${e instanceof Error ? e.message : String(e)}). Try another number.`;
    }
    render();
  }, 30);
}

function afterChange(): void {
  if (!game) return;
  step = stepWeek(game.world, C, game.answers);
  if (step.kind === 'decision') {
    const d = step.decision;
    if (d.kind === 'cards') { lastBookerView = { week: d.view.calendar.week, view: d.view }; for (const r of d.view.roster) viewNames.set(r.id, r.name); }
    else { lastOwnerView = d.view; for (const r of [...d.view.roster, ...d.view.pool]) if (r.name) viewNames.set(r.id, r.name); }
  }
  // After a resume past the office decision, recover this week's office view (it stops before any show), so the Roster
  // and Feuds files read the decision-stage roster (I116).
  if (game.answers.owner && !(lastOwnerView && lastOwnerView.calendar.week === game.world.week + 1)) {
    const { owner: _o, ...rest } = game.answers;
    const s = stepWeek(game.world, C, rest);
    if (s.kind === 'decision' && s.decision.kind === 'owner') { lastOwnerView = s.decision.view; for (const r of [...s.decision.view.roster, ...s.decision.view.pool]) if (r.name) viewNames.set(r.id, r.name); }
  }
  if (game.draft && (step.kind !== 'decision' || step.decision.key !== game.draft.key)) game.draft = null;
  cardsNotice = '';
  if (step.kind !== 'decision' || step.decision.kind !== 'cards') { badMinutes.clear(); cardTab = 'loop'; openBout = null; }
  focusDesk = true;
  phoneView = 'desk';
}

function answer(update: (a: WeekAnswers) => WeekAnswers): void {
  if (!game) return;
  game.answers = update(game.answers);
  game.draft = null;
  afterChange();
  save();
  render();
}

/** The answers with the office's proposal for every decision left this week, and where that leaves the week. */
function officeRest(start: WeekAnswers): { answers: WeekAnswers; step: StepResult } {
  let a = start;
  for (let guard = 0; guard < 40; guard++) {
    const s = stepWeek(game!.world, C, a);
    if (s.kind !== 'decision') return { answers: a, step: s };
    a = withProposal(a, s.decision);
  }
  return { answers: a, step: stepWeek(game!.world, C, a) };
}

/**
 * Hand the rest of the week to the office (D119 items 3, 4): `prep` keeps or drops the player's unsaved edit first. With
 * `run`, a finished week runs at once; otherwise the Ready screen shows the receipt.
 */
function delegate(prep: (a: WeekAnswers) => WeekAnswers, run: boolean): void {
  if (!game) return;
  const r = officeRest(prep(game.answers));
  if (run && r.step.kind === 'done') { game.answers = r.answers; game.draft = null; commitWeek(r.step.result); return; }
  answer(() => r.answers);
}

/** Approve an answer and, if nothing else is owed this week, run it (D119 item 4); a refusal or broken finish still owed opens first. */
function answerAndRun(update: (a: WeekAnswers) => WeekAnswers): void {
  if (!game) return;
  game.answers = update(game.answers);
  game.draft = null;
  afterChange();
  if (step?.kind === 'done') { commitWeek(step.result); return; }
  save();
  render();
}

/**
 * Play ahead to the first decision of week `target` (absolute), the office deciding everything between with the normal
 * simulation (D119 item 5). Stops early at a fold, the end, a rejected answer, or (with `pause`) a refusal or broken finish.
 */
function playAhead(target: number, pause: boolean, prep: (a: WeekAnswers) => WeekAnswers): void {
  if (!game) return;
  const rows: Recap['rows'] = [];
  let a = prep(game.answers), stop = '';
  game.draft = null;
  badMinutes.clear();
  for (let guard = 0; guard < 600; guard++) {
    if (screen === 'end') { stop = 'The scenario ended.'; break; }
    if (game.world.week + 1 >= target) { stop = `Stopped at ${weekLabel(game.world.week + 1)}.`; break; }
    const s = stepWeek(game.world, C, a);
    if (s.kind === 'decision') {
      if (pause && (s.decision.kind === 'refusal' || s.decision.kind === 'recovery')) { stop = `Paused in ${weekLabel(game.world.week + 1)}: ${s.decision.kind === 'refusal' ? 'a wrestler refuses' : 'a broken finish'} for you to decide.`; break; }
      a = withProposal(a, s.decision);
      continue;
    }
    if (s.kind !== 'done') { stop = 'Stopped: something needs your attention.'; break; }
    const rep = applyWeek(s.result);
    a = {};
    const notes = [
      ...rep.nights.flatMap((n) => n.matches.filter((m) => m.broken).map((m) => `${n.day}: ${m.a} vs ${m.b}, broken finish`)),
      ...rep.feudsEnded.map((f) => `${f.a} vs ${f.b} ${f.how === 'blowoff' ? 'blown off' : 'ended'}`),
      ...rep.cancelled.map((c) => `cancelled: ${c}`),
    ];
    rows.push({ label: rep.label.replace(/^Year \d+ · /, ''), gate: rep.nights.reduce((x, n) => x + n.gate, 0), net: rep.cashAfter - rep.cashBefore, notes });
  }
  game.answers = a;
  recap = { rows, stop };
  afterChange();
  save();
  render();
  window.scrollTo({ top: 0 });
}

function withProposal(a: WeekAnswers, d: Decision): WeekAnswers {
  switch (d.kind) {
    case 'owner': return { ...a, owner: d.proposal };
    case 'cards': return { ...a, cards: d.proposal };
    case 'refusal': return { ...a, refusals: { ...a.refusals, [d.key]: d.proposal } };
    case 'recovery': return { ...a, recoveries: { ...a.recoveries, [d.key]: d.proposal } };
  }
}

/** Record a played week: its report, the new world, a fresh set of answers, and the verdict at the end. */
function applyWeek(result: TickResult): WeekReport {
  const g = game!;
  const rep = weekReport(g.world, result);
  g.reports.push(rep);
  g.world = result.world;
  g.answers = {};
  g.answersWeek = result.world.week + 1;
  g.draft = null;
  badMinutes.clear();
  if (result.world.status === 'folded' || result.world.week >= g.scenario.endWeek) {
    g.verdict = judgeRoadToDecember(g.scenario, result.world, result.events);
    screen = 'end';
  }
  return rep;
}

function commitWeek(result: TickResult): void {
  if (!game) return;
  applyWeek(result);
  recap = null;
  afterChange();
  save();
  render();
  window.scrollTo({ top: 0 });
}

function setDraft(key: string, value: unknown, rerender = true): void {
  if (!game) return;
  game.draft = { key, week: game.world.week + 1, value };
  save();
  if (rerender) render();
}
function draftFor<T>(key: string, init: () => T): T {
  if (!game!.draft || game!.draft.key !== key || game!.draft.week !== game!.world.week + 1) game!.draft = { key, week: game!.world.week + 1, value: init() };
  return game!.draft.value as T;
}

// ---- rendering -------------------------------------------------------------------

function render(): void {
  const app = document.getElementById('app')!;
  const focusedId = document.activeElement instanceof HTMLElement && document.activeElement.id ? document.activeElement.id : null;
  const newDecision = focusDesk;
  focusDesk = false;
  app.replaceChildren(...(screen === 'start' ? startScreen() : screen === 'busy' ? [h('p', { class: 'busy', role: 'status' }, 'Setting up the territory…')] : screen === 'end' ? endScreen() : playScreen()));
  if (newDecision) {
    // A new decision: bring its heading into view and give it focus (I111).
    const head = document.getElementById('desk-title');
    head?.scrollIntoView({ block: 'start' });
    head?.focus({ preventScroll: true });
  } else if (focusedId) {
    // The same decision, re-rendered: keep the control and the scroll position.
    document.getElementById(focusedId)?.focus({ preventScroll: true });
  }
}

function startScreen(): HTMLElement[] {
  const saved = rejectedSave === null ? loadSave() : null;
  const seedInput = h('input', { type: 'number', id: 'seed', value: 7, min: 1, max: 99999, 'aria-label': 'Territory number' }) as HTMLInputElement;
  return [h('section', { class: 'hero' },
    h('div', { class: 'wordmark' }, 'Pay', h('span', {}, 'off')),
    h('h2', {}, ROAD_TO_DECEMBER.title),
    h('p', {}, 'It is the autumn of the first year. You have just taken over a wrestling promotion running five towns a week, with a big show at the end of each month and the year\'s biggest night, the tentpole, in December. You own the business: the booker proposes the cards, and you approve them or change them.'),
    h('ul', { class: 'brief' },
      h('li', {}, 'In week 40, set your December event budget: production makes the night\'s matches better, promotion fills the building.'),
      h('li', {}, 'Build a feud through the October and November big shows and blow it off at the tentpole in week 51. A blowoff needs a feud that has run at least four weeks.'),
      h('li', {}, 'You win if a blowoff at the tentpole rates 4★ or better, the tentpole draws 90% of the house, and you end with more cash than you started.')),
    h('p', { class: 'note' }, 'Star ratings come from a ringside critic who is usually close but can be off by a quarter or half star. The official ratings are revealed at the end.'),
    startNotice ? h('p', { class: 'error', role: 'alert' }, startNotice) : null,
    rejectedSave ? h('div', { class: 'row', role: 'alert' }, h('p', { class: 'error' }, `Your saved game couldn't be loaded: ${rejectedSave}.`), h('button', { id: 'discard-save', onclick: () => { clearSave(); render(); } }, 'Discard it')) : null,
    h('div', { class: 'row' },
      h('button', { class: 'primary', id: 'start-challenge', onclick: () => newGame(CHALLENGE_TERRITORY) }, `Take the challenge: territory ${CHALLENGE_TERRITORY}`),
      saved ? h('button', { id: 'continue', onclick: () => resume(saved) }, `Continue your game (week ${calendarWeek(saved.world.week + 1).weekOfYear})`) : null),
    h('div', { class: 'row' },
      h('label', { class: 'label', for: 'seed' }, 'Or another territory'), seedInput,
      h('button', { id: 'start-seed', onclick: () => newGame(Math.max(1, Math.floor(Number(seedInput.value) || 1))) }, 'Take it over')))];
}

function masthead(): HTMLElement {
  const w = game!.world, p = w.promotion;
  const shown = screen === 'end' ? w.week : w.week + 1;
  return h('header', { class: 'masthead' },
    h('div', {}, h('div', { class: 'wordmark' }, 'Pay', h('span', {}, 'off')), h('div', { class: 'promo' }, p?.name ?? 'Out of business')),
    h('div', { class: 'ticker' },
      h('div', {}, h('span', { class: 'label' }, 'Week'), h('b', {}, `${calendarWeek(shown).weekOfYear}`), h('span', { class: 'note' }, calendarWeek(shown).monthName)),
      h('div', {}, h('span', { class: 'label' }, 'Cash'), h('b', {}, dollars(p?.cash ?? 0))),
      h('div', {}, h('span', { class: 'label' }, 'To the tentpole'), h('b', {}, `${Math.max(0, game!.scenario.endWeek - w.week)} wk`)),
      screen === 'play' ? nextShowLink(shown) : null),
    screen === 'play' ? weekSteps() : null);
}

/** The next big show, linking to the Calendar (D119 item 12). */
function nextShowLink(now: number): HTMLElement | null {
  let wk = now;
  while (wk <= game!.scenario.endWeek && !calendarWeek(wk).isBigShowWeek) wk++;
  if (wk > game!.scenario.endWeek) return null;
  const c = calendarWeek(wk);
  return h('div', {}, h('span', { class: 'label' }, c.isTentpole ? 'The tentpole' : 'Next big show'),
    h('button', { class: 'link next-show', id: 'next-show', onclick: () => openFile('calendar') }, wk === now ? 'This Saturday' : `Week ${c.weekOfYear}`));
}

/** This week's steps: Office ✓ → Cards → Run, with any refusal or broken finish (D119 item 13). */
function weekSteps(): HTMLElement {
  const a = game!.answers, s = step;
  const at = s?.kind === 'decision' ? s.decision.kind : s?.kind === 'done' ? 'run' : null;
  const items: Array<[string, boolean, boolean]> = [];
  if (Object.keys(a.recoveries ?? {}).length || at === 'recovery') items.push(['Broken finish', at !== 'recovery' && Object.keys(a.recoveries ?? {}).length > 0, at === 'recovery']);
  items.push(['Office', !!a.owner, at === 'owner'], ['Cards', !!a.cards, at === 'cards']);
  if (Object.keys(a.refusals ?? {}).length || at === 'refusal') items.push(['Refusals', at !== 'refusal', at === 'refusal']);
  items.push(['Run', false, at === 'run']);
  return h('ol', { class: 'steps', 'aria-label': 'This week' }, items.map(([label, done, current]) =>
    h('li', { class: done ? 'done' : current ? 'current' : '', 'aria-current': current ? 'step' : undefined }, done ? `${label} ✓` : label)));
}

function playScreen(): HTMLElement[] {
  const last = game!.reports.at(-1);
  return [masthead(),
    storageWarning ? h('p', { class: 'error', role: 'alert' }, storageWarning) : null,
    startNotice && game ? h('p', { class: 'note', role: 'status' }, startNotice) : null,
    h('nav', { class: 'views', 'aria-label': 'Views' }, (['desk', 'files', 'results'] as const).map((v) =>
      h('button', { id: `view-${v}`, class: 'tab', 'aria-pressed': String(phoneView === v), onclick: () => { phoneView = v; render(); window.scrollTo({ top: 0 }); } }, v === 'desk' ? 'Desk' : v === 'files' ? 'Files' : 'Results'))),
    h('div', { class: 'layout', 'data-view': phoneView },
      h('main', { class: 'stack' }, recap ? recapPanel(recap) : null, last ? resultsSummary(last) : null, desk(), last ? weekReportPanel(last, false) : h('p', { class: 'note results results-only' }, 'Results appear here after the first week runs.')),
      h('aside', { class: 'stack' }, sidePanel(), goalsPanel()))].filter((x): x is HTMLElement => x !== null);
}

function goalsPanel(): HTMLElement {
  return h('section', { class: 'panel' }, h('h3', {}, 'Your goals'),
    h('div', { class: 'goals' },
      h('div', { class: 'goal' }, h('i', {}, '·'), h('span', {}, 'A tentpole blowoff of a feud rated 4★ or better (the official rating, not the critic\'s)')),
      h('div', { class: 'goal' }, h('i', {}, '·'), h('span', {}, 'The tentpole draws 90% of the house')),
      h('div', { class: 'goal' }, h('i', {}, '·'), h('span', {}, `End with more than ${dollars(game!.scenario.startCash)}`))));
}

// ---- side files ---------------------------------------------------------------------

function sidePanel(): HTMLElement {
  const tab = (id: typeof sideTab, label: string) => h('button', { id: `tab-${id}`, 'aria-pressed': String(sideTab === id), class: sideTab === id ? 'tab on' : 'tab', onclick: () => { sideTab = id; render(); } }, label);
  const body = sideTab === 'calendar' ? calendarFile() : sideTab === 'feuds' ? feudsFile() : sideTab === 'inbox' ? inboxFile() : sideTab === 'roster' ? rosterFile() : booksFile();
  return h('section', { class: 'panel files-panel', 'aria-label': 'Files' }, h('div', { class: 'tabs' }, tab('calendar', 'Calendar'), tab('feuds', 'Feuds'), tab('inbox', 'Inbox'), tab('roster', 'Roster'), tab('books', 'Books')), body);
}

/**
 * The Calendar file (D119 item 12): the weeks of the scenario, each opening to its nights and towns. The budget week,
 * big shows and the tentpole are labelled; a big show lists the feuds old enough to be blown off by then; a played week
 * shows its gate and best match.
 */
function calendarFile(): HTMLElement {
  const g = game!, w = g.world, now = w.week + 1;
  const desk = deskRoster();
  const onRoster = desk ? new Set(desk.entries.map((r) => r.id)) : new Set(w.promotion?.roster ?? []);
  const feuds = w.relationships.filter((r) => r.program !== null && onRoster.has(r.a) && onRoster.has(r.b));
  const weeks = Array.from({ length: g.scenario.endWeek - g.scenario.startWeek + 1 }, (_, k) => g.scenario.startWeek + k);
  return h('div', { class: 'list calendar' }, weeks.map((wk) => {
    const c = calendarWeek(wk), rep = g.reports.find((r) => r.week === wk);
    const kind = c.isTentpole ? 'the tentpole' : c.isBigShowWeek ? 'big show' : null;
    const budget = isEventBudgetWeek(c, C);
    const gate = rep ? rep.nights.reduce((x, n) => x + n.gate, 0) : 0;
    const ready = c.isBigShowWeek && wk >= now ? feuds.filter((r) => r.program!.weeks + (wk - now) >= C.BLOWOFF_MIN_WEEKS) : [];
    const nights = rep
      ? rep.nights.map((n) => {
        const best = n.matches.filter((m) => m.critic !== null).sort((x, y) => (y.critic ?? 0) - (x.critic ?? 0))[0];
        return h('li', {}, h('b', {}, `${n.day} · ${n.town}`), h('span', { class: 'note num' }, ` ${n.attendance.toLocaleString('en-US')}/${n.capacity.toLocaleString('en-US')} · ${dollars(n.gate)}`),
          best ? h('div', { class: 'note' }, `Best: ${best.a} vs ${best.b}, ${starText(best.critic)} critic`) : null);
      })
      : weekNights(c).map((n) => h('li', {}, h('b', {}, `${n.day} · ${w.towns[n.townIndex]?.name ?? '?'}`), n.card === 'big' ? h('span', { class: 'note' }, ` · ${c.isTentpole ? 'the tentpole' : 'big show'}`) : h('span', { class: 'note' }, ' · loop card')));
    return h('details', { class: `cal-week${wk === now ? ' now' : ''}${kind ? ' big' : ''}`, id: `cal-week-${wk}`, open: wk === now || (kind !== null && wk > now && wk === weeks.find((x) => x > now && calendarWeek(x).isBigShowWeek)) },
      h('summary', {}, h('b', {}, `Week ${c.weekOfYear} · ${c.monthName}`),
        kind ? h('span', { class: `chip${c.isTentpole ? ' mine' : ''}` }, kind) : null, budget ? h('span', { class: 'chip' }, 'budget') : null, wk === now ? h('span', { class: 'chip' }, 'this week') : null,
        rep ? h('span', { class: 'note num' }, `gate ${dollars(gate)} · ${rep.cashAfter >= rep.cashBefore ? '+' : '−'}${dollars(Math.abs(rep.cashAfter - rep.cashBefore))}`) : null),
      h('ul', { class: 'nights' }, nights),
      c.isBigShowWeek && wk >= now ? h('p', { class: ready.length ? 'note good' : 'note' }, ready.length ? `Old enough to blow off by then: ${ready.map((r) => `${nameOf(r.a)} vs ${nameOf(r.b)}`).join('; ')}. ` : 'No running feud will be old enough to blow off by then. ',
        ready.length ? h('button', { class: 'link', onclick: () => openFile('feuds') }, 'See the feuds') : null) : null);
  }));
}

/**
 * A feud's December prospects (D114, I111). Eligibility is the engine's rule: a running feud with at least
 * BLOWOFF_MIN_WEEKS completed weeks. Past MAX_RUN a feud goes stale (its heat stops building), but it can still be
 * blown off while it runs.
 */
function feudOutlook(weeks: number): { now: boolean; december: boolean; stale: boolean; atTentpole: number } {
  const week = game!.world.week + 1;
  const toGo = calendarWeek(week).weekOfYear <= game!.scenario.endWeek ? weeksToTentpole(week) : 0;
  const atTentpole = weeks + toGo;
  return { now: weeks >= C.BLOWOFF_MIN_WEEKS, december: atTentpole >= C.BLOWOFF_MIN_WEEKS, stale: atTentpole > C.MAX_RUN, atTentpole };
}

/** The next week (from `week` on) with a big show, for "when can it be blown off". */
function nextBigShow(week: number): number {
  for (let k = 0; k < 6; k++) if (calendarWeek(week + k).isBigShowWeek) return week + k;
  return week;
}

/**
 * The roster at this week's decision stage, shared by the Roster and Feuds files (I116): the office's roster for this week
 * (after departures and the recoveries decided before it), less this week's release and plus this week's hire; or the
 * booker's roster once his cards are offered. `available` is who can work this week.
 */
function deskRoster(): { entries: OwnerRosterEntry[]; available: Set<string> } | null {
  const week = game!.world.week + 1;
  const ov = lastOwnerView && lastOwnerView.calendar.week === week ? lastOwnerView : null;
  if (!ov) return null;
  const o = game!.answers.owner;
  const hired = o?.hire ? ov.pool.find((x) => x.id === o.hire) : undefined;
  const entries = [...ov.roster.filter((r) => r.id !== o?.release && (r.status === 'active' || r.status === 'suspended')), ...(hired ? [{ ...hired, status: 'active' as const }] : [])];
  const bv = lastBookerView && lastBookerView.week === week ? lastBookerView.view : null;
  const available = new Set(bv ? bv.roster.map((r) => r.id) : entries.filter((r) => r.status === 'active').map((r) => r.id));
  return { entries, available };
}

function feudsFile(): HTMLElement {
  const w = game!.world;
  const week = w.week + 1;
  // The decision-stage roster (I116): a man released, departed or fired this week is gone; one suspended is on hold.
  const desk = deskRoster();
  const onRoster = desk ? new Set(desk.entries.map((r) => r.id)) : new Set(w.promotion?.roster ?? []);
  const out = (id: string) => desk !== null && !desk.available.has(id);
  const feuds = w.relationships.filter((r) => r.program !== null && onRoster.has(r.a) && onRoster.has(r.b));
  // Heat is the booker's attributed estimate; one more than a week old is hidden and no longer used to rank (I114).
  const bv = lastBookerView && lastBookerView.week >= week - 1 ? lastBookerView : null;
  const heat = (a: string, b: string) => bv?.view.pairs.get(pairKeyOf(a, b))?.estHeat ?? null;
  feuds.sort((x, y) => (heat(y.a, y.b) ?? 0) - (heat(x.a, x.b) ?? 0) || y.program!.weeks - x.program!.weeks);
  const ended = game!.reports.at(-1)?.feudsEnded ?? [];
  const lastFinish = (a: string, b: string): string | null => {
    const na = nameOf(a), nb = nameOf(b);
    for (const r of [...game!.reports].reverse()) for (const n of r.nights) for (const m of n.matches) if ((m.a === na && m.b === nb) || (m.a === nb && m.b === na)) return `${m.winner ?? 'nobody'} won, ${FINISH_WORDS[m.finish] ?? m.finish} (${r.label.replace(/^Year \d+ · /, '')})`;
    return null;
  };
  const big = nextBigShow(week);
  const bigLabel = big === week ? 'this Saturday\'s big show' : `the big show in week ${calendarWeek(big).weekOfYear} (${calendarWeek(big).monthName})`;
  const endedList = ended.length ? h('div', { class: 'item' }, h('b', {}, 'Ended last week'), ended.map((e) => h('p', { class: 'note' }, `${e.a} vs ${e.b}: ${e.how === 'blowoff' ? 'blown off' : 'over, because they stopped working together'}`))) : null;
  if (!feuds.length) return h('div', { class: 'list' }, endedList, h('p', { class: 'note' }, 'No feuds are running. The booker starts them on the cards; a blowoff needs one that has run four weeks.'));
  return h('div', { class: 'list' }, endedList, feuds.map((r) => {
    const o = feudOutlook(r.program!.weeks);
    const ht = heat(r.a, r.b);
    const last = lastFinish(r.a, r.b);
    const away = [r.a, r.b].filter(out);
    const built = `${r.program!.weeks} completed week${r.program!.weeks === 1 ? '' : 's'}`;
    const need = C.BLOWOFF_MIN_WEEKS - r.program!.weeks;
    const status = away.length
      ? `On hold: ${away.map(nameOf).join(' and ')} can't work this week (${desk!.entries.find((x) => x.id === away[0])?.status ?? 'unavailable'})`
      : o.now ? `Eligible ${big === week ? 'this Saturday' : `at ${bigLabel}`} · ${built}`
      : o.december ? `Ready by December · needs ${need} more week${need === 1 ? '' : 's'}`
      : `Not ready by December · ${o.atTentpole} weeks by the tentpole; needs ${C.BLOWOFF_MIN_WEEKS}`;
    return h('div', { class: 'item' },
      h('p', { class: `status ${!away.length && (o.now || o.december) ? 'good' : ''}` }, status),
      h('b', {}, `${nameOf(r.a)} vs ${nameOf(r.b)}`),
      ht !== null ? h('p', { class: 'note' }, `Heat ${ht.toFixed(2)} (the booker's estimate, week ${calendarWeek(bv!.week).weekOfYear})`) : null,
      last ? h('p', { class: 'note' }, `Last time: ${last}`) : null,
      o.stale ? h('details', { class: 'note' }, h('summary', {}, 'Going stale'), `By December it will be ${o.atTentpole} weeks old, past the ${C.MAX_RUN} weeks a crowd stays hot for one feud: it gets harder to build heat, though it can still be blown off.`) : null);
  }));
}

function inboxFile(): HTMLElement {
  const items = game!.reports.slice(-3).reverse().flatMap((r) => r.items);
  return items.length ? h('div', { class: 'list' }, items.map((it) => h('div', { class: 'item' }, h('div', { class: 'mast' }, it.masthead), h('b', {}, it.headline), h('p', { class: 'note' }, it.body))))
    : h('p', { class: 'note' }, 'Nothing on your desk yet. Papers, memos and calls arrive here as the weeks run.');
}

function rosterFile(): HTMLElement {
  const desk = deskRoster();
  if (!desk) return h('p', { class: 'note' }, 'The roster appears with your first decision of the week.');
  const w = game!.world;
  const here = new Set(desk.entries.map((r) => r.id));
  /** Each wrestler's running feud, from the territory's records: the other man and the feud's week. */
  const feudOf = new Map<string, string>();
  for (const r of w.relationships) if (r.program && here.has(r.a) && here.has(r.b)) {
    feudOf.set(r.a, `vs ${nameOf(r.b)}, wk ${r.program.weeks + 1}`);
    feudOf.set(r.b, `vs ${nameOf(r.a)}, wk ${r.program.weeks + 1}`);
  }
  return h('div', { class: 'stack' },
    h('div', { class: 'list roster' }, [...desk.entries].sort((x, y) => y.starPower - x.starPower).map((r) => h('div', { class: 'item' },
      h('div', { class: 'row', style: 'gap: 8px' },
        h('b', {}, nameOf(r.id)),
        r.alignment ? h('span', { class: `chip ${r.alignment}` }, r.alignment) : null,
        r.age !== undefined ? h('span', { class: 'note' }, `age ${r.age}`) : null,
        r.status !== 'active' ? h('span', { class: 'chip heel' }, r.status) : null),
      r.legalName && !nameOf(r.id).includes(r.legalName) ? h('p', { class: 'note legal' }, `Real name ${r.legalName}`) : null,
      h('p', { class: 'note' }, `ring ${grade(r.est.physicality)} · talk ${grade(r.est.storytelling)} · look ${grade(r.est.persona)} · star power ${Math.round(r.starPower)}`,
        r.record ? h('span', { class: r.record === 'trouble' ? 'bad' : undefined }, ` · ${r.record === 'reliable' ? 'reliable record' : r.record === 'trouble' ? 'trouble record' : 'mixed record'}`) : null),
      feudOf.has(r.id) ? h('p', { class: 'note' }, `Feud: ${feudOf.get(r.id)}`) : null))),
    h('p', { class: 'note' }, 'Wrestlers are billed under their ring names; your office knows the real ones. Ring work, talk and look are your office\'s estimates, not the truth. The record is his reputation for doing business as booked.'));
}

function booksFile(): HTMLElement {
  if (!game!.reports.length) return h('p', { class: 'note' }, 'Your books fill in as the weeks run.');
  return h('div', { class: 'scroll' }, h('table', {}, h('tr', {}, h('th', {}, 'Week'), h('th', { class: 'r' }, 'Gate'), h('th', { class: 'r' }, 'Net')),
    game!.reports.slice().reverse().map((r) => h('tr', {}, h('td', {}, calendarWeek(r.week).weekOfYear), h('td', { class: 'r num' }, dollars(r.nights.reduce((a, n) => a + n.gate, 0))), h('td', { class: 'r num' }, dollars(r.cashAfter - r.cashBefore))))));
}

// ---- the desk ---------------------------------------------------------------------

function desk(): HTMLElement {
  const w = game!.world;
  const s = step!;
  const head = h('div', {}, h('span', { class: 'label' }, weekLabel(w.week + 1)), h('h2', { id: 'desk-title', tabindex: -1 }, deskTitle(s)));
  let body: Child;
  if (s.kind === 'done') body = runWeekPanel(s.result);
  else if (s.kind === 'invalid') body = invalidPanel(s.key, s.message);
  else if (s.kind === 'error') body = errorPanel(s.message);
  else body = decisionPanel(s.decision);
  // Built after the body, which creates this decision's draft.
  return h('section', { class: 'panel desk', 'aria-labelledby': 'desk-title' }, head, body, s.kind === 'decision' ? delegationBox() : playAheadBox());
}

const NO_PLAN: RecoveryPlan = { storyAngle: false, suspendWeeks: 0, makeItRight: false, fire: false };

/** The player's unsaved edit to the decision on the desk, if it differs from where it started (D119 item 3). */
function pendingEdit(): { valid: boolean; apply: (a: WeekAnswers) => WeekAnswers } | null {
  const s = step;
  if (!game || !s || s.kind !== 'decision' || !game.draft || game.draft.key !== s.decision.key || game.draft.week !== game.world.week + 1) return null;
  const d = s.decision, v = game.draft.value;
  switch (d.kind) {
    case 'owner': {
      const o = v as OwnerDraft, init = ownerInit(d.proposal), budget = isEventBudgetWeek(d.view.calendar, C);
      if (o.price === init.price && o.hire === init.hire && o.release === init.release && (!budget || (Math.round(o.production) === init.production && Math.round(o.promotion) === init.promotion))) return null;
      return { valid: !ownerOver(d, o), apply: (a) => ({ ...a, owner: ownerDecisionOf(d, o) }) };
    }
    case 'cards': {
      const wc = v as WeekCards;
      if (JSON.stringify(wc) === JSON.stringify(d.proposal) && badMinutes.size === 0) return null;
      return { valid: badMinutes.size === 0 && [wc.loop, wc.big].every((cd) => !cd || cardMinutes(cd, C) <= showMinutes(cd.kind, C)), apply: (a) => ({ ...a, cards: wc }) };
    }
    case 'recovery': {
      const plan = v as RecoveryPlan;
      if (JSON.stringify(plan) === JSON.stringify(NO_PLAN)) return null;
      return { valid: checkRecoveryPlan(d.incident.legal, plan) === null, apply: (a) => ({ ...a, recoveries: { ...a.recoveries, [d.key]: plan } }) };
    }
    case 'refusal': return null;
  }
}

/** Handing the rest of the week to the office (D119 items 3, 4), after the decision's own controls. */
function delegationBox(): HTMLElement {
  const edit = pendingEdit();
  return h('div', { class: 'delegate', id: 'delegate-row' },
    h('span', { class: 'label' }, 'Or hand the rest of this week to your office'),
    edit
      ? h('div', { class: 'row' },
        h('button', { id: 'keep-delegate', disabled: !edit.valid, onclick: () => delegate(edit.apply, false) }, 'Keep my edits and delegate the rest'),
        h('button', { class: 'ghost', id: 'accept-rest', onclick: () => delegate((a) => a, false) }, 'Use the office\'s proposals'))
      : h('div', { class: 'row' },
        h('button', { id: 'delegate-run', onclick: () => delegate((a) => a, true) }, 'Delegate and run this week'),
        h('button', { class: 'ghost', id: 'accept-rest', onclick: () => delegate((a) => a, false) }, 'Delegate, then review')),
    edit && !edit.valid ? h('p', { class: 'note' }, 'Your edit has a problem, so it can\'t be kept as it is: fix it, or use the office\'s proposals.') : null,
    h('p', { class: 'note' }, 'The office decides by its own lights, which may not be what the booker advised.'),
    playAheadBox(edit));
}
/** Redraw the delegation box in place after an edit that doesn't re-render (typing a length or a budget). */
function refreshDelegation(): void {
  const el = document.getElementById('delegate-row');
  if (el && step?.kind === 'decision') el.replaceWith(delegationBox());
}

/** "Play to week…" (D119 item 5): the office decides every week up to the target's first decision. */
function playAheadBox(edit: ReturnType<typeof pendingEdit> = null): HTMLElement | null {
  const g = game!, now = g.world.week + 1, end = g.scenario.endWeek;
  if (now >= end) return null;
  const weeks = Array.from({ length: end - now }, (_, k) => now + 1 + k);
  const nextBig = weeks.find((wk) => calendarWeek(wk).isBigShowWeek) ?? end;
  const label = (wk: number) => { const c = calendarWeek(wk); return `Week ${c.weekOfYear} · ${c.monthName}${c.isTentpole ? ' · the tentpole' : c.isBigShowWeek ? ' · big show' : ''}`; };
  const go = (prep: (a: WeekAnswers) => WeekAnswers) => () => {
    const target = Number((document.getElementById('play-target') as HTMLSelectElement).value);
    const pause = (document.getElementById('play-pause') as HTMLInputElement).checked;
    playAhead(target, pause, prep);
  };
  return h('details', { class: 'play-ahead', id: 'play-ahead' },
    h('summary', {}, 'Play ahead…'),
    h('div', { class: 'stack' },
      h('label', { class: 'field' }, h('span', { class: 'label' }, 'Play to'),
        h('select', { id: 'play-target' }, weeks.map((wk) => h('option', { value: wk, selected: wk === nextBig }, label(wk))))),
      h('label', {}, h('input', { type: 'checkbox', id: 'play-pause' }), ' Pause for refusals and broken finishes'),
      h('p', { class: 'note' }, 'The office decides every week until the first decision of the week you pick, with the normal simulation. It stops early if the promotion folds.'),
      edit
        ? h('div', { class: 'row' },
          h('button', { id: 'play-keep', disabled: !edit.valid, onclick: go(edit.apply) }, 'Keep my edits and play ahead'),
          h('button', { class: 'ghost', id: 'play-office', onclick: go((a) => a) }, 'Use the office\'s proposals and play ahead'))
        : h('button', { id: 'play-go', onclick: go((a) => a) }, 'Play ahead')));
}

function recapPanel(r: Recap): HTMLElement {
  return h('section', { class: 'panel recap', id: 'recap', 'aria-label': 'What happened while you played ahead' },
    h('div', { class: 'row', style: 'justify-content: space-between' }, h('h3', {}, r.rows.length ? `Played ${r.rows.length} week${r.rows.length === 1 ? '' : 's'}` : 'Play ahead'),
      h('button', { class: 'ghost', id: 'recap-close', onclick: () => { recap = null; render(); } }, 'Dismiss')),
    r.rows.length ? h('div', { class: 'scroll' }, h('table', {}, h('tr', {}, h('th', {}, 'Week'), h('th', { class: 'r' }, 'Gate'), h('th', { class: 'r' }, 'Net'), h('th', {}, 'Notable')),
      r.rows.map((x) => h('tr', {}, h('td', {}, x.label), h('td', { class: 'r num' }, dollars(x.gate)), h('td', { class: 'r num' }, `${x.net >= 0 ? '+' : '−'}${dollars(Math.abs(x.net))}`), h('td', { class: 'note' }, x.notes.join('; ') || '—'))))) : null,
    h('p', { class: 'note' }, r.stop));
}

function deskTitle(s: StepResult): string {
  if (s.kind === 'done') return 'Ready to run the week';
  if (s.kind === 'invalid') return 'That won\'t work';
  if (s.kind === 'error') return 'Something went wrong';
  switch (s.decision.kind) {
    case 'owner': return isEventBudgetWeek(s.decision.view.calendar, C) ? 'The office, and December\'s budget' : 'The office';
    case 'cards': return 'The booker\'s cards';
    case 'refusal': return 'A wrestler refuses';
    case 'recovery': return 'A broken finish';
  }
}

function invalidPanel(key: string, message: string): HTMLElement {
  const which = key === 'owner' ? 'your office decisions' : key === 'cards' ? 'the cards' : key.startsWith('refusal') ? 'your answer to the refusal' : 'your answer to the broken finish';
  return h('div', { class: 'stack' }, h('p', { class: 'error' }, message.replace(/^tick: /, '')),
    h('button', { id: 'change-decision', onclick: () => answer((a) => clearKey(a, key)) }, `Change ${which}`));
}

function errorPanel(message: string): HTMLElement {
  return h('div', { class: 'stack' },
    h('p', {}, 'The simulation hit a problem that none of your decisions caused. Starting the week\'s decisions over usually clears it; if it happens again, it\'s a bug worth reporting.'),
    h('p', { class: 'note num' }, message),
    h('button', { id: 'restart-week', onclick: () => answer(() => ({})) }, 'Start the week\'s decisions over'));
}

function clearKey(a: WeekAnswers, key: string): WeekAnswers {
  if (key === 'owner') { const { owner: _o, ...rest } = a; return rest; }
  if (key === 'cards') { const { cards: _c, ...rest } = a; return rest; }
  const refusals = { ...a.refusals }; delete refusals[key];
  const recoveries = { ...a.recoveries }; delete recoveries[key];
  return { ...a, refusals, recoveries };
}

/** One line of the Ready screen's receipt: what will run, and whether it is the office's proposal or the player's own. */
interface ReceiptRow { what: string; detail: string; mine: boolean; key: string }

/** What will run this week (D119 item 3), each answer compared with what the office proposed at that point. */
function receipt(): ReceiptRow[] {
  const g = game!, a = g.answers, ck = JSON.stringify(a);
  if (receiptCache?.key === ck) return receiptCache.rows;
  const proposalOf = (key: string): unknown => { const s = stepWeek(g.world, C, clearKey(a, key)); return s.kind === 'decision' && s.decision.key === key ? s.decision.proposal : undefined; };
  const mine = (key: string, value: unknown) => JSON.stringify(proposalOf(key)) !== JSON.stringify(value);
  const rows: ReceiptRow[] = [];
  if (a.owner) {
    const o = a.owner, b = o.eventBudget;
    rows.push({ what: 'The office', key: 'owner', mine: mine('owner', o), detail: [`tickets ${price(o.ticketPrice)}`, o.hire ? `sign ${nameOf(o.hire)}` : null, o.release ? `release ${nameOf(o.release)}` : null, b ? `December budget ${dollars(b.production)} production, ${dollars(b.promotion)} promotion` : null].filter(Boolean).join(' · ') });
  }
  if (a.cards) rows.push({ what: a.cards.big ? 'The cards' : 'The card', key: 'cards', mine: mine('cards', a.cards), detail: [a.cards.loop, a.cards.big].filter((cd): cd is Card => cd !== undefined).map((cd) => `${cd.kind === 'loop' ? 'loop' : cd.kind === 'tentpole' ? 'tentpole' : 'Saturday'}: ${nameOf(cd.matches.at(-1)!.wrestlers[0])} vs ${nameOf(cd.matches.at(-1)!.wrestlers[1])} on top, ${cardMinutes(cd, C)} min`).join(' · ') });
  for (const [key, r] of Object.entries(a.refusals ?? {})) rows.push({ what: `Refusal by ${nameOf(key.split(':')[2])}`, key, mine: mine(key, r), detail: REFUSAL_WORDS[r] ?? r });
  for (const [key, p] of Object.entries(a.recoveries ?? {})) rows.push({ what: 'Broken finish', key, mine: mine(key, p), detail: p.verify ? 'look into it first' : [p.storyAngle && 'story angle', p.suspendWeeks > 0 && `suspend ${p.suspendWeeks} weeks`, p.makeItRight && 'make it right with the town', p.fire && 'fire'].filter(Boolean).join(', ') || 'nothing' });
  receiptCache = { key: ck, rows };
  return rows;
}
const REFUSAL_WORDS: Record<string, string> = { pay: 'pay him', change_finish: 'change the finish', threaten: 'lean on him', call_bluff: 'call his bluff' };

function runWeekPanel(r: TickResult): HTMLElement {
  const rows = receipt();
  return h('div', { class: 'stack' },
    h('p', {}, `Your decisions for ${weekLabel(r.summary.calendar.week)} are in. The shows run Monday to Friday${r.summary.calendar.isBigShowWeek ? ', with the big show on Saturday' : ''}.`),
    rows.length ? h('ul', { class: 'receipt', id: 'receipt' }, rows.map((x) => h('li', {},
      h('b', {}, x.what), ' ', h('span', { class: `chip${x.mine ? ' mine' : ''}` }, x.mine ? 'yours' : 'office'), h('div', { class: 'note' }, x.detail),
      x.key === 'owner' || x.key === 'cards' ? h('button', { class: 'link', id: `revise-${x.key}`, onclick: () => answer((a) => clearKey(a, x.key)) }, x.key === 'owner' ? 'Change the office decisions' : 'Change the cards') : null))) : null,
    h('div', { class: 'row' }, h('button', { class: 'primary', id: 'run-week', onclick: () => commitWeek(r) }, 'Run the week'),
      h('button', { class: 'ghost', id: 'restart-week', onclick: () => answer(() => ({})) }, 'Start the week\'s decisions over')));
}

function decisionPanel(d: Decision): Child {
  switch (d.kind) {
    case 'owner': return ownerPanel(d);
    case 'cards': return cardsPanel(d);
    case 'refusal': return refusalPanel(d);
    case 'recovery': return recoveryPanel(d);
  }
}

// ---- the office ---------------------------------------------------------------------

interface OwnerDraft { price: number; hire: string | null; release: string | null; production: number; promotion: number }

const ownerInit = (p: OwnerDecisions): OwnerDraft => ({ price: p.ticketPrice, hire: p.hire, release: p.release, production: Math.round((p.eventBudget?.production ?? 0) / 100), promotion: Math.round((p.eventBudget?.promotion ?? 0) / 100) });
const ownerTotal = (o: OwnerDraft) => Math.max(0, Math.round(o.production)) + Math.max(0, Math.round(o.promotion));
const ownerOver = (d: Extract<Decision, { kind: 'owner' }>, o: OwnerDraft) => isEventBudgetWeek(d.view.calendar, C) && ownerTotal(o) * 100 > d.view.cash;
function ownerDecisionOf(d: Extract<Decision, { kind: 'owner' }>, o: OwnerDraft): OwnerDecisions {
  return {
    ticketPrice: o.price as Cents, hire: o.hire, release: o.release,
    ...(isEventBudgetWeek(d.view.calendar, C) ? { eventBudget: ownerTotal(o) > 0 ? { production: (Math.round(o.production) * 100) as Cents, promotion: (Math.round(o.promotion) * 100) as Cents } : null } : {}),
  };
}
const RECORD_SHORT: Record<string, string> = { reliable: 'reliable record', doubts: 'mixed record', trouble: 'trouble record' };
/** One line of the office's file on a wrestler: estimates, star power, record (the owner's information, never the truth). */
const fileLine = (r: OwnerRosterEntry) => `ring ${grade(r.est.physicality)}, talk ${grade(r.est.storytelling)}, look ${grade(r.est.persona)} · star power ${Math.round(r.starPower)}${r.record ? ` · ${RECORD_SHORT[r.record] ?? r.record}` : ''}${r.age !== undefined ? ` · age ${r.age}` : ''}`;

function ownerPanel(d: Extract<Decision, { kind: 'owner' }>): HTMLElement {
  const v = d.view, p = d.proposal;
  const o = draftFor<OwnerDraft>('owner', () => ownerInit(p));
  const budgetWeek = isEventBudgetWeek(v.calendar, C);
  const stepC = Math.round(C.PRICE_STEP * 100);
  const prices = Array.from({ length: 9 }, (_, k) => o.price + (k - 4) * stepC).filter((x) => isValidPrice(x as Cents, C));
  const active = v.roster.filter((r) => r.status === 'active');
  const estSum = (r: { est: { physicality: number; storytelling: number; persona: number } }) => r.est.physicality + r.est.storytelling + r.est.persona;
  const set = (patch: Partial<OwnerDraft>, rerender = true) => { const cur = game!.draft?.key === 'owner' ? game!.draft.value as OwnerDraft : o; Object.assign(cur, patch); if (cur !== o) Object.assign(o, cur); setDraft('owner', cur, rerender); };
  const over = () => ownerOver(d, o);
  const totalLine = () => over() ? `That's ${dollars(ownerTotal(o) * 100)}, more than the ${dollars(v.cash)} you have.` : `Committed ${dollars(ownerTotal(o) * 100)} · cash left ${dollars(v.cash - ownerTotal(o) * 100)}`;
  /** Typing in a budget field updates the figures in place, so the Confirm button stays put for the next click. */
  const refreshBudget = () => {
    const lift = document.getElementById('lift'), sum = document.getElementById('budget-total'), btn = document.getElementById('confirm-owner') as HTMLButtonElement | null;
    if (lift) lift.textContent = `Production lifts the tentpole's matches ×${occasionLift(Math.max(0, o.production), C).toFixed(2)} (diminishing returns).`;
    if (sum) { sum.textContent = totalLine(); sum.className = over() ? 'error' : 'note num'; }
    if (btn) btn.disabled = over();
    refreshDelegation();
  };
  const lastGate = v.history.slice(-4);
  const gate4 = lastGate.reduce((a, wk) => a + wk.shows.reduce((x, s) => x + s.gate, 0), 0) / Math.max(1, lastGate.length);
  const numberField = (id: string, label: string, key: 'production' | 'promotion') => h('input', { type: 'number', id, min: 0, step: 500, value: Math.round(o[key]), 'aria-label': label,
    oninput: (e: Event) => { set({ [key]: Math.max(0, Number((e.target as HTMLInputElement).value) || 0) } as Partial<OwnerDraft>, false); refreshBudget(); } });
  const hired = o.hire ? v.pool.find((r) => r.id === o.hire) : undefined, released = o.release ? active.find((r) => r.id === o.release) : undefined;
  const whose = (mine: boolean) => (mine ? 'yours' : 'proposed');
  return h('div', { class: 'stack' },
    h('p', { class: 'note' }, `Cash ${dollars(v.cash)}. Your shows have taken about ${dollars(gate4)} a week at the gate lately. The office's suggestions are filled in.`),
    h('div', { class: 'fields' },
      h('div', { class: 'field' }, h('label', { class: 'label', for: 'price' }, 'Ticket price'),
        h('select', { id: 'price', onchange: (e: Event) => set({ price: Number((e.target as HTMLSelectElement).value) }) }, prices.map((x) => h('option', { value: x, selected: x === o.price }, price(x)))),
        h('p', { class: 'note num', id: 'price-now' }, `Current ${price(v.ticketPrice)} → ${whose(o.price !== p.ticketPrice)} ${price(o.price)}`)),
      h('div', { class: 'field' }, h('label', { class: 'label', for: 'hire' }, 'Sign a prospect'),
        h('select', { id: 'hire', onchange: (e: Event) => set({ hire: (e.target as HTMLSelectElement).value || null }) },
          h('option', { value: '', selected: o.hire === null }, 'Nobody this week'),
          [...v.pool].sort((x, y) => estSum(y) - estSum(x)).map((r) => h('option', { value: r.id, selected: o.hire === r.id }, r.name ?? nameOf(r.id)))),
        h('p', { class: 'note', id: 'hire-file' }, hired ? fileLine(hired) : `${v.pool.length} prospect${v.pool.length === 1 ? '' : 's'} waiting.`)),
      h('div', { class: 'field' }, h('label', { class: 'label', for: 'release' }, 'Release a wrestler'),
        h('select', { id: 'release', onchange: (e: Event) => set({ release: (e.target as HTMLSelectElement).value || null }) },
          h('option', { value: '', selected: o.release === null }, 'Nobody'),
          active.map((r) => h('option', { value: r.id, selected: o.release === r.id }, r.name ?? nameOf(r.id)))),
        h('p', { class: 'note', id: 'release-file' }, released ? fileLine(released) : `${active.length} on the roster.`))),
    budgetWeek ? h('div', { class: 'budget stack' },
      h('h3', {}, 'December event budget'),
      h('p', { class: 'note' }, 'Paid now, spent on the tentpole in week 51.'),
      p.eventBudget ? null : h('p', { class: 'note' }, `The office suggests none: an owner like yours keeps ${bufferWeeks(v.archetype, C)} weeks of costs in reserve, and your spare cash is below that. You can still spend what you choose.`),
      h('div', { class: 'fields' },
        h('div', { class: 'field' }, h('label', { class: 'label', for: 'prod' }, 'Production $'), numberField('prod', 'Production budget in dollars', 'production')),
        h('div', { class: 'field' }, h('label', { class: 'label', for: 'promo' }, 'Promotion $'), numberField('promo', 'Promotion budget in dollars', 'promotion'))),
      h('p', { class: over() ? 'error' : 'note num', id: 'budget-total', 'aria-live': 'polite' }, totalLine()),
      h('p', { class: 'note', id: 'lift' }, `Production lifts the tentpole's matches ×${occasionLift(Math.max(0, o.production), C).toFixed(2)} (diminishing returns).`),
      h('p', { class: 'note' }, 'Promotion sells the night, but a sold-out building can\'t hold more, and a big promise sets a big expectation: a disappointing show costs the town\'s trust.')) : null,
    h('div', { class: 'row' }, h('button', { class: 'primary', id: 'confirm-owner', disabled: over(), onclick: () => answer((a) => ({ ...a, owner: ownerDecisionOf(d, o) })) }, 'Confirm and review cards'),
      h('button', { class: 'ghost', id: 'reset-owner', onclick: () => { game!.draft = null; save(); render(); } }, 'Reset to the suggestions')));
}

// ---- the cards ---------------------------------------------------------------------

function cardsPanel(d: Extract<Decision, { kind: 'cards' }>): HTMLElement {
  const cards = draftFor<WeekCards>('cards', () => structuredClone(d.proposal) as WeekCards);
  const roster = d.view.roster;
  const est = new Map(roster.map((r) => [r.id, r] as const));
  const programOf = (a: string, b: string) => d.view.pairs.get(pairKeyOf(a, b))?.program ?? null;
  /** The latest draft: every edit reads it, so earlier edits made without a re-render are never lost (I111). */
  const latest = (): WeekCards => (game!.draft?.key === 'cards' ? game!.draft.value as WeekCards : cards);
  const cardOf = (which: 'loop' | 'big') => (which === 'loop' ? latest().loop : latest().big!);
  /** Apply an edit to one card of the latest draft; drops promos whose speaker or target left the card, and says so. */
  const edit = (which: 'loop' | 'big', fn: (list: MatchBooking[]) => MatchBooking[], rerender = true) => {
    const all = latest(), card = cardOf(which);
    const list = fn([...card.matches]);
    const booked = new Set(list.flatMap((m) => m.wrestlers));
    const before = card.segments ?? [];
    const segments = before.filter((x) => booked.has(x.wrestlerId) && (x.targetId === undefined || booked.has(x.targetId)));
    const dropped = before.filter((x) => !segments.includes(x)).map((x) => `${nameOf(x.wrestlerId)}'s promo${x.targetId ? ` on ${nameOf(x.targetId)}` : ''}`);
    if (dropped.length) cardsNotice = `Dropped ${dropped.join(' and ')}: the wrestler is no longer on the card.`;
    const next: Card = { ...card, matches: list, ...(card.segments ? { segments } : {}) };
    setDraft('cards', which === 'loop' ? { ...all, loop: next } : { ...all, big: next }, rerender || dropped.length > 0);
  };
  const byId = (which: 'loop' | 'big', id: string, fn: (m: MatchBooking) => MatchBooking, rerender = true) => edit(which, (list) => list.map((m) => (m.id === id ? fn(m) : m)), rerender);
  /** The show's running time (D116): matches plus promos against its limit. */
  const timeOf = (card: Card) => {
    const used = cardMinutes(card, C), limit = showMinutes(card.kind, C);
    const ring = card.matches.reduce((a, m) => a + m.minutes, 0), promos = card.segments?.length ?? 0;
    const text = `Running time: ${used} of ${limit} minutes (${ring} in the ring${promos ? `, ${promos} promo${promos === 1 ? '' : 's'} × ${C.PROMO_MINUTES}` : ''}). ${used > limit ? `Cut ${used - limit} minute${used - limit === 1 ? '' : 's'} to approve.` : `${limit - used} to spare.`}`;
    return { over: used > limit, text };
  };
  const anyOver = () => [latest().loop, latest().big].some((cd) => cd !== undefined && timeOf(cd).over) || badMinutes.size > 0;
  /** Typing a length updates the running time and the Approve button in place (no re-render, so the field keeps focus). */
  const refreshTime = (which: 'loop' | 'big') => {
    const t = timeOf(cardOf(which)), el = document.getElementById(`${which}-time`);
    if (el) { el.textContent = badMinutes.size ? `${t.text} Fix the flagged lengths to approve.` : t.text; el.className = t.over || badMinutes.size ? 'error' : 'note'; }
    const tab = document.getElementById(`${which}-tab-time`), cd = cardOf(which);
    if (tab) { tab.textContent = `${cardMinutes(cd, C)}/${showMinutes(cd.kind, C)}`; tab.className = `num${t.over ? ' bad' : ''}`; }
    for (const bid of ['approve-cards', 'approve-run']) { const b = document.getElementById(bid) as HTMLButtonElement | null; if (b) b.disabled = anyOver(); }
    document.getElementById('card-status')?.replaceWith(cardStatus());
    refreshDelegation();
  };
  const cardName = (which: 'loop' | 'big') => (which === 'loop' ? 'Loop' : cardOf('big').kind === 'tentpole' ? 'Tentpole' : 'Saturday');
  /** The sticky bar's status (D119 item 6): what's over, what's flagged, and a way to the first problem. */
  const cardStatus = (): HTMLElement => {
    const which = (['loop', 'big'] as const).filter((x) => x === 'loop' || latest().big);
    const over = which.filter((x) => timeOf(cardOf(x)).over).map((x) => `${cardMinutes(cardOf(x), C) - showMinutes(cardOf(x).kind, C)} min over on the ${cardName(x).toLowerCase()} card`);
    const text = badMinutes.size ? `${badMinutes.size} length${badMinutes.size === 1 ? '' : 's'} to fix` : over.length ? over.join(' · ') : which.map((x) => `${cardName(x)} ${cardMinutes(cardOf(x), C)}/${showMinutes(cardOf(x).kind, C)} min`).join(' · ');
    const firstBad = [...badMinutes.keys()][0] ?? (over.length ? `${which.find((x) => timeOf(cardOf(x)).over)}-time` : null);
    return h('div', { class: 'row', id: 'card-status' },
      h('span', { class: badMinutes.size || over.length ? 'error' : 'note num', 'aria-live': 'polite' }, text),
      firstBad ? h('button', { class: 'link', id: 'first-error', onclick: () => goTo(firstBad) }, 'Go to it') : null);
  };
  /** Show the card holding an element (switching tabs if needed) and focus it. */
  const goTo = (elId: string) => {
    const which = elId.startsWith('big') ? 'big' : 'loop';
    if (cardTab !== which) { cardTab = which; render(); }
    const el = document.getElementById(elId);
    el?.scrollIntoView({ block: 'center' });
    (el as HTMLElement | null)?.focus?.({ preventScroll: true });
  };
  /** A minutes field: whole minutes from 1 to 60 (D117). Anything else stays on screen, flagged, and holds approval. */
  const onMinutes = (which: 'loop' | 'big', matchId: string, fieldId: string) => (e: Event) => {
    const el = e.target as HTMLInputElement, raw = el.value.trim(), v = Number(raw);
    const ok = /^\d+$/.test(raw) && v >= 1 && v <= 60;
    const err = document.getElementById(`${fieldId}-error`);
    if (ok) { badMinutes.delete(fieldId); byId(which, matchId, (x) => ({ ...x, minutes: v }), false); }
    else badMinutes.set(fieldId, el.value);
    el.setAttribute('aria-invalid', String(!ok));
    if (err) err.hidden = ok;
    refreshTime(which);
  };
  /** Swap in a wrestler: from the bench, or from another bout on this card (the two trade places). Either way the blowoff is off (D114). */
  const swapIn = (which: 'loop' | 'big', matchId: string, k: 0 | 1, id: string) => edit(which, (list) => {
    type Mut = { -readonly [K in keyof MatchBooking]: MatchBooking[K] } & { wrestlers: [string, string] };
    const out: Mut[] = list.map((x) => ({ ...x, wrestlers: [x.wrestlers[0], x.wrestlers[1]] }));
    const m = out.find((x) => x.id === matchId)!;
    const old = m.wrestlers[k];
    if (id === old || id === m.wrestlers[1 - k]) return list;
    const other = out.find((x) => x !== m && x.wrestlers.includes(id));
    if (other) {
      const ok = other.wrestlers[0] === id ? 0 : 1;
      other.wrestlers[ok] = old;
      if (other.plannedWinner === id) other.plannedWinner = old;
      delete other.blowoff;
    }
    m.wrestlers[k] = id;
    if (m.plannedWinner === old) m.plannedWinner = id;
    delete m.blowoff;
    return out;
  });
  const active: 'loop' | 'big' = latest().big && cardTab === 'big' ? 'big' : 'loop';
  const cardEditor = (which: 'loop' | 'big') => {
    const card = cardOf(which);
    const ms = card.matches;
    const boutOf = new Map(ms.flatMap((m) => m.wrestlers.map((w) => [w, m] as const)));
    const eligible = which === 'big' ? ms.filter((m) => (programOf(m.wrestlers[0], m.wrestlers[1])?.weeks ?? 0) >= C.BLOWOFF_MIN_WEEKS) : [];
    return h('div', { class: 'stack', id: `${which}-card`, hidden: which !== active },
      h('h3', {}, card.kind === 'tentpole' ? 'The tentpole · Saturday' : card.kind === 'big' ? 'Big show · Saturday' : 'The loop card · Monday to Friday'),
      card.kind === 'tentpole' ? h('p', { class: 'note' }, 'The night\'s focus is split between the main event and the semi-final: whatever you move into those two slots gets the attention. Mark the feud you want to end tonight as the blowoff.') : null,
      which === 'big' ? h('p', { class: 'note' }, eligible.length ? `Eligible for a blowoff tonight: ${eligible.map((m) => `${nameOf(m.wrestlers[0])} vs ${nameOf(m.wrestlers[1])}`).join('; ')}. ` : 'No feud on this card is old enough for a blowoff. ',
        h('button', { class: 'link', id: 'to-feuds', onclick: () => openFile('feuds') }, 'See the feuds')) : null,
      ((t) => h('p', { id: `${which}-time`, class: t.over ? 'error' : 'note', 'aria-live': 'polite' }, t.text))(timeOf(card)),
      h('div', { class: 'bill' }, ms.map((m, i) => {
        const slot = positionLabel(i, ms.length);
        const [a, b] = m.wrestlers;
        const ra = est.get(a), rb = est.get(b);
        const prog = programOf(a, b);
        const canBlow = prog !== null && prog.weeks >= C.BLOWOFF_MIN_WEEKS;
        const id = (x: string) => `${which}-${m.id}-${x}`;
        const open = openBout === id('');
        const label = `${which === 'loop' ? 'Loop card' : card.kind === 'tentpole' ? 'Tentpole' : 'Big show'}, ${slot} bout`;
        const option = (r: (typeof roster)[number], k: 0 | 1) => {
          const from = boutOf.get(r.id);
          return h('option', { value: r.id, selected: r.id === m.wrestlers[k] }, from && from !== m ? `${r.name} (from ${nameOf(from.wrestlers[0])} vs ${nameOf(from.wrestlers[1])})` : r.name);
        };
        return h('div', { class: `bout${slot === 'main' ? ' main' : ''}${open ? ' open' : ''}` },
          h('div', { class: 'slot' }, slot),
          h('div', { class: 'versus' }, nameOf(a), h('em', {}, 'vs'), nameOf(b)),
          h('div', { class: 'controls' },
            h('label', { for: id('winner') }, 'Winner'), h('select', { id: id('winner'), 'aria-label': `${label}: winner`, onchange: (e: Event) => byId(which, m.id, (x) => ({ ...x, plannedWinner: (e.target as HTMLSelectElement).value })) },
              [a, b].map((w) => h('option', { value: w, selected: m.plannedWinner === w }, nameOf(w)))),
            h('label', { for: id('finish') }, 'Finish'), h('select', { id: id('finish'), 'aria-label': `${label}: finish`, onchange: (e: Event) => byId(which, m.id, (x) => ({ ...x, finish: (e.target as HTMLSelectElement).value as FinishType })) },
              (['clean', 'dirty', 'dq'] as const).map((f) => h('option', { value: f, selected: m.finish === f }, FINISH_WORDS[f]))),
            h('label', { for: id('minutes') }, 'Min'), h('input', { type: 'number', id: id('minutes'), 'aria-label': `${label}: minutes`, min: 1, max: 60, step: 1, style: 'width: 4.5em',
              value: badMinutes.get(id('minutes')) ?? m.minutes, 'aria-invalid': String(badMinutes.has(id('minutes'))), 'aria-describedby': id('minutes-error'), oninput: onMinutes(which, m.id, id('minutes')) }),
            h('span', { class: 'error', id: id('minutes-error'), hidden: !badMinutes.has(id('minutes')) }, 'whole minutes, 1 to 60'),
            which === 'big' ? h('label', { title: canBlow ? 'End this feud tonight' : prog ? `This feud has run ${prog.weeks} weeks; a blowoff needs ${C.BLOWOFF_MIN_WEEKS}` : 'Only a running feud can be blown off' },
              h('input', { type: 'checkbox', id: id('blowoff'), 'aria-label': `${label}: blowoff`, disabled: !canBlow && m.blowoff !== true, checked: m.blowoff === true, onchange: (e: Event) => byId(which, m.id, (x) => withBlowoff(x, (e.target as HTMLInputElement).checked)) }),
              ' blowoff', !canBlow ? h('span', { class: 'note' }, prog ? ' (feud too young)' : ' (no feud)') : null) : null,
            h('button', { class: 'link more', id: id('more'), 'aria-expanded': String(open), 'aria-controls': id('extra'), onclick: () => { openBout = open ? null : id(''); render(); } }, open ? 'Close' : 'Swap · move · estimates')),
          h('div', { class: 'controls extra', id: id('extra'), hidden: !open },
            ra ? h('span', { class: `chip ${ra.alignment}` }, ra.alignment) : null, rb ? h('span', { class: `chip ${rb.alignment}` }, rb.alignment) : null,
            prog ? h('span', { class: 'chip' }, `feud, ${prog.weeks} week${prog.weeks === 1 ? '' : 's'} built`) : null,
            h('span', { class: 'note' }, `est. ${grade(((ra?.est.physicality ?? 50) + (rb?.est.physicality ?? 50)) / 2)} ring · heat ${(d.view.pairs.get(pairKeyOf(a, b))?.estHeat ?? 1).toFixed(2)}`),
            h('div', { class: 'swaps' }, ([0, 1] as const).map((k) => {
              const opts = roster.filter((r) => r.id !== m.wrestlers[1 - k]);
              const free = opts.filter((r) => !boutOf.has(r.id) || r.id === m.wrestlers[k]), trade = opts.filter((r) => boutOf.has(r.id) && r.id !== m.wrestlers[k]);
              return h('label', { class: 'field' }, h('span', { class: 'label' }, `Replace ${nameOf(m.wrestlers[k])}`),
                h('select', { id: id(`swap${k}`), 'aria-label': `${label}: replace ${nameOf(m.wrestlers[k])}`, onchange: (e: Event) => swapIn(which, m.id, k, (e.target as HTMLSelectElement).value) },
                  h('optgroup', { label: 'Available' }, free.map((r) => option(r, k))),
                  trade.length ? h('optgroup', { label: 'Trade with another bout' }, trade.map((r) => option(r, k))) : null));
            })),
            h('p', { class: 'note' }, 'A trade swaps the two men between bouts; both bouts lose any blowoff.'),
            h('button', { class: 'ghost', id: id('down'), disabled: i === 0, 'aria-label': `${label}: move down the card`, onclick: () => edit(which, (list) => swap(list, i, i - 1)) }, '↓ down'),
            h('button', { class: 'ghost', id: id('up'), disabled: i === ms.length - 1, 'aria-label': `${label}: move up the card`, onclick: () => edit(which, (list) => swap(list, i, i + 1)) }, '↑ up')));
      }).reverse()));
  };
  const tabs = latest().big ? h('div', { class: 'tabs card-tabs' }, (['loop', 'big'] as const).map((which) => {
    const cd = cardOf(which), over = timeOf(cd).over;
    return h('button', { id: `card-tab-${which}`, class: 'tab', 'aria-pressed': String(active === which), 'aria-controls': `${which}-card`, onclick: () => { cardTab = which; render(); } },
      `${cardName(which)} `, h('span', { id: `${which}-tab-time`, class: `num${over ? ' bad' : ''}` }, `${cardMinutes(cd, C)}/${showMinutes(cd.kind, C)}`));
  })) : null;
  return h('div', { class: 'stack' },
    h('p', { class: 'note' }, `${bookerName()} proposes ${latest().big ? 'these cards' : 'this card'}, main event first. Change winners, finishes and lengths in each row; open a bout to swap or move it. A swap calls off that bout's blowoff: a substitute can't pay off someone else's feud.`),
    tabs, cardEditor('loop'), latest().big ? cardEditor('big') : null,
    cardsNotice ? h('p', { class: 'note', role: 'status' }, cardsNotice) : null,
    h('div', { class: 'actionbar', id: 'card-actions' }, cardStatus(),
      h('div', { class: 'row' }, h('button', { class: 'primary', id: 'approve-run', disabled: anyOver(), onclick: () => answerAndRun((a) => ({ ...a, cards: latest() })) }, 'Approve and run'),
        h('button', { id: 'approve-cards', disabled: anyOver(), onclick: () => answer((a) => ({ ...a, cards: latest() })) }, 'Approve and review'),
        h('button', { class: 'link', id: 'reset-cards', onclick: () => { game!.draft = null; badMinutes.clear(); cardsNotice = ''; save(); render(); } }, 'Booker\'s version'))));
}

const listNames = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);

function withBlowoff(m: MatchBooking, on: boolean): MatchBooking {
  const { blowoff: _b, ...rest } = m;
  return on ? { ...rest, blowoff: true } : rest;
}
function swap<T>(list: T[], i: number, j: number): T[] {
  const out = [...list]; [out[i], out[j]] = [out[j]!, out[i]!]; return out;
}

// ---- trouble ---------------------------------------------------------------------

const RECORD_WORDS: Record<string, string> = { reliable: 'he has always done business', doubts: 'a mixed record', trouble: 'a record of trouble' };

/** The owner's own file on a wrestler: his office's grade estimates, Star Power, and his public record (never the truth). */
function fileOn(view: OwnerView, id: string, band?: string): HTMLElement | null {
  const r = view.roster.find((x) => x.id === id);
  if (!r) return null;
  return h('p', { class: 'file' }, h('b', {}, `Your file on ${nameOf(id)}: `),
    `ring ${grade(r.est.physicality)}, talk ${grade(r.est.storytelling)}, look ${grade(r.est.persona)} · star power ${Math.round(r.starPower)}`,
    (band ?? r.record) ? ` · ${RECORD_WORDS[band ?? r.record!] ?? band ?? r.record}` : '');
}

function refusalPanel(d: Extract<Decision, { kind: 'refusal' }>): HTMLElement {
  const s = d.situation;
  const advice = bookerRefusalAdvice(s, C); // reads the public band (s.reliability), not the number
  const booked = [game!.answers.cards?.loop, game!.answers.cards?.big].flatMap((c) => c?.matches ?? []).find((m) => m.id === s.matchId);
  const blowoff = booked?.blowoff === true;
  const options: Array<[RefusalResponse, string]> = [
    ['change_finish', `Change the finish so he doesn't have to lose this way.${blowoff ? ' This calls off the blowoff: the feud goes on.' : ''}`],
    ['pay', `Pay him ${dollars(s.payoffCost)} to do the job as booked.`],
    ['threaten', 'Lean on him. Whether he folds depends on your standing in the dressing room and his pride.'],
    ['call_bluff', 'Call his bluff and keep the finish. He may double-cross you in the ring.'],
  ];
  return h('div', { class: 'stack' },
    h('p', {}, `${nameOf(s.wrestlerId)} won't lose to ${nameOf(s.opponentId)} ${s.finish === 'clean' ? 'clean' : `by ${FINISH_WORDS[s.finish]}`} on the ${s.cardKind === 'loop' ? 'loop card' : s.cardKind === 'tentpole' ? 'tentpole' : 'big show'}${blowoff ? ', in a feud\'s blowoff' : ''}. The card should draw about ${dollars(s.expectedGate)}.`),
    h('div', { class: 'files' }, fileOn(d.view, s.wrestlerId, s.reliability), fileOn(d.view, s.opponentId)),
    h('blockquote', { class: 'advice' }, h('p', {}, `“${advice.reason}”`), h('p', { class: 'note' }, `${bookerName()}, your booker`)),
    h('div', { class: 'list' }, options.map(([r, text]) => h('button', { id: `refusal-${r}`, style: 'text-align: left', onclick: () => answer((a) => ({ ...a, refusals: { ...a.refusals, [d.key]: r } })) }, text))));
}

function recoveryPanel(d: Extract<Decision, { kind: 'recovery' }>): HTMLElement {
  const inc = d.incident;
  const advice = bookerRecoveryAdvice(inc, C, nameOf);
  const none: RecoveryPlan = { storyAngle: false, suspendWeeks: 0, makeItRight: false, fire: false };
  const plan = draftFor<RecoveryPlan>(d.key, () => ({ ...none }));
  const set = (patch: Partial<RecoveryPlan>) => setDraft(d.key, { ...plan, ...patch });
  const legal = inc.legal;
  const problem = checkRecoveryPlan(legal, plan);
  const w = game!.world;
  const items = d.items.filter((it) => it.incident === inc.id).map((it) => renderItem(it, directory(w)));
  const record = (id: string) => ({ reliable: 'a reliable record', doubts: 'a mixed record', trouble: 'a record of trouble' })[inc.reliability[id] ?? 'doubts'];
  // Discipline falls on every offender (I116): name them all wherever it's offered or confirmed.
  const who = inc.offenders.length ? listNames(inc.offenders.map(nameOf)) : 'him';
  const describe = (p: RecoveryPlan) => p.verify ? 'look into it first' : [p.storyAngle && 'make it a story angle', p.suspendWeeks > 0 && `suspend ${who} for ${p.suspendWeeks} weeks`, p.makeItRight && 'make it right with the town', p.fire && `fire ${who}`].filter(Boolean).join(', ') || 'do nothing';
  return h('div', { class: 'stack' },
    h('p', {}, inc.offenders.length ? `The finish in ${townIn(w, inc.townId)} went wrong. Who broke it: ${inc.offenders.map((id) => `${nameOf(id)} (${record(id)})`).join(', ')}${inc.victim ? `; it cost ${nameOf(inc.victim)}` : ''}.` : `The finish in ${townIn(w, inc.townId)} went wrong, and everyone involved has left. Only the town is left to answer to.`),
    inc.offenders.length ? h('div', { class: 'files' }, inc.offenders.map((id) => fileOn(d.view, id, inc.reliability[id])), inc.victim ? fileOn(d.view, inc.victim) : null) : null,
    Object.keys(inc.accounts).length ? h('p', { class: 'note' }, `An outside office says: ${Object.entries(inc.accounts).map(([id, v]) => `${nameOf(id)} is ${v}`).join('; ')}.`) : null,
    Object.keys(inc.findings).length ? h('p', { class: 'note' }, `Your booker found: ${Object.entries(inc.findings).map(([id, v]) => `${nameOf(id)} is ${v}`).join('; ')}. As for his judgment, ${bookerTrustLabel(inc.bookerAccuracy)}.`) : null,
    items.length ? h('div', { class: 'list' }, items.map((it) => h('div', { class: 'item' }, h('div', { class: 'mast' }, it.masthead), h('b', {}, it.headline), h('p', { class: 'note' }, it.body)))) : null,
    h('blockquote', { class: 'advice' }, h('p', {}, `“${advice.reason}”`), h('p', { class: 'note' }, `${bookerName()}, your booker · he'd ${describe(advice.plan)}`),
      h('button', { class: 'ghost', id: 'take-advice', onclick: () => setDraft(d.key, { ...advice.plan }) }, 'Fill in his plan')),
    h('fieldset', { class: 'stack' }, h('legend', { class: 'label' }, 'Your answer'),
      legal.storyAngle ? h('label', {}, h('input', { type: 'checkbox', id: 'rec-angle', checked: plan.storyAngle, onchange: (e: Event) => set({ storyAngle: (e.target as HTMLInputElement).checked }) }), ' Turn it into a story angle (it can happen again)') : null,
      legal.suspendWeeks ? h('label', { for: 'rec-suspend' }, `Suspend ${who} for `, h('select', { id: 'rec-suspend', onchange: (e: Event) => set({ suspendWeeks: Number((e.target as HTMLSelectElement).value) }) },
        [0, ...Array.from({ length: legal.suspendWeeks[1] - legal.suspendWeeks[0] + 1 }, (_, k) => legal.suspendWeeks![0] + k)].map((n) => h('option', { value: n, selected: plan.suspendWeeks === n }, n === 0 ? 'no suspension' : `${n} weeks`)))) : null,
      h('label', {}, h('input', { type: 'checkbox', id: 'rec-right', checked: plan.makeItRight, onchange: (e: Event) => set({ makeItRight: (e.target as HTMLInputElement).checked }) }), ' Make it right with the town (refunds and a free show)'),
      legal.fire ? h('label', {}, h('input', { type: 'checkbox', id: 'rec-fire', checked: plan.fire, onchange: (e: Event) => set({ fire: (e.target as HTMLInputElement).checked }) }), ` Fire ${who}`) : null,
      inc.offenders.length > 1 && (legal.suspendWeeks || legal.fire) ? h('p', { class: 'note' }, 'A suspension or a firing falls on everyone who broke the finish.') : null,
      legal.verify ? h('label', {}, h('input', { type: 'checkbox', id: 'rec-verify', checked: plan.verify === true, onchange: (e: Event) => set({ verify: (e.target as HTMLInputElement).checked }) }), ' Have the booker look into it first, and decide next week') : null),
    problem ? h('p', { class: 'error' }, problem) : null,
    h('div', { class: 'row' }, h('button', { class: 'primary', id: 'decide-recovery', disabled: problem !== null, onclick: () => answer((a) => ({ ...a, recoveries: { ...a.recoveries, [d.key]: plan } })) }, `Decide: ${describe(plan)}`)));
}

// ---- reports ----------------------------------------------------------------------------

const nightId = (r: WeekReport, day: string) => `night-${r.week}-${day}`;
/** Open a night in the report and bring it into view (from the summary's incident links). */
function showNight(id: string): void {
  const el = document.getElementById(id) as HTMLDetailsElement | null;
  if (!el) return;
  el.open = true;
  el.scrollIntoView({ block: 'start' });
  el.querySelector('summary')?.focus({ preventScroll: true });
}

/** Last week at a glance, above the desk (D119 item 9): cash, nights, the best match, and anything that went wrong. */
function resultsSummary(r: WeekReport): HTMLElement {
  const net = r.cashAfter - r.cashBefore;
  const att = r.nights.reduce((x, n) => x + n.attendance, 0), cap = r.nights.reduce((x, n) => x + n.capacity, 0);
  const all = r.nights.flatMap((n) => n.matches.map((m) => ({ n, m })));
  const best = all.filter((x) => x.m.critic !== null).sort((x, y) => (y.m.critic ?? 0) - (x.m.critic ?? 0))[0];
  const broken = all.filter((x) => x.m.broken);
  return h('section', { class: 'panel summary', id: 'results-summary', 'aria-label': 'Last week\'s results' },
    h('div', { class: 'row', style: 'justify-content: space-between' }, h('div', {}, h('span', { class: 'label' }, 'Last week'), h('h3', {}, r.label.replace(/^Year \d+ · /, ''))),
      h('b', { class: `num ${net >= 0 ? 'good' : 'bad'}` }, `${net >= 0 ? '+' : '−'}${dollars(Math.abs(net))}`)),
    h('p', { class: 'note num' }, `${r.nights.length} night${r.nights.length === 1 ? '' : 's'} · ${att.toLocaleString('en-US')} of ${cap.toLocaleString('en-US')} seats · gate ${dollars(r.nights.reduce((x, n) => x + n.gate, 0))} · cash ${dollars(r.cashAfter)}`),
    best ? h('p', {}, h('span', { class: 'label' }, 'Best match '), `${best.m.a} vs ${best.m.b}, `, h('span', { class: 'stars' }, `${starText(best.m.critic)} critic`), ` · ${best.n.day}`) : null,
    broken.map((x) => h('p', { class: 'error' }, '⚠ ', h('button', { class: 'link', onclick: () => showNight(nightId(r, x.n.day)) }, `${x.n.day} in ${x.n.town}: ${x.m.a} vs ${x.m.b}, broken finish`))),
    r.feudsEnded.map((f) => h('p', { class: 'note' }, `${f.a} vs ${f.b}: ${f.how === 'blowoff' ? 'blown off' : 'over, because they stopped working together'}.`)),
    r.cancelled.length ? h('p', { class: 'error' }, `Cancelled for want of wrestlers: ${r.cancelled.join(', ')}.`) : null);
}

function weekReportPanel(r: WeekReport, final: boolean): HTMLElement {
  const heading = final ? (r.folded ? 'The week it ended' : 'The tentpole week, with the official ratings') : 'Last week, night by night';
  return h('section', { class: 'panel report' },
    h('div', {}, h('span', { class: 'label' }, heading), h('h3', {}, r.label)),
    h('p', { class: 'num' }, `Cash ${dollars(r.cashBefore)} → ${dollars(r.cashAfter)} (${r.cashAfter >= r.cashBefore ? '+' : '−'}${dollars(Math.abs(r.cashAfter - r.cashBefore))})`),
    r.budget ? h('p', { class: 'note' }, `December budget committed: ${dollars(r.budget.production)} production, ${dollars(r.budget.promotion)} promotion.`) : null,
    r.cancelled.length ? h('p', { class: 'error' }, `Cancelled for want of wrestlers: ${r.cancelled.join(', ')}.`) : null,
    r.nights.map((n) => {
      const broken = n.matches.some((m) => m.broken);
      return h('details', { class: 'night', id: nightId(r, n.day), open: final || n.kind !== 'loop' || broken },
        h('summary', {}, h('b', {}, `${n.day} · ${n.town}${n.kind !== 'loop' ? ` · ${n.kind === 'tentpole' ? 'THE TENTPOLE' : 'big show'}` : ''}`), ' ',
          h('span', { class: 'num note' }, `${n.attendance.toLocaleString('en-US')} / ${n.capacity.toLocaleString('en-US')} · gate ${dollars(n.gate)}`),
          broken ? h('span', { class: 'chip heel' }, 'broken finish') : null),
        h('div', { class: 'scroll' }, h('table', {}, n.matches.slice().reverse().map((m) => h('tr', {},
          h('td', { class: 'note' }, m.slot), h('td', {}, m.winner ? `${m.winner} over ${m.winner === m.a ? m.b : m.a}` : `${m.a} vs ${m.b}`, m.blowoff ? h('span', { class: 'chip' }, 'blowoff') : null, m.broken ? h('span', { class: 'chip heel' }, 'broken finish') : null),
          h('td', { class: 'note' }, `${FINISH_WORDS[m.finish] ?? m.finish}, ${m.minutes} min`),
          h('td', { class: 'r stars' }, final && !r.folded ? `${starText(m.official)} official · ${starText(m.critic)} critic` : `${starText(m.critic)} critic`))))));
    }),
    final ? null : h('p', { class: 'note' }, 'Stars are the ringside critic\'s estimates, which can be off by a quarter or half star. The loop card runs every weeknight; open a night to see how it went there.'));
}

function endScreen(): HTMLElement[] {
  const v = game!.verdict!;
  const folded = game!.world.status === 'folded' || !game!.world.promotion;
  const last = game!.reports.at(-1);
  return [masthead(), h('section', { class: 'panel desk', 'aria-labelledby': 'desk-title' },
    h('h2', { id: 'desk-title', tabindex: -1, class: `verdict ${v.won ? 'won' : 'lost'}` }, v.won ? 'You made it to December' : folded ? 'The promotion went out of business' : 'December got away from you'),
    folded ? h('p', {}, `It ran out of money in ${last ? last.label.replace(/^Year \d+ · /, '') : 'the autumn'}, before the tentpole. None of December's goals could be reached.`) : null,
    h('div', { class: 'goals' }, v.goals.map((g) => h('div', { class: `goal ${g.met ? 'met' : 'miss'}` }, h('i', {}, g.met ? '✓' : '✗'), h('span', {}, `${g.label}: ${folded && g.id !== 'cash' ? 'never reached' : g.detail}`)))),
    h('div', { class: 'row' }, h('button', { class: 'primary', id: 'play-again', onclick: () => { clearSave(); game = null; screen = 'start'; render(); } }, 'Play another territory'))),
  last ? weekReportPanel(last, true) : null].filter((x): x is HTMLElement => x !== null);
}

// ---- boot -----------------------------------------------------------------------------------

const saved = loadSave();
if (saved) resume(saved);

if (!saved) render();
