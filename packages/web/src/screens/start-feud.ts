/**
 * Start a feud (I529, backlog 201): whose story it is on a wall of faces, his best opponents beside him in order, the
 * pair large, what the feud would be about, how hot it gets by each big show, and the booker's word on it. The list of
 * every pair is one press away. The choices are the ones it always had (D209); only the page is new.
 */
import { PREMISE_TITLE, feudGrade, heatPath, sameSide, type BookerView, type HeatPathWeek, type PremiseKind, type ProgramPremise } from '@payoff/engine';
import { dateShort, nightDate } from '../civil';
import { h } from '../dom';
import { fitWords } from '../fit';
import { bookerShort } from '../hub/model';
import { startItems } from '../phone-rows';
import { plainName } from '../plain-name';
import { payoffLimit, reachableEnds } from '../plan-status';
import { FIT_WORD, fitWhy, premiseFor, premiseReads } from '../premise';
import { withoutFactor } from '../running-order';
import { bestAgainst, bookerIdeas, briefNames, dateWord, foeWhy, NO_SPARK, plotOf, rankLeads, rowOf, spreadDates, type StartDate, type StartLead } from '../start-feud';
import { faceGroups, moveFace } from '../wrestler-wall';
import { board as page } from './board-page';
import { plannerView, turnsThisWeek } from './board-rows';
import { NONE_FREE, endSelect, fbBookerEnd, fbPair, feudRulesOn, pendingFeuds, routeButtons, startFeud, startPairs, type FeudForm } from './feuds';
import { Cap } from './formatters';
import { simTable } from './table';

const satOf = (week: number): string => dateShort(nightDate(week, 'Sat'));
const nowWeek = (): number => page.game!.world.week + 1;
/** The week the feud would start: this one, or under the old rule the shortlist's best start. */
const startOf = (f: FeudForm): number => (!feudRulesOn() && f.start ? f.start : nowWeek());

/** The story a pair would open on, as the engine would have it. */
const storyOf = (pv: BookerView, a: string, b: string, kind: PremiseKind | 'none' | null | undefined): ProgramPremise | null =>
  (kind && kind !== 'none' ? premiseFor(pv, { premises: [{ a, b, kind }] }, a, b)?.premise ?? null : null);
/** How hot they'd be going in to each week, booked every week from `from` on this story. */
const pathOf = (pv: BookerView, a: string, b: string, from: number, to: number, story: ProgramPremise | null): HeatPathWeek[] =>
  heatPath(page.startedView(pv, a, b, from), a, b, from, to, fbPair(pv, a, b).f?.stars.mid ?? 2.25, page.C, page.loopNightsOf, story ?? undefined);
/** The show he'd settle it at: the most heat going in before it goes stale. */
const bestEnd = (path: readonly HeatPathWeek[], ends: readonly number[]): number | null => {
  const at = (wk: number) => path.find((p) => p.week === wk);
  return fbBookerEnd(ends.filter(at).map((wk) => ({ wk, heatIn: at(wk)!.heatIn, stale: at(wk)!.staleIn }))) ?? ends[0] ?? null;
};
/** The story he'd sell a pair on: a strong fit, else a fair one, else none. */
function bestStory(pv: BookerView, a: string, b: string): { kind: PremiseKind | null; fit: StartLead['fit'] } | null {
  const reads = page.game!.world.premises ? premiseReads(pv, a, b) : null;
  if (!reads) return null;
  const top = reads.find((r) => r.fit === 'strong') ?? reads.find((r) => r.fit === 'fair');
  return top ? { kind: top.kind, fit: top.fit } : { kind: null, fit: 'weak' };
}

let memo: { key: string; leads: StartLead[] } | null = null;
/** Every pair that could start, best first, as the booker reads them this week. */
export function leadsNow(pv: BookerView): StartLead[] {
  const g = page.game!, now = nowWeek(), pairs = startPairs() ?? [];
  const key = `${g.world.identity.seed}|${g.world.week}|${page.step?.kind === 'decision' ? page.step.decision.key : page.step?.kind}|${turnsThisWeek().join()}|${pairs.map((p) => p.a + p.b).join()}|${pv.roster.reduce((n, r) => n + r.starPower, [...pv.pairs.values()].reduce((n, x) => n + x.estHeat, 0))}`;
  if (memo?.key === key) return memo.leads;
  const by = new Map(pv.roster.map((r) => [r.id, r] as const));
  // Past MAX_RUN a feud only cools, so nothing after it can be his date.
  const last = now + page.C.MAX_RUN + 1;
  const leads = rankLeads(pairs.map(({ a, b, cooling }): StartLead => {
    const all = reachableEnds(a, b), ends = all.filter((wk) => wk <= last), to = ends.at(-1) ?? all[0];
    const top = bestStory(pv, a, b), path = to === undefined ? [] : pathOf(pv, a, b, now, to, storyOf(pv, a, b, top?.kind));
    const end = to === undefined ? null : bestEnd(path, ends.length ? ends : [to]), x = by.get(a), y = by.get(b);
    return { a, b, heat: path.find((p) => p.week === end)?.heatIn ?? pv.pairs.get(page.pairKeyOf(a, b))?.estHeat ?? 1, end,
      stars: fbPair(pv, a, b).f?.stars.mid ?? null, power: (x?.starPower ?? 0) + (y?.starPower ?? 0), sides: [x?.alignment ?? '', y?.alignment ?? ''],
      kind: top ? top.kind : undefined, fit: top?.fit ?? null, fits: end !== null, ...(cooling ? { cooling } : {}) };
  }));
  memo = { key, leads };
  return leads;
}

interface Person { id: string; group: string; side: string; power: number; why: string | null }
/** The roster for the wall, with what keeps a man from starting one. */
function peopleNow(pv: BookerView, leads: readonly StartLead[]): Person[] {
  const free = new Set(leads.flatMap((x) => [x.a, x.b])), by = new Map(pv.roster.map((r) => [r.id, r] as const)), desk = page.deskRoster();
  const rows = new Map((desk?.entries ?? pv.roster).map((r) => [r.id, r] as const));
  for (const r of page.lastOwnerView?.roster ?? []) if (r.status === 'away') rows.set(r.id, r);
  // (One started this week isn't in the world until it runs.)
  const feuding = new Set([...page.game!.world.relationships.filter((r) => r.program), ...pendingFeuds()].flatMap((r) => [r.a, r.b]));
  return [...rows.values()].map((r) => {
    const status = 'status' in r ? r.status : 'active';
    return { id: r.id, group: page.mixedGame() ? Cap(page.divisionWords[page.divOfId(r.id)]) : '', side: by.get(r.id)?.alignment ?? r.alignment ?? '', power: r.starPower,
      why: free.has(r.id) ? null : feuding.has(r.id) ? 'In a feud' : status !== 'active' ? Cap(page.statusWord(r.id, status)) : desk && !desk.available.has(r.id) ? 'Hurt' : by.has(r.id) ? 'Nobody free' : 'Hurt' };
  });
}

/** Turn the page to a pair; every choice goes back to the booker's. */
const turnTo = (a: string, b: string): void => { page.feudStart = { ...page.feudStart!, who: a, form: { a, b, route: null, end: null } }; };
/** Draw it again, the focus where the press was; on a narrow page, with the pair in sight. */
function redraw(focus: string, show = false): void {
  page.focusAfter = focus;
  page.render();
  if (!show) return;
  const pair = document.querySelector('.nf-pair'), at = pair?.getBoundingClientRect();
  if (pair && at && (at.top < 0 || at.bottom > window.innerHeight)) pair.scrollIntoView({ block: 'nearest', behavior: page.motionOn() ? 'smooth' : 'instant' });
}
const pick = (a: string, b: string, focus: string): void => {
  turnTo(a, b);
  redraw(focus, true);
  page.announce(`${page.nameOf(a)} against ${page.nameOf(b)}.`);
};
const goFor = (f: FeudForm): string => (reachableEnds(f.a, f.b, startOf(f)).length ? 'feud-start-go' : 'feud-start-close');

/** The wall: strongest first, the one it's about ringed. */
function wall(people: Person[], leads: readonly StartLead[], who: string | null, brief: (id: string) => string): HTMLElement {
  const groups = faceGroups(people), buttons: HTMLElement[] = [];
  const focusAt = (el: HTMLElement) => { for (const b of buttons) b.tabIndex = b === el ? 0 : -1; };
  const tile = (p: Person) => {
    const under = p.why?.split(',')[0] ?? brief(p.id); // 'Away, back week 30' is too long for a tile: its name says the rest.
    const el = h('button', { type: 'button', class: 'nf-face', id: `feud-who-${p.id}`, 'aria-pressed': String(p.id === who), ...(p.why ? { 'aria-disabled': 'true', 'data-why': p.why } : {}),
      'aria-label': [page.nameOf(p.id), p.side, `Drawing Power ${Math.round(p.power)}`, p.why].filter(Boolean).join(', '), title: [page.nameOf(p.id), p.why].filter(Boolean).join(': '),
      onfocus: () => focusAt(el), onclick: () => { const best = p.why ? undefined : bestAgainst(leads, p.id)[0]; if (best) pick(p.id, best.id, `feud-who-${p.id}`); } },
    h('span', { class: 'ww-head', 'aria-hidden': 'true' }, page.face(p.id, 72)),
    h('i', { class: `nf-side ${p.side}`, 'aria-hidden': 'true' }, p.side), h('span', { class: 'nf-name', style: `--n: ${under.length}`, 'aria-hidden': 'true' }, under));
    buttons.push(el);
    return el;
  };
  const grid = h('div', { role: 'toolbar', class: 'nf-wall', id: 'feud-wall', 'aria-labelledby': 'feud-who-title',
    onkeydown: (e: KeyboardEvent) => {
      const el = e.target as HTMLElement, next = moveFace(buttons.indexOf(el), e.key, getComputedStyle(el.parentElement!).gridTemplateColumns.split(' ').length, groups.map(([, rows]) => rows.length));
      if (next !== null) { e.preventDefault(); buttons[next]?.focus(); }
    } }, groups.map(([name, rows]) => [name ? h('h4', {}, name) : null, h('div', { class: 'nf-grid' }, rows.map(tile))]));
  const first = buttons.find((b) => b.id === `feud-who-${who}`) ?? buttons[0];
  if (first) focusAt(first);
  return grid;
}

/** How hot it gets, week by week, with the big shows it could be settled at under it. Champion gets the dates alone. */
function curve(pv: BookerView, f: FeudForm, path: readonly HeatPathWeek[], ends: readonly number[]): HTMLElement {
  const shown = path.filter((p) => p.week <= (ends.find((wk) => wk > f.end!) ?? f.end!)), plot = plotOf(shown), blind = page.blind();
  const dates: StartDate[] = shown.filter((p) => p.big).map((p) => ({ week: p.week, ready: ends.includes(p.week), stale: p.staleIn }));
  const named = spreadDates(dates.map((d) => d.week), ends, plot.x), at = shown.find((p) => p.week === f.end)!, first = shown[0]!, stars = fbPair(pv, f.a, f.b).f;
  const day = (d: StartDate) => {
    const words = [h('b', {}, satOf(d.week)), h('span', {}, dateWord(d, f.end))], place = blind ? {} : { style: `left: ${plot.x(d.week)}%` };
    return d.ready ? h('button', { type: 'button', class: 'nf-date', id: `feud-date-${f.a}-${f.b}-${d.week}`, 'aria-pressed': String(d.week === f.end), ...place, onclick: () => { f.end = d.week; redraw(`feud-date-${f.a}-${f.b}-${d.week}`); } }, words)
      : h('span', { class: 'nf-date', ...place }, words);
  };
  const days = h('div', { class: `nf-dates ${blind ? 'plain' : rowOf(named, plot.x)}`, role: 'group', 'aria-label': 'When to settle it' }, dates.filter((d) => named.includes(d.week)).map(day));
  if (blind) return h('section', { class: 'nf-box nf-curve', 'aria-labelledby': 'feud-curve-title' }, h('div', { class: 'nf-h' }, h('h3', { id: 'feud-curve-title' }, 'When to settle it')), days);
  return h('section', { class: 'nf-box nf-curve', 'aria-labelledby': 'feud-curve-title' },
    h('div', { class: 'nf-h' }, h('h3', { id: 'feud-curve-title' }, 'How hot it gets'), stars ? h('span', { id: 'feud-start-stars' }, `${page.starRange(stars)} as a main event`) : null),
    h('div', { class: 'nf-plot', id: 'feud-curve', role: 'img', 'aria-label': `Heat from ${first.heatIn.toFixed(2)} now to ${at.heatIn.toFixed(2)} on ${satOf(at.week)}, booked every week` },
      plot.ticks.map((t) => h('span', { class: 'nf-tick', style: `top: ${plot.y(t)}%` }, String(t))),
      dates.map((d) => h('i', { class: `nf-day${d.week === f.end ? ' on' : ''}`, style: `left: ${plot.x(d.week)}%` })),
      page.raw(`<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${plot.line}"/></svg>`, 'nf-line'),
      shown.map((p) => h('i', { class: 'nf-week', style: `left: ${plot.x(p.week)}%; top: ${plot.y(p.heatIn)}%`, title: `${satOf(p.week)}: heat ${p.heatIn.toFixed(2)}` })),
      h('b', { class: `nf-heat${plot.x(at.week) < 90 && (shown[shown.indexOf(at) - 1]?.heatIn ?? 0) > at.heatIn ? ' falling' : ''}`, id: 'feud-start-heat', style: `left: ${plot.x(at.week)}%; top: ${plot.y(at.heatIn)}%` }, at.heatIn.toFixed(2))),
    days);
}

/** The pair, face to face, and everything decided about them. */
function pairPanel(pv: BookerView, f: FeudForm): HTMLElement {
  const { a, b } = f, start = startOf(f), ends = reachableEnds(a, b, start), blind = page.blind();
  const top = bestStory(pv, a, b), kind = f.story ?? top?.kind ?? 'none', story = storyOf(pv, a, b, kind);
  const path = ends.length ? pathOf(pv, a, b, start, ends.at(-1)!, story) : [];
  if (f.end === null || !ends.includes(f.end)) f.end = bestEnd(path, ends);
  const side = (id: string) => h('div', {}, page.who(id));
  const picture = h('div', { class: 'fk-pair nf-pair' }, h('div', { class: 'fk-corners' }, [a, b].map((x) => h('span', { class: 'fk-corner', 'data-id': x }, page.bustOf(x)))),
    h('h3', { class: 'sr-only', id: 'feud-pair-title' }, `${page.nameOf(a)} vs ${page.nameOf(b)}`), h('div', { class: 'fk-bill' }, side(a), h('em', {}, 'vs'), side(b)));
  const same = sameSide(pv, a, b), turning = [a, b].filter((id) => turnsThisWeek().includes(id)).map(page.nameOf);
  const said = same?.text(turning.length ? `once ${turning.join(' and ')} turn${turning.length === 1 ? 's' : ''}` : undefined);
  const warn = said ? h('p', { class: 'warn-line booking-warn', id: `feud-side-${a}-${b}` }, page.ic('alert', 12), ' ', blind ? withoutFactor(said) : said) : null;
  if (f.end === null) {
    const limit = payoffLimit(a, b, start, page.endOptions(a, b)[0] ?? page.feudEndWeek());
    return h('section', { class: 'nf-main', id: 'feud-start-form', 'aria-labelledby': 'feud-pair-title' }, picture, warn,
      h('p', { role: 'status', class: 'warn-line' }, limit ? `No big show fits. ${limit.why}` : 'There\'s no big show left that this feud would be ready for.'),
      limit ? h('p', { class: 'note' }, h('b', {}, 'The booker\'s call · '), 'I\'d give them one night on the road. Keep the big show for another pair.') : null);
  }
  const reads = page.game!.world.premises ? premiseReads(pv, a, b) : null, read = reads?.find((r) => r.kind === kind), bp = page.routePick(pv, a, b, story);
  const why = read ? fitWhy(read, a, b, page.nameOf)[0] ?? null : !reads || same ? null : top?.kind ? 'No story on it, then. They\'d have to earn it in the ring.' : 'There\'s no ready-made story in these two. They\'d have to earn it.';
  return h('section', { class: 'nf-main', id: 'feud-start-form', 'aria-labelledby': 'feud-pair-title' }, picture, warn,
    reads ? h('div', { class: 'nf-stories', role: 'group', 'aria-label': 'What it\'s about' }, reads.map((r) => h('button', { type: 'button', id: `feud-story-${a}-${b}-${r.kind}`, 'aria-pressed': String(r.kind === kind),
      onclick: () => { f.story = r.kind === kind ? 'none' : r.kind; redraw(`feud-story-${a}-${b}-${r.kind}`); } }, h('b', {}, PREMISE_TITLE[r.kind]), h('span', { class: `nf-fit ${r.fit}` }, FIT_WORD[r.fit])))) : null,
    curve(pv, f, path, ends),
    h('div', { class: 'nf-box nf-start' },
      h('p', { id: 'feud-start-says' }, h('b', {}, `${Cap(bookerShort(page.bookerName()))}: `), `“${plainName([path.find((p) => p.week === f.end)!.heatIn < NO_SPARK && !same ? 'I don\'t see a spark between these two.' : null, why, page.routeReason(bp, f.end)].filter(Boolean).join(' '))}”`),
      h('button', { type: 'button', class: 'primary', id: 'feud-start-go', onclick: () => startFeud({ ...f, ...(reads ? { story: kind } : {}) }) }, 'Start this feud')),
    f.start !== undefined && !feudRulesOn() ? h('p', { class: 'note' }, `Starts week ${page.wkNo(f.start)}, the shortlist's best start: started sooner, it runs stale by ${page.classicShort()}.`) : null,
    h('details', { class: 'nf-plan', id: 'feud-start-plan', ...(page.openDetails.has('feud-start-plan') ? { open: true } : {}), ontoggle: (e: Event) => { if ((e.target as HTMLDetailsElement).open) page.openDetails.add('feud-start-plan'); else page.openDetails.delete('feud-start-plan'); } },
      h('summary', {}, 'Change how it goes'),
      h('div', { class: 'feud-choices stack' },
        h('div', {}, h('span', { class: 'label' }, 'Storyline'), routeButtons(a, b, f.route, f.end, (r) => { f.route = r; redraw(`feud-route-${a}-${b}-${r}`); }, bp)),
        endSelect(`feud-end-${a}-${b}`, a, b, f.end, ends, (wk) => { f.end = wk; redraw(`feud-end-${a}-${b}`); }, bestEnd(path, ends)))));
}

/** One lead as a few words: its heat by the date he'd settle it, or on Champion why. */
const leadWords = (x: StartLead): string => (page.blind() || x.end === null ? foeWhy(x) : `heat ${x.heat.toFixed(2)} by ${satOf(x.end)}`);

/** His opponents, best first. */
function foes(pv: BookerView, leads: readonly StartLead[], who: string, foe: string | null): HTMLElement {
  const st = page.feudStart!, all = bestAgainst(leads, who), by = new Map(pv.roster.map((r) => [r.id, r] as const)), blind = page.blind();
  const shown = st.all ? all : all.slice(0, 6), dates = [...new Set(shown.flatMap((x) => (x.lead.end === null ? [] : [x.lead.end])))];
  return h('section', { class: 'nf-foes', 'aria-labelledby': 'feud-foes-title' }, h('h3', { id: 'feud-foes-title' }, `Best against ${page.nameOf(who)}`),
    shown.map(({ id, lead }) => h('button', { type: 'button', class: 'nf-foe', id: `feud-foe-${id}`, 'aria-pressed': String(id === foe), onclick: () => pick(who, id, `feud-foe-${id}`) },
      h('span', { class: 'ww-head', 'aria-hidden': 'true' }, page.face(id, 72)),
      h('span', { class: 'nf-foe-words' }, h('b', {}, page.nameOf(id)), h('span', {}, `${Cap(by.get(id)?.alignment ?? '')}, ${Math.round(by.get(id)?.starPower ?? 0)}`), h('span', { class: 'nf-why' }, foeWhy(lead))),
      blind || !lead.fits ? null : h('strong', {}, h('span', { class: 'sr-only' }, 'Heat '), lead.heat.toFixed(2)))),
    h('p', { class: 'note', id: 'feud-foes-note' }, blind ? 'Best first, by how hot he reckons they\'d get.' : dates.length === 1 ? `Heat by ${satOf(dates[0]!)}, where ${bookerShort(page.bookerName())} would settle it.` : `Heat by the show ${bookerShort(page.bookerName())} would settle it at.`),
    all.length > 6 ? h('button', { type: 'button', class: 'ghost', id: 'feud-foes-all', 'aria-expanded': String(!!st.all), onclick: () => { page.feudStart = { ...st, all: !st.all }; redraw('feud-foes-all'); } }, st.all ? 'Show the best six' : `See all ${all.length}`) : null);
}

/** Every pair in one list, by what tells them apart. */
function pairList(pv: BookerView, leads: readonly StartLead[]): HTMLElement {
  const st = page.feudStart!, f = st.form, blind = page.blind(), place = new Map(leads.map((x, i) => [x, leads.length - i] as const));
  const fitIn = (x: StartLead) => page.pairFit(pv, [x.a, x.b]), stars = (x: StartLead) => fbPair(pv, x.a, x.b).f;
  const cell = (x: StartLead) => h('span', { class: 'row', style: 'gap: 6px; flex-wrap: nowrap' }, page.pairFaces(x.a, x.b, 24), h('span', { class: 'cell-stack' }, h('span', { class: 'feud-names' }, page.who(x.a), h('span', { class: 'note' }, ' vs '), page.who(x.b)), x.cooling ? h('span', { class: 'note' }, 'Cooling down: only you can start it') : null));
  const btn = (x: StartLead) => h('button', { class: 'chip', id: `feud-start-pick-${x.a}-${x.b}`, 'aria-pressed': String(f?.a === x.a && f.b === x.b), onclick: () => { turnTo(x.a, x.b); redraw(goFor(page.feudStart!.form!), true); } }, 'Pick');
  const hot = (x: StartLead) => (blind ? feudGrade(pv.pairs.get(page.pairKeyOf(x.a, x.b))?.estHeat ?? 1) : x.heat.toFixed(2)), dates = [...new Set(leads.flatMap((x) => (x.end === null ? [] : [x.end])))];
  return simTable<StartLead>('feud-start-table', [...leads], [
    { key: 'pair', label: 'Pair', sort: (x, y) => (page.nameOf(y.a) < page.nameOf(x.a) ? 1 : -1), cell },
    { key: 'heat', label: blind ? 'Heat now' : dates.length === 1 ? `Heat by ${satOf(dates[0]!)}` : 'Heat when it\'s settled', title: blind ? 'Their heat now, the booker\'s estimate. The list is in his order.' : 'Booked every week to the show he\'d settle it at, the booker\'s estimate', sort: (x, y) => place.get(x)! - place.get(y)!, cell: (x) => h('span', { class: 'num' }, hot(x)) },
    { key: 'why', label: 'Story', title: 'What the crowd would have to work with', cell: (x) => h('span', { class: 'note' }, foeWhy(x)) },
    // Hard shows no projections (D128 H3).
    ...(blind ? [] : [{ key: 'stars', label: 'First match', title: 'The booker\'s forecast for their first match, as this week\'s loop main event', sort: (x: StartLead, y: StartLead) => (x.stars ?? 0) - (y.stars ?? 0), cell: (x: StartLead) => ((s) => (s ? h('span', { class: 'stars num' }, page.starRange(s)) : h('span', { class: 'note' }, '—')))(stars(x)) }]),
    ...(pv.styleFit ? [{ key: 'fit', label: 'Styles', title: 'How their ring styles fit', cell: (x: StartLead) => h('span', { class: 'note' }, ((s) => (s ? fitWords(s, page.nameOf) : '—'))(fitIn(x))) }] : []),
    { key: 'act', label: '', cls: 'pin-act', cell: btn },
  ], { sort: 'heat',
    phone: { key: (x) => `${x.a}-${x.b}`, name: (x) => `${page.nameOf(x.a)} vs ${page.nameOf(x.b)}`, title: cell, skip: ['pair', 'act', 'fit', 'why'], noCompare: true,
      items: (x) => startItems({ heat: hot(x), first: blind || !stars(x) ? null : page.starRange(stars(x)!) }), actions: (x) => ({ row: [btn(x)], menu: [] }), note: (x) => foeWhy(x) },
    caption: 'Pairs that could start a feud', empty: 'No pair is free to start a feud: every wrestler who can work is feuding.', search: (x) => `${page.nameOf(x.a)} ${page.nameOf(x.b)}`, page: 25, noMatch: 'No pair matches this search.' });
}

/** The page itself, in the Feuds tab while it's open. */
export function startFeudPage(): HTMLElement {
  const st = page.feudStart!, pv = plannerView();
  const close = h('button', { type: 'button', class: 'fk-chip', id: 'feud-start-close', onclick: () => { page.feudStart = null; page.focusAfter = 'feud-start'; page.render(); } }, 'Back to all feuds');
  const head = h('div', { class: 'nf-bar' }, h('h2', { id: 'feud-start-title', tabindex: -1 }, 'Start a feud'), h('div', { class: 'nf-ways' }, page.shortlistBack ? page.shortlistBackLink() : null, close));
  const frame = (...kids: Parameters<typeof h>[2][]) => h('div', { class: 'fk-card nf', id: 'feud-start-panel' }, h('div', { class: 'nf-page' }, head, ...kids));
  if (!pv) return frame(h('p', { class: 'note' }, 'The booker has no read on the roster yet.'));
  const leads = leadsNow(pv);
  // A pair laid out from the shortlist keeps its page though nobody else is free (check 77).
  if (!leads.length && !st.form) return frame(h('p', { id: 'feud-start-none' }, NONE_FREE));
  // A feud he's starting himself this week comes first, so his advice and his own card agree.
  const own = page.bookerFeuds.week === nowWeek() ? page.bookerFeuds.feuds?.declare ?? [] : [], keys = new Set(own.map((x) => page.pairKeyOf(x.a, x.b)));
  const ideas = bookerIdeas([...leads.filter((x) => keys.has(page.pairKeyOf(x.a, x.b))), ...leads.filter((x) => !keys.has(page.pairKeyOf(x.a, x.b)))]);
  // Nothing picked yet: his first idea, or the best opponent for the wrestler it was opened on. A pick that can't start any more goes.
  if (st.form && leads.length && !page.shortlistBack && !leads.some((x) => page.pairKeyOf(x.a, x.b) === page.pairKeyOf(st.form!.a, st.form!.b))) st.form = null;
  if (!st.form) {
    const foe = st.who ? bestAgainst(leads, st.who)[0]?.id : undefined, x = foe ? { a: st.who!, b: foe } : ideas[0]!;
    st.who = x.a;
    st.form = { a: x.a, b: x.b, route: null, end: null };
  }
  // (With no big show left for anybody, he'd start nothing.)
  const his = ideas.filter((x) => x.fits), f = st.form, who = st.who ?? f.a, foe = f.a === who ? f.b : f.a, him = page.pro(who);
  const people = peopleNow(pv, leads), names = briefNames(people.map((p) => [p.id, page.nameOf(p.id)])), brief = (id: string) => names.get(id) ?? page.nameOf(id);
  return frame(
    h('div', { class: 'nf-grid-page' },
      h('section', { class: 'nf-who', 'aria-labelledby': 'feud-who-title' },
        h('div', {}, h('h3', { id: 'feud-who-title' }, 'Who\'s it about?'), h('p', { class: 'note' }, `Pick one. ${Cap(him.his)} best opponents come up too.`)),
        wall(people, leads, who, brief),
        his.length ? h('div', { class: 'nf-ideas' }, h('h4', {}, `${Cap(bookerShort(page.bookerName()))} would start ${his.length > 1 ? 'one of these' : 'this one'}`),
          his.map((x) => h('button', { type: 'button', class: 'nf-idea', id: `feud-idea-${x.a}-${x.b}`, 'aria-pressed': String(page.pairKeyOf(x.a, x.b) === page.pairKeyOf(f.a, f.b)), onclick: () => pick(x.a, x.b, `feud-idea-${x.a}-${x.b}`) },
            h('span', { class: 'nf-two', 'aria-hidden': 'true' }, page.face(x.a, 40), page.face(x.b, 40)), h('span', {}, h('b', {}, `${brief(x.a)} and ${brief(x.b)}`), h('span', {}, leadWords(x)))))) : null),
      pairPanel(pv, f),
      leads.length ? foes(pv, leads, who, foe) : null),
    leads.length > 1 ? h('div', { class: 'nf-list' }, h('button', { type: 'button', class: 'ghost', id: 'feud-start-list', 'aria-expanded': String(!!st.list), 'aria-controls': 'feud-start-table', onclick: () => { page.feudStart = { ...page.feudStart!, list: !st.list }; redraw('feud-start-list'); } }, st.list ? 'Put the list away' : `Every pair in one list (${leads.length})`),
      st.list ? pairList(pv, leads) : null) : null);
}

