import { FINISH_WORDS, worded, Cap, countWord } from './formatters';
import { weekNights, positionLabel, boutForecast, bookerViewOf, heatPath, freshness, type HeatPathWeek, type BookerView, type OwnerRosterEntry, type WeekCards, PREMISE_TITLE, markStrength, type CrowdMark } from '@payoff/engine';
import { statusWords } from '../feud-table';
import { matchesShort } from '../repeat-words';
import { h, type Child } from '../dom';
import { type WeekReport } from '../report';
import { dateShort, nightDate, saturdayOf } from '../civil';
import { heatShown } from '../hub/model';
import { namesFor, type RosterMoves } from '../contracts';
import { latelyCause } from '../crowd-words';
import { turnedWorld } from '../turned-world';
import { type OwnerDraft } from './television-bids';
import { board, type FeudProgram } from './board-page';

/** Where a wrestler pair is booked this week, on the cards as they stand ("Loop main", "Sat semi"). */
export function weekCardsNow(): WeekCards | null {
  const g = board.game!;
  if (g.answers.cards) return g.answers.cards;
  if (g.draft?.key === 'cards') return g.draft.value as WeekCards;
  return board.step?.kind === 'decision' && board.step.decision.kind === 'cards' ? board.step.decision.proposal : null;
}
const SLOT_SHORT: Record<string, string> = { main: 'main', semi: 'semi', third: '3rd', fourth: '4th', fifth: '5th', opener: 'opener' };
export function slotsThisWeek(): Map<string, string[]> {
  const out = new Map<string, string[]>();
  const cards = weekCardsNow();
  for (const cd of [cards?.loop, cards?.big]) {
    if (!cd) continue;
    cd.matches.forEach((m, i) => {
      const where = `${cd.kind === 'loop' ? 'Loop' : 'Sat'} ${SLOT_SHORT[positionLabel(i, cd.matches.length)] ?? ''}`.trim();
      for (const w of m.wrestlers) out.set(w, [...(out.get(w) ?? []), where]);
      const k = board.pairKeyOf(m.wrestlers[0], m.wrestlers[1]);
      out.set(k, [...(out.get(k) ?? []), where]);
    });
  }
  return out;
}

/** A running feud as the boards show it (D125 E3): heat and its change, weeks built, status, freshness, last result, this week's slot. */
export interface FeudRow {
  a: string; b: string; key: string; weeks: number; heat: number | null; prev: number | null; status: 'hold' | 'now' | 'december' | 'late'; statusText: string; fresh: ReturnType<typeof freshness>;
  /** The last time they met: the week, the bout's ID (for its record, D181) and the result in words. */
  last: { stars: number | null; text: string; short: string; week: number; id?: string } | null; slot: string | null;
  /** The premise it's sold on (D178), as a line: its title and how the weeks have gone. */ premise: string | null;
  /** Its weeks to the Classic as the booker projects them, and its timing in one vocabulary (D181). */
  path: HeatPathWeek[]; timing: FeudTiming;
}
/**
 * A feud's timing (D181), worked out once for every place that says it. **Ready now**: old enough
 * (BLOWOFF_MIN_WEEKS completed weeks). **First eligible**: the next big show it can end at, booked every week from now.
 * December's two facts apart: **eligible by December** (old enough by the Classic) and **stale by December** (past
 * MAX_RUN by then). From the booker's projected path where there is one, so the board and the detail can't disagree.
 */
interface FeudTiming { eligible: boolean; next: number | null; december: boolean; staleDecember: boolean }
function feudTiming(program: NonNullable<FeudProgram>, path: readonly HeatPathWeek[], end: number): FeudTiming {
  const now = board.game!.world.week + 1, o = board.feudOutlook(program), toward = board.towardBlowoff(program);
  let next = path.find((p) => p.canEnd)?.week ?? null;
  if (next === null && !path.length) for (let wk = now; wk <= end; wk++) if (board.calendarWeek(wk).isBigShowWeek && toward + (wk - now) >= board.C.BLOWOFF_MIN_WEEKS) { next = wk; break; }
  const atEnd = path.find((p) => p.week === end);
  return { eligible: o.now, next, december: atEnd ? atEnd.canEnd : o.december, staleDecember: atEnd ? atEnd.canEnd && atEnd.staleIn : o.december && o.stale };
}
/** A payoff date as the desk says it: the big show's Saturday, "Oct. 25", "this Saturday, Oct. 25" in its own week. */
export const payoffDate = (wk: number) => `${wk === board.game!.world.week + 1 ? 'this Saturday, ' : ''}${dateShort(nightDate(wk, 'Sat'))}`;
export function feudRows(): { rows: FeudRow[]; heatWeek: number | null; ended: WeekReport['feudsEnded'] } {
  const w = board.game!.world;
  const week = w.week + 1;
  const desk = board.deskRoster();
  const onRoster = desk ? new Set(desk.entries.map((r) => r.id)) : new Set(w.promotion?.roster ?? []);
  const out = (id: string) => desk !== null && !desk.available.has(id);
  const pv = plannerView();
  const bv = pv ? { week: pv.calendar.week, view: pv } : null;
  const prevHeat = board.game!.reports.at(-1)?.forecast?.heat;
  const slots = slotsThisWeek();
  // A short run (the First Champion, Channel 6) lays its feuds out to its own last week, not to a Classic it never reaches.
  const end = board.feudEndWeek();
  const rows = w.relationships.filter((r) => r.program !== null && onRoster.has(r.a) && onRoster.has(r.b)).map((r): FeudRow => {
    const weeks = r.program!.weeks, key = board.pairKeyOf(r.a, r.b);
    const path = feudPath(r, week, end, pv), timing = feudTiming(r.program!, path, end);
    const away = [r.a, r.b].filter(out);
    const need = board.C.BLOWOFF_MIN_WEEKS - weeks;
    const built = `${weeks} completed week${weeks === 1 ? '' : 's'}`, short = need <= 0 ? matchesShort(board.matchesOwed(r.program)) : null;
    const status: FeudRow['status'] = away.length ? 'hold' : timing.eligible ? 'now' : timing.december ? 'december' : 'late';
    const statusText = away.length
      ? `On hold: ${away.map(board.nameOf).join(' and ')} can't work this week (${desk!.entries.find((x) => x.id === away[0])?.status ?? 'unavailable'})`
      : timing.eligible ? `Eligible for a payoff · ${built}`
      : short ? `${built} · ${short}`
      : timing.december ? `${built} · ${need > 0 ? `needs ${need} more week${need === 1 ? '' : 's'}` : 'needs one more week'}`
      : `Not eligible ${board.byEnd()} · needs ${board.C.BLOWOFF_MIN_WEEKS} completed weeks by then`;
    let last: FeudRow['last'] = null;
    const na = board.nameOf(r.a), nb = board.nameOf(r.b);
    outer: for (const rep of [...board.game!.reports].reverse()) for (const n of [...rep.nights].reverse()) for (const m of n.matches) if ((m.a === na && m.b === nb) || (m.a === nb && m.b === na)) {
      const wd = worded(m), who = m.winner ?? `${m.a} and ${m.b}`;
      last = { stars: m.critic, text: wd ? `${who} ${wd.long} (${board.weekLabel(rep.week, false)})` : `${m.winner ?? 'nobody'} won, ${FINISH_WORDS[m.finish] ?? m.finish} (${board.weekLabel(rep.week, false)})`, short: wd ? `${who} ${wd.short}` : `${m.winner ?? 'no winner'}, ${FINISH_WORDS[m.finish] ?? m.finish}`, week: rep.week, ...(m.id ? { id: m.id } : {}) };
      break outer;
    }
    const pm = r.program!.premise;
    const premise = pm ? `${PREMISE_TITLE[pm.kind]} · ${pm.routes} week${pm.routes === 1 ? '' : 's'} on its route${pm.stalls ? ` · stalled ${pm.stalls}` : ''}` : null;
    return { a: r.a, b: r.b, key, weeks, heat: bv?.view.pairs.get(key)?.estHeat ?? null, prev: prevHeat?.[key] ?? null, status, statusText, fresh: freshness(weeks, board.C), last, slot: slots.get(key)?.join(', ') ?? null, premise, path, timing };
  });
  rows.sort((x, y) => (y.heat ?? 0) - (x.heat ?? 0) || y.weeks - x.weeks);
  return { rows, heatWeek: bv ? board.calendarWeek(bv.week).weekOfYear : null, ended: board.game!.reports.at(-1)?.feudsEnded ?? [] };
}
/** The same dated status in the Feuds table and the picker. Holds and blocks take precedence. */
export function statusChip(status: FeudRow['status'] | 'blocked', next: number | null, title = ''): HTMLElement {
  const [text, cls] = statusWords(status, next, board.feudEndWeek(), (wk) => dateShort(saturdayOf(wk)), board.byEnd());
  const dated = next !== null && (status === 'now' || status === 'december');
  return h('span', { class: `fresh ${cls}${dated ? ' feud-next' : ''}`, title }, text);
}
/** December's second fact (D181), apart from eligibility: fresh or stale at the Classic, for a feud eligible by then. */
export const decemberWords = (r: FeudRow) => (r.status === 'hold' || board.calledOn('drop', r.a, r.b) || !r.timing.december ? null : r.timing.staleDecember ? [`Stale ${board.byEnd()}`, 'stale'] as const : [`Fresh ${board.atEnd()}`, 'ready'] as const);
/** A heat bar: estimated heat 1–3 across the bar, with last week's change. */
export function heatBar(r: FeudRow): HTMLElement {
  // The figure and the bar as every surface shows them (B2): the grade on Hard, its bar snapped to the grade's band.
  const shown = r.heat === null ? null : heatShown(r.heat, r.prev, board.blind());
  const d = r.heat !== null && r.prev !== null ? r.heat - r.prev : null;
  return h('span', { class: 'bar-cell' }, h('span', { class: 'bar heat', 'aria-hidden': 'true' }, h('span', { style: `width: ${shown?.pct ?? 0}%` })),
    h('span', { class: 'num' }, shown?.text ?? '—'),
    d === null ? null : board.blind() ? h('span', { class: d > 0.005 ? 'good' : d < -0.005 ? 'bad' : 'note' }, d > 0.005 ? ' ▲' : d < -0.005 ? ' ▼' : ' –') : h('span', { class: `num ${d > 0.005 ? 'good' : d < -0.005 ? 'bad' : 'note'}`, title: 'Change since last week (the booker\'s estimate)' }, d > 0.005 ? ` ▲${d.toFixed(2)}` : d < -0.005 ? ` ▼${Math.abs(d).toFixed(2)}` : ' –'));
}
/** A weeks-built bar, marked where a feud can end (BLOWOFF_MIN_WEEKS) and where it goes stale (MAX_RUN). */
export function builtBar(weeks: number): HTMLElement {
  const span = board.C.MAX_RUN + 4, at = (x: number) => `${Math.round((100 * Math.min(x, span)) / span)}%`;
  return h('span', { class: 'bar-cell' }, h('span', { class: 'bar built', 'aria-hidden': 'true' }, h('span', { style: `width: ${at(weeks)}` }), h('i', { class: 'mark', style: `left: ${at(board.C.BLOWOFF_MIN_WEEKS)}`, title: 'Eligible for a payoff from here' }), h('i', { class: 'mark stale', style: `left: ${at(board.C.MAX_RUN)}`, title: 'Goes stale past here' })),
    h('span', { class: 'num' }, `${weeks} wk`));
}

/** Who turns this week: waiting in the Office, or sent with its answer. Nobody who's being released (the Office drops it). */
export function turnsThisWeek(): readonly string[] {
  const g = board.game;
  if (!g) return [];
  const d = board.step?.kind === 'decision' && board.step.decision.kind === 'owner' ? board.step.decision : null;
  const o: (RosterMoves & { readonly turns?: readonly string[] }) | undefined = !d ? g.answers.owner : g.draft?.key === 'owner' && g.draft.week === g.world.week + 1 ? g.draft.value as OwnerDraft : d.proposal;
  return (o?.turns ?? []).filter((id) => !namesFor(o!, 'release').includes(id));
}
/**
 * The booker's read for planning (D130): this week's cards view when there is one, else rebuilt from the world with this
 * week's turns made (I488), so a feud is pitched on the sides they'll be on the night.
 */
export function plannerView(): BookerView | null {
  if (board.step?.kind === 'decision' && board.step.decision.kind === 'cards') return board.step.decision.view;
  return board.game ? bookerViewOf(turnedWorld(board.game.world, turnsThisWeek()), board.C) : null;
}

/** A feud's projected path from this week to the Lamplight Classic (D130), from the booker's current view. */
function feudPath(r: { a: string; b: string }, now: number, end: number, view: BookerView | null): HeatPathWeek[] {
  if (!view) return [];
  const f = boutForecast(view, { kind: 'loop', wrestlers: [r.a, r.b], label: positionLabel(4, 6), minutes: 15, matchCount: 6 }, board.C);
  const path = heatPath(view, r.a, r.b, view.calendar.week, end, f?.stars.mid ?? 2.25, board.C, (wk) => weekNights(board.calendarWeek(wk)).filter((n) => n.card === 'loop').length);
  return path.filter((p) => p.week >= now);
}
/** A wrestler as the Roster board shows him (D125 E4). */
export interface RosterRow { r: OwnerRosterEntry; name: string; feud: string | null; slot: string | null; pay: number | null; out: boolean }
export function crowdMark(id: string): CrowdMark | undefined {
  const world = board.game?.world;
  if (!world?.starPowerRules || !world.promotion?.roster.includes(id)) return;
  const mark = world.wrestlers[id]?.crowd?.mark;
  return markStrength(mark, world.week, board.C) ? mark : undefined;
}

export function powerCell(r: Pick<OwnerRosterEntry, 'id' | 'starPower'>): Child {
  const value = String(Math.round(r.starPower)), mark = crowdMark(r.id);
  return mark ? h('span', { class: 'power-cell' }, value, ' ', powerMark(mark.direction)) : value;
}

export function powerMark(direction: CrowdMark['direction']): HTMLElement {
  const hot = direction === 'hot', label = hot ? 'Hot with the crowd' : 'Cold with the crowd';
  return h('span', { class: `power-mark ${direction}`, role: 'img', 'aria-label': label, title: label }, hot ? '↑' : '↓');
}

export function lately(id: string): HTMLElement | null {
  const mark = crowdMark(id);
  if (!mark) return null;
  const { first, count, reason, opponent, direction } = mark;
  const cause = latelyCause(reason, first, board.game!.scenario.startWeek, opponent && board.nameOf(opponent));
  const nights = `${Cap(countWord(count))} ${direction === 'hot' ? 'big' : 'quiet'} night${count === 1 ? '' : 's'}`;
  const start = `${first === mark.week ? 'in' : 'since'} ${board.buildWeek(first)}`;
  return h('p', { id: 'card-lately', class: 'tf-lately' }, h('b', { class: 'tf-k' }, 'Lately'), ' ',
    `${nights} ${start}${cause ? (count === 1 ? ', after ' : ', starting with ') + cause : ''}.`);
}

export function rosterRows(): RosterRow[] | null {
  const desk = board.deskRoster();
  if (!desk) return null;
  const w = board.game!.world, here = new Set(desk.entries.map((r) => r.id));
  const feudOf = new Map<string, string>();
  for (const r of w.relationships) if (r.program && here.has(r.a) && here.has(r.b)) { feudOf.set(r.a, `vs ${board.nameOf(r.b)} (${r.program.weeks} wk)`); feudOf.set(r.b, `vs ${board.nameOf(r.a)} (${r.program.weeks} wk)`); }
  const slots = slotsThisWeek();
  const pay = board.lastOwnerView?.history.at(-1)?.pay ?? {};
  // A wrestler away after loser leaves town (D207) stays on the roster, out until the week he's back.
  const away = (board.lastOwnerView?.roster ?? []).filter((r) => r.status === 'away' && !here.has(r.id));
  return [...desk.entries, ...away].map((r) => ({ r, name: board.nameOf(r.id), feud: feudOf.get(r.id) ?? null, slot: slots.get(r.id)?.join(', ') ?? null, pay: pay[r.id] ?? null, out: !desk.available.has(r.id) }));
}
