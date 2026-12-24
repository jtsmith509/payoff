/** Story verdicts. The judge decides the result. Reports and the saved rules supply the facts behind it. */
import { goalMoney } from './story-goals';

export const FOLDED = 'The promotion went out of business';
const count = (n: number) => n.toLocaleString('en-US');
const ticketMargin = (house: number, target: number) => house < target
  ? `${count(target - house)} more ticket${target - house === 1 ? '' : 's'} needed`
  : resultMargin(house, target, n => `${count(n)} ticket${n === 1 ? '' : 's'}`);
/** Keep fractional points without floating point noise or a gap that rounds to zero. */
export const points = (n: number) => n > 0 && n < 0.01 ? 'less than 0.01' : String(Number(n.toFixed(2))).replace('-', '−');

export const amount = (cents: number) => goalMoney(Math.abs(cents));
export const moneyResult = goalMoney;

/** Equality reaches a minimum. Opening cash uses cashProgress instead because a gain is required. */
export function resultMargin(actual: number, minimum: number, format: (n: number) => string = amount) {
  if (actual === minimum) return 'Right on target';
  return `${format(Math.abs(actual - minimum))} ${actual < minimum ? 'short' : 'over'}`;
}

export function cashCell(gained: number, met?: boolean): { text: string; tone: 'good' | 'bad' | 'even' } {
  const text = gained === 0 ? 'Broke even' : `${gained > 0 ? '+' : '−'}${amount(gained)}`;
  const tone = met !== undefined ? (met ? 'good' : 'bad') : gained > 0 ? 'good' : gained < 0 ? 'bad' : 'even';
  return { text, tone };
}

export const cashMiss = (gain: number) => gain === 0 ? 'The office broke even.' : gain < 0 ? `The office lost ${amount(gain)}.` : '';

interface Result { won: boolean; folded: boolean }
interface Goal { readonly id: string; readonly met: boolean; readonly detail: string }

/** A change from a reigning champion counts. Older reports lacked belt records, so use the judge's saved grade. */
export function championHeading(x: Result & {
  titled: boolean; crowned: boolean; first?: string; home?: string; goals: readonly Goal[]; gained: number;
  defenseMonth: string; target: number; defense?: { official: number | null };
}): string {
  if (x.folded) return FOLDED;
  if (x.won) return x.first && x.home ? `${x.first} became ${x.home}’s first champion.` : '';
  const missed = (id: string) => x.goals.find(g => g.id === id && !g.met);
  if (missed('crowned')) return !x.titled ? 'The territory never had a champion' : 'The belt never found its champion';
  const defense = missed('defense');
  if (defense) {
    if (!x.defense && /^no champion defended/.test(defense.detail)) return `No title defense in ${x.defenseMonth}.`;
    const grade = x.defense ? x.defense.official : /^unrated/.test(defense.detail) ? null : /^([\d.]+)★/.exec(defense.detail)?.[1];
    if (grade === null) return 'The defense went unrated.';
    if (grade !== undefined && Number(grade) < x.target) return `The defense earned ${grade} star${Number(grade) === 1 ? '' : 's'}. You needed ${x.target}.`;
    return 'The defense fell short.';
  }
  return missed('cash') ? cashMiss(x.gained) : '';
}

/** Null is a missing show. Undefined is a missing record, which doesn't establish a cancellation. */
type Gate = number | null | undefined;

export function tvHeading(x: Result & {
  renewed: boolean; status?: string; house: boolean; cash: boolean; gained: number; gate: Gate; target: number;
}): string {
  if (x.folded) return FOLDED;
  if (x.won) return 'Wrestling stays on Channel 6.';
  if (!x.renewed) {
    if (x.status === 'declined') return 'Channel 6’s offer was declined.';
    if (x.status === 'cancelled') return 'The office took the show off Channel 6.';
    return x.status === 'passed' ? 'Channel 6 passed.' : 'No renewal from Channel 6.';
  }
  if (!x.house) {
    if (x.gate === null) return 'Channel 6 renewed. September’s show didn’t run.';
    return x.gate !== undefined && x.gate < x.target ? `Channel 6 renewed. September’s gate fell ${amount(x.target - x.gate)} short.` : 'Channel 6 renewed. September’s gate missed its target.';
  }
  return !x.cash ? cashMiss(x.gained) : '';
}

export function beltHeading(x: Result & {
  crowned: boolean; name?: string; star: boolean; sp?: number; target: number; gateMet: boolean; gate: Gate; floor: number;
}): string {
  if (x.folded) return FOLDED;
  if (x.won) return x.name && x.gate != null ? `${x.name} holds the belt. May drew ${amount(x.gate)}.` : '';
  if (!x.crowned) return 'The belt is still vacant.';
  if (!x.gateMet) {
    if (x.gate === null) return 'May’s show didn’t run.';
    return x.gate !== undefined && x.gate < x.floor ? `May’s gate fell ${amount(x.floor - x.gate)} short.` : 'May’s gate missed its target.';
  }
  if (!x.star && x.name && x.sp !== undefined && x.sp < x.target) return `${x.name} needed ${points(x.target - x.sp)} more Drawing Power.`;
  return '';
}

interface Local { name: string; gain: number }
interface Headliner extends Local { id: string }

/** Match judgeThreeSaturdays' tie break between two qualifying locals in the return's main event. */
export function tourHeadliner(pair: Headliner[], faced: readonly string[]): Headliner | null {
  return pair.filter(h => faced.includes(h.id)).sort((a, b) => b.gain - a.gain || (a.id < b.id ? -1 : 1))[0] ?? null;
}

interface Tour extends Result {
  money: boolean; star: boolean; town: boolean; visitor?: string; place: string;
  /** A known absence is null. Missing history is undefined. */
  over: number | null | undefined; target: number; visited: boolean | undefined;
  final: { attendance: number; town: string } | null | undefined; local: Local | null | undefined;
  starGain: number; starHouse: number; townHouse: number;
}

export function tourResult(x: Tour) {
  const { final, local, over } = x;
  const house = final?.attendance;
  const heading = x.folded ? FOLDED : !x.won ? 'The tour ended without a win.'
    : x.town && final && x.visitor ? `${final.town} drew ${count(final.attendance)} without ${x.visitor}.`
    : x.star && local && house !== undefined ? `${local.name} headlined for ${count(house)}.`
    : x.money && over != null && over >= x.target ? `The tour beat three sellouts by ${amount(over)}.` : '';
  const missing = 'Record unavailable.';
  const noShow = final === null ? 'The return didn’t run.' : missing;
  const money = over === undefined ? missing : over === null ? 'No tour dates.'
    : `${cashCell(over).text} against three sellouts · ${resultMargin(over, x.target)}`;
  const star = house === undefined ? noShow : local === undefined ? missing : local === null ? 'No headliner faced the visitor.'
    : [`${local.name} · ${local.gain > 0 ? '+' : ''}${points(local.gain)} Drawing Power · ${count(house)} paid`,
      local.gain < x.starGain ? `${points(x.starGain - local.gain)} more Drawing Power needed` : resultMargin(local.gain, x.starGain, n => `${points(n)} Drawing Power`),
      ticketMargin(house, x.starHouse)].join(' · ');
  const town = x.visited === undefined ? missing : !x.visited ? `No tour date in ${x.place}.`
    : !final ? noShow : final.town !== x.place ? `The return was in ${final.town}.`
    : `${count(final.attendance)} in ${x.place} · ${ticketMargin(final.attendance, x.townHouse)}`;
  return { heading, rows: { money, star, town } };
}

export function bidsHeading(x: Result & {
  houseMet: boolean; classicGate: Gate; floor: number; money: boolean; net: number;
  face?: { name: string; towns: number; home: string }; market?: { town: string; attendance: number };
}): string {
  if (x.folded) return FOLDED;
  if (!x.houseMet) {
    if (x.classicGate === null) return 'The Classic didn’t run.';
    return x.classicGate !== undefined && x.classicGate < x.floor ? `The Classic fell ${amount(x.floor - x.classicGate)} short.` : 'The Classic missed its target.';
  }
  if (!x.won) return 'The Classic met its target. You missed all three TV goals.';
  if (x.face) return `${x.face.name} caught on in ${x.face.towns} towns outside ${x.face.home}.`;
  if (x.market) return `${x.market.town} drew ${count(x.market.attendance)}.`;
  return x.money ? `The deal netted ${amount(x.net)} including guarantees.` : '';
}
