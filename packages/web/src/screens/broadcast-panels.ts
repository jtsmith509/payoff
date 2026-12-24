import { type Decision, type BookerView, type Weekday, type World, feudGrade, type MatchBooking, type PresenceRead, type BroadcastPick, homeTown as stationHome, AUDIENCE, RENEW_BAR, type Television, type RenewalCount, JUDGED_EPISODES, CHANNEL_SIX, AFTERGLOW, weekNights, townAtIndex, likelyHeadliners, type BidsPlanId, bidsBroadcast, recordWeek as bidsRecordWeek, renewalCount, bidsFiguresOf, barsOf, TV_BIDS, COUNTER_BAR, givenSince, givenKey, positionLabel, SECOND_BOUT } from '@payoff/engine';
import { readsFor, readMid } from '../presence';
import { outlookRange } from '../episode-parts';
import { nightDate, nightLabel } from '../civil';
import { trialLine, counterLead, airNote, airSlot, renewalLine, counterTarget, reachText as audienceReach, interviewLine, choiceTitle, type Finish, deskOptionPick } from '../broadcast-copy';
import { h } from '../dom';
import { followedPlan, givenAtHome, PLAN_NAMES } from './television-bids';
import { score2, airedFinish, dollars, FINISH_WORDS, Cap } from './formatters';
import { classicLoss, slotLimit, classicRules } from '../bids';
import { presenceLine } from './talent-file';
import { plainName } from '../plain-name';
import { board as page } from './board-page';
import { broadcastDesk, type BroadcastDeskContext } from './broadcast-desk';
import { airHelp } from '../help-copy';

type BroadcastDecision = Extract<Decision, { kind: 'broadcast' }>;
type AirDecision = Extract<Decision, { kind: 'air' }>;

interface Desk {
  firstNight(week: number): Weekday;
  bookerFace(): HTMLElement | null;
}

/** The page owns the live draft, the marked bout and all decisions. */
interface Picks extends Desk {
  pick: BroadcastPick;
  flagged: MatchBooking | undefined;
  off: string | null;
  bids: World['bids'];
  bookerOf(world: World): BookerView | null;
  pickPlan(id: BidsPlanId): void;
  plannedWords(match: MatchBooking): string | null;
  air(): void;
}

interface Offers extends Desk, Pick<BroadcastDeskContext, 'draft' | 'head' | 'town' | 'nameOf' | 'townName' | 'tasteKnown' | 'finishOf' | 'room' | 'notice' | 'air'> {
  view: BookerView | null;
}

export const samePairs = (x: readonly [string, string], y: readonly [string, string]) => (x[0] === y[0] && x[1] === y[1]) || (x[0] === y[1] && x[1] === y[0]);

/** The broadcast desk of a career on the offers' rules (I439). */
export function airPanel(d: AirDecision, inputs: Offers): HTMLElement {
  const { view: bv, firstNight, bookerFace, ...desk } = inputs;
  const { game, level, C, pairKeyOf, blind, lastOwnerView, helpCard, bustOf, bookerName, ic, setDraft } = page;
  const g = game!, tv = d.tv, wk = g.world.week + 1, rc = renewalCount(tv, wk), prev = tv.episodes.at(-1);
  const status = [!rc ? `Broadcast ${tv.episodes.length + 1}` : wk < rc.first ? `${nightLabel(rc.first, firstNight(rc.first))}–${nightLabel(rc.by, 'Sat')} · Need a ${RENEW_BAR.toFixed(1)} average` : null,
    prev && prev.week === wk - 1 ? `Last week ${prev.audience.toFixed(1)}` : null];
  const needs = rc && wk >= rc.first ? renewalLine(rc) : null;
  return broadcastDesk({
    ...desk, level: level(), station: tv.station.name, need: RENEW_BAR, week: wk, c: C,
    now: {
      heat: (ids) => { const p = ids.length === 2 ? bv?.pairs.get(pairKeyOf(ids[0]!, ids[1]!)) : undefined; return !p?.program ? null : blind() ? feudGrade(p.estHeat) : p.estHeat.toFixed(2); },
      power: (id) => { const r = lastOwnerView?.roster.find((x) => x.id === id); return r ? Math.round(r.starPower) : null; },
    },
    offers: d.offers, proposal: d.proposal, why: d.why,
    help: helpCard('air-help', 'What television can do', airHelp({ station: tv.station.name, counts: JUDGED_EPISODES, need: RENEW_BAR, towns: !!g.world.townRules })),
    status: h('div', { class: 'bc-phase' }, h('p', { id: 'broadcast-status' }, h('b', { id: 'broadcast-phase' }, tvPhase(tv, rc, wk).replace(/\.$/, '')), status.filter(Boolean).map((x) => ` · ${x}`)), needs ? h('p', { id: 'broadcast-need' }, needs) : null),
    bust: bustOf, booker: { face: bookerFace(), name: bookerName() }, icon: ic('tv', 15),
    set: (x) => setDraft(d.key, x),
  });
}

/** How a wrestler talks on the air, in words (D166): from the 0–1 figure the station's audience reads. */
const talkWords = (t: number) => t >= 0.7 ? 'a natural on the microphone' : t >= 0.55 ? 'good on the microphone' : t >= 0.4 ? 'gets by on the microphone' : 'stiff on the microphone';
/** The week whose broadcast fold the owner opened: it stays open while he picks in it. */
let broadcastMoreWeek = 0;
/** The booker's star range for a bout on the week's loop card, as forecast when the cards were approved (null: none). */
function loopBoutStars(m: MatchBooking): { low: number; high: number } | null {
  const g = page.game!, f = g.forecast?.week === g.world.week + 1 ? g.forecast.value.bouts?.[m.id] : undefined;
  return f ? { low: f.low, high: f.high } : null;
}
/** A booked result on the air: a winner, clean or dirty (D166). */
const settlesOnAir = (m: MatchBooking) => m.finish === 'clean' || m.finish === 'dirty';
/**
 * The audience a pick could draw (the Channel 6 review), counted the way the station counts it (D166): the bout's stars
 * from the booker's forecast and a booked result, the talk, faces known in its home town, and last week's repeats.
 * A bout without a forecast gives none.
 */
/** The office's read of TV Presence for everyone on the desk's loop card (D178 slice 2b); empty without the rules. */
function deskReads(d: BroadcastDecision): Map<string, PresenceRead> {
  return page.game!.world.presence ? readsFor(page.game!.world, [...new Set(d.card.matches.flatMap((m) => m.wrestlers))]) : new Map();
}
function audienceOutlook(d: BroadcastDecision, pick: BroadcastPick): { low: number; high: number } | null {
  const tv = d.tv, wk = page.game!.world.week + 1;
  const m = pick.matchId === null ? undefined : d.card.matches.find((x) => x.id === pick.matchId);
  // An hour's second bout (D197) counts as the station counts it: its stars, and its wrestlers among the faces (the TV audit).
  const m2 = (tv.network?.slot.bouts ?? 1) === 2 && pick.second != null ? d.card.matches.find((x) => x.id === pick.second) : undefined;
  const home = stationHome(tv.station);
  const faces = [...(m ? m.wrestlers : []), ...(m2 ? m2.wrestlers : []), ...(pick.interview ? [pick.interview] : [])];
  const familiar = faces.length && home ? faces.reduce((a, id) => a + (tv.recognition[id]?.[home] ?? 0), 0) / faces.length : 0;
  const last = tv.episodes.at(-1), lastWeek = last?.week === wk - 1;
  const rerunPair = !!(m && lastWeek && last!.bout && samePairs(m.wrestlers, last!.bout.wrestlers));
  const rerunVoice = !!(pick.interview && lastWeek && last!.interview?.wrestlerId === pick.interview);
  // Under the Presence rules the faces' Presence moves the audience: forecast from the office's read, not the truth.
  const reads = deskReads(d), mids = faces.map((id) => reads.get(id)).filter((r): r is PresenceRead => !!r).map((r) => 0.5 + readMid(r) / 100);
  const presence = page.game!.world.presence && mids.length ? AUDIENCE.presence * (mids.reduce((a, v) => a + v, 0) / mids.length - 1) : 0;
  const fixed = AUDIENCE.base + presence + (pick.interview ? AUDIENCE.talk * (d.talk[pick.interview] ?? 0) : 0) + AUDIENCE.familiar * familiar
    - (rerunPair ? AUDIENCE.rerunPair : 0) - (rerunVoice ? AUDIENCE.rerunVoice : 0);
  const st = m ? loopBoutStars(m) : null, st2 = m2 ? loopBoutStars(m2) : null;
  if ((m && !st) || (m2 && !st2)) return null;
  return outlookRange(fixed, m && st ? { low: st.low, high: st.high, won: settlesOnAir(m) ? AUDIENCE.decisive : 0 } : null, st2);
}
/** The outlook in words (Hard) or as a range (Easy, Normal), against the station's bar. */
function outlookText(o: { low: number; high: number } | null): string | null {
  if (!o) return null;
  if (page.blind()) {
    const mid = (o.low + o.high) / 2;
    return mid >= RENEW_BAR + 1.5 ? 'Likely a strong audience' : mid >= RENEW_BAR - 1.5 ? 'Likely about what the station wants' : mid >= RENEW_BAR - 5 ? 'Likely under what the station wants' : 'Likely a small audience';
  }
  const a = o.low.toFixed(1), b = o.high.toFixed(1);
  return a === b ? `Audience about ${a}` : `Audience about ${a}–${b}`;
}
function tvPhase(tv: Television, r: RenewalCount | null, wk: number): string {
  if (!r) {
    const until = nightDate(tv.until, 'Sat');
    const year = until.getUTCFullYear() !== nightDate(wk, 'Sat').getUTCFullYear() ? `, ${until.getUTCFullYear()}` : '';
    return `Renewed through ${nightLabel(tv.until, 'Sat')}${year}`;
  }
  if (wk < r.first) return trialLine(r);
  return `Renewal window · Broadcast ${wk - r.first + 1} of ${JUDGED_EPISODES}`;
}
/**
 * The September big show from the desk (the Channel 6 review), in the two weeks before it and its own: when it is, who
 * likely headlines, and which broadcasts reach its gate (a gate counts the two weeks of television before it).
 */
function septemberShow(tv: Television, wk: number, bookerOf: Picks['bookerOf']): { gap: number; when: string; feuds: Array<{ a: string; b: string }> } | null {
  const B = CHANNEL_SIX.endWeek, gap = B - wk;
  if (page.game!.scenario.id !== CHANNEL_SIX.id || tv.status !== 'renewed' || gap < 0 || gap > AFTERGLOW.length) return null;
  const night = weekNights(page.calendarWeek(B)).find((x) => x.card === 'big');
  if (!night) return null;
  const when = `${nightLabel(B, night.day)} in ${townAtIndex(page.game!.world, night.townIndex)?.name ?? ''}`;
  // The likely headliners: the two hottest running feuds by the booker's heat estimate, the pairs he keeps off a result
  // on the air (the engine's own rule, I234).
  const view = bookerOf(page.game!.world);
  const feuds = view ? likelyHeadliners(view.pairs).map(([a, b]) => ({ a, b })) : [];
  return { gap, when, feuds };
}
function septemberLeadUp(sh: ReturnType<typeof septemberShow>): HTMLElement | null {
  if (!sh) return null;
  const { gap, when, feuds } = sh;
  const reach = gap === 0 ? `Its gate counts the last two weeks' broadcasts, not tonight's: tonight's broadcast reaches no paid date before the season ends.`
    : `Its gate counts the two weeks of broadcasts before it: tonight's reaches it ${gap === 1 ? 'at full strength' : `at ${Math.round(AFTERGLOW[1]! * 100)}% (next week's at full)`}.`;
  return h('div', { class: 'bc-stakes', id: 'broadcast-september' },
    h('p', {}, h('b', {}, `September's big show: ${when}. `), reach),
    gap > 0 && feuds.length ? h('p', {}, `Likely headliners: ${feuds.map((f) => `${page.nameOf(f.a)} vs ${page.nameOf(f.b)}`).join(' or ')}. To sell them on the air, let one of them talk or air them without a result; a clean result between them now settles it in the station's towns before the show, so the booker won't air one.`) : null);
}

/**
 * The week's broadcast (D166, D172; the Channel 6 review): where the pilot stands and what tonight needs, then a
 * shortlist (the booker's pick, an alternative for a different reason, and an interview only), each with its finish,
 * the audience it could draw and what it helps; every bout and speaker stay a fold away.
 */
/** Two broadcast picks the same (the bout, the second bout, the interview). */
const samePick = (x: BroadcastPick, y: BroadcastPick) => x.matchId === y.matchId && x.interview === y.interview && (x.second ?? null) === (y.second ?? null);
/** Easy (D201): the broadcast the plan followed airs this week, and why; null when it leaves the air to the booker. */
function planPick(d: BroadcastDecision): { id: BidsPlanId; pick: BroadcastPick; why: string } | null {
  const f = followedPlan();
  if (!f) return null;
  const hour = (d.tv.network?.slot.bouts ?? 1) === 2;
  const pick = bidsBroadcast(f.p.id, f.a.fig, d.card.matches, hour ? 2 : 1, { ...(f.p.face ? { face: f.p.face } : {}), behind: f.p.checkpoint?.state === 'behind' });
  if (!pick) return null;
  const record = f.p.checkpoint?.metric === 'record';
  const bw = page.game!.answers.owner?.bids;
  const lead = counterLead({ recordWeek: bidsRecordWeek(f.a.fig), accepted: !!bw?.accept, counterOut: !!(page.game!.world.bids?.counter || bw?.counter) });
  const said = lead ? `to lift this week's audience, ` : '';
  const why = record ? `${said}the biggest stars' bout that settles none of the Classic's likely headliners, and the best talker on the card.`
    : f.p.id === 'face' ? `keeps ${f.p.face ? page.nameOf(f.p.face) : 'the plan\'s wrestler'} on the air, in a bout and the interview, and never the Classic's main event.`
    : f.p.checkpoint?.state === 'behind' ? 'the main event, with its less known wrestler talking, so the new market knows both.'
    : 'the main event and the card\'s biggest star talking, so the new market learns the faces on top.';
  return { id: f.p.id, pick, why };
}
/** Easy's "Plan's pick" badge on a desk row (the Office's plans, said once): the plan's pick is marked where it's listed. */
const planBadge = (on: boolean, id: string) => on ? [' ', h('span', { class: 'badge plan', id }, 'Plan\'s pick')] : null;
export function broadcastPanel(d: BroadcastDecision, inputs: Picks): HTMLElement {
  const { firstNight, bookerFace, pickPlan, plannedWords, flagged, off, pick, air, bids, bookerOf } = inputs;
  const { C, blind, level, nameOf, townById, setDraft, pro, ic, bookerName, calendarWeek } = page;
  const tv = d.tv, wk = page.game!.world.week + 1, ms = d.card.matches, n = ms.length;
  const night = weekNights(calendarWeek(wk)).find((x) => x.card === 'loop');
  const town = night ? townAtIndex(page.game!.world, night.townIndex)?.name : undefined;
  const reached = Object.entries(tv.station.reach).filter(([, r]) => r > 0).sort((a, b) => b[1] - a[1]).map(([id]) => townById(id)?.name ?? id);
  // A network's hour (D197) holds a second bout: a bout chosen first that was the second swaps them.
  const hour = (tv.network?.slot.bouts ?? 1) === 2;
  const set = (patch: Partial<BroadcastPick>) => {
    const next = { ...pick, ...patch };
    if (hour && next.second != null && next.second === next.matchId) next.second = patch.matchId !== undefined ? pick.matchId : null;
    setDraft(d.key, next);
  };
  // This desk affects only the following two weeks. A continuing promotion still has dates next year.
  const lastAir = !page.scorecard() && wk >= page.horizon();
  const ep = tv.episodes.length + 1;
  const when = airNote(airSlot(tv.network?.slot.label, !!page.game!.world.bids), nightLabel(wk, night?.day ?? firstNight(wk)), town ?? null);
  const pm = ms.find((m) => m.id === d.proposal.matchId);
  const pm2 = d.proposal.second ? ms.find((m) => m.id === d.proposal.second) : undefined;
  const advice = [pm ? `Put ${nameOf(pm.wrestlers[0])} and ${nameOf(pm.wrestlers[1])} on${lastAir ? '.' : ': keep the main event for the house.'}` : 'Keep the bouts off the air this week.', pm2 ? `${nameOf(pm2.wrestlers[0])} and ${nameOf(pm2.wrestlers[1])} fill out the hour.` : '', d.proposal.interview ? `Let ${nameOf(d.proposal.interview)} talk.` : ''].filter(Boolean).join(' ');
  const voices = Object.keys(d.talk).sort((a, b) => d.talk[b]! - d.talk[a]! || (nameOf(a) < nameOf(b) ? -1 : 1));
  const mineNow = pick.matchId !== d.proposal.matchId || pick.interview !== d.proposal.interview || (pick.second ?? null) !== (d.proposal.second ?? null);
  const easy = level() === 'easy';
  const rc = renewalCount(tv, wk), prev = tv.episodes.at(-1);
  const phase = tvPhase(tv, rc, wk), needs = rc && wk >= rc.first ? renewalLine(rc) : null;
  const status = [rc && wk < rc.first ? `${nightLabel(rc.first, firstNight(rc.first))}–${nightLabel(rc.by, 'Sat')} · Need a ${score2(RENEW_BAR)} average` : null,
    prev && prev.week === wk - 1 ? `Last week ${prev.audience.toFixed(1)}` : null];
  // The counter week (the Television Bids): this week's audience answers the counter, on every level.
  const bidsFig = bids ? bidsFiguresOf(page.game!.world, C, page.game!.scenario.startCash, barsOf(TV_BIDS, page.game!.world)) : null;
  // Not once the owner takes an offer outright this week (the TV audit): the letters are answered, the record no longer counts.
  const bidsWord = page.game!.answers.owner?.bids;
  const target = counterTarget({ recordWeek: !!bidsFig && bidsRecordWeek(bidsFig), accepted: !!bidsWord?.accept, counterOut: !!(page.game!.world.bids?.counter || bidsWord?.counter) }, COUNTER_BAR);
  // Only broadcasts before the Classic on this deal can affect its draw (freezeTv uses this deal's record).
  const signing = bidsWord?.accept && bidsWord.accept !== 'local';
  const homeReach = bids && wk < bids.endWeek && !signing ? givenAtHome(1) : 0;
  const given = bids && homeReach ? givenSince(tv, bids.letters, wk) : {};
  const risk = (m: MatchBooking) => {
    const loss = classicLoss(given[givenKey(...m.wrestlers)] ?? 0, m.finish, homeReach);
    return loss && bids && !bids.chosen && !bidsWord?.accept && wk < bids.deadline ? `${loss} if you stay local` : loss;
  };
  const atRisk = ms.some(risk);
  const warning = (m?: MatchBooking) => {
    const loss = m && risk(m);
    return loss ? h('strong', { class: 'bc-risk' }, loss) : null;
  };
  const finalEffect = (m: MatchBooking) => settlesOnAir(m)
    ? 'The stars and a decisive finish both add to the audience.' : 'The bout’s stars count toward tonight’s audience.';
  const effect = (m: MatchBooking) => h('span', { class: 'bc-effect' }, lastAir ? finalEffect(m) : airedFinish(m.finish), warning(m));
  const counterWeek = target !== null;
  const outlookOf = (p: BroadcastPick) => { const o = audienceOutlook(d, p); return counterWeek && o && !blind() ? `Audience about ${audienceReach(o, COUNTER_BAR)}` : outlookText(o); };
  const planNow = planPick(d);
  // Easy marks the plan's pick on the desk's rows (a followed plan is Easy's only).
  const planRow = easy ? planNow : null;
  const slotWord = (m: MatchBooking) => { const sl = positionLabel(ms.indexOf(m), n); return sl === 'main' ? 'main event' : sl === 'semi' ? 'semi-main' : sl === 'opener' ? 'opener' : `${sl} bout`; };
  const offAir = interviewLine(tv, wk, dollars);
  // The next big show the station's towns can see in the next two weeks: a paid date a tease builds toward.
  const ahead = [1, 2].map((k) => wk + k).find((w) => calendarWeek(w).isBigShowWeek);
  const bigNight = ahead ? weekNights(calendarWeek(ahead)).find((x) => x.card === 'big') : undefined;
  const bigTown = bigNight ? townAtIndex(page.game!.world, bigNight.townIndex) : undefined;
  const paidAhead = ahead && bigNight && bigTown && (tv.station.reach[bigTown.id] ?? 0) > 0 ? `${nightLabel(ahead, bigNight.day)} in ${bigTown.name}` : null;
  const sept = septemberShow(tv, wk, bookerOf);
  const headliner = (m: MatchBooking) => !!sept && sept.gap > 0 && sept.feuds.some((f) => samePairs([f.a, f.b], m.wrestlers));
  const helps = (p: BroadcastPick): string => {
    const m = ms.find((x) => x.id === (p.matchId ?? p.second));
    if (lastAir) return m ? finalEffect(m) : offAir;
    const parts: string[] = [];
    if (!m) parts.push(offAir);
    else if (settlesOnAir(m) && headliner(m)) parts.push(`Settles a likely headliner of September's big show before it: the station's towns pay less to see ${nameOf(m.wrestlers[0])} and ${nameOf(m.wrestlers[1])} again`);
    else if (settlesOnAir(m)) parts.push(`Makes ${nameOf(m.plannedWinner)} known; settles ${nameOf(m.wrestlers[0])} and ${nameOf(m.wrestlers[1])} in the station's towns for two weeks`);
    else parts.push(`Builds ${nameOf(m.wrestlers[0])} and ${nameOf(m.wrestlers[1])} toward ${paidAhead ? `${paidAhead}, if they meet there` : 'their rematch in the station\'s towns'}`);
    if (p.interview) parts.push(`sells ${nameOf(p.interview)}'s bouts there`);
    return parts.join(' · ');
  };
  // The shortlist: his pick, one bout for the other reason (a result where his builds, a tease where his settles), and an
  // interview only. A bout keeps his speaker.
  const mid = (m: MatchBooking) => { const st = loopBoutStars(m); return st ? st.low + st.high : 0; };
  const others = ms.filter((m) => m.id !== d.proposal.matchId);
  const best = (xs: MatchBooking[]) => [...xs].sort((x, y) => mid(y) - mid(x) || ms.indexOf(y) - ms.indexOf(x))[0];
  const result = best(others.filter(settlesOnAir)), tease = best(others.filter((m) => !settlesOnAir(m)));
  const alt = pm && settlesOnAir(pm) ? tease ?? result : result ?? tease;
  // Each choice named by what it does (TEXT-PLAN §4): settles a pairing, keeps the rematch open, or an interview only.
  const titleOf = (m?: MatchBooking) => lastAir && m ? Cap(slotWord(m))
    : choiceTitle(m ? m.finish as Finish : null, pick);
  // The owner's flagged bout leads, marked his, with the booker's pick beside it (answered: preselect it on the desk).
  const yours = flagged && flagged.id !== d.proposal.matchId ? flagged : undefined;
  const options: Array<{ key: string; matchId: string | null; title: string; mark: string | null }> = [];
  if (yours) options.push({ key: 'yours', matchId: yours.id, title: titleOf(yours), mark: 'Your pick' });
  options.push({ key: 'booker', matchId: d.proposal.matchId, title: titleOf(pm), mark: 'Booker\'s pick' });
  if (alt && !yours) options.push({ key: 'alt', matchId: alt.id, title: titleOf(alt), mark: null });
  if (d.proposal.matchId !== null) options.push({ key: 'talk', matchId: null, title: titleOf(), mark: null });
  const inList = options.some((o) => o.matchId === pick.matchId);
  // Who talks (the Channel 6 review): each likely speaker's talk, what he's selling, whether the station's towns know him
  // and whether he spoke last week. The booker's speaker, the best talkers and the chosen bout's two; the rest in the fold.
  const home = stationHome(tv.station), homeName = townById(home)?.name ?? 'the home town';
  const lastEp = tv.episodes.at(-1), spokeLast = (id: string) => lastEp?.week === wk - 1 && lastEp.interview?.wrestlerId === id;
  const knownIn = (id: string) => { const v = home ? tv.recognition[id]?.[home] ?? 0 : 0; return v >= 0.5 ? `well known in ${homeName}` : v >= 0.25 ? `known in ${homeName}` : v >= 0.05 ? `a familiar face in ${homeName}` : 'not yet known on television'; };
  const pickBout = pick.matchId === null ? undefined : ms.find((m) => m.id === pick.matchId);
  // TV Presence (D178 slice 2b): the office's read of each wrestler on the card, and the one it reads best on camera
  // among the speakers, so the owner can try him.
  const reads = deskReads(d);
  const camera = [...reads.entries()].sort((a, b) => readMid(b[1]) - readMid(a[1]) || (a[0] < b[0] ? -1 : 1))[0]?.[0];
  // The plan's speaker always has a row here, so its badge is never only in the fold's list.
  const cands = [...new Set([d.proposal.interview, planRow?.pick.interview, ...voices.slice(0, 3), ...(camera ? [camera] : []), ...(pickBout ? pickBout.wrestlers : [])].filter((x): x is string => !!x))].slice(0, 6);
  const presFact = (id: string) => { const r = reads.get(id); return r ? `TV Presence ${presenceLine(r, pro(id)).grade}${id === camera ? ', the best read on the card' : ''}` : null; };
  const speakers = () => h('fieldset', { class: 'stack', id: 'broadcast-speakers' }, h('legend', { class: 'label' }, 'Who talks'),
    cands.map((id) => {
      const bout = ms.find((m) => m.wrestlers.includes(id)), opp = bout ? (bout.wrestlers[0] === id ? bout.wrestlers[1] : bout.wrestlers[0]) : null;
      const facts = [blind() ? null : `+${(AUDIENCE.talk * (d.talk[id] ?? 0)).toFixed(1)} audience`, presFact(id), !lastAir && bout && opp ? `sells the ${slotWord(bout)} with ${nameOf(opp)}` : null, knownIn(id), spokeLast(id) ? `spoke last week (−${AUDIENCE.rerunVoice} for the repeat)` : null].filter(Boolean).join(' · ');
      return h('label', { class: 'bc-row', for: `bc-speaker-${id}` },
        h('input', { type: 'radio', name: 'bc-speaker', id: `bc-speaker-${id}`, checked: pick.interview === id, onchange: () => set({ interview: id }) }),
        h('span', {}, h('span', { class: 'bc-what' }, h('b', {}, nameOf(id)), h('span', { class: 'bc-meta' }, ` · ${talkWords(d.talk[id] ?? 0)}`), id === d.proposal.interview ? [' ', h('span', { class: 'badge' }, 'Booker\'s pick')] : null, planBadge(planRow?.pick.interview === id, 'bc-plan-speaker-badge')),
          h('span', { class: 'bc-effect' }, facts)));
    }),
    h('label', { class: 'bc-row', for: 'bc-speaker-none' },
      h('input', { type: 'radio', name: 'bc-speaker', id: 'bc-speaker-none', checked: pick.interview === null, onchange: () => set({ interview: null }) }),
      h('span', {}, h('span', { class: 'bc-what' }, h('b', {}, 'No interview'), planBadge(!!planRow && planRow.pick.interview === null, 'bc-plan-speaker-badge')), h('span', { class: 'bc-effect' }, `Gives up to ${AUDIENCE.talk} points of audience.`))));
  const boutPresence = (m: MatchBooking) => { const a = reads.get(m.wrestlers[0]), b = reads.get(m.wrestlers[1]); return a && b ? ` · TV Presence ${presenceLine(a, pro(m.wrestlers[0])).grade} and ${presenceLine(b, pro(m.wrestlers[1])).grade}` : ''; };
  const boutLine = (p: BroadcastPick) => {
    const m = ms.find((x) => x.id === (p.matchId ?? p.second));
    return m ? `${nameOf(m.wrestlers[0])} vs ${nameOf(m.wrestlers[1])} · ${slotWord(m)} · ${plannedWords(m) ?? `${nameOf(m.plannedWinner)} wins ${FINISH_WORDS[m.finish] ?? m.finish}`}` : 'No bout';
  };
  const line = (p: BroadcastPick) => [boutLine(p), p.interview ? `${nameOf(p.interview)} talks` : 'no interview'].join(' · ');
  return h('div', { class: 'stack', id: 'broadcast' },
    h('p', { class: 'lead' }, `${tv.network ? Cap(tv.network.name) : tv.station.name} · ${when} · ${slotLimit(hour ? 2 : 1)} from the loop card`),
    off ? h('p', { class: 'msg warn' }, off) : null,
    h('div', { class: 'bc-phase' }, h('p', { id: 'broadcast-status' }, h('b', { id: 'broadcast-phase' }, phase),
      !rc ? ` · Broadcast ${ep}${tv.network ? ' of the network deal' : ''}` : null, status.filter(Boolean).map((x) => ` · ${x}`)),
      needs ? h('p', { id: 'broadcast-need' }, needs) : null,
      target ? h('p', { id: 'broadcast-target' }, target) : null),
    septemberLeadUp(sept),
    // How television works, open until the first episode has aired, folded after (TEXT-PLAN §4).
    lastAir ? h('p', { id: 'broadcast-stakes', class: 'note' }, `The station reaches ${reached.join(', ')}. The bout and the speaker decide tonight’s audience. The fee stays the same.`)
      : h('details', { class: easy ? 'bc-stakes' : 'note', id: 'broadcast-stakes', open: !tv.episodes.length && !page.game!.reports.some((r) => r.tv?.episode) },
      h('summary', {}, 'How TV affects the gate'),
      h('p', {}, `The station reaches ${reached.join(', ')}. A good broadcast draws a bigger audience and makes the wrestlers on it known there, which sells tickets.`),
      homeReach ? h('p', {}, classicRules(homeReach)) : null,
      easy && page.game!.world.presence ? h('p', { id: 'broadcast-presence' }, 'TV Presence is how a wrestler comes across on a small screen, and it isn\'t talk: the better it is, the faster the towns get to know the wrestler, the more an interview sells and the more an appearance does for the pairing. The office reads it from the wrestler\'s look and a little talk until the first time on the air, and better each time after.') : null,
      easy ? h('p', {}, 'But what airs free is seen for free. A clean win on television settles a pairing in those towns, so they pay less to see it again for about two weeks; a dirty finish costs about half that. A DQ or a draw keeps them wanting the rematch, and an interview only builds. The booker airs the semi-main to keep the main event for the house.') : null),
    h('blockquote', { class: 'advice' }, bookerFace(), h('p', {}, `“${plainName(advice)}${atRisk ? ' Don’t give them December’s main event for nothing.' : ''}”`), h('p', { class: 'note' }, `${bookerName()}, your booker`)),
    ((plan) => plan ? h('div', { class: 'bc-plan note', id: 'broadcast-plan' },
      // One line of why: the pick itself is badged where it's listed (the Office's plans, said once).
      h('p', {}, h('b', {}, `${PLAN_NAMES[plan.id]}: `), plan.why),
      // The pick is said once: where no choice above the fold carries its badge, here (the bout only: its speaker is
      // badged in Who talks). A followed plan is Easy's only, so the block is too.
      !options.some((o) => o.matchId === plan.pick.matchId) ? h('p', { class: 'bc-o-what' }, boutLine(plan.pick)) : null,
      h('button', { class: samePick(pick, plan.pick) ? 'ghost' : 'secondary', id: 'broadcast-plan-use', 'aria-pressed': String(samePick(pick, plan.pick)), onclick: () => { pickPlan(plan.id); setDraft(d.key, plan.pick); } }, samePick(pick, plan.pick) ? 'The plan\'s pick is chosen' : 'Use the plan\'s pick')) : null)(planNow),
    h('div', { class: 'choices bc-options', id: 'broadcast-options', role: 'group', 'aria-label': 'What to air' },
      options.map((o) => {
        // A bout keeps the speaker chosen below (the Channel 6 review: the interview is a choice of its own).
        // ...and on an hour the second bout, swapped as choosing this bout would (the bug release's review).
        const op: BroadcastPick = deskOptionPick(pick, o.matchId, hour);
        const on = pick.matchId === o.matchId, out = outlookOf(op);
        const bout = ms.find((m) => m.id === (op.matchId ?? op.second));
        // Easy: the option airing the plan's bout (the speaker is a choice of its own below).
        const planMark = easy && !!planNow && planNow.pick.matchId === o.matchId;
        return h('button', { class: `choice bc-option${o.key === 'booker' ? ' suggested' : ''}`, id: `bc-option-${o.key}`, 'aria-pressed': String(on), onclick: () => set({ matchId: o.matchId }) },
          h('b', {}, o.title), h('span', {}, o.mark ? h('span', { class: `badge${o.key === 'yours' ? ' mine' : ''}` }, o.mark) : null, planMark ? [o.mark ? ' ' : null, h('span', { class: 'badge plan', id: 'bc-plan-badge' }, 'Plan\'s pick')] : null),
          h('span', { class: 'note bc-o-what' }, line(op)),
          out ? h('span', { class: 'bc-o-outlook num' }, out) : null,
          h('span', { class: `note bc-o-helps${bout && settlesOnAir(bout) && headliner(bout) ? ' bc-o-warn' : ''}` }, helps(op), warning(bout)));
      })),
    speakers(),
    hour ? h('fieldset', { class: 'stack', id: 'broadcast-second' }, h('legend', { class: 'label' }, 'The hour\'s second bout'),
      h('p', { class: 'note' }, `The hour has room for a second bout: a place to bring someone along, or to tease a pairing. Its stars count toward the audience at ${Math.round(SECOND_BOUT * 100)}% of the first's, and its finish settles or builds its own pairing the same way.`),
      ms.filter((m) => m.id !== pick.matchId).map((m) => h('label', { class: 'bc-row', for: `bc-second-${m.id}` },
        h('input', { type: 'radio', name: 'bc-second', id: `bc-second-${m.id}`, checked: pick.second === m.id, onchange: () => set({ second: m.id }) }),
        h('span', {}, h('span', { class: 'bc-what' }, h('b', {}, `${nameOf(m.wrestlers[0])} vs ${nameOf(m.wrestlers[1])}`),
          h('span', { class: 'bc-meta' }, ` · ${slotWord(m)} · ${plannedWords(m) ?? `${nameOf(m.plannedWinner)} wins ${FINISH_WORDS[m.finish] ?? m.finish}`}`),
          m.id === d.proposal.second ? [' ', h('span', { class: 'badge' }, 'Booker\'s pick')] : null, planBadge(!!planRow && planRow.pick.second === m.id, 'bc-plan-second-badge')),
          effect(m)))),
      h('label', { class: 'bc-row', for: 'bc-second-none' },
        h('input', { type: 'radio', name: 'bc-second', id: 'bc-second-none', checked: pick.second == null, onchange: () => set({ second: null }) }),
        h('span', {}, h('span', { class: 'bc-what' }, h('b', {}, 'No second bout')), h('span', { class: 'bc-effect' }, 'A longer interview fills the time; it adds nothing to the audience.')))) : null,
    h('details', { class: 'bc-more', id: 'broadcast-more', open: !inList || broadcastMoreWeek === wk, ontoggle: (e: Event) => { broadcastMoreWeek = (e.target as HTMLDetailsElement).open ? wk : 0; } },
      h('summary', {}, 'Every bout and speaker on the card'),
      h('fieldset', { class: 'stack', id: 'broadcast-bout' }, h('legend', { class: 'label' }, 'The bout'),
        ms.map((m) => {
          const on = pick.matchId === m.id;
          return h('label', { class: 'bc-row', for: `bc-bout-${m.id}` },
            h('input', { type: 'radio', name: 'bc-bout', id: `bc-bout-${m.id}`, checked: on, onchange: () => set({ matchId: m.id }) }),
            h('span', {}, h('span', { class: 'bc-what' }, h('b', {}, `${nameOf(m.wrestlers[0])} vs ${nameOf(m.wrestlers[1])}`),
              h('span', { class: 'bc-meta' }, ` · ${slotWord(m)} · ${plannedWords(m) ?? `${nameOf(m.plannedWinner)} wins ${FINISH_WORDS[m.finish] ?? m.finish}`}${boutPresence(m)}`),
              m.id === d.proposal.matchId ? [' ', h('span', { class: 'badge' }, 'Booker\'s pick')] : null, planBadge(!!planRow && planRow.pick.matchId === m.id, 'bc-plan-bout-more-badge')),
              effect(m)));
        }),
        h('label', { class: 'bc-row', for: 'bc-bout-none' },
          h('input', { type: 'radio', name: 'bc-bout', id: 'bc-bout-none', checked: pick.matchId === null, onchange: () => set({ matchId: null }) }),
          h('span', {}, h('span', { class: 'bc-what' }, h('b', {}, titleOf())), h('span', { class: 'bc-effect' }, pick.second ? 'The second bout still airs.' : `${offAir}, but draws a smaller audience.`)))),
      h('fieldset', { class: 'stack bc-voice', id: 'broadcast-voice' }, h('legend', { class: 'label' }, 'The interview'),
        h('label', { for: 'bc-voice' }, 'Who talks ',
          h('select', { id: 'bc-voice', onchange: (e: Event) => { const v = (e.target as HTMLSelectElement).value; set({ interview: v || null }); } },
            voices.map((id) => h('option', { value: id, selected: pick.interview === id }, `${nameOf(id)}, ${talkWords(d.talk[id]!)}${id === d.proposal.interview ? ' (the booker\'s pick)' : ''}`)),
            h('option', { value: '', selected: pick.interview === null }, 'No interview'))),
        h('p', { class: 'note' }, 'A good talker draws an audience and makes the feud known; the same voice week after week draws less.')),
      !inList ? h('p', { class: 'bc-o-outlook num', id: 'broadcast-outlook' }, outlookOf(pick) ?? '') : null),
    h('div', { class: 'row' },
      h('button', { class: 'primary', id: 'broadcast-air', onclick: air }, ic('tv', 15), mineNow ? 'Air your pick' : 'Air the booker\'s pick'),
      mineNow ? h('button', { class: 'ghost', id: 'broadcast-reset', onclick: () => setDraft(d.key, d.proposal) }, 'Back to the booker\'s pick') : null));
}
