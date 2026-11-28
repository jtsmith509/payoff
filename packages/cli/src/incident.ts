/**
 * `sim incident` (owner prototype; overrides O91–O94): play one broken finish through the three channels.
 *
 * Runs a seed to `--week`, then forces a no contest on the first match whose booked loser worked for an outside
 * office (so the phone call can happen). Shows what reached the owner's desk, takes his recovery decision (yours,
 * from `--choose` or a prompt, or the AI owner's), plays the booker's finding if he asked for one, and ends with
 * the consequences and the truth behind them, which the owner never sees.
 */
import type { Constants } from '@payoff/constants';
import { DEFAULT_HOOKS, byDelivery, generateWorld, reliabilityBand, tick, tieOf, type Incident, type InboxItem, type MatchOutcome, type RecoveryPlan, type SimEvent, type SimHooks, type TickResult, type World } from '@payoff/engine';
import { renderItem } from '@payoff/media';
import { runIdentity } from './run';

/** A decision: a plan, or "the AI owner decides". */
export type Choice = RecoveryPlan | 'ai';
export interface DecisionContext {
  readonly incident: Incident;
  readonly items: readonly InboxItem[];
  readonly names: (id: string) => string;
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
  return plan;
}

export const describePlan = (p: RecoveryPlan): string => {
  if (p.verify) return 'have the booker look into it first';
  const town = p.fire ? 'firing him makes it right with the town for free' : p.makeItRight ? 'make it right with the town' : 'don\'t make it right with the town';
  const xs = [p.fire ? 'fire him' : null, p.suspendWeeks ? `suspend him ${p.suspendWeeks} weeks` : null, p.storyAngle ? 'turn it into a story angle' : null, town].filter(Boolean);
  return xs.join(', ');
};

export interface IncidentOptions { readonly seed: number; readonly week: number; readonly constants: Constants; readonly decide: Decide; readonly print?: (line: string) => void }
export interface IncidentResult { readonly lines: readonly string[]; readonly found: boolean }

const RULE = '─'.repeat(72);
const wrap = (s: string, width = 72) => s.split(' ').reduce<string[]>((acc, w) => { const last = acc.at(-1); if (last !== undefined && (last + ' ' + w).length <= width) acc[acc.length - 1] = last + ' ' + w; else acc.push(w); return acc; }, []);

export async function runIncident(o: IncidentOptions): Promise<IncidentResult> {
  const c = o.constants;
  const out: string[] = [];
  const say = (...xs: string[]) => { out.push(...xs); for (const x of xs) o.print?.(x); };
  let w: World = generateWorld(runIdentity(o.seed, c), c);
  const step = (world: World, extra: Partial<SimHooks> = {}): TickResult => tick(world, { constants: c, hooks: { ...DEFAULT_HOOKS, ...extra } });
  while (w.week < o.week && w.status === 'running') w = step(w).world;
  const names = (id: string) => w.characters[id]?.name ?? w.contacts.find((x) => x.id === id)?.name ?? id;
  const show = (items: readonly InboxItem[]) => {
    for (const it of [...items].sort(byDelivery)) {
      const r = renderItem(it, w);
      say('', `  ┌ ${r.masthead}`, `  │ ${r.headline}`, ...wrap(r.body, 66).map((l) => `  │ ${l}`), '  └');
    }
  };

  // Force the incident: the first loop match on a Monday whose booked loser has an outside past.
  let incidentWeek: TickResult | null = null;
  for (let tries = 0; tries < 52 && !incidentWeek && w.status === 'running'; tries++) {
    let forced = false;
    const contacts = w.contacts;
    const resolveMatch: SimHooks['resolveMatch'] = (ctx) => {
      const r: MatchOutcome = DEFAULT_HOOKS.resolveMatch(ctx);
      const loser = ctx.match.wrestlers[0] === ctx.match.plannedWinner ? ctx.match.wrestlers[1] : ctx.match.wrestlers[0];
      if (forced || ctx.night.day !== 'Mon' || ctx.cardKind !== 'loop' || !tieOf(contacts, loser)) return r;
      forced = true;
      return { ...r, winnerId: null, finish: 'no_contest', starsRaw: Math.min(r.starsRaw ?? 0, 1.5), offenders: [loser] };
    };
    const r = step(w, { resolveMatch, recoveryDecision: DEFAULT_HOOKS.recoveryDecision });
    if (forced) incidentWeek = r;
    w = r.world;
  }
  if (!incidentWeek) { say(`No wrestler with an outside past was booked to lose in the year after week ${o.week}.`); return { lines: out, found: false }; }
  const pending = w.pendingRecoveries.at(-1)!;
  const offender = pending.offenders[0]!;
  const town = w.towns.find((t) => t.id === pending.townId)!.name;
  const cal = (week: number) => `year ${Math.ceil(week / 52)}, week ${((week - 1) % 52) + 1}`;

  say(`Payoff · the three-channel incident · seed ${o.seed}`, RULE,
    `${cal(pending.week)}, Monday night in ${town}: ${names(offender)} breaks the finish against ${names(pending.victim ?? '')}.`,
    `Owner: ${names(w.promotion!.staff.owner.id)} (${w.promotion!.staff.owner.archetype.replace('_', '-')}). Booker: ${names(w.promotion!.staff.booker.id)}.`,
    '', 'WHAT REACHED YOUR DESK THIS WEEK', RULE);
  show(w.inbox.filter((it) => it.incident === pending.incident));

  // The decision weeks: the start of the next week, and a week later if he had the booker look into it.
  const collected: SimEvent[] = [];
  for (const round of [1, 2] as const) {
    let asked: DecisionContext | null = null;
    let chosen: RecoveryPlan | null = null;
    let choice: Choice = 'ai';
    // The engine calls the hook synchronously inside the tick; ask first with the same inputs, then replay the answer.
    const probe: SimHooks['recoveryDecision'] = (input) => { asked = { incident: input.incident, items: input.items, names, round }; throw new Error('probe'); };
    try { step(w, { recoveryDecision: probe }); } catch (e) { if ((e as Error).message !== 'probe') throw e; }
    if (!asked) break;
    const ctx = asked as DecisionContext;
    if (round === 2) {
      say('', `${cal(w.week + 1)}, Monday morning`, RULE);
      show(ctx.items.filter((it) => it.claim === 'booker_finding'));
    }
    say('', `YOUR DECISION (${cal(w.week + 1)}, Monday morning)`, RULE,
      `  ${names(offender)}'s record, as you know it: ${ctx.incident.reliability[offender] === 'doubts' ? 'some doubts' : ctx.incident.reliability[offender]}.`,
      `  Options: fire · suspend:2–8 · angle · right (make it right with ${town})${ctx.incident.canVerify ? ' · verify (have the booker look into it)' : ''}; combine with +.`);
    choice = await o.decide(ctx);
    const hook: SimHooks['recoveryDecision'] = (input) => {
      const plan = choice === 'ai' ? DEFAULT_HOOKS.recoveryDecision(input) : choice;
      chosen = plan;
      return plan;
    };
    const r = step(w, { recoveryDecision: hook });
    collected.push(...r.events);
    w = r.world;
    const plan = chosen as RecoveryPlan | null;
    say(`  ${choice === 'ai' ? 'The owner' : 'You'}: ${plan ? describePlan(plan) : 'nothing to decide'}.`);
    if (!plan?.verify) break;
    show(w.inbox.filter((it) => it.incident === pending.incident && it.claim === 'recovery_deferred'));
  }

  // Consequences, then the truth.
  say('', 'WHAT HAPPENED', RULE);
  for (const e of collected) {
    if (e.type === 'release' && e.payload.reason === 'double_cross') say(`  ${names(e.payload.wrestlerId as string)} is released.`);
    if (e.type === 'suspension') say(`  ${names(e.payload.wrestlerId as string)} is suspended ${e.payload.weeks} weeks without pay.`);
    if (e.type === 'recovery') say(`  ${e.payload.makeItRight || e.payload.fire ? `${town} is made right: popularity +5.` : `${town} isn't made right: popularity −8.`}${e.payload.storyAngle ? ' The feud becomes a story angle.' : ''}`);
  }
  show(w.inbox.filter((it) => it.incident === pending.incident && it.claim === 'locker_room_reaction'));

  const call = collected.concat(incidentWeek.events).find((e) => e.type === 'contact_call' && e.payload.about === offender);
  const finding = collected.find((e) => e.type === 'booker_finding');
  const tie = tieOf(w.contacts, offender);
  const record = pending.record[offender]!;
  say('', 'BEHIND THE SCENES (the truth; the owner never sees this)', RULE,
    `  ${names(offender)}'s record before the incident: Do Business ${record.toFixed(0)}, ${record >= c.RELIABILITY_LINE ? 'truly reliable' : 'truly unreliable'} (the owner saw "${reliabilityBand(record, c)}").`);
  if (tie && call) say(`  ${tie.contact.name} (${tie.contact.office}): honesty ${tie.contact.honesty.toFixed(0)}, ${tie.stake === 'friend' ? 'a friend of his' : tie.stake === 'grudge' ? 'holds a grudge against him' : 'no stake in him'}. His account ${call.payload.honest ? 'was the truth' : 'was not the truth'}.`);
  if (finding) say(`  The booker's finding was ${finding.payload.correct ? 'right' : 'wrong'}.`);
  return { lines: out, found: true };
}
