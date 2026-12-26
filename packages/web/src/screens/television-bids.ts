import {
  type OwnerDecisions, type Town, officeSaturday, type OfferId, offerTerms, marketToday, marketNight, classicRoad, classicNeed, COUNTER_BAR, barsOf, TV_BIDS,
  HOME_TOWN, classicFloorGate, bidsBars, type GoalResult, type BidsFigures, type BidsAdvice, bidsFiguresOf, bidsAdvice,
  type BidsPlanId, type BidsPlanAdvice, type BidsDecision, BIDS_PLANS, type Decision, type OwnerView,
  type SaturdaysPlanId, type Pronouns, type RaiseAnswer, type ScenarioVerdict,
} from '@payoff/engine';
import { knownTier, pctUnder, faceProgress } from '../face-goal';
import {
  type BidsDraft, bidsOpen, counterOpen as bidCounterOpen, marketOpen, marketReachText, afterRun, reachText,
  offerSummary, originalOffer, reachOf, slotHours, slotLimit, afterRunOf, counterLabel, marketWeeks, broadcastsBefore,
  broadcastsWord, classicPriceWarning, classicLines, marketAnyway, marketFloorLine, givenList, lossPct, classicRules, moneyText,
} from '../bids';
import { h, type Child } from '../dom';
import { LOCAL_SLOT_LABEL, counterTarget } from '../broadcast-copy';
import { nightLabel, dateFull, nightDate, dayName } from '../civil';
import { type LetterContext, bidsLetters, slotStart, LOCAL_SLOT, listings, accountantRows } from '../bidspaper';
import { directory, type WeekReport, townIn, type NightLine } from '../report';
import { paperName } from '@payoff/media';
import { goalMoney, milestone } from '../story-goals';
import { routeRows, type RouteRole } from '../verdict-rows';
import { planStatus, sentences } from '../plan-status';
import { bidsHeading, amount, resultMargin, moneyResult, cashCell } from '../ending-copy';
import { type GoalState } from '../campaign-goals';
import { type View } from '../hub/facts';
import { type RosterMoves } from '../contracts';
import { type PlanApplied } from '../plan-draft';
import { type VisitorDraft } from '../saturdays';
import { type Save, type Difficulty } from '../save';
import { type Plan } from '../plans';
import type { loadPinnedConstants } from '@payoff/constants';

export interface GoalLine {
  id?: string;
  state?: GoalState;
  progress?: string | null;
  route?: RouteRole | undefined;
}
export type GoalLink = Exclude<View, 'home'>;
export interface Priority { tier: 1 | 2 | 3 | 4; kind: string; icon: string; text: string; /** A second fact after the line (the deal's estimate). */ note?: string; /** A status mark beside the line (spec §7). */ mark?: HTMLElement; /** The Cards' line (D191): "Vacant title · April 26". */ short?: string; go?: { id: string; label: string; to: () => void } }
export interface OwnerDraft extends RosterMoves { /** Made under D208's rule: nobody signed or released unless the owner chose it. */ own?: boolean; /** Saturday's price is the office's own call, taken as proposed (the 0.54.0 review). */ satOffice?: boolean; /** The Office's plan last set into this draft and the moves it made (the 0.58.0 review). */ fromPlan?: PlanApplied; /** The First Champion's belt, announced this week (D168), or null. */ commission?: { name: string; crowning: number } | null; /** The sandbox's station (D174): the answer to its offer, or taking the show off the air. */ television?: 'accept' | 'decline' | 'off' | null; price: number; production: number; promotion: number; /** Signed dollar changes to a committed event budget (D127 G4); 0 or absent means none. */ prodChange?: number; promoChange?: number; /** Wrestlers to turn this week (D128 H4). */ turns?: string[]; /** Wrestlers to raise to their worth this week (D163). */ raises?: string[]; /** Salary talks (D257): offers under the ask and noes, with how each man took it. */ raiseTalks?: RaiseAnswer[]; /** Three Saturdays (D192): the owner's word on the visiting star. */ visitor?: VisitorDraft; /** The Television Bids (D197): the owner's word on the networks' letters. */ bids?: BidsDraft; /** Signature moves (D196): wrestlers switched to Stan's other suggestion this week, by ID. */ moves?: Record<string, string>; /** Saturday's own price (D199), in cents; null follows the road; absent keeps what it was. */ sat?: number | null }

interface TelevisionBidsContext {
  offerName: (id: string) => string;
  termName: (offer: string, term: string) => string;
  readonly game: Save | null;
  readonly lastOwnerView: OwnerView | null;
  wkNo: (wk: number) => string;
  headlinerPlan: () => Plan | undefined;
  officeStep: () => Extract<Decision, { kind: 'owner' }> | null;
  officeSatPrice: (v: OwnerView, road: number) => number | null | undefined;
  bidsOf: () => Save['world']['bids'];
  Cap: (x: string) => string;
  dollars: (cents: number) => string;
  showInboxItem: (itemId: string) => void;
  calendarWeek: (week: number) => OwnerView['calendar'];
  blind: () => boolean;
  hallRentFor: (t: Pick<Town, 'capacity'>, gate?: number) => number;
  C: ReturnType<typeof loadPinnedConstants>;
  level: () => Difficulty;
  nameOf: (id: string | null | undefined) => string;
  price: (cents: number) => string;
  setPlan: (id: SaturdaysPlanId | BidsPlanId, moves: Record<string, unknown>, o: OwnerDraft, set: (patch: Partial<OwnerDraft>, rerender?: boolean) => void) => void;
  townById: (id: string | undefined) => Town | undefined;
  openDate: (week: number) => Date;
  bidsRun: () => boolean;
  faceGoalLine: () => string;
  ic: (name: string, size?: number) => HTMLElement;
  faceGoalName: () => string;
  bookerFace: () => HTMLElement | null;
  bookerName: () => string;
  goalRow: (key: GoalResult['id'], text: string, view: GoalLink, data?: GoalLine) => HTMLElement;
  countWord: (n: number) => string;
  bidsChosen: () => BidsPlanId | null;
  pro: (id: string) => Pronouns;
  planEditWords: (o: OwnerDraft, id: string) => string | null;
  saturdayWords: (wk: number) => string;
  readonly screen: string;
  weekLabel: (week: number, withYear?: boolean) => string;
  wkDated: (wk: number) => string;
  lastShow: (week: number, classicOnly?: boolean) => NightLine | null | undefined;
  routeGoals: (v: ScenarioVerdict, routes: readonly string[], common: readonly string[], text: (y: GoalResult) => string, names: (id: string) => string, link: (id: string) => Child, reached?: readonly string[]) => { goals: HTMLElement; route: HTMLElement | null; };
  finalCard: (show: NightLine | null | undefined) => HTMLElement | null;
  verdictLink: (label: string, selector: string) => HTMLElement;
  readonly storageWarning: string;
  exportFinale: (btn: HTMLButtonElement) => void;
  readonly finaleLeave: (() => void) | null;
  storyTitle: (won: boolean, folded: boolean, heading: string) => HTMLElement;
  foldReason: (folded: boolean) => HTMLElement | null;
  unsavedPanel: () => HTMLElement | null;
  replayControls: (sandbox?: boolean) => HTMLElement[];
  weekReportPanel: (r: WeekReport, final: boolean, prefix?: string, paperAbove?: boolean) => HTMLElement;
}

// Connected once before the first render. The page supplies getters for the values that change during play.
let ctx: TelevisionBidsContext;
export function connectTelevisionBids(context: TelevisionBidsContext): void {
  ctx = context;
}

// ---- the Television Bids (D197, docs/TV-BIDS-PLAN.md step 3) ---------------------------------------------------------

/** The owner's word on the bids, as the Office's lines say it. */
function bidsWords(ask: OwnerDecisions['bids'] | null | undefined): string | null {
  const { offerName } = ctx;
  if (!ask) return null;
  return [
    ask.counter ? `counter ${offerName(ask.counter.offer)}: ${ctx.termName(ask.counter.offer, ask.counter.term)}` : null,
    ask.accept === 'local' ? 'stay with Channel 6' : ask.accept ? `take ${offerName(ask.accept)}'s offer` : null,
    ask.market !== undefined ? `a Saturday in ${ctx.game?.world.market?.name ?? 'the new market'}, week ${ctx.wkNo(ask.market)}` : null,
  ].filter(Boolean).join(' · ') || null;
}

/** The Classic's line (D197, I278): a full home house at the price when the letters came. */
const classicLine = (): number => ctx.game?.scenario.classicLine ?? 0;
/** The Classic's home town. */
const bidsHall = (): Town | undefined => ctx.game?.world.towns[0];
/** How much less a given-away pairing draws at the Classic: the memory at the deal's reach in the Classic's town. */
const givenAtHome = (share: number): number => { const tv = ctx.game?.world.tv, home = bidsHall()?.id; return share * (tv && home ? tv.station.reach[home] ?? 0 : 0); };
/** The pairing the booker would put on top at the Classic, if a headliner is planned. */
const classicPair = (): [string, string] | null => { const p = ctx.headlinerPlan(); return p && p.who.length === 2 ? [p.who[0]!, p.who[1]!] : null; };
/** A wrestler's recognition in the new market. */
const knownInMarket = (id: string): number => { const w = ctx.game?.world, m = w?.market; return m ? w!.tv?.recognition[id]?.[m.id] ?? 0 : 0; };
function bidsPriceWarning(price: number): string | null {
  const g = ctx.game;
  if (!g?.scenario.moneyGate || g.world.week + 1 !== TV_BIDS.endWeek) return null;
  return classicPriceWarning(g.world.towns[0]!.capacity, price, g.scenario.moneyGate, Math.round(ctx.C.PRICE_STEP * 100));
}

/** Saturday's effective price, including an unconfirmed Office draft. */
function satDraftPrice(): number {
  const g = ctx.game!, p = g.world.promotion, dr = g.draft;
  const o = dr?.key === 'owner' && dr.week === g.world.week + 1 ? dr.value as OwnerDraft : null;
  const answer = g.answers.owner;
  if (g.scenario.moneyGate && !o && answer) {
    const sat = answer.saturdayPrice === undefined ? p?.saturdayPrice : answer.saturdayPrice;
    return sat ?? answer.ticketPrice;
  }
  const night = o?.price ?? p?.ticketPrice ?? 0;
  // The price the Office would submit (the 0.58.0 review: one effective price for the selector, this forecast and the
  // decision): the office's own while it sets Saturday, as the selector's byOffice reads it.
  const v = ctx.officeStep()?.view;
  if (v?.admission && (o?.satOffice || ((o?.sat === undefined) && officeSaturday(v)))) return ctx.officeSatPrice(v, night) ?? night;
  return o && o.sat !== undefined ? (o.sat ?? night) : (p?.saturdayPrice ?? night);
}
/** The new market's Saturday once played: its week and the house it drew (null before). */
function marketPlayed(): { week: number; house: number } | null {
  const w = ctx.game?.world, mk = w?.bids?.market, market = w?.market;
  const show = mk && market ? w!.history.find((x) => x.week === mk.week)?.shows.find((sh) => sh.townId === market.id) : undefined;
  return show ? { week: mk!.week, house: show.attendance } : null;
}
/** The roster's best known in the new market, most first. */
function marketKnown(n = 3): Array<{ id: string; v: number }> {
  const w = ctx.game!.world;
  return (w.promotion?.roster ?? []).map((id) => ({ id, v: knownInMarket(id) })).filter((x) => x.v >= 0.05).sort((a, b) => b.v - a.v || (a.id < b.id ? -1 : 1)).slice(0, n);
}
const knownWords = knownTier;

/**
 * The letters at the Office (D197): the two networks' offers beside Channel 6's deal, a counter on one term of one of
 * them (before the deadline week), the answer, and once a deal that reaches it is taken, the new market's Saturday.
 */
function bidsSection(o: OwnerDraft, set: (patch: Partial<OwnerDraft>, rerender?: boolean) => void): HTMLElement | null {
  const { offerName, wkNo, Cap, dollars, blind, C, nameOf } = ctx;
  const g = ctx.game!, b = ctx.bidsOf(), now = g.world.week + 1, mkt = g.world.market, tv = g.world.tv;
  if (!b) return null;
  const d = o.bids ?? {};
  const put = (patch: Partial<BidsDraft>) => set({ bids: { ...d, ...patch } });
  const open = bidsOpen(b, now), canCounter = bidCounterOpen(b, now);
  // A counter goes out alone. The earliest signature then moves to next week.
  const signWeek = d.counter && canCounter ? now + 1 : now;
  const marketNow = !d.counter && marketOpen(b, d.accept ? { accept: d.accept } : undefined, mkt?.id, now);
  if (!open && !marketNow) return null;
  // The circuit's towns on the Reach line; the new market on a line of its own, with what it means for its Saturday (backlog 67).
  const towns = g.world.towns;
  const marketLi = (reach: Readonly<Record<string, number>>, id: string) => ((t) => (t ? h('li', { id: `${id}-market` }, h('span', { class: 'label' }, 'New market '), t) : null))(marketReachText(reach, mkt, false));
  const teach = (t: number) => (t >= 1 ? 'viewers learn the faces as fast as on Channel 6' : `viewers learn the faces ${Math.round(t * 100)}% as fast as on Channel 6`);
  const details = (id: string, reach: Readonly<Record<string, number>>, pace: number, after: ReturnType<typeof afterRun>) =>
    h('details', { class: 'note' }, h('summary', {}, 'Towns and later fees'),
      h('ul', { class: 'plain' },
        h('li', {}, reachText(reach, towns)), marketLi(reach, id),
        id === 'bid-local' ? null : h('li', {}, Cap(teach(pace))),
        after.weeks ? h('li', {}, `${after.weeks} week${after.weeks === 1 ? '' : 's'} after the Classic · ${dollars(after.net)} net toward the money ending`) : null));
  const terms = (summary: ReturnType<typeof offerSummary>, cost: number, net: number) =>
    h('ul', { class: 'plain' },
      h('li', {}, h('span', { class: 'label' }, 'Saturday '), summary.slot),
      h('li', {}, summary.limit),
      h('li', {}, h('span', { class: 'label' }, 'Reach '), summary.reach),
      h('li', {}, h('span', { class: 'label' }, 'Guarantee '), summary.weeks),
      h('li', {}, h('span', { class: 'label' }, 'Weekly fee '), summary.fee),
      h('li', {}, `${dollars(cost)} production · ${dollars(net)} net`));
  const letter = (id: OfferId) => {
    const x = offerTerms(b, id), summary = offerSummary(x, mkt);
    const ct = b.counter?.offer === id ? b.counter : undefined;
    return h('div', { class: 'bid-letter', id: `bid-${id}` }, h('b', {}, summary.name),
      terms(summary, x.production, x.fee - x.production),
      ct && ct.agreed !== undefined ? h('p', { class: `note ${ct.agreed ? 'good' : ''}`, id: `bid-${id}-answer` },
        ct.agreed ? `Agreed to ${ctx.termName(id, ct.term).replace(/\.$/, '')}.`
          : `Counter turned down. ${ct.score != null ? `Audience ${ct.score.toFixed(2)} against ${ct.bar.toFixed(2)}. ` : ''}${originalOffer(b.deadline)}`) : null,
      details(`bid-${id}`, reachOf(x), x.slot.teach, afterRun(x, signWeek, b.endWeek)),
      h('button', { class: 'link', id: `bid-${id}-read`, 'aria-label': `Read the letter from ${x.name}`, onclick: () => ctx.showInboxItem(`bids-offer-${id}`) }, 'Read the letter'));
  };
  const local = tv ? h('div', { class: 'bid-letter', id: 'bid-local' }, h('b', {}, 'Stay with Channel 6'),
    terms({ name: tv.station.name, slot: slotHours(LOCAL_SLOT_LABEL), limit: slotLimit(1), reach: '1 station', weeks: `through ${nightLabel(tv.until, 'Sat')}`, fee: dollars(tv.fee) },
      tv.production, tv.fee - tv.production),
    details('bid-local', tv.station.reach, 1, afterRunOf(tv, b.endWeek))) : null;
  const choice = d.counter ? 'counter' : d.accept ?? 'wait';
  const radio = (v: string, label: string) => h('label', { class: 'check-row', for: `bids-${v}` },
    h('input', { type: 'radio', name: 'bids-answer', id: `bids-${v}`, checked: choice === v, onchange: () => {
      if (v === 'counter') put({ counter: d.counter ?? { offer: b.offers[0]!.id, term: b.offers[0]!.counters[0]!.id }, accept: undefined });
      else put({ accept: v === 'wait' ? undefined : (v as OfferId | 'local'), counter: undefined, ...(v === 'local' || v === 'wait' ? { market: undefined } : {}) });
    } }), h('span', {}, label));
  const counters = b.offers.flatMap((x) => x.counters.map((c) => ({ offer: x.id, term: c.id, short: counterLabel(x, c), label: `${Cap(x.name)}: ${c.label}` })));
  const lately = (tv?.episodes ?? []).slice(-3);
  const avg = lately.length ? lately.reduce((a, e) => a + e.audience, 0) / lately.length : null;
  // The plans' lead says the average (bidsAverage): the counter's help then doesn't say it again.
  const avgSaid = ((a) => !!a && !!bidsAverage(a.adv))(officeAdvice());
  const weeks = marketWeeks(b, now, (wk) => ctx.calendarWeek(wk).isBigShowWeek);
  const known = marketKnown();
  // The deal reaching the market starts the week after it's signed (or started, once signed); a Saturday there booked
  // before its first broadcast, with nobody known, draws the market's floor at Saturday's price (the 0.54.0 packet).
  const dealFrom = b.chosen && tv ? tv.from : now + 1;
  // The price the Office will submit for Saturday (the 0.58.0 review): the office's own while it sets it.
  const satNowPrice = satDraftPrice();
  const early = mkt && d.market !== undefined && broadcastsBefore(d.market, dealFrom) === 0 && !known.length;
  // A later date to suggest beside the warning (the 0.54.0 review): the first with three broadcasts before it, else the last.
  const later = early ? weeks.find((wk) => broadcastsBefore(wk, dealFrom) >= 3) ?? weeks.at(-1) : undefined;
  const laterText = later !== undefined && later !== d.market ? ` A later date gives the broadcasts time: week ${wkNo(later)} comes ${broadcastsWord(broadcastsBefore(later, dealFrom))}.` : '';
  const floor = early && mkt ? (blind()
    ? { short: false, text: `${ctx.bookerName().split(' ')[0]}: "${mkt.name} hasn't seen any of our faces yet. I'd give the broadcasts a few weeks before we fill a hall there."` }
    : ((f) => ({ ...f, text: f.text + laterText }))(marketFloorLine(mkt.capacity, satNowPrice, ctx.hallRentFor(mkt), C))) : null;
  // Easy: what the best known there would draw on top today, at Saturday's price.
  // Easy: the new market's house as the plan reads it (the 0.57.0 review: one estimate, at Saturday's draft price, with
  // the two best known there on top and the next two below), against the house the ending needs.
  const easyDraw = mkt && d.market !== undefined && ctx.level() === 'easy' && known.length >= 2 ? ((fig) => {
    if (!fig) return null;
    const est = marketToday(fig), bar = fig.bars.marketHouse, last = fig.freeWeeks.at(-1), lastCall = last === undefined || now >= last - 1;
    return `With ${nameOf(known[0]!.id)} and ${nameOf(known[1]!.id)} on top and the next two below, as they're known there today: about ${est.toLocaleString('en-US')} of ${mkt.capacity.toLocaleString('en-US')} at ${ctx.price(fig.saturdayPrice ?? satNowPrice)}. The ending needs ${bar.toLocaleString('en-US')}.`
      + (est >= bar ? '' : lastCall ? ` ${(bar - est).toLocaleString('en-US')} short at this price. Last chance to book.${anywayText(fig)}` : ' The broadcasts have weeks yet to teach the faces.');
  })(officeAdvice()?.fig) : null;
  return h('div', { class: 'form-sub', id: 'bids', tabindex: -1 }, h('h3', {}, open ? 'The networks\' letters' : `A Saturday in ${mkt?.name ?? 'the new market'}`),
    open ? [
      h('p', { class: 'note', id: 'bids-lead' }, `${canCounter && !d.accept ? 'Counter one term this week. ' : ''}Sign by Week ${wkNo(b.deadline)} or stay with Channel 6.`,
        h('br', {}), `Deadline ${nightLabel(b.deadline, 'Sat')} · Sign ${signWeek === now ? 'now' : 'next week'} to start Week ${wkNo(signWeek + 1)} · ${nightLabel(signWeek + 1, 'Sat')}`),
      canCounter && !d.accept && !d.counter ? h('p', { class: 'note', id: 'bids-threshold' },
        counterTarget({ recordWeek: true, accepted: false, counterOut: false }, COUNTER_BAR)) : null,
      h('div', { class: 'bid-letters' }, letter('challenger'), letter('network'), local),
      h('fieldset', { class: 'stack', id: 'bids-answer' }, h('legend', { class: 'label' }, 'Your answer'),
        radio('challenger', `Take ${offerName('challenger')}'s hour`),
        radio('network', `Take ${offerName('network')}'s half-hour`),
        radio('local', 'Stay with Channel 6'),
        canCounter ? radio('counter', 'Counter one term first, and answer next week') : null,
        now < b.deadline ? radio('wait', 'Answer next week') : null),
      d.counter && canCounter ? h('div', { class: 'form-row', id: 'bids-counter-row' }, h('label', { class: 'label', for: 'bids-counter-term' }, 'Ask for'),
        h('select', { id: 'bids-counter-term', 'aria-describedby': 'bids-counter-help', onchange: (e: Event) => { const [offer, term] = (e.target as HTMLSelectElement).value.split(':') as [OfferId, string]; put({ counter: { offer, term: term as never } }); } },
          counters.map((c) => h('option', { value: `${c.offer}:${c.term}`, selected: d.counter!.offer === c.offer && d.counter!.term === c.term }, c.short))),
        h('span', { class: 'help', id: 'bids-counter-help' },
          h('b', {}, counters.find(c => c.term === d.counter!.term && c.offer === d.counter!.offer)?.label ?? ''), h('br', {}),
          counterTarget({ recordWeek: true, accepted: false, counterOut: false }, COUNTER_BAR),
          avg !== null && !blind() && !avgSaid ? ` The last ${lately.length} broadcasts averaged ${avg.toFixed(1)}.` : null,
          ' A refusal leaves the original offer open.')) : null,
      choice === 'wait' && now === b.deadline ? h('p', { class: 'help warn', id: 'bids-deadline' }, 'This is the last week to answer. Without an answer you stay with Channel 6.') : null,
      bidsPlans(o, set),
    ] : null,
    marketNow ? h('div', { class: 'form-row', id: 'bids-market-row' }, h('label', { class: 'label', for: 'bids-market' }, `${mkt?.name ?? 'The new market'}`),
      h('select', { id: 'bids-market', onchange: (e: Event) => { const v = (e.target as HTMLSelectElement).value; put({ market: v ? Number(v) : undefined }); } },
        h('option', { value: '', selected: d.market === undefined }, 'No Saturday there yet'),
        weeks.map((wk) => h('option', { value: wk, selected: d.market === wk }, `${nightLabel(wk, 'Sat')} · week ${wkNo(wk)} · ${broadcastsWord(broadcastsBefore(wk, dealFrom))}`))),
      h('span', { class: 'help', id: 'bids-market-help' }, `A city of ${(mkt?.population ?? 0).toLocaleString('en-US')} where the office has never run: a ${(mkt?.capacity ?? 0).toLocaleString('en-US')}-seat hall, on a week with no big Saturday at home. Its house is only what its viewers know: the main event's two, and half the semi-main's. The ending needs ${barsOf(TV_BIDS, ctx.game!.world).marketHouse.toLocaleString('en-US')}. ${known.length ? `Known there now: ${known.map((k) => `${nameOf(k.id)} (${knownWords(k.v)})`).join(', ')}.` : 'Nobody is known there yet: the network\'s broadcasts teach it the faces.'} Book it once; it can't be moved.`),
      floor ? h('p', { class: floor.short ? 'help warn' : 'help', id: 'bids-market-floor' }, floor.text) : null,
      easyDraw ? h('p', { class: 'help', id: 'bids-market-draw' }, easyDraw) : null,
      ((f) => {
        // Easy (D201): what the plan followed says about the Saturday this week.
        if (!f || open) return null;
        const dec = f.p.decision?.market !== undefined ? f.p.decision : null, ck = planCheckText(f.p, f.a.fig);
        const chosen = !!dec && d.market === dec.market;
        const text = chosen ? null : dec ? planDecisionText(dec) : f.p.id === 'money' ? 'The money plan books it only with room to spare over the bar at the last call.' : f.p.id === 'market' ? 'The plan waits for the last call, when the broadcasts have taught it the most faces.' : null;
        // Once the draft holds the plan's date (the 0.58.0 review), a status, not the same imperative again.
        const act = dec ? (chosen ? h('span', { class: 'note', id: 'bids-market-plan-set' }, `Week ${wkNo(dec.market!)} selected · confirm at the Office.`)
          : [' ', h('button', { class: 'link', id: 'bids-market-plan-use', onclick: () => ctx.setPlan(f.p.id, bidsPlanMoves(dec), o, set) }, 'Book it as the plan says')]) : null;
        // The plan's checkpoint and its fix stay beside the control (the 0.58.0 review): a big show's priority can take the
        // top line, which then says only the plan's status. Not twice: with Easy's estimate shown above it, the market plan's
        // figures (the same house) give way to it; its fix stays.
        const dup = !!easyDraw && f.p.id === 'market';
        const check = ck && (!dup || ck.fix) ? h('span', { id: 'bids-market-check' }, text ? ' ' : '', dup ? null : ck.text, ck.fix ? `${dup ? '' : ' '}${ck.fix}` : '') : null;
        return text || check || act ? h('p', { class: 'help', id: 'bids-market-plan' }, h('b', {}, `${PLAN_NAMES[f.p.id]}: `), text, check, act) : null;
      })(followedPlan())) : null);
}

/** The letters' names and dates (D197 paper). */
function bidsCtx(): LetterContext {
  const w = ctx.game!.world, local = w.bids?.left ?? (w.tv && !w.tv.network ? w.tv : undefined);
  return { saturday: (wk) => `Saturday, ${dateFull(nightDate(wk, 'Sat'))}`, town: (id) => ctx.townById(id)?.name ?? id, term: (o, t) => ctx.termName(o, t as never), local: local?.station.name ?? 'Channel 6', monday: (wk) => dateFull(ctx.openDate(wk)), localCall: local?.station.callSign ?? '', to: directory(w).office, taken: directory(w).taken };
}
/** The networks' letters in the Inbox (D197 paper): the offers, the answer to a counter, the letters after the choice; the last three weeks'. */
function bidsMail(): WeekReport['items'] {
  const w = ctx.game?.world, b = w?.bids;
  if (!w || !b || !ctx.bidsRun()) return [];
  const now = w.week + 1;
  return bidsLetters(b, now, bidsCtx()).filter((l) => l.week > now - 3).map((l) => ({ id: l.id, channel: l.channel, paper: l.paper, masthead: l.masthead, headline: l.headline, body: l.body }));
}
/**
 * The Courier's Saturday television listings (D197 paper): the evening's programmes on the deal's home station, the show
 * in its slot with the pairings that aired, from the latest broadcast since the letters (or `week`'s).
 */
function listingsClip(id: string, week?: number): HTMLElement | null {
  const { nameOf } = ctx;
  const w = ctx.game!.world, b = w.bids, tv = w.tv;
  if (!b || !tv) return null;
  const e = [...tv.episodes].reverse().find((x) => x.week >= b.letters && (week === undefined || x.week <= week));
  if (!e) return null;
  const net = tv.network, start = net ? slotStart(net.slot.label) : LOCAL_SLOT.start;
  if (start === null) return null;
  const st = net ? net.stations.find((s) => (s.reach[w.towns[0]?.id ?? ''] ?? 0) > 0) ?? net.stations[0]! : tv.station;
  const pair = (x: { wrestlers: readonly [string, string] } | null | undefined) => (x ? `${nameOf(x.wrestlers[0])} vs. ${nameOf(x.wrestlers[1])}` : null);
  const bouts = [pair(e.bout), pair(e.second)].filter((x): x is string => !!x);
  const note = `${w.promotion?.name ?? 'Wrestling'} from ${townIn(w, e.townId)}${bouts.length ? `: ${bouts.join('; ')}` : ''}.${e.interview ? ` Interview: ${nameOf(e.interview.wrestlerId)}.` : ''}`;
  const rows = listings({ start, minutes: net ? net.slot.minutes : LOCAL_SLOT.minutes }, { title: 'Wrestling', note });
  const sat = nightDate(e.week, 'Sat');
  return h('figure', { class: 'sf-clip tv-listings', id },
    h('p', { class: 'sf-clip-mast' }, paperName(w.towns[0]?.name ?? HOME_TOWN), h('span', {}, `${dayName(sat)}, ${dateFull(sat)}`)),
    h('p', { class: 'sf-clip-head' }, `Television · ${st.callSign}`),
    h('figcaption', {}, `${st.name}${net ? `, for ${net.name}` : ''}. Saturday evening.`),
    h('table', {}, rows.map((r) => h('tr', { class: r.ours ? 'ours' : '' }, h('td', { class: 't' }, r.time), h('td', {}, r.title, r.note ? h('span', { class: 'ln' }, r.note) : null)))));
}
/** The accountant's report on the deal (D197 paper): what television paid over the run, and what the deal did for the territory. */
function accountantReport(): HTMLElement | null {
  const { dollars, nameOf } = ctx;
  const g = ctx.game!, w = g.world, b = w.bids, tv = w.tv;
  if (!b) return null;
  const after = afterRunOf(tv, TV_BIDS.endWeek);
  const rows = accountantRows({ bids: b, tv, after, local: bidsCtx().local });
  const money = (c: number) => `${c < 0 ? '−' : ''}${dollars(Math.abs(c))}`;
  const last = g.reports.find((r) => r.week === TV_BIDS.endWeek), classic = last?.nights.find((n) => n.kind !== 'loop' && n.capacity > 0);
  const given = givenList(tv, b.letters, b.endWeek), pair = classicPair();
  const isPair = (x: { a: string; b: string }) => !!pair && pair.includes(x.a) && pair.includes(x.b);
  const mk = w.market;
  const mNight = b.market && mk ? g.reports.find((r) => r.week === b.market!.week)?.nights.find((n) => n.townId === mk.id || n.town === mk.name) : undefined;
  const notes = [
    classic ? `The Classic drew ${classic.attendance.toLocaleString('en-US')} for ${dollars(classic.gate)}, against the line of ${dollars(classicFloorGate(g.scenario))}.` : null,
    given.length ? `The air gave away ${given.length === 1 ? 'one pairing' : `${given.length} pairings`} before the Classic. ${nameOf(given[0]!.a)} vs. ${nameOf(given[0]!.b)} lost the most, ${lossPct(givenAtHome(given[0]!.share))} of its Classic draw${isPair(given[0]!) ? ', and it was the Classic\'s main event' : ''}.` : 'Nothing was given away on the air: every pairing came to the Classic whole.',
    `The face ending (${Math.round(TV_BIDS.faceRecognition * 100)}% in ${TV_BIDS.faceTowns} towns besides ${bidsHall()?.name ?? 'home'}): ${ctx.faceGoalLine()}`,
    mk ? (mNight ? `${mk.name}: ${mNight.attendance.toLocaleString('en-US')} paid ${dollars(mNight.gate)} on the office's first night there.` : `${mk.name}: no Saturday was run there.`) : null,
  ].filter((x): x is string => !!x);
  return h('section', { class: 'acct-report sf-tally sf-settle', id: 'end-accountant', 'aria-labelledby': 'end-accountant-title' },
    h('h3', { id: 'end-accountant-title' }, ctx.ic('books', 14), 'The accountant\'s report on the deal'),
    h('table', {}, rows.map((x) => h('tr', { id: `acct-${x.key}`, ...(x.key === 'net' ? { class: 'total' } : {}) },
      h('th', { scope: 'row' }, x.label), h('td', { class: `num${x.cents < 0 && x.key === 'net' ? ' bad' : ''}` }, money(x.cents))))),
    h('ul', { class: 'acct-notes', id: 'acct-notes' }, notes.map((t) => h('li', {}, t))),
    h('p', { class: 'acct-sign' }, 'The accountant'));
}

/** The gate is measured at the price when the letters came, even if the player has since repriced Saturday. */
function bidsTargets() {
  const g = ctx.game!, x = bidsBars(g.scenario, g.world), sc = g.scenario, hall = bidsHall();
  const at = sc.classicLine && hall ? ` (${hall.capacity.toLocaleString('en-US')} at ${ctx.price(sc.classicLine / hall.capacity)})` : '';
  return {
    required: `Required in Week ${ctx.wkNo(x.endWeek)} · ${nightLabel(x.endWeek, 'Sat')}`,
    floor: sc.classicLine === undefined ? 'The Classic must run.' : `${goalMoney(classicFloorGate(sc))} · Match or beat the gate from a full house at the price when the letters came${at}.`,
    also: 'Also meet one target by the Classic',
    money: `Net at least ${goalMoney(x.money)} including the net from guaranteed future weeks${sc.moneyGate ? ` and gross at least ${goalMoney(sc.moneyGate)} at the Classic` : ''}.`,
    market: `Draw at least ${x.marketHouse.toLocaleString('en-US')} on a Saturday in ${g.world.market?.name ?? 'the new market'}.`,
  };
}

/** The takeover's letter (D197): the renewed telecast, the two offers, the endings and the Classic's line. */
function bidsIntro(): HTMLElement {
  const { Cap } = ctx;
  const g = ctx.game!, b = g.world.bids, mk = g.world.market, targets = bidsTargets();
  return h('div', { id: 'intro-bids' },
    h('p', {}, `Channel 6 renewed your Saturday telecast, and it runs on past the Classic. Now two networks have written for it, and their letters are on the desk:`),
    b ? h('ul', { class: 'plain', id: 'intro-offers' }, b.offers.map((o) => h('li', {}, h('b', {}, `${Cap(o.name)}. `),
      `${o.slot.label}, ${o.slot.bouts === 2 ? 'two bouts and an interview' : 'one bout and an interview'}, on ${o.stations.length} stations, ${o.weeks} weeks guaranteed at ${ctx.dollars(o.fee)} a week.${o.stations.some((s) => mk && (s.reach[mk.id] ?? 0) > 0) ? ` One of them reaches ${mk!.name}, where you've never run.` : ''}`))) : null,
    b ? h('p', {}, `Answer by the end of Week ${ctx.wkNo(b.deadline)} (${nightLabel(b.deadline, 'Sat')}): take one, counter one term on one of them first, or stay with Channel 6. Whoever carries the show, its towns learn the faces on it, and a result settled on the air is a rematch they've seen for free.`) : null,
    h('p', { id: 'intro-classic' }, h('b', {}, targets.required), ` · ${targets.floor}`),
    h('p', {}, h('b', {}, targets.also)),
    h('ul', { class: 'plain', id: 'intro-endings' },
      h('li', {}, h('b', {}, 'Money. '), targets.money),
      h('li', {}, h('b', {}, 'A face across the towns. '), `${ctx.faceGoalName()}.`),
      h('li', {}, h('b', {}, 'A new market. '), targets.market)),
    h('details', {}, h('summary', {}, 'What a rematch on TV costs'), classicRules(givenAtHome(1))),
    h('blockquote', { class: 'advice', id: 'intro-booker' }, ctx.bookerFace(), h('p', {}, '“The hour has room to bring a new face along. The late show has the city. Don’t give them December’s main event for nothing.”'), h('p', { class: 'note' }, `${Cap(ctx.bookerName())}, your booker`)));
}

/** The bids' goals (D197), each with where it stands. */
function bidsGoals(): HTMLElement {
  const { goalRow } = ctx;
  const g = ctx.game!, w = g.world, x = bidsBars(g.scenario, w);
  const { after, net, reached, classicNight } = bidsEvidence();
  const weeks = after.weeks ? `, including ${after.weeks} guaranteed week${after.weeks === 1 ? '' : 's'}` : '';
  const played = marketPlayed(), market = g.answers.owner?.bids?.market ?? w.bids?.market?.week;
  const booked = !market ? 'None booked.' : milestone(market, played ? `Drew ${played.house.toLocaleString('en-US')}` : market <= w.week ? 'No show' : 'Booked');
  const targets = bidsTargets();
  const routes = g.verdict && routeRows(g.verdict, ['money', 'face', 'market'], ['house'], reached);
  const route = (key: GoalResult['id'], progress: string): GoalLine => ({
    id: `bids-goal-${key}`, progress, state: reached.includes(key) ? 'current' : 'pending', route: routes?.rows.find(r => r.goal.id === key)?.role,
  });
  return h('section', { class: 'panel' }, h('h3', {}, `${x.title} · ${targets.required}`),
    h('div', { class: 'goals', id: 'bids-goals' },
      goalRow('house', targets.floor, 'office', { id: 'bids-goal-house', progress: classicNight ? `Gate ${goalMoney(classicNight.gate)}` : null }),
      h('h4', {}, targets.also),
      goalRow('money', targets.money, 'books', route('money', `${net > 0 ? '+' : ''}${goalMoney(net)}${g.verdict ? '' : ' so far'}${weeks}.`)),
      goalRow('face', `Get one wrestler to ${Math.round(x.faceRecognition * 100)}% recognition in ${ctx.countWord(x.faceTowns)} other towns outside ${bidsHall()?.name ?? 'home'}.`, 'books', route('face', ctx.faceGoalLine())),
      goalRow('market', targets.market, 'office', route('market', booked))));
}

/**
 * Easy's advice in the Television Bids (D201): the figures the page shows and the three plans read from them, the same
 * function `sim bids`' advice policies follow. Easy follows the recommended plan (its memory kept with the save as the
 * last week left it); Normal reads the plans without a pick; Hard has none.
 */
function officeAdvice(): { fig: BidsFigures; adv: BidsAdvice } | null {
  const g = ctx.game;
  if (!g || !ctx.bidsRun() || ctx.blind() || !g.world.bids) return null;
  const read = bidsFiguresOf(g.world, ctx.C, g.scenario.startCash, bidsBars(g.scenario, g.world));
  if (!read) return null;
  // The new market's estimate at the Saturday price the Office's draft holds (the 0.57.0 review: one estimate, the
  // booking row's and the plan's).
  const draft = g.draft?.key === 'owner' && g.draft.week === read.week ? g.draft.value as OwnerDraft : null;
  const view = ctx.officeStep()?.view ?? ctx.lastOwnerView;
  const road = draft?.price ?? g.answers.owner?.ticketPrice ?? view?.ticketPrice;
  const priced = view?.calendar.week === read.week && road ? classicRoad(read, view, road, ctx.C) : read;
  const fig = { ...priced, saturdayPrice: satDraftPrice() };
  const easy = ctx.level() === 'easy', face = easy ? g.bidsAdvice?.face : undefined, following = easy ? ctx.bidsChosen() : null;
  return { fig, adv: bidsAdvice(fig, { ...(face ? { face } : {}), ...(following ? { following } : {}) }) };
}
const PLAN_NAMES: Readonly<Record<BidsPlanId, string>> = { money: 'Money', face: 'A face', market: 'The new market' };
/**
 * The plan Easy follows this week, with its face (null off Easy): the one the owner chose while it can still make its
 * ending, else the recommendation; `chosen` when it's the owner's.
 */
function followedPlan(): { a: { fig: BidsFigures; adv: BidsAdvice }; p: BidsPlanAdvice; chosen: boolean } | null {
  const a = ctx.level() === 'easy' ? officeAdvice() : null;
  if (!a) return null;
  const mine = ctx.bidsChosen(), chosen = !!mine && a.adv.plans[mine].open;
  return { a, p: a.adv.plans[chosen ? mine! : a.adv.recommended], chosen };
}
/** Why the Office recommends its plan, in its own words. */
function planWhyText(adv: BidsAdvice): string {
  const w = adv.why;
  if (w.kind === 'reach') return `${ctx.Cap(ctx.offerName('challenger'))}'s hour${w.countered ? ', with the fourth station,' : ''} reaches ${w.strong} town${w.strong === 1 ? '' : 's'} besides home strongly, and a face needs ${w.need}. ${w.strong >= w.need ? 'It can make one.' : 'It can\'t make one, so the half-hour and the new market are the better road.'}`;
  if (w.kind === 'switch') return `${PLAN_NAMES[w.from]} can't make its ending now. ${PLAN_NAMES[w.to]} still can, on the same deal.`;
  if (w.kind === 'kept') return `You chose ${PLAN_NAMES[w.plan]}, and it can still make its ending.`;
  if (w.kind === 'lost') return `${PLAN_NAMES[w.plan]} can't make its ending now, and no other plan can. The Office keeps the Classic full and the costs down.`;
  if (w.kind === 'deal') return `On the deal you took, ${PLAN_NAMES[w.plan].replace(/^./, (c) => c.toLowerCase())} is the plan that can still make its ending.`;
  return 'No plan can make its ending on the deal you took. The Office keeps the Classic full and the costs down.';
}
/** What a new market booked short of its house at the last call would bring and cost (I469), once the books can say. */
function anywayText(fig: BidsFigures): string {
  const night = marketNight(fig);
  return night ? ` ${marketAnyway(night)}` : '';
}
/** What the Classic must gross for the money ending (I469), at Saturday's price as the Office holds it. */
function classicSays(fig: BidsFigures) {
  const n = classicNeed(fig, classicFloorGate(ctx.game!.scenario));
  if (!n) return null;
  const lines = classicLines(n, ctx.game!.world.market?.name ?? 'the new market', ctx.game!.scenario.moneyGate);
  if (fig.books?.repeatSellouts && n.kind !== 'made') lines.last += ' That counts on the high forecast in road towns that sold out lately.';
  return { ...lines, minimum: n.gate === ctx.game!.scenario.moneyGate };
}
/** A plan's checkpoint as the Office states it, and its fix when it's behind. */
function planCheckText(p: BidsPlanAdvice, fig: BidsFigures): { text: string; fix: string | null } | null {
  const { wkNo, dollars } = ctx;
  const cp = p.checkpoint, mk = ctx.game!.world.market;
  if (!cp) return null;
  const by = `week ${wkNo(cp.week)}`;
  if (cp.metric === 'record') return {
    // The last episodes' average is the same for every plan: the plans box says it once, in its lead (`bidsAverage`).
    text: `The counter is answered on this week's Channel 6 audience: ${cp.target.toFixed(1)} or better.`,
    fix: cp.state === 'behind' ? 'Air the plan\'s pick this week: the biggest stars\' bout and the best talker on the card.' : null,
  };
  if (cp.metric === 'face') {
    const who = p.face ? ctx.nameOf(p.face) : 'The plan\'s wrestler', bar = fig.bars.faceRecognition, v = pctUnder(cp.now ?? 0, cp.target, bar), pc = (x: number) => `${Math.round(x * 100)}%`;
    return {
      text: cp.state === 'ahead' ? `${who} is at the ${pc(bar)} mark in ${fig.bars.faceTowns} towns besides home (${v} in the ${fig.bars.faceTowns === 3 ? 'third' : `${fig.bars.faceTowns}th`} best): the face ending is there.` : `${who}: ${v} in ${p.face ? ctx.pro(p.face).his : 'the wrestler\'s'} ${fig.bars.faceTowns === 3 ? 'third' : `${fig.bars.faceTowns}th`} best town besides home. The plan wants ${pc(cp.target)} by ${by}${cp.target < bar ? `, and ${pc(bar)} by the Classic` : ''}.`,
      fix: cp.state === 'behind' ? `Keep ${who} on the air every week: a bout and an interview (the plan's pick on the broadcast).` : null,
    };
  }
  if (cp.metric === 'market') {
    const town = mk?.name ?? 'The new market', now = Math.round(cp.now ?? 0).toLocaleString('en-US'), bar = fig.bars.marketHouse;
    // Played: the house it drew (the 0.58.0 review), not the estimate.
    const played = marketPlayed();
    if (played) return { text: `${town} drew ${played.house.toLocaleString('en-US')} in week ${wkNo(played.week)}${played.house >= bar ? `, over the ${bar.toLocaleString('en-US')} the ending needs` : `: ${(bar - played.house).toLocaleString('en-US')} under the ${bar.toLocaleString('en-US')} the ending needs`}.`, fix: null };
    // The estimate's assumption stays in view: the two best known there on top, the next two below.
    const basis = ` (the two best known there on top, the next two below, at ${ctx.price(fig.saturdayPrice ?? 0)})`;
    const lastCall = !fig.bids.market && cp.state === 'behind' && cp.week === fig.week;
    return {
      text: cp.state === 'ahead' ? `${town} would draw about ${now} today${basis}, over the ${bar.toLocaleString('en-US')} the ending needs.`
        : lastCall ? `${town} would draw about ${now} today${basis}: ${(bar - Math.round(cp.now ?? 0)).toLocaleString('en-US')} short at this price. Last chance to book.${anywayText(fig)}`
          : `${town} would draw about ${now} today${basis}. The plan wants ${cp.target.toLocaleString('en-US')} by ${by}${cp.target < bar ? ` and ${bar.toLocaleString('en-US')} by the last call` : ''}.`,
      fix: cp.state === 'behind' ? lastCall ? 'A lower Saturday price draws more there.' : 'Let the main event\'s less known wrestler talk, so both are known there (the plan\'s pick on the broadcast).' : null,
    };
  }
  // From the week after November's big Saturday the books can say what the Classic itself has to bring (I469).
  const says = classicSays(fig);
  return {
    text: says ? `${says.hand} ${says.need}` : `On pace for ${dollars(cp.now ?? 0)} with the deal's guaranteed weeks; the ending needs ${dollars(cp.target)}${fig.bars.moneyGate ? ` and a Classic gate of ${goalMoney(fig.bars.moneyGate)}` : ''}.`,
    fix: cp.state === 'behind' ? 'The money plan has no lever left on the air: keep the costs down, and the Classic full.' : null,
  };
}
/** A plan's word on the bids as the Office's draft holds it. */
const planDraft = (dec: BidsDecision): Partial<BidsDraft> => dec.counter ? { counter: dec.counter, accept: undefined } : dec.accept ? { accept: dec.accept, counter: undefined } : dec.market !== undefined ? { market: dec.market } : {};
/** A Bids plan's moves into the Office's draft (the 0.58.0 review), as `setPlan` takes them. */
const bidsPlanMoves = (dec: BidsDecision): Record<string, unknown> => Object.fromEntries(Object.entries(planDraft(dec)).map(([k, v]) => [`bids.${k}`, v]));
/** What a plan's word says, in a line. */
function planDecisionText(dec: BidsDecision | null): string | null {
  const { offerName } = ctx;
  if (!dec) return null;
  if (dec.counter) return `Counter ${offerName(dec.counter.offer)} for ${ctx.termName(dec.counter.offer, dec.counter.term)} this week.`;
  if (dec.accept) return dec.accept === 'local' ? 'Stay with Channel 6.' : `Take ${offerName(dec.accept)}'s offer this week.`;
  if (dec.market !== undefined) return `Book ${ctx.game!.world.market?.name ?? 'the new market'}'s Saturday for ${nightLabel(dec.market, 'Sat')}: this is the last call.`;
  return null;
}
/** Channel 6's last episodes' average, said once in the plans box's lead while a plan's checkpoint is the counter's. */
function bidsAverage(adv: BidsAdvice): HTMLElement | null {
  const now = BIDS_PLANS.map((id) => adv.plans[id].checkpoint).find((cp) => cp?.metric === 'record' && cp.now !== null)?.now;
  return now == null ? null : h('span', { id: 'bids-average' }, ` Channel 6's last broadcasts averaged ${now.toFixed(1)}.`);
}
/** The Office's plans at the letters (D201): Easy recommends one, with why; Normal lists them. */
function bidsPlans(o: OwnerDraft, set: (patch: Partial<OwnerDraft>, rerender?: boolean) => void): HTMLElement | null {
  const { dollars } = ctx;
  const a = officeAdvice();
  if (!a) return null;
  const easy = ctx.level() === 'easy', rec = a.adv.recommended;
  // The plan the owner chose is the one followed (the 0.57.0 review): the box says so, and marks it.
  const f = easy ? followedPlan() : null, mine = f?.chosen ? f.p.id : null;
  const order = easy ? [rec, ...BIDS_PLANS.filter((x) => x !== rec)] : [...BIDS_PLANS];
  return h('div', { class: 'bid-plans', id: 'bids-plans' },
    h('h4', {}, 'The Office\'s plans'),
    easy ? h('p', { class: 'note', id: 'bids-recommend' }, mine && mine !== rec
      ? [h('b', {}, `Following the Office's plan: ${PLAN_NAMES[mine]}. `), `You chose it. The Office recommends ${PLAN_NAMES[rec]}: `, planWhyText(a.adv), bidsAverage(a.adv)]
      : [h('b', {}, `${mine ? 'Following the Office\'s plan' : 'The Office recommends'}: ${PLAN_NAMES[rec]}. `), planWhyText(a.adv), bidsAverage(a.adv)])
      : h('p', { class: 'note', id: 'bids-plans-lead' }, 'One plan for each ending. Which to follow is your call.', bidsAverage(a.adv)),
    order.map((id) => {
      const p = a.adv.plans[id], ck = p.checkpoint?.metric === 'record' ? null : planCheckText(p, a.fig), dec = planDecisionText(p.decision);
      const counter = p.decision?.counter;
      return h('div', { class: `bid-plan${easy && id === rec ? ' suggested' : ''}`, id: `bids-plan-${id}` },
        h('b', {}, PLAN_NAMES[id]), easy && id === rec ? [' ', h('span', { class: 'badge' }, 'Recommended')] : null, id === mine ? [' ', h('span', { class: 'badge' }, 'Chosen')] : null,
        ((e) => e ? [' ', h('span', { class: 'badge warn', id: `bids-plan-${id}-edited`, title: `You changed ${e} since the plan set it.` }, 'Edited'), h('p', { class: 'note' }, `You changed ${e} since the plan set it.`)] : null)(id === mine ? ctx.planEditWords(o, id) : null),
        h('ul', { class: 'plain' },
          h('li', {}, h('span', { class: 'label' }, 'Deal '), `${ctx.Cap(ctx.offerName(p.offer))}${counter ? `, ask for ${ctx.termName(counter.offer, counter.term)}` : ''}`),
          h('li', {}, h('span', { class: 'label' }, 'Money '), counter ? `${dollars(p.money.letter)} on the letter's terms, ${dollars(p.money.countered)} if the counter is agreed` : dollars(p.money.letter)),
          h('li', {}, h('span', { class: 'label' }, 'On the air '), id === 'money' ? 'the booker\'s picks, which keep the Classic\'s pairings off a result' : id === 'face' ? `${p.face ? ctx.nameOf(p.face) : 'one young wrestler'}: a bout and an interview every week, never the Classic's main event` : 'the main event and the card\'s biggest star, so the new market learns the faces on top'),
          id === 'money' && ctx.game!.scenario.moneyGate ? h('li', {}, bidsTargets().money) : null,
          ck ? h('li', { id: `bids-plan-${id}-check` }, h('span', { class: 'label' }, 'Checkpoint '), ck.text) : null),
        // The plan's answer is its Deal line above; only the new market's booking, which no line above says, keeps its note.
        dec ? h('div', { class: 'row' }, p.decision!.market !== undefined ? h('span', { class: 'note' }, dec) : null, h('button', { class: 'secondary', id: `bids-plan-${id}-use`, 'aria-pressed': String(id === mine), onclick: () => ctx.setPlan(id, bidsPlanMoves(p.decision!), o, set) }, 'Use this week\'s picks')) : null);
    }));
}

/** The bids' lines at the Office (D197): the letters until answered, the new market's Saturday, the Classic's gate. */
function bidsPriorities(): Priority[] {
  const { officeStep } = ctx;
  const g = ctx.game!, b = g.world.bids, now = g.world.week + 1, out: Priority[] = [], mk = g.world.market;
  if (!b) return out;
  const toOffice = (label: string) => ({ id: 'priority-go', label, to: () => { const el = document.getElementById('bids'); el?.scrollIntoView({ block: 'start' }); (el?.querySelector('input, select') as HTMLElement | null)?.focus({ preventScroll: true }); } });
  if (bidsOpen(b, now)) {
    const answered = !!ctx.game!.answers.owner?.bids?.accept;
    out.push(officeStep() || !answered
      ? { tier: 1, kind: 'bids', icon: 'tv', short: `The letters · ${now === b.deadline ? 'answer this week' : `answer by ${ctx.saturdayWords(b.deadline)}`}`,
          text: `The networks need your answer by ${nightLabel(b.deadline, 'Sat')}.`,
          ...(officeStep() ? { go: toOffice('Read the letters') } : {}) }
      : { tier: 2, kind: 'bids', icon: 'tv', text: `You answered the networks at the Office: ${bidsWords(ctx.game!.answers.owner!.bids) ?? ''}.` });
  }
  const ch = b.chosen, f = followedPlan(), read = officeAdvice()?.fig, says = read ? classicSays(read) : null;
  // Easy's plan carries the new market's checkpoint and its one action (the 0.57.0 review); without a plan, this line.
  if (!f && ch && ch.offer !== 'local' && !b.market && mk && officeStep() && marketOpen(b, undefined, mk.id, now)) out.push({ tier: 2, kind: 'bids-market', icon: 'ticket', text: `${ctx.Cap(ctx.offerName(ch.offer))} reaches ${mk.name}. Book a Saturday there at the Office, before the Classic.`, go: toOffice(`Book ${mk.name}`) });
  if (b.market?.week === now && mk) out.push({ tier: 1, kind: 'bids-market', icon: 'ticket', short: `${mk.name} · this Saturday`, text: marketKnown().length
    ? `The Saturday in ${mk.name} is this week. Its house is only who its viewers know: put the best known there on top.`
    : `The Saturday in ${mk.name} is this week, and nobody there knows the faces yet: it draws the hall's floor whoever is on top.` });
  const warning = g.scenario.moneyGate && now === TV_BIDS.endWeek ? bidsPriceWarning(satDraftPrice()) : null;
  if (now === TV_BIDS.endWeek) out.push({ tier: 1, kind: 'bids-classic', icon: 'ticket', text: [`Every ending needs the Classic to gross ${ctx.dollars(classicFloorGate(g.scenario))} this Saturday.`,
    warning && (!says || says.minimum) ? `Money needs ${goalMoney(TV_BIDS.classicMoney.net)} clear including guarantees.`
      : says?.last ?? (g.scenario.moneyGate ? bidsTargets().money : null),
    warning ? `The minimum gate for Money is out of reach at this price. ${warning}` : null].filter(Boolean).join(' ') });
  // Normal has no plan to carry the figure, so it has its own line once the books can say it (I469).
  else if (!f && says) out.push({ tier: 2, kind: 'bids-money', icon: 'ticket', text: `The money ending: ${says.hand.replace(/^./, (c) => c.toLowerCase())} ${says.need}` });
  // Easy (D201): the plan followed, its checkpoint, and its fix or switch when it slips; at the last call, its booking.
  if (f && now <= TV_BIDS.endWeek - 1) {
    const ck = planCheckText(f.p, f.a.fig), sw = f.a.adv.why.kind === 'switch', slip = f.p.checkpoint?.state === 'behind';
    const book = f.p.decision?.market !== undefined && !bidsOpen(b, now) ? planDecisionText(f.p.decision) : null;
    // The Office's plans, said once: the line is the plan's status; a switch, a lost plan or none left is news, so the
    // line says why. The plan's figures and its fix live beside its control at the Office (the plans box at the letters,
    // the new market's row after) and come to this line only in the weeks with no such control.
    const homed = bidsOpen(b, now) || (!!mk && marketOpen(b, undefined, mk.id, now));
    const status = planStatus(PLAN_NAMES[f.p.id], f.p.checkpoint?.state ?? null, null);
    const core = sw || ['lost', 'none'].includes(f.a.adv.why.kind) ? sentences(planWhyText(f.a.adv), slip && ck?.fix ? `Fix: ${ck.fix}` : null, homed ? null : ck?.text)
      // The deal's plan (the one a deal taken by hand leaves open) is said with its status every week after.
      : sentences(f.a.adv.why.kind === 'deal' ? `On the deal you took: ${status}` : status, homed ? null : ck?.text, slip && !homed ? ck?.fix : null);
    out.push({ tier: sw || slip || book ? 1 : 2, kind: 'bids-plan', icon: 'tv', ...(sw || slip || book ? { short: `${PLAN_NAMES[f.p.id]} · ${sw ? 'switch plans' : book ? 'the last call' : 'behind'}` } : {}),
      text: [core, book].filter(Boolean).join(book && !/[.!?]$/.test(core) ? '. ' : ' '),
      ...(book && officeStep() && mk ? { go: toOffice(`Book ${mk.name}`) } : {}) });
  }
  return out;
}

/**
 * The networks in the Feuds tab (D197): the deal on the air, the Classic's line, what the air has given away of the
 * Classic's pairings since the letters, the best known away from home, and the new market.
 */
function bidsPanel(): HTMLElement | null {
  const { offerName, wkNo, nameOf } = ctx;
  const g = ctx.game!, w = g.world, b = w.bids, tv = w.tv, now = w.week + 1, mk = w.market;
  if (!b || ctx.screen !== 'play' || now > TV_BIDS.endWeek) return null;
  const net = tv?.network, ch = b.chosen;
  const pending = !ch && g.answers.owner?.bids?.accept;
  const status = pending === 'local' ? 'You chose to stay with Channel 6.'
    : pending ? `${ctx.Cap(offerName(pending))} · Starts ${ctx.weekLabel(now + 1, false)}`
    : !ch ? `Sign by Week ${wkNo(b.deadline)} or stay with Channel 6. Deadline ${nightLabel(b.deadline, 'Sat')}.`
    : ch.offer === 'local' ? `${ch.answered ? 'You stayed' : 'The deadline passed, so you stayed'} with Channel 6: ${tv ? moneyText({ fee: tv.fee, production: tv.production }) : ''}.`
    : net && now >= (tv?.from ?? 0) ? `On ${net.name}: ${net.slot.label}, ${net.stations.length} stations, guaranteed to ${ctx.wkDated(tv!.until)}.`
    : `You took ${offerName(ch.offer)}'s offer: its first broadcast is week ${wkNo(ch.week + 1)}.`;
  const given = givenList(tv, b.letters, now), pair = classicPair();
  const known = marketKnown();
  const isPair = (a: string, c: string) => !!pair && ((pair[0] === a && pair[1] === c) || (pair[0] === c && pair[1] === a));
  return h('section', { class: 'headliner', id: 'bids-panel', tabindex: -1, 'aria-labelledby': 'bids-title' },
    h('div', { class: 'fp-head' }, ctx.ic('tv', 16), h('b', { id: 'bids-title' }, 'The networks')),
    h('p', { class: 'note', id: 'bids-status' }, status),
    h('p', { id: 'bids-classic' }, `The Classic's line: ${ctx.dollars(classicLine())}, a full ${bidsHall()?.name ?? 'home'} house at the letters' price. Every ending needs its gate at least that.`),
    given.length ? h('div', {}, h('span', { class: 'label' }, 'Given away on the air since the letters'),
      h('ul', { class: 'plain', id: 'bids-given' }, given.map((x) => h('li', { class: isPair(x.a, x.b) ? 'warn-line' : '' },
        `${nameOf(x.a)} vs ${nameOf(x.b)}: draws ${lossPct(givenAtHome(x.share))} less at the Classic`, isPair(x.a, x.b) ? h('b', {}, ' · your Classic headliner') : null))))
      : h('p', { class: 'note', id: 'bids-given-none' }, 'Nothing given away yet.'),
    h('details', {}, h('summary', {}, 'What a rematch on TV costs'), classicRules(givenAtHome(1))),
    h('p', { class: 'note', id: 'bids-face' }, `The face ending needs one wrestler at ${Math.round(TV_BIDS.faceRecognition * 100)}% recognition in ${TV_BIDS.faceTowns} towns besides ${bidsHall()?.name ?? 'home'}. ${ctx.faceGoalLine()}`),
    ((clip) => (clip ? h('details', { class: 'bids-listings', id: 'bids-listings' }, h('summary', {}, 'Saturday\'s listings in the Courier'), clip) : null))(listingsClip('bids-listings-clip')),
    mk && (b.market || known.length) ? h('p', { class: 'note', id: 'bids-market' }, `${mk.name}: ${b.market ? `a Saturday booked, ${nightLabel(b.market.week, 'Sat')}. ` : ''}${known.length ? `Known there: ${known.map((k) => `${nameOf(k.id)} (${knownWords(k.v)})`).join(', ')}.` : 'Nobody is known there yet.'}`) : null);
}

function bidsEvidence() {
  const g = ctx.game!, sc = g.scenario, w = g.world, x = bidsBars(g.scenario, w), b = w.bids;
  const folded = w.status === 'folded' || !w.promotion;
  const last = g.reports.at(-1);
  const classicNight = ctx.lastShow(sc.endWeek, true), floor = classicFloorGate(sc);
  const after = afterRunOf(w.tv, sc.endWeek), run = (w.promotion?.cash ?? last?.cashAfter ?? 0) - sc.startCash, net = run + after.net;
  const face = faceProgress(w.tv?.recognition ?? {}, w.towns.slice(1).map(t => t.id), x.faceRecognition);
  const market = b?.market && w.market ? w.history.find(h => h.week === b.market!.week)?.shows.find(s => s.townId === w.market!.id) : undefined;
  // The judge gates all three results on the Classic. Show a reached target even when the required gate blocked the win.
  const reached: string[] = [];
  if (!folded) {
    if (net >= x.money && (!sc.moneyGate || (classicNight?.gate ?? 0) >= sc.moneyGate)) reached.push('money');
    if (face.towns.length >= x.faceTowns) reached.push('face');
    if (market && market.attendance >= x.marketHouse) reached.push('market');
  }
  return { folded, last, classicNight, floor, after, run, net, face, market, reached };
}

/** The bids' finale (D197): the verdict, the Classic's gate against its line, the money with the guaranteed weeks, the deal. */
function bidsEnd(): HTMLElement[] {
  const { Cap } = ctx;
  const g = ctx.game!, v = g.verdict!, w = g.world, x = bidsBars(g.scenario, w), b = w.bids;
  const { folded, last, classicNight, floor, after, run, net, face, market, reached } = bidsEvidence();
  const met = (id: string) => v.goals.some(y => y.id === id && y.met);
  const deal = !b?.chosen || b.chosen.offer === 'local' ? 'Channel 6' : ctx.offerName(b.chosen.offer);
  const heading = bidsHeading({ won: v.won, folded, houseMet: met('house'), classicGate: classicNight && classicNight.gate, floor,
    face: met('face') && face.id && face.towns.length >= x.faceTowns ? { name: ctx.nameOf(face.id), towns: face.towns.length, home: w.towns[0]!.name } : undefined,
    market: met('market') && market && w.market ? { town: w.market.name, attendance: market.attendance } : undefined,
    money: met('money'), net });
  const gateResult = g.scenario.moneyGate
    ? ` · Classic gate ${amount(classicNight?.gate ?? 0)} of ${amount(g.scenario.moneyGate)} · ${resultMargin(classicNight?.gate ?? 0, g.scenario.moneyGate)}` : '';
  const ends = ctx.routeGoals(v, ['money', 'face', 'market'], ['house'], y => {
    const label = y.id === 'face' ? ctx.faceGoalName() : y.id === 'house' ? `The Classic grosses ${amount(floor)} or more` : y.label;
    let detail = y.detail;
    if (y.id === 'face') detail = w.tv?.recognition
      ? `${ctx.faceGoalLine()} ${resultMargin(face.towns.length, x.faceTowns, n => `${n} town${n === 1 ? '' : 's'}`)}`
      : 'Recognition record unavailable.';
    if (y.id === 'money') detail = `${moneyResult(net)} · ${resultMargin(net, x.money)}${gateResult}`;
    if (y.id === 'house') detail = classicNight ? `${amount(classicNight.gate)} at the Classic · ${resultMargin(classicNight.gate, floor)}`
      : classicNight === null ? 'The Classic didn’t run.' : 'Gate unavailable.';
    if (y.id === 'market' && market) detail = `${market.attendance.toLocaleString('en-US')} paid · ${resultMargin(market.attendance, x.marketHouse, n => n.toLocaleString('en-US'))}`;
    return `${label}: ${folded ? 'promotion folded' : detail}`;
  }, id => id === 'money' ? 'the money' : id === 'face' ? 'a face across the towns' : w.market?.name ?? 'the new market',
    id => folded ? null : id === 'house' ? ctx.finalCard(classicNight) : b && ctx.verdictLink('Deal report', '#end-accountant'), reached);
  return [
    ctx.storageWarning ? h('div', { class: 'msg bad row', role: 'alert', id: 'finale-warning' }, h('span', {}, ctx.storageWarning),
      h('button', { id: 'finale-warning-export', onclick: (e: Event) => ctx.exportFinale(e.currentTarget as HTMLButtonElement) }, 'Export it')) : null,
    ctx.storageWarning && !ctx.finaleLeave ? h('p', { class: 'note', id: 'finale-export-status', role: 'status' }) : null,
    h('section', { class: 'panel desk', 'aria-labelledby': 'desk-title' },
      ctx.storyTitle(v.won, folded, heading),
      ctx.foldReason(folded),
      ends.route,
      h('p', { class: 'event-title', id: 'end-event' }, `${x.title} · ${Cap(deal)} · ${w.promotion?.name ?? ''}`),
      ends.goals,
      !folded ? h('div', { class: 'headline-stats' },
        h('div', { id: 'end-classic' }, h('span', { class: 'label' }, 'The Classic'), classicNight ? [h('b', { class: `num ${met('house') ? 'good' : 'bad'}` }, amount(classicNight.gate)), h('span', { class: 'note num' }, `${classicNight.attendance.toLocaleString('en-US')} of ${classicNight.capacity.toLocaleString('en-US')} · required ${amount(floor)}`)] : h('span', { class: 'note' }, classicNight === null ? 'Not run' : 'Gate unavailable')),
        h('div', { id: 'end-money' }, h('span', { class: 'label' }, 'The money'), h('b', { class: `num ${met('money') || reached.includes('money') ? 'good' : ''}` }, cashCell(net).text), h('span', { class: 'note num' }, `${cashCell(run).text} over the run${after.weeks ? `, ${cashCell(after.net).text} from ${after.weeks} guaranteed week${after.weeks === 1 ? '' : 's'}` : ''} · ${amount(x.money)} wanted${g.scenario.moneyGate ? ` · ${resultMargin(net, x.money)}${gateResult}` : ''}`)),
        h('div', { id: 'end-deal' }, h('span', { class: 'label' }, 'The deal'), h('b', {}, Cap(deal)), h('span', { class: 'note' }, b?.counter ? `countered for ${ctx.termName(b.counter.offer, b.counter.term)}: ${b.counter.agreed ? 'agreed' : 'refused'}` : 'no counter'))) : null,
      !folded ? h('div', { class: 'bids-paper' }, accountantReport(), listingsClip('end-listings', x.endWeek)) : null,
      ctx.unsavedPanel(),
      ctx.replayControls()),
    last ? ctx.weekReportPanel(last, true) : null].filter((y): y is HTMLElement => y !== null);
}

export {
  bidsPriceWarning, followedPlan, bidsPlanMoves, officeAdvice, bidsPanel, bidsIntro, satDraftPrice, bidsGoals, bidsMail,
  bidsHall, bidsPriorities, bidsWords, bidsSection, givenAtHome, PLAN_NAMES, bidsEnd,
};
