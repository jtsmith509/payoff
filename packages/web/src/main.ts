/**
 * Payoff: the playable owner prototype (D102, D113, D114). One week per turn: the owner's decisions, the booker's proposed
 * cards to approve or edit, refusals and broken finishes, then the week's shows. The engine runs in the page; the player
 * sees what an owner would: his own books, the office's estimates, the inbox, attributed advice, and a ringside critic.
 */
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  ENGINE_VERSION, ROAD_TO_DECEMBER, RULESET_VERSION, STANDARD_SCENARIO, bookerRecoveryAdvice, bookerRefusalAdvice, bookerTrustLabel, bufferWeeks,
  calendarWeek, checkRecoveryPlan, isEventBudgetWeek, isValidPrice, judgeRoadToDecember, letterBand, occasionLift, positionLabel, startRoadToDecember,
  stepWeek, weeksToTentpole,
  type BookerView, type Card, type Cents, type Decision, type FinishType, type MatchBooking, type OwnerDecisions, type OwnerView, type RecoveryPlan,
  type RefusalResponse, type ScenarioState, type ScenarioVerdict, type StepResult, type TickResult, type WeekAnswers, type WeekCards, type World,
} from '@payoff/engine';
import { renderItem } from '@payoff/media';
import { directory, nameIn, townIn, weekLabel, weekReport, type WeekReport } from './report';

const C = loadPinnedConstants();
const SAVE_KEY = 'payoff-road-to-december';
const CONSTANTS_HASH = constantsHash(C);
/** The named starting challenge (Codex review): a territory the office alone can't quite win. */
const CHALLENGE_TERRITORY = 2;

// ---- state -------------------------------------------------------------------

interface Draft { key: string; value: unknown }
interface Save { v: 2; engine: string; world: World; scenario: ScenarioState; answers: WeekAnswers; reports: WeekReport[]; verdict: ScenarioVerdict | null; draft: Draft | null }

let game: Save | null = null;
let step: StepResult | null = null;
let screen: 'start' | 'busy' | 'play' | 'end' = 'start';
let sideTab: 'feuds' | 'inbox' | 'roster' | 'books' = 'feuds';
let lastOwnerView: OwnerView | null = null;
let lastBookerView: BookerView | null = null;
/** Names known from the decision views (a prospect who arrived this week isn't in the committed world yet). */
const viewNames = new Map<string, string>();
let startNotice = '';
let storageWarning = '';
let rejectedSave: string | null = null;
let cardsNotice = '';
/** Move keyboard focus to the desk's heading after the next render (a new decision is on the desk). */
let focusDesk = false;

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

/** The saved game, if it is whole and from this build; otherwise null, with the reason in `rejectedSave`. */
function loadSave(): Save | null {
  let raw: string | null;
  try { raw = localStorage.getItem(SAVE_KEY); } catch { return null; }
  if (!raw) return null;
  try {
    const s = JSON.parse(raw) as Partial<Save>;
    if (s.v !== 2 || s.engine !== ENGINE_VERSION) throw new Error('it was made by an older version of the game');
    const w = s.world as World | undefined;
    if (!w || typeof w !== 'object' || !w.identity || !Array.isArray(w.towns) || typeof w.week !== 'number') throw new Error('the saved territory is incomplete');
    if (w.identity.constantsHash !== CONSTANTS_HASH || w.identity.rulesetVersion !== RULESET_VERSION) throw new Error('it was made with different rules');
    const sc = s.scenario;
    if (!sc || sc.id !== ROAD_TO_DECEMBER.id || typeof sc.startCash !== 'number') throw new Error('the scenario is missing');
    if (!Array.isArray(s.reports) || typeof s.answers !== 'object' || s.answers === null) throw new Error('the saved weeks are incomplete');
    return { v: 2, engine: ENGINE_VERSION, world: w, scenario: sc, answers: s.answers, reports: s.reports, verdict: s.verdict ?? null, draft: s.draft ?? null };
  } catch (e) {
    rejectedSave = e instanceof Error ? e.message : 'it could not be read';
    return null;
  }
}
function clearSave(): void { try { localStorage.removeItem(SAVE_KEY); } catch { /* nothing kept */ } rejectedSave = null; }

// ---- the game loop -------------------------------------------------------------

function newGame(seed: number): void {
  screen = 'busy';
  startNotice = '';
  render();
  setTimeout(() => {
    try {
      const identity = { seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: CONSTANTS_HASH };
      const { world, scenario } = startRoadToDecember(identity, C);
      game = { v: 2, engine: ENGINE_VERSION, world, scenario, answers: {}, reports: [], verdict: null, draft: null };
      clearSave();
      viewNames.clear();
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
    if (d.kind === 'cards') { lastBookerView = d.view; for (const r of d.view.roster) viewNames.set(r.id, r.name); }
    else { lastOwnerView = d.view; for (const r of [...d.view.roster, ...d.view.pool]) if (r.name) viewNames.set(r.id, r.name); }
  }
  if (game.draft && (step.kind !== 'decision' || step.decision.key !== game.draft.key)) game.draft = null;
  cardsNotice = '';
  focusDesk = true;
}

function answer(update: (a: WeekAnswers) => WeekAnswers): void {
  if (!game) return;
  game.answers = update(game.answers);
  game.draft = null;
  afterChange();
  save();
  render();
}

/** Accept the office's proposal for every decision left this week. */
function acceptRest(): void {
  if (!game) return;
  let a = game.answers;
  for (let guard = 0; guard < 40; guard++) {
    const s = stepWeek(game.world, C, a);
    if (s.kind !== 'decision') break;
    a = withProposal(a, s.decision);
  }
  answer(() => a);
}

function withProposal(a: WeekAnswers, d: Decision): WeekAnswers {
  switch (d.kind) {
    case 'owner': return { ...a, owner: d.proposal };
    case 'cards': return { ...a, cards: d.proposal };
    case 'refusal': return { ...a, refusals: { ...a.refusals, [d.key]: d.proposal } };
    case 'recovery': return { ...a, recoveries: { ...a.recoveries, [d.key]: d.proposal } };
  }
}

function commitWeek(result: TickResult): void {
  if (!game) return;
  game.reports.push(weekReport(game.world, result));
  game.world = result.world;
  game.answers = {};
  game.draft = null;
  if (result.world.status === 'folded' || result.world.week >= game.scenario.endWeek) {
    game.verdict = judgeRoadToDecember(game.scenario, result.world, result.events);
    screen = 'end';
  }
  afterChange();
  save();
  render();
  window.scrollTo({ top: 0 });
}

function setDraft(key: string, value: unknown, rerender = true): void {
  if (!game) return;
  game.draft = { key, value };
  save();
  if (rerender) render();
}
function draftFor<T>(key: string, init: () => T): T {
  if (!game!.draft || game!.draft.key !== key) game!.draft = { key, value: init() };
  return game!.draft.value as T;
}

// ---- rendering -------------------------------------------------------------------

function render(): void {
  const app = document.getElementById('app')!;
  const focusedId = document.activeElement instanceof HTMLElement && document.activeElement.id ? document.activeElement.id : null;
  app.replaceChildren(...(screen === 'start' ? startScreen() : screen === 'busy' ? [h('p', { class: 'busy', role: 'status' }, 'Setting up the territory…')] : screen === 'end' ? endScreen() : playScreen()));
  const target = focusDesk ? document.getElementById('desk-title') : focusedId ? document.getElementById(focusedId) : null;
  focusDesk = false;
  target?.focus({ preventScroll: !focusDesk });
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
      saved ? h('button', { id: 'continue', onclick: () => { game = saved; screen = saved.verdict ? 'end' : 'play'; afterChange(); render(); } }, `Continue your game (week ${calendarWeek(saved.world.week + 1).weekOfYear})`) : null),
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
      h('div', {}, h('span', { class: 'label' }, 'To the tentpole'), h('b', {}, `${Math.max(0, game!.scenario.endWeek - w.week)} wk`))));
}

function playScreen(): HTMLElement[] {
  const last = game!.reports.at(-1);
  return [masthead(),
    storageWarning ? h('p', { class: 'error', role: 'alert' }, storageWarning) : null,
    h('div', { class: 'layout' },
      h('main', { class: 'stack' }, desk(), last ? weekReportPanel(last, false) : null),
      h('aside', { class: 'stack' }, goalsPanel(), sidePanel()))].filter((x): x is HTMLElement => x !== null);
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
  const body = sideTab === 'feuds' ? feudsFile() : sideTab === 'inbox' ? inboxFile() : sideTab === 'roster' ? rosterFile() : booksFile();
  return h('section', { class: 'panel', 'aria-label': 'Files' }, h('div', { class: 'tabs' }, tab('feuds', 'Feuds'), tab('inbox', 'Inbox'), tab('roster', 'Roster'), tab('books', 'Books')), body);
}

/** A feud's December prospects from the booker's view: program age now, and at the tentpole. */
function feudOutlook(weeks: number): { atTentpole: number; ok: boolean; why: string } {
  const week = game!.world.week + 1;
  const toGo = weeksToTentpole(week);
  const atTentpole = weeks + toGo;
  if (toGo > 0 && calendarWeek(week).weekOfYear > game!.scenario.endWeek) return { atTentpole, ok: false, why: 'the tentpole has passed' };
  if (atTentpole > C.MAX_RUN) return { atTentpole, ok: false, why: `it would be ${atTentpole} weeks old by then and gone stale (limit ${C.MAX_RUN})` };
  if (atTentpole < C.BLOWOFF_MIN_WEEKS) return { atTentpole, ok: false, why: `it would only be ${atTentpole} weeks old (needs ${C.BLOWOFF_MIN_WEEKS})` };
  return { atTentpole, ok: true, why: `${atTentpole} weeks old at the tentpole` };
}

function feudsFile(): HTMLElement {
  const v = lastBookerView;
  if (!v) return h('p', { class: 'note' }, 'Your feuds appear once the booker proposes this week\'s cards.');
  const feuds = [...v.pairs.values()].filter((p) => p.program !== null).sort((x, y) => y.estHeat - x.estHeat);
  if (!feuds.length) return h('p', { class: 'note' }, 'No feuds are running. The booker starts them on the cards; a blowoff needs one that has run four weeks.');
  const lastFinish = (a: string, b: string): string | null => {
    const na = nameOf(a), nb = nameOf(b);
    for (const r of [...game!.reports].reverse()) for (const n of r.nights) for (const m of n.matches) if ((m.a === na && m.b === nb) || (m.a === nb && m.b === na)) return `${m.winner ?? 'nobody'} won, ${FINISH_WORDS[m.finish] ?? m.finish} (${r.label.replace(/^Year \d+ · /, '')})`;
    return null;
  };
  return h('div', { class: 'list' }, feuds.map((p) => {
    const o = feudOutlook(p.program!.weeks);
    const last = lastFinish(p.a, p.b);
    return h('div', { class: 'item' },
      h('b', {}, `${nameOf(p.a)} vs ${nameOf(p.b)}`),
      h('p', { class: 'note' }, `Week ${p.program!.weeks + 1} of the feud · heat ${p.estHeat.toFixed(2)} (the booker's estimate)`),
      last ? h('p', { class: 'note' }, `Last time: ${last}`) : null,
      h('p', { class: o.ok ? 'note good' : 'note' }, o.ok ? `Can be blown off at the tentpole: ${o.why}.` : `Can't reach a December blowoff: ${o.why}.`));
  }));
}

function inboxFile(): HTMLElement {
  const items = game!.reports.slice(-3).reverse().flatMap((r) => r.items);
  return items.length ? h('div', { class: 'list' }, items.map((it) => h('div', { class: 'item' }, h('div', { class: 'mast' }, it.masthead), h('b', {}, it.headline), h('p', { class: 'note' }, it.body))))
    : h('p', { class: 'note' }, 'Nothing on your desk yet. Papers, memos and calls arrive here as the weeks run.');
}

function rosterFile(): HTMLElement {
  const view = lastOwnerView;
  if (!view) return h('p', { class: 'note' }, 'The roster appears with your first decision of the week.');
  return h('div', { class: 'stack' },
    h('div', { class: 'scroll' }, h('table', {},
      h('tr', {}, h('th', {}, 'Wrestler'), h('th', {}, 'Ring'), h('th', {}, 'Talk'), h('th', {}, 'Look'), h('th', { class: 'r' }, 'Star')),
      [...view.roster].sort((x, y) => y.starPower - x.starPower).map((r) => h('tr', {},
        h('td', {}, nameOf(r.id), r.status !== 'active' ? h('span', { class: 'note' }, ` (${r.status})`) : null),
        h('td', {}, grade(r.est.physicality)), h('td', {}, grade(r.est.storytelling)), h('td', {}, grade(r.est.persona)), h('td', { class: 'r num' }, r.starPower.toFixed(1)))))),
    h('p', { class: 'note' }, 'Ring work, storytelling and look are your office\'s estimates, not the truth.'));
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
  const head = h('div', { class: 'row', style: 'justify-content: space-between' },
    h('div', {}, h('span', { class: 'label' }, weekLabel(w.week + 1)), h('h2', { id: 'desk-title', tabindex: -1 }, deskTitle(s))),
    s.kind === 'decision' ? h('button', { class: 'ghost', id: 'accept-rest', onclick: acceptRest, title: 'Accept the office\'s proposals for everything left this week' }, 'Let the office decide the rest') : null);
  let body: Child;
  if (s.kind === 'done') body = runWeekPanel(s.result);
  else if (s.kind === 'invalid') body = invalidPanel(s.key, s.message);
  else if (s.kind === 'error') body = errorPanel(s.message);
  else body = decisionPanel(s.decision);
  return h('section', { class: 'panel desk', 'aria-labelledby': 'desk-title' }, head, body);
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

function runWeekPanel(r: TickResult): HTMLElement {
  return h('div', { class: 'stack' },
    h('p', {}, `Your decisions for ${weekLabel(r.summary.calendar.week)} are in. The shows run Monday to Friday${r.summary.calendar.isBigShowWeek ? ', with the big show on Saturday' : ''}.`),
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

function ownerPanel(d: Extract<Decision, { kind: 'owner' }>): HTMLElement {
  const v = d.view, p = d.proposal;
  const o = draftFor<OwnerDraft>('owner', () => ({ price: p.ticketPrice, hire: p.hire, release: p.release, production: Math.round((p.eventBudget?.production ?? 0) / 100), promotion: Math.round((p.eventBudget?.promotion ?? 0) / 100) }));
  const budgetWeek = isEventBudgetWeek(v.calendar, C);
  const stepC = Math.round(C.PRICE_STEP * 100);
  const prices = Array.from({ length: 9 }, (_, k) => o.price + (k - 4) * stepC).filter((x) => isValidPrice(x as Cents, C));
  const active = v.roster.filter((r) => r.status === 'active');
  const estSum = (r: { est: { physicality: number; storytelling: number; persona: number } }) => r.est.physicality + r.est.storytelling + r.est.persona;
  const set = (patch: Partial<OwnerDraft>, rerender = true) => { Object.assign(o, patch); setDraft('owner', o, rerender); };
  const total = () => Math.max(0, Math.round(o.production)) + Math.max(0, Math.round(o.promotion));
  const over = () => budgetWeek && total() * 100 > v.cash;
  /** Typing in a budget field updates the figures in place, so the Confirm button stays put for the next click. */
  const refreshBudget = () => {
    const lift = document.getElementById('lift'), sum = document.getElementById('budget-total'), btn = document.getElementById('confirm-owner') as HTMLButtonElement | null;
    if (lift) lift.textContent = `lifts tentpole matches ×${occasionLift(Math.max(0, o.production), C).toFixed(2)}`;
    if (sum) { sum.textContent = over() ? `That's ${dollars(total() * 100)}, more than the ${dollars(v.cash)} you have.` : `Total ${dollars(total() * 100)} of ${dollars(v.cash)}.`; sum.className = over() ? 'error' : 'note'; }
    if (btn) btn.disabled = over();
  };
  const confirm = () => {
    const decision: OwnerDecisions = {
      ticketPrice: o.price as Cents, hire: o.hire, release: o.release,
      ...(budgetWeek ? { eventBudget: total() > 0 ? { production: (Math.round(o.production) * 100) as Cents, promotion: (Math.round(o.promotion) * 100) as Cents } : null } : {}),
    };
    answer((a) => ({ ...a, owner: decision }));
  };
  const lastGate = v.history.slice(-4);
  const gate4 = lastGate.reduce((a, wk) => a + wk.shows.reduce((x, s) => x + s.gate, 0), 0) / Math.max(1, lastGate.length);
  const numberField = (id: string, label: string, key: 'production' | 'promotion') => h('input', { type: 'number', id, min: 0, step: 500, value: Math.round(o[key]), 'aria-label': label,
    oninput: (e: Event) => { set({ [key]: Math.max(0, Number((e.target as HTMLInputElement).value) || 0) } as Partial<OwnerDraft>, false); refreshBudget(); } });
  return h('div', { class: 'stack' },
    h('p', { class: 'note' }, `Cash ${dollars(v.cash)}. Your shows have taken about ${dollars(gate4)} a week at the gate lately. The office's suggestions are filled in.`),
    h('div', { class: 'row' }, h('label', { class: 'label', for: 'price' }, 'Ticket price'),
      h('select', { id: 'price', onchange: (e: Event) => set({ price: Number((e.target as HTMLSelectElement).value) }) }, prices.map((x) => h('option', { value: x, selected: x === o.price }, price(x)))),
      h('span', { class: 'note' }, `now ${price(v.ticketPrice)}`)),
    h('div', { class: 'row' }, h('label', { class: 'label', for: 'hire' }, 'Sign a prospect'),
      h('select', { id: 'hire', onchange: (e: Event) => set({ hire: (e.target as HTMLSelectElement).value || null }) },
        h('option', { value: '', selected: o.hire === null }, 'Nobody this week'),
        [...v.pool].sort((x, y) => estSum(y) - estSum(x)).map((r) => h('option', { value: r.id, selected: o.hire === r.id }, `${r.name ?? nameOf(r.id)} · ring ${grade(r.est.physicality)}, talk ${grade(r.est.storytelling)}, look ${grade(r.est.persona)}`)))),
    h('div', { class: 'row' }, h('label', { class: 'label', for: 'release' }, 'Release a wrestler'),
      h('select', { id: 'release', onchange: (e: Event) => set({ release: (e.target as HTMLSelectElement).value || null }) },
        h('option', { value: '', selected: o.release === null }, 'Nobody'),
        active.map((r) => h('option', { value: r.id, selected: o.release === r.id }, `${r.name ?? nameOf(r.id)} · star power ${r.starPower.toFixed(1)}`)))),
    budgetWeek ? h('div', { class: 'stack', style: 'border-top: 1px dashed var(--rule); padding-top: 12px' },
      h('h3', {}, 'December event budget'),
      h('p', { class: 'note' }, 'Paid now, spent on the tentpole in week 51. Production lifts the night\'s match quality, with diminishing returns. Promotion builds buzz in your home town through the autumn and sells the night, but a sold-out building can\'t hold more. A big promise sets a big expectation: a disappointing show costs the town\'s trust.'),
      p.eventBudget ? null : h('p', { class: 'note' }, `The office suggests no budget: an owner like yours keeps ${bufferWeeks(v.archetype, C)} weeks of costs in reserve, and your spare cash is below that. You can still spend what you choose.`),
      h('div', { class: 'row' }, h('label', { class: 'label', for: 'prod' }, 'Production $'), numberField('prod', 'Production budget in dollars', 'production'),
        h('span', { class: 'note', id: 'lift' }, `lifts tentpole matches ×${occasionLift(Math.max(0, o.production), C).toFixed(2)}`)),
      h('div', { class: 'row' }, h('label', { class: 'label', for: 'promo' }, 'Promotion $'), numberField('promo', 'Promotion budget in dollars', 'promotion')),
      h('p', { class: over() ? 'error' : 'note', id: 'budget-total', 'aria-live': 'polite' }, over() ? `That's ${dollars(total() * 100)}, more than the ${dollars(v.cash)} you have.` : `Total ${dollars(total() * 100)} of ${dollars(v.cash)}.`)) : null,
    h('div', { class: 'row' }, h('button', { class: 'primary', id: 'confirm-owner', disabled: over(), onclick: confirm }, 'Confirm'),
      h('button', { class: 'ghost', id: 'reset-owner', onclick: () => { game!.draft = null; save(); render(); } }, 'Reset to the suggestions')));
}

// ---- the cards ---------------------------------------------------------------------

function cardsPanel(d: Extract<Decision, { kind: 'cards' }>): HTMLElement {
  const cards = draftFor<WeekCards>('cards', () => structuredClone(d.proposal) as WeekCards);
  const roster = d.view.roster;
  const est = new Map(roster.map((r) => [r.id, r] as const));
  const programOf = (a: string, b: string) => d.view.pairs.get(pairKeyOf(a, b))?.program ?? null;
  const cardEditor = (card: Card, which: 'loop' | 'big') => {
    const ms = card.matches as MatchBooking[];
    const onCard = new Map(ms.flatMap((m, j) => m.wrestlers.map((id) => [id, j] as const)));
    const commit = (list: MatchBooking[], rerender = true) => {
      const booked = new Set(list.flatMap((m) => m.wrestlers));
      const before = card.segments ?? [];
      const segments = before.filter((s) => booked.has(s.wrestlerId) && (s.targetId === undefined || booked.has(s.targetId)));
      const droppedPromos = before.filter((s) => !segments.includes(s)).map((s) => `${nameOf(s.wrestlerId)}'s promo${s.targetId ? ` on ${nameOf(s.targetId)}` : ''}`);
      if (droppedPromos.length) cardsNotice = `Dropped ${droppedPromos.join(' and ')}: the wrestler is no longer on the card.`;
      const next: Card = { ...card, matches: list, ...(card.segments ? { segments } : {}) };
      const all: WeekCards = which === 'loop' ? { ...cards, loop: next } : { ...cards, big: next };
      setDraft('cards', all, rerender);
    };
    const mutate = (fn: (list: MatchBooking[]) => MatchBooking[]) => commit(fn([...ms]));
    /** Swap in a wrestler: from the bench, or from another bout on this card (the two trade places). Either way the blowoff is off (D114). */
    const swapIn = (idx: number, k: 0 | 1, id: string) => mutate((list) => {
      const out: Array<{ -readonly [K in keyof MatchBooking]: MatchBooking[K] } & { wrestlers: [string, string] }> = list.map((x) => ({ ...x, wrestlers: [x.wrestlers[0], x.wrestlers[1]] }));
      const m = out[idx]!, old = m.wrestlers[k];
      if (id === old) return list;
      const other = onCard.get(id);
      if (other !== undefined && other !== idx) {
        const o = out[other]!, ok = o.wrestlers[0] === id ? 0 : 1;
        o.wrestlers[ok] = old;
        if (o.plannedWinner === id) o.plannedWinner = old;
        out[other] = { ...withBlowoff(o, false), wrestlers: o.wrestlers };
      }
      m.wrestlers[k] = id;
      if (m.plannedWinner === old) m.plannedWinner = id;
      out[idx] = { ...withBlowoff(m, false), wrestlers: m.wrestlers };
      return out;
    });
    const prefix = `${which}`;
    return h('div', { class: 'stack' },
      h('h3', {}, card.kind === 'tentpole' ? 'The tentpole · Saturday' : card.kind === 'big' ? 'Big show · Saturday' : 'The loop card · Monday to Friday'),
      card.kind === 'tentpole' ? h('p', { class: 'note' }, 'The night\'s focus is split between the main event and the semi-final: whatever you move into those two slots gets the attention. Mark the feud you want to end tonight as the blowoff.') : null,
      h('div', { class: 'bill' }, ms.map((m, i) => {
        const slot = positionLabel(i, ms.length);
        const [a, b] = m.wrestlers;
        const ra = est.get(a), rb = est.get(b);
        const prog = programOf(a, b);
        const canBlow = prog !== null && prog.weeks >= C.BLOWOFF_MIN_WEEKS;
        const id = (s: string) => `${prefix}-${i}-${s}`;
        const label = `${slot} bout`;
        return h('div', { class: `bout${slot === 'main' ? ' main' : ''}` },
          h('div', { class: 'slot' }, slot),
          h('div', { class: 'versus' }, nameOf(a), h('em', {}, 'vs'), nameOf(b)),
          h('div', { class: 'controls' },
            ra ? h('span', { class: `chip ${ra.alignment}` }, ra.alignment) : null, rb ? h('span', { class: `chip ${rb.alignment}` }, rb.alignment) : null,
            prog ? h('span', { class: 'chip' }, `feud, week ${prog.weeks + 1}`) : null,
            h('span', { class: 'note' }, `est. ${grade(((ra?.est.physicality ?? 50) + (rb?.est.physicality ?? 50)) / 2)} ring · heat ${(d.view.pairs.get(pairKeyOf(a, b))?.estHeat ?? 1).toFixed(2)}`)),
          h('div', { class: 'controls' },
            h('label', { for: id('winner') }, 'Winner'), h('select', { id: id('winner'), 'aria-label': `${label} winner`, onchange: (e: Event) => mutate((list) => list.map((x, j) => (j === i ? { ...x, plannedWinner: (e.target as HTMLSelectElement).value } : x))) },
              [a, b].map((w) => h('option', { value: w, selected: m.plannedWinner === w }, nameOf(w)))),
            h('label', { for: id('finish') }, 'Finish'), h('select', { id: id('finish'), 'aria-label': `${label} finish`, onchange: (e: Event) => mutate((list) => list.map((x, j) => (j === i ? { ...x, finish: (e.target as HTMLSelectElement).value as FinishType } : x))) },
              (['clean', 'dirty', 'dq'] as const).map((f) => h('option', { value: f, selected: m.finish === f }, FINISH_WORDS[f]))),
            h('label', { for: id('minutes') }, 'Minutes'), h('input', { type: 'number', id: id('minutes'), 'aria-label': `${label} minutes`, min: 1, max: 60, value: m.minutes, style: 'width: 4.5em',
              oninput: (e: Event) => { const v = Math.round(Number((e.target as HTMLInputElement).value)); if (v >= 1 && v <= 60) commit(ms.map((x, j) => (j === i ? { ...x, minutes: v } : x)), false); } }),
            which === 'big' ? h('label', { title: canBlow ? 'End this feud tonight' : prog ? `This feud has run ${prog.weeks} weeks; a blowoff needs ${C.BLOWOFF_MIN_WEEKS}` : 'Only a running feud can be blown off' },
              h('input', { type: 'checkbox', id: id('blowoff'), disabled: !canBlow && m.blowoff !== true, checked: m.blowoff === true, onchange: (e: Event) => mutate((list) => list.map((x, j) => (j === i ? withBlowoff(x, (e.target as HTMLInputElement).checked) : x))) }),
              ' blowoff', !canBlow ? h('span', { class: 'note' }, prog ? ` (feud too young)` : ' (no feud)') : null) : null),
          h('div', { class: 'controls' },
            h('span', { class: 'note' }, 'Swap in:'),
            ([0, 1] as const).map((k) => h('select', { id: id(`swap${k}`), 'aria-label': `${label}: replace ${nameOf(m.wrestlers[k])}`, onchange: (e: Event) => swapIn(i, k, (e.target as HTMLSelectElement).value) },
              roster.map((r) => h('option', { value: r.id, selected: r.id === m.wrestlers[k] }, onCard.has(r.id) && r.id !== m.wrestlers[k] ? `${r.name} (trade from another bout)` : r.name)))),
            h('button', { class: 'ghost', id: id('down'), disabled: i === 0, 'aria-label': `Move the ${label} down the card`, onclick: () => mutate((list) => swap(list, i, i - 1)) }, '↓'),
            h('button', { class: 'ghost', id: id('up'), disabled: i === ms.length - 1, 'aria-label': `Move the ${label} up the card`, onclick: () => mutate((list) => swap(list, i, i + 1)) }, '↑')));
      }).reverse()));
  };
  return h('div', { class: 'stack' },
    h('p', { class: 'note' }, `${bookerName()} proposes these cards, main event first. Change winners, finishes, lengths, order or who works; the booker's estimates are shown. A swap calls off that bout's blowoff: a substitute can't pay off someone else's feud.`),
    cardEditor(cards.loop, 'loop'), cards.big ? cardEditor(cards.big, 'big') : null,
    cardsNotice ? h('p', { class: 'note', role: 'status' }, cardsNotice) : null,
    h('div', { class: 'row' }, h('button', { class: 'primary', id: 'approve-cards', onclick: () => answer((a) => ({ ...a, cards: game!.draft?.key === 'cards' ? game!.draft.value as WeekCards : cards })) }, cards.big ? 'Approve both cards' : 'Approve the card'),
      h('button', { class: 'ghost', id: 'reset-cards', onclick: () => { game!.draft = null; save(); render(); } }, 'Back to the booker\'s version')));
}

function withBlowoff(m: MatchBooking, on: boolean): MatchBooking {
  const { blowoff: _b, ...rest } = m;
  return on ? { ...rest, blowoff: true } : rest;
}
function swap<T>(list: T[], i: number, j: number): T[] {
  const out = [...list]; [out[i], out[j]] = [out[j]!, out[i]!]; return out;
}

// ---- trouble ---------------------------------------------------------------------

function refusalPanel(d: Extract<Decision, { kind: 'refusal' }>): HTMLElement {
  const s = d.situation;
  const advice = bookerRefusalAdvice(s, C);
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
    h('blockquote', { class: 'advice' }, h('p', {}, `“${advice.reason}”`), h('p', { class: 'note' }, `${bookerName()}, your booker`)),
    h('div', { class: 'list' }, options.map(([r, text]) => h('button', { id: `refusal-${r}`, style: 'text-align: left', onclick: () => answer((a) => ({ ...a, refusals: { ...a.refusals, [d.key]: r } })) }, text))));
}

function recoveryPanel(d: Extract<Decision, { kind: 'recovery' }>): HTMLElement {
  const inc = d.incident;
  const advice = bookerRecoveryAdvice(inc);
  const none: RecoveryPlan = { storyAngle: false, suspendWeeks: 0, makeItRight: false, fire: false };
  const plan = draftFor<RecoveryPlan>(d.key, () => ({ ...none }));
  const set = (patch: Partial<RecoveryPlan>) => setDraft(d.key, { ...plan, ...patch });
  const legal = inc.legal;
  const problem = checkRecoveryPlan(legal, plan);
  const w = game!.world;
  const items = d.items.filter((it) => it.incident === inc.id).map((it) => renderItem(it, directory(w)));
  const record = (id: string) => ({ reliable: 'a reliable record', doubts: 'a mixed record', trouble: 'a record of trouble' })[inc.reliability[id] ?? 'doubts'];
  const describe = (p: RecoveryPlan) => p.verify ? 'look into it first' : [p.storyAngle && 'make it a story angle', p.suspendWeeks > 0 && `suspend him for ${p.suspendWeeks} weeks`, p.makeItRight && 'make it right with the town', p.fire && 'fire him'].filter(Boolean).join(', ') || 'do nothing';
  return h('div', { class: 'stack' },
    h('p', {}, inc.offenders.length ? `The finish in ${townIn(w, inc.townId)} went wrong. Who broke it: ${inc.offenders.map((id) => `${nameOf(id)} (${record(id)})`).join(', ')}${inc.victim ? `; it cost ${nameOf(inc.victim)}` : ''}.` : `The finish in ${townIn(w, inc.townId)} went wrong, and everyone involved has left. Only the town is left to answer to.`),
    Object.keys(inc.accounts).length ? h('p', { class: 'note' }, `An outside office says: ${Object.entries(inc.accounts).map(([id, v]) => `${nameOf(id)} is ${v}`).join('; ')}.`) : null,
    Object.keys(inc.findings).length ? h('p', { class: 'note' }, `Your booker found: ${Object.entries(inc.findings).map(([id, v]) => `${nameOf(id)} is ${v}`).join('; ')}. As for his judgment, ${bookerTrustLabel(inc.bookerAccuracy)}.`) : null,
    items.length ? h('div', { class: 'list' }, items.map((it) => h('div', { class: 'item' }, h('div', { class: 'mast' }, it.masthead), h('b', {}, it.headline), h('p', { class: 'note' }, it.body)))) : null,
    h('blockquote', { class: 'advice' }, h('p', {}, `“${advice.reason}”`), h('p', { class: 'note' }, `${bookerName()}, your booker · he'd ${describe(advice.plan)}`),
      h('button', { class: 'ghost', id: 'take-advice', onclick: () => setDraft(d.key, { ...advice.plan }) }, 'Fill in his plan')),
    h('fieldset', { class: 'stack' }, h('legend', { class: 'label' }, 'Your answer'),
      legal.storyAngle ? h('label', {}, h('input', { type: 'checkbox', id: 'rec-angle', checked: plan.storyAngle, onchange: (e: Event) => set({ storyAngle: (e.target as HTMLInputElement).checked }) }), ' Turn it into a story angle (it can happen again)') : null,
      legal.suspendWeeks ? h('label', { for: 'rec-suspend' }, 'Suspend for ', h('select', { id: 'rec-suspend', onchange: (e: Event) => set({ suspendWeeks: Number((e.target as HTMLSelectElement).value) }) },
        [0, ...Array.from({ length: legal.suspendWeeks[1] - legal.suspendWeeks[0] + 1 }, (_, k) => legal.suspendWeeks![0] + k)].map((n) => h('option', { value: n, selected: plan.suspendWeeks === n }, n === 0 ? 'no suspension' : `${n} weeks`)))) : null,
      h('label', {}, h('input', { type: 'checkbox', id: 'rec-right', checked: plan.makeItRight, onchange: (e: Event) => set({ makeItRight: (e.target as HTMLInputElement).checked }) }), ' Make it right with the town (refunds and a free show)'),
      legal.fire ? h('label', {}, h('input', { type: 'checkbox', id: 'rec-fire', checked: plan.fire, onchange: (e: Event) => set({ fire: (e.target as HTMLInputElement).checked }) }), ' Fire him') : null,
      legal.verify ? h('label', {}, h('input', { type: 'checkbox', id: 'rec-verify', checked: plan.verify === true, onchange: (e: Event) => set({ verify: (e.target as HTMLInputElement).checked }) }), ' Have the booker look into it first, and decide next week') : null),
    problem ? h('p', { class: 'error' }, problem) : null,
    h('div', { class: 'row' }, h('button', { class: 'primary', id: 'decide-recovery', disabled: problem !== null, onclick: () => answer((a) => ({ ...a, recoveries: { ...a.recoveries, [d.key]: plan } })) }, `Decide: ${describe(plan)}`)));
}

// ---- reports ----------------------------------------------------------------------------

function weekReportPanel(r: WeekReport, final: boolean): HTMLElement {
  const heading = final ? (r.folded ? 'The week it ended' : 'The tentpole week, with the official ratings') : 'Last week';
  return h('section', { class: 'panel' },
    h('div', {}, h('span', { class: 'label' }, heading), h('h3', {}, r.label)),
    h('p', { class: 'num' }, `Cash ${dollars(r.cashBefore)} → ${dollars(r.cashAfter)} (${r.cashAfter >= r.cashBefore ? '+' : '−'}${dollars(Math.abs(r.cashAfter - r.cashBefore))})`),
    r.budget ? h('p', { class: 'note' }, `December budget committed: ${dollars(r.budget.production)} production, ${dollars(r.budget.promotion)} promotion.`) : null,
    r.cancelled.length ? h('p', { class: 'error' }, `Cancelled for want of wrestlers: ${r.cancelled.join(', ')}.`) : null,
    r.nights.map((n, ni) => h('div', { class: 'stack', style: 'gap: 4px' },
      h('div', { class: 'row', style: 'justify-content: space-between' }, h('b', {}, `${n.day} · ${n.town}${n.kind !== 'loop' ? ` · ${n.kind === 'tentpole' ? 'THE TENTPOLE' : 'big show'}` : ''}`),
        h('span', { class: 'num note' }, `${n.attendance.toLocaleString('en-US')} / ${n.capacity.toLocaleString('en-US')} · gate ${dollars(n.gate)}`)),
      n.kind !== 'loop' || ni === 0 ? h('div', { class: 'scroll' }, h('table', {}, n.matches.slice().reverse().map((m) => h('tr', {},
        h('td', { class: 'note' }, m.slot), h('td', {}, `${m.winner ?? 'nobody'} over ${m.winner === m.a ? m.b : m.a}`, m.blowoff ? h('span', { class: 'chip' }, 'blowoff') : null, m.broken ? h('span', { class: 'chip heel' }, 'broken finish') : null),
        h('td', { class: 'note' }, `${FINISH_WORDS[m.finish] ?? m.finish}, ${m.minutes} min`),
        h('td', { class: 'r stars' }, final && !r.folded ? `${starText(m.official)} (critic ${starText(m.critic)})` : starText(m.critic)))))) : null)),
    final ? null : h('p', { class: 'note' }, 'Stars are the ringside critic\'s estimates, which can be off by a quarter or half star. The loop card\'s results are shown for its first night; it runs all week.'));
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

try {
  const saved = loadSave();
  if (saved) { game = saved; screen = saved.verdict ? 'end' : 'play'; afterChange(); focusDesk = false; }
} catch (e) {
  game = null; screen = 'start'; rejectedSave = e instanceof Error ? e.message : 'it could not be read';
}
render();
