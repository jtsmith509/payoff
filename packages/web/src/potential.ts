/**
 * Potential and progress (D137): how good a wrestler can become, as the office estimates it, and how close he is.
 * Pure: no DOM or storage, and it draws nothing from the simulation's streams, so runs are unchanged.
 *
 * His true peak is his headline score (O30's mean of Ring, Talk and Look, with his better side, as D137 says) taken at
 * each grade's hidden ceiling. The office never sees it: it sees the peak plus an error that is persistent for him (a hash
 * of the run's seed and his ID, as the critic's error is) and shrinks as more of his work is seen and with the booker's
 * Talent Evaluation. Progress sets that read against his current headline as the office shows it (the same estimates as
 * the Ring, Talk, Look and side columns beside it; Codex R11), never his true current score. So the read moves only when
 * it sharpens or when the truth changes (age lowers his Ring ceiling from 32), never because a guess proved right.
 */
import { BAND_EDGES, bandIndex, letterBand, pronouns, type Division, type WrestlerState } from '@payoff/engine';

export interface PotentialInput {
  seed: number;
  id: string;
  truth: Pick<WrestlerState, 'grades' | 'careerMatches'>;
  /** His current headline as the office shows it (`estimatedHeadline`), on the same 0–100 scale. */
  current: number;
  /** His matches on this promotion's cards so far (the run's own results). */
  own: number;
  /** Work Ethic (0–100), age in years, and the booker's Talent Evaluation (0–100). */
  workEthic: number;
  age: number;
  skill: number;
}

/** Expected development from here (spec §6.1's drivers), not a verdict on the man (Codex R11). */
export type Pace = 'should improve quickly' | 'should improve steadily' | 'little development ahead';
/** Progress in words. From 32, "near his peak" when the read and his current headline overlap; "past his peak" only when he's clearly above it. */
export type ProgressWord = 'raw' | 'developing' | 'nearly there' | 'at his peak' | 'near his peak' | 'past his peak';

export interface Potential {
  /** The likeliest estimated peak, and an 80% range around it, on the 0–100 card-rank scale. */
  peak: number;
  low: number;
  high: number;
  /** Progress, 0–100: the current headline as a share of the estimated peak (capped at 100), and its range. */
  progress: number;
  progressLow: number;
  progressHigh: number;
  /** He's 32 or older and above even the top of the office's range for his peak: clearly past it. */
  past: boolean;
  /** He's 32 or older and within the office's range for his peak: it thinks he's near it, as his Ring ceiling falls. */
  near: boolean;
  word: ProgressWord;
  pace: Pace;
}

/** The true peak: the headline at each grade's ceiling, with his better side (D137). */
export const truePeak = (w: Pick<WrestlerState, 'grades'>): number => {
  const g = w.grades;
  return (g.physicality.ceiling + g.persona.ceiling + g.storytelling.ceiling + Math.max(g.face.ceiling, g.heel.ceiling)) / 4;
};

/** A headline from grade estimates as the office shows them: Ring, Talk and Look, with the better side when it has a read of either. */
export function estimatedHeadline(est: { physicality: number; storytelling: number; persona: number }, sides?: { face?: number; heel?: number } | null): number {
  const side = Math.max(sides?.face ?? -1, sides?.heel ?? -1);
  return side >= 0 ? (est.physicality + est.storytelling + est.persona + side) / 4 : (est.physicality + est.storytelling + est.persona) / 3;
}

/** A standard normal for (seed, key), the same every time (the critic's recipe, report.ts). */
function persistentNormal(seed: number, key: string): number {
  let x = (2166136261 ^ seed) >>> 0;
  for (const ch of key) { x ^= ch.charCodeAt(0); x = Math.imul(x, 16777619) >>> 0; }
  const u1 = (x + 1) / 4294967297;
  x = Math.imul(x ^ (x >>> 15), 2246822507) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 3266489909) >>> 0;
  const u2 = ((x ^ (x >>> 16)) >>> 0) / 4294967296;
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

/**
 * Matches the office has to go on: his own on its cards, plus what it hears of the rest of his career, worth at most 50
 * of its own (an eighth of up to 400), so a stranger's read starts wide however long he's worked elsewhere.
 */
export const matchesSeen = (own: number, careerMatches: number): number =>
  Math.max(0, own) + Math.min(400, Math.max(0, careerMatches - own)) / 8;

/** The read's spread (one standard deviation, in grade points): wide on a stranger, narrowing as he's seen. */
export const potentialSigma = (seen: number, skill: number): number =>
  (10 * (1.15 - Math.min(100, Math.max(0, skill)) / 100)) / Math.sqrt(1 + Math.max(0, seen) / 25);

/** How fast he develops (spec §6.1's drivers): Work Ethic, youth, and the experience still ahead of him. */
export function paceOf(workEthic: number, age: number, careerMatches: number): Pace {
  const youth = age < 26 ? 1.2 : age < 30 ? 1 : age < 32 ? 0.8 : 0.5;
  const fresh = careerMatches < 300 ? 1.2 : careerMatches < 1000 ? 1 : 0.8;
  const score = (Math.min(100, Math.max(0, workEthic)) / 100) * youth * fresh;
  return score >= 0.45 ? 'should improve quickly' : score >= 0.22 ? 'should improve steadily' : 'little development ahead';
}

const Z80 = 1.2816;
const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));
const pct = (current: number, peak: number) => clamp((100 * current) / Math.max(1e-9, peak), 0, 100);

/** Progress in words, as Hard shows it. */
export const progressWord = (progress: number): Exclude<ProgressWord, 'past his peak' | 'near his peak'> =>
  progress >= 97 ? 'at his peak' : progress >= 85 ? 'nearly there' : progress >= 65 ? 'developing' : 'raw';

export function potentialOf(p: PotentialInput): Potential {
  const current = clamp(p.current, 0, 100);
  const sigma = potentialSigma(matchesSeen(p.own, p.truth.careerMatches), p.skill);
  const e = persistentNormal(p.seed, `potential/${p.id}`);
  // The office never reads a peak below the headline it shows for him now, unless age has him declining.
  const floor = p.age >= 32 ? 0 : current;
  const peak = clamp(Math.max(floor, truePeak(p.truth) + e * sigma), 0, 100);
  const low = clamp(Math.max(floor, peak - Z80 * sigma), 0, 100), high = clamp(peak + Z80 * sigma, 0, 100);
  const progress = pct(current, peak);
  // From 32 the Ring ceiling falls, which doesn't make the whole man past it (Codex R11): "past" needs him above the
  // top of the range; inside the range the office only thinks he's near his peak.
  const past = p.age >= 32 && current > high;
  const near = p.age >= 32 && !past && current >= low;
  const word: ProgressWord = past ? 'past his peak' : near ? 'near his peak' : progressWord(progress);
  return { peak, low, high, progress, progressLow: pct(current, high), progressHigh: pct(current, low), past, near, word, pace: paceOf(p.workEthic, p.age, p.truth.careerMatches) };
}

/** The whole scores a letter covers, "74–79" (the top runs to 100), which Jobber shows beside it in place of the raw score (I471). */
export function letterScores(v: number): string {
  const k = bandIndex(v), to = BAND_EDGES[k + 1], up = (x: number) => Math.ceil(x - 1e-9);
  return `${up(BAND_EDGES[k]!)}–${to === undefined ? 100 : up(to) - 1}`;
}

export type Level = 'easy' | 'standard' | 'hard';

/**
 * What the page shows for potential and progress at a difficulty (D137). The words read "her peak" for a wrestler of the
 * women's division (backlog 34); `word` itself stays the key the sort reads.
 */
export function potentialText(x: Potential, level: Level, division?: Division): { grade: string; progress: string } {
  const word = x.word.replace(' his ', ` ${pronouns(division).his} `);
  if (level === 'easy') return { grade: letterBand(x.peak), progress: x.past || x.near ? word : String(Math.round(x.progress)) };
  if (level === 'hard') return { grade: letterBand(x.peak), progress: word };
  const lo = letterBand(x.low), hi = letterBand(x.high);
  const a = Math.round(x.progressLow), b = Math.round(x.progressHigh);
  return { grade: lo === hi ? lo : `${lo} to ${hi}`, progress: x.past || x.near ? word : a === b ? String(a) : `${a}–${b}` };
}

/** The Talent File gives the same read as the table. Keep progress in detail and label its 0–100 scale. */
export function filePotential(p: Potential, level: Level, division?: Division): { line: string; detail: string } {
  const { grade, progress } = potentialText(p, level, division);
  const cap = (s: string) => s[0]!.toUpperCase() + s.slice(1);
  const outlook = p.pace === 'little development ahead' ? 'Little room to improve' : cap(p.pace);
  return {
    line: `Potential ${grade.replaceAll('-', '−')} · ${outlook}.`,
    detail: /^\d/.test(progress) ? `Progress ${progress} of 100.` : `Progress · ${cap(progress)}.`,
  };
}

/** A sort key that follows what's shown: Hard sorts by the letter band only, so a tie inside a band leaks nothing. */
export function potentialSortKey(x: Potential, level: Level, which: 'grade' | 'progress'): number {
  if (which === 'grade') return level === 'hard' ? bandRank(letterBand(x.peak)) : x.peak;
  if (level === 'hard') return ['raw', 'developing', 'nearly there', 'at his peak', 'near his peak', 'past his peak'].indexOf(x.word);
  return x.progress;
}
const bandRank = (l: string) => 'FEDCBA'.indexOf(l[0]!) * 3 + (l[1] === '+' ? 1 : l[1] === '-' || l[1] === '−' ? -1 : 0);
