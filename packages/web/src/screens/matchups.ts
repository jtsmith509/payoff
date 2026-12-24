import { bookersPair, proposalLines } from '../booker-main';
import { bookerShort } from '../hub/model';
import { type MatchOption, matchWall } from '../match-wall';
import { activePlans } from '../plans';
import { matchesShort } from '../repeat-words';
import { plannerView } from './board-rows';
import { hottestPair } from './feuds';
import { Cap } from './formatters';
import { wallPeople, type PairPicker } from './pick-wrestlers';
import { type Card, suggestBout, freshness } from '@payoff/engine';
import { board as page, type CardsDecision, type FeudProgram } from './board-page';

/** The builder still owns slot eligibility, warnings and the actual booking. */
interface MatchList {
  base: Card;
  d: CardsDecision;
  availablePairs(): Iterable<readonly [string, string]>;
  programOf(a: string, b: string): FeudProgram;
  metNote(kind: Card['kind'], a: string, b: string): string | null;
  hasAlternative(): boolean;
}

export function matchups(
  picker: PairPicker,
  { base, d, availablePairs, programOf, metNote, hasAlternative }: MatchList,
): HTMLElement {
  const { usable, feuds, assist, b, projectPair, cur, cleanHeat, warningFor, pickPair } = picker;
  const wk = page.game!.world.week + 1;
  const due = new Map<string, { rank: number; label: string; pair: readonly [string, string] }>();
  const add = (x: string, y: string, label: string) => {
    const key = page.pairKeyOf(x, y);
    if (usable(x, y) && !due.has(key)) due.set(key, { rank: due.size, label, pair: [x, y] });
  };
  const plans = activePlans(page.game!.plans ?? [], wk).filter((p) => p.kind === 'end' || p.kind === 'keep').sort((p, q) => Number(!!q.headliner) - Number(!!p.headliner));
  for (const p of plans) {
    const [x, y] = p.who as [string, string];
    const running = feuds.some((f) => page.pairKeyOf(f.a, f.b) === page.pairKeyOf(x, y));
    const pv = plannerView(), tc = p.headliner && !running && pv ? page.toClassic(pv, x, y, wk, p.until) : null;
    if (p.kind === 'end' && p.until === wk) add(x, y, p.headliner ? 'Your headliner, due to end tonight' : 'Your plan: end it tonight');
    else if (p.headliner && !running && tc && tc.start <= wk) add(x, y, 'Your headliner: start it this week');
    else if (p.headliner && running) add(x, y, 'Your headliner: keep it on the card');
  }
  // On the main event the booker's pairing is the one he called (audit pass 3), while it can still be booked.
  const mine = suggestBout(assist, b.slots, b.active, page.C);
  const his = bookersPair(b.active, base.matches.at(-1), usable, mine?.wrestlers as readonly [string, string] | undefined);
  const reasons = proposalLines(page.game!.world, base.kind === 'loop' ? d.proposal.loop : d.proposal.big!, page.nameOf, page.decemberReasons(d)[base.kind === 'loop' ? 'loop' : 'big']);
  const project = projectPair();
  const rows: MatchOption[] = [];
  const byPair = new Map(feuds.map(p => [page.pairKeyOf(p.a, p.b), p]));
  const pick = Cap(bookerShort(page.bookerName())), hottest = hottestPair();
  for (const pair of availablePairs()) {
    const projection = project(pair);
    if (!projection) continue;
    const { f, minutes } = projection;
    const key = page.pairKeyOf(...pair), plan = due.get(key), prog = byPair.get(key);
    const booked = !!cur.wrestlers && page.pairKeyOf(...cur.wrestlers) === key;
    const called = his && page.pairKeyOf(...his) === key ? his : undefined;
    // Project in roster order as on Pick wrestlers. The displayed pair is also the one sent to Winner.
    const [a, other] = (booked && cur.wrestlers) || plan?.pair || called || pair;
    rows.push({ a, b: other, names: `${page.nameOf(a)} ${page.nameOf(other)}`, score: f.stars.mid,
      stars: page.blind() ? undefined : page.starRangeShort(f), about: page.level() === 'easy' ? `About ${f.stars.mid.toFixed(2)}★` : undefined,
      hf: cleanHeat(pair, f), minutes, warning: warningFor(...pair), prog: !!prog, canEnd: !!prog?.canBlowoff,
      booked, plan, pick: called ? pick : undefined, hottest: key === hottest });
  }
  return matchWall({
    matches: rows, people: wallPeople(picker), hide: page.hideMatchupWarnings, champion: page.blind(), motion: page.motionOn(),
    head: id => page.face(id, 72), bust: page.bustOf, book: pickPair,
    remember: hide => {
      page.hideMatchupWarnings = hide;
      const suggest = document.getElementById('suggest-bout') as HTMLButtonElement | null;
      if (suggest) suggest.disabled = hide && !cur.wrestlers && !hasAlternative();
    },
    reason: m => {
      const a = m.a, other = m.b, prog = byPair.get(page.pairKeyOf(a, other));
      const weeks = prog && page.C.BLOWOFF_MIN_WEEKS - prog.weeks;
      const owed = prog && !prog.canBlowoff && (weeks && weeks > 0
        ? `${weeks} more week${weeks === 1 ? '' : 's'}` : matchesShort(page.matchesOwed(programOf(a, other))));
      const line = prog ? `Feud in week ${prog.weeks} · ${page.freshnessWords[freshness(prog.weeks, page.C)]}` : page.noFeudLine(a, other);
      return [line, owed, metNote(base.kind, a, other), page.tvTag(a, other, d.view.calendar.week), ...reasons.forPair(a, other)].filter(Boolean).join(' · ');
    },
  });
}
