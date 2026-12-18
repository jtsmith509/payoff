/** The house record (I367). A scene version fixes the action, the actors' roles and what the referee saw.
 * Names come from the resolved bout, even when a substitute worked. No reconstruction for earlier shows. */
import { moveDef, STIPULATION_RULES, type FallScore, type FinishType } from '@payoff/engine';
import { keptFalls } from './finish-words';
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

/** The spectator's sightline stays separate from the ring announcer's words. */
export function actionCaption(m: MatchLine): string | undefined {
  if (!m.scene || sceneFor(m) !== m.scene) return;
  switch (m.scene) {
    case 'break-1': return `Keene orders ${opponent(m)} to break. The hold stays on.`;
    case 'blind-1': return `${m.winner} chokes ${opponent(m)} on the rope. Keene looks away.`;
    case 'decision-1': return `Keene signals for the bell and raises ${m.winner}’s hand.`;
  }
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
