/**
 * `sim incident` (owner prototype; overrides O91–O97): play one broken finish through the three channels.
 *
 * Runs a seed to `--week`, then forces a no contest on the first Monday loop match whose booked loser worked for an
 * outside office (so the phone call can happen). Everything after is about that one case, by its ID: what reached the
 * owner's desk about it, the decision request for it (yours, from `--choose` or a prompt, or the AI owner's), the
 * booker's finding if asked, its consequences, and the truth behind it, which the owner never sees. Other cases that
 * come due the same week are decided by the AI owner and not shown as yours (Codex review: one case, one answer).
 *
 * Decisions are captured the simple deterministic way: the decision week is run once with a hook that records the
 * request for this case and stops, then run again with the answer. `tick` is pure, so both runs see the same request.
 */
import type { Constants } from '@payoff/constants';
import { DEFAULT_HOOKS, byDelivery, checkRecoveryPlan, generateWorld, reliabilityBand, tick, tieOf, troubleScore, trulyReliable, type Fact, type Incident, type InboxItem, type MatchOutcome, type RecoveryPlan, type SimEvent, type SimHooks, type TickResult, type World } from '@payoff/engine';
import { paperText, renderItem, type Directory } from '@payoff/media';
import { runIdentity } from './run';

/** A decision: a plan, or "the AI owner decides". */
export type Choice = RecoveryPlan | 'ai';
export interface DecisionContext {
  /** The decision request: the case, its round, and only what the owner knows. */
  readonly request: Incident;
  readonly items: readonly InboxItem[];
  readonly round: 1 | 2;
}
export type Decide = (ctx: DecisionContext) => Promise<Choice>;

/** Parses `fire`, `suspend:4`, `angle`, `right`, `verify`, `none`, `ai`, combined with `+` (e.g. `suspend:4+right`). */
export function parseChoice(spec: string): Choice {
  if (spec === 'ai') return 'ai';
  const plan = { storyAngle: false, suspendWeeks: 0, makeItRight: false, fire: false, verify: false };
  for (const part of spec.split('+').map((x) => x.trim()).filter(Boolean)) {
    const m = /^suspend:(\d+)$/.exec(part);
    if (m) plan.suspendWeeks = Number(m[1]);
    else if (part === 'fire') plan.fire = true;
    else if (part === 'angle') plan.storyAngle = true;
    else if (part === 'right') plan.makeItRight = true;
    else if (part === 'verify') plan.verify = true;
    else if (part !== 'none') throw new Error(`unknown choice "${part}" (fire, suspend:N, angle, right, verify, none, ai; combine with +)`);
  }
  // Conflicting commands are refused, never silently resolved (Codex 0.7.0 review).
  if (plan.verify && (plan.fire || plan.suspendWeeks > 0 || plan.storyAngle || plan.makeItRight)) throw new Error('"verify" defers the decision: it can\'t be combined with anything else');
  if (plan.fire && plan.suspendWeeks > 0) throw new Error('fire or suspend, not both');
  return plan;
}

export const describePlan = (p: RecoveryPlan): string => {
  if (p.verify) return 'have the booker look into it first';
  const town = p.fire ? 'with him gone the town needs no return show' : p.makeItRight ? 'make it right with the town' : 'don\'t make it right with the town';
  return [p.fire ? 'fire him' : null, p.suspendWeeks ? `suspend him ${p.suspendWeeks} weeks` : null, p.storyAngle ? 'turn it into a story angle' : null, town].filter(Boolean).join(', ');
};

export interface IncidentOptions { readonly seed: number; readonly week: number; readonly constants: Constants; readonly decide: Decide; readonly print?: (line: string) => void }
export interface IncidentResult {
  readonly lines: readonly string[];
  readonly found: boolean;
  /** The forced case's ID, and every event the incident and decision weeks produced about it. */
  readonly incident: string | null;
  readonly caseEvents: readonly SimEvent[];
  /** The facts disclosed about it. */
  readonly caseFacts: readonly Fact[];
  /** Every decision request shown, in order. */
  readonly requests: readonly Incident[];
  /** A choice the request didn't allow, if the session stopped on one. */
  readonly rejected?: string;
}

const RULE = '─'.repeat(72);
const wrap = (s: string, width = 72) => s.split(' ').reduce<string[]>((acc, w) => { const last = acc.at(-1); if (last !== undefined && (last + ' ' + w).length <= width) acc[acc.length - 1] = last + ' ' + w; else acc.push(w); return acc; }, []);
const BAND_WORDS = { reliable: 'reliable', doubts: 'some doubts', trouble: 'trouble' } as const;
const DAY_NAMES: Readonly<Record<string, string>> = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday' };
const STOP = Symbol('stop');

export async function runIncident(o: IncidentOptions): Promise<IncidentResult> {
  const c = o.constants;
  const out: string[] = [];
  const say = (...xs: string[]) => { out.push(...xs); for (const x of xs) o.print?.(x); };
  const requests: Incident[] = [];
  let w: World = generateWorld(runIdentity(o.seed, c), c);
  const step = (world: World, extra: Partial<SimHooks> = {}): TickResult => tick(world, { constants: c, hooks: { ...DEFAULT_HOOKS, ...extra } });
  while (w.week < o.week && w.status === 'running') w = step(w).world;
  const dir: Directory = {
    townName: (id) => w.towns.find((t) => t.id === id)?.name ?? id, officeOf: (id) => w.contacts.find((x) => x.id === id)?.office,
    office: { name: w.promotion?.name ?? 'Port Quinlan Wrestling', town: w.towns[0]?.name ?? '', building: '' },
    taken: new Set([...Object.values(w.characters).map((x) => x.name), ...w.contacts.map((x) => x.name ?? '').filter(Boolean)]),
  };
  const nameNow = (id: string) => w.characters[id]?.name ?? id;
  const show = (items: readonly InboxItem[]) => {
    for (const it of [...items].sort(byDelivery)) {
      const r = paperText(renderItem(it, dir));
      say('', `  ┌ ${r.masthead}`, `  │ ${r.headline}`, ...r.body.split('\n\n').flatMap((para, i) => [...(i ? [''] : []), ...wrap(para, 66)]).map((l) => `  │ ${l}`.trimEnd()), '  └');
    }
  };

  // Force the incident: the first Monday loop match whose booked loser has an outside past. Remember its ID.
  let incident: string | null = null;
  let incidentWeek: TickResult | null = null;
  for (let tries = 0; tries < 52 && !incident && w.status === 'running'; tries++) {
    const contacts = w.contacts, week = w.week + 1;
    let forced: string | null = null;
    const resolveMatch: SimHooks['resolveMatch'] = (ctx) => {
      const r: MatchOutcome = DEFAULT_HOOKS.resolveMatch(ctx);
      const loser = ctx.match.wrestlers[0] === ctx.match.plannedWinner ? ctx.match.wrestlers[1] : ctx.match.wrestlers[0];
      if (forced || ctx.night.day !== 'Mon' || ctx.cardKind !== 'loop' || !tieOf(contacts, loser)) return r;
      forced = `W${week}-Mon/${ctx.match.id}`;
      return { ...r, winnerId: null, finish: 'no_contest', starsRaw: Math.min(r.starsRaw ?? 0, 1.5), offenders: [loser] };
    };
    const r = step(w, { resolveMatch });
    w = r.world;
    if (forced) { incident = forced; incidentWeek = r; }
  }
  if (!incident || !incidentWeek) {
    say(`No wrestler with an outside past was booked to lose on a Monday in the year after week ${o.week}.`);
    return { lines: out, found: false, incident: null, caseEvents: [], caseFacts: [], requests };
  }
  const id: string = incident;
  const mine = (e: SimEvent) => e.payload.incident === id;
  const caseEvents: SimEvent[] = incidentWeek.events.filter(mine);
  /** What the office was told about this case: the outcome is rendered from these, not from raw events (Codex 0.7.0 review). */
  const caseFacts: Fact[] = incidentWeek.facts.filter((f) => f.content.incident === id);

  const blown = incidentWeek.events.find((e) => e.type === 'match_result' && e.showId !== null && `${e.showId}/${String(e.payload.matchId)}` === id)!;
  const offender = (blown.payload.offenders as string[])[0]!;
  const victim = blown.participants.find((x) => x !== offender) ?? null;
  const town = dir.townName(blown.townId!);
  const cal = (week: number) => `year ${Math.ceil(week / 52)}, week ${((week - 1) % 52) + 1}`;
  say(`Payoff · the three-channel incident · seed ${o.seed}`, RULE,
    `${cal(blown.week)}, ${DAY_NAMES[blown.day!]} night in ${town}: ${nameNow(offender)} breaks the finish against ${victim ? nameNow(victim) : 'his opponent'}.`,
    `Owner: ${nameNow(w.promotion!.staff.owner.id)} (${w.promotion!.staff.owner.archetype.replace('_', '-')}). Booker: ${nameNow(w.promotion!.staff.booker.id)}.`,
    '', 'WHAT REACHED YOUR DESK THIS WEEK', RULE);
  show(w.inbox.filter((it) => it.incident === id));
  if (w.status !== 'running') {
    say('', 'The promotion folded at the end of that week. The case closed unanswered.');
    return { lines: out, found: true, incident: id, caseEvents, caseFacts, requests };
  }
  const pending = w.pendingRecoveries.find((p) => p.incident === id)!;

  // The decision weeks: the start of the next week, and a week later if he had the booker look into it.
  for (const round of [1, 2] as const) {
    if (!w.pendingRecoveries.some((p) => p.incident === id) || w.status !== 'running') break;
    let asked: DecisionContext | null = null;
    const probe: SimHooks['recoveryDecision'] = (input) => {
      if (input.incident.id !== id) return DEFAULT_HOOKS.recoveryDecision(input);
      asked = { request: input.incident, items: input.items, round };
      throw STOP;
    };
    try { step(w, { recoveryDecision: probe }); } catch (e) { if (e !== STOP) throw e; }
    if (!asked) break;
    const ctx: DecisionContext = asked;
    const req = ctx.request;
    requests.push(req);
    if (round === 2) { say('', `${cal(req.week)}, Monday morning`, RULE); show(ctx.items.filter((it) => it.claim === 'booker_finding')); }
    say('', `YOUR DECISION (${cal(req.week)}, Monday morning)`, RULE);
    if (req.offenders.length) for (const x of req.offenders) say(`  ${nameNow(x)}'s record, as you know it: ${BAND_WORDS[req.reliability[x]!]}.`);
    else say(`  ${nameNow(offender)} is gone; only ${town} is left to answer.`);
    const opts = [req.legal.fire ? 'fire' : null, req.legal.suspendWeeks ? `suspend:${req.legal.suspendWeeks[0]}–${req.legal.suspendWeeks[1]}` : null, req.legal.storyAngle ? 'angle' : null, `right (make it right with ${town})`, req.legal.verify ? 'verify (have the booker look into it; alone)' : null].filter(Boolean);
    say(`  On the roster and able to work: ${req.available}.`, `  Options: ${opts.join(' · ')}; combine with +.`);
    // The request's legal actions are checked before the week runs; a refused choice is asked again (Codex 0.7.0 review).
    let choice: Choice = 'ai';
    let refusal: string | null = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      try { choice = await o.decide(ctx); } catch (e) { refusal = (e as Error).message; say(`  Not allowed: ${refusal}.`); continue; }
      refusal = choice === 'ai' ? null : checkRecoveryPlan(req.legal, choice);
      if (!refusal) break;
      say(`  Not allowed: ${refusal}.`);
    }
    if (refusal) return { lines: out, found: true, incident: id, caseEvents, caseFacts, requests, rejected: refusal };
    let chosen: RecoveryPlan | null = null;
    const hook: SimHooks['recoveryDecision'] = (input) => {
      if (input.incident.id !== id) return DEFAULT_HOOKS.recoveryDecision(input);
      chosen = choice === 'ai' ? DEFAULT_HOOKS.recoveryDecision(input) : choice;
      return chosen;
    };
    const r = step(w, { recoveryDecision: hook });
    caseEvents.push(...r.events.filter(mine));
    caseFacts.push(...r.facts.filter((f) => f.content.incident === id));
    w = r.world;
    const plan = chosen as RecoveryPlan | null;
    say(`  ${choice === 'ai' ? 'The owner' : 'You'}: ${plan ? describePlan(plan) : 'nothing to decide'}.`);
    if (plan?.verify) show(w.inbox.filter((it) => it.incident === id && it.claim === 'recovery_deferred'));
  }

  // Consequences of this case only, rendered from what the office was told; the exact modifiers wait for the truth panel.
  say('', 'WHAT HAPPENED', RULE);
  for (const f of caseFacts) {
    const c = f.content;
    if (f.claim === 'release') say(`  ${nameNow(f.subjects[0]!)} is released.`);
    if (f.claim === 'suspension') say(`  ${nameNow(f.subjects[0]!)} is suspended ${c.weeks} weeks without pay.`);
    if (f.claim === 'recovery') say(`  ${town}: ${c.fire ? 'with him gone, the town is satisfied; no return show needed.' : c.makeItRight ? 'a free return show is promised.' : 'no return show.'}${c.storyAngle ? ' The feud becomes a story angle.' : ''}`);
    if (f.claim === 'case_closed') say(`  The case closed: ${c.reason === 'fold' ? 'the promotion folded' : String(c.reason)}.`);
  }
  show(w.inbox.filter((it) => it.incident === id && it.claim === 'locker_room_reaction'));

  // The truth, labelled. Only here do exact numbers appear.
  const call = caseEvents.find((e) => e.type === 'contact_call' && e.payload.about === offender);
  const finding = caseEvents.find((e) => e.type === 'booker_finding');
  const rec = caseEvents.find((e) => e.type === 'recovery');
  const reaction = caseEvents.find((e) => e.type === 'locker_room_reaction');
  const tie = tieOf(w.contacts, offender);
  const d = pending.disposition[offender]!;
  say('', 'BEHIND THE SCENES (the truth; the owner never sees this)', RULE,
    `  ${nameNow(offender)} before the incident: Do Business ${d.doBusiness.toFixed(0)} (the owner saw "${BAND_WORDS[reliabilityBand(d.doBusiness, c)]}"), Ego ${d.ego.toFixed(0)}, Promoter Loyalty ${d.promoterLoyalty.toFixed(0)}: trouble score ${troubleScore(d).toFixed(2)}, ${trulyReliable(d, c) ? 'truly reliable' : 'truly unreliable'}.`);
  if (tie && call) say(`  ${tie.contact.name} (${tie.contact.office}): honesty ${tie.contact.honesty.toFixed(0)}, ${tie.stake === 'friend' ? 'a friend of his' : tie.stake === 'grudge' ? 'holds a grudge against him' : 'no stake in him'}. His account ${call.payload.honest ? 'was the truth' : 'was not the truth'}.`);
  if (finding) say(`  The booker's finding was ${finding.payload.correct ? 'right' : 'wrong'}.`);
  if (rec) say(`  ${town}'s goodwill: ${(rec.payload.popularity as number) > 0 ? '+' : ''}${rec.payload.popularity} popularity.`);
  if (reaction) say(`  The dressing room: ${reaction.payload.rawDeal} of ${reaction.payload.of} thought it a raw deal; the roster's loyalty ${(reaction.payload.loyalty as number) < 0 ? `fell ${-(reaction.payload.loyalty as number)} each (he was truly reliable)` : 'didn\'t suffer (he was truly unreliable)'}.`);
  else if (caseEvents.some((e) => e.type === 'release') && trulyReliable(d, c)) say(`  The dressing room said little, but the roster's loyalty fell ${c.UNJUST_FIRING_LOYALTY} each: he was truly reliable.`);
  return { lines: out, found: true, incident: id, caseEvents, caseFacts, requests };
}
