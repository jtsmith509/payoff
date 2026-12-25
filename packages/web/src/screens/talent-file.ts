import { portraitSvg } from '../art';
import { dealFiles } from '../biography';
import { closedWeek } from '../books-ledger';
import { openingAssessment, careerFile } from '../career-file';
import { dateLong, morningAfter, nightDate, yearName } from '../civil';
import { namesFor } from '../contracts';
import { h, type Child } from '../dom';
import { fileBouts, pairFeuds, peakStars, ratings, recordSeasons, seasonOfWeek, tally, type FileBout } from '../records';
import { fileHelp } from '../help-copy';
import { contractDue } from '../marks';
import { moveName } from '../moves';
import { officialResult } from '../official';
import { fileChecks } from '../paper';
import { pairKey } from '../plans';
import { filePotential } from '../potential';
import { drawsBestIn } from '../presence';
import { type MatchLine, nightRows, promoNightLine, type PromoNight } from '../report';
import { draftOpeningPay } from '../scenarios';
import { signedFixed } from '../signed';
import { programCopy } from '../talent-views';
import { comparisonTable, fileHeads, fileRows } from '../then-now';
import { titleOf } from '../title';
import { lately } from './board-rows';
import { openPlan } from './feud-actions';
import { starText, FINISH_WORDS, grade, Cap, dollars, listNames } from './formatters';
import { type Weekday, type PresenceRead, type WrestlerProfile, styleLine, heightText, type DraftContracts, type DraftPool, type Economy, officeDraft, isMaskedRingName, signatureMoveId, presenceRead, type OwnerRosterEntry } from '@payoff/engine';
import { board as page } from './board-page';

/** Only the pool and its terms belong in the unsigned file. */
interface DraftForFile {
  seed: number;
  pool: DraftPool;
  contracts?: DraftContracts;
  rules: { economy: Economy | null };
}

export const counted = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const LETTER_RANK = (l: string) => 'FEDCBA'.indexOf(l[0]!) * 3 + (l[1] === '+' ? 1 : l[1] === '-' || l[1] === '−' ? -1 : 0);

export function decidingFinish(finish: string): string {
  return finish === 'dirty' || finish === 'dq' ? ` · ${FINISH_WORDS[finish]}` : '';
}

const date = (x: FileBout) => dateLong(nightDate(x.week, x.n.day as Weekday));
// Build older rows and full cards only on their first opening, including keyboard activation.
const fold = (label: Child, body: () => Child, id?: string) => {
  const el = h('details', { id, class: 'tf-all', ontoggle: () => {
    if (el.childElementCount === 1) el.append(h('div', {}, body()));
  } }, h('summary', { style: 'min-height:44px' }, label));
  return el;
};
const result = (m: MatchLine) => `${m.blowoff ? 'Blowoff · ' : ''}${officialResult(m, 'press')} · ${starText(m.critic)} critic · ${starText(m.official)} official`;

// A saved night is also its full card. This stays usable even where packing discarded booking IDs.
const night = (x: FileBout, prefix = '') => fold(prefix + date(x) + ' · ' + x.n.town + (prefix ? '' : ' · ' + result(x.m)), () =>
  nightRows(x.n).map(line => line.kind === 'promo' ? h('p', {}, promoNightLine(line.p, page.level())) :
    h(line.m === x.m ? 'strong' : 'p', {}, result(line.m))));

function recent(id: string, file: FileBout[]) {
  const groups = new Map<string, FileBout[]>();
  for (const x of file) {
    const k = x.week + '|' + (x.n.kind === 'loop' ? 'loop' : x.n.day) + '|' + x.opp;
    const group = groups.get(k);
    if (group) group.push(x);
    else groups.set(k, [x]);
  }
  const rows = [...groups.values()].reverse();
  const list = (part: FileBout[][]) => h('ol', { class: 'tf-ledger' }, part.map(xs => {
    const x = xs[0]!, { week, m, opp } = x;
    const r = tally(xs, id);
    return h('li', { class: 'tf-row' }, xs.length === 1 ? night(x) :
      h('details', {}, h('summary', { class: 'tf-line' },
        h('span', { class: 'tf-when' }, page.spanOf(week), h('small', {}, `Loop · ${xs.length} nights`)),
        h('span', { class: 'tf-opp' }, 'vs. ', page.who(opp, m.ids![0] === id ? m.b : m.a)),
        h('span', { class: 'tf-rec' }, `${r.wins} W · ${r.losses} L · ${r.draws} D`),
        h('span', { class: 'tf-stars' }, starText(ratings(xs, 'critic').average), ' critic')),
      h('ol', { class: 'tf-nights' }, xs.map(y => h('li', {}, h('span', { style: 'grid-column:1/-1' }, night(y)))))));
  }));
  return !rows.length ? 'No matches on your cards yet.' : [
    list(rows.slice(0, 4)), rows.length > 4 && fold(`All results (${rows.length - 4} more)`, () => list(rows.slice(4)), 'card-all-results')];
}

function picker(label: string, entries: [string, string][], show: (value: string) => Child) {
  const body = h('div', {}, show(''));
  return h('div', {}, h('label', {}, label, ' ', h('select', {
    'aria-label': label, style: 'width:100%;min-height:44px',
    onchange: (e: Event) => body.replaceChildren(h('div', {}, show((e.target as HTMLSelectElement).value))),
  }, entries.map(([value, text]) => h('option', { value }, text)))), body);
}
const row = (label: string, text: Child) => h('li', {}, h('b', {}, label), h('div', {}, text));
const historyList = (...lines: Child[]) => h('ol', { class: 'tf-history' }, lines);
const summary = (bouts: FileBout[]) => (['official', 'critic'] as const).map(by => {
  const { count, best, average, four, five } = ratings(bouts, by);
  return row(Cap(by), [`Average ${starText(average)} · ${count} rated · ${four} at 4★ or better · ${five} at 5★`,
    best && night(best, 'Best · ' + starText(best.m[by]) + ' · ')]);
});

function headToHead(pair: FileBout[]) {
  const ids = [...pair[0]!.m.ids!].sort();
  const feuds = pairFeuds(page.game!, pair, page.programNow(ids[0]!, ids[1]!)?.startWeek);
  const show = (k: string) => {
    const feud = k && feuds[+k];
    const bouts = feud ? feud.bouts : pair;
    if (!bouts.length) return 'No meetings on file.';
    const first = bouts[0]!, last = bouts.at(-1)!, totals = tally(bouts, ids[0]!);
    return h('div', { id: 'card-pair' }, feud && (feud.start ? 'From ' + dateLong(page.openDate(feud.start)) : 'Start unknown'), historyList(ids.map(id => {
      const r = tally(bouts, id);
      return row(page.nameOf(id), `Wins ${r.wins} · ${r.clean} clean · ${r.dirty} dirty · ${r.dq} by DQ · ${r.disqualified} DQ losses`);
    }), row('Meetings', `${bouts.length} · ${date(first)} to ${date(last)} · largest crowd ${totals.high}`),
    row('Results', `Draws ${totals.draws} · no contests ${totals.nc} · title matches ${totals.titles}`), summary(bouts)), bouts.map(x => night(x)));
  };
  return !feuds.length ? show('') : picker('Feud', [['', 'All meetings'], ...feuds.map((f, i): [string, string] =>
    [String(i), Cap(f.how) + ' · ' + dateLong(morningAfter(f.week))])], show);
}

// Career totals follow the selected season. The series and the title lineage always span
// the whole file so a season boundary cannot cut a feud or a reign in two.
function career(id: string, file: FileBout[]) {
  const g = page.game!, t = titleOf(g.world);
  const reigns = t?.lineage.filter(r => r.holder === id) ?? [];
  const titles = file.filter(x => x.m.belt);
  const weeks = reigns.map(r => (r.ended ?? g.world.week) - r.won);
  const opponents = [...new Set(file.map(x => x.opp))];
  return [
    h('small', {}, 'Our cards only, with both wrestlers identified.'),
    picker('Season', [['', 'All seasons'], ...recordSeasons(g.reports, g.stars).reverse().map((y): [string, string] => [String(y), yearName(y)])], y => {
      const bouts = file.filter(x => !y || seasonOfWeek(x.week) === +y);
      const r = tally(bouts, id);
      const p = peakStars(g.stars, y ? { season: +y } : 'all', Infinity).find(x => x.id === id);
      return historyList(
        bouts.length ? [
          row(counted(bouts.length, 'bout', 'bouts'), `Wins ${r.wins} · losses ${r.losses} · draws ${r.draws} · no contests ${r.nc}`),
          row('Main events', `${r.main} · ${r.sold} sellouts · biggest crowd ${r.house || '—'}`),
          row('Title matches', `${r.titles} · challenges ${r.challenges} (${r.challenges - r.reigns} unsuccessful) · reigns ${r.reigns} · defenses ${r.defenses}`),
          row('Minutes', `${(r.minutes / bouts.length).toFixed(1)} average · ${r.longest} longest`), summary(bouts),
        ] : row('On file', 'No bouts for this promotion.'),
        p && row('Peak Drawing Power', p.sp + ' · ' + dateLong(p.week ? morningAfter(p.week) : page.openDate(1))));
    }),
    file.length > 0 && picker('Head to head', [['', 'Choose opponent'], ...opponents.map((o): [string, string] => [o, page.nameOf(o)])],
      o => o && headToHead(file.filter(x => x.opp === o))),
    t && reigns.length > 0 && h('div', { id: 'card-reigns' }, h('button', { class: 'tf-btn', onclick: () => {
      page.openFile('books'); document.getElementById('lineage')?.focus();
    } }, t.name + ' · Lineage'), h('p', {}, `Reigns ${weeks.length} · weeks held ${weeks.reduce((sum, w) => sum + w)} · shortest ${Math.min(...weeks)} · longest ${Math.max(...weeks)}`),
    reigns.map((r, i) => {
      const end = r.ended ? (r.endedBy === 'lost' ? 'lost' : 'vacant · ' + r.endedBy) + ' · ' + page.spanOf(r.ended)
        : 'reigning · ' + dateLong(morningAfter(g.world.week));
      return fold(`${dateLong(nightDate(r.won, r.day))} · weeks ${weeks[i]} · defenses ${r.defenses} · ${end}`, () => {
        const bouts = titles.filter(x => x.week >= r.won && x.week <= (r.ended ?? g.world.week));
        return [bouts.length < 1 + r.defenses + Number(r.endedBy === 'lost') && 'Some title results are missing.', bouts.map(x => night(x))];
      });
    }), historyList(summary(titles))),
  ];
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
  const file = fileBouts(g.reports, id), SHOWN = 4;
  const background = page.backgroundOf(id);
  const rival = feud ? page.nameOf(feud.a === id ? feud.b : feud.a) : undefined;
  const { assessment, distinction, history } = careerFile({ id, name, level: page.level(), classic: page.classic(),
    reports: g.reports, title: titleOf(g.world), rival, careerMatches: g.world.wrestlers[id]?.careerMatches, style: pf?.style, nameOf: page.nameOf });
  const milestones = (entries: typeof history) => historyList(entries.map(x => row(x.date, x.text)));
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
      history.length > SHOWN && fold(`Earlier milestones (${history.length - SHOWN})`, () => milestones(history.slice(SHOWN))),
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
        h('button', { class: 'tf-btn', id: 'card-view-feud', onclick: () => { page.view = 'feuds'; page.dialogFor = null; page.feudOpen = pairKey(feud.a, feud.b); page.focusAfter = `feud-toggle-${feud.a}-${feud.b}`; page.render(); } }, 'View feud'))
      : h('p', { class: 'tf-note' }, 'No running feud.')),
    ((x) => (x ? talentSection('card-cards', 'Picture cards', x) : null))(page.cardPrintings(id)),
    talentSection('card-results', 'Recent results', recent(id, file)),
    talentSection('card-career', 'Career record', career(id, file)),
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
