import { shownAllowance, roomToHire } from '../allowance-copy';
import { namesFor, type PayMoves, type RosterMoves, type MoveKind, batch, sampleWeek, choices, rosterImpact, samePicks, changePick } from '../contracts';
import { h, type Child } from '../dom';
import { reasonLine, partedIn, leavingLine } from '../free-agents';
import { capNow, comingFree, rosterCap } from '../points-cap';
import { talentHelp } from '../help-copy';
import { TALENT_SORT_DEFAULTS } from '../list-sort';
import { contractDue } from '../marks';
import { moveName } from '../moves';
import { officeTalentAdvice } from '../office-draft';
import { checkFor } from '../paper';
import { potentialSortKey, potentialText } from '../potential';
import { officeReading, closingReading } from '../roster-history';
import { reviewAverages, profilePanel } from '../roster-profile';
import { type TalentView, rememberedView, TALENT_VIEW_KEY, TALENT_VIEWS, FREE_VIEW_COLUMNS, VIEW_COLUMNS, viewForFilters, rosterTotals, talentPlace } from '../talent-views';
import { titleOf } from '../title';
import { raiseRange, RAISE_HELP, fixLine, raiseCostLine } from '../underpay-copy';
import { raiseSaid, withoutRelease } from '../raise-desk';
import { weekCardsNow, rosterRows, powerCell, type RosterRow, crowdMark } from './board-rows';
import { signedDollars } from '../week-money';
import { whyPair, whyNote, startPairs } from './feuds';
import { listNames, slotTitle, pointsText, dollars, grade, Cap, cellText } from './formatters';
import { freeAgents } from './free-agents';
import { phoneNow, type SimCol, simTable } from './table';
import { type OwnerDraft } from './television-bids';
import { type OwnerView, nextSaturdayPrice, type Cents, type OwnerRosterEntry, capFloor, chargeFor, DRAFT, canTurn } from '@payoff/engine';
import { board as page } from './board-page';
import { capStrip, capWay } from './cap-strip';
import { bookingColumns, coloredGrade, gradeKey, gradeWords, rosterOverview } from './roster-overview';
import { stillAsked } from './office-asks';

/** Talent's view (audit pass 3): which columns the table shows, remembered across visits where the browser allows. */
let talentView: TalentView | null = null;
const talentViewNow = (): TalentView => (talentView ??= rememberedView(() => localStorage.getItem(TALENT_VIEW_KEY)));
function setTalentView(v: TalentView, focus = false): void {
  talentView = v;
  page.talentOpen = false;
  try { localStorage.setItem(TALENT_VIEW_KEY, v); } catch { /* not kept */ }
  if (focus) page.focusAfter = `talent-view-${v}`;
  page.render();
}

function rosterRow(key: string): HTMLElement | null {
  return document.getElementById('roster-board-row-' + key) ?? document.getElementById('roster-board-tr-' + key);
}
export function restoreRosterPlace(): boolean {
  if (!page.rosterPlace || document.querySelector('dialog[open]')) return false;
  const row = rosterRow(page.rosterPlace.key);
  if (!row?.getClientRects().length) return false;
  row.focus({ preventScroll: true });
  window.scrollBy(0, row.getBoundingClientRect().top - Math.min(page.rosterPlace.top, window.innerHeight - 100));
  keepRosterFocus(row);
  return true;
}

/** A wrestler's side as a marker (audit pass 3): face or heel, nothing before the debut settles it. */
const sideMark = (a: string | undefined) => (a === 'face' || a === 'heel' ? h('span', { class: `side-mark side-${a}` }, a) : null);
/** The Office decision, while it's this week's step: signing and releasing happen only then. */
export const officeStep = () => (page.step?.kind === 'decision' && page.step.decision.kind === 'owner' ? page.step.decision : null);
/**
 * The price the office would set Saturday at this week, on that town's own record (the 0.57.0 review's "The office's
 * price"): null when it follows the road. Without the admission rules Saturday has no price of its own (undefined).
 */
export const officeSatPrice = (v: OwnerView, road: number): number | null | undefined => v.admission ? nextSaturdayPrice({ ...v, saturdayBy: 'office' }, road as Cents, page.C) ?? null : undefined;
/** Turn a wrestler, or take the turn back, in the Office's draft (D128 H4). */
function talentTurn(id: string): void {
  const d = officeStep();
  if (!d) return;
  const o = page.weekOfficeDraft(d);
  const turns = o.turns ?? [];
  if (namesFor(o, 'release').includes(id) && !turns.includes(id)) return; // he's being released: no turn
  page.setDraft('owner', { ...o, turns: turns.includes(id) ? turns.filter((x) => x !== id) : [...turns, id] });
}
const otherSide = (a: string | undefined) => (a === 'face' ? 'heel' : 'face');
/** What the Office's draft does this week, in words: signing, release and turns. */
export const moveNames = (o: RosterMoves, kind: MoveKind) => listNames(namesFor(o, kind).map(id => page.nameOf(id)));
const talentMoves = (o: OwnerDraft) => [...(o.hire ? [`sign ${moveNames(o, 'hire')}`] : []), ...(o.release ? [`release ${moveNames(o, 'release')}`] : []), ...(o.turns?.length ? [`turn ${o.turns.map((id) => page.nameOf(id)).join(', ')}`] : []), ...(o.raises?.some((id) => !namesFor(o, 'release').includes(id)) ? [`raise ${o.raises.filter((id) => !namesFor(o, 'release').includes(id)).map((id) => page.nameOf(id)).join(', ')}`] : []), ...(Object.keys(o.moves ?? {}).length ? [`switch ${Object.entries(o.moves!).map(([id, mv]) => `${page.nameOf(id)} to the ${moveName(mv)}`).join(', ')}`] : [])].join(' · ');
/** Raise him to his worth this week, or take it back, in the Office's draft (D163). */
function talentRaise(id: string): void {
  const d = officeStep();
  if (!d) return;
  const o = page.weekOfficeDraft(d);
  const raises = o.raises ?? [];
  if (namesFor(o, 'release').includes(id) && !raises.includes(id)) return; // he's being released: no raise
  if (['signed', 'torn'].includes(raiseSaid(o, id) ?? '')) return; // an offer he has answered stands
  const next = raises.includes(id) ? raises.filter((x) => x !== id) : [...raises, id].sort();
  page.setDraft('owner', { ...o, raises: next, ...(o.raiseTalks ? { raiseTalks: withoutRelease(o.raiseTalks, [id]) } : {}) });
}
/** These two choices stay on the page until the player applies them together. */
export function withMoves(before: OwnerDraft, next: RosterMoves): OwnerDraft {
  const copy = { ...before };
  delete copy.extraHires;
  delete copy.extraReleases;
  return { ...copy, ...next };
}


/** Include work still in the builder, and work held while the Office is open. */
function lostBookings(ids: string[]): string[] {
  const cards = weekCardsNow() ?? page.heldCards?.draft ?? page.heldCards?.proposal;
  const lost: string[] = [];
  for (const which of ['loop', 'big'] as const) {
    const day = which === 'loop' ? 'Loop' : 'Saturday';
    const b = page.heldCards?.[which] ?? page.builds[which];
    const slots = b && !b.call ? b.slots : cards?.[which]?.matches.slice().reverse() ?? [];
    for (const promo of cards?.[which]?.segments ?? []) {
      if (ids.includes(promo.wrestlerId) || (promo.targetId && ids.includes(promo.targetId))) {
        lost.push(`${day} · Promo · ${page.nameOf(promo.wrestlerId)}${promo.targetId ? ' and ' + page.nameOf(promo.targetId) : ''}`);
      }
    }
    slots.forEach((slot, i) => {
      if (!slot) return;
      const pair = slot.wrestlers ?? ('one' in slot && slot.one ? [slot.one] : []);
      if (pair.some(id => ids.includes(id))) lost.push(`${day} · ${slotTitle(i, slots.length)} · ${pair.map(id => page.nameOf(id)).join(' vs ')}`);
    });
  }
  return lost;
}

export function rosterFigures(v: OwnerView, moves: PayMoves) {
  const roster = batch(v.roster, v.pool, moves);
  // The owner's own cap (I525) when there is one, else the game's limit. `stopped` is what holds the page's buttons.
  const cap = rosterCap(v, moves, page.game?.answers.owner), { most, left: remaining, stopped, raiseTo } = capNow(cap), own = cap.cap === null || stopped === 'limit' ? '' : ' your cap';
  const risk = sampleWeek(roster.paid, v.cash);
  const room = remaining < 0 ? `${pointsText(-remaining)} points over${own}` : `${pointsText(remaining)} left${own && ' under' + own}`;
  // A subtotal or a cash estimate must not reveal the precise price of a pending raise.
  const range = raiseRange(page.payLevel(), roster.raises);
  const exact = roster.raises.reduce((sum, x) => sum + x.worth - x.guarantee, 0);
  const low = (range?.low ?? 0) - exact, high = (range?.high ?? 0) - exact;
  const guarantees = dollars(roster.guarantees + low) + (low === high ? '' : '–' + dollars(roster.guarantees + high));
  const net = signedDollars(risk.net - high) + (low === high ? '' : ' to ' + signedDollars(risk.net - low));
  const weeks = range && risk.net < high ? Math.floor(v.cash / (high - risk.net)) : null;
  const summary = `${roster.count} on roster · ${pointsText(roster.points)}/${most} points · ${room}`
    + (range ? ` · ${guarantees} a week in guarantees` : ' · Raises pending');
  return { count: roster.count, points: roster.points, canBook: roster.canBook, remaining, most, stopped, raiseTo, own: cap.cap, risk, room, summary, privateRaise: !range, guarantees, net, weeks, band: low !== high };
}

function payrollComparison(v: OwnerView, after: ReturnType<typeof rosterFigures>): HTMLElement {
  const before = rosterFigures(v, page.game!.answers.owner ?? choices([], []));
  const sample = after.risk;
  const line = (label: string, from: string | number, to: string | number) =>
    h('div', { class: 'roster-compare num' }, h('span', {}, label), h('span', {}, from), h('b', {}, to));
  return h('div', {},
    line('', 'Now', 'Proposed'),
    line('Roster', before.count, after.count),
    line(`Points of ${after.own === null ? '' : 'your '}${after.most}`, pointsText(before.points), pointsText(after.points)),
    line('Points left', pointsText(before.remaining), after.remaining < 0 ? `−${pointsText(-after.remaining)}` : pointsText(after.remaining)),
    before.privateRaise || after.privateRaise ? null : [
      line('Guarantees', before.guarantees, after.guarantees),
      after.canBook ? line('Sample week, net', before.canBook ? before.net : '—', after.net) : null,
    ],
    !after.canBook ? h('p', {}, 'No match available. The shows will be cancelled unless two wrestlers in the same division can work.') : after.privateRaise ? null : [
      h('p', {}, `${dollars(v.cash)} in the bank.${after.weeks === null ? '' : ` About ${after.weeks} weeks of cash at ${after.band ? 'the higher cost' : 'that loss'}.`}`),
      h('p', {}, `Sample gate of ${dollars(sample.gate)} a night for ${sample.nights} nights. The ${sample.workers} wrestlers with the most points take ${dollars(sample.payout)} a night between them. Guarantees cover the bench too.`),
    ]);
}

/** The review uses the Office's original list. An approved signing may already appear on the card. */
function rosterBar(office: OwnerView, before: OwnerDraft, next: RosterMoves, charges?: Readonly<Record<string, number>>): HTMLElement | null {
  const { hire, release } = next;
  const impact = rosterImpact(office.roster, office.pool, charges, before, next);
  const figures = office.pointLimit ? rosterFigures(office, withMoves(before, next)) : null;
  const hires = namesFor(next, 'hire'), cuts = namesFor(next, 'release');
  const dirty = !samePicks(before, next);
  if (!figures && !dirty && !hire && !release) return null;
  const total = figures?.summary ?? [
    `${impact.count} on roster`,
    impact.change !== null ? `${signedDollars(impact.change)} a week` : null,
    impact.charge !== null ? `${dollars(impact.charge)} charge to allowance` : null,
  ].filter(Boolean).join(' · ');
  const undo = (kind: MoveKind, id: string) => {
    const label = `${kind === 'hire' ? 'Sign' : 'Release'} ${page.nameOf(id)}`;
    return h('div', { class: 'move-line' }, h('span', {}, label),
      h('button', { class: 'link', id: `undo-${kind}`, 'aria-label': `Undo · ${label}`, onclick: () => {
        const focus = kind === 'hire' ? 'row-sign-' + id : 'release-' + id;
        talentPick(next, kind, id, document.getElementById(focus) ? focus : `talent-tab-${page.talentTab}`);
      } }, 'Undo'));
  };
  const review = h('button', { class: 'primary', id: 'roster-review', onclick: showReview }, 'Review roster changes');
  const retired = namesFor(before, 'hire').filter(id => !hires.includes(id));
  const withdrawn = [...retired.map(id => `Withdraw signing · ${page.nameOf(id)}`),
    ...namesFor(before, 'release').filter(id => !cuts.includes(id)).map(id => `Withdraw release · ${page.nameOf(id)}`)];
  const bar = page.actionBar({ where: 'roster', status: figures ? [
    h('b', { class: `num${figures.stopped ? ' error' : ''}`, id: 'roster-points', role: 'status' }, total),
    capWay(figures.raiseTo, office.pointLimit!, page.setPointsCap, 'roster-review'),
    !figures.canBook ? h('span', { class: 'warn' }, 'No match available. The shows will be cancelled.') :
    // Once weeks have been played the Free agents page says what they kept (I517). A sample beside it is a second answer.
    figures.privateRaise || office.history.length ? null : h('span', { class: 'num' }, `Est. ${figures.net} a week on five gates of ${dollars(figures.risk.gate)}`),
  ] : [
    hire ? undo('hire', hire) : null, release ? undo('release', release) : null,
    !hire && !release ? h('div', {}, withdrawn.join(' · ')) : null,
    h('b', { class: 'num', role: 'status' }, total),
  ], actions: dirty || (figures && (hire || release)) ? [review] : [] }, 'roster-bar');

  function showReview(): void {
    const removed = [...cuts, ...retired];
    const lost = lostBookings(removed);
    const belt = titleOf(page.game!.world);
    const feuds = page.game!.world.relationships.filter(r => r.program && (cuts.includes(r.a) || cuts.includes(r.b)));
    const line = (kind: MoveKind, id: string) => {
      const add = kind === 'hire', label = `${add ? 'Sign' : 'Release'} ${page.nameOf(id)}`;
      const terms = add ? office.pool.find(r => r.id === id)?.ask : office.roster.find(r => r.id === id)?.deal;
      return h('li', { 'data-move': id },
        h('div', {}, h('b', {}, label), terms ? h('div', { class: 'num' }, `${add ? '+' : '−'}${dollars(terms.guarantee)} a week · ${pointsText(terms.points)} points`) : null),
        figures ? h('button', { class: 'link', 'aria-label': `Undo · ${label}`, onclick: () => {
          const index = Array.from(dlg.querySelectorAll('[data-move]')).findIndex(el => el.getAttribute('data-move') === id);
          const scroll = dlg.scrollTop;
          dlg.close();
          dlg.remove();
          talentPick(next, kind, id, `talent-tab-${page.talentTab}`);
          document.getElementById('roster-review')?.click();
          const sheet = document.getElementById('roster-sheet');
          if (sheet) {
            sheet.scrollTop = scroll;
            const buttons = sheet.querySelectorAll<HTMLButtonElement>('[data-move] button');
            (buttons[Math.min(index, buttons.length - 1)] ?? document.getElementById('roster-back'))?.focus();
          }
        } }, 'Undo') : null);
    };
    const y = window.scrollY;
    const back = () => {
      dlg.close();
      dlg.remove();
      const pending = page.pendingRoster?.focus ?? '';
      const target = document.getElementById(pending) || (pending.startsWith('release-') && rosterRow(pending.slice(8))) || review;
      target.focus({ preventScroll: true });
      window.scrollTo({ top: y, behavior: 'instant' });
      keepRosterFocus(target);
    };
    const apply = () => {
      dlg.close();
      dlg.remove();
      page.pendingRoster = null;
      page.talentOpen = false;
      // An approved cancellation or short card may no longer be legal once new pairings are available.
      const approved = page.game!.answers.cards;
      if (approved && (lost.length || (figures?.canBook && approved.loop.matches.length < page.C.MIN_CARD_MATCHES))) page.changeAnswer('cards', true);
      if (!officeStep()) page.reopenOffice();
      const d = officeStep();
      if (!d) return;
      const o = page.weekOfficeDraft(d);
      page.setDraft(d.key, withMoves(o, next), false);
      page.view = 'roster';
      page.landOn();
      page.focusAfter = 'confirm-owner';
      page.render();
    };
    const dlg = h('dialog', { id: 'roster-sheet', 'aria-labelledby': 'roster-heading',
      oncancel: (e: Event) => { e.preventDefault(); back(); } },
      h('div', { class: 'roster-paper' },
        h('h2', { id: 'roster-heading', tabindex: -1 }, 'Roster changes'),
        figures?.stopped ? h('p', { class: 'msg bad', role: 'alert' }, h('b', {}, `${figures.room}. Release a wrestler or undo a signing.`), ' ',
          capWay(figures.raiseTo, office.pointLimit!, (points) => { dlg.close(); dlg.remove(); page.setPointsCap(points, 'roster-review'); document.getElementById('roster-review')?.click(); }, 'roster-review', 'cap-raise-review')) : null,
        h('ul', {}, withdrawn.map(text => h('li', {}, text)),
          hires.map(id => line('hire', id)), cuts.map(id => line('release', id))),
        figures ? payrollComparison(office, figures) : h('p', { class: 'num' }, h('b', {}, total)),
        reviewAverages(officeReading(office, page.game!.world, page.level(), page.game!.answers.owner),
          officeReading(office, page.game!.world, page.level(), next), page.level()),
        cuts.filter(id => before.raises?.includes(id)).map(id => h('p', {}, `The raise for ${page.nameOf(id)} comes off the books.`)),
        belt?.holder && cuts.includes(belt.holder) ? h('p', {}, `The ${belt.name} will be vacant.`) : null,
        feuds.map(r => h('p', {}, `Feud ends · ${page.nameOf(r.a)} vs ${page.nameOf(r.b)}`)),
        lost.length ? [h('h3', {}, 'Bookings to change'), h('ul', {}, lost.map(text => h('li', {}, text)))] : null,
        h('p', {}, figures ? `Confirm in the Office for ${page.spanOf(office.calendar.week)}.` : 'Takes effect when you confirm the Office.')),
      page.actionBar({ where: 'roster', status: null, actions: [
        h('button', { id: 'roster-back', onclick: back }, 'Back'),
        h('button', { class: 'primary', id: 'roster-apply', disabled: !dirty || !!figures?.stopped, onclick: apply }, 'Apply changes'),
      ] }, 'roster-review-bar')) as HTMLDialogElement;
    bar.after(dlg);
    dlg.showModal();
    document.getElementById('roster-heading')?.focus();
  }
  return bar;
}

/** The list has a sticky total as well as the frame's dock. Keep keyboard focus above both. */
export function keepRosterFocus(el: HTMLElement): void {
  const bar = document.getElementById('roster-bar');
  if (bar?.contains(el) || el.closest('dialog')) return;
  const jump = el.closest('#roster-board') && document.querySelector('.compare-jump');
  const top = Math.max(0, jump?.getBoundingClientRect().bottom ?? document.querySelector('header.topbar')?.getBoundingClientRect().bottom ?? 0);
  const bottom = bar?.getBoundingClientRect().top ?? document.querySelector('.week-dock')?.getBoundingClientRect().top ?? window.innerHeight;
  let r = el.getBoundingClientRect();
  if (el.matches('.pay-open') && window.matchMedia('(max-width: 640px)').matches) {
    // Compare pins the first cell for this stop. Native horizontal scrolling can land the amount underneath it.
    const scroller = el.closest('.scroll'), cell = el.closest('tr')?.cells[0];
    if (scroller && cell) {
      const name = cell.getBoundingClientRect();
      if (r.left < name.right + 8) scroller.scrollLeft += r.left - name.right - 8;
      if (name.height + 16 <= bottom - top) r = name;
    }
  } else if (!bar) return;
  if (r.bottom > bottom - 4) window.scrollBy(0, r.bottom - bottom + 8);
  else if (r.top < top + 4) window.scrollBy(0, r.top - top - 8);
}

function talentPick(current: RosterMoves, kind: MoveKind, id: string, focus: string): void {
  const many = !!(officeStep()?.view ?? page.lastOwnerView)?.pointLimit;
  const index = [...page.talentShown].indexOf(id);
  page.pendingRoster = { moves: changePick(current, kind, id, many), focus };
  page.focusAfter = focus;
  page.render();
  let el = document.getElementById(focus);
  // Available hides a new signing. Keep the same place in the filtered list, or move to Review when it empties.
  if (!el && many && kind === 'hire' && index >= 0) {
    const next = [...page.talentShown][Math.min(index, page.talentShown.size - 1)];
    page.pendingRoster.focus = next ? `row-sign-${next}` : 'roster-review';
    el = document.getElementById(page.pendingRoster.focus);
    el?.focus();
  }
  if (el) keepRosterFocus(el);
}

/** Why he's looking for work, and when he'll be gone, as the level tells it. */
export function listingWords(v: OwnerView, r: OwnerRosterEntry): { reason: string; leaves: string | null } | null {
  const l = r.listing, market = v.market;
  if (!market || !l) return null;
  return { leaves: leavingLine(l, v.calendar.week, page.level()), reason: reasonLine(l, {
    age: r.age ?? 0, office: l.officeId ? market.offices[l.officeId] ?? null : null,
    month: l.yours ? partedIn(page.openDate(l.yours.week), page.openDate(v.calendar.week)) : null, him: page.pro(r.id).him }) };
}
export function talentScreen(): HTMLElement {
  const rows = rosterRows();
  const d = officeStep(), office = d?.view ?? page.lastOwnerView;
  const approved = page.game!.answers.owner;
  const { rosterHistory, world, verdict, scenario } = page.game!;
  const reading = !rosterHistory ? null : verdict ? closingReading(world, page.level()) : office && officeReading(office, world, page.level(), approved);
  const base = d ? page.weekOfficeDraft(d) : approved && !page.stepBefore('owner') && page.playing ? page.ownerDraftOf(approved) : null;
  const moves = base && (page.pendingRoster?.moves ?? choices(namesFor(base, 'hire'), namesFor(base, 'release')));
  const o = d && base && moves ? withMoves(base, moves) : null;
  const pool = office?.pool ?? [];
  const market = office?.market;
  const marketNote = (r: OwnerRosterEntry) => {
    const line = office && listingWords(office, r);
    return line ? h('span', { class: 'note', style: 'display: block; white-space: normal; line-height: 1.4; max-width: 34ch' },
      line.reason, line.leaves ? [' · ', h('b', {}, line.leaves)] : null) : null;
  };
  const ringName = (r: OwnerRosterEntry) => {
    const b = page.who(r.id);
    if (r.listing && phoneNow()) b.style.minHeight = '44px';
    return b;
  };
  const figures = office?.pointLimit && base && moves ? rosterFigures(office, withMoves(base, moves)) : null;
  const tab = (id: typeof page.talentTab, label: string, n: number | null, locked = false) => h('button', { class: page.talentTab === id ? 'tab on' : 'tab', id: `talent-tab-${id}`, role: 'tab', 'aria-selected': String(page.talentTab === id), 'aria-pressed': String(page.talentTab === id), onclick: () => { page.talentTab = id; page.talentSelected = null; page.render(); } },
    locked ? page.ic('lock', 13) : null, label, n !== null ? h('span', { class: 'count' }, ` ${n}`) : null);
  // On Hard a grade sorts by its letter band, so equal-looking letters keep one order either way (Codex R12).
  const gv = (v: number) => (page.blind() ? page.bandRank(v) : v);
  const g = <T extends { r: OwnerRosterEntry }>(k: 'physicality' | 'storytelling' | 'persona') => (x: T, y: T) => gv(x.r.est[k]) - gv(y.r.est[k]);
  // The row's wrestler (audit pass 3): portrait, ring name, the real name under it, and the side. The name opens the
  // Talent File, as a name does everywhere (D119 item 11); anywhere else on the row opens the panel.
  const champ = (id: string) => (titleOf(page.game?.world)?.holder === id ? h('span', { class: 'badge title-badge', id: `champion-${id}`, title: `Holds the ${titleOf(page.game?.world)!.name}` }, page.ic('trophy', 12), 'Champion') : null);
  const wrestlerCell = (r: OwnerRosterEntry, name: string, phoneRow = false) => h('span', { class: 'row tw-cell', style: 'gap: 8px; flex-wrap: nowrap' }, page.face(r.id, 40), h('span', { class: 'stack', style: 'gap: 0' },
    h('span', { class: 'row', style: 'gap: 6px' }, h('span', { class: 'tw-ring' }, ringName(r)), champ(r.id)),
    !booking && r.legalName && !name.includes(r.legalName) ? h('span', { class: 'note tw-legal' }, r.legalName) : null, booking ? null : sideMark(r.alignment), shownView === 'contracts' ? page.tradeLine(r.deal) : null, r.listing && !phoneRow ? marketNote(r) : null));
  const gradeCols = <T extends { r: OwnerRosterEntry }>(): Array<SimCol<T>> => [
    { key: 'ring', label: [page.ic('ring', 14), h('span', { class: 'th-word' }, 'Ring')], name: 'Ring', title: 'Ring work (the office\'s estimate)', cls: 'r', sort: g<T>('physicality'), cell: (x) => coloredGrade(x.r.est.physicality) },
    { key: 'talk', label: [page.ic('mic', 14), h('span', { class: 'th-word' }, 'Talk')], name: 'Talk', title: 'Talk', cls: 'r', sort: g<T>('storytelling'), cell: (x) => coloredGrade(x.r.est.storytelling) },
    { key: 'look', label: [page.ic('eye', 14), h('span', { class: 'th-word' }, 'Look')], name: 'Look', title: 'Look', cls: 'r', sort: g<T>('persona'), cell: (x) => coloredGrade(x.r.est.persona) },
    { key: 'pot', label: 'Potential', title: 'Potential: how good a wrestler can become, as your booker reads it, then progress: how close the wrestler is now (100: at the peak)', cls: 'r', missing: (x) => !page.potentialFor(x.r.id, page.game?.world, x.r), sort: (x, y) => potentialSortKey(page.potentialFor(x.r.id, page.game?.world, x.r) ?? page.noPotential, page.level(), 'grade') - potentialSortKey(page.potentialFor(y.r.id, page.game?.world, y.r) ?? page.noPotential, page.level(), 'grade'), cell: (x) => { const p = page.potentialFor(x.r.id, page.game?.world, x.r); return p ? h('b', { title: `${Cap(p.pace)}.` }, gradeWords(potentialText(p, page.level()).grade)) : h('span', { class: 'note', title: 'Not yet scouted' }, '?'); } },
    { key: 'prog', label: 'Progress', title: 'Progress toward the wrestler\'s potential', cls: 'r wide-only', missing: (x) => !page.potentialFor(x.r.id, page.game?.world, x.r), sort: (x, y) => potentialSortKey(page.potentialFor(x.r.id, page.game?.world, x.r) ?? page.noPotential, page.level(), 'progress') - potentialSortKey(page.potentialFor(y.r.id, page.game?.world, y.r) ?? page.noPotential, page.level(), 'progress'), cell: (x) => { const p = page.potentialFor(x.r.id, page.game?.world, x.r); return p ? potentialText(p, page.level(), page.divOfId(x.r.id)).progress : '—'; } },
    { key: 'star', label: [page.ic('spark', 14), h('span', { class: 'th-word' }, 'Drawing Power')], name: 'Drawing Power', title: 'Drawing Power', cls: 'r num', sort: (x, y) => x.r.starPower - y.r.starPower, cell: (x) => powerCell(x.r) },
    { key: 'record', label: 'Record', sort: (x, y) => ['trouble', 'doubts', 'reliable'].indexOf(x.r.record ?? 'doubts') - ['trouble', 'doubts', 'reliable'].indexOf(y.r.record ?? 'doubts'), cell: (x) => (x.r.record ? page.recordShort[x.r.record] ?? x.r.record : '—') },
  ];
  // While the sandbox's opening allowance lasts (D135), a signing draws its charge from it and can't overdraw it.
  // Open or closed by the world, not by the step: off the Office step the tab still says what's left (the review of 70).
  const wal = page.game?.world.promotion?.allowance;
  const al = shownAllowance(office?.allowance, wal, pool.map((r) => r.id), (id) => (wal && page.game?.world.wrestlers[id] ? chargeFor(page.game.world.wrestlers[id]!, wal) : 0));
  const cantAfford = (id: string) => !!al && (al.charges[id] ?? Infinity) > al.left;
  const allowanceUntil = al ? `week ${page.wkNo(page.game!.world.promotion?.allowance?.until ?? DRAFT.EARLY_WEEKS)}` : null;
  const room = al ? null : roomToHire((d?.view ?? page.lastOwnerView)?.history ?? []);
  const action = (kind: MoveKind, id: string, row = false) => {
    if (!moves || !base) return null;
    const on = namesFor(moves, kind).includes(id), turning = kind === 'release' && base.turns?.includes(id) === true;
    const word = kind === 'hire' ? 'Sign' : 'Release';
    const bid = `${row ? 'row-' : ''}${word.toLowerCase()}-${id}`;
    if (!on && kind === 'hire' && cantAfford(id)) return row ? null : h('span', { class: 'note status-word', id: `sign-over-${id}`, 'aria-describedby': 'allowance-left' }, 'Over the allowance');
    if (!office?.pointLimit && !on && moves[kind]) return row ? null : h('span', { class: 'note' }, `One ${kind === 'hire' ? 'signing' : 'release'} a week. Undo ${page.nameOf(moves[kind])} first.`);
    if (turning && row) return null;
    const btn = h('button', { class: `chip roster-move${on ? ' on' : ''}`, id: bid, 'aria-pressed': String(on),
      'aria-label': `${on ? 'Undo ' : ''}${word} · ${page.nameOf(id)}`, disabled: turning, 'aria-describedby': turning ? `why-${bid}` : null,
      onclick: () => talentPick(moves, kind, id, bid) }, on ? 'Undo' : word);
    return turning ? whyPair(btn, whyNote(bid, 'Being turned this week', d ? `turn-${id}` : undefined)) : btn;
  };
  const releaseFor = (r: OwnerRosterEntry) => r.status === 'active' && !namesFor(approved, 'hire').includes(r.id) && (!office?.pointLimit || (r.deal && !r.leaving)) ? action('release', r.id) : null;
  // Ring style (D164 step 4): how each works, from the profile catalog; the size only for a giant.
  const styleCol = <T extends { r: OwnerRosterEntry }>(): SimCol<T> => ({ key: 'style', label: 'Style', title: 'Ring style: how the wrestler works, not how well', sort: (x: T, y: T) => (page.styleShort(x.r.id) < page.styleShort(y.r.id) ? -1 : page.styleShort(x.r.id) > page.styleShort(y.r.id) ? 1 : 0), cell: (x: T) => h('span', { class: 'style-cell' }, page.styleShort(x.r.id)) });
  // A mixed run's tables name each wrestler's division, and filter by it (D144).
  const divCols = <T extends { r: OwnerRosterEntry }>(): Array<SimCol<T>> => (page.mixedGame() ? [{ key: 'division', label: 'Division', sort: (x: T, y: T) => (page.divOfId(x.r.id) < page.divOfId(y.r.id) ? -1 : page.divOfId(x.r.id) > page.divOfId(y.r.id) ? 1 : 0), cell: (x: T) => h('span', { class: `badge div-${page.divOfId(x.r.id)}` }, page.divOfId(x.r.id) === 'women' ? 'Women' : 'Men') }] : []);
  const divFilters = <T extends { r: OwnerRosterEntry }>() => (page.mixedGame() ? (['men', 'women'] as const).map((dv) => ({ key: dv, label: dv === 'women' ? 'Women' : 'Men', group: 'division', test: (x: T) => page.divOfId(x.r.id) === dv })) : []);
  // The grade for the side the wrestler works now, and how long a deal has run short (audit pass 3's views).
  const nowGrade = (r: OwnerRosterEntry) => (r.sides && (r.alignment === 'face' || r.alignment === 'heel') ? gv(r.sides[r.alignment]) : -99);
  const gradeCol = <T extends { r: OwnerRosterEntry }>(): SimCol<T> => ({ key: 'grade', label: 'Grade', title: 'The booker\'s grade for the side the wrestler works now', cls: 'r', sort: (x: T, y: T) => nowGrade(x.r) - nowGrade(y.r), cell: (x: T) => (x.r.alignment === 'face' || x.r.alignment === 'heel' ? sideGrade(x.r, x.r.alignment) : h('span', { class: 'note' }, '—')) });
  const shortCol: SimCol<RosterRow> = { key: 'short', label: 'Weeks underpaid', title: 'Weeks paid well under the wrestler\'s worth', cls: 'r num', sort: (x, y) => page.shortWeeks(x.r.deal) - page.shortWeeks(y.r.deal), cell: (x) => page.underpaidCell(x.r), phoneText: (x) => String(page.shortWeeks(x.r.deal)) };
  // The view's columns (audit pass 3): the name always, a mixed run's division always, then the view's own.
  const free = page.talentTab === 'free';
  const offered = TALENT_VIEWS.filter((v) => !free || v.id in FREE_VIEW_COLUMNS);
  const shownView: TalentView = offered.some((v) => v.id === talentViewNow()) ? talentViewNow() : 'booking';
  const overview = page.talentTab === 'roster' && rows ? rosterOverview(rows) : null;
  const booking = !!overview && shownView === 'booking';
  const allow = booking ? ['style', 'star', 'ring', 'talk', 'look', 'age', 'outlook'] : free ? FREE_VIEW_COLUMNS[shownView] ?? null : VIEW_COLUMNS[shownView];
  const inView = (key: string) => !allow || key === 'move' || key === 'name' || key === 'division' || allow.includes(key);
  const viewTabs = page.talentTab === 'other' ? null : h('div', { class: 'talent-views', id: 'talent-views', role: 'tablist', 'aria-label': 'Columns' },
    offered.map((v, i) => h('button', { class: v.id === shownView ? 'view-tab on' : 'view-tab', id: `talent-view-${v.id}`, role: 'tab', 'aria-selected': String(v.id === shownView), tabindex: v.id === shownView ? 0 : -1,
      onclick: () => setTalentView(v.id, true),
      onkeydown: (e: KeyboardEvent) => {
        const to = e.key === 'ArrowRight' ? offered[(i + 1) % offered.length] : e.key === 'ArrowLeft' ? offered[(i - 1 + offered.length) % offered.length] : e.key === 'Home' ? offered[0] : e.key === 'End' ? offered.at(-1) : null;
        if (!to) return;
        e.preventDefault();
        setTalentView(to.id, true);
      } }, v.label)));
  // A row picks the wrestler for the panel (audit pass 3); focus goes to the panel's heading.
  const pick = (key: string) => {
    const row = !free && rosterRow(key);
    if (row) page.rosterPlace = { key, top: row.getBoundingClientRect().top };
    page.talentSelected = key; page.talentOpen = true; page.focusAfter = 'talent-panel-title'; page.render();
  };
  /** The panel's insides for one wrestler: portrait, names, side and grade, the week, the deal, and what can be done. */
  const panelFor = (r: OwnerRosterEntry, name: string): Child[] => {
    const id = r.id, row = free ? null : rows?.find((x) => x.r.id === id) ?? null, week = d?.view.calendar.week ?? 0;
    const a = r.alignment === 'face' || r.alignment === 'heel' ? r.alignment : null;
    const fact = (k: string, v: Child) => [h('dt', {}, k), h('dd', {}, v)];
    const office = (word: string) => h('p', { class: 'note', id: 'talent-panel-closed' }, `${word} happen at the Office step at the start of each week.`);
    const acts: Child[] = free ? [base ? action('hire', id) : office('Signings')]
      : d ? [r.status === 'away' ? null : turnButton(r, week, o!), payControls(r, 'row'), releaseFor(r)]
      : [payControls(r, 'row'), base ? releaseFor(r) : null, office(base ? 'Turns' : 'Turns and releases')];
    // Start a feud only for a wrestler in one of its pairs; otherwise the reason, beside where the button would be.
    const canStart = !free && r.status !== 'away' && !!startPairs()?.some((p) => p.a === id || p.b === id);
    const feudWhy = free || r.status === 'away' || canStart ? null
      : h('p', { class: 'note', id: 'talent-feud-why' }, row?.feud ? 'Already in a feud: no new one until it ends.' : `No one is free to start a feud with ${name} this week.`);
    const feudBtn = !canStart ? feudWhy : h('button', { class: 'ghost', id: 'talent-start-feud', onclick: () => {
      // Start a feud with this wrestler chosen, his best opponents beside him (I529). Talent
      // keeps nothing picked, so coming back shows the list (on a phone, not the sheet).
      page.dropPanel(); page.view = 'feuds'; page.feudStart = { form: null, who: id }; page.talentSelected = null;
      page.focusAfter = 'feud-start-title'; page.render();
    } }, `Start a feud with ${name}`);
    return [
      h('div', { class: 'tp-head' }, page.face(id, 120), h('div', { class: 'stack', style: 'gap: 2px; min-width: 0' },
        h('h3', { id: 'talent-panel-title', tabindex: -1 }, name), r.legalName && !name.includes(r.legalName) ? h('span', { class: 'note' }, r.legalName) : null,
        h('span', { class: 'row', style: 'gap: 6px' }, sideMark(r.alignment), a && r.sides ? h('span', { class: 'note' }, 'grade ', sideGrade(r, a)) : null), champ(id))),
      free ? marketNote(r) : null,
      h('dl', { class: 'tp-facts' },
        fact('Style', page.styleShort(id)),
        fact('Ring · Talk · Look', `${grade(r.est.physicality)} · ${grade(r.est.storytelling)} · ${grade(r.est.persona)}`),
        fact('Drawing Power', powerCell(r)),
        row ? fact('This week', row.out ? h('span', { class: 'bad' }, page.statusWord(id, r.status)) : row.slot ?? 'Not on the cards') : null,
        row ? fact('Feud', row.feud ?? 'None') : null,
        !free && r.deal ? fact('Deal', [page.dealText(r, true), page.tradeLine(r.deal)]) : null,
        free && r.ask ? fact('Asks', `${dollars(r.ask.guarantee)} · ${pointsText(r.ask.points)} pts`) : null,
        free && al ? fact('Charge', dollars(al.charges[id] ?? 0)) : null),
      h('div', { class: 'tp-acts row' }, acts),
      h('div', { class: 'tp-links row' }, feudBtn,
        h('button', { class: 'ghost', id: 'talent-open-file', style: free && market && phoneNow() ? 'min-height: 44px' : null, onclick: () => { page.focusAfter = null; page.dialogFor = { kind: 'wrestler', id, back: 'talent-open-file' }; page.render(); } }, page.ic('files', 13), 'Open Talent File')),
    ];
  };
  let body: HTMLElement;
  const booked = page.bookedThisWeek();
  const rosterName = (x: RosterRow) => {
    const el = wrestlerCell(x.r, x.name);
    if (booked.size && !booked.has(x.r.id)) el.append(h('span', { class: 'not-booked note' }, 'Not booked'));
    return el;
  };
  if (page.talentTab === 'roster') {
    const grades = gradeCols<RosterRow>();
    body = !rows ? h('p', { class: 'note' }, 'The roster appears with your first decision of the week.') : simTable<RosterRow>('roster-board', rows, [
      { key: 'name', label: 'Wrestler', sort: (x, y) => (y.name < x.name ? 1 : -1), cell: rosterName },
      { key: 'side', label: 'Side', sort: (x, y) => ((x.r.alignment ?? '') < (y.r.alignment ?? '') ? -1 : 1), cell: (x) => sideCell(x.r, o) },
      booking ? { ...styleCol<RosterRow>(), cls: 'roster-style', cell: x => [page.styleShort(x.r.id), x.r.alignment ? [', ', h('span', { class: 'side-mark side-' + x.r.alignment }, sideCell(x.r, o))] : null] } : styleCol<RosterRow>(),
      ...divCols<RosterRow>(),
      ...(booking ? bookingColumns(grades, rows) : [
        { key: 'age', label: 'Age', cls: 'r num', sort: (x: RosterRow, y: RosterRow) => (x.r.age ?? 0) - (y.r.age ?? 0), cell: (x: RosterRow) => String(x.r.age ?? '—') },
        ...grades,
      ]),
      gradeCol<RosterRow>(),
      { key: 'face', label: 'Face', title: 'Work as a face, by the booker\'s read', cls: 'r', sort: (x, y) => (x.r.sides ? gv(x.r.sides.face) : -99) - (y.r.sides ? gv(y.r.sides.face) : -99), cell: (x) => sideGrade(x.r, 'face') },
      { key: 'heel', label: 'Heel', title: 'Work as a heel, by the booker\'s read', cls: 'r', sort: (x, y) => (x.r.sides ? gv(x.r.sides.heel) : -99) - (y.r.sides ? gv(y.r.sides.heel) : -99), cell: (x) => sideGrade(x.r, 'heel') },
      { key: 'feud', label: 'Feud', cell: (x) => (x.feud ? x.feud : h('span', { class: 'note' }, '—')) },
      { key: 'slot', label: 'This week', title: 'Where the wrestler is on this week\'s cards', cell: (x) => (x.out ? h('span', { class: 'bad' }, page.statusWord(x.r.id, x.r.status)) : x.slot ? x.slot : h('span', { class: 'note' }, '—')) },
      ...(rows?.some((x) => x.r.deal) ? [
        { key: 'deal', label: 'Weekly guarantee', cls: 'r num',
          sort: (x: RosterRow, y: RosterRow) => (x.r.deal?.guarantee ?? 0) - (y.r.deal?.guarantee ?? 0),
          cell: (x: RosterRow) => x.r.deal ? h('span', { class: 'note num', title: Cap(page.worthText(x.r.deal, x.r.id)) }, dollars(x.r.deal.guarantee)) : '—' },
        { key: 'points', label: 'Points', cls: 'r num',
          sort: (x: RosterRow, y: RosterRow) => (x.r.deal?.points ?? 0) - (y.r.deal?.points ?? 0),
          cell: (x: RosterRow) => x.r.deal ? h('span', { class: 'num' }, pointsText(x.r.deal.points) + ' pts') : '—' },
        { key: 'ends', label: 'Ends', cls: 'r',
          sort: (x: RosterRow, y: RosterRow) => (x.r.deal?.endsWeek ?? 0) - (y.r.deal?.endsWeek ?? 0),
          cell: (x: RosterRow) => x.r.deal ? h('span', { class: 'stack deal-cell' }, `Week ${page.wkNo(x.r.deal.endsWeek)}`,
            contractDue(x.r.deal.endsWeek, world.week + 1, x.r.status) ? page.mark('contract', { week: page.wkNo(x.r.deal.endsWeek) }) : null) : '—',
          phoneText: (x: RosterRow) => x.r.deal ? `week ${page.wkNo(x.r.deal.endsWeek)}` : '—' },
      ] : []),
      { key: 'pay', label: 'Last week’s pay', cls: 'r num', title: rows?.some((x) => x.r.deal) ? 'Last week\'s guarantee and payoffs' : 'Last week\'s retainer and payoffs', sort: (x, y) => (x.pay ?? 0) - (y.pay ?? 0), cell: (x) => {
        if (x.pay === null) return '—';
        // Last week's figure opens his check and pay envelope (D179 slice 1).
        const wk = page.lastOwnerView?.history.at(-1)?.week, c = wk !== undefined ? checkFor(page.game?.pay, x.r.id, wk) : null;
        return c ? h('button', { class: 'link num pay-open', id: `pay-${x.r.id}`, 'aria-label': `${x.name}, ${dollars(x.pay)}`, title: 'Open last week\'s check and pay envelope', onclick: () => page.openPay(x.r.id, c.week, `pay-${x.r.id}`) }, dollars(x.pay)) : dollars(x.pay);
      } },
      ...(rows?.some((x) => x.r.deal) ? [shortCol] : []),
      { key: 'move', label: h('span', { class: 'visually-hidden' }, 'Compare'), cls: 'tick-cell', cell: overview!.tick },
    ], { view: inView, sortView: shownView, sortDefaults: TALENT_SORT_DEFAULTS, tie: (x) => `${x.name}\u0000${x.r.id}`,
      sort: 'star', caption: 'Your roster', empty: 'Nobody matches.',
      // A row opens the wrestler in the panel (audit pass 3); filtering Underpaid opens the Contracts view.
      select: { key: (x) => x.r.id, selected: page.talentSelected, pick, hidden: dropTalentPick, shown: (k) => { page.talentShown = new Set(k); } }, rowId: (x) => `roster-board-tr-${x.r.id}`, noMatch: 'No wrestlers match.',
      onFilters: (on) => { const v = viewForFilters(on, talentViewNow()); if (v !== talentViewNow()) setTalentView(v); },
      search: (x) => `${x.name} ${x.r.legalName ?? ''}`,
      filters: [
        { key: 'face', label: 'Face', group: 'side', test: (x) => x.r.alignment === 'face' },
        { key: 'heel', label: 'Heel', group: 'side', test: (x) => x.r.alignment === 'heel' },
        { key: 'feud', label: 'In a feud', test: (x) => x.feud !== null },
        { key: 'booked', label: 'On the card', test: (x) => x.slot !== null },
        { key: 'out', label: 'Unavailable', test: (x) => x.out },
        ...(rows?.some((x) => x.r.deal) ? [{ key: 'short', label: 'Underpaid', test: (x: RosterRow) => !!x.r.deal && page.shortOf(x.r.deal) !== 'no' }] : []),
        ...divFilters<RosterRow>(),
      ],
      // On a phone the first line holds the name and comparison box. Underpaid puts the deal first.
      phone: {
        key: (x) => x.r.id, name: (x) => x.name, skip: ['name'],
        title: rosterName,
        items: (x, on) => {
          const marks = grades.filter((c) => ['ring', 'talk', 'look', 'pot'].includes(c.key)).map((c) => ({ key: c.key, label: c.key === 'pot' ? 'Pot' : c.name ?? c.key, text: cellText(c.cell(x)) }));
          const sp = { key: 'star', label: 'DP', text: String(Math.round(x.r.starPower)), crowd: crowdMark(x.r.id)?.direction };
          if (on.includes('short') && x.r.deal) return [{ key: 'deal', label: '', text: page.dealText(x.r, true) }, sp];
          if (shownView === 'contracts') {
            const deal = x.r.deal;
            return [
              { key: 'deal', label: 'Weekly guarantee', text: deal ? dollars(deal.guarantee) : '—' },
              { key: 'points', label: 'Points', text: deal ? pointsText(deal.points) : '—' },
              { key: 'ends', label: 'Ends', text: deal ? `week ${page.wkNo(deal.endsWeek)}` : '—' },
              { key: 'pay', label: 'Last week’s pay', text: x.pay === null ? '—' : dollars(x.pay) },
              { key: 'short', label: 'Weeks underpaid', text: deal ? String(page.shortWeeks(deal)) : '—' },
            ];
          }
          const short = !!x.r.deal && page.shortOf(x.r.deal) !== 'no';
          return [{ key: 'side', label: '', text: cellText(sideCell(x.r, o)) }, ...marks, sp,
            { key: 'feud', label: '', text: x.feud ? 'in a feud' : '' },
            { key: 'out', label: '', text: x.out ? page.statusWord(x.r.id, x.r.status) : '' }, { key: 'short', label: '', text: short ? 'underpaid' : '' }];
        },
        actions: x => ({ row: [overview!.tick(x)], menu: [] }),
      },
    });
  } else if (page.talentTab === 'free') {
    body = freeAgents({
      office, canSign: !!base, moves, figures, al, allowanceUntil, room, shownView, inView, wrestlerCell,
      styleCol, divCols, gradeCols, divFilters, listingOf: (r) => office && listingWords(office, r), action, pick, dropTalentPick,
    });
  } else {
    body = h('div', { class: 'locked-tab' }, page.ic('lock', 18), h('p', {}, 'Other promotions\' rosters will show here once your scouts cover the neighbouring territories.'), h('p', { class: 'note' }, `For now ${page.profile().shortName} is the only promotion on ${page.profile().circuitName}.`));
  }
  const averages = page.talentTab !== 'other' && rosterHistory && reading ? profilePanel(
    rosterHistory, scenario.startWeek, page.openDate(rosterHistory.first.week), reading,
    !verdict && office && moves && !samePicks(moves, approved ?? choices([], [])) ? officeReading(office, world, page.level(), moves) : null,
    page.detailsBox, !!verdict) : null;
  return h('div', { class: 'stack talent', 'data-view': shownView, onfocusin: (e: FocusEvent) => {
    const el = e.target;
    if (!(el instanceof HTMLElement) || !el.matches(':focus-visible')) return;
    // WebKit can finish its own horizontal scroll after focusin.
    if (el.matches('.pay-open')) window.requestAnimationFrame(() => {
      if (document.activeElement === el) keepRosterFocus(el);
    });
    else keepRosterFocus(el);
  } },
    h('div', { class: 'screen-head' }, h('h2', { id: 'talent-title' }, 'Talent'), page.helpCard('talent-help', 'How talent works', [...talentHelp({ market: !!market, pointLimit: office?.pointLimit, allowanceUntil, room: !!room, turn: { start: page.C.TURN_START_SHARE, ramp: page.C.TURN_RAMP_WEEKS, cooldown: page.C.TURN_COOLDOWN_WEEKS } }), ...(page.game?.world.career?.openingPay ? [page.tradeHelp] : []), ...(rows?.some((x) => x.r.deal) ? [RAISE_HELP] : [])])),
    h('div', { class: 'tabs talent-tabs', role: 'tablist' }, tab('roster', 'Your roster', rows?.length ?? null), tab('free', 'Free agents', pool.length), tab('other', 'Other promotions', null, true)),
    d && o ? h('p', { class: 'talent-week', id: 'talent-week' }, h('b', {}, moves && base && !samePicks(moves, base) ? 'For review: ' : 'This week: '), `${talentMoves(o) || 'no roster changes'}.`,
      ((advice) => advice ? [' ', h('span', { class: 'note', id: 'talent-week-advice' }, advice)] : null)(officeTalentAdvice(stillAsked(d.view, d.proposal), o, page.nameOf)))
      : base ? null : page.stepBefore('owner') ? page.stepElsewhere('office', 'talent') : h('p', { class: 'note', id: 'talent-week' }, 'The Office is closed.'),
    office?.pointLimit && page.talentTab !== 'other' && !verdict ? capStrip(rosterCap(office, moves && base ? withMoves(base, moves) : approved ?? choices([], []), approved), {
      floor: capFloor([...office.roster.flatMap((r) => (r.deal ? [r.deal.points] : [])), ...office.pool.flatMap((r) => (r.ask ? [r.ask.points] : []))], DRAFT.MIN), set: page.setPointsCap,
      free: comingFree(office.roster, office.calendar.week), weekNo: page.wkNo }) : null,
    page.talentTab === 'roster' && rows ? h('p', { class: 'note talent-week', id: 'talent-panel-summary' }, rosterTotals(rows)) : null,
    !booking ? averages : null, talentMain(body), booking ? averages : null,
    base && moves && office ? rosterBar(office, base, moves, al?.charges) : null);
  /**
   * The table with its views, and the selected wrestler (audit pass 3): beside the table on a wide screen, as a full-width
   * sheet on a phone. Escape in the panel, or closing the sheet, puts focus back on the wrestler's row.
   */
  /** The panel with nobody picked. */
  function pickNote(): HTMLElement {
    return overview?.panel() ?? h('h3', { id: 'talent-panel-title', tabindex: -1 }, 'Select a wrestler.');
  }
  /**
   * A search or filter hid the picked wrestler (Version 226): the panel lets go, so no Raise, Release, Turn or Sign acts on
   * a row that isn't shown. Only the panel changes, so focus stays in the search box.
   */
  function dropTalentPick(): void {
    page.talentSelected = null;
    document.getElementById('talent-panel')?.replaceChildren(pickNote());
    document.getElementById('talent-sheet')?.remove();
  }
  function talentMain(table: HTMLElement): HTMLElement {
    if (page.talentTab === 'other') return table;
    const board = free ? 'free-agents' : 'roster-board';
    const hit = !page.talentSelected ? null : free ? ((r) => (r ? { r, name: r.name ?? page.nameOf(r.id) } : null))(pool.find((r) => r.id === page.talentSelected)) : rows?.find((x) => x.r.id === page.talentSelected) ?? null;
    const rowEl = (k: string) => document.getElementById(`${board}-row-${k}`) ?? document.getElementById(`${board}-tr-${k}`);
    // A panel button redraws the page: focus comes back to that button (Open file and Start a feud say where it goes).
    // Nothing in the panel acts for a wrestler whose row isn't shown (Version 226).
    const keepFocus = (e: Event) => {
      if (hit && (page.talentSelected !== hit.r.id || !page.talentShown.has(hit.r.id))) { e.preventDefault(); e.stopPropagation(); dropTalentPick(); return; }
      const b = (e.target as Element).closest('button[id]'); if (b) page.focusAfter = b.id;
    };
    const phone = phoneNow();
    // Version 227: a phone's full sheet, a drawer below 1000 px or in All attributes, else the panel beside the table.
    const place = talentPlace({ phone, narrow: page.sheetNow(), view: talentViewNow() });
    if (page.talentRefocus) {
      page.talentRefocus = false;
      if (hit) page.focusAfter = place === 'panel' ? 'talent-panel-title' : `${board}-${phone ? 'row' : 'tr'}-${hit.r.id}`;
    }
    const intro = booking ? overview!.top(place === 'panel') : shownView === 'scouting' || shownView === 'all' || shownView === 'performance' || phone ? gradeKey() : null;
    const narrow = place !== 'panel' && overview ? overview.narrow() : null;
    if (place !== 'panel') {
      if (!hit || !page.talentOpen) return h('div', { class: 'talent-main' }, intro, narrow?.jump, viewTabs, table, narrow?.below);
      const dlg = h('dialog', { class: place === 'drawer' ? 'talent-sheet drawer' : 'talent-sheet', id: 'talent-sheet', 'aria-labelledby': 'talent-panel-title', onclose: () => {
        if (!dlg.isConnected) return;
        const k = hit.r.id;
        page.talentSelected = null; page.talentOpen = false; page.focusAfter = rowEl(k)?.id ?? null; page.render();
        if (!free && page.rosterPlace?.key === k) restoreRosterPlace();
      } },
        h('div', { class: 'fs-head' }, h('div', { class: 'row', style: 'justify-content: flex-end' }, h('button', { class: 'ghost', id: 'talent-sheet-close', onclick: () => (dlg as HTMLDialogElement).close() }, 'Close'))),
        // The panel's contents, docked or not, under the panel's id.
        h('div', { class: 'fs-body talent-side', id: 'talent-panel' }, panelFor(hit.r, hit.name)));
      dlg.addEventListener('click', keepFocus, true);
      return h('div', { class: 'talent-main' }, intro, narrow?.jump, viewTabs, table, narrow?.below, dlg);
    }
    const aside = h('aside', { class: 'talent-side', id: 'talent-panel', 'aria-labelledby': 'talent-panel-title',
      onkeydown: (e: KeyboardEvent) => { if (e.key === 'Escape' && hit && page.talentSelected === hit.r.id) { e.preventDefault(); e.stopPropagation(); rowEl(hit.r.id)?.focus(); } } },
      hit ? [panelFor(hit.r, hit.name), overview ? h('button', { class: 'secondary', onclick: () => {
        page.talentSelected = null; page.talentOpen = false; page.render(); restoreRosterPlace();
      } }, 'Back to roster') : null] : pickNote());
    aside.addEventListener('click', keepFocus, true);
    return h('div', { class: 'talent-main talent-split' }, h('div', { class: 'talent-table' }, intro, viewTabs, table), aside);
  }
}

/** His side, with a turn this week or one still coming round (D128 H4). */
function sideCell(r: OwnerRosterEntry, o: OwnerDraft | null): HTMLElement | string {
  if (o?.turns?.includes(r.id)) return h('span', { class: 'turning' }, `${r.alignment ?? '—'} → ${otherSide(r.alignment)}`, h('span', { class: 'note' }, ' this week'));
  if (r.turnShare !== undefined && r.turnShare < 1) return h('span', { class: 'stack', style: 'gap: 0' }, r.alignment ?? '—', h('span', { class: 'note' }, `turned, ${Math.round(100 * r.turnShare)}% there`));
  return r.alignment ?? '—';
}
/** The booker's grade for one side; the side he works now in bold. */
function sideGrade(r: OwnerRosterEntry, side: 'face' | 'heel'): HTMLElement | string {
  const v = r.sides?.[side];
  if (v === undefined) return h('span', { class: 'note', title: `The booker has no read on ${page.pro(r.id).him} yet` }, '?');
  return r.alignment === side ? h('b', {}, coloredGrade(v)) : coloredGrade(v);
}
/** Turn him, or take it back; held while a recent turn cools down. */
function turnButton(r: OwnerRosterEntry, week: number, o: OwnerDraft): HTMLElement {
  const on = o.turns?.includes(r.id) === true;
  const ok = canTurn(r.turnedWeek, week, page.C), releasing = namesFor(o, 'release').includes(r.id);
  const x = page.pro(r.id);
  const away = r.status !== 'active' ? ` ${x.He}'s ${r.status} this week: the turn and its ${page.C.TURN_RAMP_WEEKS} weeks of coming round start now, while ${x.he}'s out.` : '';
  // Cooling down from a recent turn, nothing this week changes it (audit pass 2): when it can turn again, in words.
  if (!ok && !on) return h('span', { class: 'note status-word', id: `turn-later-${r.id}` }, `Turns again ${((x, now) => (x.year > now.year ? `week ${x.weekOfYear} of next year` : `week ${x.weekOfYear}`))(page.calendarWeek(r.turnedWeek! + page.C.TURN_COOLDOWN_WEEKS), page.calendarWeek(week))}`);
  const held = releasing && !on, id = `turn-${r.id}`;
  const btn = h('button', { class: on ? 'chip on' : 'chip', id, 'aria-pressed': String(on), disabled: held, ...(held ? { 'aria-describedby': `why-${id}` } : { title: `Push ${x.him} as a ${otherSide(r.alignment)} from this week.${away}` }),
    onclick: () => talentTurn(r.id) }, on ? 'Turning ✓' : `Turn ${otherSide(r.alignment)}`);
  return held ? whyPair(btn, whyNote(id, 'Being released this week', `release-${r.id}`)) : btn;
}

/** The Roster's panel, mark and letter all draft or undo the same raise. Only a change reopens the Office. */
export function payControls(r: OwnerRosterEntry, where: 'row' | 'fold' | 'office'): HTMLElement | null {
  const dl = r.deal, week = page.game!.world.week + 1;
  if (!dl || page.shortOf(dl) === 'no') return null;
  const { state, renewalWeek } = page.underpaidNow(r, week);
  const od = officeStep(), o = od ? page.weekOfficeDraft(od) : page.game!.answers.owner;
  if (state === 'none') return namesFor(o, 'release').includes(r.id) ? h('span', { class: 'note' }, 'Being released this week') : null;
  if (state !== 'raise' && state !== 'raised') return h('span', { class: 'note raise-when' }, fixLine(state, renewalWeek));
  const on = state === 'raised';
  const controlId = (undo: boolean) => where === 'row' ? `raise-${r.id}` : `raise-${where === 'fold' && undo ? 'undo' : where}-${r.id}`;
  const id = controlId(on);
  const change = () => {
    if (!od) { page.talentOpen = false; page.reopenOffice(); }
    page.focusAfter = od ? controlId(!on) : 'confirm-owner';
    talentRaise(r.id);
  };
  const cost = raiseCostLine(page.payLevel(), dl.worth, dl.guarantee, dollars), said = page.raiseSaidOf(r.id), letter = where === 'fold' ? page.openRaiseLetter(r.id) : null;
  const answer = letter && h('button', { class: 'link tap44', id: `raise-letter-${r.id}`, onclick: letter }, said ? 'Open the letter' : 'Offer less, or say no');
  if (said === 'signed') return h('span', { class: 'stack raise-fix', style: 'gap: 4px; align-items: flex-start' }, h('span', { class: 'note raise-when' }, fixLine('raised')), answer);
  const to = page.payLevel() !== page.level() ? `Raise to ${dollars(dl.worth)}` : page.blind() ? 'Raise' : `Raise to ${page.worthText(dl, r.id).replace(/^worth /, '')}`;
  const label = on ? 'Undo raise' : where === 'fold' ? to : 'Raise';
  const title = `${od ? '' : 'Reopens the office for review. '}${on ? 'Undo the raise for' : 'Re-sign'} ${page.nameOf(r.id)}${on ? '' : ' for a year'}.`;
  const button = h('button', { class: `chip tap44${on ? ' on' : ''}`, id, title, 'aria-pressed': String(on),
    'aria-label': `${label} · ${page.nameOf(r.id)}`, 'aria-describedby': `cost-${id}`, onclick: change }, label);
  return h('span', { class: 'stack raise-fix', style: 'gap: 4px; align-items: flex-start' },
    on ? h('span', { class: 'note raise-when' }, fixLine(state, renewalWeek)) : null,
    h('span', { class: 'note num raise-cost', id: `cost-${id}` }, cost),
    button, answer);
}
