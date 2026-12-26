import { portraitSvg } from '../art';
import { dealFiles } from '../biography';
import { closedWeek } from '../books-ledger';
import { openingAssessment, careerFile } from '../career-file';
import { dateLong, morningAfter, nightLabel, nightDate, yearName } from '../civil';
import { namesFor } from '../contracts';
import { h, type Child } from '../dom';
import { fileBouts, pairFeuds, peakStars, ratings, recordSeasons, seasonOfWeek, tally, type FileBout } from '../records';
import { keptFalls } from '../finish-words';
import { fileHelp } from '../help-copy';
import { contractDue } from '../marks';
import { moveName } from '../moves';
import { beltDecision, officialResult } from '../official';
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

export const counted = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const LETTER_RANK = (l: string) => 'FEDCBA'.indexOf(l[0]!) * 3 + (l[1] === '+' ? 1 : l[1] === '-' || l[1] === '−' ? -1 : 0);

export function decidingFinish(finish: string): string {
  return finish === 'dirty' || finish === 'dq' ? ` · ${FINISH_WORDS[finish]}` : '';
}

const num = (n: number) => n.toLocaleString('en-US');
const count = (n: number, one: string, many = one + 's') => n ? num(n) + ' ' + (n === 1 ? one : many) : '';
const stars = (v: number | null) => v === null ? 'unrated' : quarterStars(v) + '★';
const date = (x: FileBout) => dateLong(nightDate(x.week, x.n.day as Weekday));

// Build older rows and full cards only on their first opening, including keyboard activation.
const fold = (label: Child, body: () => Child, id?: string, line?: string) => {
  const el = h('details', { id, class: line ? undefined : 'tf-all', ontoggle: () => {
    if (el.hasAttribute('open') && el.childElementCount === 1) el.append(h('div', {}, body()));
  } }, h('summary', { class: line, style: 'min-height:44px' }, label));
  return el;
};
const result = (m: MatchLine) => `${m.blowoff ? 'Blowoff · ' : ''}${officialResult(m, 'press')} · ${stars(m.critic)} critic · ${stars(m.official)} official`;

// Use the exact match on the saved night. Several nights can share a booking ID.
const card = (x: FileBout) => h('div', { class: 'tf-card' },
  nightRows(x.n).map(line => line.kind === 'promo' ? h('p', {}, promoNightLine(line.p, page.level())) :
    h(line.m === x.m ? 'strong' : 'p', {}, result(line.m))));
const night = (x: FileBout, prefix = '') => fold(prefix + date(x) + ' · ' + x.n.town + (prefix ? '' : ' · ' + result(x.m)), () => card(x));

const ledgerStars = (xs: Array<number | null>): string => {
  const v = xs.filter((x): x is number => x !== null);
  if (!v.length) return 'unrated';
  const lo = Math.min(...v), hi = Math.max(...v);
  return `${quarterStars(lo)}${hi > lo ? `–${quarterStars(hi)}` : ''}★ critic`;
};

/** A ledger bout's finish (D207): the fall score as the result kept it, or the finish beside its stipulation. */
function ledgerFinish(x: MatchLine): string {
  const score = keptFalls({ winner: x.winner, finish: x.finish as FinishType, falls: x.falls });
  if (score) return `${STIPULATION_RULES.falls.name.toLowerCase()}, ${score.replace('-', '–')}${decidingFinish(x.finish)}`;
  const f = FINISH_WORDS[x.finish] ?? x.finish;
  return x.stip ? `${f}, ${STIPULATION_RULES[x.stip].name.toLowerCase()}` : f;
}

// Keep the printed ledger's words and column order in both places. Only a loop
// folds several performances together. A replacement has a different opponent ID.
function groupsOf(file: FileBout[]) {
  const groups = new Map<string, FileBout[]>();
  for (const x of file) {
    const k = x.n.kind === 'loop' ? x.week + '|' + x.opp : String(groups.size);
    const group = groups.get(k);
    if (group) group.push(x);
    else groups.set(k, [x]);
  }
  return [...groups.values()].reverse();
}

function ledger(id: string, groups: FileBout[][], offset?: number) {
  return h('ol', { class: 'tf-ledger' }, groups.map((xs, i) => {
    const first = xs[0]!, { week, m, opp, n } = first;
    const cal = page.calendarWeek(week);
    const suffix = cal.year === seasonOfWeek(page.game!.world.week) ? '' : ', ' + yearName(cal.year);
    const one = xs.length === 1;
    const when = one ? nightLabel(week, n.day as Weekday) : 'Week ' + cal.weekOfYear;
    const where = one ? n.town : `${xs.length} nights, ${page.spanOf(week).replace(/, \d{4}$/, '')}`;
    const outcome = (x: FileBout) => !x.winner ? 'no result' : x.winner === id ? 'won' : 'lost';
    const { wins, losses } = tally(xs, id);
    const record = one ? Cap(outcome(first)) : [count(wins, 'win'), count(losses, 'loss', 'losses'), count(xs.length - wins - losses, 'no result')].filter(Boolean).join(', ');
    const finishes = xs.map(x => ledgerFinish(x.m));
    const kinds = [...new Set(finishes)];
    const finish = one ? finishes[0] + ' · ' + m.minutes + ' min' + (m.belt ? ' · ' + beltDecision(m.belt) : '')
      : kinds.length === 1 ? 'all ' + kinds[0] : kinds.map(f => finishes.filter(y => y === f).length + ' ' + f).join(xs.some(x => x.m.stip) ? '; ' : ', ');
    // Early reports marked a title night in prose. Preserve that badge without inferring a belt ruling.
    const title = xs.some(x => x.m.belt) || (!n.crew && n.kind !== 'loop' && page.game!.reports.find(r => r.week === week)
      ?.title?.some(text => text.includes(m.a) && text.includes(m.b) && text.includes(n.town)));
    const mark = (text: string) => h('span', { class: 'tf-mark' }, text);
    const line = [
      h('span', { class: 'tf-when' }, when + suffix, h('small', {}, page.showWord(n.kind) + ' · ' + where)),
      h('span', { class: 'tf-opp' }, 'vs. ', page.who(opp, m.ids![0] === id ? m.b : m.a),
        title && mark('Title'), xs.some(x => x.m.blowoff) && mark('Blowoff')),
      h('span', { class: 'tf-rec' }, record, h('small', {}, finish)),
      h('span', { class: 'tf-stars num' }, ledgerStars(xs.map(x => x.m.critic))),
    ];
    return h('li', { class: n.kind === 'loop' ? 'tf-row' : 'tf-row big', id: offset === undefined ? undefined : 'card-res-' + (offset + i) },
      one ? fold(line, () => card(first), undefined, 'tf-line') :
        h('details', {}, h('summary', { class: 'tf-line' }, line),
          h('ol', { class: 'tf-nights' }, xs.map((x, j) => h('li', {}, fold([
            h('span', {}, nightLabel(week, x.n.day as Weekday) + ', ' + x.n.town),
            h('span', {}, outcome(x) + ' · ' + finishes[j] + ' · ' + x.m.minutes + ' min'),
            h('span', { class: 'num' }, stars(x.m.critic)),
          ], () => card(x), undefined, 'tf-stop'))))));
  }));
}

function recent(id: string, file: FileBout[]) {
  const groups = groupsOf(file);
  return !groups.length ? h('p', { class: 'tf-note' }, 'No matches on your cards yet.') : [
    ledger(id, groups.slice(0, 4), 0),
    groups.length > 4 && fold(`All results (${num(groups.length - 4)} more)`, () => ledger(id, groups.slice(4), 4), 'card-all-results'),
    h('p', { class: 'tf-note' }, "Stars are the ringside critic's. A row with several nights opens to each.")];
}

// These rules travel with the file and apply only to its results and record.
const fileStyles = `
#card-results,#card-career {min-width:0;overflow-wrap:anywhere;grid-template-columns:minmax(0,1fr)}
.tf-pick,.tf-pick label {display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.tf-pick {border-bottom:1px solid var(--tf-rule);padding:6px 0;justify-content:space-between}
.tf-pick .tf-h {border:0;padding:0}
.tf-pick select,.tf-pick label {min-width:0;max-width:100%;min-height:44px}
#card-career p {margin:5px 0}
#card-career .tf-history {margin-top:8px;border-block:1px solid var(--tf-rule)}
#card-career .tf-all>summary {font-size:inherit;font-weight:500;cursor:pointer;padding:10px 0}
.tf-figures,.tf-pair {display:flex;text-align:center;justify-content:center;align-items:start;color:var(--tf-navy);margin:12px 0}
.tf-figures {background:var(--tf-cream);border-block:2px solid;flex-wrap:wrap;padding:12px 0;row-gap:12px}
.tf-figures span {flex:1 0 24%;min-width:4.5em}
.tf-figures span+span {border-left:1px solid var(--tf-rule)}
.tf-figures b {display:block;font-size:clamp(34px,8vw,52px)}
.tf-pair {display:grid;grid-template-columns:1fr auto 1fr;column-gap:8px;align-items:stretch}
.tf-pair i,.tf-year,.tf-pair b {font:800 24px/1.1 var(--display);text-transform:uppercase}
.tf-pair i,.tf-year {color:var(--tf-ox)}
.tf-pair i {grid-column:2;grid-row:1;align-self:center}
.tf-year {margin:14px 0 0;border-bottom:2px solid}
.tf-pair [data-corner] {min-width:0;grid-row:1/5;display:grid;grid-template-rows:subgrid}
.tf-pair [data-corner]:last-child {grid-column:3}
.tf-short {display:none}
.tf-pair .ww-bust {width:min(100%,190px);aspect-ratio:1;margin:auto;border:5px solid var(--tf-cream);box-shadow:0 1px 3px #0005}
.tf-pair [data-corner]:last-child .ww-bust {transform:scaleX(-1)}
.tf-pair b {align-self:center;margin:8px 0}
.tf-pair .tf-v {font-size:28px;color:var(--tf-ox);margin-bottom:4px}
.tf-card {padding:8px 12px;margin:0 0 8px;background:var(--tf-cream);line-height:1.45}
.tf-card strong {color:var(--tf-ox)}
.tf-card p {margin:5px 0}
.tf-stop {min-height:44px;display:grid;align-items:center;grid-template-columns:1fr 1fr auto;gap:8px;cursor:pointer}
.tf-stop span:first-child:before {content:'▸ ';color:var(--tf-ox)}
details[open]>.tf-stop span:first-child:before {content:'▾ '}
.tf-nights li {display:block}
.tf-line {min-height:44px;grid-template-columns:min(10.5em,24%) minmax(0,1fr) fit-content(28%) min(8.5em,24%)}
.tf-line .name {max-width:100%;overflow-wrap:anywhere}
@media(max-width:700px){
  .tf-pick label,.tf-pick select {width:100%}
  .tf-pick label {gap:6px}
  .tf-long {display:none}
  .tf-short {display:inline}
  .tf-line {grid-template-columns:minmax(0,1fr) fit-content(50%);grid-template-areas:"when stars" "opp rec"}
  .tf-stop {grid-template-columns:1fr auto;gap:2px 6px}
  .tf-stop span:nth-child(2) {grid-area:2/1/3/3}
}
`;

function picker(label: string, entries: [string, string][], show: (value: string) => Child) {
  const body = h('div', {}, show(''));
  const select = h('select', {
    'aria-label': label,
    onchange: (e: Event) => body.replaceChildren(h('div', {}, show((e.target as HTMLSelectElement).value))),
  }, entries.map(([value, text]) => h('option', { value }, text)));
  return [h('div', { class: 'tf-pick' },
    label === 'Season' && h('h4', { class: 'tf-h', id: 'card-career-h' }, 'Career record'),
    h('label', {}, h('span', { class: label === 'Season' ? '' : 'tf-h' }, label), select)), body];
}

const row = (label: string, text: Child) => h('li', {}, h('b', {}, label), h('div', {}, text));
const historyList = (...lines: Child[]) => h('ol', { class: 'tf-history' }, lines);
const summary = (bouts: FileBout[]) => (['official', 'critic'] as const).map(by => {
  const { count: rated, best, average, four, five } = ratings(bouts, by);
  return best && row(Cap(by), [
    ['Average ' + average!.toFixed(1) + '★', num(rated) + ' rated', four && num(four) + ' at 4★ or better', five ? num(five) + ' at 5★' : ''].filter(Boolean).join(' · '),
    night(best, 'Best · ' + stars(best.m[by]) + ' · ')]);
});

function corner(bouts: FileBout[], id: string) {
  const r = tally(bouts, id);
  const wins = [r.clean && num(r.clean) + ' clean', r.dirty && num(r.dirty) + ' dirty'].filter(Boolean).join(', ');
  return h('div', { 'data-corner': id },
    h('div', { class: 'ww-bust', 'aria-hidden': 'true' }, page.bustOf(id)),
    h('b', {}, page.nameOf(id)),
    h('div', { class: 'tf-v' }, count(r.wins, 'win') || 'Winless'),
    h('div', {}, wins, !!r.dq && [wins && ', ', num(r.dq) + ' by ', h('span', { class: 'tf-long' }, 'disqualification'), h('span', { class: 'tf-short' }, 'DQ')],
      !!r.disqualified && h('div', {}, count(r.disqualified, 'DQ loss', 'DQ losses'))));
}

function headToHead(id: string, pair: FileBout[]) {
  const opp = pair[0]!.opp;
  const feuds = pairFeuds(page.game!, pair, page.programNow(id, opp)?.startWeek);
  const show = (k: string) => {
    const feud = k && feuds[+k];
    const bouts = feud ? feud.bouts : pair;
    if (!bouts.length) return 'No meetings on file.';
    const first = bouts[0]!, last = bouts.at(-1)!, totals = tally(bouts, id);
    const groups = groupsOf(bouts);
    const yearOf = (xs: FileBout[]) => seasonOfWeek(xs[0]!.week);
    return h('div', { id: 'card-pair' },
      h('div', { class: 'tf-pair' }, corner(bouts, id), h('i', {}, 'vs.'), corner(bouts, opp)),
      feud && (feud.start ? 'From ' + dateLong(page.openDate(feud.start)) : 'Start unknown'),
      h('p', { class: 'tf-meetings' }, h('b', {}, count(bouts.length, 'meeting')), ' · ', date(first), first !== last && ' to ' + date(last)),
      [count(totals.draws, 'draw'), count(totals.nc, 'no contest'), count(totals.titles, 'title match', 'title matches'),
        totals.high && 'Largest crowd ' + num(totals.high)].filter(Boolean).join(' · '),
      historyList(summary(bouts)),
      [...new Set(groups.map(yearOf))].map(year => [
        h('h5', { class: 'tf-year' }, yearName(year)),
        ledger(id, groups.filter(xs => yearOf(xs) === year)),
      ]));
  };
  return !feuds.length ? show('') : picker('Feud', [['', 'All meetings'], ...feuds.map((f, i): [string, string] =>
    [String(i), Cap(f.how) + ' · ' + dateLong(morningAfter(f.week))])], show);
}

function seasonRecord(id: string, bouts: FileBout[], year: string) {
  const peak = peakStars(page.game!.stars, year ? { season: +year } : 'all', Infinity).find(x => x.id === id);
  const power = peak && h('p', {}, 'Drawing Power peaked at ', h('b', {}, num(peak.sp)), ' on ', dateLong(peak.week ? morningAfter(peak.week) : page.openDate(1)), '.');
  if (!bouts.length) return [h('p', {}, year ? 'No bouts here that season.' : 'The record starts with the first bout here.'), power];
  const r = tally(bouts, id);
  const crowd = r.house && bouts.find(x => x.m.slot === 'main' && x.n.attendance === r.house);
  const figure = (n: number, word: string) => !!n && h('span', {}, h('b', { class: 'tf-v' }, num(n)), word);
  return [
    h('p', {}, 'Our cards show ', h('b', {}, count(bouts.length, 'bout')), ' with both wrestlers identified.'),
    h('div', { class: 'tf-figures' }, figure(r.wins, 'won'), figure(r.losses, 'lost'), figure(r.draws, 'drawn'), figure(r.nc, r.nc === 1 ? 'no contest' : 'no contests')),
    !!r.main && h('p', {}, 'Headlined ', h('b', {}, count(r.main, 'time')), !!r.sold && ' and sold out ' + num(r.sold), '.'),
    !!crowd && fold(['Biggest crowd ', h('b', {}, num(r.house)), ' at ', crowd.n.town, ' on ', date(crowd)], () => card(crowd)),
    power,
    !!r.titles && h('p', {}, [count(r.titles, 'title match', 'title matches'), count(r.challenges, 'challenge'),
      r.challenges > r.reigns && num(r.challenges - r.reigns) + ' unsuccessful', count(r.reigns, 'reign'), count(r.defenses, 'defense')].filter(Boolean).join(' · ')),
    !!r.longest && h('p', {}, bouts.length === 1 ? 'Lasted ' + count(r.longest, 'minute') + '.'
      : 'Averaged ' + (r.minutes / bouts.length).toFixed(1) + ' minutes. Longest bout ran ' + count(r.longest, 'minute') + '.'),
    historyList(summary(bouts)),
  ];
}

// Career totals follow the selected season. The series and the title lineage always span
// the whole file so a season boundary cannot cut a feud or a reign in two.
function career(id: string, file: FileBout[]) {
  const g = page.game!, t = titleOf(g.world);
  const reigns = t?.lineage.filter(r => r.holder === id) ?? [];
  const titles = file.filter(x => x.m.belt);
  const weeks = reigns.map(r => (r.ended ?? g.world.week) - r.won);
  const opponents = [...new Set(file.map(x => x.opp))];
  const seasons = recordSeasons(g.reports, g.stars).reverse();
  return h('section', { id: 'card-career', class: 'tf-sec', 'aria-labelledby': 'card-career-h' },
    h('style', {}, fileStyles),
    !file.length && seasons.length < 2 ? [h('h4', { class: 'tf-h', id: 'card-career-h' }, 'Career record'), seasonRecord(id, [], '')] :
    picker('Season', [['', 'All seasons'], ...seasons.map((y): [string, string] => [String(y), yearName(y)])],
      y => seasonRecord(id, file.filter(x => !y || seasonOfWeek(x.week) === +y), y)),
    file.length > 0 && picker('Head to head', [['', 'Choose opponent'], ...opponents.map((o): [string, string] => [o, page.nameOf(o)])],
      o => o && headToHead(id, file.filter(x => x.opp === o))),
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
    }), historyList(summary(titles))));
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
    career(id, file),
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
