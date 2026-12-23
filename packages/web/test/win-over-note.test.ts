/** What the booker says about the town he's winning over (I418), checked against the cards of real careers. */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, TASTE_OF, boutTaste, cardTaste, createDraftWorld, draftContracts, generateDraftPool, nameTown, officeDraft, stepWeek, takeProposal, tastePoints,
  tasteShare, weekNights, withTvMarket, type Card, type Decision, type TownTaste, type WeekAnswers, type WeekCards, type World,
} from '@payoff/engine';
import { boutReaction, winOverNote, type WinOverWeek } from '../src/town-tastes';

const c = loadPinnedConstants();
const economy = { version: 1 } as const;
const start = (seed: number): World => {
  const pool = generateDraftPool({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) }, c);
  return withTvMarket(createDraftWorld(pool, officeDraft(pool, 'booker', draftContracts(pool, c, economy)), c, {
    title: true, economy, style: { featureStyle: 'balanced', rosterStyle: 'mixed' }, premises: true, presence: true, townMemory: true, styleFit: true, settledMemory: true,
    halls: true, admission: true, finishes: true, feuds: true, promos: true, promoEnds: true, starPowerRules: 'walk-v1', repeatRules: 'rotate-v1', nightRules: 'night-v1', townRules: 'tastes-v1',
  }));
};
type Cards = Extract<Decision, { kind: 'cards' }>;
/** The week's cards decision, taking his proposal on everything before it. */
function cardsOf(w: World): Cards {
  let answers: WeekAnswers = {};
  for (let k = 0; k < 40; k++) {
    const s = stepWeek(w, c, answers);
    if (s.kind !== 'decision') throw new Error(`no cards this week: ${s.kind}`);
    if (s.decision.kind === 'cards') return s.decision;
    answers = takeProposal(answers, s.decision);
  }
  throw new Error('the week never got to its cards');
}
function playWeek(w: World): World | null {
  let answers: WeekAnswers = {};
  for (let k = 0; k < 40; k++) {
    const s = stepWeek(w, c, answers);
    if (s.kind === 'done') return s.result.world.status === 'running' ? s.result.world : null;
    if (s.kind !== 'decision') throw new Error(s.message);
    answers = takeProposal(answers, s.decision);
  }
  throw new Error('the week never finished');
}
/** What the page hands the note for a week as he booked it. */
function weekOf(w: World, d: Cards, town: string, weeks: number, x: Partial<WinOverWeek> = {}): WinOverWeek {
  const at = w.towns.findIndex((t) => t.id === town), night = weekNights(d.view.calendar).filter((n) => n.townIndex === at).at(-1), which = night ? (night.card === 'big' ? 'big' as const : 'loop' as const) : null;
  const others = weekNights(d.view.calendar).filter((n) => (n.card === 'big' ? 'big' : 'loop') === which && n.townIndex !== at).map((n) => ({ name: w.towns[n.townIndex]!.name, taste: w.towns[n.townIndex]!.taste! }));
  return { view: d.view, c, level: 'easy', town: { name: w.towns[at]!.name, taste: w.towns[at]!.taste! }, others, which, lean: d.lean, his: d.proposal, now: d.proposal, name: (id) => `<${id}>`, weeks, ...x };
}
const TOWNS = ['T-A', 'T-B', 'T-C', 'T-D', 'T-E'];

describe('the booker\'s note on real weeks', () => {
  const wrong: string[] = [];
  const count = { weeks: 0, upset: 0, plays: 0, same: 0, suits: 0, named: 0, two: 0 };
  for (const seed of [1, 2, 3, 10, 29]) {
    let w: World | null = start(seed);
    for (let k = 0; w && k < 8; k++) {
      const usual: WeekCards = cardsOf(w).proposal;
      for (const town of TOWNS) {
        const named = nameTown(w, town), d = cardsOf(named), t = named.towns.find((x) => x.id === town)!;
        // The full note, and each of the three brief ones.
        for (let weeks = 0; weeks < 4; weeks++) look(weekOf(named, d, town, weeks), usual, t.taste!, `seed ${seed} week ${k + 1} ${town}`);
      }
      w = playWeek(w);
    }
  }
  function look(i: WinOverWeek, usual: WeekCards, taste: TownTaste, at: string): void {
    const said = winOverNote(i);
    if (!said || !i.which) return;
    const bad = (why: string) => wrong.push(`${at}: ${said} (${why})`), card = i.now[i.which]!, was = usual[i.which]!, main = card.matches.find((m) => m.wrestlers.every((id) => said.includes(`<${id}>`)));
    count.weeks++;
    if (i.now.big && main) { count.two++; if (!said.includes(i.which === 'loop' ? 'On the road, ' : 'On Saturday, ')) bad('it doesn\'t say which card'); }
    if (!i.now.big && /On the road|On Saturday|road card|Saturday's card/.test(said)) bad('there is only one card');
    const upset = /([A-Z][\w ]+) won't thank us/.exec(said)?.[1];
    if (upset) {
      count.upset++;
      const who = i.others.find((x) => x.name === upset)!.taste, [before, after] = [was, card].map((x) => tastePoints(who, cardTaste(i.view, x, c), i.which!)) as [number, number];
      if (after >= before) bad('its night got better');
      if (main && boutReaction(who, boutTaste(i.view, main)) === 'love') bad('it loves that match');
    }
    if (main) { count.named++; if (boutReaction(taste, boutTaste(i.view, main)) === 'hate') bad('the town hates that match'); }
    const share = tasteShare(taste.love, cardTaste(i.view, card, c), i.which), pleased = card.matches.some((m) => boutReaction(taste, boutTaste(i.view, m)) === 'love');
    if (/won't do much|will have to wait/.test(said)) { count.plays++; if (pleased || share >= 0.75) bad('it will love some of it'); }
    if (/stays as it was|Nothing new|didn't change|No changes/.test(said)) { count.same++; if (JSON.stringify(card) !== JSON.stringify(was)) bad('the card changed'); }
    if (/already|as it stands/.test(said)) { count.suits++; if (share < 0.75) bad(`it gets ${share.toFixed(2)} of what it loves`); }
  }
  it('never says what the cards beside it say isn\'t so', () => expect(wrong).toEqual([]));
  it('has had every kind of week to say it in', () => {
    expect(count.weeks).toBeGreaterThan(700);
    for (const n of [count.upset, count.named, count.plays, count.same, count.suits, count.two]) expect(n, JSON.stringify(count)).toBeGreaterThan(0);
  });
});

describe('what he did, once the player has been at the card', () => {
  /** A week he changed for the town, with matches and talk both. */
  const found = (() => {
    for (let seed = 1; seed <= 20; seed++) for (const town of TOWNS) {
      const w = nameTown(start(seed), town), t = w.towns.find((x) => x.id === town)!.taste!;
      if (![t.love, t.hate].some((x) => TASTE_OF[x].pair === 'talk') || TASTE_OF[t.love].sign * (TASTE_OF[t.love].pair === 'talk' ? 1 : -TASTE_OF[t.hate].sign * TASTE_OF[t.love].sign) !== 1) continue;
      const d = cardsOf(w);
      if (d.lean?.did.includes('talk') && d.lean.bouts.length && /talk/.test(winOverNote(weekOf(w, d, town, 0)) ?? '')) return { w, d, town };
    }
    throw new Error('no such week');
  })();
  const { w, d, town } = found;
  const note = (now: WeekCards, x: Partial<WinOverWeek> = {}) => winOverNote(weekOf(w, d, town, 0, { now, ...x }));
  const loop = (card: Partial<Card>): WeekCards => ({ ...d.proposal, loop: { ...d.proposal.loop, ...card } });

  it('says he put more talk on only while it\'s there', () => {
    expect(note(d.proposal)).toMatch(/more talk/);
    expect(note(loop({ segments: d.proposal.loop.segments!.slice(0, 1) }))).not.toMatch(/talk on/);
  });
  it('says nothing once none of it is left', () => {
    const swap = d.proposal.loop.matches.map((m) => ({ ...m, plannedWinner: m.wrestlers.find((x) => x !== m.plannedWinner)! }));
    expect(note(loop({ matches: swap, segments: [] }))).toBeNull();
  });
  it('takes no credit for a match the player\'s own plan put on', () => {
    // The proposal carries the player's plan; `his` is the card he booked before it.
    const main = d.proposal.loop.matches.at(-1)!, his = loop({ matches: d.proposal.loop.matches.map((m) => (m.id === main.id ? { ...m, wrestlers: [...m.wrestlers].reverse() as [string, string], plannedWinner: 'nobody' } : m)) });
    const said = winOverNote(weekOf(w, d, town, 0, { his }));
    expect(said ?? '').not.toMatch(new RegExp(`<${main.wrestlers[0]}> and <${main.wrestlers[1]}>`));
  });
});
