/**
 * The ring shot (D200): a close pixel shot of the ring on the big night (viewBox 80×48), the house's front rows behind
 * the ropes and the moment in front of them, drawn from the settled result and nothing else. Each pose is a group the
 * page shows in turn (`rs-pose`, with its start and length as `--a` and `--d`); the last (`rs-final`) is the still, the
 * only one drawn without motion. The crowd's reaction is timed to the moment's impact (`--hit` on the picture): the
 * people who react carry their raised arms in `rs-arms` (both) or `rs-fist` (one) inside a section with its own delay.
 * Illustrative, like the arena inside: the game doesn't track who sat where. The faces, hair, masks and skin come from the
 * same parts as the portraits; the trunks' colour is fixed by the wrestler's ID (a mask's colour for a masked man).
 */
import { AI, crowdPerson, esc, portraitParts, seeded, type PortraitOptions } from './art';

/** How a wrestler looks in the ring: the colours the sprite is drawn in. */
export interface Look { hair: string; face: string; eye: string; mouth: string; skin: string; trunks: string; boots: string }
const TRUNKS = ['#1d1d24', '#8a1f22', '#1f3a6b', '#2f5a3a', '#5b2f7a', '#6b4c35'];
const MUSTACHED = new Set(['mustache', 'handlebar', 'beard', 'goatee']);
/** A wrestler's look in the ring, from his portrait's parts: the same skin, hair, mask and moustache. */
export function lookOf(id: string, o: PortraitOptions = {}): Look {
  const p = portraitParts(id, o);
  const r = seeded(`gear:${id}`);
  const trunks = p.masked ? p.mask : TRUNKS[Math.floor(r() * TRUNKS.length)]!;
  const trim = p.maskTrim !== p.mask ? p.maskTrim : p.mask === '#e8e2d6' ? '#141414' : '#e8e2d6';
  return {
    hair: p.masked ? p.mask : p.hair === 'bald' ? p.skin : p.hairColor,
    face: p.masked ? p.mask : p.skin,
    eye: p.masked ? trim : p.skin,
    mouth: p.masked ? p.mask : MUSTACHED.has(p.facial) ? p.hairColor : p.skin,
    skin: p.skin, trunks, boots: '#17171c',
  };
}
const REF = { shirt: '#ece7dc', tie: '#111114', trousers: '#2b2b33', hair: '#3e2a1e', skin: '#e9bd94', shoes: '#0d0d10' };
const BELT = { strap: '#7a1f24', plate: '#d8b45a', hi: '#f4dc94', glint: '#fffbe8' };

// ---- sprites: text grids, one letter a colour, '.' clear ------------------------------------------------------------

/** A grid as runs of rects at (ox, oy). */
function draw(rows: readonly string[], ox: number, oy: number, pal: Readonly<Record<string, string>>): string {
  let s = '';
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length;) {
      const c = row[x]!, fill = pal[c];
      if (!fill) { x++; continue; }
      let e = x;
      while (e < row.length && row[e] === c) e++;
      s += `<rect x="${ox + x}" y="${oy + y}" width="${e - x}" height="1" fill="${fill}"/>`;
      x = e;
    }
  });
  return s;
}
/** A copy of a grid with cells set: [col, row, letter]. */
function put(rows: readonly string[], cells: ReadonlyArray<readonly [number, number, string]>): string[] {
  const g = rows.map((r) => r.split(''));
  for (const [c, r, ch] of cells) if (g[r] && c >= 0 && c < g[r]!.length) g[r]![c] = ch;
  return g.map((r) => r.join(''));
}
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, k) => a + k);

/**
 * A man standing, 11 wide and 21 tall: four rows of headroom for a raised arm, then the head (H hair or mask, E eyes,
 * F face, m the mouth or moustache), the body (S skin, T trunks, B boots). Arms are added by `arms`.
 */
const STAND = [
  '...........', '...........', '...........', '...........',
  '....HHH....', '....EFE....', '....FmF....', '.....S.....',
  '..SSSSSSS..', '..SSSSSSS..', '...SSSSS...', '...SSSSS...', '...SSSSS...',
  '...TTTTT...', '...TT.TT...', '...SS.SS...', '...SS.SS...', '...SS.SS...', '...SS.SS...', '...BB.BB...', '..BBB.BBB..',
];
/** The referee: the same frame in a white shirt and bow tie (W, K) and dark trousers (P). */
const REF_STAND = STAND.map((row, y) => (y >= 8 && y <= 12 ? row.replace(/S/g, 'W') : y >= 13 && y <= 18 ? row.replace(/[ST]/g, 'P') : y >= 19 ? row.replace(/B/g, 'K') : row))
  .map((row, y) => (y === 8 || y === 9 ? `${row.slice(0, 5)}K${row.slice(6)}` : row));
type Arm = 'down' | 'up' | 'none';
/** Arms on a frame: down at the side, or straight up with the hand above the head. Sleeves (W) to the elbow for the referee. */
function arms(frame: readonly string[], left: Arm, right: Arm, sleeve = 'S'): string[] {
  const cells: Array<[number, number, string]> = [];
  for (const [col, arm] of [[1, left], [9, right]] as const) {
    if (arm === 'down') cells.push(...range(9, 12).map((r): [number, number, string] => [col, r, r <= 10 ? sleeve : 'S']), [col, 13, 'S']);
    if (arm === 'up') cells.push(...range(3, 9).map((r): [number, number, string] => [col, r, r >= 7 ? sleeve : 'S']));
  }
  return put(frame, cells);
}
const lookPal = (l: Look): Record<string, string> => ({ H: l.hair, E: l.eye, F: l.face, m: l.mouth, S: l.skin, T: l.trunks, B: l.boots });
const REF_PAL: Record<string, string> = { H: REF.hair, E: REF.skin, F: REF.skin, m: REF.skin, S: REF.skin, W: REF.shirt, K: REF.tie, P: REF.trousers };

/** The belt hanging from a hand at (x, y): the strap down, the plate across it. */
const beltHanging = (x: number, y: number) => draw(['.R.', 'GGG', 'GgG', 'GGG', '.R.', '.R.'], x - 1, y + 1, { R: BELT.strap, G: BELT.plate, g: BELT.hi });
/** The belt held up over the head by a hand at (x, y): the strap level, the plate over the hand. */
const beltAloft = (x: number, y: number) => draw(['..GGGGG..', 'RRGgggGRR', '..GGGGG..'], x - 4, y - 2, { R: BELT.strap, G: BELT.plate, g: BELT.hi });

// ---- the house behind the ropes ----------------------------------------------------------------------------------------

export type ShotHouse = 'light' | 'strong' | 'sellout';
/** How the house reacts: everything it has, or split between cheers and fists. */
export type ShotReaction = 'full' | 'mixed';
const ROWS = [19, 14, 9];
const SEAT_XS = range(0, 18).map((k) => 2 + 4 * k);
/** Which section a seat is in: left, middle and right of the ring. */
const sectionOf = (x: number) => (x < 26 ? 0 : x < 52 ? 1 : 2);

/**
 * The three front rows behind the ring, filled to the night's share of the seats in the order a house fills (the front row
 * first, jittered, a few no-shows), and who reacts: in a light house one small cluster; in a strong one two or three
 * sections in turn, from the middle out; in a sellout a ripple along every row and the standing row behind them up on
 * their toes. A mixed reaction splits the reactors between cheers and fists.
 */
function house(r: () => number, state: ShotHouse, fill: number, reaction: ShotReaction): string {
  const seats = ROWS.flatMap((base, row) => SEAT_XS.map((x) => ({ x, base, row, rank: row * 30 + r() * 30 + (r() < 0.06 ? 90 : 0) })));
  const order = seats.map((s, i) => [i, s.rank] as const).sort((a, b) => a[1] - b[1]);
  const n = state === 'sellout' ? seats.length : Math.min(seats.length - 1, Math.round(fill * seats.length));
  const filled = new Set(order.slice(0, n).map(([i]) => i));
  // who reacts, and when (seconds after the impact)
  const front = seats.map((s, i) => ({ ...s, i })).filter((s) => filled.has(s.i) && s.row === 0);
  const centre = front.length ? front[Math.floor(r() * front.length)]!.x : 40;
  const share = reaction === 'full' ? 0.8 : 0.65;
  const delay = (x: number): number | null => {
    if (state === 'light') return Math.abs(x - centre) <= 8 ? 0 : null;
    if (state === 'strong') return [0.1, 0, 0.2][sectionOf(x)]!;
    return Math.round((Math.abs(x - 40) / 40) * 0.3 * 100) / 100;
  };
  let empty = '';
  const bands = new Map<number, string>();
  seats.forEach((seat, i) => {
    empty += `<rect x="${seat.x}" y="${seat.base - 1}" width="3" height="1" fill="${AI.seatLeg}"/>`;
    if (!filled.has(i)) { empty += `<rect x="${seat.x}" y="${seat.base - 3}" width="3" height="1" fill="${AI.seat}"/><rect x="${seat.x}" y="${seat.base - 2}" width="3" height="1" fill="${AI.seatTop}"/>`; return; }
    const at = delay(seat.x);
    const reacts = at !== null && seat.row < 2 + (state === 'light' ? 0 : 1) && r() < (state === 'light' ? 0.9 : share);
    const fist = reacts && reaction === 'mixed' && r() < 0.5;
    const key = reacts ? at! : -1;
    bands.set(key, (bands.get(key) ?? '') + crowdPerson(r, seat.x, seat.base, reacts ? (fist ? 'rs-fist' : 'rs-arms') : undefined, fist));
  });
  let s = `<g class="rs-seats">${empty}</g>`;
  for (const [at, g] of [...bands].sort((a, b) => a[0] - b[0])) s += at < 0 ? `<g>${g}</g>` : `<g class="rs-sec" style="--at:${at}s">${g}</g>`;
  if (state === 'sellout') {
    let sro = '';
    for (let x = 1; x <= 77; x += 4) if (r() < 0.85) { const up = r() < (reaction === 'full' ? 0.5 : 0.3); sro += crowdPerson(r, x, 4, up ? 'rs-arms' : undefined); }
    s = `<g class="rs-sro">${sro}</g>${s}`;
  }
  return s;
}

// ---- the shot ----------------------------------------------------------------------------------------------------------

export interface RingShotInfo {
  /** Seeds the house, so the same night always draws the same rows. */
  key: string;
  /** The belt raise (slice 1). */
  kind: 'belt';
  winner: Look;
  house: ShotHouse;
  fill: number;
  reaction: ShotReaction;
  /** What a screen reader hears: the still. */
  label: string;
}
/** A pose: its frames drawn at once, from `at` seconds for `len` (null: the last, held). */
interface Pose { at: number; len: number | null; svg: string }
/** When the crowd reacts, seconds from the start: the referee raising the hand. */
export const BELT_HIT = 0.3;
/** How long the belt raise runs before it holds its last pose. */
export const BELT_LENGTH = 1.0;

/** The ring, close: the back ropes, the corner posts, the lit mat and the apron. */
function ring(): string {
  let s = '';
  AI.ropes.forEach((c, j) => { s += `<rect x="3" y="${22 + 3 * j}" width="74" height="1" fill="${c}"/>`; });
  s += `<rect y="29" width="80" height="12" fill="${AI.mat}"/><rect y="38" width="80" height="3" fill="${AI.matShade}"/>`;
  s += `<rect y="41" width="80" height="5" fill="${AI.apron}"/><rect y="41" width="80" height="1" fill="${AI.apronHi}"/>`;
  s += `<rect x="1" y="19" width="2" height="22" fill="${AI.post}"/><rect x="77" y="19" width="2" height="22" fill="${AI.post}"/>`;
  s += AI.ropes.map((c, j) => `<rect x="0" y="${21 + 3 * j}" width="4" height="2" fill="${c}"/><rect x="76" y="${21 + 3 * j}" width="4" height="2" fill="${c}"/>`).join('');
  return s;
}
/** The belt raise: the referee takes the new champion's wrist and raises it, and he lifts the belt over his head. */
function beltPoses(w: Look, x: number, y: number): Pose[] {
  const rx = x + 11;
  const ref = (left: Arm) => draw(arms(REF_STAND, left, 'down', 'W'), rx, y, REF_PAL);
  const man = (left: Arm, right: Arm) => draw(arms(STAND, left, right), x, y, lookPal(w));
  // the referee's hand on the champion's wrist: reaching across low, then up beside the raised arm
  const reachLow = draw(['..WW', 'SS..'], x + 9, y + 11, { W: REF.shirt, S: REF.skin });
  const reachUp = draw(['S..', '.W.', '.W.', '..W', '..W'], x + 10, y + 4, { W: REF.shirt, S: REF.skin });
  return [
    { at: 0, len: BELT_HIT, svg: ref('none') + reachLow + man('down', 'down') + beltHanging(x + 1, y + 13) },
    { at: BELT_HIT, len: 0.25, svg: ref('none') + reachUp + man('down', 'up') + beltHanging(x + 1, y + 13) },
    { at: BELT_HIT + 0.25, len: null, svg: ref('none') + reachUp + man('up', 'up') + beltAloft(x + 1, y + 3) },
  ];
}

/**
 * The ring shot as SVG markup. The still is the last pose with the house's reaction held; the page animates the rest once.
 */
export function ringShotSvg(v: RingShotInfo): string {
  const r = seeded(`ring:${v.key}`);
  const fill = Math.max(0, Math.min(1, v.fill));
  const x = 28, y = 18;
  const poses = beltPoses(v.winner, x, y);
  let s = `<svg class="ring-shot rs-${v.kind}" viewBox="0 0 80 48" preserveAspectRatio="xMidYMid meet" shape-rendering="crispEdges" role="img" aria-label="${esc(v.label)}" style="--hit:${BELT_HIT}s">`;
  s += `<rect width="80" height="48" fill="${AI.wall}"/><rect width="80" height="1" fill="${AI.dark}"/><rect y="20" width="80" height="28" fill="${AI.floor}"/>`;
  s += house(r, v.house, fill, v.reaction);
  s += `<rect y="20" width="80" height="1" fill="${AI.rail}"/>`;
  s += ring();
  s += `<path d="M22 0H58L74 46H6Z" fill="${AI.lamp}" opacity=".05" shape-rendering="auto"/>`;
  poses.forEach((p, k) => {
    const last = k === poses.length - 1;
    s += `<g class="rs-pose${last ? ' rs-final' : ''}" data-pose="${k}" style="--a:${p.at}s${p.len !== null ? `;--d:${p.len}s` : ''}">${p.svg}</g>`;
  });
  // a glint crosses the plate once the belt is up
  s += `<rect class="rs-glint" x="${x - 2}" y="${y + 1}" width="1" height="3" fill="${BELT.glint}" opacity="0" style="--a:${BELT_HIT + 0.35}s"/>`;
  return `${s}</svg>`;
}
