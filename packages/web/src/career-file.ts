/** The office's dated file. Read only actual bills, published decisions, title lineage and roster notices. */
import { calendarWeek, experienceBand, type Championship, type SimEvent, type Weekday } from '@payoff/engine';
import { wentText } from './air-words';
import { dateLong, nightDate, weekSpan } from './civil';
import type { MatchLine, WeekReport } from './report';
import type { Difficulty } from './save';

const notices = {
  hire: 'Signed with the promotion', release: 'Released by the office', retirement: 'Retired',
  departure: 'Departed the territory', left_town: 'Left town under the terms of the bout', returned: 'Returned to town',
};
/** A departure's own reason and where to, and a retirement's age, are public (I501); older saves have none of them. */
type Notice = { id: string; kind: keyof typeof notices; why?: 'jumped' | 'not_renewed' | 'tour_ended'; to?: string; age?: number };

/** Retain only what the public could know. In particular, a retirement never brings a private grade into the file. */
export function rosterEvents(events: readonly Pick<SimEvent, 'type' | 'participants' | 'payload'>[]): Notice[] {
  const result: Notice[] = [];
  for (const e of events) {
    const kind = e.type;
    if (kind !== 'hire' && kind !== 'release' && kind !== 'departure' && kind !== 'retirement' && kind !== 'returned' && kind !== 'left_town') continue;
    const id = kind === 'hire' || kind === 'release' || kind === 'left_town' ? e.payload.wrestlerId : e.participants[0];
    if (typeof id !== 'string') continue;
    const { reason, office, age } = e.payload;
    result.push({ id, kind,
      ...(kind === 'departure' && (reason === 'jumped' || reason === 'not_renewed' || reason === 'tour_ended') ? { why: reason } : {}),
      ...(kind === 'departure' && reason === 'jumped' && typeof office === 'string' ? { to: office } : {}),
      ...(kind === 'retirement' && typeof age === 'number' ? { age } : {}) });
  }
  return result;
}

export function validRosterEvents(value: unknown): value is Notice[] {
  return Array.isArray(value) && value.every(x => x && typeof x.id === 'string' && typeof x.kind === 'string' && Object.hasOwn(notices, x.kind)
    && (x.why === undefined || ['jumped', 'not_renewed', 'tour_ended'].includes(x.why)) && (x.to === undefined || typeof x.to === 'string') && (x.age === undefined || Number.isFinite(x.age)));
}

interface FileInput {
  id: string;
  name: string;
  level: Difficulty;
  classic: string;
  reports: readonly WeekReport[];
  title?: Championship;
  /** The current running feud and public experience can predate our first saved card. */
  rival?: string;
  careerMatches?: number;
  /** For whoever was on television with them. */
  nameOf?: (id: string) => string;
}
interface Highlight { date: string; text: string }
interface Appearance {
  week: number; day: string; town: string; kind: string; bout: MatchLine;
  rival: string; rivalId?: string; won: boolean; draw: boolean;
}

function result(x: Appearance): string {
  const finish = x.bout.finish === 'dq' ? ' by DQ' : x.bout.finish === 'dirty' ? ' on a dirty finish' : '';
  if (x.draw) return x.bout.finish === 'draw' ? `Drew with ${x.rival}` : `No decision against ${x.rival}`;
  return `${x.won ? 'Beat' : 'Lost to'} ${x.rival}${finish}`;
}

/** Before the first card, the booker can speak only to public experience. */
export function openingAssessment(careerMatches?: number): string {
  if (experienceBand(careerMatches ?? 0) === 'veteran') return 'Plenty of miles on the road. I’ll watch how the crowd takes to the first few holds.';
  return 'I’ll reserve judgment until I see a bout on one of our cards.';
}

function assessment(last: Appearance | undefined, input: FileInput, nights: number, champion: boolean, notice?: Notice['kind']): string {
  const { level, careerMatches, rival: opponent } = input;
  if (notice === 'retirement' || notice === 'release' || notice === 'departure' || notice === 'left_town') {
    const parting = notice === 'retirement' ? 'Retired from the ring.' : notice === 'left_town' ? 'Out of town for now.' : 'Off our books now.';
    return last ? `${parting} Last time out for us? ${result(last)} in ${last.town}.` : parting;
  }
  if (!last) {
    if (opponent) return `There’s unfinished business with ${opponent}. I want to see what happens when the bell rings.`;
    if (champion) return 'Carrying our belt means working under a magnifying glass.';
    return openingAssessment(careerMatches);
  }
  const { rival, town, bout } = last;
  const evidence = `${result(last)} in ${town}.`;
  const read = champion ? 'The belt puts a target on this one.' :
    bout.blowoff ? 'That closes the book on this feud.' :
    last.draw && bout.finish !== 'draw' ? 'I can’t judge the pair on that decision.' :
    last.draw ? 'That left the question open.' :
    bout.finish === 'dq' || bout.finish === 'dirty' ? 'That finish leaves room for an argument.' :
    last.won && bout.upset ? 'That win over a bigger name caught my eye.' :
    nights === 1 ? 'One outing is too little to go on.' :
    last.won ? 'There’s a clean win I can put on a handbill.' : 'I want to see how this one comes back from a loss.';
  if (level === 'hard') return `${evidence} ${read}`;
  const next = champion ? 'Look for a challenger with a good claim.' :
    bout.blowoff ? 'I’d try a fresh opponent.' :
    last.draw || bout.finish !== 'clean' ? `I’d consider a return with ${rival}.` :
    last.won ? 'I’d test that form against a different style.' : 'I’d look for a different pairing next time.';
  return [evidence, read, level === 'easy' ? next : ''].filter(Boolean).join(' ');
}

const dated = (week: number, day?: string) => day && /^(Mon|Tue|Wed|Thu|Fri|Sat)$/.test(day)
  ? dateLong(nightDate(week, day as Weekday)) : weekSpan(week, calendarWeek(week).quietMonday);

export function careerFile(input: FileInput): {
  history: Highlight[]; assessment: string; distinction: string | null;
} {
  const { id, name, reports, title, classic } = input;
  const history: Array<Highlight & { week: number }> = [];
  const add = (week: number, text: string, day?: string) => history.push({ week, date: dated(week, day), text });
  const reigns = title?.lineage.filter(r => r.holder === id) ?? [];
  const seen = new Set<number>(), losses = new Set<number>();
  const appearances: Appearance[] = [];
  let notice: Notice['kind'] | undefined;
  for (const r of reports) {
    for (const event of r.rosterEvents ?? []) {
      if (event.id !== id) continue;
      const gone = notice === 'departure' || notice === 'release';
      add(r.week, gone && event.kind === 'hire' ? 'Rejoined the promotion' : notices[event.kind]);
      notice = event.kind;
    }
    // A broadcast that caught fire (I439): it's taped at the road's first night.
    const went = r.tv?.offer && input.nameOf ? wentText(r.tv.offer, id, r.tv.station, input.nameOf) : null;
    if (went) add(r.week, went, r.nights.find((n) => n.kind === 'loop')?.day);
    for (const n of r.nights) for (const bout of n.matches) {
      const side = bout.ids ? bout.ids.indexOf(id) : [bout.a, bout.b].indexOf(name);
      if (side < 0) continue;
      appearances.push({ week: r.week, day: n.day, town: n.town, kind: n.kind, bout,
        rival: side === 0 ? bout.b : bout.a, rivalId: bout.ids?.[1 - side],
        won: bout.winnerId ? bout.winnerId === id : bout.winner === (side === 0 ? bout.a : bout.b), draw: bout.winner === null });
    }
  }

  const main = appearances.find(x => x.bout.slot === 'main');
  const best = appearances.reduce<Appearance | undefined>((top, x) =>
    (x.bout.official ?? 0) > (top?.bout.official ?? 0) ? x : top, undefined);
  const reignLine = (defenses: number) => `${defenses} defense${defenses === 1 ? '' : 's'}`;
  const challenges = new Map<string, string>();
  for (const x of appearances) {
    const { week, day, bout, rivalId } = x;
    const reasons: string[] = [];
    if (x === appearances[0]) reasons.push('First appearance on file');
    if (x === main) reasons.push('First main event on file');
    if (x.kind === 'tentpole') reasons.push(classic);
    else if (x.kind === 'big') reasons.push('Big show');
    if (bout.blowoff) reasons.push('Feud payoff');
    if (x === best && appearances.length > 1 && (bout.official ?? 0) >= 2) reasons.push(`Best official mark · ${bout.official}★`);
    else if (bout.official !== null && bout.official >= 4) reasons.push(`${bout.official}★`);
    const reign = x.won && !x.draw ? reigns.find(r => r.won === week && r.day === day && (!r.from || !rivalId || r.from === rivalId)) : undefined;
    const belt = bout.belt;
    if (reign || (belt?.to === id && belt.from !== id)) {
      reasons.push(`Won the ${belt?.title ?? title!.name}${reign ? ' · ' + reignLine(reign.defenses) : ''}`);
      if (reign) seen.add(reign.won);
    } else if (belt?.from === id && belt.to !== id) {
      losses.add(week);
      reasons.push('Lost the title');
    } else if (belt && belt.from !== id && !x.won && !x.draw && rivalId && !challenges.has(rivalId)) {
      reasons.push('Unsuccessful title challenge');
      challenges.set(rivalId, dated(week, day));
    }
    let followUp = '';
    if (x.won && !x.draw && rivalId && challenges.has(rivalId)) {
      followUp = ` That settles a score with ${x.rival}, who turned back the earlier title challenge on ${challenges.get(rivalId)}.`;
      challenges.delete(rivalId);
    }
    if (reasons.length || followUp) add(week, `${reasons.length ? reasons.join(' · ') + '. ' : ''}${result(x)} in ${x.town}.${followUp}`, day);
  }
  // Earlier reports may lack a belt ruling or the entire night. The title book still dates the reign.
  for (const r of reigns) {
    if (r.won > 0 && !seen.has(r.won)) add(r.won, `Won the ${title!.name} · ${reignLine(r.defenses)}`, r.day);
    if (r.ended && r.endedBy === 'lost' && !losses.has(r.ended)) add(r.ended, 'Lost the title');
    if (r.ended && r.endedBy && r.endedBy !== 'lost') add(r.ended, `Vacated the ${title!.name}`);
  }
  const champion = title?.holder === id;
  const distinction = champion ? `Holder of the ${title!.name}` : reigns.length ? `Former holder of the ${title!.name}` : null;
  return { history: history.reverse().sort((a, b) => b.week - a.week), distinction,
    assessment: assessment(appearances.at(-1), input, appearances.length, champion, notice) };
}
