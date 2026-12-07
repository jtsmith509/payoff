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

/** A man on one knee, 11 wide and 13 tall (the standing frame from the head down, the legs folded under him). */
const KNEEL = [
  '....HHH....', '....EFE....', '....FmF....', '.....S.....',
  '..SSSSSSS..', '..SSSSSSS..', '...SSSSS...', '...SSSSS...',
  '...TTTTT...', '...TT.TTS..', '...SS..SS..', '...SS..SS..', '..SSSS.BB..',
];
type KneelArm = 'down' | 'out' | 'grip';
/** Arms on the kneeling frame: at his sides, spread wide in the air, or reaching down in front to a hold. */
function kneelArms(arm: KneelArm): string[] {
  if (arm === 'down') return put(KNEEL, [[1, 5, 'S'], [1, 6, 'S'], [1, 7, 'S'], [9, 5, 'S'], [9, 6, 'S'], [9, 7, 'S']]);
  if (arm === 'grip') return put(KNEEL, [[1, 5, 'S'], [1, 6, 'S'], [1, 7, 'S'], [1, 8, 'S'], [1, 9, 'S'], [9, 5, 'S'], [9, 6, 'S'], [9, 7, 'S'], [9, 8, 'S'], [9, 9, 'S']]);
  return put(KNEEL.map((r) => `..${r}..`), [[0, 4, 'S'], [1, 4, 'S'], [2, 4, 'S'], [12, 4, 'S'], [13, 4, 'S'], [14, 4, 'S']]).map((r) => r);
}
/**
 * A man flat on his back, 22 long and 3 high, his head at the left: hair, the face (E an eye, m the mouth), the body, the
 * trunks, the boots. His near arm lies on the mat (`flat`), is raised from the shoulder (`up`), slaps down (`tap`), or is out of sight (`none`: held up).
 */
const LYING = ['.HHH..................', 'HEFFSSSSSSSSTTTSSSSSBB', '.FmFSSSSSSSSTTTSSSSSBB'];
type DownArm = 'flat' | 'up' | 'tap' | 'none';
function lying(l: Look, x: number, y: number, arm: DownArm = 'flat'): string {
  const pal = lookPal(l);
  let s = draw(LYING, x, y, pal);
  if (arm === 'flat') s += draw(['SSSS'], x + 5, y + 3, pal);
  if (arm === 'up') s += draw(['S', 'S', 'S', 'S'], x + 6, y - 4, pal);
  if (arm === 'tap') s += draw(['SSSS'], x + 5, y + 3, pal) + draw(['W.W'], x + 8, y + 2, { W: '#fffbe8' });
  return s;
}
/** The referee's arms: signalling for the bell (the near arm out), waving it off (crossed over his head), or apart. */
function refArms(how: 'signal' | 'cross' | 'apart' | 'none'): { rows: string[]; dx: number } {
  if (how === 'signal') return { rows: put(arms(REF_STAND, 'down', 'none', 'W').map((r) => `${r}....`), [[9, 8, 'W'], [10, 8, 'W'], [11, 8, 'W'], [12, 8, 'S'], [13, 8, 'S']]), dx: 0 };
  if (how === 'cross') return { rows: put(REF_STAND, [[2, 8, 'W'], [2, 7, 'W'], [3, 6, 'S'], [4, 5, 'S'], [5, 4, 'S'], [6, 3, 'S'], [8, 8, 'W'], [8, 7, 'W'], [7, 6, 'S'], [6, 5, 'S'], [5, 4, 'S'], [4, 3, 'S']]), dx: 0 };
  if (how === 'apart') return { rows: put(REF_STAND.map((r) => `....${r}....`), [[1, 8, 'S'], [2, 8, 'S'], [3, 8, 'W'], [4, 8, 'W'], [5, 8, 'W'], [13, 8, 'W'], [14, 8, 'W'], [15, 8, 'W'], [16, 8, 'S'], [17, 8, 'S']]), dx: -4 };
  return { rows: [...REF_STAND], dx: 0 };
}

// ---- the house behind the ropes ----------------------------------------------------------------------------------------

export type ShotHouse = 'light' | 'strong' | 'sellout';
/** How the house reacts: everything it has, a cheer, split between cheers and fists, or short uneven bursts. */
export type ShotReaction = 'full' | 'cheer' | 'mixed' | 'burst';
const ROWS = [19, 14, 9];
const SEAT_XS = range(0, 18).map((k) => 2 + 4 * k);
/** Which section a seat is in: left, middle and right of the ring. */
const sectionOf = (x: number) => (x < 26 ? 0 : x < 52 ? 1 : 2);

/**
 * The three front rows behind the ring, filled to the night's share of the seats in the order a house fills (the front row
 * first, jittered, a few no-shows), and who reacts, from the impact on: in a light house one small cluster (wider for a
 * payoff or a crowning); in a strong one two sections in turn for a cheer, all three for a payoff; in a sellout a ripple
 * along every row from the middle out and the standing row behind them up on their toes. A mixed reaction splits the
 * reactors between cheers and fists; bursts (a dirty win, a DQ, a broken finish) are fewer, each man on his own beat,
 * up and down and up again, fists among them. Nothing here is a number the game keeps: the house is the night's paid
 * share of the seats, the reaction the finish.
 */
function house(r: () => number, state: ShotHouse, fill: number, reaction: ShotReaction): string {
  const seats = ROWS.flatMap((base, row) => SEAT_XS.map((x) => ({ x, base, row, rank: row * 30 + r() * 30 + (r() < 0.06 ? 90 : 0) })));
  const order = seats.map((s, i) => [i, s.rank] as const).sort((a, b) => a[1] - b[1]);
  const n = state === 'sellout' ? seats.length : Math.min(seats.length - 1, Math.round(fill * seats.length));
  const filled = new Set(order.slice(0, n).map(([i]) => i));
  // who reacts, and when (seconds after the impact)
  const front = seats.map((s, i) => ({ ...s, i })).filter((s) => filled.has(s.i) && s.row === 0);
  const centre = front.length ? front[Math.floor(r() * front.length)]!.x : 40;
  const share = { full: 0.8, cheer: 0.6, mixed: 0.65, burst: 0.45 }[reaction];
  const big = reaction === 'full' || reaction === 'mixed';
  // a cheer in a good house: the middle and one side, which the night's seed picks
  const quiet = r() < 0.5 ? 0 : 2;
  const delay = (x: number): number | null => {
    if (state === 'light') return Math.abs(x - centre) <= (big ? 12 : 8) ? 0 : null;
    if (state === 'strong') return !big && sectionOf(x) === quiet ? null : [0.1, 0, 0.2][sectionOf(x)]!;
    return Math.round((Math.abs(x - 40) / 40) * 0.3 * 100) / 100;
  };
  const burst = reaction === 'burst';
  let empty = '';
  const bands = new Map<number, string>();
  seats.forEach((seat, i) => {
    empty += `<rect x="${seat.x}" y="${seat.base - 1}" width="3" height="1" fill="${AI.seatLeg}"/>`;
    if (!filled.has(i)) { empty += `<rect x="${seat.x}" y="${seat.base - 3}" width="3" height="1" fill="${AI.seat}"/><rect x="${seat.x}" y="${seat.base - 2}" width="3" height="1" fill="${AI.seatTop}"/>`; return; }
    const at0 = delay(seat.x);
    const at = at0 !== null && burst ? Math.round((at0 + r() * 0.3) * 20) / 20 : at0;
    const reacts = at !== null && seat.row < 2 + (state === 'light' ? 0 : 1) && r() < (state === 'light' ? 0.9 : share);
    const fist = reacts && (reaction === 'mixed' || burst) && r() < 0.5;
    const key = reacts ? at! : -1;
    bands.set(key, (bands.get(key) ?? '') + crowdPerson(r, seat.x, seat.base, reacts ? (fist ? 'rs-fist' : 'rs-arms') : undefined, fist));
  });
  let s = `<g class="rs-seats">${empty}</g>`;
  for (const [at, g] of [...bands].sort((a, b) => a[0] - b[0])) s += at < 0 ? `<g>${g}</g>` : `<g class="rs-sec${burst ? ' rs-burst' : ''}" style="--at:${at}s">${g}</g>`;
  if (state === 'sellout') {
    let sro = '';
    for (let x = 1; x <= 77; x += 4) if (r() < 0.85) { const up = r() < (reaction === 'full' ? 0.5 : burst ? 0.15 : 0.3); sro += crowdPerson(r, x, 4, up ? 'rs-arms' : undefined); }
    s = `<g class="rs-sro">${sro}</g>${s}`;
  }
  return s;
}

// ---- the shot ----------------------------------------------------------------------------------------------------------

/**
 * What the shot shows: the belt raise, or the finish the result recorded (see `MomentKind` in moment.ts): the deciding
 * knee drop, the slam and press, a hold won by a tap or stopped by the referee, a decisive win with nothing more to show,
 * or the referee calling it off.
 */
export type ShotKind = 'belt' | 'knee' | 'slam' | 'tap' | 'stoppage' | 'decisive' | 'called_off';
export interface RingShotInfo {
  /** Seeds the house, so the same night always draws the same rows. */
  key: string;
  kind: ShotKind;
  /** The winner (called off: the first billed). */
  winner: Look;
  /** The man he beat (called off: the second billed). Not drawn in a belt raise. */
  loser?: Look;
  house: ShotHouse;
  fill: number;
  reaction: ShotReaction;
  /** What a screen reader hears: the still. */
  label: string;
}
/** A pose: its frames drawn at once, from `at` seconds for `len` (null: the last, held). */
interface Pose { at: number; len: number | null; svg: string }
/**
 * The impact, seconds from the start, that the house reacts to: the referee raising the new champion's hand, the knee or
 * the slam landing, the tap, the referee waving off the hold, his signal for the bell, his waving it off.
 */
export const HIT: Readonly<Record<ShotKind, number>> = { belt: 0.3, knee: 0.45, slam: 0.35, tap: 0.55, stoppage: 0.55, decisive: 0.35, called_off: 0.35 };
/** When each shot reaches its last pose and holds it: none runs longer than 1.2 s. */
export const LENGTH: Readonly<Record<ShotKind, number>> = { belt: 0.55, knee: 0.85, slam: 0.9, tap: 0.85, stoppage: 0.9, decisive: 0.6, called_off: 0.7 };
export const BELT_HIT = HIT.belt;
/** The kinds whose impact moves the mat a pixel. */
const JOLTS: ReadonlySet<ShotKind> = new Set(['knee', 'slam']);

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
const Y = 18;
const man = (l: Look, x: number, left: Arm, right: Arm, y = Y) => draw(arms(STAND, left, right), x, y, lookPal(l));
const referee = (x: number, how: Parameters<typeof refArms>[0] = 'none', y = Y) => { const a = refArms(how); return draw(a.rows, x + a.dx, y, REF_PAL); };
// the referee's hand on a winner's right wrist, a man standing at x: reaching across low, then up beside the raised arm
const reachLow = (x: number) => draw(['..WW', 'SS..'], x + 9, Y + 11, { W: REF.shirt, S: REF.skin });
const reachUp = (x: number) => draw(['S..', '.W.', '.W.', '..W', '..W'], x + 10, Y + 4, { W: REF.shirt, S: REF.skin });
const kneel = (l: Look, x: number, y: number, arm: KneelArm) => draw(kneelArms(arm), arm === 'out' ? x - 2 : x, y, lookPal(l));
/** The last pose of a finish he won: the man he beat still down, the referee raising his hand. */
const raised = (w: Look, l: Look, wx: number, lx: number) => lying(l, lx, 35) + referee(wx + 11) + reachUp(wx) + man(w, wx, 'down', 'up');

/** The belt raise: the referee takes the new champion's wrist and raises it, and he lifts the belt over his head. */
function beltPoses(w: Look): Pose[] {
  const x = 28, h = HIT.belt, ref = referee(x + 11);
  return [
    { at: 0, len: h, svg: ref + reachLow(x) + man(w, x, 'down', 'down') + beltHanging(x + 1, Y + 13) },
    { at: h, len: 0.25, svg: ref + reachUp(x) + man(w, x, 'down', 'up') + beltHanging(x + 1, Y + 13) },
    { at: LENGTH.belt, len: null, svg: ref + reachUp(x) + man(w, x, 'up', 'up') + beltAloft(x + 1, Y + 3) },
  ];
}
/** The finishes. The man he beat lies at lx (head left), the winner works from wx; each ends with the hand raised. */
function finishPoses(kind: Exclude<ShotKind, 'belt'>, w: Look, l: Look): Pose[] {
  const lx = 10, wx = 40, h = HIT[kind], end = LENGTH[kind];
  const ref = referee(56);
  const pose = (at: number, next: number | null, svg: string): Pose => ({ at, len: next === null ? null : Math.round((next - at) * 100) / 100, svg });
  switch (kind) {
    case 'knee': // he climbs to his feet over the man, drops through the air, and lands knee first on his chest
      return [
        pose(0, 0.3, lying(l, lx, 35) + ref + man(w, 22, 'up', 'up')),
        pose(0.3, h, lying(l, lx, 35) + ref + kneel(w, 14, 19, 'out')),
        pose(h, end, lying(l, lx, 35) + ref + kneel(w, 13, 23, 'down')),
        pose(end, null, raised(w, l, wx, lx)),
      ];
    case 'slam': // the man up across his shoulders, down on the mat, and pressed there
      return [
        pose(0, h, ref + man(w, 26, 'up', 'up') + lying(l, 20, 18, 'none')),
        pose(h, 0.6, lying(l, lx, 35) + ref + man(w, 26, 'down', 'down')),
        pose(0.6, end, lying(l, lx, 35) + ref + draw(LYING, lx + 2, 33, lookPal(w))),
        pose(end, null, raised(w, l, wx, lx)),
      ];
    case 'tap': // the hold on the mat, cinched in, and the beaten man's hand slapping the mat
      return [
        pose(0, 0.35, lying(l, lx, 35) + ref + kneel(w, 22, 23, 'grip')),
        pose(0.35, h, lying(l, lx, 35, 'up') + ref + kneel(w, 21, 24, 'grip')),
        pose(h, end, lying(l, lx, 35, 'tap') + ref + kneel(w, 21, 24, 'grip')),
        pose(end, null, raised(w, l, wx, lx)),
      ];
    case 'stoppage': // the hold on the mat; the referee lifts the beaten man's arm and it drops; he waves it off
      return [
        pose(0, 0.3, lying(l, lx, 35) + ref + kneel(w, 22, 23, 'grip')),
        // the referee behind the beaten man's head, his hand at the raised wrist
        pose(0.3, h, draw(arms(REF_STAND, 'down', 'down', 'W'), 5, Y, REF_PAL) + draw(['S'], 15, 31, { S: REF.skin }) + lying(l, lx, 35, 'up') + kneel(w, 21, 24, 'grip')),
        pose(h, end, referee(5, 'cross') + lying(l, lx, 35) + kneel(w, 21, 24, 'grip')),
        pose(end, null, raised(w, l, wx, lx)),
      ];
    case 'decisive': // the man beaten on the mat, the referee's signal for the bell, then the hand raised
      return [
        pose(0, h, lying(l, lx, 35) + referee(56, 'signal') + man(w, wx, 'down', 'down')),
        pose(h, end, lying(l, lx, 35) + ref + reachLow(wx) + man(w, wx, 'down', 'down')),
        pose(end, null, raised(w, l, wx, lx)),
      ];
    case 'called_off': // the referee steps between them and waves it off; no one is raised
      return [
        pose(0, h, man(w, 16, 'down', 'down') + man(l, 50, 'down', 'down') + referee(33, 'apart')),
        pose(h, end, man(w, 14, 'down', 'down') + man(l, 53, 'down', 'down') + referee(34, 'cross')),
        pose(end, null, man(w, 14, 'down', 'down') + man(l, 53, 'down', 'down') + referee(33, 'apart')),
      ];
  }
}

/**
 * The ring shot as SVG markup. The still is the last pose with the house's reaction held; the page animates the rest once.
 */
export function ringShotSvg(v: RingShotInfo): string {
  const r = seeded(`ring:${v.key}`);
  const fill = Math.max(0, Math.min(1, v.fill));
  const poses = v.kind === 'belt' ? beltPoses(v.winner) : finishPoses(v.kind, v.winner, v.loser ?? v.winner);
  let s = `<svg class="ring-shot rs-${v.kind}" viewBox="0 0 80 48" preserveAspectRatio="xMidYMid meet" shape-rendering="crispEdges" role="img" aria-label="${esc(v.label)}" style="--hit:${HIT[v.kind]}s">`;
  s += `<rect width="80" height="48" fill="${AI.wall}"/><rect width="80" height="1" fill="${AI.dark}"/><rect y="20" width="80" height="28" fill="${AI.floor}"/>`;
  s += house(r, v.house, fill, v.reaction);
  s += `<rect y="20" width="80" height="1" fill="${AI.rail}"/>`;
  s += JOLTS.has(v.kind) ? `<g class="rs-jolt">${ring()}</g>` : ring();
  s += `<path d="M22 0H58L74 46H6Z" fill="${AI.lamp}" opacity=".05" shape-rendering="auto"/>`;
  poses.forEach((p, k) => {
    const last = k === poses.length - 1;
    s += `<g class="rs-pose${last ? ' rs-final' : ''}" data-pose="${k}" style="--a:${p.at}s${p.len !== null ? `;--d:${p.len}s` : ''}">${p.svg}</g>`;
  });
  // a glint crosses the plate once the belt is up
  if (v.kind === 'belt') s += `<rect class="rs-glint" x="26" y="${Y + 1}" width="1" height="3" fill="${BELT.glint}" opacity="0" style="--a:${HIT.belt + 0.35}s"/>`;
  return `${s}</svg>`;
}
