import { portraitSvg } from '../art';
import { dealFiles } from '../biography';
import { closedWeek } from '../books-ledger';
import { openingAssessment, careerFile } from '../career-file';
import { nightLabel, yearName } from '../civil';
import { namesFor } from '../contracts';
import { h, type Child } from '../dom';
import { keptFalls } from '../finish-words';
import { fileHelp } from '../help-copy';
import { contractDue } from '../marks';
import { moveName } from '../moves';
import { beltDecision } from '../official';
import { fileChecks } from '../paper';
import { pairKey } from '../plans';
import { filePotential } from '../potential';
import { drawsBestIn } from '../presence';
import { type MatchLine, promoNightLine, type PromoNight } from '../report';
import { draftOpeningPay } from '../scenarios';
import { signedFixed } from '../signed';
import { programCopy } from '../talent-views';
import { comparisonTable, fileHeads, fileRows } from '../then-now';
import { titleOf } from '../title';
import { lately } from './board-rows';
import { openPlan } from './feud-actions';
import { feudSpot } from './feuds';
import { quarterStars, FINISH_WORDS, grade, Cap, dollars, listNames } from './formatters';
import { type FinishType, STIPULATION_RULES, type Weekday, type PresenceRead, type WrestlerProfile, styleLine, heightText, type DraftContracts, type DraftPool, type Economy, officeDraft, isMaskedRingName, signatureMoveId, presenceRead, type OwnerRosterEntry } from '@payoff/engine';
import { board as page } from './board-page';

/** Only the pool and its terms belong in the unsigned file. */
interface DraftForFile {
  seed: number;
  pool: DraftPool;
  contracts?: DraftContracts;
  rules: { economy: Economy | null };
}

const ledgerStars = (xs: Array<number | null>): string => {
  const v = xs.filter((x): x is number => x !== null);
  if (!v.length) return 'unrated';
  const lo = Math.min(...v), hi = Math.max(...v);
  return `${quarterStars(lo)}${hi > lo ? `–${quarterStars(hi)}` : ''}★ critic`;
};
export const counted = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const LETTER_RANK = (l: string) => 'FEDCBA'.indexOf(l[0]!) * 3 + (l[1] === '+' ? 1 : l[1] === '-' || l[1] === '−' ? -1 : 0);

/** One row of a wrestler's results ledger: a week's loop bouts with one opponent, or one bout on a big night. */
interface LedgerRow { key: string; week: number; kind: string; opp: string; bouts: Array<{ day: string; town: string; result: 'won' | 'lost' | 'none'; finish: string; minutes: number; critic: number | null; blowoff: boolean; title: boolean; belt?: MatchLine['belt']; stip?: MatchLine['stip']; falls?: MatchLine['falls'] }> }
/**
 * The results ledger on a wrestler's file (newest first): a week's loop nights against the same opponent fold into one
 * row; a big night's bout keeps its own. Each night's show type is read from that night, not the week's label.
 */
function ledgerOf(id: string): LedgerRow[] {
  const g = page.game!, name = page.nameOf(id), rows: LedgerRow[] = [], byKey = new Map<string, LedgerRow>();
  for (const rep of g.reports.slice().reverse()) {
    for (const n of rep.nights.slice().reverse()) {
      for (const m of n.matches) {
        const k = m.ids ? m.ids.indexOf(id) : m.a === name ? 0 : m.b === name ? 1 : -1;
        if (k < 0) continue;
        const me = k === 0 ? m.a : m.b, opp = k === 0 ? m.b : m.a;
        const title = n.crew ? !!m.belt : n.kind !== 'loop' && !!rep.title?.some((t) => t.includes(me) && t.includes(opp) && t.includes(n.town));
        const bout = { day: n.day, town: n.town, result: m.winner === null ? 'none' as const : (m.winnerId ? m.winnerId === id : m.winner === me) ? 'won' as const : 'lost' as const, finish: m.finish, minutes: m.minutes, critic: m.critic, blowoff: m.blowoff, title, belt: m.belt, ...(m.stip ? { stip: m.stip } : {}), ...(m.falls ? { falls: m.falls } : {}) };
        const key = n.kind === 'loop' ? `${rep.week}|loop|${opp}` : `${rep.week}|${n.day}|${opp}`;
        const row = byKey.get(key);
        if (row) row.bouts.push(bout);
        else { const r: LedgerRow = { key, week: rep.week, kind: n.kind, opp, bouts: [bout] }; byKey.set(key, r); rows.push(r); }
      }
    }
  }
  for (const r of rows) r.bouts.reverse();
  return rows;
}
/** A ledger bout's finish (D207): the fall score as the result kept it, or the finish beside its stipulation. */
function ledgerFinish(x: LedgerRow['bouts'][number]): string {
  const score = keptFalls({ winner: x.result === 'none' ? null : 'x', finish: x.finish as FinishType, ...(x.falls ? { falls: x.falls } : {}) });
  if (score) return `${STIPULATION_RULES.falls.name.toLowerCase()}, ${score.replace('-', '–')}${decidingFinish(x.finish)}`;
  const f = FINISH_WORDS[x.finish] ?? x.finish;
  return x.stip ? `${f}, ${STIPULATION_RULES[x.stip].name.toLowerCase()}` : f;
}
/** A results table's finish cell (D207): the fall score as the result kept it, or the finish and its stipulation. */
export function decidingFinish(finish: string): string {
  return finish === 'dirty' || finish === 'dq' ? ` · ${FINISH_WORDS[finish]}` : '';
}

function ledgerRow(r: LedgerRow, k: number): HTMLElement {
  const g = page.game!, cal = page.calendarWeek(r.week), nowYear = page.calendarWeek(Math.max(1, g.world.week)).year;
  const b = r.bouts, one = b.length === 1 ? b[0]! : null;
  const when = one ? `${nightLabel(r.week, one.day as Weekday)}${cal.year !== nowYear ? `, ${yearName(cal.year)}` : ''}` : `Week ${cal.weekOfYear}${cal.year !== nowYear ? `, ${yearName(cal.year)}` : ''}`;
  const won = b.filter((x) => x.result === 'won').length, lost = b.filter((x) => x.result === 'lost').length, none = b.length - won - lost;
  const record = one ? (one.result === 'won' ? 'Won' : one.result === 'lost' ? 'Lost' : 'No result')
    : [won ? counted(won, 'win', 'wins') : '', lost ? counted(lost, 'loss', 'losses') : '', none ? counted(none, 'no result', 'no results') : ''].filter(Boolean).join(', ');
  const fins = [...new Set(b.map(ledgerFinish))];
  const finish = one ? ledgerFinish(one) : fins.length === 1 ? `all ${fins[0]}` : fins.map((f) => `${b.filter((x) => ledgerFinish(x) === f).length} ${f}`).join(b.some((x) => x.stip) ? '; ' : ', ');
  const where = one ? `${page.showWord(r.kind)} · ${one.town}` : `${page.showWord(r.kind)} · ${b.length} nights, ${page.spanOf(r.week).replace(/, \d{4}$/, '')}`;
  const marks = [b.some((x) => x.title) ? h('span', { class: 'tf-mark' }, 'Title') : null, b.some((x) => x.blowoff) ? h('span', { class: 'tf-mark' }, 'Blowoff') : null].filter(Boolean);
  const line = [
    h('span', { class: 'tf-when' }, when, h('small', {}, where)),
    h('span', { class: 'tf-opp' }, 'vs. ', page.whoByName(r.opp), ...marks),
    h('span', { class: 'tf-rec' }, record, h('small', {}, `${finish}${one ? ` · ${one.minutes} min` : ''}${one?.belt ? ` · ${beltDecision(one.belt)}` : ''}`)),
    h('span', { class: 'tf-stars num' }, ledgerStars(b.map((x) => x.critic))),
  ];
  const cls = `tf-row${r.kind !== 'loop' ? ' big' : ''}`;
  if (one) return h('li', { class: cls, id: `card-res-${k}` }, h('div', { class: 'tf-line' }, line));
  return h('li', { class: cls, id: `card-res-${k}` }, h('details', {}, h('summary', { class: 'tf-line' }, line),
    h('ol', { class: 'tf-nights' }, b.map((x) => h('li', {}, h('span', {}, `${nightLabel(r.week, x.day as Weekday)}, ${x.town}`),
      h('span', {}, `${x.result === 'won' ? 'won' : x.result === 'lost' ? 'lost' : 'no result'} · ${ledgerFinish(x)} · ${x.minutes} min`),
      h('span', { class: 'num' }, x.critic === null ? 'unrated' : `${quarterStars(x.critic)}★`))))));
}

/**
 * One wrestler's talent file (D161, D164 step 4; I201): a printed sheet in the promotion's folder. The billing first,
 * as the poster has it (portrait, ring name, style, billed from, height, weight), then the office's record, its scouting
 * estimates, his program, a passage from the program and his results. What the office knows, never the truth.
 */
/** The office's words for why it reads a wrestler's TV Presence as it does (D178 slice 2). */
function presenceWhy(read: PresenceRead, he: ReturnType<typeof page.pro>): string {
  return { mask: 'the mask reads on a small screen', look: `${he.his} look carries on camera`, camera: `the camera likes ${he.him}`, flat: `a talker the camera flattens`, plain: 'nothing that stands out on a small screen' }[read.reason];
}
/** His Presence as the office reads it: a letter range until he's been on the air three times, then his letter (D178 slice 2). */
export function presenceLine(read: PresenceRead, he: ReturnType<typeof page.pro>): { grade: string; note: string } {
  const lo = grade(read.low), hi = grade(read.high), left = 3 - read.appearances;
  const on = read.exact ? `seen on the air ${counted(read.appearances, 'time', 'times')}` : read.appearances ? `a closer read after ${counted(left, 'more appearance', 'more appearances')}` : 'a guess until the camera has seen it';
  return { grade: lo === hi ? lo : `${lo}–${hi}`, note: `TV Presence ${lo === hi ? lo : `${lo} to ${hi}`} · ${presenceWhy(read, he)} · ${on}` };
}

const talentField = (label: string, value: Child, fid?: string) => h('div', { class: 'tf-field' }, h('dt', {}, label), h('dd', fid ? { id: fid } : {}, value));
const talentSection = (sid: string, title: string, ...body: Child[]) => h('section', { class: 'tf-sec', id: sid, 'aria-labelledby': `${sid}-h` }, h('h4', { class: 'tf-h', id: `${sid}-h` }, title), ...body);

/** The same billing, life story, spectator copy and booker's voice before and after signing. */
function talentIntro(x: {
  name: string; photo: HTMLElement; pf: WrestlerProfile | null; story?: string; booker: string; assessment: string;
  billingExtra?: Child; programExtra?: Child; afterBilling?: Child;
}): Child[] {
  const { name, pf, story } = x;
  const program = pf && programCopy(pf.blurb).trim();
  return [
    h('header', { class: 'tf-id' },
      h('figure', { class: 'tf-photo' }, x.photo),
      h('div', { class: 'tf-billing' },
        h('h3', { id: 'dialog-title', class: 'tf-name', tabindex: -1 }, name),
        pf ? h('p', { class: 'tf-style', id: 'card-style' }, styleLine(pf), pf.role ? h('span', { class: 'tf-role', id: 'card-role' }, pf.role) : null) : null,
        pf ? h('dl', { class: 'tf-fields', id: 'card-billing' },
          talentField('Billed from', pf.billedFrom, 'card-from'), talentField('Height', heightText(pf.heightIn), 'card-height'), talentField('Weight', `${pf.weightLb} lb`, 'card-weight')) : null,
        x.billingExtra)),
    x.afterBilling ?? null,
    story?.trim() ? talentSection('card-biography', 'What the office knows', h('p', { class: 'tf-bio' }, story)) : null,
    program || x.programExtra ? talentSection('card-program', 'From the program',
      program ? h('p', { class: 'tf-blurb' }, program) : null, x.programExtra) : null,
    talentSection('card-assessment', "The booker's assessment", h('p', {}, h('b', {}, Cap(x.booker)), ` says, “${x.assessment}”`)),
  ];
}

export const draftPayLine = (deal: DraftContracts['terms'][string]) => `${dollars(deal.guarantee)} a week · ${deal.points.toFixed(2)} points`;

/** The unsigned file reads only the frozen pool, even if an earlier game is still loaded. */
// Checking or unchecking a name never reshuffles the pool. Start the year with this very deal.
export function draftFiles(d: DraftForFile) {
  const { pool, seed } = d;
  const opening = new Set(officeDraft(pool, 'booker', d.contracts));
  const people = pool.characters.filter(ch => pool.wrestlers[ch.id]).map((character): Parameters<typeof dealFiles>[0][number] => {
    const candidate = pool.wrestlers[character.id]!, specialist = pool.specialists?.find(s => s.id === character.id);
    return { seed, character, careerMatches: candidate.careerMatches, billedName: candidate.ringName ?? candidate.name, alignment: candidate.alignment,
      talk: candidate.grades.storytelling.value, look: candidate.grades.persona.value,
      ...(specialist ? { role: { kind: 'specialist', skill: specialist.skill } } : {}) };
  }).sort((a, b) => Number(opening.has(b.character.id)) - Number(opening.has(a.character.id)) || a.character.id.localeCompare(b.character.id));
  return dealFiles(people, {}, pool.candidates.map(c => c.id));
}
function draftWrestlerFile(id: string, d: DraftForFile): HTMLElement {
  const { pool } = d;
  const w = pool.wrestlers[id]!, name = w.ringName ?? w.name;
  const file = draftFiles(d).files.get(id);
  const photo = page.raw(portraitSvg(id, 128, { alignment: w.alignment, masked: isMaskedRingName(name), age: page.ageOf(id) }), 'pt');
  const booker = pool.characters.find(c => c.id === pool.staff.booker.id)?.name ?? 'your booker';
  const deal = d.contracts?.terms[id];
  const charge = pool.candidates.find(c => c.id === id)!.charge;
  const terms = deal ? draftPayLine(deal)
    : `${dollars(d.rules.economy ? draftOpeningPay(pool, page.C, d.rules.economy)[id]! : page.C.RETAINER_WEEKLY * 100)} a week · ${dollars(charge)} against the opening allowance`;
  return h('div', { class: 'tf-sheet' },
    talentIntro({ name, photo, pf: file?.profile ?? null, story: file?.background.story, booker, assessment: openingAssessment(w.careerMatches, { key: name, style: file?.profile.style }) }),
    talentSection('card-terms', 'Asking terms', h('p', { class: 'num' }, terms, page.tradeLine(deal))));
}

export function wrestlerFile(id: string, draft: DraftForFile | null): HTMLElement {
  if (draft) return draftWrestlerFile(id, draft);
  const g = page.game!, name = page.nameOf(id), pf = page.profileOf(id), he = page.pro(id);
  const r = page.deskRoster()?.entries.find((x) => x.id === id) ?? page.lastOwnerView?.roster.find((x) => x.id === id) ?? page.lastOwnerView?.pool.find((x) => x.id === id);
  const feud = g.world.relationships.find((x) => x.program && (x.a === id || x.b === id));
  const ledger = ledgerOf(id), SHOWN = 4;
  const background = page.backgroundOf(id);
  const rival = feud ? page.nameOf(feud.a === id ? feud.b : feud.a) : undefined;
  const { assessment, distinction, history } = careerFile({ id, name, level: page.level(), classic: page.classic(),
    reports: g.reports, title: titleOf(g.world), rival, careerMatches: g.world.wrestlers[id]?.careerMatches, style: pf?.style, nameOf: page.nameOf });
  const milestones = (entries: typeof history) => h('ol', { class: 'tf-history' }, entries.map(x =>
    h('li', {}, h('b', {}, x.date), h('span', {}, x.text))));
  // D203. A known signature belongs in the program. It has no grades or controls.
  const move = g.world.promotion?.roster.includes(id) ? signatureMoveId(g.world, id) : null;
  const att = page.attractionOf(id);
  const pot = page.potentialFor(id), potT = pot ? filePotential(pot, page.level(), page.divOfId(id)) : null;
  // TV Presence (D178 slice 2): the office's read, only under the Presence rules and only for his own wrestlers.
  const presR = r && g.world.presence ? presenceRead(g.world, id) : null, presT = presR ? presenceLine(presR, he) : null;
  // Who draws where (D178 slice 2b): the towns where he's the roster's best main event this week.
  const drawsIn = presT && g.world.promotion?.roster.includes(id) ? drawsBestIn(page.drawsNow(), id).map((t) => page.townById(t)?.name ?? t) : [];
  const drawsT = drawsIn.length ? `The best main event on the roster in ${listNames(drawsIn)} this week.` : null;
  const grades = r ? [['Ring', grade(r.est.physicality)], ['Talk', grade(r.est.storytelling)], ['Look', grade(r.est.persona)]] as Array<[string, string]> : [];
  const top = grades.length ? Math.max(...grades.map(([, v]) => LETTER_RANK(v))) : -1;
  const best = grades.filter(([, v]) => LETTER_RANK(v) === top).length === 1 ? grades.find(([, v]) => LETTER_RANK(v) === top)![0] : null;
  const scout = (label: string, value: string, sid: string, isBest = false) => h('div', { class: `tf-grade${isBest ? ' best' : ''}`, id: sid }, h('span', { class: 'tf-k' }, label), h('b', { class: 'tf-v' }, value), isBest ? h('span', { class: 'tf-best' }, `${he.his} best`) : null);
  return h('div', { class: 'tf-sheet' },
    talentIntro({ name, photo: page.face(id, 128), pf, story: background?.story, booker: page.bookerName(), assessment,
      billingExtra: [
        page.tradeLine(r?.deal),
        ((dl) => (dl && contractDue(dl.endsWeek, g.world.week + 1, g.world.wrestlers[id]?.status) ? h('p', { class: 'tf-note', id: 'card-contract' }, page.mark('contract', { week: page.wkNo(dl.endsWeek) })) : null))(r && 'deal' in r ? (r as OwnerRosterEntry).deal : undefined),
        att ? h('p', { class: 'tf-att', id: 'card-attraction' }, `${Cap(att.hook)} · ${g.world.wrestlers[id]!.status === 'departed' ? `${he.his} tour is over (weeks ${att.from}–${att.to})` : page.attractionDates(att, Math.max(g.world.week + 1, att.from))}`) : null,
      ],
      afterBilling: lately(id),
      programExtra: distinction || move ? [
        distinction ? h('b', {}, distinction) : null,
        move ? h('div', { id: 'card-move' }, h('span', { class: 'tf-h' }, 'Signature move'), ' ',
          h('b', { id: 'card-move-name' }, Cap(moveName(move)))) : null,
      ] : null,
    }),
    talentSection('card-history', 'Career history', history.length ? [
      milestones(history.slice(0, SHOWN)),
      history.length > SHOWN ? h('details', { class: 'tf-all' },
        h('summary', {}, `Earlier milestones (${history.length - SHOWN})`), milestones(history.slice(SHOWN))) : null,
    ] : h('p', { class: 'tf-note' }, 'No career milestones on file yet.')),
    r ? talentSection('card-file', 'Office record', h('dl', { class: 'tf-fields tf-record' },
      talentField('Legal name', r.legalName ?? name, 'card-legal'), talentField('Age', r.age !== undefined ? String(r.age) : '—', 'card-age'),
      talentField('Alignment', r.alignment ? Cap(r.alignment) : 'Unsigned', 'card-alignment'), talentField('Record', r.record ? Cap(r.record === 'doubts' ? 'mixed' : r.record) : '—', 'card-record'),
      talentField('Drawing Power', String(Math.round(r.starPower)), 'card-sp'),
      r.status !== 'active' ? talentField('Status', Cap(page.statusWord(id, r.status)), 'card-status') : null),
      page.helpCard('file-help', 'How to read this file', fileHelp(name)))
      : talentSection('card-file', 'Office record', h('p', { class: 'tf-note' }, `${he.He} isn't on your books.`)),
    r ? talentSection('card-scouting', 'Scouting estimates',
      h('div', { class: 'tf-scout' },
        grades.map(([k, v]) => scout(k, v, `card-${k.toLowerCase()}`, best === k)),
        presT ? scout('Presence', presT.grade, 'card-presence') : null),
      presT ? h('p', { class: 'tf-note', id: 'file-presence' }, presT.note) : null,
      drawsT ? h('p', { class: 'tf-note', id: 'file-draws' }, drawsT) : null,
      potT ? h('details', { class: 'tf-all', id: 'card-potential' },
        h('summary', { id: 'file-potential' }, potT.line), h('p', { class: 'tf-note', id: 'file-progress' }, potT.detail)) : null) : null,
    r && (g.openings?.files[id] || namesFor(g.answers.owner, 'hire').includes(id))
      ? talentSection('card-then', 'Then and now', comparisonTable('Talent since signing', fileHeads, fileRows(g, r, page.flatPay(g)))) : null,
    talentSection('card-feud', 'Current program', feud
      ? h('div', { class: 'tf-program' }, h('p', {}, h('b', {}, rival), ` · ${counted(feud.program!.weeks, 'week', 'weeks')} completed`),
        h('button', { class: 'tf-btn', id: 'card-view-feud', onclick: () => { page.view = 'feuds'; page.dialogFor = null; page.feudOpen = pairKey(feud.a, feud.b); page.focusAfter = feudSpot(feud.a, feud.b, 'toggle'); page.render(); } }, 'View feud'))
      : h('p', { class: 'tf-note' }, 'No running feud.')),
    ((x) => (x ? talentSection('card-cards', 'Picture cards', x) : null))(page.cardPrintings(id)),
    talentSection('card-results', 'Recent results',
      ledger.length ? [
        h('ol', { class: 'tf-ledger' }, ledger.slice(0, SHOWN).map((x, k) => ledgerRow(x, k))),
        ledger.length > SHOWN ? h('details', { class: 'tf-all', id: 'card-all-results' }, h('summary', {}, `All results (${ledger.length - SHOWN} more)`),
          h('ol', { class: 'tf-ledger' }, ledger.slice(SHOWN).map((x, k) => ledgerRow(x, k + SHOWN)))) : null,
        h('p', { class: 'tf-note' }, 'Stars are the ringside critic\'s. A row with several nights opens to each.')]
        : h('p', { class: 'tf-note' }, 'No matches on your cards yet.')),
    // His promos (D211): the last six, and what his talking did to his Face and Heel grades over the last eight weeks.
    ((ps) => (ps.length ? talentSection('card-promos', 'Promos',
      h('ol', { class: 'tf-ledger', id: 'card-promo-list' }, ps.slice(0, 6).map((x, k) => h('li', { id: `card-promo-${k}` },
        h('b', {}, closedWeek(x.week, !!page.calendarWeek(x.week).quietMonday, page.calendarWeek(x.week).year !== page.calendarWeek(g.world.week).year)), ` · ${x.p.focus === 'self' ? 'a self-promo' : 'sold the match'} · ${x.p.tone === 'over' ? 'to get over' : 'for heat'} · `,
        h('span', { class: x.p.ran ? '' : 'note' }, promoNightLine(x.p, page.level()))))),
      promoGradesNote(ps, r, he)) : null))(promosOf(id)),
    (({ latest, kept }) => (latest || kept.length ? talentSection('card-pay', 'Pay',
      latest ? page.filePayItem(latest, 'card-pay-last', true) : null,
      kept.length ? h('div', { class: 'pp-kept', id: 'card-keepsakes' }, h('p', { class: 'tf-note' }, 'Kept in the file'),
        kept.map((k, i) => page.filePayItem(k, `card-keep-${i}`, false))) : null) : null))(fileChecks(g.pay, id)),
    g.world.promotion?.roster.includes(id) && g.world.week + 1 <= page.horizon()
      ? h('footer', { class: 'tf-foot' }, h('button', { class: 'tf-btn', id: `pin-${id}`, onclick: () => openPlan(page, [id]) }, page.ic('flag', 13), 'Pin a plan')) : null);
}

/** A wrestler's promos (D211) from the reports, newest first, once a week each (a loop promo runs on several nights). */
function promosOf(id: string): Array<{ week: number; p: PromoNight }> {
  const out: Array<{ week: number; p: PromoNight }> = [];
  for (const r of page.game!.reports.slice().reverse()) {
    const seen = new Map<string, PromoNight>();
    for (const n of r.nights) for (const p of n.promos ?? []) if (p.wrestlerId === id) { const had = seen.get(p.segmentId); if (!had || (!had.ran && p.ran)) seen.set(p.segmentId, p); }
    for (const p of seen.values()) out.push({ week: r.week, p });
  }
  return out;
}
/**
 * His Face and Heel grades now, and what his promos of the last eight weeks put on them (D211): numbers on Easy and Normal,
 * the direction only on Hard.
 */
function promoGradesNote(ps: ReadonlyArray<{ week: number; p: PromoNight }>, r: OwnerRosterEntry | undefined, he: ReturnType<typeof page.pro>): HTMLElement {
  const since = page.game!.world.week - 8, recent = ps.filter((x) => x.week > since && x.p.ran);
  const face = recent.reduce((a, x) => a + x.p.face, 0), heel = recent.reduce((a, x) => a + x.p.heel, 0);
  const now = r?.sides ? `Face ${grade(r.sides.face)}, Heel ${grade(r.sides.heel)} now. ` : '';
  const num = (x: number) => signedFixed(x, 2);
  const way = (x: number) => (Math.abs(x) < 0.005 ? 'unchanged' : x > 0 ? 'up' : 'down');
  const did = !recent.length ? 'No promos in the last eight weeks.'
    : page.level() === 'hard' ? `${he.His} promos of the last eight weeks pushed ${he.his} Face grade ${way(face)} and ${he.his} Heel grade ${way(heel)}.`
      : `${he.His} promos of the last eight weeks · Face ${num(face)}, Heel ${num(heel)}.`;
  return h('p', { class: 'tf-note', id: 'card-promo-grades' }, now, did);
}
