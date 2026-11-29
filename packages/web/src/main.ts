/**
 * Payoff: the playable owner prototype (D102, D113). One week per turn: the owner's decisions, the booker's proposed
 * cards to approve or edit, refusals and broken finishes, then the week's shows. The engine runs in the page; the player
 * sees what an owner would: his own books, the office's estimates, the inbox, and a ringside critic's star estimates.
 */
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  ENGINE_VERSION, ROAD_TO_DECEMBER, RULESET_VERSION, STANDARD_SCENARIO, calendarWeek, checkRecoveryPlan, isEventBudgetWeek, isValidPrice,
  judgeRoadToDecember, letterBand, occasionLift, positionLabel, startRoadToDecember, stepWeek,
  type Card, type Cents, type Decision, type FinishType, type InboxItem, type MatchBooking, type OwnerDecisions, type OwnerView, type RecoveryPlan,
  type RefusalResponse, type ScenarioState, type ScenarioVerdict, type SimEvent, type StepResult, type TickResult, type WeekAnswers, type WeekCards, type World,
} from '@payoff/engine';
import { RENDERED_CLAIMS, renderItem, type Directory } from '@payoff/media';

const C = loadPinnedConstants();
const SAVE_KEY = 'payoff-road-to-december';

// ---- state -------------------------------------------------------------------

interface MatchLine { slot: string; a: string; b: string; winner: string | null; finish: string; minutes: number; blowoff: boolean; critic: number | null; official: number | null; broken: boolean }
interface NightLine { day: string; town: string; kind: string; attendance: number; capacity: number; gate: number; matches: MatchLine[] }
interface WeekReport { week: number; label: string; nights: NightLine[]; cashBefore: number; cashAfter: number; budget: { production: number; promotion: number } | null; items: Array<{ masthead: string; headline: string; body: string }> }
interface Save { v: 1; engine: string; world: World; scenario: ScenarioState; answers: WeekAnswers; reports: WeekReport[]; verdict: ScenarioVerdict | null }

let game: Save | null = null;
let step: StepResult | null = null;
let screen: 'start' | 'busy' | 'play' | 'end' = 'start';
let sideTab: 'inbox' | 'roster' | 'books' = 'inbox';
let lastView: OwnerView | null = null;
let notice = '';
/** The draft of the decision on the desk, keyed by its decision key. */
let draft: { key: string; value: unknown } | null = null;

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
const nameOf = (w: World, id: string | null | undefined) => (id ? w.wrestlers[id]?.name ?? w.characters[id]?.name ?? id : 'nobody');
const townName = (w: World, id: string) => w.towns.find((t) => t.id === id)?.name ?? id;
const grade = (v: number) => letterBand(v);
const starText = (s: number | null) => (s === null ? 'unrated' : `${s.toFixed(2).replace(/\.?0+$/, '')}★`);
const weekLabel = (week: number) => { const cal = calendarWeek(week); return `Year ${cal.year} · ${cal.monthName}, week ${cal.weekOfMonth}${cal.isTentpole ? ' · the tentpole' : cal.isBigShowWeek ? ' · big show' : ''}`; };
const FINISH_WORDS: Record<string, string> = { clean: 'clean', dirty: 'dirty', dq: 'DQ', no_contest: 'no contest' };

/** The ringside critic's estimate (D99 B4): the official rating plus his error, to the quarter star, the same every time. */
function criticStars(seed: number, key: string, raw: number): number {
  let x = (2166136261 ^ seed) >>> 0;
  for (const ch of key) { x ^= ch.charCodeAt(0); x = Math.imul(x, 16777619) >>> 0; }
  const u1 = (x + 1) / 4294967297;
  x = Math.imul(x ^ (x >>> 15), 2246822507) >>> 0; x = Math.imul(x ^ (x >>> 13), 3266489909) >>> 0;
  const u2 = ((x ^ (x >>> 16)) >>> 0) / 4294967296;
  const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  return Math.max(0, Math.min(5, Math.round((raw + 0.35 * z) * 4) / 4));
}

function directory(w: World): Directory {
  return { townName: (id) => townName(w, id), officeOf: (id) => w.contacts.find((x) => x.id === id)?.office };
}

// ---- saving ------------------------------------------------------------------

function save(): void {
  try { if (game) localStorage.setItem(SAVE_KEY, JSON.stringify(game)); } catch { notice = 'This browser won\'t keep a save, so the game lasts until you close the page.'; }
}
function loadSave(): Save | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as Save;
    return s.v === 1 && s.engine === ENGINE_VERSION ? s : null;
  } catch { return null; }
}
function clearSave(): void { try { localStorage.removeItem(SAVE_KEY); } catch { /* nothing kept */ } }

// ---- the game loop -------------------------------------------------------------

function newGame(seed: number): void {
  screen = 'busy';
  render();
  setTimeout(() => {
    const identity = { seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) };
    const { world, scenario } = startRoadToDecember(identity, C);
    game = { v: 1, engine: ENGINE_VERSION, world, scenario, answers: {}, reports: [], verdict: null };
    afterChange();
    screen = 'play';
    save();
    render();
  }, 30);
}

function afterChange(): void {
  if (!game) return;
  step = stepWeek(game.world, C, game.answers);
  if (step.kind === 'decision' && 'view' in step.decision && (step.decision.kind !== 'cards')) lastView = step.decision.view as OwnerView;
  draft = null;
}

function answer(update: (a: WeekAnswers) => WeekAnswers): void {
  if (!game) return;
  game.answers = update(game.answers);
  afterChange();
  save();
  render();
}

/** Accept the AI's proposal for every decision left this week. */
function acceptRest(): void {
  if (!game) return;
  let a = game.answers;
  for (let guard = 0; guard < 40; guard++) {
    const s = stepWeek(game.world, C, a);
    if (s.kind !== 'decision') break;
    a = withProposal(a, s.decision);
  }
  game.answers = a;
  afterChange();
  save();
  render();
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
  const before = game.world;
  game.reports.push(report(before, result));
  game.world = result.world;
  game.answers = {};
  if (result.world.status === 'folded' || result.world.week >= game.scenario.endWeek) {
    game.verdict = judgeRoadToDecember(game.scenario, result.world, result.events);
    screen = 'end';
  }
  afterChange();
  save();
  render();
  window.scrollTo({ top: 0 });
}

function report(before: World, r: TickResult): WeekReport {
  const seed = before.identity.seed;
  const nights: NightLine[] = r.summary.nights.map((n) => {
    const show = r.events.find((e) => e.type === 'show' && e.day === n.day);
    const results = r.events.filter((e) => e.type === 'match_result' && e.day === n.day).sort((x, y) => (x.payload.index as number) - (y.payload.index as number));
    return {
      day: n.day, town: townName(before, n.townId), kind: String(show?.payload.kind ?? 'loop'), attendance: n.attendance, capacity: Number(show?.payload.capacity ?? 0), gate: n.gate,
      matches: results.map((e) => matchLine(before, e, seed)),
    };
  });
  const budget = r.events.find((e) => e.type === 'event_budget');
  const items = r.world.inbox.filter((it) => it.deliveredWeek === r.summary.calendar.week && RENDERED_CLAIMS.includes(it.claim)).map((it: InboxItem) => renderItem(it, directory(r.world)));
  return {
    week: r.summary.calendar.week, label: weekLabel(r.summary.calendar.week), nights, cashBefore: r.summary.openingCash, cashAfter: r.summary.closingCash,
    budget: budget ? { production: Number(budget.payload.production), promotion: Number(budget.payload.promotion) } : null, items,
  };
}

function matchLine(w: World, e: SimEvent, seed: number): MatchLine {
  const p = e.payload as Record<string, unknown>;
  const booked = (p.booked ?? {}) as { blowoff?: boolean };
  const raw = p.starsRaw as number | null;
  const [a, b] = e.participants;
  return {
    slot: String(p.position), a: nameOf(w, a), b: nameOf(w, b), winner: p.winnerId ? nameOf(w, p.winnerId as string) : null, finish: String(p.finish), minutes: Number(p.minutes),
    blowoff: booked.blowoff === true, critic: raw === null ? null : criticStars(seed, `${e.week}/${String(p.matchId)}`, raw), official: (p.starsDisplay as number | null) ?? null,
    broken: ((p.offenders as string[] | undefined) ?? []).length > 0,
  };
}

// ---- rendering -------------------------------------------------------------------

function render(): void {
  const app = document.getElementById('app')!;
  app.replaceChildren(...(screen === 'start' ? startScreen() : screen === 'busy' ? [h('p', { class: 'busy' }, 'Setting up the territory…')] : screen === 'end' ? endScreen() : playScreen()));
}

function startScreen(): HTMLElement[] {
  const saved = loadSave();
  const seedInput = h('input', { type: 'number', id: 'seed', value: Math.floor(1 + (Date.now() % 900)), min: 1, max: 99999, 'aria-label': 'Territory number' }) as HTMLInputElement;
  return [h('section', { class: 'hero' },
    h('div', { class: 'wordmark' }, 'Pay', h('span', {}, 'off')),
    h('h2', {}, ROAD_TO_DECEMBER.title),
    h('p', {}, 'It is the autumn of the first year. You have just taken over a wrestling promotion running five towns a week, with a big show at the end of each month and the year\'s biggest night, the tentpole, in December. You own the business: the booker proposes the cards, and you approve them or change them.'),
    h('ul', { class: 'brief' },
      h('li', {}, 'In week 40, set your December event budget: production makes the night\'s matches better, promotion fills the building.'),
      h('li', {}, 'Build a feud through the October and November big shows and blow it off at the tentpole in week 51.'),
      h('li', {}, 'You win if a blowoff at the tentpole rates 4★ or better, the tentpole draws 90% of the house, and you end with more cash than you started.')),
    h('p', { class: 'note' }, 'Star ratings come from a ringside critic who is usually close but not always right. The official ratings are revealed at the end.'),
    h('div', { class: 'row' },
      h('label', { class: 'label', for: 'seed' }, 'Territory'), seedInput,
      h('button', { class: 'primary', onclick: () => newGame(Math.max(1, Math.floor(Number(seedInput.value) || 1))) }, 'Take over the promotion'),
      saved ? h('button', { onclick: () => { game = saved; screen = saved.verdict ? 'end' : 'play'; afterChange(); render(); } }, `Continue (week ${saved.world.week + 1})`) : null),
    notice ? h('p', { class: 'note' }, notice) : null)];
}

function masthead(): HTMLElement {
  const w = game!.world, p = w.promotion;
  const next = screen === 'end' ? w.week : w.week + 1;
  return h('header', { class: 'masthead' },
    h('div', {}, h('div', { class: 'wordmark' }, 'Pay', h('span', {}, 'off')), h('div', { class: 'promo' }, p?.name ?? 'Folded')),
    h('div', { class: 'ticker' },
      h('div', {}, h('span', { class: 'label' }, 'Week'), h('b', {}, `${calendarWeek(next).weekOfYear}`), h('span', { class: 'note' }, calendarWeek(next).monthName)),
      h('div', {}, h('span', { class: 'label' }, 'Cash'), h('b', {}, dollars(p?.cash ?? 0))),
      h('div', {}, h('span', { class: 'label' }, 'To the tentpole'), h('b', {}, `${Math.max(0, game!.scenario.endWeek - w.week)} wk`))));
}

function playScreen(): HTMLElement[] {
  const w = game!.world;
  const last = game!.reports.at(-1);
  return [masthead(), h('div', { class: 'layout' },
    h('main', { class: 'stack' }, desk(), last ? weekReportPanel(last, false) : null),
    h('aside', { class: 'stack' }, goalsPanel(), sidePanel(w)))];
}

function goalsPanel(): HTMLElement {
  return h('section', { class: 'panel' }, h('h3', {}, 'Your goals'),
    h('div', { class: 'goals' },
      h('div', { class: 'goal' }, h('i', {}, '·'), h('span', {}, 'A tentpole blowoff rated 4★ or better')),
      h('div', { class: 'goal' }, h('i', {}, '·'), h('span', {}, 'The tentpole draws 90% of the house')),
      h('div', { class: 'goal' }, h('i', {}, '·'), h('span', {}, `End with more than ${dollars(game!.scenario.startCash)}`))));
}

function sidePanel(w: World): HTMLElement {
  const tab = (id: typeof sideTab, label: string) => h('button', { role: 'tab', 'aria-selected': String(sideTab === id), onclick: () => { sideTab = id; render(); } }, label);
  let body: HTMLElement;
  if (sideTab === 'inbox') {
    const items = game!.reports.slice(-3).reverse().flatMap((r) => r.items);
    body = items.length ? h('div', { class: 'list' }, items.map((it) => h('div', { class: 'item' }, h('div', { class: 'mast' }, it.masthead), h('b', {}, it.headline), h('p', { class: 'note' }, it.body))))
      : h('p', { class: 'note' }, 'Nothing on your desk yet. Papers, memos and calls arrive here as the weeks run.');
  } else if (sideTab === 'roster') {
    const view = lastView;
    body = view ? h('div', { class: 'stack' },
      h('div', { class: 'scroll' }, h('table', {},
        h('tr', {}, h('th', {}, 'Wrestler'), h('th', {}, 'Ring'), h('th', {}, 'Talk'), h('th', {}, 'Look'), h('th', { class: 'r' }, 'Star')),
        [...view.roster].sort((x, y) => y.starPower - x.starPower).map((r) => h('tr', {},
          h('td', {}, nameOf(w, r.id), r.status !== 'active' ? h('span', { class: 'note' }, ` (${r.status})`) : null),
          h('td', {}, grade(r.est.physicality)), h('td', {}, grade(r.est.storytelling)), h('td', {}, grade(r.est.persona)), h('td', { class: 'r num' }, r.starPower.toFixed(1)))))),
      h('p', { class: 'note' }, 'Ring work, storytelling and persona are your office\'s estimates, not the truth.'))
      : h('p', { class: 'note' }, 'The roster appears with your first decision of the week.');
  } else {
    body = h('div', { class: 'scroll' }, h('table', {}, h('tr', {}, h('th', {}, 'Week'), h('th', { class: 'r' }, 'Gate'), h('th', { class: 'r' }, 'Net')),
      game!.reports.slice().reverse().map((r) => h('tr', {}, h('td', {}, calendarWeek(r.week).weekOfYear), h('td', { class: 'r num' }, dollars(r.nights.reduce((a, n) => a + n.gate, 0))), h('td', { class: 'r num' }, dollars(r.cashAfter - r.cashBefore))))));
    if (!game!.reports.length) body = h('p', { class: 'note' }, 'Your books fill in as the weeks run.');
  }
  return h('section', { class: 'panel' }, h('div', { class: 'tabs', role: 'tablist' }, tab('inbox', 'Inbox'), tab('roster', 'Roster'), tab('books', 'Books')), body);
}

function desk(): HTMLElement {
  const w = game!.world;
  const s = step!;
  const head = h('div', { class: 'row', style: 'justify-content: space-between' }, h('div', {}, h('span', { class: 'label' }, weekLabel(w.week + 1)), h('h2', {}, deskTitle(s))),
    s.kind !== 'done' ? h('button', { class: 'ghost', onclick: acceptRest, title: 'Accept the booker\'s and your advisers\' proposals for everything left this week' }, 'Let the office decide the rest') : null);
  let body: Child;
  if (s.kind === 'done') body = runWeekPanel(s.result);
  else if (s.kind === 'invalid') body = invalidPanel(s.key, s.message);
  else body = decisionPanel(s.decision);
  return h('section', { class: 'panel desk' }, head, body);
}

function deskTitle(s: StepResult): string {
  if (s.kind === 'done') return 'Ready to run the week';
  if (s.kind === 'invalid') return 'That won\'t work';
  switch (s.decision.kind) {
    case 'owner': return isEventBudgetWeek(s.decision.view.calendar, C) ? 'The office, and December\'s budget' : 'The office';
    case 'cards': return 'The booker\'s cards';
    case 'refusal': return 'A wrestler refuses';
    case 'recovery': return 'A broken finish';
  }
}

function invalidPanel(key: string, message: string): HTMLElement {
  return h('div', { class: 'stack' }, h('p', { class: 'error' }, message.replace(/^tick: /, '')),
    h('button', { onclick: () => answer((a) => clearKey(a, key)) }, 'Change that decision'));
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
    h('div', { class: 'row' }, h('button', { class: 'primary', onclick: () => commitWeek(r) }, 'Run the week'),
      h('button', { class: 'ghost', onclick: () => answer(() => ({})) }, 'Start the week\'s decisions over')));
}

// ---- decisions ---------------------------------------------------------------------

function decisionPanel(d: Decision): Child {
  switch (d.kind) {
    case 'owner': return ownerPanel(d);
    case 'cards': return cardsPanel(d);
    case 'refusal': return refusalPanel(d);
    case 'recovery': return recoveryPanel(d);
  }
}

interface OwnerDraft { price: number; hire: string | null; release: string | null; production: number; promotion: number }

function ownerPanel(d: Extract<Decision, { kind: 'owner' }>): HTMLElement {
  const w = game!.world, v = d.view, p = d.proposal;
  if (!draft || draft.key !== 'owner') draft = { key: 'owner', value: { price: p.ticketPrice, hire: p.hire, release: p.release, production: (p.eventBudget?.production ?? 0) / 100, promotion: (p.eventBudget?.promotion ?? 0) / 100 } satisfies OwnerDraft };
  const o = draft.value as OwnerDraft;
  const budgetWeek = isEventBudgetWeek(v.calendar, C);
  const step = Math.round(C.PRICE_STEP * 100);
  const prices = Array.from({ length: 9 }, (_, k) => o.price + (k - 4) * step).filter((x) => isValidPrice(x as Cents, C));
  const active = v.roster.filter((r) => r.status === 'active');
  const estSum = (r: { est: { physicality: number; storytelling: number; persona: number } }) => r.est.physicality + r.est.storytelling + r.est.persona;
  const set = (patch: Partial<OwnerDraft>) => { draft = { key: 'owner', value: { ...o, ...patch } }; render(); };
  const totalBudget = Math.max(0, Math.round(o.production)) + Math.max(0, Math.round(o.promotion));
  const over = budgetWeek && totalBudget * 100 > v.cash;
  const confirm = () => {
    const decision: OwnerDecisions = {
      ticketPrice: o.price as Cents, hire: o.hire, release: o.release,
      ...(budgetWeek ? { eventBudget: totalBudget > 0 ? { production: (Math.round(o.production) * 100) as Cents, promotion: (Math.round(o.promotion) * 100) as Cents } : null } : {}),
    };
    answer((a) => ({ ...a, owner: decision }));
  };
  const lastGate = v.history.slice(-4);
  const gate4 = lastGate.reduce((a, wk) => a + wk.shows.reduce((x, s) => x + s.gate, 0), 0) / Math.max(1, lastGate.length);
  return h('div', { class: 'stack' },
    h('p', { class: 'note' }, `Cash ${dollars(v.cash)}. Your shows have taken about ${dollars(gate4)} a week at the gate lately. Your advisers' suggestions are filled in.`),
    h('div', { class: 'row' }, h('label', { class: 'label', for: 'price' }, 'Ticket price'),
      h('select', { id: 'price', onchange: (e: Event) => set({ price: Number((e.target as HTMLSelectElement).value) }) }, prices.map((x) => h('option', { value: x, selected: x === o.price }, price(x)))),
      h('span', { class: 'note' }, `now ${price(v.ticketPrice)}`)),
    h('div', { class: 'row' }, h('label', { class: 'label', for: 'hire' }, 'Sign a prospect'),
      h('select', { id: 'hire', onchange: (e: Event) => set({ hire: (e.target as HTMLSelectElement).value || null }) },
        h('option', { value: '', selected: o.hire === null }, 'Nobody this week'),
        [...v.pool].sort((x, y) => estSum(y) - estSum(x)).map((r) => h('option', { value: r.id, selected: o.hire === r.id }, `${nameOf(w, r.id)} · ring ${grade(r.est.physicality)}, talk ${grade(r.est.storytelling)}, look ${grade(r.est.persona)}`)))),
    h('div', { class: 'row' }, h('label', { class: 'label', for: 'release' }, 'Release a wrestler'),
      h('select', { id: 'release', onchange: (e: Event) => set({ release: (e.target as HTMLSelectElement).value || null }) },
        h('option', { value: '', selected: o.release === null }, 'Nobody'),
        active.map((r) => h('option', { value: r.id, selected: o.release === r.id }, `${nameOf(w, r.id)} · star power ${r.starPower.toFixed(1)}`)))),
    budgetWeek ? h('div', { class: 'stack', style: 'border-top: 1px dashed var(--rule); padding-top: 12px' },
      h('h3', {}, 'December event budget'),
      h('p', { class: 'note' }, 'Paid now, spent on the tentpole in week 51. Production lifts the night\'s match quality, with diminishing returns. Promotion builds buzz in your home town through the autumn and sells the night. A big promise sets a big expectation: a disappointing show costs the town\'s trust.'),
      h('div', { class: 'row' }, h('label', { class: 'label', for: 'prod' }, 'Production $'), h('input', { type: 'number', id: 'prod', min: 0, step: 500, value: Math.round(o.production), onchange: (e: Event) => set({ production: Math.max(0, Number((e.target as HTMLInputElement).value) || 0) }) }),
        h('span', { class: 'note' }, `lifts tentpole matches ×${occasionLift(Math.max(0, o.production), C).toFixed(2)}`)),
      h('div', { class: 'row' }, h('label', { class: 'label', for: 'promo' }, 'Promotion $'), h('input', { type: 'number', id: 'promo', min: 0, step: 500, value: Math.round(o.promotion), onchange: (e: Event) => set({ promotion: Math.max(0, Number((e.target as HTMLInputElement).value) || 0) }) })),
      h('p', { class: over ? 'error' : 'note' }, over ? `That's ${dollars(totalBudget * 100)}, more than the ${dollars(v.cash)} you have.` : `Total ${dollars(totalBudget * 100)} of ${dollars(v.cash)}.`)) : null,
    h('div', { class: 'row' }, h('button', { class: 'primary', disabled: over, onclick: confirm }, 'Confirm'),
      h('button', { class: 'ghost', onclick: () => { draft = null; render(); } }, 'Reset to the suggestions')));
}

function cardsPanel(d: Extract<Decision, { kind: 'cards' }>): HTMLElement {
  const w = game!.world;
  if (!draft || draft.key !== 'cards') draft = { key: 'cards', value: structuredClone(d.proposal) as WeekCards };
  const cards = draft.value as WeekCards;
  const roster = d.view.roster;
  const est = new Map(roster.map((r) => [r.id, r] as const));
  const refresh = () => render();
  const cardEditor = (card: Card, which: 'loop' | 'big') => {
    const ms = card.matches as MatchBooking[];
    const onCard = new Set(ms.flatMap((m) => m.wrestlers));
    const mutate = (fn: (list: MatchBooking[]) => MatchBooking[]) => {
      const list = fn([...ms]);
      const booked = new Set(list.flatMap((m) => m.wrestlers));
      const segments = (card.segments ?? []).filter((s) => booked.has(s.wrestlerId) && (s.targetId === undefined || booked.has(s.targetId)));
      const next: Card = { ...card, matches: list, ...(card.segments ? { segments } : {}) };
      draft = { key: 'cards', value: which === 'loop' ? { ...cards, loop: next } : { ...cards, big: next } };
      refresh();
    };
    const wrestlerSelect = (m: MatchBooking, k: 0 | 1, idx: number) => h('select', { 'aria-label': `Replace ${nameOf(w, m.wrestlers[k])}`, onchange: (e: Event) => {
      const id = (e.target as HTMLSelectElement).value;
      mutate((list) => list.map((x, j) => {
        if (j !== idx) return x;
        const ws: [string, string] = [x.wrestlers[0], x.wrestlers[1]]; const old = ws[k]; ws[k] = id;
        return { ...x, wrestlers: ws, plannedWinner: x.plannedWinner === old ? id : x.plannedWinner };
      }));
    } }, roster.filter((r) => r.id === m.wrestlers[k] || !onCard.has(r.id)).map((r) => h('option', { value: r.id, selected: r.id === m.wrestlers[k] }, nameOf(w, r.id))));
    return h('div', { class: 'stack' },
      h('h3', {}, card.kind === 'tentpole' ? 'The tentpole · Saturday' : card.kind === 'big' ? 'Big show · Saturday' : 'The loop card · Monday to Friday'),
      card.kind === 'tentpole' ? h('p', { class: 'note' }, 'The booker splits the night\'s focus between the main event and the semi-final. Mark the feud you want to end tonight as the blowoff.') : null,
      h('div', { class: 'bill' }, ms.map((m, i) => {
        const slot = positionLabel(i, ms.length);
        const [a, b] = m.wrestlers;
        const ra = est.get(a), rb = est.get(b);
        return h('div', { class: `bout${slot === 'main' ? ' main' : ''}` },
          h('div', { class: 'slot' }, slot),
          h('div', { class: 'versus' }, nameOf(w, a), h('em', {}, 'vs'), nameOf(w, b)),
          h('div', { class: 'controls' },
            ra ? h('span', { class: `chip ${ra.alignment}` }, ra.alignment) : null, rb ? h('span', { class: `chip ${rb.alignment}` }, rb.alignment) : null,
            h('span', { class: 'note' }, `est. ${grade(((ra?.est.physicality ?? 50) + (rb?.est.physicality ?? 50)) / 2)} ring · heat ${(d.view.pairs.get([a, b].sort().join('|'))?.estHeat ?? 1).toFixed(2)}`)),
          h('div', { class: 'controls' },
            h('label', {}, 'Winner ', h('select', { onchange: (e: Event) => mutate((list) => list.map((x, j) => (j === i ? { ...x, plannedWinner: (e.target as HTMLSelectElement).value } : x))) },
              [a, b].map((id) => h('option', { value: id, selected: m.plannedWinner === id }, nameOf(w, id))))),
            h('label', {}, 'Finish ', h('select', { onchange: (e: Event) => mutate((list) => list.map((x, j) => (j === i ? { ...x, finish: (e.target as HTMLSelectElement).value as FinishType } : x))) },
              (['clean', 'dirty', 'dq'] as const).map((f) => h('option', { value: f, selected: m.finish === f }, FINISH_WORDS[f])))),
            h('label', {}, 'Minutes ', h('input', { type: 'number', min: 1, max: 60, value: m.minutes, style: 'width: 4.5em', onchange: (e: Event) => mutate((list) => list.map((x, j) => (j === i ? { ...x, minutes: Math.max(1, Math.min(60, Math.round(Number((e.target as HTMLInputElement).value) || x.minutes))) } : x))) })),
            which === 'big' ? h('label', {}, h('input', { type: 'checkbox', checked: m.blowoff === true, onchange: (e: Event) => mutate((list) => list.map((x, j) => (j === i ? withBlowoff(x, (e.target as HTMLInputElement).checked) : x))) }), ' blowoff') : null),
          h('div', { class: 'controls' },
            h('span', { class: 'note' }, 'Swap in:'), wrestlerSelect(m, 0, i), wrestlerSelect(m, 1, i),
            h('button', { class: 'ghost', disabled: i === 0, 'aria-label': 'Move down the card', onclick: () => mutate((list) => swap(list, i, i - 1)) }, '↓'),
            h('button', { class: 'ghost', disabled: i === ms.length - 1, 'aria-label': 'Move up the card', onclick: () => mutate((list) => swap(list, i, i + 1)) }, '↑')));
      }).reverse()));
  };
  return h('div', { class: 'stack' },
    h('p', { class: 'note' }, `Your booker, ${w.characters[w.promotion!.staff.booker.id]?.name ?? 'the booker'}, proposes these cards, main event first. Change winners, finishes, lengths, order or who works; the booker's estimates are shown.`),
    cardEditor(cards.loop, 'loop'), cards.big ? cardEditor(cards.big, 'big') : null,
    h('div', { class: 'row' }, h('button', { class: 'primary', onclick: () => answer((a) => ({ ...a, cards })) }, cards.big ? 'Approve both cards' : 'Approve the card'),
      h('button', { class: 'ghost', onclick: () => { draft = null; render(); } }, 'Back to the booker\'s version')));
}

function withBlowoff(m: MatchBooking, on: boolean): MatchBooking {
  const { blowoff: _b, ...rest } = m;
  return on ? { ...rest, blowoff: true } : rest;
}
function swap<T>(list: T[], i: number, j: number): T[] {
  const out = [...list]; [out[i], out[j]] = [out[j]!, out[i]!]; return out;
}

function refusalPanel(d: Extract<Decision, { kind: 'refusal' }>): HTMLElement {
  const w = game!.world, s = d.situation;
  const options: Array<[RefusalResponse, string]> = [
    ['change_finish', 'Change the finish so he doesn\'t have to lose this way.'],
    ['pay', `Pay him ${dollars(s.payoffCost)} to do the job as booked.`],
    ['threaten', 'Lean on him. Whether he folds depends on your standing in the dressing room against his ego.'],
    ['call_bluff', 'Call his bluff and keep the finish. He may double-cross you in the ring.'],
  ];
  return h('div', { class: 'stack' },
    h('p', {}, `${nameOf(w, s.wrestlerId)} won't lose to ${nameOf(w, s.opponentId)} ${s.finish === 'clean' ? 'clean' : `by ${FINISH_WORDS[s.finish]}`} on the ${s.cardKind === 'loop' ? 'loop card' : s.cardKind === 'tentpole' ? 'tentpole' : 'big show'}. The card should draw about ${dollars(s.expectedGate)}.`),
    h('div', { class: 'list' }, options.map(([r, text]) => h('button', { class: r === d.proposal ? 'primary' : '', style: 'text-align: left', onclick: () => answer((a) => ({ ...a, refusals: { ...a.refusals, [d.key]: r } })) }, text, r === d.proposal ? h('span', { class: 'note', style: 'color: inherit' }, '  (your advisers\' choice)') : null))));
}

function recoveryPanel(d: Extract<Decision, { kind: 'recovery' }>): HTMLElement {
  const w = game!.world, inc = d.incident;
  if (!draft || draft.key !== d.key) draft = { key: d.key, value: { ...d.proposal } as RecoveryPlan };
  const plan = draft.value as RecoveryPlan;
  const set = (patch: Partial<RecoveryPlan>) => { draft = { key: d.key, value: { ...plan, ...patch } }; render(); };
  const legal = inc.legal;
  const problem = checkRecoveryPlan(legal, plan);
  const items = d.items.filter((it) => it.incident === inc.id).map((it) => renderItem(it, directory(w)));
  const band = (id: string) => inc.reliability[id] ?? 'unknown';
  return h('div', { class: 'stack' },
    h('p', {}, inc.offenders.length ? `The finish in ${townName(w, inc.townId)} went wrong. Who broke it: ${inc.offenders.map((id) => `${nameOf(w, id)} (record: ${band(id)})`).join(', ')}${inc.victim ? `; it cost ${nameOf(w, inc.victim)}` : ''}.` : `The finish in ${townName(w, inc.townId)} went wrong, and everyone involved has left. Only the town is left to answer to.`),
    Object.keys(inc.accounts).length ? h('p', { class: 'note' }, `An outside office says: ${Object.entries(inc.accounts).map(([id, v]) => `${nameOf(w, id)} is ${v}`).join('; ')}.`) : null,
    Object.keys(inc.findings).length ? h('p', { class: 'note' }, `Your booker found: ${Object.entries(inc.findings).map(([id, v]) => `${nameOf(w, id)} is ${v}`).join('; ')} (he's right about ${Math.round(inc.bookerAccuracy * 100)}% of the time).`) : null,
    items.length ? h('div', { class: 'list' }, items.map((it) => h('div', { class: 'item' }, h('div', { class: 'mast' }, it.masthead), h('b', {}, it.headline), h('p', { class: 'note' }, it.body)))) : null,
    h('div', { class: 'stack' },
      legal.storyAngle ? h('label', {}, h('input', { type: 'checkbox', checked: plan.storyAngle, onchange: (e: Event) => set({ storyAngle: (e.target as HTMLInputElement).checked }) }), ' Turn it into a story angle (it can happen again)') : null,
      legal.suspendWeeks ? h('label', {}, 'Suspend for ', h('select', { onchange: (e: Event) => set({ suspendWeeks: Number((e.target as HTMLSelectElement).value) }) },
        [0, ...Array.from({ length: legal.suspendWeeks[1] - legal.suspendWeeks[0] + 1 }, (_, k) => legal.suspendWeeks![0] + k)].map((n) => h('option', { value: n, selected: plan.suspendWeeks === n }, n === 0 ? 'no suspension' : `${n} weeks`)))) : null,
      h('label', {}, h('input', { type: 'checkbox', checked: plan.makeItRight, onchange: (e: Event) => set({ makeItRight: (e.target as HTMLInputElement).checked }) }), ' Make it right with the town (refunds and a free show)'),
      legal.fire ? h('label', {}, h('input', { type: 'checkbox', checked: plan.fire, onchange: (e: Event) => set({ fire: (e.target as HTMLInputElement).checked }) }), ' Fire him') : null,
      legal.verify ? h('label', {}, h('input', { type: 'checkbox', checked: plan.verify === true, onchange: (e: Event) => set({ verify: (e.target as HTMLInputElement).checked }) }), ' Have the booker look into it first, and decide next week') : null),
    problem ? h('p', { class: 'error' }, problem) : null,
    h('div', { class: 'row' }, h('button', { class: 'primary', disabled: problem !== null, onclick: () => answer((a) => ({ ...a, recoveries: { ...a.recoveries, [d.key]: plan } })) }, 'Decide'),
      h('button', { class: 'ghost', onclick: () => { draft = null; render(); } }, 'Back to your advisers\' plan')));
}

// ---- reports ----------------------------------------------------------------------------

function weekReportPanel(r: WeekReport, official: boolean): HTMLElement {
  return h('section', { class: 'panel' },
    h('div', {}, h('span', { class: 'label' }, official ? 'The tentpole week, with the official ratings' : 'Last week'), h('h3', {}, r.label)),
    h('p', { class: 'num' }, `Cash ${dollars(r.cashBefore)} → ${dollars(r.cashAfter)} (${r.cashAfter >= r.cashBefore ? '+' : '−'}${dollars(Math.abs(r.cashAfter - r.cashBefore))})`),
    r.budget ? h('p', { class: 'note' }, `December budget committed: ${dollars(r.budget.production)} production, ${dollars(r.budget.promotion)} promotion.`) : null,
    r.nights.map((n) => h('div', { class: 'stack', style: 'gap: 4px' },
      h('div', { class: 'row', style: 'justify-content: space-between' }, h('b', {}, `${n.day} · ${n.town}${n.kind !== 'loop' ? ` · ${n.kind === 'tentpole' ? 'THE TENTPOLE' : 'big show'}` : ''}`),
        h('span', { class: 'num note' }, `${n.attendance.toLocaleString('en-US')} / ${n.capacity.toLocaleString('en-US')} · gate ${dollars(n.gate)}`)),
      n.kind !== 'loop' || n === r.nights[0] ? h('div', { class: 'scroll' }, h('table', {}, n.matches.slice().reverse().map((m) => h('tr', {},
        h('td', { class: 'note' }, m.slot), h('td', {}, `${m.winner ?? 'nobody'} over ${m.winner === m.a ? m.b : m.a}`, m.blowoff ? h('span', { class: 'chip' }, 'blowoff') : null, m.broken ? h('span', { class: 'chip heel' }, 'broken finish') : null),
        h('td', { class: 'note' }, `${FINISH_WORDS[m.finish] ?? m.finish}, ${m.minutes} min`),
        h('td', { class: 'r stars' }, official ? `${starText(m.official)} (critic ${starText(m.critic)})` : starText(m.critic)))))) : null)),
    official ? null : h('p', { class: 'note' }, 'Stars are the ringside critic\'s estimates. The loop card is shown for Monday only; it runs all week.'));
}

function endScreen(): HTMLElement[] {
  const v = game!.verdict!;
  const tentpole = game!.reports.at(-1);
  return [masthead(), h('section', { class: 'panel desk' },
    h('div', { class: `verdict ${v.won ? 'won' : 'lost'}` }, v.won ? 'You made it to December' : game!.world.status === 'folded' ? 'The promotion folded' : 'December got away from you'),
    h('div', { class: 'goals' }, v.goals.map((g) => h('div', { class: `goal ${g.met ? 'met' : 'miss'}` }, h('i', {}, g.met ? '✓' : '✗'), h('span', {}, `${g.label}: ${g.detail}`)))),
    h('div', { class: 'row' }, h('button', { class: 'primary', onclick: () => { clearSave(); game = null; screen = 'start'; render(); } }, 'Play another territory'))),
  tentpole ? weekReportPanel(tentpole, true) : null].filter((x): x is HTMLElement => x !== null);
}

// ---- boot -----------------------------------------------------------------------------------

const saved = loadSave();
if (saved) { game = saved; screen = saved.verdict ? 'end' : 'play'; afterChange(); }
render();
