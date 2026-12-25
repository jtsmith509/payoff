/** The house record (I367). A scene version fixes the action, the actors' roles and what the referee saw.
 * Names come from the resolved bout, even when a substitute worked. No reconstruction for earlier shows. */
import { moveDef, STIPULATION_RULES, type FallScore, type FinishType } from '@payoff/engine';
import { keptFalls } from './finish-words';
import { numberWords } from './paper-tell';
import type { MatchLine } from './report';

export type Scene = 'break-1' | 'blind-1' | 'decision-1';
export interface BeltResult {
  id: string;
  title: string;
  from: string | null;
  to: string | null;
  holder: string | null;
  first: boolean;
}

export function crewLine(version?: 1): string | null {
  return version === 1 ? 'Ring announcer Lou Mercer · Referee Ed Keene · Timekeeper Ruth Bell' : null;
}

export function sceneFor(m: MatchLine): Scene | undefined {
  if (m.broken || !m.winner || (m.winner !== m.a && m.winner !== m.b)) return;
  if (m.finish === 'clean') return 'decision-1';
  if (m.stip && m.stip !== 'falls') return;
  if (m.finish === 'dq') return 'break-1';
  if (m.finish === 'dirty') return 'blind-1';
  return;
}

export function ringside(m: MatchLine, event: { type: string; payload: Readonly<Record<string, unknown>> } | undefined,
  name: (id: string) => string, first: boolean): MatchLine {
  const scene = sceneFor(m);
  const result = scene ? { ...m, scene } : m;
  const p = event?.payload;
  if (!p || typeof p.titleId !== 'string' || typeof p.title !== 'string') return result;
  const change = event.type === 'title_change';
  const from = change ? p.from : p.holder, to = change ? p.to : p.holder;
  if (!(from === null || typeof from === 'string') || !(to === null || typeof to === 'string')) return result;
  return { ...result, belt: { id: p.titleId, title: p.title, from, to, holder: to ? name(to) : null, first: change && first } };
}

export function beltDecision(b: BeltResult): string {
  if (b.holder === null) return `The ${b.title} is still vacant.`;
  if (b.from === b.to) return `${b.holder} is still champion of the ${b.title}.`;
  return `${b.holder} wins the ${b.title} as ${b.first ? 'first' : 'new'} champion.`;
}

export function opponent(m: MatchLine): string {
  return (m.ids && m.winnerId ? m.winnerId === m.ids[0] : m.winner === m.a) ? m.b : m.a;
}

/** One way to say what the front row saw at the end, and which wording it is: the night says each only once. */
export interface DecisionLine { readonly id: string; readonly text: string }
/**
 * What the front row sees at the finish (I534), apart from the ring announcer's words, from what the report and the crowd
 * already say; none without a painted scene. A cheat and a hold that stays on are told as they're drawn. A clean win never
 * says how he was beaten, because nobody saved that: a match with rules of its own is told by them, and any other can take
 * any line that's true of it.
 */
export function decisionLines(m: MatchLine, crowd: 'pop' | 'boos' | null): DecisionLine[] {
  if (!m.scene || sceneFor(m) !== m.scene) return [];
  const W = m.winner!, L = opponent(m), hand = `${W}’s hand`, long = numberWords(m.minutes), minutes = `${long} minute${m.minutes === 1 ? '' : 's'}`, Minutes = minutes.replace(/^./, (c) => c.toUpperCase());
  const own = (kind: string, ...lines: string[]): DecisionLine[] => lines.map((text, i) => ({ id: `${kind}/${i}`, text }));
  if (m.scene === 'break-1') return own('break', `Keene orders ${L} to break. The hold stays on.`, `Keene tells ${L} to let go of ${W}. ${L} doesn’t.`, `Keene has asked ${L} twice to break the hold. He’s done asking.`);
  if (m.scene === 'blind-1') return own('blind', `${W} chokes ${L} on the rope. Keene looks away.`, `Everybody sees ${W} choke ${L} on the rope. Everybody but Keene.`,
    `${W} has ${L} by the throat on the rope, and Keene is looking the other way.`, `Keene turns his back, and ${W} puts ${L}’s throat to the rope.`);
  if (m.stip === 'cage') return own('cage', `Keene raises ${hand} with the cage still up around them.`, `It ends inside the cage. Keene finds ${hand} and raises it.`);
  if (m.stip === 'nodq') return own('nodq', `Anything was allowed, and ${W} won it clean. Keene raises the hand.`, `Keene had no rules to enforce tonight. He still has a hand to raise, and it’s ${W}’s.`);
  if (m.stip === 'llt') return own('llt', `Keene raises ${hand}. ${L} has to leave town.`, `Keene raises ${hand}, and ${L} has a train to catch.`);
  if (m.stip === 'falls' && m.falls === '2-0') return own('falls-2-0', `Two straight falls. Keene raises ${hand}, and ${L} never got one.`, `${W} takes it in straight falls, and Keene raises the hand.`);
  if (m.stip === 'falls' && m.falls === '2-1') return own('falls-2-1', `The third fall decides it. Keene raises ${hand}.`, `One fall each, and ${W} takes the third fall. Keene raises the hand.`);
  return [
    ...own('any', `Keene signals for the bell and raises ${hand}.`, `The bell goes after ${minutes}, and Keene holds up ${W}’s arm.`, `Keene has no doubt about it. Up goes ${hand}.`,
      `Ruth Bell rings it, and Keene has ${W} by the wrist.`, `That’s the match. Keene raises ${hand}, and ${L} has to watch.`, `Keene steps in between them and raises ${hand}.`,
      `Nothing for Keene to argue about. ${W} won it fair.`, `One look at ${L}, and Keene raises ${hand}.`),
    ...(crowd === 'pop' ? own('pop', `Keene raises ${hand}, and the front row is already standing.`, `You can hardly hear the bell. Keene raises ${hand} anyway.`) : []),
    ...(crowd === 'boos' ? own('boos', `Keene raises ${hand}. The hall would rather he didn’t.`, `It was fair, and they’re booing it. Keene raises ${hand} and gets out of the way.`) : []),
    ...(m.blowoff ? own('settled', `That settles it between them. Keene raises ${hand}.`) : []),
    ...(m.minutes >= 25 ? own('long', `${Minutes}, and Keene can raise a hand at last. It’s ${W}’s.`) : m.minutes <= 8 ? own('short', `${Minutes}. Keene has hardly had time to sweat. He raises ${hand}.`) : []),
  ];
}

function method(m: MatchLine, press: boolean): string {
  if (m.finish === 'dq') return ' by disqualification';
  if (m.finish === 'dirty') return press ? ' with a dirty finish' : '';
  if (m.finish !== 'clean' || m.broken || !m.fall) return '';
  const move = moveDef(m.fall);
  if (move?.id === 'slam_and_press') return ' by pinfall';
  if (move?.kind === 'hold') return move.id === 'sleeper' ? ' by stoppage' : ' by submission';
  return '';
}

export const FALL_WORDS: Record<FallScore, string> = { '2-1': '2–1', '2-0': '2–0 · straight falls', '1-1': '1–1 · on time' };

/** The ring can announce the ruling. Only a reporter can describe a foul the referee missed. */
export function officialResult(m: MatchLine, voice: 'ring' | 'press' = 'ring', context = ''): string {
  const score = m.broken ? null : keptFalls({ winner: m.winner, finish: m.finish as FinishType, falls: m.falls });
  const loser = opponent(m);
  const decision = m.winner === null
    ? `${m.a} and ${m.b} · ${m.finish === 'draw' ? 'draw' : 'no contest'}`
    : `${m.winner} beat ${loser}${method(m, voice === 'press')}`;
  const format = score ? FALL_WORDS[score] : m.stip && STIPULATION_RULES[m.stip]?.name;
  const line = [decision + context, format, `${m.minutes} min.`].filter(Boolean).join(' · ');
  const cause = m.scene === 'break-1' && sceneFor(m) === m.scene ? `${loser} refused to break.` : '';
  return [line, cause, m.belt && beltDecision(m.belt)].filter(Boolean).join(' ');
}
