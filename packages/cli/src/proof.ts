/** Q67 and Q69. pnpm exec tsx packages/cli/src/proof.ts */
import { fork } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { loadPinnedConstants } from '@payoff/constants';
import {
  DEFAULT_HOOKS as ai, boutIdeas, earliestCrowning, pairKey, positionLabel, promotionProfile,
  pronounsOf, RENEW_BAR, tick, townAtIndex, weekNights, type BoutIdea, type Pronouns, type SimHooks, type WeekCards, type Weekday,
} from '@payoff/engine';
import { paperLead } from '@payoff/media';
import { venueOf } from '../../web/src/bill';
import { dayName, nightDate } from '../../web/src/civil';
import { metSoFar, saturdayLead } from '../../web/src/saturday-lead';
import { chooseEdition, loopLead, majorNews, mentions, onBill, type RoadEdition } from '../../web/src/courier';
import { ideaLine, ideaReason, markedAdvice, reasonAdds } from '../../web/src/ideas';
import { bookersMarks } from '../../web/src/booker-main';
import { full, thisWeek } from '../../web/src/booker-lines';
import { optionMark, premiseFor } from '../../web/src/premise';
import { listNames } from '../../web/src/screens/formatters';
import { nameIn, weekReport, type MatchLine, type NightLine, type WeekReport } from '../../web/src/report';
import { STORIES, type RoadStory } from '../../web/src/road-stories';
import { NEW_GAME, PROMOTION } from '../../web/src/scenarios';
import { crowdHeard, crowdSay } from '../../web/src/styles';

const kinds = ['Lead', 'Second', 'Road', 'Clipping', 'Ringside', 'Town', 'Idea', 'Reason'] as const;
type Kind = typeof kinds[number];
export interface Reading { kind: Kind; seed: number; week: number; key: string; text: string; more?: boolean; call?: boolean }
type Issue = { seed: number; week: number; source: string; why: string; text: string };
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function dictionary(names: string[], towns: string[]) {
  const places = new Set(towns.map(x => x.toLowerCase()));
  const keys = [...new Set([...names, ...towns])].filter(Boolean).sort((a, b) => b.length - a.length);
  const pattern = new RegExp('(?<![\\p{L}\\d])(?:' + keys.map(escape).join('|') + ')(?![\\p{L}\\d])', 'giu');
  return (s: string) => (keys.length ? s.replace(pattern, token => places.has(token.toLowerCase()) ? '{town}' : '{name}') : s)
    .toLowerCase().replace(/\b(?:january|february|march|april|may|june|july|august|september|october|november|december)(?= \d)/g, '{month}')
    .replace(/\b(?:mon|tues|wednes|thurs|fri|satur|sun)day\b/g, '{day}')
    .replace(/\d+(?:[.,]\d+)*(?:st|nd|rd|th)?|\b(?:one|two|three|four|five|six|seven|eight|nine|ten|twice|thrice)\b/g, '#')
    .replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim();
}
export function wording(text: string, names: string[], towns: string[]) {
  return dictionary(names, towns)(text);
}

/** One exposure per appearance. A second appearance on today's card cannot make the first a repeat. */
export function compare(rows: Reading[], careers: number) {
  const seen = new Map<string, { last: number; previous: number }>();
  const forms = new Map<string, { occurrences: number; eight: number; year: number; seeds: Set<number>; examples: Reading[] }>();
  let eight = 0, year = 0, pairs = 0;
  for (const row of rows) {
    const { key, seed, week } = row;
    const identity = seed + '/' + key;
    const past = seen.get(identity);
    const prior = past?.last === week ? past.previous : past?.last ?? -Infinity;
    const form = forms.get(key) ?? { occurrences: 0, eight: 0, year: 0, seeds: new Set<number>(), examples: [] as Reading[] };
    form.occurrences++;
    if (week - prior <= 8) { eight++; form.eight++; }
    if (week - prior <= 52) { year++; form.year++; }
    if (form.examples.length < 3 && past?.last !== week) form.examples.push(row);
    if (!form.seeds.has(seed)) pairs += form.seeds.size;
    form.seeds.add(seed);
    forms.set(key, form);
    seen.set(identity, { last: week, previous: prior });
  }
  const recent = [...forms].filter(([, v]) => v.eight > 0).sort((a, b) => b[1].eight - a[1].eight)
    .slice(0, 5).map(([key, v]) => ({ key, eight: v.eight, examples: v.examples }));
  const worst = [...forms].sort((a, b) => b[1].year - a[1].year || b[1].occurrences - a[1].occurrences)
    .slice(0, 10).map(([key, v]) => ({ key, ...v, seeds: v.seeds.size }));
  return { printed: rows.length, eight, year, unique: forms.size, shared: pairs / (careers * (careers - 1) / 2), worst, recent };
}

/** Decisions and their reasons share one reader. The next alternative gets a fresh one. */
export function printedIdea(idea: BoutIdea, card: string[], name: (id: string) => string,
  pro: (id: string) => Pronouns, seed: number, week: number) {
  if (!Number.isInteger(seed) || !Number.isInteger(week) || week < 1) throw Error('Missing career seed or week');
  const read = mentions(card);
  const line = read(ideaLine(idea, idea.minutes, name));
  const reason = reasonAdds(idea.why) ? read(ideaReason(idea.why, idea.finish, name, pro, 'standard', seed, week)) : null;
  return { line, reason };
}

/** Count each career-week at most once per kind and path. Rows arrive in career/week order. */
export function readerWeeks(rows: Reading[]) {
  function path(more: boolean) {
    const shown = new Set<string>(), exact = new Set<string>(), wording = new Set<string>();
    const seen = new Map<string, number>();
    for (const { seed, week, key, text, more: extra } of rows) {
      if (!!extra !== more) continue;
      const id = seed + '/' + week;
      shown.add(id);
      const count = (identity: string, hits: Set<string>) => {
        const last = seen.get(identity);
        if (last === week) return;
        if (last !== undefined && week - last <= 8) hits.add(id);
        seen.set(identity, week);
      };
      count(seed + '/text/' + text, exact);
      count(seed + '/key/' + key, wording);
    }
    return { shown: shown.size, exact: exact.size, wording: wording.size };
  }
  return { first: path(false), more: path(true) };
}

// A business change can preserve the reason code but suppress the reference to the previous win.
export function statesEscapes(code: string, count = 0, held = false) {
  return count > 0 && (code === 'settle_payback' || (code === 'build_turn' && (held || count >= 2)));
}

interface RoadFacts {
  finish: string; attendance: number; capacity: number; highest: boolean; best: boolean;
  less?: boolean; main: boolean; previous: boolean[]; // Did this winner win each meeting in the preceding week?
}
/** A road that drew less than the week before, with as many nights: no biggest crowd to boast of (I516). */
const roadOf = (r: WeekReport) => r.nights.filter(n => n.kind === 'loop');
const fellFrom = (r: WeekReport, last?: WeekReport) => !!last && last.week === r.week - 1 && roadOf(last).length === roadOf(r).length &&
  roadOf(r).reduce((a, n) => a + n.attendance, 0) < roadOf(last).reduce((a, n) => a + n.attendance, 0);
export function roadFact(story: Pick<RoadStory, 'finish' | 'fact'>, x: RoadFacts) {
  const sold = x.attendance === x.capacity && x.capacity > 0, thin = x.attendance * 2 < x.capacity;
  const facts = {
    sold, thin, biggest: x.highest && !x.less && !sold, best: x.best, ordinary: (!x.highest || !!x.less) && !x.best && !sold && !thin,
    revenge: x.previous.length > 0 && x.previous.every(won => !won),
    repeat: x.previous.length > 0 && x.previous.every(Boolean), main: x.main,
  };
  return story.finish === x.finish && facts[story.fact];
}

const situations = ['Belt won', 'Champion beaten for the belt', 'Belt kept', 'Belt vacated', 'Title rematch',
  'First broadcast', 'Renewed', 'Refused', 'Audience at or above bar', 'Audience below bar'] as const;
type Situation = typeof situations[number];
type Candidate = { week: number; kind: Situation; subjects: string[] };
type Check = (source: string, text: string, ok: boolean, why: string) => void;
const keyOf = (m: MatchLine) => pairKey(m.ids![0], m.ids![1]);
const lastBout = (n: NightLine) => n.matches.at(-1)!;
const meetings = (r: WeekReport, pair: string) => r.nights.flatMap(n => n.matches).filter(m => keyOf(m) === pair);
const money = (n: number) => n.toLocaleString('en-US');

// The two front-page slots are assembled in main.ts. Use the real writers and the same ordering here.
function front(seed: number, r: WeekReport, past: WeekReport[], history: RoadEdition[], classic: string,
  cards: WeekCards, name: (id: string) => string, used: Set<string>, check: Check, add: (kind: Kind, text: string) => void) {
  const big = r.nights.find(n => n.kind !== 'loop');
  const advertised = cards.big?.matches.at(-1), actual = big && lastBout(big);
  const changed = advertised && (!actual || keyOf(actual) !== pairKey(...advertised.wrestlers));
  const news = majorNews(r, null) ?? (changed ? advertised.wrestlers.map(name).join('–') + ' off the bill' : null);
  const ed = !big && !news && !r.cancelled.length ? chooseEdition(r.nights, r.week, history, past.at(-1), history, seed, past) : null;
  if (ed) history.push(ed);
  const road = !big && !news && !r.cancelled.length ? loopLead(r.nights, r.week, ed ?? undefined, past) : null;
  let headline = news ?? road?.headline;
  let second = road?.lead;
  if (big && actual) {
    const m = actual;
    second = saturdayLead(m, { town: big.town, day: 'Saturday', ...(big.kind === 'tentpole' ? { classic } : {}), attendance: big.attendance, capacity: big.capacity }, metSoFar(m, [...past, r]));
    if (!headline && m.winner) {
      const prior = past.flatMap(x => meetings(x, keyOf(m)).slice(-1));
      const loser = m.winner === m.a ? m.b : m.a;
      const lead = paperLead({ key: [r.week, big.day, m.id ?? m.slot].join('/'), winner: m.winner,
        loser, finish: m.finish, blowoff: m.blowoff, upset: !!m.upset }, prior);
      headline = lead.headline;
      used.add('Saturday/' + lead.kind);
      const escapes = prior.slice(-2);
      check('media/index', headline, (headline.includes(m.winner) || headline.includes(loser)) &&
        (!['settled', 'caught'].includes(lead.kind) || m.blowoff) &&
        (lead.kind !== 'escape' || escapes.length === 2 && escapes.every(x => x.winner === m.winner && ['dq', 'dirty'].includes(x.finish))) &&
        (lead.kind !== 'upset' || !!m.upset && !prior.some(x => x.winner === m.winner)), 'Saturday history');
    }
    headline ??= m.finish === 'draw' && !m.broken ? m.minutes + '-minute draw at ' + big.town : 'No decision at ' + big.town;
    check('official', second, second.includes(m.a) && second.includes(m.b) && second.includes(m.minutes + ' minute') &&
      (m.finish !== 'dq' || second.includes('disqualification')) && (m.finish !== 'dirty' || second.includes(' stole one from ')) &&
      (!m.winner || m.finish === 'dirty' || second.includes(m.winner + ' beat ')) && (big.attendance === big.capacity ?
      second.includes('seats sold') : second.includes(money(big.attendance))), 'Saturday winner or house');
  }
  if (!headline) {
    const wins = new Map<string, number>();
    for (const n of r.nights) { const w = lastBout(n).winner; if (w) wins.set(w, (wins.get(w) ?? 0) + 1); }
    const [first, next] = [...wins].sort((a, b) => b[1] - a[1]);
    headline = first && first[1] !== next?.[1] ? first[0] + ' tops the loop' : 'Wrestling on the loop';
  }
  if (!second) {
    const most = [...r.nights].sort((a, b) => b.attendance - a.attendance)[0];
    second = most ? most.town + ' drew ' + money(most.attendance) + ' on ' +
      dayName(nightDate(r.week, most.day as Weekday)) + '.' : 'No matches this week.';
  }
  if (r.nights.some(n => n.matches.some(m => m.broken))) second += " A finish broke down: it's on your desk.";
  add('Lead', headline);
  if (big) {
    const read = mentions(onBill(big));
    read(headline);
    second = read(second);
  }
  add('Second', second);
  if (road && ed) {
    const n = r.nights.find(y => y.town === ed.town)!, m = lastBout(n);
    const prev = past.length ? meetings(past.at(-1)!, keyOf(m)) : [];
    const story = ed.form.startsWith('story/') ? STORIES[Number(ed.form.split('/')[1]) - 1] : undefined;
    const best = m.critic !== null && r.nights.every(y => n === y || (lastBout(y).critic ?? Infinity) < m.critic!);
    const highest = r.nights.every(y => n === y || y.attendance < n.attendance);
    add('Road', road.headline + ' — ' + road.lead);
    check('courier', road.lead, !/\{\w+\}/.test(road.lead) && r.nights.every(y => lastBout(y).winnerId === m.winnerId &&
      lastBout(y).finish === m.finish && keyOf(lastBout(y)) === keyOf(m)), 'loop winner, finish, pair or unfilled field');
    if (story) {
      const read = mentions(onBill(n));
      read(road.headline);
      const winner = m.winner && read(m.winner);
      check('road-stories', road.lead, roadFact(story, {
        highest, best, less: fellFrom(r, past.at(-1)), attendance: n.attendance, capacity: n.capacity, finish: m.finish, main: prev.some(y => y.slot === 'main'),
        previous: prev.map(y => y.winnerId === m.winnerId && y.winner === m.winner),
      }) && (!['repeat', 'revenge'].includes(story.fact) || prev.every(y => y.winnerId && !y.broken)) &&
        (!story.lead.includes('{Crowd}') || road.lead.includes(money(n.attendance))) &&
        (!story.lead.includes('{Winner}') || !!winner && road.lead.toLowerCase().includes(winner.toLowerCase())) &&
        (!story.lead.includes('{Hall}') || road.lead.includes(venueOf(n.townId!, n.town).name)), 'column claim or fill');
    }
  }
  for (const item of r.items.filter(x => x.channel === 'sports_page').slice(0, 4)) add('Clipping', item.headline + ' — ' + item.body);
}

const constants = loadPinnedConstants();
function season(seed: number) {
  let { world } = PROMOTION.start(seed, constants, undefined, {
    ...NEW_GAME, career: ['championships'], economy: { version: 2 }, tvOffers: true,
    style: { featureStyle: 'balanced', rosterStyle: 'mixed' }, premises: true, presence: true,
    townMemory: true, styleFit: true, settledMemory: true, moves: true,
  });
  const used = new Set<string>();
  const rows: Reading[] = [], issues: Issue[] = [], candidates: Candidate[] = [], history: RoadEdition[] = [];
  const checks: Record<string, number> = {}, past: WeekReport[] = [], streak = new Map<string, number>();
  const visits = new Map<string, NightLine[]>(), titlePairs = new Set<string>();
  let firstAir = true;
  for (let week = 1; week <= 52; week++) {
    const say: { kind: Kind; text: string; more: boolean; call: boolean }[] = [];
    const check: Check = (source, text, ok, why) => {
      checks[source] = (checks[source] ?? 0) + 1;
      if (!ok) issues.push({ seed, week, source, why, text });
    };
    const add = (kind: Kind, text: string, more = kind === 'Clipping', call = false) => {
      if (text) say.push({ kind, text, more, call });
    };
    const propose = (kind: Situation, subjects: string[]) => candidates.push({ week, kind, subjects });
    const name = (id: string) => nameIn(world, id);
    const pro = (id: string) => pronounsOf(world.characters[id]);
    const count = (id: string) => visits.get(id)?.length ?? 0;
    let approved!: WeekCards;
    const hooks: SimHooks = {
      ...ai,
      ownerDecisions(input) {
        return { ...ai.ownerDecisions(input),
          ...(week === 1 ? { commission: { name: 'Territory Championship', crowning: earliestCrowning(week) } } : {}),
          ...(world.tv?.status === 'offered' ? { television: 'accept' as const } : {}) };
      },
      bookCards(input) {
        const { view, calendar } = input;
        approved = ai.bookCards(input);
        const voice = [world.identity.seed, calendar.week] as const;
        for (const card of [approved.loop, approved.big]) {
          if (!card) continue;
          const names = card.matches.flatMap(m => m.wrestlers.map(name));
          for (const [index, match] of card.matches.entries()) {
            const [a, b] = match.wrestlers, key = pairKey(a, b), pair = view.pairs.get(key);
            const program = !!pair?.program || !!card.segments?.some(s => s.targetId && pairKey(s.wrestlerId, s.targetId) === key);
            const choices = boutIdeas(view, a, b, { label: positionLabel(index, card.matches.length),
              kind: card.kind, program, blowoff: !!match.blowoff }, constants);
            // Default call, before opening the full builder. Keep it out of the Q67 opportunity totals.
            if (card === (approved.big ?? approved.loop) && index === card.matches.length - 1) {
              const mark = bookersMarks(0, [a, b], match, null);
              const prem = world.premises && premiseFor(view, approved, a, b);
              const segment = !!card.segments?.some(x => x.targetId && pairKey(x.wrestlerId, x.targetId) === key);
              const fit = prem && mark.winner && mark.finish && optionMark(prem.premise, mark.winner, mark.finish, !!match.blowoff, segment);
              const advice = markedAdvice(mark, choices, name, pro, 'standard', false,
                fit === 'stall' || fit === 'nopayoff' ? fit : undefined, ...voice, names);
              add('Reason', advice.reason, false, true);
            }
            for (const idea of choices) {
              const { why, finish } = idea;
              const { line, reason: text } = printedIdea(idea, names, name, pro, ...voice);
              add('Idea', line, true);
              check('ideas', line, match.wrestlers.includes(idea.winner) && why.winner === idea.winner &&
                idea.winner !== why.loser && match.wrestlers.includes(why.loser) && line.includes(name(idea.winner)) &&
                line.toLowerCase().includes(finish), 'idea participants or finish');
              if (!text) continue;
              add('Reason', text, true);
              used.add('Reason/' + why.code);
              if (why.manager || why.business) {
                // This wording talks only about the new decision, even when the original job changed.
                const who = name(why.winner);
                const read = mentions(names);
                read(line);
                check('terms', text, text.toLowerCase().includes(read(who).toLowerCase()) && text.includes(finish === 'dq' ? 'DQ' : finish),
                  'changed booking names the wrong winner or finish');
                continue;
              }
              const previous = past.length ? meetings(past.at(-1)!, key).at(-1) : undefined;
              const recent = pair?.recent?.filter(x => x.week >= (pair.program?.startWeek ?? -Infinity));
              const last = recent?.at(-1);
              const record = (x?: MatchLine) => x ? (x.winner ?? 'no winner') + ' (' + x.finish + ')' : 'no meeting';
              if (why.code === 'over_again' || why.code === 'over_rematch') {
                const expected = why.code === 'over_again' ? why.winner : why.loser;
                check('ideas', text, previous?.winnerId === expected, 'last week · ' + record(previous));
              }
              if (why.code === 'build_steal' || why.code === 'build_momentum') {
                const old = last && past.find(x => x.week === last.week);
                const real = old && meetings(old, key).at(-1);
                check('ideas', text, !!real && (why.code === 'build_steal'
                  ? real.winnerId === why.loser && real.finish === 'clean' : real.winnerId === why.winner), 'last result · ' + record(real));
              }
              if (statesEscapes(why.code, why.escapes, why.hold)) {
                const n = why.escapes!;
                const prior = past.filter(x => x.week >= (pair?.program?.startWeek ?? 0)).flatMap(x => meetings(x, key).slice(-1)).slice(-n);
                check('ideas', text, prior.length === n && prior.every(x => x.winnerId === why.loser && ['dq', 'dirty'].includes(x.finish)), 'escape count · ' + prior.map(record).join(', '));
              }
              if (why.code === 'over_protected') {
                const star = view.roster.find(x => x.id === why.winner)!.starPower;
                check('ideas', text, view.roster.filter(x => x.starPower > star).length < 3, 'outside top three');
              }
            }
          }
        }
        const heard = new Set<string>();
        const fullHouse = thisWeek(full, ...voice).replace(/\bT\b/g, '{town}');
        const groups = new Map<string, { line: string; towns: string[]; more: boolean }>();
        for (const night of weekNights(calendar)) {
          const t = townAtIndex(world, night.townIndex), card = night.card === 'loop' ? approved.loop : approved.big;
          if (!t || !card || heard.has(t.id) || !crowdHeard('standard', count(t.id), !!world.townRules)) continue;
          const last = visits.get(t.id)?.at(-1), prior = visits.get(t.id)?.at(-2);
          const note = crowdSay('{town}', t.smart, card.matches.map(x => x.finish).filter(x => x !== 'clean'),
            ...voice, last, prior);
          if (!note) continue;
          heard.add(t.id);
          const more = card !== (approved.big ?? approved.loop);
          const key = card.kind + '/' + note;
          const group = groups.get(key) ?? { line: note, towns: [] as string[], more };
          group.towns.push(t.name);
          groups.set(key, group);
          const sold = !!last && last.capacity > 0 && last.attendance >= last.capacity;
          const down = !!last && !!prior && last.attendance < prior.attendance;
          check('styles', note.replace('{town}', t.name), (fullHouse === note) === sold &&
            (!note.includes('had enough') || down && !sold),
            'prior ' + prior?.attendance + ', last ' + last?.attendance + '/' + last?.capacity);
        }
        for (const { line, towns, more } of groups.values()) {
          add('Town', line.replace('{town}', () => listNames(towns)), more);
        }
        return approved;
      },
    };
    const result = tick(world, { constants, hooks });
    const r = weekReport(world, result);
    if (r.week !== week || !approved || !result.world.career?.market) throw Error('Wrong career ' + seed + '/' + week);
    const after = result.world;
    const bill = (id: string) => nameIn(after, id);
    const events = result.events;
    const changes = events.filter(x => x.type === 'title_change' || x.type === 'title_vacated');
    if (r.champ) {
      const last = changes.at(-1);
      check('courier', majorNews(r, null)!, r.champ.kind === 'vacant' ? last?.type === 'title_vacated' :
        last?.type === 'title_change' && r.champ.name === bill(String(last.payload.to)), 'champion or vacancy');
    }
    for (const n of r.nights) {
      const night = result.summary.nights.find(x => x.day === n.day);
      const show = events.find(x => x.type === 'show' && x.day === n.day);
      check('report', n.town, !!night && night.attendance === n.attendance && night.townId === n.townId &&
        Number(show?.payload.capacity) === n.capacity && world.towns.some(t => t.id === n.townId && t.name === n.town), 'location, attendance or capacity');
      const log = visits.get(n.townId!) ?? [];
      log.push(n);
      visits.set(n.townId!, log);
      for (const m of n.matches) {
        const event = events.find(e => e.day === n.day && e.type === 'match_result' && e.payload.matchId === m.id);
        check('report', n.town + ' ' + m.a + ' / ' + m.b, !!event && event.payload.finish === m.finish &&
          (event.payload.winnerId ?? null) === (m.winnerId ?? null) && event.payload.minutes === m.minutes &&
          m.a === bill(event.participants[0]!) && m.b === bill(event.participants[1]!) &&
          m.winner === (m.winnerId ? bill(m.winnerId) : null), 'result, finish, time or billing');
        if (m.belt) {
          if (m.belt.from !== m.belt.to) {
            propose('Belt won', [m.belt.to!]);
            if (m.belt.from) propose('Champion beaten for the belt', [m.belt.from]);
          } else propose('Belt kept', [m.belt.from!]);
          if (titlePairs.has(keyOf(m))) propose('Title rematch', m.ids!);
          titlePairs.add(keyOf(m));
        }
        for (const id of m.ids!) {
          const sign = !m.winnerId ? 0 : m.winnerId === id ? 1 : -1;
          const old = streak.get(id) ?? 0;
          streak.set(id, old * sign > 0 ? old + sign : sign);
        }
        for (const item of r.crowd?.filter(x => x.day === n.day && x.matchId === m.id) ?? []) {
          const rx = result.summary.reactions?.find(x => x.day === item.day && x.matchId === item.matchId &&
            x.swing && (item.line.startsWith(x.swing.line) || / after their bout beat /.test(item.line) && x.tail === 'hot' && x.swing.reason === 'classic'));
          const run = /(\d+) straight (wins|losses)/.exec(item.line);
          const extra = item.line.split(' So did ')[1];
          const also = !extra || r.nights.filter(y => extra.includes(y.town)).every(y =>
            result.summary.reactions?.some(x => x.day === y.day && x.id === rx?.id && x.tail === rx?.tail && x.swing?.reason === rx?.swing?.reason));
          check('crowd', item.line, !!rx && m.ids!.includes(rx.id) && m.ids!.includes(rx.opponent) && also &&
            (!rx.tail || item.line.includes(n.town)) && (!run || streak.get(rx.id) === Number(run[1]) * (run[2] === 'wins' ? 1 : -1)) &&
            (rx.swing?.reason !== 'upset' || m.winnerId === rx.id && item.line.includes(bill(rx.opponent))), 'crowd attribution, result or run');
          if (item.line.startsWith('Nobody can say why')) continue;
          const read = mentions(onBill(n));
          read(m.winner ? m.winner + ' over ' + (m.winner === m.a ? m.b : m.a) : m.a + ' vs ' + m.b);
          add('Ringside', read(item.line));
          if (rx?.swing) used.add('Ringside/' + rx.swing.reason);
        }
      }
    }
    if (changes.some(x => x.type === 'title_vacated')) propose('Belt vacated', []);
    const ep = r.tv?.episode, review = r.tv?.review;
    if (ep) {
      if (firstAir) propose('First broadcast', [ep.town]);
      firstAir = false;
      propose(ep.audience >= RENEW_BAR ? 'Audience at or above bar' : 'Audience below bar', [ep.town]);
    }
    if (review?.kind === 'renewal') propose(review.ok ? 'Renewed' : 'Refused', []);
    // The paper takes the first four sports items. Check the story against events, not its template inputs.
    for (const clip of r.items.filter(x => x.channel === 'sports_page').slice(0, 4)) {
      const text = clip.headline + ' — ' + clip.body;
      const mail = after.inbox.find(x => x.id === clip.id);
      if (clip.id?.startsWith('premise-')) {
        const key = pairKey(clip.subjects![0]!, clip.subjects![1]!);
        const bouts = meetings(r, key);
        const heat = events.find(e => e.type === 'heat' && e.participants.length === 2 &&
          pairKey(e.participants[0]!, e.participants[1]!) === key);
        const clean = /clean/.test(clip.body), won = clean || / beats /.test(clip.headline);
        check('premise', text, !!heat && (!won || bouts.some(m => m.winner && clip.headline.startsWith(m.winner) &&
          (!clean || m.finish === 'clean' && m.blowoff))) &&
          (!clip.body.includes('feud is over') || bouts.some(m => m.blowoff)), 'premise winner or finish');
      } else if (clip.id?.startsWith('market-')) {
        check('report', text, events.some(e => e.type === 'market_stretch'), 'market shift');
      } else {
        const n = r.nights.find(x => x.day === mail?.occurredDay && 'press:' + x.townId === mail?.sender);
        const ok = mail?.claim === 'title_vacated' ? changes.some(e => e.type === 'title_vacated') :
          !!n && text.includes(venueOf(n.townId!, n.town).name) && n.matches.some(m =>
            mail?.claim === 'title_change' ? m.belt && m.belt.from !== m.belt.to && m.belt.holder &&
              clip.headline.startsWith(m.belt.holder.toUpperCase()) && (!m.belt.from || clip.body.includes(bill(m.belt.from))) :
              clip.body.includes(m.a) && clip.body.includes(m.b) && (m.winner ? clip.body.startsWith(m.winner + ' won') :
                m.finish === 'no_contest' && clip.body.includes('without a decision')) && clip.body.includes(m.minutes + ' minutes'));
        check('media/index', text, ok, 'clipping · ' + mail?.claim + ' · ' + mail?.sender + ' · ' + mail?.occurredDay);
      }
    }
    front(world.identity.seed, r, past, history, promotionProfile(after.promotion).tentpoleName, approved, name, used, check, add);
    const names = [...new Set([...r.nights.flatMap(n => n.matches.flatMap(m => [m.a, m.b])),
      ...world.promotion!.roster.map(name), ...after.promotion!.roster.map(bill)])];
    const normalize = dictionary(names.flatMap(x => [x, x.split(' ').at(-1)!]), [
      ...world.towns.flatMap(t => [t.name, venueOf(t.id, t.name).name]), promotionProfile(after.promotion).tentpoleName,
    ]);
    for (const line of say) rows.push({ seed, week, ...line, key: normalize(line.text) });
    past.push(r);
    world = after;
  }
  return { seed, rows, issues, candidates, checks, used: [...used], columns: history.filter(x => x.form.startsWith('story/')).map(x => x.form) };
}

type Season = ReturnType<typeof season>;
/** Compare these pitches against each other. One pitch per issue, rest the subject for three weeks and the kind for six. */
function schedule(results: Season[]) {
  const counts = new Map(situations.map(kind => [kind, results.reduce((n, r) =>
    n + new Set(r.candidates.filter(x => x.kind === kind).map(x => x.week)).size, 0)]));
  const byYear = results.map(r => {
    const chosen: Candidate[] = [];
    for (let week = 1; week <= 52; week++) {
      const available = r.candidates.filter(x => x.week === week && !chosen.some(y =>
        (week - y.week <= 6 && y.kind === x.kind) ||
        (week - y.week <= 3 && x.subjects.some(id => y.subjects.includes(id)))));
      const pick = available.sort((a, b) => counts.get(a.kind)! - counts.get(b.kind)! ||
        situations.indexOf(a.kind) - situations.indexOf(b.kind))[0];
      if (pick) chosen.push(pick);
    }
    return chosen;
  });
  return situations.map(kind => {
    const totals = byYear.map(year => year.filter(x => x.kind === kind).length);
    return { kind, weeks: counts.get(kind), leads: totals.reduce((a, b) => a + b, 0) / totals.length, max: Math.max(...totals) };
  });
}

const file = fileURLToPath(import.meta.url);
async function run() {
  const start = Date.now();
  const seeds = Array.from({ length: 40 }, (_, i) => i + 1);
  const results: Season[] = [];
  const workers = Math.min(4, availableParallelism());
  await Promise.all(Array.from({ length: workers }, (_, i) => new Promise<void>((resolve, reject) => {
    const ids = seeds.filter(n => (n - 1) % workers === i);
    const child = fork(file, ids.map(String), { serialization: 'advanced' });
    child.on('message', (r: Season) => {
      results.push(r);
      if (results.length % 10 === 0) console.error(results.length + ' seasons checked');
    });
    child.on('error', reject);
    child.on('exit', code => code === 0 ? resolve() : reject(Error('Worker failed for seeds ' + ids.join(', '))));
  })));
  results.sort((a, b) => a.seed - b.seed);
  if (results.length !== seeds.length || results.some((r, i) => r.seed !== seeds[i] ||
    r.rows.filter(x => x.kind === 'Lead').length !== 52)) throw Error('Incomplete seasons');
  const rows = results.flatMap(x => x.rows), columns = results.flatMap(r => r.columns);
  const checks: Record<string, number> = {};
  for (const r of results) for (const [k, n] of Object.entries(r.checks)) checks[k] = (checks[k] ?? 0) + n;
  const stats = Object.fromEntries(kinds.map(k => [k, compare(rows.filter(x => x.kind === k && !x.call), results.length)]));
  const readers = Object.fromEntries(kinds.map(k => [k, readerWeeks(rows.filter(x => x.kind === k))]));
  const repeats = Object.entries(stats).flatMap(([kind, s]) => s.recent.map(r => ({ kind, ...r })))
    .sort((a, b) => b.eight - a.eight).slice(0, 5);
  const reach = { families: [...new Set(results.flatMap(r => r.used))].sort(), authored: STORIES.length, used: new Set(columns).size, printed: columns.length,
    returns: results.reduce((n, r) => n + r.columns.length - new Set(r.columns).size, 0) };
  console.log(JSON.stringify({ seconds: (Date.now() - start) / 1000, workers, stats, readers, repeats, reach, checks,
    issues: results.flatMap(r => r.issues), situations: schedule(results) }, null, 2));
}
if (process.argv[1] === file) {
  if (process.send) for (const id of process.argv.slice(2)) process.send(season(Number(id)));
  else void run();
}
