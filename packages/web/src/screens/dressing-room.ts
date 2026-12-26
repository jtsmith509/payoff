/**
 * The Office's dressing room (I519, backlog 211): the files of the wrestlers the booker is asking about, with a face, what he
 * costs and what he brings in, and how much of the gate is promised to everybody. The facts are the office's own; the words
 * are in office-files.ts.
 */
import { legalPairCount, likedProspect, rosterTarget, type Decision, type OwnerRosterEntry, type OwnerView } from '@payoff/engine';
import { bookerShort } from '../hub/model';
import { MONTH_NAMES } from '../civil';
import { changePick, choices, namesFor, type RosterMoves } from '../contracts';
import { h, type Child } from '../dom';
import { dealLine, deskFiles, dropLine, fileName, poolFile, rateText, releaseFile, signFile, termsFile, type FileContext, type FileMan } from '../office-files';
import { manFigures, type KeptAsk } from '../office-picture';
import { titleOf } from '../title';
import { raiseCostLine } from '../underpay-copy';
import { feudRows } from './board-rows';
import { dollars } from './formatters';
import { board as page } from './board-page';
import { fileCard, promisedBar, slimLine, type FileActions, type OfficeFile } from './office';
import { answerNo, saidNo } from './office-asks';
import { listingWords, moveNames, withMoves, type rosterFigures } from './talent';
import type { OwnerDraft } from './television-bids';

type OwnerStep = Extract<Decision, { kind: 'owner' }>;
/** How near a deal's end is before the desk says so. */
const SOON = 4;
/** The file the player asked to see while a letter lay on top of it. */
let looked: { week: number; id: string } | null = null;

/** Everything on file about one of them, for the sentences. */
function onFile(d: OwnerStep, r: OwnerRosterEntry, mine: boolean, december: readonly string[], estimate: (deal: NonNullable<OwnerRosterEntry['deal']>) => string | null): FileMan {
  const v = d.view, g = page.game!, p = page.profileOf(r.id), books = manFigures(v.roster, v.history), old = g.openings?.files[r.id];
  const others = v.roster.filter((x) => x.status === 'active' && x.id !== r.id), feud = mine ? feudRows().rows.find((f) => f.a === r.id || f.b === r.id) : undefined;
  const terms = r.deal ?? r.ask, figures = page.blind() || !books.known || !terms ? null : mine ? books.of(r.id, r.starPower) : books.newcomer(r.starPower, r.ask!);
  const listing = mine ? null : listingWords(v, r), title = titleOf(g.world), charge = mine ? undefined : v.allowance?.charges[r.id];
  return { id: r.id, name: page.nameOf(r.id), x: page.pro(r.id), side: r.alignment ?? null, style: p?.style ?? '', giant: p?.size === 'Giant', age: r.age ?? null,
    power: r.starPower, above: others.filter((x) => x.starPower > r.starPower).length, others: others.length,
    ...(figures ? { figures } : {}), ...(r.deal ? { deal: r.deal, worth: estimate(r.deal) } : {}), ...(!mine && r.ask ? { ask: r.ask } : {}),
    ...(mine && old?.star != null ? { opening: { power: old.star, month: MONTH_NAMES[page.openDate(old.week).getUTCMonth()]! } } : {}),
    ...(mine && title?.holder === r.id ? { belt: title.name } : {}), ...(feud ? { feud: page.nameOf(feud.a === r.id ? feud.b : feud.a) } : {}), december: december.includes(r.id),
    unseen: !mine && !r.sides, listing: listing?.reason ?? null, leaves: listing?.leaves ?? null, ...(charge ? { charge } : {}) };
}

export interface RoomParts {
  /** What lies on top of the files: the station's letter, the belt's. */ readonly letters: HTMLElement[];
  /** Whether one of them still has to be answered. */ readonly unanswered: boolean;
  /** The two in the match being built for the Classic. */ readonly december: readonly string[];
  readonly figures: ReturnType<typeof rosterFigures> | null;
  /** This week's changes to the roster, in words. */ readonly changes: readonly string[];
  readonly status: Child; readonly foot: Child;
  estimate(deal: NonNullable<OwnerRosterEntry['deal']>): string | null;
  open(tab: 'roster' | 'free'): void;
}
export function dressingRoom(d: OwnerStep, o: OwnerDraft, x: RoomParts): HTMLElement {
  const v = d.view, week = v.calendar.week, booker = bookerShort(page.bookerName());
  const books = manFigures(v.roster, v.history), man = (id: string): FileMan | null => {
    const mine = v.roster.find((r) => r.id === id), r = mine ?? v.pool.find((q) => q.id === id);
    return r ? onFile(d, r, !!mine, x.december, x.estimate) : null;
  };
  /** The house as it stands with this week's moves, whatever is decided about him. */
  const house = (id: string): FileContext => {
    const out = namesFor(o, 'release'), men = [...v.roster.filter((r) => r.status === 'active' && !r.leaving && (r.id === id || !out.includes(r.id))), ...v.pool.filter((r) => r.id !== id && namesFor(o, 'hire').includes(r.id))];
    return { booker, week, weekNo: page.wkNo, everybody: page.blind() || !books.known ? null : books.everybody, working: men.length, wants: rosterTarget(v.archetype, page.C),
      matches: legalPairCount(men.map((r) => r.division)), people: page.mixedGame() ? 'wrestlers' : 'men', looking: v.pool.length };
  };
  const ends = v.roster.filter((r) => r.status === 'active' && !r.leaving && r.deal && r.deal.endsWeek > week).sort((a, b) => a.deal!.endsWeek - b.deal!.endsWeek || b.starPower - a.starPower);
  const desk = deskFiles({ release: d.proposal.release ?? null, sign: d.proposal.hire ?? null, liked: likedProspect(v), terms: ends.map((r) => r.id),
    said: (id, kind) => saidNo(v, id, kind), letter: x.unanswered, looked: looked?.week === week ? looked.id : null });

  const act: FileActions = {
    choose(id, kind) {
      const names = namesFor(o, kind), next = changePick(o, kind, id, !!v.pointLimit);
      // Without points to spend it's one move a week, so another man takes the first one's place.
      const swap: RosterMoves = !v.pointLimit && names.length && !names.includes(id) ? kind === 'hire' ? choices([id], namesFor(o, 'release')) : choices(namesFor(o, 'hire'), [id]) : next;
      page.focusAfter = `office-${names.includes(id) ? 'do' : 'undo'}-${id}`;
      page.setDraft('owner', withMoves(o, swap));
    },
    answerNo(id, kind) {
      page.focusAfter = `office-${saidNo(v, id, kind) === 'now' ? 'no' : 'undo'}-${id}`;
      answerNo(v, id, kind);
      page.save();
      page.render();
    },
    open(id, back) { page.dialogFor = { kind: 'wrestler', id, back }; page.render(); },
  };
  const file = (f: (typeof desk.files)[number]): HTMLElement | null => {
    const m = man(f.id);
    if (!m) return null;
    const c = house(f.id), kind: KeptAsk['kind'] | null = f.role === 'release' ? 'release' : f.role === 'terms' ? null : 'hire', { He } = m.x;
    const words = f.role === 'release' ? releaseFile(m, c) : f.role === 'sign' ? signFile(m, c) : f.role === 'pool' ? poolFile(m, c) : termsFile(m, c);
    const bars: OfficeFile['bars'] = !m.figures ? null : m.ask ? [[`${He}’d cost`, m.figures.cost], [`${He}’d bring in`, m.figures.brings]] : [[`${He}’s paid`, m.figures.cost], ['Brings in', m.figures.brings]];
    return fileCard({ id: m.id, words, kind, small: f.small, bars, state: f.kept ? 'kept' : kind && namesFor(o, kind).includes(m.id) ? 'done' : 'open', dropped: kind ? dropLine(m, kind, booker) : '' }, act);
  };
  const waiting = desk.waiting && man(desk.waiting.id);
  const slim = waiting && desk.waiting ? slimLine({ id: 'office-waiting', who: waiting.id, link: 'Look', linkId: 'office-look', onclick: () => { looked = { week, id: waiting.id }; page.focusAfter = `office-do-${waiting.id}`; page.render(); },
    text: `**${releaseOrSign(desk.waiting.role, booker, waiting)}** ${waiting.figures ? `${rateText(waiting.figures.brings / Math.max(1, waiting.figures.cost))} back for every dollar ${waiting.x.he}${waiting.ask ? '’d cost' : '’s paid'}.` : ''}`.trim() }) : null;
  // A deal about to end keeps a line of its own when his file isn't one of those out.
  const near = ends.filter((r) => r.deal!.endsWeek <= week + SOON && !desk.files.some((f) => f.id === r.id)), next = desk.files.some((f) => f.role === 'terms') ? undefined : near[0], due = next && man(next.id);
  const deal = due ? slimLine({ id: 'office-deal', who: due.id, link: 'Look', linkId: 'office-deal-look', text: dealLine(due, week, near.length - 1), onclick: () => act.open(due.id, 'office-deal-look') }) : null;

  // What he still wants an answer to: not a no this week or before, and not done already.
  const asked = ([[d.proposal.release, 'release'], [d.proposal.hire, 'hire']] as const).filter(([id, kind]) => id && saidNo(v, id, kind) !== 'before');
  const asks = asked.filter(([id, kind]) => !saidNo(v, id!, kind) && !namesFor(o, kind).includes(id!)).length, moves = asks === 1 ? 'one move' : `${asks} moves`;
  const over = !!x.figures?.stopped;
  return h('section', { class: 'of-men', id: 'office-men', 'aria-labelledby': 'men-title' },
    h('header', { class: 'of-men-head', id: 'talent-row' }, h('h3', { id: 'men-title' }, 'The dressing room'),
      h('span', { id: 'office-asks' }, x.letters.length ? (asks ? `A letter, and ${moves}` : 'A letter to answer') : asks ? `${asks === 1 ? 'One move' : moves} to suggest` : asked.length ? 'Answered' : 'No move to suggest'),
      h('button', { type: 'button', class: 'link tap44', id: 'open-roster', onclick: () => x.open('roster') }, `Your ${v.roster.length}`),
      h('button', { type: 'button', class: 'link tap44', id: 'open-talent', onclick: () => x.open('free') }, v.pool.length ? `${v.pool.length} looking for work` : 'Nobody looking for work')),
    x.letters, desk.files.map(file), slim, deal,
    h('div', { class: 'of-left' }, x.figures && v.pointLimit ? promisedBar(x.figures.points, v.pointLimit, x.figures.own) : null,
      x.changes.length || over ? h('p', { class: 'note', id: 'talent-summary' }, x.changes.join(' · '), x.figures ? [x.changes.length ? ' · ' : null, h('span', { class: over ? 'error' : '' }, `Proposed roster · ${x.figures.count} on roster · ${x.figures.privateRaise ? 'raises pending' : `${x.figures.guarantees} a week in guarantees`}`)] : null) : null,
      x.status),
    x.foot);
}
const releaseOrSign = (role: string, booker: string, m: FileMan): string => (role === 'release' ? `${booker} would let ${fileName(m.name)} go.` : `${booker} would sign ${fileName(m.name)}.`);
/** This week's changes to the roster, for the line under the bar. */
export function rosterChanges(v: OwnerView, o: OwnerDraft): string[] {
  const out = namesFor(o, 'release'), stays = (id: string) => !out.includes(id);
  return [...(o.hire ? [`Signing ${moveNames(o, 'hire')}`] : []), ...(o.release ? [`Releasing ${moveNames(o, 'release')}`] : []), ...(o.turns ?? []).filter(stays).map((id) => `Turning ${page.nameOf(id)}`),
    ...v.roster.filter((r) => r.deal && o.raises?.includes(r.id) && stays(r.id)).map((r) => `Raising ${page.nameOf(r.id)} · ${raiseCostLine(page.payLevel(), r.deal!.worth, r.deal!.guarantee, dollars)}`)];
}
