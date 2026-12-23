import type { BoutPlan, CardFix, Decision, StepResult, WeekCards, weeksToward } from '@payoff/engine';
import { bookFeudSlot, cardSlots, feudCardOf, replaceFeudSlot } from '../book-feud';
import { pairKey, scriptActive, type FeudScript, type ScriptBeat } from '../plans';
import type { PromoDraft } from '../promos';
import type { Save } from '../save';

export interface Build { slots: Array<BoutPlan | null>; active: number; pick: 'feuds' | 'wrestlers'; problems: string[]; fixes: CardFix[]; /** Phone flow (D126 F6): the feud list folds away once a feud is tapped. */ listOpen?: boolean; /** After a lock, the next empty slot first asks: book it, or let the booker complete the card (D126 F1). */ choose?: boolean; /** What the owner typed for the active bout's length, kept on screen when it isn't a valid length. */ typed?: { slot: number; text: string }; /** The owner chose a size other than the booker's (Codex, I138): an edit even with nothing booked. */ resized?: boolean; /** A chosen step the owner reopened to change (D131 J2); otherwise chosen steps fold to a line. */ stepOpen?: 'winner' | 'finish'; /** Slots holding the booker's suggestion as he made it (D166 polish 2). */ suggested?: number[]; /** The call of the main event (BACKLOG 78): the builder in its compact mode on the main event; still the booker's card. */ call?: true }
export type Builds = { week: number; loop?: Build; big?: Build; /** The week's promos as the owner books them (D211), by card: absent while he hasn't touched a card's promos. */ promos?: { loop?: PromoDraft[]; big?: PromoDraft[] }; /** The big Saturday's builder has been opened for this week (D126 F1). */ started?: boolean; /** Feuds (pair keys) the owner told the booker to keep going when he finishes a card (D131 J1). */ keep?: string[] };
export type FeudAsk = { a: string; b: string; which: 'loop' | 'big'; beat: ScriptBeat | null; blowoff: boolean; base: Array<BoutPlan | null>; fromCard: boolean; bouts: Array<{ at: number; wrestlers: readonly [string, string] | undefined; locked: boolean }>; confirm?: number; conflict?: boolean };

export interface FeudPage {
  readonly game: Save | null;
  readonly step: StepResult | null;
  builds: Builds;
  feudAsk: FeudAsk | null;
  set cardTab(value: 'loop' | 'big');
  set focusAfter(value: string | null);
  set planForm(value: null);
  set dialogFor(value: { kind: 'plan'; who: string[] } | { kind: 'week'; week: number; night?: string; back: string } | { kind: 'wrestler'; id: string; back: string } | null);
  set dialogFocus(value: string);
  scriptOfPair(a: string, b: string): FeudScript | undefined;
  feudReady(p: Parameters<typeof weeksToward>[0]): boolean;
  handoffBase(d: Extract<Decision, { kind: 'cards' }>): WeekCards;
  touched(b?: Build): b is Build;
  render(): void;
  save(): boolean;
  showBuilder(): void;
}

/**
 * Book this feud (D209): the pair into the next open bout of this week's card, the loop card unless this week is its
 * payoff at a big show, with this week's beat of its storyline locked; then the bout opens in the builder. A full card
 * asks which bout it replaces.
 */
export function bookFeudNow(page: FeudPage, a: string, b: string): void {
  if (!page.game || page.step?.kind !== 'decision' || page.step.decision.kind !== 'cards') { page.render(); return; }
  const d = page.step.decision, wk = page.game.world.week + 1, s = page.scriptOfPair(a, b);
  const beat = s && scriptActive(s) ? s.beats[String(wk)] ?? null : null;
  const big = !!(s && beat && s.end === wk && d.proposal.big);
  // The payoff only once it's built long enough, as the scripted cards book it (D135 H).
  const blowoff = big && page.feudReady(d.view.pairs.get(pairKey(a, b))?.program);
  // A card being built has its open bouts; otherwise this week's card is the booker's (or the draft being edited), full,
  // so the feud replaces one of his bouts and the rest of his card stays, his to change.
  const base = page.handoffBase(d);
  const slotsOf = (w: 'loop' | 'big'): Array<BoutPlan | null> | null => (page.touched(page.builds[w]) ? page.builds[w]!.slots : w === 'loop' ? cardSlots(base.loop.matches) : base.big ? cardSlots(base.big.matches) : null);
  // Already on either card: that bout, unless this week is its payoff at the big show.
  const which = big ? 'big' as const : feudCardOf({ loop: slotsOf('loop')!, big: slotsOf('big') }, [a, b])?.which ?? 'loop';
  const cur = page.touched(page.builds[which]) ? page.builds[which]! : null;
  const slots = slotsOf(which)!;
  const res = bookFeudSlot(slots, [a, b], beat, blowoff);
  if (res.kind === 'ask' || res.kind === 'conflict') {
    const conflict = res.kind === 'conflict', one = conflict && res.bouts.length === 1 ? res.bouts[0]!.at : undefined;
    page.feudAsk = { a, b, which, beat, blowoff, base: slots, fromCard: !cur, bouts: res.bouts, ...(conflict ? { conflict } : {}), ...(one !== undefined ? { confirm: one } : {}) };
    page.focusAfter = 'feud-ask-title'; page.render(); return;
  }
  // Already on the card: its bout takes this week's beat, if the storyline has one.
  const next = res.kind === 'placed' ? res.slots : beat ? replaceFeudSlot(slots, res.at, [a, b], beat, blowoff) : slots;
  openFeudBout(page, which, next, res.at, cur, !cur, !!beat);
}

/** Open the feud's bout in the builder (D209); a builder started from the booker's card keeps his other bouts as his. */
export function openFeudBout(page: FeudPage, which: 'loop' | 'big', slots: Array<BoutPlan | null>, at: number, cur: Build | null, fromCard: boolean, locked: boolean): void {
  const suggested = fromCard ? slots.map((_, k) => k).filter((k) => k !== at) : (cur?.suggested ?? []).filter((k) => k !== at);
  page.builds = { ...page.builds, week: page.game!.world.week + 1, started: true, [which]: { ...(cur ?? { pick: 'feuds' as const, problems: [], fixes: [] }), slots, active: at, listOpen: false, problems: [], fixes: [], suggested } };
  page.feudAsk = null;
  page.cardTab = which;
  page.showBuilder();
  page.focusAfter = locked ? 'bout-title' : 'step-winner';
  page.save(); page.render();
}

export function openPlan(page: FeudPage, who: string[]): void {
  page.planForm = null;
  page.dialogFor = { kind: 'plan', who };
  page.dialogFocus = 'plan-pin';
  page.render();
}
