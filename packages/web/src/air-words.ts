/**
 * The words of the broadcast desk (I439): what each offer is for, who does what, what it might do, what moves its
 * chances and why the booker would pick it. The numbers come from the engine; Champion gets none of them.
 */
import { AIR, LETTER_BANDS, RENEW_BAR, type AirFact, type AirMeasure, type AirOffer, type AirOption, type AirReason, type AirResult, type AirWhy, type EpisodeOffer, type FinishType, type Pronouns } from '@payoff/engine';
import type { Difficulty } from './save';
import { starText } from './screens/formatters';

type Name = (id: string) => string;
type Range = readonly [number, number];
/** How the page names people and towns, and what it calls them after that. */
export interface AirSay { readonly nameOf: Name; readonly townName: Name; readonly pro: (id: string) => Pronouns }

/** "+290", "−0.05", "0": the sign is a true minus, and what rounds to nothing has none. */
export const signed = (x: number, digits = 0): string => {
  const n = Math.round(Math.abs(x) * 10 ** digits) / 10 ** digits;
  return n === 0 ? '0' : `${x > 0 ? '+' : '−'}${n.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
};
const both = (names: readonly string[], nameOf: Name): string => names.map(nameOf).join(' and ');
const list = (xs: readonly string[]): string => (xs.length < 3 ? xs.join(' and ') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);

export function offerTitle(o: Pick<AirOffer, 'reason' | 'show' | 'townId'>, townName: Name): string {
  switch (o.reason) {
    case 'audience': return 'Win the audience';
    case 'feud': return 'Heat up a feud';
    case 'star': return 'Make a star';
    case 'show': return o.show!.big ? 'Sell Saturday' : `Sell ${townName(o.show!.townId)}`;
    case 'town': return `Win over ${townName(o.townId!)}`;
  }
}

/** Who's on and what they do. `finish` is the match's own, as it's booked. */
export function doingText(x: Pick<AirOption, 'form' | 'names'>, finish: FinishType | null, nameOf: Name): string {
  const [a, b] = x.names.map(nameOf);
  switch (x.form) {
    case 'match': return `${a} vs ${b}, to a ${finish === 'dq' ? 'disqualification' : finish === 'draw' ? 'draw' : 'finish'}`;
    case 'interview': return `${a} talks`;
    case 'challenge': return `${a} calls out ${b}`;
    case 'brawl': return `${a} and ${b} get into it`;
    case 'faceoff': return `${a} and ${b}, face to face`;
  }
}

const UNIT: Readonly<Record<AirReason, string>> = { audience: 'Audience', feud: 'Feud heat', star: 'Drawing Power', show: 'More who want in', town: 'More each night' };
/** What an offer's own number counts. */
export const unitText = (reason: AirReason): string => UNIT[reason];

/** A measure's range, low to high. `want` and `popularity` are people by now. Nothing on Champion. */
export function rangeText(m: AirMeasure, r: Range, level: Difficulty): string | null {
  if (level === 'hard') return null;
  const tens = m === 'want' && Math.max(Math.abs(r[0]), Math.abs(r[1])) >= 100;
  const say = (x: number) => (m === 'audience' ? String(Math.round(x)) : m === 'heat' ? signed(x, 2) : signed(tens ? Math.round(x / 10) * 10 : x));
  const [low, high] = r.map(say);
  return low === high ? low! : `${low} to ${high}`;
}

const ODDS: readonly (readonly [number, string])[] = [
  [1 / 20, '1 in 20'], [1 / 10, '1 in 10'], [1 / 6, '1 in 6'], [1 / 5, '1 in 5'], [1 / 4, '1 in 4'], [1 / 3, '1 in 3'], [2 / 5, '2 in 5'], [1 / 2, '1 in 2'], [3 / 5, '3 in 5'], [4 / 5, '4 in 5'], [9 / 10, '9 in 10'],
];
const FLOPS: Readonly<Record<AirReason, string>> = { audience: 'it’s a dud', feud: 'it falls flat', star: 'it bombs', show: 'it sells nothing', town: 'it gets booed' };
/** What a flop is, for each reason. */
export const flopWords = (reason: AirReason): string => FLOPS[reason];
/** "1 in 6 it falls flat": the nearest odds anybody would say out loud. */
export const oddsText = (flop: number, reason: AirReason): string => `${ODDS.reduce((a, b) => (Math.abs(b[0] - flop) < Math.abs(a[0] - flop) ? b : a))[1]} ${FLOPS[reason]}`;

/** The booker’s reason, in the booker’s own words. Champion gets the pick alone. */
export function adviceText(why: AirWhy, nameOf: Name, townName: Name, level: Difficulty): string {
  const who = both(why.names, nameOf), at = why.average?.toFixed(1), want = RENEW_BAR.toFixed(1), town = why.townId === undefined ? '' : townName(why.townId);
  if (level === 'hard') return `I’d go with ${who}.`;
  if (why.kind === 'station') return `${at ? `We’re at ${at} and they want ${want}.` : `They’re counting from tonight, and they want ${want}.`} Give them ${who}.`;
  const pick = {
    audience: `Give them ${who}. That’s the one they’ll sit still for.`,
    feud: `Let ${who} have it out on the air. The heat goes on the road with them.`,
    star: `Give ${who} the time. We need another name people will pay to see.`,
    show: `Put ${who} face to face, and let’s sell ${town}.`,
    town: `Put ${who} on. That’s for ${town}.`,
  }[why.kind];
  return at && why.kind !== 'audience' ? `We’re at ${at}, so we can spend one. ${pick}` : pick;
}

/** A match somebody wins outright: a draw has no winner, and a disqualification settles nothing. */
const settled = (f: FinishType | null): boolean => f !== 'dq' && f !== 'draw';

/** What the offer does, in a sentence or two: what it's for, and the catch. */
export function aboutText(o: AirOffer, x: AirOption, i: { finish: FinishType | null; week: number; townName: Name; nameOf: Name }): string {
  switch (o.reason) {
    case 'audience': return settled(i.finish) ? 'The match people pay to see, for free. It cools once they’ve seen who wins.' : `${i.finish === 'dq' ? 'It ends in a disqualification' : 'Nobody wins it'}, so people will still pay to see it settled.`;
    case 'feud': return x.form === 'brawl' ? 'No bell and nobody wins. The heat goes on the road with them.' : 'All talk and no match. The heat goes on the road with them.';
    case 'star': return `If it works, ${i.nameOf(x.names[0]!)} sells more tickets everywhere.`;
    case 'show': return o.show!.week > i.week ? `${o.show!.wanted >= o.show!.seats ? `${o.show!.big ? 'Saturday’s' : 'It’s'} full already, but you can charge more.` : `${NO_PUNCH} they buy a ticket${o.show!.big ? ' for Saturday' : ''}.`} Give them the main event, or you’ve sold it for nothing.` : `${NO_PUNCH} ${i.townName(o.show!.townId)} buys a ticket.`;
    case 'town': return `It’s for the people of ${i.townName(o.townId!)}. The rest of them may nod off.`;
  }
}

/** The road card runs every night, so two who are only talking on the air do wrestle there, once the camera's off. */
const NO_PUNCH = 'The camera’s off before anybody throws a punch. To see that,';

/** Who will hate it, among the towns whose taste the player knows. */
export function hatesText(x: AirOption, townName: Name, known: (townId: string) => boolean): string | null {
  const towns = (x.hates ?? []).filter(known).map(townName);
  return towns.length ? `${list(towns)} will hate it.` : null;
}

/** What Champion can still see: anybody would know these. */
const PLAIN: readonly AirFact[] = ['first', 'sameNames', 'sameReason'];

/** What moves the chances, biggest first. `town` is the town it's for, once its taste is known. */
export function movedText(x: AirOption, nameOf: Name, level: Difficulty, town: string | null, finish: FinishType | null = null): string[] {
  const first = nameOf(x.names[0]!), pair = x.names.length > 1, two = pair && x.form !== 'challenge' && x.form !== 'interview';
  return x.why.filter((w) => (level !== 'hard' || PLAIN.includes(w.fact)) && (w.fact !== 'taste' || town !== null)).flatMap(({ fact, up }): string[] => {
    switch (fact) {
      case 'talk': return [two ? (up ? 'They can both talk.' : 'Neither of them is much of a talker.') : up ? `${first} can talk.` : `${first} isn’t much of a talker.`];
      case 'presence': return [x.form === 'brawl' ? (up ? 'They look good on a small screen.' : 'They look small on a small screen.') : up ? `The camera likes ${first}.` : `The camera isn’t kind to ${first}.`];
      case 'forecast': return [up ? 'It should be a good match.' : 'It won’t be much of a match.'];
      case 'known': return [up ? 'People at home know them.' : 'Not many at home know them yet.'];
      case 'heat': return [up ? 'There’s real heat between them.' : 'There’s no heat between them.'];
      case 'taste': return [up ? `It’s just what ${town} loves.` : `It’s only some of what ${town} loves.`];
      // These only ever go one way.
      case 'first': return up ? [`It’s the first time on television for ${first}, so it could go either way.`] : [];
      case 'noWinner': return up ? [] : [finish === 'dq' ? 'People don’t like to see one end in a disqualification.' : 'Nobody wins, and people like to see somebody win.'];
      case 'sameNames': return up ? [] : [pair ? `${both(x.names, nameOf)} were on last week.` : `${first} was on last week.`];
      case 'sameReason': return up ? [] : ['It’s the same idea as last week.'];
    }
  });
}

/** The least a feud's heat moves on the best night an option has a fair chance of, with nothing holding it down. */
const heatFloor = ({ good, fire }: Readonly<Record<AirResult, number>>): number => (fire >= 0.1 ? AIR.SIZES.heat.fire[0] : good + fire >= 0.1 ? AIR.SIZES.heat.good[0] : 0);
/** A feud with hardly any room left to get hotter, so a good night can't do for it what it does for another. */
export function hotText(o: AirOffer, x: AirOption, level: Difficulty): string | null {
  return o.reason === 'feud' && level !== 'hard' && x.read.range[1] < 0.75 * heatFloor(x.read.chances) ? 'There isn’t much further this one can go.' : null;
}

/** What else it does, in one line. A town's popularity is told by who hates it instead. */
export function alsoText(reason: AirReason, x: AirOption, level: Difficulty): string | null {
  const { heat, power, want, saturday } = x.also, pct = (v: number) => `${signed(v * 100)}%`, both = ([a, b]: readonly [number, number]) => (pct(a) === pct(b) ? pct(a) : `${pct(a)} to ${pct(b)}`);
  if (level === 'hard') return null;
  const parts = [
    heat ? `feud heat ${rangeText('heat', heat, level)}` : null,
    power ? `Drawing Power ${rangeText('power', power, level)}` : null,
    want ? `tickets to see them ${reason === 'feud' ? 'on Saturday' : 'again this week'} ${both(want)}` : null,
    saturday ? `${want ? 'and' : 'tickets to see them'} at the next big Saturday ${both(saturday)}` : null,
  ].filter((p): p is string => p !== null);
  return parts.length ? `Also: ${parts.join(', ')}.` : null;
}

// ---- the live moment -----------------------------------------------------------

/** What the show stops to ask: the button and the line under it, for the bold answer and the safe one. */
export interface MomentWords { readonly head: string; readonly text: string; readonly bold: readonly [string, string]; readonly safe: readonly [string, string] }

/**
 * By the engine's question. {A} is who it's about and {B} the other. A star's two have words of their own for a match,
 * where nobody's holding a microphone.
 */
export const MOMENT_WORDS: Readonly<Record<string, MomentWords & {
  readonly worked: string; readonly missed: string; readonly playedSafe: string;
}>> = {
  'running-long': { head: 'They’re running long', text: 'The match is still going, and the half-hour is up in ninety seconds.',
    bold: ['Stay with it', 'They’ll see how it ends, or the station cuts them off in the middle of it.'], safe: ['Tell them to wrap it up', 'It ends on time. Nobody will call it a classic.'],
    worked: 'You stayed with the match and the folks at home saw the finish.',
    missed: 'You stayed with the match and the station cut away before the finish.',
    playedSafe: 'You called for a quick finish and the folks at home saw it in time.' },
  'crowd-cuts-in': { head: 'The front rows are on their feet', text: 'The camera can’t see the ring. All anybody has at home is hats.',
    bold: ['Send a camera up close', 'The best seat in the house, or a very good look at somebody’s elbow.'], safe: ['Wait for them to sit', 'They’ll miss a minute of it at home. They’ll live.'],
    worked: 'You sent the camera in close and every set had a ringside seat.',
    missed: 'You sent the camera in close and every set got a fine view of an elbow.',
    playedSafe: 'You waited for the crowd to sit and every set showed hats for a minute.' },
  'lost-the-words': { head: '{A} has lost {his} place', text: '{He} has the microphone and nothing to say into it. The announcer is looking at you.',
    bold: ['Give {him} a minute', '{He} finds the words, or everybody hears {him} not find them.'], safe: ['Send {B} out', 'A shove and a stare. It always works, and it’s never special.'],
    worked: 'You gave it a minute and the challenge came through loud and clear.',
    missed: 'You gave it a minute and a minute of silence went out over the air.',
    playedSafe: 'You sent the other wrestler out and a shove and a stare went on the air.' },
  'wont-stop': { head: 'They won’t let go', text: '{A} and {B} were only supposed to get close. Now it’s taking four people to get between them.',
    bold: ['Keep the camera on them', 'They’ll talk about it all week, or it looks like two people fighting over a coat.'], safe: ['Ring the bell until they stop', 'Everybody gets the idea, and you’re off on time.'],
    worked: 'You kept the camera on the fight long enough to show four people trying to stop it.',
    missed: 'You kept the camera on the fight and it looked like a tussle over a coat.',
    playedSafe: 'You rang the bell and the folks at home saw the two pulled apart.' },
  frozen: { head: '{A} has frozen', text: 'Nine seconds of dead air. The crowd’s starting to laugh.',
    bold: ['Stay on {him}', '{He} finds {his} voice, or {he} never lives it down.'], safe: ['Cut to the ring', 'Nobody remembers this by Thursday.'],
    worked: 'You held the shot and the folks at home heard the first words over the laughter.',
    missed: 'You held the shot and all anybody heard was the crowd laughing.',
    playedSafe: 'You cut to the ring and the picture went back to the ropes.' },
  'frozen/match': { head: '{A} has frozen', text: 'The bell’s gone and {he} hasn’t moved. The crowd’s starting to laugh.',
    bold: ['Don’t look away', '{He} wakes up, or {he} never lives it down.'], safe: ['Show the crowd', 'Nobody remembers this by Thursday.'],
    worked: 'You held the shot and the first hold stopped the laughter on the air.',
    missed: 'You held the shot and the folks at home saw a wrestler rooted to the canvas.',
    playedSafe: 'You turned the camera on the crowd and caught the front row laughing.' },
  'ad-libs': { head: '{A} is making it up', text: 'That isn’t a word of what you gave {him}. The announcer has stopped trying to keep up.',
    bold: ['Let {him} run with it', 'They’ll be repeating it on Monday, or you’ll be explaining it.'], safe: ['Wind {him} up', 'A polite good night, and no harm done.'],
    worked: 'You let the talk run and the folks at home got a line worth repeating.',
    missed: 'You let the talk run until it trailed off in midair.',
    playedSafe: 'You gave the sign to wind up and a polite good night went out.' },
  'ad-libs/match': { head: '{A} has found the camera', text: '{He} has stopped to wave at it. Twice.',
    bold: ['Give {him} the close-up', 'They’ll love {him} for it, or they’ll laugh at {him}.'], safe: ['Pull the camera back', 'It’s a match like any other.'],
    worked: 'You gave the wave a close-up and every set got a grin with it.',
    missed: 'You gave the wave a close-up and the laughter came through clear as a bell.',
    playedSafe: 'You pulled the camera back and the match filled the screen again.' },
  'off-script': { head: '{A} has gone off the script', text: '{He}’s telling them what happens {when}, and it isn’t what you agreed.',
    bold: ['Let {him} talk', 'It fills the hall, or it gives away the finish.'], safe: ['Go to the announcer', 'The date, the hall and the prices. It does the job.'],
    worked: 'You let the talk go on and the folks at home heard a fine pitch for the show.',
    missed: 'You let the talk go on and the folks at home heard the finish given away.',
    playedSafe: 'You went to the announcer for the date, the hall and the prices.' },
  'swings-first': { head: '{A} has taken a swing', text: 'It was supposed to be words. The table’s over, and {B} is getting up.',
    bold: ['Let them fight', 'They’ll pay to see the rest, or they’ll figure they just saw it.'], safe: ['Pull them apart', 'They’ll remember the date, if not much else.'],
    worked: 'You let them fight and the folks at home saw just enough to want the rest.',
    missed: 'You let them fight and the folks at home saw the whole show for free.',
    playedSafe: 'You pulled them apart and the date of the match filled the screen.' },
  'station-wants-a-fight': { head: 'The station’s on the telephone', text: 'They say people at home are turning it off. They’d like something else, now.',
    bold: ['Hang up on them', 'This one’s for {town}. They’ll stand up for it, or they’ll boo it.'], safe: ['Do as they say', '{town} gets half of what it came for. So does everybody else.'],
    worked: 'You hung up on the station and the folks at home saw the hall get to its feet.',
    missed: 'You hung up on the station and the boos came over loud and clear.',
    playedSafe: 'You took the station’s advice and the folks at home saw the change of bill.' },
  'hall-drowns-it': { head: 'Nobody can hear the announcer', text: 'The hall is so loud that all anybody gets at home is a roar.',
    bold: ['Let them roar', 'It’s the night {town} talks about, or it’s half an hour of noise.'], safe: ['Ask the hall for quiet', 'You’ll hear every word. Most of them are the prices.'],
    worked: 'You let the crowd roar and every set in town shook with the hall.',
    missed: 'You let the crowd roar and it drowned out the announcement at home.',
    playedSafe: 'You asked for quiet and every price came through loud and clear.' },
};

const momentWords = (id: string, form: AirOption['form']) =>
  (form === 'match' ? MOMENT_WORDS[`${id}/match`] : undefined) ?? MOMENT_WORDS[id];

/** The broadcast has only one roll (I439). A flop is the risk that came off badly, not a second toss. */
export function momentResult(o: EpisodeOffer): string | null {
  if (!o.moment || o.missing) return null;
  const words = momentWords(o.moment.id, o.form);
  if (!words) return null;
  return o.moment.answer === 'safe' ? words.playedSafe : o.result === 'flop' ? words.missed : words.worked;
}

/** The question in full, about these people. */
export function momentText(id: string, o: AirOffer, x: AirOption, i: AirSay): MomentWords {
  const words = momentWords(id, x.form)!, { himself: _, ...p } = i.pro(x.names[0]!);
  const say: Readonly<Record<string, string>> = { ...p, A: i.nameOf(x.names[0]!), B: i.nameOf(x.names.at(-1)!), town: o.townId === undefined ? '' : i.townName(o.townId), when: o.show ? showWhen(o.show, i.townName) : '' };
  const fill = (t: string) => t.replace(/\{(\w+)\}/g, (_m, k: string) => say[k]!);
  return { head: fill(words.head), text: fill(words.text), bold: [fill(words.bold[0]), fill(words.bold[1])], safe: [fill(words.safe[0]), fill(words.safe[1])] };
}
const showWhen = (s: NonNullable<AirOffer['show']>, townName: Name): string => (s.big ? 'Saturday' : `in ${townName(s.townId)}`);
/** "a B", "an A" */
const letter = (g: string): string => `${/^[AF]/.test(g) ? 'an' : 'a'} ${g}`;

/** What there is to go on: how well whoever has the microphone talks, and how the hall is taking it. */
export function leanText(lean: 'bold' | 'safe' | null, x: AirOption, i: AirSay & { talk: (id: string) => string | null }): string {
  const id = x.names[0]!, alone = x.names.length === 1, p = i.pro(id), talk = x.form === 'match' || x.form === 'brawl' ? null : i.talk(id);
  const crowd = lean === 'bold' ? `The crowd is with ${alone ? p.him : 'them'}.` : lean === 'safe' ? 'The crowd’s getting restless.' : 'The crowd hasn’t made up its mind.';
  return `${talk ? `${alone ? p.His : `${i.nameOf(id)}’s`} Talk is ${letter(talk)}. ` : ''}${crowd}`;
}

// ---- what it did ---------------------------------------------------------------

const STAMP: Readonly<Record<AirReason, Readonly<Record<AirResult, string>>>> = {
  audience: { flop: 'A dud', fair: 'They watched', good: 'A big night', fire: 'Everybody watched' },
  feud: { flop: 'Fell flat', fair: 'It landed', good: 'Hit home', fire: 'Caught fire' },
  star: { flop: 'Bombed', fair: 'Held up', good: 'They noticed', fire: 'Broke out' },
  show: { flop: 'No sale', fair: 'Selling', good: 'The phone’s ringing', fire: 'Sold it' },
  town: { flop: 'Booed', fair: 'They liked it', good: 'They stood up', fire: 'They loved it' },
};
/** How it went in a couple of words, as it's stamped on the set. */
export const stampText = (o: Pick<EpisodeOffer, 'reason' | 'result' | 'missing'>): string => (o.missing !== undefined ? 'Never happened' : STAMP[o.reason][o.result]);

const SAID: Readonly<Record<AirReason, Readonly<Record<AirResult, string>>>> = {
  audience: { flop: 'We lost them to the puppet show.', fair: 'They tuned in, and they stayed.', good: 'We had calls asking when they’re on again.', fire: 'Every set in town was on, and the ones in the store window.' },
  feud: { flop: 'Nobody believed it, and neither did our cameraman.', fair: 'They were still on about it at the bus stop.', good: 'People were picking sides before the commercial.', fire: 'We had to take the telephone off the hook.' },
  star: { flop: 'Half the county got up to see about supper.', fair: 'Nobody complained, and nobody called.', good: 'They’d know that face on the street now.', fire: 'We had ninety calls asking who that was.' },
  show: { flop: 'They heard the date and forgot it.', fair: 'They heard the date and wrote it down.', good: 'They’re asking us where to buy a ticket.', fire: 'There’s a line at the box office already.' },
  town: { flop: 'Even {town} sat on its hands.', fair: '{town} liked it. The rest of them were polite.', good: 'You could hear {town} from here.', fire: 'They’ll be telling it in {town} for a month.' },
};

/** What the page knows of somebody on a given day: letters, and whether the one for the camera is still a range. */
export interface AirKnown { readonly talk: string | null; readonly presence: string | null; readonly exact: boolean }
/** What a broadcast taught about somebody on it, in letters. */
export interface AirLearned { readonly id: string; readonly talk?: string; readonly presence?: string }

/** Only what reads differently now, or what was a guess and isn't any more. */
export function learnedOf(id: string, was: AirKnown, now: AirKnown): AirLearned | undefined {
  const talk = was.talk !== null && now.talk !== null && now.talk !== was.talk ? now.talk : undefined;
  const presence = was.presence !== null && now.presence !== null && (now.presence !== was.presence || (now.exact && !was.exact)) ? now.presence : undefined;
  return talk || presence ? { id, ...(talk ? { talk } : {}), ...(presence ? { presence } : {}) } : undefined;
}

/** The station's line: how it went, or who wasn't there, how a match came out, and what anybody learned by it. */
export function lessonLine(o: EpisodeOffer, stars: number | null, learned: AirLearned | undefined, i: AirSay): string {
  if (o.missing !== undefined) return `${i.nameOf(o.missing)} wasn’t there, so we filled the time. We’d rather not do that again.`;
  const said = SAID[o.reason][o.result].replaceAll('{town}', o.townId === undefined ? '' : i.townName(o.townId));
  const match = stars !== null ? ` The match came in at ${starText(stars)}.` : '';
  if (!learned) return said + match;
  const alone = o.names.length === 1, p = i.pro(learned.id), His = alone ? p.His : `${i.nameOf(learned.id)}’s`;
  const [low, high] = (learned.presence ?? '').split('–'), band = (g: string) => (LETTER_BANDS as readonly string[]).indexOf(g), near = low && high && Math.abs(band(low) - band(high)) === 1;
  const camera = !low ? null : !high ? letter(low) : near ? `${letter(low)} or ${letter(high)}` : `somewhere from ${letter(low)} to ${letter(high)}`;
  const reads = [learned.talk ? `${His} Talk is ${letter(learned.talk)}` : null, camera ? `${learned.talk ? p.his : His} TV Presence is ${camera}` : null].filter(Boolean).join(', and ');
  return `${said}${match} Now we know${high && !learned.talk ? ' a little more' : ''}. ${reads}.`;
}

/** A feud broadcast that went well and moved the heat by next to nothing: the feud had no room left. */
export function heldText(o: EpisodeOffer): string | null {
  if (o.reason !== 'feud' || o.did.heat === undefined || (o.result !== 'good' && o.result !== 'fire') || o.did.heat >= AIR.SIZES.heat[o.result][0] / 2) return null;
  return `It ${o.result === 'fire' ? 'caught fire' : 'hit home'}, but that feud was already about as hot as it gets.`;
}

const centsText = (n: number): string => (n < 100 ? `${n}¢` : `$${(n / 100).toFixed(2)}`);
/** What selling a show came to, once it's run; a Saturday still to come; a match that never came off; or what one seen free cost a later Saturday. `week` is the week just played, and `late` a broadcast before it. */
export function ticketText(o: EpisodeOffer, i: Pick<AirSay, 'nameOf' | 'townName'> & { week: number; late?: boolean }): string | null {
  if (!o.show) {
    // The same week's tickets are with the rest of what it did; a later Saturday's have nowhere else to be told.
    const n = i.late ? -(o.tickets?.count ?? 0) : 0;
    return n > 0 ? `People had already seen ${both(o.names, i.nameOf)} for free on television. It cost you ${n.toLocaleString('en-US')} ${n === 1 ? 'ticket' : 'tickets'} on Saturday, about $${Math.round(-o.tickets!.cents / 100).toLocaleString('en-US')}.` : null;
  }
  const { big, townId, week } = o.show, there = `in ${i.townName(townId)}`;
  if (o.lost) return `${both(o.names, i.nameOf)} never met ${big ? 'on Saturday' : there}, so the extra crowd stayed home.`;
  const dearer = o.tickets?.dearer;
  if (dearer) return `It let us charge ${centsText(dearer)} more a seat ${big ? 'on Saturday' : there}, worth $${Math.round(o.tickets!.cents / 100).toLocaleString('en-US')}.`;
  if (o.tickets?.count) {
    const n = Math.abs(o.tickets.count), up = o.tickets.count > 0, count = `${n.toLocaleString('en-US')} ${n === 1 ? 'ticket' : 'tickets'}`;
    return `It ${up ? 'sold' : 'cost you'} ${count} ${big ? 'for Saturday' : there}, ${up ? 'worth' : 'about'} $${Math.round(Math.abs(o.tickets.cents) / 100).toLocaleString('en-US')}.`;
  }
  if (o.missing !== undefined || (o.did.want ?? 0) <= 0) return null;
  if (o.tickets && week <= i.week) return `It sold no extra tickets ${big ? 'for Saturday' : there}. The hall would have filled without it.`;
  return week > i.week ? 'Saturday’s still to come. Give them the match, or it’s sold for nothing.' : null;
}

// ---- what it leaves behind -----------------------------------------------------

/** At a sold Saturday's price: how many more want in than would have, or just that they do. */
export function soldLine(people: number | null): string {
  const n = people === null ? null : people >= 100 ? Math.round(people / 10) * 10 : Math.round(people);
  return `${n === null ? 'More' : n < 10 ? 'A few more' : `About ${n.toLocaleString('en-US')} more`} want in since the broadcast.`;
}
/** Before the card is approved without the match a broadcast sold it on, or with it somewhere under the main event. `dearer`: what the office added to Saturday's price for it, in cents. */
export const promiseText = (pair: readonly string[], nameOf: Name, onCard = false, dearer = 0): string =>
  `You told them ${both(pair, nameOf)} would settle it${onCard ? ' in the main event. Anywhere else' : '. Without that match'}, the extra crowd stays home${dearer > 0 ? `, and Saturday still costs ${centsText(dearer)} more` : ''}.`;

/** For their own page: how somebody caught fire on television, or null for a broadcast that didn't or wasn't about them. */
export function wentText(o: EpisodeOffer, id: string, station: string, nameOf: Name): string | null {
  if (o.result !== 'fire' || !(o.reason === 'star' ? o.names.slice(0, 1) : o.names).includes(id)) return null;
  const other = o.names.find((x) => x !== id), them = other === undefined ? '' : nameOf(other);
  const how = { match: `in a match with ${them}`, interview: 'on the microphone', challenge: id === o.names[0] ? `calling out ${them}` : `called out by ${them}`, brawl: `in a brawl with ${them}`, faceoff: `face to face with ${them}` }[o.form];
  return `${o.reason === 'star' ? 'Broke out' : 'Caught fire'} on ${station}, ${how}.`;
}
