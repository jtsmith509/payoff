import { type BoutForecast, type BoutIdea, type BoutPlan, type Card, type WinTransferInput, type FinishType, premisePaidOff, PREMISE_TITLE, bookingWarnings, type HeatForecast, MATCH_MINUTES_MIN, STIPULATION_RULES, matchTypeLift, MATCH_MINUTES_MAX, type StipulationKind } from '@payoff/engine';
import { askFor, finishOptions, pickFinish, pickFalls, drawMinutes, pickMinutes, stipOptions, pickStip } from '../finishes';
import { bookingBelt, titleOf, canBeTitleBout, carriesTitle } from '../title';
import { h } from '../dom';
import { premiseFor, optionMark, markWords, boutPremise } from '../premise';
import { spSigned, spNum, spNowAfter, spSides, spHead, SP_NOTE } from '../sp-numbers';
import { barWidths, plotScale, type PlotCol } from '../pictures';
import { signedFixed } from '../signed';
import { FINISH_WORDS, slotTitle } from './formatters';
import { FALL_WORDS } from '../official';
import { lengthLine, type LockWhy } from '../builder-copy';
import { whyNote } from './feuds';
import { finishLesson } from '../coaching';
import { VACANT_FINISH } from '../story-goals';
import { fitWords } from '../fit';
import type { markedAdvice } from '../ideas';
import type { Build } from './feud-actions';
import { board as page, type CardsDecision } from './board-page';
import { bookerShort } from '../hub/model';

type Pair = readonly [string, string];

/** The open slot, the booker's proposal and the builder's live edits. */
interface Slot {
  d: CardsDecision;
  base: Card;
  b: Build;
  which: 'loop' | 'big';
  s: BoutPlan;
  call: { ideas: readonly [BoutIdea, BoutIdea]; advice: ReturnType<typeof markedAdvice>; planned: boolean };
  ask(plan: BoutPlan): BoutPlan | null;
  live(): BoutPlan;
  set(plan: BoutPlan, options?: { clearMinutes?: boolean; note?: string }): void;
  pairHeat(blowoff: boolean, finish?: FinishType): HeatForecast | null;
  forecast(minutes: number, bout?: BoutPlan): BoutForecast | null;
  power(winner: string, change: WinTransferInput): { winner: number; loser: number };
  still(winner: string, finish: FinishType): HTMLElement;
  ideas: HTMLElement | null;
  lock: HTMLElement;
  previousFinish(pair: Pair): HTMLElement | null;
  shortName(id: string): string;
  lockWhy: LockWhy | null;
  note: string | null;
  warnings: Parameters<typeof bookingWarnings>[4];
  otherMin: number;
  room: number;
  narrow: number;
  finishHelp: (() => string) | undefined;
  boutCoach(why: LockWhy | null, effect?: string): HTMLElement | null;
  tvConsider(pair: Pair, finish: FinishType | undefined, bookers: FinishType | undefined, week: number): HTMLElement | null;
}

// Every length uses the same scale. Its booker's range is part of the button, so one press picks either.
function lengthBar(c: PlotCol & { over: boolean }, max: number): HTMLElement {
  const y = (v: number) => Math.max(0, Math.min(1, 1 - v / max)) * 48;
  const top = y(c.hi);
  const svg = `<svg viewBox="0 0 24 52" width="24" height="52"><g data-min="${c.min}" class="mp-col${c.over ? ' over' : ''}">`
    + '<rect class="mp-hit" width="24" height="52"/><rect class="mp-base" x="6" y="2" width="12" height="48"/>'
    + `<rect class="mp-range" x="6" y="${top + 2}" width="12" height="${Math.max(2, y(c.lo) - top)}"/>`
    + (c.mid !== null ? `<circle data-dot="" class="mp-dot" cx="12" cy="${y(c.mid) + 2}" r="3"/>` : '')
    + '</g></svg>';
  return h('span', { class: 'min-plot', 'aria-hidden': 'true' }, page.raw(svg, 'mp-svg'));
}

/** Winner, ending, kind and length on the call and in the builder (I479). */
export function boutSteps(slot: Slot, minutesBox: HTMLElement): Array<HTMLElement | null> {
  const { d, base, b, which, s, call, ask, live, set, pairHeat, forecast, power, previousFinish, shortName,
    lockWhy, note, warnings, otherMin, room, narrow, boutCoach, tvConsider } = slot;
  const { C, bookerName, pairKeyOf, level, blind, starRange, pairFit, nameOf: name } = page;
  const pair = s.wrestlers!;
  const rules = page.game!.world.finishes;
  // The booker's call on each step, asked with the owner's choices before it (BACKLOG 77): the winner and finish against
  // the bare pairing; the stipulation against the owner's winner and finish; the length against those and his stipulation.
  const minCall = ask(askFor('minutes', s));
  // On the call (BACKLOG 78) the marks are his proposed main event's winner and finish, or the player's own plan.
  const callMain = b.call ? base.matches.at(-1) : undefined;
  const { planned, advice, ideas: [recIdea] } = call;
  // The call keeps the title mark on the proposed card. A fresh build gives the vacant belt to its
  // highest eligible pairing (withTitleMatch). Leave it open while any higher slot is still unknown.
  const belt = bookingBelt(titleOf(page.game!.world), d.view);
  const eligible = (wrestlers: typeof pair) => canBeTitleBout(belt, base.kind, { wrestlers });
  const vacant = belt?.holder === null && (b.call
    ? !!callMain && carriesTitle(callMain, belt)
    : eligible(pair) && b.slots.slice(0, b.active).every((slot) => slot?.wrestlers && !eligible(slot.wrestlers)));
  const markText = !b.call ? 'booker\'s call' : planned ? 'your plan' : `${bookerName()}'s call`;
  const { winner: markWinner, finish: markFinish } = advice;
  // His stipulation, kept from his card (the guided main event, the mobile playtest High 02), is marked his while the
  // owner's winner and finish are his or not yet chosen; asked afresh for the bare pairing he could say none. A
  // stipulation left open is asked of him as the fill will ask it.
  const his = base.matches.find((x) => pairKeyOf(x.wrestlers[0], x.wrestlers[1]) === pairKeyOf(pair[0], pair[1]));
  const stipCall = his && s.stip !== undefined && (s.stip ?? null) === (his.stip ?? null)
    && (!s.plannedWinner || s.plannedWinner === his.plannedWinner) && (!s.finish || s.finish === his.finish)
    ? { stip: his.stip ?? null } : ask(askFor('stip', s));
  const sp = new Map(d.view.roster.map((r) => [r.id, r.starPower] as const));
  // What a win moves: the engine's own sum (falls sweep, premise payoff), each night the bout runs this week. The
  // signature move's lift at a blowoff depends on the town's recognition on the night, so it can't show here.
  const fopts = finishOptions(s, rules);
  const swing = (winner: string, finish: FinishType) => power(winner, {
    sWinner: sp.get(winner) ?? 0, sLoser: sp.get(pair[0] === winner ? pair[1] : pair[0]) ?? 0, finish, kind: base.kind,
    falls: fopts.find((o) => o.finish === finish)?.falls, blowoff: s.blowoff === true,
    paidOff: s.blowoff === true && !!prem && premisePaidOff(prem.premise, { winner, finish, blowoff: true }),
  });
  const easy = level() === 'easy';
  // A closed option keeps its reason in its own words, and points at them (audit pass 2).
  const opt = (id: string, on: boolean, booker: boolean, label: string, detail: string | null, pick: () => void, enabled = true, body?: HTMLElement) =>
    h('button', { class: `step-opt${on ? ' on' : ''}`, id, 'aria-pressed': String(on), disabled: !enabled, onclick: pick, ...(enabled ? { title: detail ? `${label}: ${detail}` : undefined } : { 'aria-describedby': `${id}-why` }) },
      h('span', { class: 'so-top' }, h('b', {}, label), booker ? h('span', { class: 'badge booker-call' }, id.startsWith('winner-') ? markText : 'booker\'s call') : null),
      body ?? h('span', { class: 'note so-detail', ...(enabled ? {} : { id: `${id}-why` }) }, detail ?? ''));
  /** What opens a closed stipulation or finish (audit pass 2): the words and the step they link to. */
  const unlock = (off: string, of: 'stip' | 'finish'): [string, string] | null =>
    /blowoff only/.test(off) ? ['End the feud tonight to open the blowoff stipulations', b.call ? 'call-end' : 'feud-call']
      : /needs \d+ minutes/.test(off) ? ['A longer bout opens the longer stipulations', 'step-minutes']
      : of === 'stip' && /a blowoff needs a winner/.test(off) ? ['A winner opens loser leaves town', 'step-finish']
      : of === 'finish' && /a blowoff needs a winner/.test(off) ? ['Keep the feud going to allow a draw', b.call ? 'call-keep' : 'feud-call']
      : /disqualification|leaves town needs a winner/.test(off) ? ['Change the stipulation to open the others', 'step-stip'] : null;
  const step = (n: number, id: string, title: string, open: boolean, waiting: string, body: Array<HTMLElement | null>, why: string | null) =>
    h('fieldset', { class: `bout-step${open ? '' : ' waiting'}`, id }, h('legend', {}, h('span', { class: 'step-n' }, String(n)), title),
      open ? h('div', { class: 'step-options', style: `--cols: ${body.filter(Boolean).length}` }, body) : h('p', { class: 'note' }, waiting),
      open && blind() && why ? h('p', { class: 'note booker-why' }, why) : null);
  // A premise feud's bout (D178): each winner and finish marked on the premise's route or stalling it, by level
  // (Easy the heat effect, Normal in words); Hard gets the booker's line naming the route instead.
  const prem = page.game!.world.premises ? premiseFor(d.view, d.proposal, pair[0], pair[1]) : null;
  const premSeg = (base.segments ?? []).some((x) => x.targetId !== undefined && pairKeyOf(x.wrestlerId, x.targetId) === pairKeyOf(pair[0], pair[1]));
  const premMark = (winner: string | undefined, finish: FinishType | undefined): HTMLElement | null => {
    if (!prem || blind() || !winner || !finish) return null;
    const m = optionMark(prem.premise, winner, finish, s.blowoff === true, premSeg);
    return h('span', { class: `premise-mark ${m}` }, markWords(m, PREMISE_TITLE[prem.premise.kind], level() === 'easy'));
  };
  const billing = prem ? `Sold as ${PREMISE_TITLE[prem.premise.kind]}. ` : '';
  const premLine = prem ? boutPremise(prem.premise, pair[0], pair[1], name, !!s.blowoff) : null;
  // 1. Winner: the star power the win moves this week (at the finish chosen, or a clean one).
  const draw = s.finish === 'draw';
  const winnerOpts = pair.map((w) => {
    const loser = pair[0] === w ? pair[1] : pair[0];
    const t = swing(w, s.finish ?? 'clean').winner;
    const risk = bookingWarnings(d.view, base.kind, b.slots.map((y, k) => (k === b.active ? { ...s, plannedWinner: w, finish: s.finish ?? 'clean' } : y ?? {})), C, warnings).find((x) => x.index === b.active && x.kind === 'refusal-risk');
    const detail = blind() ? (risk ? `${name(loser)} may refuse to lose` : null)
      : page.game!.world.starPowerRules ? `Expected Drawing Power change this week ${spSigned(t, easy)}${risk ? `. ${name(loser)} may refuse to lose` : ''}`
      : `${t >= 0.05 ? `takes about ${spNum(t, easy)} Drawing Power from ${name(loser)} this week${s.finish ? '' : ' (clean)'}` : 'moves little Drawing Power'}${risk ? `; ${name(loser)} may refuse to lose` : ''}`;
    const mark = premMark(w, s.finish ?? 'clean');
    // Their star power now and after the win (the finish chosen, or a clean one); none on Hard. It is the card's one
    // star power line (the owner, 2026-12-14: the call fits a 360-px phone); the sentence stays in the tooltip, and a
    // refusal risk still shows.
    const on = !draw && s.plannedWinner === w;
    const down = !draw && !!s.plannedWinner && !on;
    const change = down ? swing(loser, s.finish ?? 'clean').loser : t;
    const now = sp.get(w) ?? 0;
    const powerLine = down ? `Drawing Power ${spNum(now, easy)} → ${spNum(now + change, easy)}` : spNowAfter(now, change, s.finish ?? 'clean', easy);
    const profile = page.profileOf(w);
    const bio = [d.view.roster.find(r => r.id === w)?.alignment === 'heel' ? 'Heel' : 'Face', page.styleShort(w), profile?.billedFrom].filter(Boolean).join(' · ');
    const file = page.who(w);
    file.setAttribute('aria-label', `Talent File for ${name(w)}`);
    file.title = `Open ${name(w)}’s Talent File`;
    file.replaceChildren(page.face(w, 36), h('span', { class: 'visually-hidden' }, name(w)));
    const pick = () => {
      page.focusAfter = s.finish && !draw ? `winner-${w}` : `finish-${markFinish && markFinish !== 'draw' ? markFinish : 'clean'}`;
      const next = { ...live(), plannedWinner: w };
      if (draw) { delete next.finish; delete next.falls; }
      set(next);
    };
    const button = opt(`winner-${w}`, on, markWinner === w, name(w), detail, pick, true,
      h('span', { class: 'winner-caption' },
        h('span', { class: 'winner-bio' }, bio),
        !blind() ? h('span', { class: 'note so-sp' }, powerLine) : null,
        risk ? h('span', { class: 'note so-risk' }, `${name(loser)} may refuse to lose`) : null, mark));
    button.prepend(h('span', { class: `winner-photo${down ? ' down' : ''}`, 'aria-hidden': 'true' }, page.bustOf(w)));
    if (on) button.append(h('span', { class: 'wins', 'aria-hidden': 'true' }, 'Wins'));
    return h('div', { class: 'fo-side pick-side' }, button, file);
  });
  // The Finish table's Star Power numbers are the booker's winner's until the owner picks one (spec 2026-12-13).
  const spWin = s.plannedWinner ?? markWinner ?? recIdea.winner, spLoser = pair[0] === spWin ? pair[1] : pair[0];
  const winWhy = [advice.winWhy, premLine && billing + premLine].filter(Boolean).join(' ');
  const rec0 = forecast(20)?.recommended ?? 12;
  // 2. Finish: the same labelled lines on every option, in the same places (D159): the heat it leaves, the star power
  // it moves, and the crowd's view; Hard in words. Options within 0.05 of each other's heat say so.
  // Under the finishes rules (D207) the table gains a time-limit draw, a falls bout's rows carry its score, and a
  // finish the stipulation turns away is closed with the reason.
  const FINS = fopts.map((o) => o.finish);
  const heats = new Map(FINS.map((f) => [f, blind() ? null : pairHeat(s.blowoff === true, f)] as const));
  const CROWD: Record<string, string> = { clean: 'doesn\'t mind', dirty: 'minds a little', dq: 'minds more', draw: 'wants the rematch' };
  // The Star Power bar (spec §5): the winner's gain at each finish (the booker's winner until one is picked); one
  // scale over the table; the numbers stay beside it. Hard has no Star Power column, so no bar.
  const changes = fopts.map(({ finish }) => swing(spWin, finish));
  const spW = barWidths(changes.map(x => Math.max(0, x.winner)));
  const finishOpts = fopts.map(({ finish: f, falls, enabled, why: off }, fi) => {
    const hf = heats.get(f) ?? null;
    const spSide = spSides(shortName(spWin), shortName(spLoser), changes[fi]!.winner, easy, changes[fi]!.loser);
    const d0 = hf && !hf.ends ? hf.after - hf.now : 0;
    const heat = !hf ? '—' : hf.ends ? 'ends the feud' : `${hf.after.toFixed(2)} (${signedFixed(d0, 2)})`;
    const rows: Array<[string, string]> = blind()
      ? [['Feud', f === 'clean' ? 'settles it' : f === 'draw' ? 'keeps them even' : 'leaves it unresolved'], ['Crowd', CROWD[f]!]]
      : [['Heat', heat], ['Drawing Power', spSide.join(', ')], ['Crowd', CROWD[f]!]];
    const detail = rows.map(([k, v]) => `${k} ${v}`).join(' · ');
    const label = f === 'draw' ? 'Time-limit draw' : FINISH_WORDS[f]!;
    // Keep the labels with the picture so the same information is available without its files.
    return h('button', { class: `step-opt ft-row${s.finish === f ? ' on' : ''}`, id: `finish-${f}`, 'aria-pressed': String(s.finish === f), disabled: !enabled, ...(enabled ? { title: `${label}: ${detail}` } : { 'aria-describedby': `finish-${f}-why` }),
      onclick: () => {
        const next = pickFinish(live(), f);
        page.focusAfter = f === 'draw' ? `minutes-${next.minutes}` : Number.isInteger(s.minutes) ? `finish-${f}` : `minutes-${ask(askFor('minutes', next))?.minutes ?? rec0}`;
        set(next);
      } },
      slot.still(spWin, f),
      h('span', { class: 'so-top ft-name' }, h('b', {}, ({ clean: 'Clean win', dirty: 'Dirty win', dq: 'Disqualification', draw: 'Time-limit draw' })[f]), falls ? h('span', { class: 'note ft-falls num' }, ` ${FALL_WORDS[falls]}`) : null,
        markFinish === f ? h('span', { class: 'badge booker-call' }, markText) : null,
        s.finish === f ? h('span', { class: 'ft-picked', 'aria-hidden': 'true' }, '✓ Selected') : null,
        off ? h('span', { class: 'note ft-off', id: `finish-${f}-why` }, off) : null),
      rows.map(([k, v]) => h('span', { class: 'ft-cell' }, h('span', { class: 'so-k sr' }, `${k} `),
        k === 'Drawing Power' ? h('span', { class: 'sp-bar', 'aria-hidden': 'true', 'data-w': spW[fi]!.toFixed(3), style: `--w: ${spW[fi]!.toFixed(3)}` }) : null,
        k === 'Drawing Power'
          ? h('span', { class: 'so-v num' }, h('span', { class: 'sp-side' }, spSide[0]), h('span', { class: 'sr' }, ', '), h('span', { class: 'sp-side' }, spSide[1]))
          : h('span', { class: 'so-v num' }, v))),
      premMark(spWin, f));
  });
  // A falls bout won: 2–1, or 2–0 in straight falls (a sweep moves more Star Power and rates a little lower).
  const fallsPick = rules && s.stip === 'falls' && s.finish && s.finish !== 'draw'
    ? h('div', { class: 'row falls-score', id: 'falls-score', role: 'group', 'aria-label': 'The falls' }, h('span', { class: 'note' }, 'The falls: '),
      (['2-1', '2-0'] as const).map((x) => h('button', { class: `chip${(s.falls ?? '2-1') === x ? ' on' : ''}`, id: `falls-${x}`, 'aria-pressed': String((s.falls ?? '2-1') === x), onclick: () => { page.focusAfter = `falls-${x}`; set(pickFalls(live(), x)); } }, FALL_WORDS[x])))
    : null;
  // One line under the table when finishes leave about the same heat (within 0.05), instead of a note on each.
  const level0 = FINS.map((f) => heats.get(f)).filter((x): x is HeatForecast => !!x && !x.ends);
  const sameHeat = level0.length === FINS.length && Math.max(...level0.map((x) => x.after)) - Math.min(...level0.map((x) => x.after)) < 0.05;
  const pairs = sameHeat ? [] : FINS.flatMap((f, i) => FINS.slice(i + 1).filter((g) => { const p = heats.get(f), q = heats.get(g); return !!p && !!q && !p.ends && !q.ends && Math.abs(p.after - q.after) < 0.05; }).map((g) => [f, g] as const));
  const tieNote = sameHeat ? 'The finishes have similar heat. Compare Drawing Power and the crowd’s reaction.' : pairs.length ? `${pairs.map(([f, g]) => `${FINISH_WORDS[f]} and ${FINISH_WORDS[g]}`).join('; ')} leave about the same heat.` : null;
  const finishTable = h('div', { class: 'finish-table', role: 'group', 'aria-label': 'Finishes compared', style: `--ft-cols: ${blind() ? 2 : 3}` },
    h('div', { class: 'ft-head', 'aria-hidden': 'true' }, h('span', {}, 'Finish'), (blind() ? ['Feud', 'Crowd'] : ['Heat', spHead(shortName(spWin)), 'Crowd']).map((k) => h('span', {}, k))),
    h('div', { class: 'finish-cards', style: `--shots: ${finishOpts.length}` }, finishOpts),
    tieNote ? h('p', { class: 'note ft-tie', id: 'finish-tie' }, tieNote) : null, fallsPick,
    !blind() ? h('p', { class: 'note ft-sp-note', id: 'finish-sp-note' }, page.game!.world.starPowerRules ? 'Drawing Power estimates include the expected crowd reaction for each night.' : SP_NOTE) : null);
  const finWhy = advice.finWhy;
  const chosen = s.finish ?? markFinish ?? recIdea.finish;
  const heat = heats.get(chosen);
  const rating = !blind() ? forecast(s.minutes && Number.isInteger(s.minutes) && s.minutes >= 1 && s.minutes <= 60 ? s.minutes : rec0, s) : null;
  const plan = !s.finish || !s.plannedWinner && !draw ? !s.plannedWinner ? 'Pick a winner or a draw.' : 'Pick an ending.'
    : draw ? `${shortName(pair[0])} and ${shortName(pair[1])} draw.`
    : `${shortName(spWin)} beats ${shortName(spLoser)}${s.finish === 'dq' ? ' by disqualification' : s.finish === 'dirty' ? ' with a dirty win' : ' clean'}.`;
  const centre = h('div', { class: 'pick-vs' },
    h('span', { class: 'pick-bill' }, slotTitle(b.active, b.slots.length)),
    h('strong', { class: 'pick-versus' }, 'VS'),
    rating ? h('span', { class: 'pick-stars num' }, starRange(rating), h('small', {}, 'Expected rating')) : null,
    heat ? h('span', { class: 'pick-heat num' }, heat.ends ? 'Ends the feud' : `Heat ${heat.now.toFixed(2)} → ${heat.after.toFixed(2)}`,
      !heat.ends ? h('span', { class: 'heat-gauge', style: `--before: ${heat.now / 3 * 100}%; --after: ${heat.after / 3 * 100}%` }) : null) : null,
    h('p', { class: 'picked-plan' }, plan, h('span', { id: 'picked-time' }, Number.isInteger(s.minutes) ? ` ${s.minutes} min.` : '')),
    slot.lock);
  const winnerStep = h('fieldset', { class: `bout-step pick-winner${draw ? ' waiting' : ''}`, id: 'step-winner' },
    h('legend', {}, h('span', { class: 'step-n' }, '1'), 'Who wins?'),
    draw ? h('p', { class: 'note' }, 'None: a draw goes to the time limit with both still standing.') : null,
    h('header', { class: `versus face-off pick-faces step-options${b.call ? ' call-head' : ''}` }, winnerOpts, centre),
    blind() && winWhy ? h('p', { class: 'note booker-why' }, winWhy) : null);
  // 4. Minutes: lengths around the booker's, each with its projected rating.
  // A stipulation's floor (two out of three falls: 20) holds for the lengths offered and the ideal, whether the owner
  // chose it or it's the booker's call (the 0.64.0 review: an "ideal" 15 minutes beside his falls); his call is the one
  // he'd make with the owner's finish (BACKLOG 77), and a falls call is forecast as the paced match it would be.
  const stipIn = s.stip !== undefined ? s.stip : minCall?.stip ?? null;
  const asBooked = { ...s, stip: stipIn };
  const f0 = forecast(20, asBooked);
  const rec = f0?.recommended ?? 12, stamina = Math.floor(f0?.stamina ?? rec);
  // His own call has a tile of its own when it isn't one of the steps around the ideal (the desk review).
  // A draw runs to a time limit (D207): only the card's limits are offered.
  const floorMin = Math.max(MATCH_MINUTES_MIN, stipIn ? STIPULATION_RULES[stipIn].minMinutes : 0);
  const ideal = Math.min(MATCH_MINUTES_MAX, Math.max(rec, floorMin));
  const lengths = s.finish === 'draw' ? drawMinutes(base.kind)
    : [...new Set([...(ideal > rec ? [ideal, ideal + 3, ideal + 6, ideal + 10] : [rec - 6, rec - 3, rec, rec + 3]), stamina + 3, ...(minCall?.minutes ? [minCall.minutes] : [])].map((x) => Math.max(floorMin, Math.min(MATCH_MINUTES_MAX, x))))].sort((x, y) => x - y);
  const fcs = new Map(lengths.map((m) => [m, forecast(m, asBooked)] as const));
  const minOpts = lengths.map((m) => {
    const f = fcs.get(m) ?? null;
    const mark = m === ideal ? 'ideal' : f?.length === 'long' ? 'tired' : f?.length === 'short' ? 'rushed' : null;
    const detail = [blind() || !f ? null : starRange(f), mark].filter(Boolean).join(' · ') || null;
    return opt(`minutes-${m}`, s.minutes === m, minCall?.minutes === m, `${m} min`, detail, () => { const r = pickMinutes(live(), m); set(r.slot, { clearMinutes: true, note: r.note }); });
  });
  if (!blind()) {
    const cols: PlotCol[] = lengths.flatMap(min => {
      const f = fcs.get(min);
      if (!f) return [];
      const { low, mid, high } = f.stars;
      return [{ min, lo: easy ? mid - (mid - low) * narrow : low, hi: easy ? mid + (high - mid) * narrow : high, mid: easy ? mid : null }];
    });
    const scale = plotScale(cols, m => otherMin + m > room);
    for (const c of scale.cols) minOpts[lengths.indexOf(c.min)]?.prepend(lengthBar(c, scale.yMax));
  }
  const minWhy = s.finish === 'draw' ? `A draw goes to the time limit: ${drawMinutes(base.kind).join(', ')} minutes on this card.`
    : floorMin > rec && stipIn ? `${STIPULATION_RULES[stipIn].name} needs ${floorMin} minutes or more; this pair would go about ${rec} in a single fall and tire after about ${stamina}.`
    : lengthLine(rec, stamina);
  // 3. The Stipulation step keeps the booker's pick in the summary when folded.
  const sopts = stipOptions(base.kind, s, rules);
  const stipName = (k: StipulationKind | null | undefined) => (k ? STIPULATION_RULES[k].name : 'None');
  const fresh = (k: StipulationKind) => d.view.stipFresh?.[k] ?? 1;
  // What a type adds to the night's whole house, on the card as it stands (I501): it used to print the lift to its own match.
  const deep = b.slots.length > 1 ? b.slots.length : base.matches.length;
  const standing: Card = { ...base, matches: Array.from({ length: deep }, (_, i) => {
    const m = base.matches[base.matches.length - deep + i] ?? base.matches[0]!, x = b.slots[deep - 1 - i];
    if (!x?.wrestlers) return m;
    const { stip: his, ...bare } = m, stip = x.stip === undefined ? his : x.stip ?? undefined;
    return { ...bare, wrestlers: x.wrestlers, ...(stip ? { stip } : {}) };
  }) };
  const house = (k: StipulationKind) => matchTypeLift(d.view, standing, deep - 1 - b.active, k, C);
  const stipDetail = (k: StipulationKind | null): string | null => {
    if (k === null) return blind() ? null : 'a straight match';
    const r = STIPULATION_RULES[k];
    if (blind()) return k === 'falls' ? 'a longer, paced match' : k === 'llt' ? 'the loser is gone for months' : 'a wilder fight; more risk of injury';
    const f = k === 'falls' && rules ? 1 : fresh(k), pct = (x: number) => `${Math.round(100 * x)}%`;
    const pays = [r.stars > 1 ? `stars +${pct((r.stars - 1) * f)}` : null, house(k) >= 0.005 ? `house +${pct(house(k))}` : null].filter(Boolean).join(', ');
    const costs = [r.injury > 1 ? 'more injuries' : null, k === 'llt' ? 'the loser leaves for 12 weeks' : r.reset > 1 ? 'spends more of the feud' : null, r.minMinutes > 1 ? `${r.minMinutes} min or more` : null, fresh(k) < 1 && !(k === 'falls' && base.kind === 'loop') ? 'ran recently' : null].filter(Boolean).join(', ');
    return [pays, costs].filter(Boolean).join('; ');
  };
  // A stipulation the loop card never takes isn't offered there (audit pass 2).
  const stipOpts = sopts.filter((o) => !(base.kind === 'loop' && o.kind !== null && o.kind !== 'falls')).map(({ kind: k, enabled, why: off }) =>
    opt(`stip-${k ?? 'none'}`, (s.stip ?? null) === k && s.stip !== undefined, (stipCall?.stip ?? null) === k, stipName(k), off ?? stipDetail(k),
      () => { const r = pickStip(live(), k); page.focusAfter = `stip-${k ?? 'none'}`; set(r.slot, { note: r.note }); }, enabled));
  const stipStep = sopts.length ? h('details', { class: 'bout-step stip-step', id: 'step-stip', open: true },
    h('summary', {}, h('span', { class: 'step-n' }, '3'), 'What kind? ', h('span', { class: 'note' }, s.stip !== undefined ? `· ${stipName(s.stip)}` : `· the booker's call: ${stipName(stipCall?.stip)}`)),
    h('div', { class: 'step-options', style: `--cols: ${stipOpts.length}` }, stipOpts),
    ((u) => (u ? whyNote('step-stip', u[0], u[1]) : null))(sopts.map((o) => (o.enabled || !o.why || (base.kind === 'loop' && o.kind !== 'falls') ? null : unlock(o.why, 'stip'))).find(Boolean) ?? null)) : null;
  if (page.game!.guide && b.active === 0) {
    slot.finishHelp = () => finishLesson(s.finish, level(), {
      walk: !!page.game!.world.starPowerRules,
      winner: s.plannedWinner ? name(s.plannedWinner) : undefined,
      gain: easy && s.plannedWinner && s.finish && s.finish !== 'draw' ? swing(s.plannedWinner, s.finish).winner : undefined,
      canDraw: fopts.some(o => o.finish === 'draw' && o.enabled),
      heat: s.finish && !blind() ? pairHeat(s.blowoff === true, s.finish) : null,
    });
  }
  return [
    // Direct controls (D146): all three always open, any order; the chosen option stays pressed in place.
    prem && !blind() ? h('p', { class: 'note premise-bout', id: 'premise-bout' }, h('b', {}, billing), premLine) : null,
    boutCoach(lockWhy, slot.finishHelp?.()),
    winnerStep, slot.ideas,
    h('fieldset', { class: 'bout-step', id: 'step-finish', ...(vacant ? { 'aria-describedby': 'vacant-finish' } : {}) }, h('legend', {}, h('span', { class: 'step-n' }, '2'), 'How does it end?'),
      vacant ? h('p', { class: 'note', id: 'vacant-finish' }, VACANT_FINISH) : null,
      previousFinish(pair),
      finishTable, ((u) => (u ? whyNote('step-finish', u[0], u[1]) : null))(fopts.map((o) => (o.enabled || !o.why ? null : unlock(o.why, 'finish'))).find(Boolean) ?? null),
      blind() && finWhy ? h('p', { class: 'note booker-why' },
        b.call ? h('b', {}, planned ? 'Your plan. ' : bookerShort(bookerName()) + '’s call. ') : null, h('span', {}, finWhy)) : null,
      ((f) => (f ? h('p', { class: 'note', id: 'fit-finish' }, `${fitWords(f, name)}, whichever finish you choose, if they both work it together.`) : null))(pairFit(d.view, pair))),
    note ? h('p', { class: 'note pick-note', id: 'pick-note', role: 'status' }, note) : null,
    stipStep,
    step(stipStep ? 4 : 3, 'step-minutes', 'How long?', true, '', [...minOpts, h('label', { class: 'step-other' }, h('span', { class: 'note' }, 'Other'), minutesBox)], minWhy),
    which === 'loop' ? tvConsider(pair, s.finish, markFinish ?? recIdea.finish, d.view.calendar.week) : null,
  ];
}
