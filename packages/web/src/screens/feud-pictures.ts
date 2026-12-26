/**
 * The Feuds tab in pictures (I532, backlog 225): the hottest feud face to face with its heat on a gauge, what the crowd
 * wants and the one thing to do about it this week, every week it's run as a road, and the others beside it, one press
 * from the middle. Who could start next, and how the last ones were settled. The table is one press away. The words and
 * the sums are feud-road's; the choices are the ones the table has.
 */
import { PREMISE_TITLE, feudRestLine, premiseOf, routeLead, weekNights, type PremiseKind } from '@payoff/engine';
import { dateShort, nightDate } from '../civil';
import { h, type Child } from '../dom';
import { bookedSaid, dialArc, dialAt, heatPlace, lastTime, nextStep, roadFlags, roadPlot, roadWeeks, saidName, settledSaid, snapHeat, straightBefore, trendOf, trendStill, wantSaid, weekSaid, type RoadWeek, type Step, type StepFacts } from '../feud-road';
import { blockedWords, endedPairs, foldLines } from '../feud-table';
import { bookFeudNow, openPlan } from './feud-actions';
import { bookerShort, heatShown } from '../hub/model';
import { numberWords } from '../paper-tell';
import { payoffLimit, reachableEnds } from '../plan-status';
import { pairKey, scriptActive, type FeudScript } from '../plans';
import { FIT_WORD, premiseFor, premiseReads } from '../premise';
import { bookerIdeas, briefNames, foeWhy, NO_SPARK, type StartLead } from '../start-feud';
import { board as page } from './board-page';
import { plannerView, slotsThisWeek, type FeudRow } from './board-rows';
import { blockersOf, calledOn, clearBlockers, dropFeud, endSelect, fbPair, feudChoices, feudRulesOn, feudTags, hottestPair, pendingFeuds, reachableRows, routeButtons, rowWarning, scriptOfPair, setFeudEnd, startPairs, takeFeud, toOffice, undoFeudCall, undoPending, type PendingFeud } from './feuds';
import { Cap, starText } from './formatters';
import { leadsNow } from './start-feud';

const nowWeek = (): number => page.game!.world.week + 1;
const satOf = (week: number): string => dateShort(nightDate(week, 'Sat'));
const monOf = (week: number): string => dateShort(nightDate(week, 'Mon'));

/** Which week of the main feud's road is told, and whether its stories are laid out: both of this pair only. */
let told: { key: string; week: number } | null = null;
/** The feud in the middle keeps the middle all week, whatever is done to it: dropped, its Undo is still in front of you. */
let held: { key: string; week: number } | null = null;
let picking: string | null = null;

/** A feud as the page has it: its row or the call that starts it, its road, and the one thing to do. */
interface Feud {
  key: string; a: string; b: string; row: FeudRow | null; pending: PendingFeud | null; script: FeudScript | undefined;
  heat: number | null; /** Its heat a week ago; `idle` when they haven't met since, and all it can have done is cool. */ prev: number | null; idle: boolean; weeks: RoadWeek[]; /** The week it began. */ start: number;
  /** What it's sold on, and whether that only opens this week. */ story: { kind: PremiseKind; favoured: string } | null; opening: boolean;
  stale: number | null; date: { week: number; heat: number } | null; warning: string | null; step: Step;
}

/** The week's calls on the cards: still to come, open now, or already sent. */
const cardsAt = (): StepFacts['cards'] => (page.step?.kind === 'decision' && page.step.decision.kind === 'cards' ? 'open' : page.stepBefore('cards') ? 'before' : 'past');
/** The next big show from a week on, before the career's last. */
const bigFrom = (week: number): number | null => { for (let w = week; w <= page.horizon(); w++) if (page.calendarWeek(w).isBigShowWeek) return w; return null; };
/** Every name on the roster and in the feuds, as short as it can be and still be told apart. */
function namesNow(feuds: readonly { a: string; b: string }[]): { brief(id: string): string; said(id: string): string } {
  const ids = new Set([...(page.deskRoster()?.entries ?? []).map((r) => r.id), ...(page.game!.world.promotion?.roster ?? []), ...feuds.flatMap((f) => [f.a, f.b])]);
  const map = briefNames([...ids].map((id) => [id, page.nameOf(id)])), brief = (id: string) => map.get(id) ?? page.shortName(id);
  return { brief, said: (id) => saidName(page.nameOf(id), brief(id)) };
}
type Names = ReturnType<typeof namesNow>;

/** The booker's night for it, by the rule his line in the table follows: the hottest one still fresh, the Classic if he'd save it. */
function hisDate(r: FeudRow, saved: boolean): { week: number; heat: number } | null {
  const end = page.noClassic() ? Math.min(page.classicWeek(), page.horizon()) : page.classicWeek();
  const ends = r.path.filter((p) => p.canEnd), classic = ends.find((p) => p.week === end), fresh = ends.filter((p) => !p.staleIn && p.week !== end);
  const at = classic && !classic.staleIn && saved ? classic : fresh.reduce<typeof ends[number] | null>((b, p) => (!b || p.heatIn > b.heatIn ? p : b), null) ?? (classic && !classic.staleIn ? classic : ends[0]);
  return at ? { week: at.week, heat: at.heatIn } : r.timing.next === null ? null : { week: r.timing.next, heat: r.heat ?? 1 };
}

/** A pair's premise as this week leaves it: the one it runs on, or the one picked to open with it. */
function storyNow(a: string, b: string): { story: Feud['story']; opening: boolean } {
  const g = page.game!, runs = premiseOf(g.world.relationships.find((x) => pairKey(x.a, x.b) === pairKey(a, b)));
  if (runs) return { story: runs, opening: false };
  const kind = page.premiseChosen(a, b), pv = kind ? plannerView() : null, p = kind && pv ? premiseFor(pv, { premises: [{ a, b, kind }] }, a, b)?.premise : null;
  return { story: p ? { kind: p.kind, favoured: p.favoured } : null, opening: !!p };
}

/** The booker rested them for a promo this week, his own words on the card (I491). */
const restedNow = (a: string, b: string): boolean => {
  const note = page.step?.kind === 'decision' && page.step.decision.kind === 'cards' ? page.step.decision.notes?.loop : null;
  return !!note && [feudRestLine(page.nameOf(a), page.nameOf(b)), feudRestLine(page.nameOf(b), page.nameOf(a))].some((line) => note.includes(line));
};

const roadOf = (a: string, b: string, start: number): RoadWeek[] => roadWeeks(page.game!.reports, start, { key: pairKey(a, b), a, b, names: [page.nameOf(a), page.nameOf(b)] });

/** A running feud, with everything the page says about it. */
function runningFeud(r: FeudRow, saved: boolean, names: Names): Feud {
  const { a, b } = r, now = nowWeek(), blind = page.blind(), s = scriptOfPair(a, b), prog = page.programNow(a, b) ?? null;
  const { story, opening } = storyNow(a, b), live = s && scriptActive(s) ? s : undefined;
  const mine = live ? { week: live.end, heat: r.path.find((p) => p.week === live.end)?.heatIn ?? r.heat ?? 1 } : null, date = mine ?? hisDate(r, saved);
  const desk = page.deskRoster(), out = r.status === 'hold' ? [a, b].filter((id) => desk && !desk.available.has(id)) : [];
  const slots = slotsThisWeek().get(r.key) ?? [], road = slots.some((x) => x.startsWith('Loop')), big = slots.some((x) => x.startsWith('Sat'));
  const stale = now + page.C.MAX_RUN - r.weeks, next = r.timing.next, warning = rowWarning(a, b);
  const step: Step = warning && !calledOn('drop', a, b) ? { head: 'It needs another night', body: warning, act: null, ...(feudRulesOn() || s ? { alt: 'drop' as const } : {}) } : nextStep({
    now, bigNow: page.calendarWeek(now).isBigShowWeek, hold: out.length ? out.map(names.said).join(' and ') : null, dropped: calledOn('drop', a, b),
    off: s?.state === 'missed' ? Cap(s.settled?.why ?? 'It slipped.') : null, limit: next === null ? payoffLimit(a, b, now, page.feudEndWeek())?.why ?? null : null,
    story: story?.kind ?? null, stories: !!page.game!.world.premises, opening, canDrop: feudRulesOn() ? !!prog : !!s,
    weeks: r.weeks, minWeeks: page.C.BLOWOFF_MIN_WEEKS, owed: page.matchesOwed(prog), next, after: next === null ? null : bigFrom(next + 1),
    date: date?.week ?? null, heat: blind ? null : date?.heat ?? null, mine: !!mine, stale,
    booked: road && big ? 'both' : big ? 'big' : road ? 'road' : null, cards: cardsAt(), rested: restedNow(a, b),
    owedTo: story ? names.said(story.favoured) : null, booker: Cap(bookerShort(page.bookerName())),
  }, satOf, monOf);
  const start = prog?.startWeek ?? now - r.weeks, weeks = roadOf(a, b, start), last = weeks.at(-1), idle = r.prev === null && !!last && last.week < now - 1;
  return { key: r.key, a, b, row: r, pending: null, script: s, heat: r.heat, prev: r.prev ?? (idle ? last!.heat : last?.from ?? null), idle, weeks, start, story, opening, stale, date, warning, step };
}

/** A feud called for this week: it starts when the week runs, or something stands in its way. */
function startingFeud(p: PendingFeud): Feud {
  const { a, b, script: s } = p, now = nowWeek(), start = s?.start ?? now, blocked = blockedWords(blockersOf(a, b), page.nameOf), warning = rowWarning(a, b);
  const { story } = storyNow(a, b), booked = slotsThisWeek().has(p.key), heat = plannerView()?.pairs.get(p.key)?.estHeat ?? 1;
  const night = s ? `Settle it ${satOf(s.end)}.` : '';
  const step: Step = blocked.why ? { head: 'It can\'t start yet', body: `${blocked.why}.`, act: null }
    : warning ? { head: 'It needs another night', body: warning, act: null }
    : start > now ? { head: `It starts ${monOf(start)}`, body: `Until then the booker books his own cards. ${night}`.trim(), act: null }
    : cardsAt() === 'open' && !booked ? { head: 'Put them on the card', body: `It starts when the week runs, and they aren't booked against each other. ${night}`.trim(), act: 'book' }
    : { head: 'It starts this week', body: `${feudRulesOn() ? 'It opens when the week runs.' : 'It opens with their first match.'} ${night}`.trim(), act: booked && cardsAt() === 'open' ? 'match' : null };
  return { key: p.key, a, b, row: null, pending: p, script: s, heat, prev: null, idle: false, weeks: [], start, story, opening: !!story, stale: null, date: s ? { week: s.end, heat } : null, warning, step };
}

/** Every feud, hottest first; one still to start after them all. */
function feudsNow(): { feuds: Feud[]; names: Names } {
  const rows = reachableRows(), coming = pendingFeuds(), names = namesNow([...rows, ...coming]), saved = feudTags(rows).saved;
  const run = rows.map((r) => runningFeud(r, saved.has(r.key), names)).sort((x, y) => (y.heat ?? 0) - (x.heat ?? 0));
  return { feuds: [...run, ...coming.map(startingFeud)], names };
}

const titleOf = (f: Feud): string => (f.story ? PREMISE_TITLE[f.story.kind] : page.game!.world.premises ? 'No story yet' : f.row ? `${Cap(numberWords(f.row.weeks))} week${f.row.weeks === 1 ? '' : 's'} together` : 'A new feud');

/** What last week did to it, beside an arrow; on Champion, which way. */
function trend(f: Feud): HTMLElement | null {
  if (f.pending) return h('span', { class: 'fd-trend' }, f.step.head === 'It can\'t start yet' ? 'waiting' : 'new');
  const { dir, by } = trendOf(f.heat ?? 1, f.prev), blind = page.blind(), up = dir === 'up';
  // A better guess at a feud nobody has seen since isn't a rise.
  const still = trendStill(f.prev, f.row?.weeks ?? 0);
  return dir === 'flat' || (f.idle && up) ? (still && h('span', { class: 'fd-trend' }, still))
    : h('span', { class: `fd-trend ${up ? 'up' : 'dn'}` }, h('span', { 'aria-hidden': 'true' }, up ? '▲ ' : '▼ '), blind || f.idle ? (up ? 'rising' : 'cooling') : h('span', {}, h('span', { class: 'sr-only' }, up ? 'up ' : 'down '), by.toFixed(2)));
}

const TICKS = [0, 20, 40, 60, 80, 100], GRADES = ['F', 'D', 'C', 'B', 'A'];
/** The gauge: a boiler's brass dial, F at the foot to A at the top, the red where it's boiling, and what last week added in bright. */
function gauge(f: Feud, big: boolean): HTMLElement {
  const blind = page.blind(), on = (v: number) => heatPlace(blind ? snapHeat(v) : v), heat = f.heat ?? 1, at = on(heat), was = f.prev === null ? at : on(f.prev), shown = f.heat === null ? '—' : heatShown(heat, null, blind).text;
  const ring = big ? GRADES.map((l, i) => { const [x, y] = dialAt(10 + i * 20, 32); return `<text x="${x}" y="${Number(y) + 3.6}">${l}</text>`; }).join('') : '';
  return page.raw(`<svg viewBox="2 2 116 116" role="img" aria-label="Heat ${shown}"><circle cx="60" cy="60" r="51" class="fd-dial"/><path d="${dialArc(80, 100, 43)}" class="fd-red"/><path d="${dialArc(0, 100, 46)}" class="fd-rim"/>`
    + `${TICKS.map((v) => `<path d="M${dialAt(v, 40).join(' ')} L${dialAt(v, 46).join(' ')}" class="fd-tick"/>`).join('')}${!f.idle && at - was >= 0.6 ? `<path d="${dialArc(was, at, 43)}" class="fd-gain"/>` : ''}<g class="fd-marks">${ring}</g>`
    + `<g transform="rotate(${(at * 2.7 - 135).toFixed(1)} 60 60)"><path d="M57.6 66 L60 15 L62.4 66 Z" class="fd-needle"/></g><circle cx="60" cy="60" r="5.5" class="fd-hub"/><text x="60" y="${big ? 93 : 96}" class="fd-figure">${shown}</text></svg>`, `fd-gauge${big ? '' : ' small'}`);
}

/** Turn the page to a feud, from its card or the week's own words. */
function turnTo(f: Pick<Feud, 'a' | 'b' | 'key'>): void {
  page.feudOpen = f.key; page.feudTake = null; told = null; picking = null;
  page.focusAfter = 'fd-main-title';
  page.render();
  window.scrollTo({ top: 0, behavior: page.motionOn() ? 'smooth' : 'instant' });
  page.announce(`${page.nameOf(f.a)} and ${page.nameOf(f.b)}.`);
}
const redraw = (focus: string): void => { page.focusAfter = focus; page.render(); };

/** The buttons that do what the card says. */
function stepButtons(f: Feud): Child[] {
  const { a, b, step, script: s } = f, main = 'fd-do', out: Child[] = [], undo = (go: () => void, id: string) => h('button', { type: 'button', class: 'fd-alt', id, onclick: go }, 'Undo');
  const press = (id: string, label: string, go: () => void) => h('button', { type: 'button', class: main, id, onclick: go }, label);
  if (f.pending) {
    const bl = blockersOf(a, b);
    if (bl.length) out.push(press(`feud-clear-row-${a}-${b}`, blockedWords(bl, page.nameOf).act, () => clearBlockers(a, b, 'fd-main-title')));
  }
  // While the main event is being called, the Card tab shows that match and no other.
  const call = page.callPair();
  if (call && (step.act === 'match' || step.act === 'big')) out.push(press('fd-match', call === f.key ? 'Call this match' : 'Call the main event first', () => page.toFeudMatch(a, b, step.act === 'big')));
  else switch (step.act) {
    case 'match': out.push(press('fd-match', 'See this week\'s match', () => page.toFeudMatch(a, b, false))); break;
    case 'big': out.push(press('fd-match', 'See Saturday\'s match', () => page.toFeudMatch(a, b, true))); break;
    case 'book': out.push(press(`feud-book-${a}-${b}`, 'Book this feud', () => bookFeudNow(page, a, b))); break;
    case 'office': if (page.step?.kind === 'decision' && page.step.decision.kind === 'owner') out.push(press('fd-office', 'Settle the Office first', toOffice)); break;
    case 'story': if (picking !== f.key) out.push(press('fd-pick', 'Pick a story', () => { picking = f.key; redraw(`fd-story-${(plannerView() ? premiseReads(plannerView()!, a, b)?.[0]?.kind : undefined) ?? 'size'}`); })); break;
    case 'undo': out.push(press(`feud-undrop-${a}-${b}`, 'Undo', () => undoFeudCall('drop', a, b))); break;
    case 'reschedule': if (s && !('why' in page.reschedulePlan(s.id))) out.push(press(`script-reschedule-${s.id}`, 'Start again this week', () => page.rescheduleScript(s.id))); break;
    case 'drop': out.push(press(`feud-drop-${a}-${b}`, 'Drop it', () => dropFeud(a, b))); break;
    case null: break;
  }
  if (step.alt === 'drop') out.push(h('button', { type: 'button', class: 'fd-alt', id: `feud-drop-${a}-${b}`, onclick: () => dropFeud(a, b) }, 'Let it go'));
  if (f.pending) out.push(undo(() => undoPending(f.pending!), `feud-undo-${a}-${b}`));
  return out;
}

/** This week: the one thing, and why. */
function weekCard(f: Feud): HTMLElement {
  const { step, script: s } = f, why = step.act === 'reschedule' && s ? page.reschedulePlan(s.id) : null, acts = stepButtons(f);
  return h('section', { class: 'fd-todo', id: 'fd-todo', 'aria-labelledby': 'fd-todo-title' },
    h('div', { class: 'fd-todo-words' }, h('span', { class: 'fd-when' }, 'This week'), h('h3', { id: 'fd-todo-title' }, step.head),
      h('p', {}, step.body, step.more ? ` ${step.more}` : null), why && 'why' in why ? h('p', { id: `script-reschedule-why-${s!.id}` }, why.why) : null),
    acts.length ? h('div', { class: 'fd-acts' }, acts) : null);
}

/** What it's about: the story, what the crowd is waiting for, what happened last, and where they are this week. */
function storyPart(f: Feud, names: Names): HTMLElement {
  const { a, b, story, row } = f, pv = plannerView(), reads = page.game!.world.premises && pv ? premiseReads(pv, a, b) : null, open = picking === f.key && !!reads;
  const him = story ? page.pro(story.favoured === a ? b : a).him : 'him', last = f.weeks.length ? lastTime(f.weeks, nowWeek(), names.said) : '';
  const slots = slotsThisWeek().get(f.key) ?? [], stray = page.strayPairs().has(f.key);
  const choose = (kind: PremiseKind | null) => { picking = null; page.focusAfter = 'fd-story'; page.setPremise(a, b, kind); };
  return h('section', { class: 'fd-story', 'aria-labelledby': 'fd-story' }, h('h3', { id: 'fd-story', tabindex: -1 }, open && !story ? 'What\'s it about?' : titleOf(f)),
    open ? h('div', { class: 'fd-stories', role: 'group', 'aria-label': 'What it\'s about' }, reads!.map((r) => h('button', { type: 'button', id: `fd-story-${r.kind}`, 'aria-pressed': String(story?.kind === r.kind), onclick: () => choose(r.kind) }, h('b', {}, PREMISE_TITLE[r.kind]), h('span', { class: `nf-fit ${r.fit}` }, FIT_WORD[r.fit])))) : null,
    h('p', {}, [wantSaid(story, names.said, him), last].filter(Boolean).join(' ')),
    f.opening && row ? h('p', { class: 'fd-small', id: 'fd-opens' }, slots.length ? 'The story opens this week. ' : 'It opens this week if they\'re booked against each other. ',
      h('button', { type: 'button', class: 'link', id: 'fd-story-change', onclick: () => { picking = open ? null : f.key; redraw(open ? 'fd-story-change' : `fd-story-${story!.kind}`); } }, open ? 'Keep it' : 'Change it'), page.game!.premiseDesk?.set[f.key] ? [' ', h('button', { type: 'button', class: 'link', id: 'fd-story-none', onclick: () => choose(null) }, 'Take it off')] : null) : null,
    row ? h('p', { class: 'fd-small', id: 'fd-booked' }, bookedSaid(slots, cardsAt()), '.') : null,
    stray ? h('p', { class: 'fd-small bad', id: `feud-off-${a}-${b}` }, page.ic('flag', 12), ' This week\'s card goes against your storyline.') : null);
}

/** The road: a stop for each week they met, the heat under it, tonight's place, and the nights it could end. */
function road(f: Feud, names: Names): HTMLElement {
  const now = nowWeek(), blind = page.blind(), { a, b, weeks } = f, n = f.row?.weeks ?? 0, first = weeks[0], taken = n > 0 && f.start < page.game!.scenario.startWeek;
  const title = h('h3', { id: 'fd-road-title' }, n ? `${Cap(numberWords(n))} week${n === 1 ? '' : 's'} together` : 'Not a week yet');
  const box = (...kids: Child[]) => h('section', { class: 'fd-road', id: 'fd-road', 'aria-labelledby': 'fd-road-title' }, h('div', { class: 'fd-hd' }, title, h('i'), first ? h('span', {}, taken ? `Yours from ${monOf(first.week)}` : `${monOf(first.week)} to now`, h('span', { class: 'fd-tip' }, '. Press a face.')) : null), ...kids);
  if (!first) return box(h('p', { class: 'fd-cap' }, f.pending ? 'Their first week is still to come. Every week they meet will stand here.' : taken ? 'Their matches were before you took over. Every week they meet from here on will stand here.' : 'They haven\'t met since it began. Every week they do will stand here.'), quietLinks(f));
  const shows = Array.from({ length: Math.max(26, (f.date?.week ?? now) - now + 1) }, (_, i) => now + i).filter((w) => w <= page.horizon() && page.calendarWeek(w).isBigShowWeek);
  const heat = (v: number | null) => (v === null ? null : blind ? snapHeat(v) : v), stops = weeks.map((w) => ({ ...w, heat: heat(w.heat), from: heat(w.from) }));
  const date = f.date && f.date.week >= now ? { week: f.date.week, heat: blind ? heat(f.heat ?? 1)! : f.date.heat } : null;
  const plot = roadPlot({ weeks: stops, now, stale: f.stale, shows, date, today: heat(f.heat) }), at = weeks.find((w) => f.key === told?.key && w.week === told.week) ?? weeks.at(-1)!;
  const line = plot.points.map(([w, v], i) => `${i ? 'L' : 'M'}${plot.x(w)} ${plot.y(v)}`).join(' '), [lastWeek, lastHeat] = plot.points.at(-1)!, half = 50 / plot.span;
  const from = f.stale === null ? 100 : Math.max(0, plot.x(f.stale) - half), nowX = plot.x(now);
  const tell = (w: RoadWeek) => { told = { key: f.key, week: w.week }; redraw(`fd-week-${w.week}`); };
  const near = (e: MouseEvent) => {
    // The keyboard presses the face it's on; a finger gets the week it's nearest, however close they stand.
    const own = e.detail ? null : (e.target as HTMLElement).closest('button');
    if (own) { tell(weeks.find((w) => own.id === `fd-week-${w.week}`)!); return; }
    const box = (e.currentTarget as HTMLElement).getBoundingClientRect(), x = (100 * (e.clientX - box.left)) / box.width;
    tell(weeks.reduce((best, w) => (Math.abs(plot.x(w.week) - x) < Math.abs(plot.x(best.week) - x) ? w : best)));
  };
  const flag = ({ week: w, wide }: { week: number; wide: boolean }) => { const x = plot.x(w); return h('span', { class: `fd-flag${wide ? ' wide' : ''}${w === date?.week ? ' on' : ''}${x > 86 ? ' right' : x < 12 ? ' left' : ''}`, style: `left: ${x}%` }, w === now ? 'Saturday' : satOf(w)); };
  return box(
    h('div', { class: 'fd-plot', style: `--span: ${plot.span.toFixed(1)}`, onclick: near },
      from < 100 ? h('i', { class: 'fd-stale', style: `left: ${from}%` }, h('span', {}, 'Stale')) : null,
      Math.abs(nowX - from) > 9 || from > nowX ? h('i', { class: 'fd-now', style: `left: ${nowX}%` }, h('span', {}, 'Now')) : h('i', { class: 'fd-now', style: `left: ${nowX}%` }),
      plot.shows.map((w) => h('i', { class: `fd-show${w === date?.week ? ' on' : ''}`, style: `left: ${plot.x(w)}%` })),
      page.raw(`<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${plot.kept ? `<path d="${line} L${plot.x(lastWeek)} 100 L${plot.x(plot.points[0]![0])} 100 Z" class="fd-under"/>` : ''}${date && !blind ? `<path d="M${plot.x(lastWeek)} ${plot.y(lastHeat)} L${plot.x(date.week)} ${plot.y(date.heat)}" class="fd-maybe"/>` : ''}${plot.kept ? `<path d="${line}" class="fd-hot"/>` : ''}</svg>`, 'fd-line'),
      weeks.map((w, i) => h('button', { type: 'button', class: `fd-stop${w.big ? ' big' : ''}${w.winner ? '' : ' two'}`, id: `fd-week-${w.week}`, 'aria-pressed': String(w === at), style: `left: ${plot.x(w.week)}%; top: ${plot.y(stops[i]!.heat ?? plot.points.find(([x]) => x === w.week)![1])}%`,
        'aria-label': `${w.big ? satOf(w.week) : `Week of ${monOf(w.week)}`}, ${weekSaid(w, names.said)}` }, w.winner ? page.face(w.winner, 60) : [page.face(a, 48), page.face(b, 48)])),
      roadFlags(plot.shows, date?.week ?? null, plot.x).map(flag)),
    h('p', { class: 'fd-cap', id: 'fd-week-said' }, h('b', {}, at.big ? satOf(at.week) : `Week of ${monOf(at.week)}`), ` ${weekSaid(at, names.said)}. `,
      h('span', { class: 'fd-mute' }, `${starText(at.stars)}${at.big ? ` before ${at.attendance.toLocaleString('en-US')}` : at.nights > 1 ? ' on the last night' : ''}. `), at.id ? page.boutLink(at.week, at.id, 'fd-open-match', 'Open the match') : null),
    quietLinks(f));
}

/** What a feud can have done to it any week, said small: the one thing to do has the button. */
function quietLinks(f: Feud): HTMLElement | null {
  const { a, b, row, script: s, step } = f, link = (id: string, label: string, go: () => void) => h('button', { type: 'button', class: 'link', id, onclick: go }, label);
  if (!row || calledOn('drop', a, b)) return null;
  const taking = page.feudTake && pairKey(page.feudTake.a, page.feudTake.b) === f.key, prog = page.programNow(a, b);
  const out = [
    !s && !taking ? link(`feud-take-${a}-${b}`, `Take it over from ${bookerShort(page.bookerName())}`, () => { const pv = plannerView(); page.feudTake = { a, b, route: null, end: null }; redraw(`feud-route-${a}-${b}-${pv ? page.routePick(pv, a, b).route : 'escape'}`); }) : null,
    !s ? link(`pin-${a}-${b}`, 'Pin a plan', () => openPlan(page, [a, b])) : null,
    step.alt !== 'drop' && step.act !== 'drop' && (s || (feudRulesOn() && prog)) ? link(`feud-drop-${a}-${b}`, 'Drop it', () => dropFeud(a, b)) : null,
  ].filter(Boolean);
  return out.length ? h('p', { class: 'fd-quiet' }, out) : null;
}

/** His own storyline: how it goes and where it ends, changed here; or the form that takes a feud over. */
function planPart(f: Feud): HTMLElement | null {
  const { a, b, script: s } = f, pv = plannerView(), taking = page.feudTake && pairKey(page.feudTake.a, page.feudTake.b) === f.key ? page.feudTake : null;
  if (taking) {
    const was = () => { if (taking.premiseWas !== undefined) page.setPremise(a, b, taking.premiseWas); page.feudTake = null; redraw(`feud-take-${a}-${b}`); };
    return h('section', { class: 'fd-plan', 'aria-label': 'Take it over' }, feudChoices(taking, { id: `feud-take-go-${a}-${b}`, label: 'Take it over', go: () => takeFeud(taking), cancel: was, cancelId: `feud-take-cancel-${a}-${b}` }));
  }
  if (!s || !scriptActive(s) || calledOn('drop', a, b)) return null;
  const now = nowWeek(), ends = reachableEnds(a, b, s.start), lines = f.warning ? [] : foldLines({ script: s, week: now, ahead: 4, name: page.nameOf, end: s.end, wk: page.wkNo }), open = page.openDetails.has('fd-plan') || !!f.warning;
  const lead = s.route && pv ? routeLead(pv, a, b, s.route, page.routePick(pv, a, b)).lead : a;
  return h('details', { class: 'fd-plan', id: 'fd-plan', ...(open ? { open: true } : {}), ontoggle: (e: Event) => { if ((e.target as HTMLDetailsElement).open) page.openDetails.add('fd-plan'); else page.openDetails.delete('fd-plan'); } },
    h('summary', {}, 'Your storyline: ', h('b', {}, s.route ? page.routeLabel(s.route, lead) : 'laid out week by week'), `, to ${satOf(s.end)}`),
    h('div', { class: 'feud-choices stack' },
      lines.length ? h('p', { class: 'num fold-lines', id: `feud-lines-${a}-${b}` }, lines.join(' · ')) : null,
      f.row && !f.warning ? h('div', {}, h('span', { class: 'label' }, 'Change storyline'), routeButtons(a, b, s.route ?? null, s.end, (rt) => page.setRoute(s.id, rt))) : null,
      f.row || (f.warning && ends.length && !s.headliner) ? endSelect(`feud-end-${a}-${b}`, a, b, s.end, ends, (wk) => setFeudEnd(s, wk)) : null));
}

/** The feud in the middle of the page. */
function mainPart(f: Feud, names: Names, hot: boolean): HTMLElement {
  const { a, b } = f, moved = trend(f), corner = (id: string) => h('span', { class: 'fd-corner', 'data-id': id }, page.bustOf(id));
  return h('article', { class: 'fd-main', id: 'fd-main', 'aria-labelledby': 'fd-main-title' },
    h('div', { class: 'fd-duel' }, h('h3', { class: 'sr-only', id: 'fd-main-title', tabindex: -1 }, `${page.nameOf(a)} vs ${page.nameOf(b)}`), h('div', { class: 'fd-corners' }, corner(a), corner(b)), hot ? h('span', { class: 'fd-ribbon' }, 'Hottest') : null,
      h('div', { class: 'fd-middle' }, gauge(f, true), moved && h('p', { id: 'fd-trend' }, moved)), h('div', { class: 'fd-bill' }, h('span', {}, page.who(a)), h('span', {}, page.who(b)))),
    h('div', { class: 'fd-tell' }, storyPart(f, names), weekCard(f)), road(f, names), planPart(f));
}

/** Another feud, one press from the middle. */
const sideCard = (f: Feud, names: Names, moved = trend(f)): HTMLElement => h('button', { type: 'button', class: 'fd-side', id: `fd-card-${f.a}-${f.b}`, onclick: () => turnTo(f) },
  h('span', { class: 'fd-two', 'aria-hidden': 'true' }, page.bustOf(f.a), page.bustOf(f.b)), gauge(f, false),
  h('span', { class: 'fd-side-words' }, h('b', {}, Cap(`${names.said(f.a)} and ${names.said(f.b)}`)), h('span', { class: 'fd-mute' }, titleOf(f), moved && [' · ', moved]), h('strong', {}, f.step.head)));

const heatOf = (x: StartLead): number => plannerView()?.pairs.get(page.pairKeyOf(x.a, x.b))?.estHeat ?? 1;
/** The two worth starting next: the booker's ideas, then the best of the rest, never a pair with nothing between them. */
function leadsNext(): StartLead[] {
  const pv = plannerView();
  if (!pv || !startPairs()?.length) return [];
  const ranked = leadsNow(pv).filter((x) => x.fits && !x.cooling && x.sides[0] !== x.sides[1] && x.fit !== 'weak' && (x.heat >= NO_SPARK || heatOf(x) >= 1.05));
  const ideas = ranked.length ? bookerIdeas(ranked, 2) : [];
  return [...ideas, ...ranked.filter((x) => !ideas.includes(x))].slice(0, 2);
}
/** Why the booker would start them, from what's on file. */
function leadWhy(x: StartLead): string {
  const pv = plannerView(), heat = heatOf(x), blind = page.blind(), first = pv ? fbPair(pv, x.a, x.b).f : null;
  const warm = heat >= 1.05 ? (blind ? 'Already warm, and nobody has declared it.' : `Already at ${heat.toFixed(2)}, and nobody has declared it.`) : `${foeWhy(x)}.`;
  return blind || !first ? warm : `${warm} A first match around ${page.starRange(first)}.`;
}
/** The two the booker would start next; large when nobody is feuding. */
function whoNext(wide: boolean, names: Names): HTMLElement | null {
  const leads = leadsNext();
  if (!leads.length) return null;
  return h('section', { class: `fd-next${wide ? ' wide' : ''}`, 'aria-labelledby': 'fd-next-title' }, h('div', { class: 'fd-hd' }, h('h3', { id: 'fd-next-title' }, 'Who\'s next?'), h('i')),
    leads.map((x) => h('button', { type: 'button', class: 'fd-lead', id: `fd-start-${x.a}-${x.b}`, onclick: () => { page.feudStart = { form: { a: x.a, b: x.b, route: null, end: null }, who: x.a }; redraw('feud-start-title'); } },
      h('span', { class: wide ? 'fd-two' : 'nf-two', 'aria-hidden': 'true' }, wide ? [page.bustOf(x.a), page.bustOf(x.b)] : [page.face(x.a, 44), page.face(x.b, 44)]),
      h('span', { class: 'fd-lead-words' }, h('b', {}, Cap(`${names.said(x.a)} and ${names.said(x.b)}`)), h('span', {}, leadWhy(x))), h('em', {}, 'Start'))));
}

/** How the last ones were settled: the winner, the man he beat, and the night it was. */
function settledPart(names: Names): HTMLElement | null {
  const g = page.game!, ended = feudRulesOn() ? endedPairs(g.world.relationships, nowWeek()).filter((e) => e.reason === 'blowoff') : [];
  const cards = ended.flatMap((e) => {
    const all = roadOf(e.a, e.b, e.week - 15).filter((w) => w.week <= e.week), end = all.at(-1);
    if (!end || end.week !== e.week) return [];
    const top = end.winner ?? e.a, under = top === e.a ? e.b : e.a, id = `fd-settled-${e.a}-${e.b}`;
    return [h('li', {}, h('button', { type: 'button', id, onclick: () => page.openShow(e.week, id) },
      h('span', { class: 'fd-won', 'aria-hidden': 'true' }, page.bustOf(top), h('span', { class: `fd-lost${end.winner ? '' : ' even'}` }, page.face(under, 42))),
      h('span', { class: 'fd-side-words' }, h('b', {}, names.brief(top)), h('span', {}, settledSaid(end, straightBefore(all), e, names.said)), h('span', { class: 'fd-mute' }, `${satOf(e.week)} · ${starText(end.stars)}`))))];
  }).slice(0, 4);
  return cards.length ? h('section', { class: 'fd-done', id: 'fd-settled', 'aria-labelledby': 'fd-settled-title' }, h('div', { class: 'fd-hd' }, h('h3', { id: 'fd-settled-title' }, 'Settled'), h('i'), h('span', {}, `Press ${cards.length > 1 ? 'one' : 'it'} to open the night`)), h('ul', { class: 'plain' }, cards)) : null;
}

/** The line under the tab's name: how many are running, and when the next big show is. */
export function feudsLine(running: number, coming: number): string {
  const now = nowWeek(), next = bigFrom(now), night = next === null ? undefined : weekNights(page.calendarWeek(next)).find((n) => n.card === 'big'), town = night ? page.townAt(night.townIndex) : undefined;
  const count = running ? `${Cap(numberWords(running))} running${coming ? `, ${coming === 1 ? 'one more starting' : `${numberWords(coming)} more starting`}` : ''}. ` : coming ? `${coming === 1 ? 'One starts' : `${Cap(numberWords(coming))} start`} this week. ` : '';
  const show = next === null ? '' : `${page.calendarWeek(next).isTentpole ? Cap(page.classicShort()) : 'The next big show'} is ${next === now ? 'this Saturday' : satOf(next)}${town ? ` in ${town}` : ''}.`;
  return count + show;
}

/** The pictures: the feud in the middle, the others beside it, who's next, and what's settled. */
export function feudPictures(): Child[] {
  const { feuds, names } = feudsNow(), hot = hottestPair(), kept = held?.week === nowWeek() ? held.key : null;
  const main = [page.feudOpen, kept, hot].map((k) => feuds.find((f) => k !== null && f.key === k)).find(Boolean) ?? feuds[0];
  held = main ? { key: main.key, week: nowWeek() } : null;
  if (!main) return [whoNext(true, names), settledPart(names)];
  if (picking && picking !== main.key) picking = null;
  const others = feuds.filter((f) => f !== main);
  return [h('div', { class: 'fd-grid' }, mainPart(main, names, main.key === hot), h('aside', { class: `fd-rail${others.length > 2 ? ' tight' : ''}`, 'aria-label': 'The other feuds' }, others.map((f) => sideCard(f, names)), whoNext(false, names))), settledPart(names)];
}
