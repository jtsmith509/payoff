/**
 * TV Presence (D178, docs/LEVERAGE-PLAN.md slice 2): how well a wrestler comes across on this kind of broadcast. It
 * isn't Talk: a masked heel who barely speaks can read well on a small screen, and a fine talker the camera flattens
 * can read badly. It isn't recognition either: a wrestler can be terrific on camera and unknown because nobody has put
 * him on.
 *
 * - **Derived, not stored:** 0.4 × Look + 0.1 × Talk + 0.5 × camera, where camera is drawn from the wrestler's own
 *   keyed stream (no game stream moves; a prospect who arrives later has one too), lifted under a mask. An authored
 *   wrestler can carry a fixed `camera`.
 * - **The office's read:** a range, wide before he's been on the air and exact after three appearances, centred off the
 *   truth by a fixed amount so its middle doesn't give the number away, with a short reason.
 * - **What it does** is television's (sim/tv.ts): an appearance's recognition, the interview's sell and a featured
 *   pairing's free-versus-paid effect scale with `presenceMult`.
 *
 * A world without the Presence rules (`world.presence`) has none of this and plays as before.
 */
import type { Constants } from '@payoff/constants';
import { RngStream, seedKeyedStream } from '../core/rng';
import type { World } from '../model/world';
import type { WrestlerState } from '../model/types';
import { isMaskedRingName } from '../gen/ring';
import { heatValue, pairKey } from '../rel/relationships';
import { matchAppeal } from '../econ/draw';
import { alignMult } from '../match/quality';
import { castOf, freezeTv, withTvPresence, type Television } from './tv';
import { tvAppealMult } from './tv';

/** The Presence rules' version (D178 slice 2). */
export interface PresenceRules {
  readonly version: 1;
}

/** Presence's weights and the camera term's draw (D178 slice 2). */
export const PRESENCE = {
  look: 0.4, talk: 0.1, camera: 0.5,
  /** The camera term: mean and spread, and the lift under a mask. */
  cameraMean: 50, cameraSpread: 20, mask: 15,
  /** The office's read: its half-width by appearances on the air (0, 1, 2); exact from the third. */
  read: [20, 12, 6] as readonly number[],
  /** How far off the truth the read's middle sits, as a share of its half-width at most. */
  bias: 0.5,
} as const;

const clamp100 = (x: number) => Math.min(100, Math.max(0, x));

/** A world under the Presence rules: set where the style rules start, with any deal it already has. */
export function withPresence<T extends Pick<World, 'presence' | 'tv'>>(world: T): T {
  return Object.freeze({ ...world, presence: Object.freeze({ version: 1 as const }), ...(world.tv ? { tv: withTvPresence(world.tv) } : {}) });
}

type Subject = Pick<WrestlerState, 'id' | 'name' | 'ringName' | 'grades' | 'camera'>;

/**
 * A wrestler's own two draws, the camera term's and then where the office's read is centred. They're fixed for life and
 * asked for every week, so they're kept; the oldest go once there are more than a few careers' worth.
 */
interface CameraDraws { readonly camera: number; readonly read: number }
const drawn = new Map<string, CameraDraws>(), KEEP = 4096;
function drawsOf(seed: number, id: string): CameraDraws {
  const key = `${seed}/${id}`, kept = drawn.get(key);
  if (kept) return kept;
  const r = new RngStream(seedKeyedStream(seed, 'presence', `v1/${id}`));
  const mine = { camera: r.normal(), read: r.nextFloat() };
  if (drawn.size >= KEEP) drawn.delete(drawn.keys().next().value!);
  drawn.set(key, mine);
  return mine;
}

/** Whether he works under a mask (his billed name). */
export const masked = (w: Pick<WrestlerState, 'name' | 'ringName'>): boolean => isMaskedRingName(w.ringName ?? w.name);

/** His camera term, 0–100: authored, or drawn from his own stream and lifted under a mask. */
export function cameraOf(seed: number, w: Subject): number {
  if (w.camera !== undefined) return clamp100(w.camera);
  const base = PRESENCE.cameraMean + PRESENCE.cameraSpread * drawsOf(seed, w.id).camera;
  return clamp100(base + (masked(w) ? PRESENCE.mask : 0));
}

/** His TV Presence, 0–100. */
export function presenceOf(seed: number, w: Subject): number {
  return Math.round(10 * clamp100(PRESENCE.look * w.grades.persona.value + PRESENCE.talk * w.grades.storytelling.value + PRESENCE.camera * cameraOf(seed, w))) / 10;
}

/** Presence by wrestler id for the given ids (the week's frozen record, under the rules). */
export function presenceTable(world: Pick<World, 'identity' | 'wrestlers'>, ids: readonly string[]): Readonly<Record<string, number>> {
  const out: Record<string, number> = {};
  for (const id of [...ids].sort()) { const w = world.wrestlers[id]; if (w) out[id] = presenceOf(world.identity.seed, w); }
  return Object.freeze(out);
}

/** How many episodes of the deal he appeared in: in the featured bout or the interview, or in what an offer put on (I439). */
export function appearances(tv: Pick<Television, 'episodes'> | undefined, id: string): number {
  return (tv?.episodes ?? []).filter((e) => (e.offer ? castOf(e).includes(id) : e.bout?.wrestlers.includes(id) || e.interview?.wrestlerId === id)).length;
}

/**
 * Why the office reads him as it does, from the largest part of it: the mask; the look; the camera; a talker the camera
 * flattens; or nothing that stands out on a small screen.
 */
export type PresenceReason = 'mask' | 'look' | 'camera' | 'flat' | 'plain';

/** The office's read of a wrestler's Presence (D178 slice 2). */
export interface PresenceRead {
  /** The range, 0–100; low equals high once it's exact. */
  readonly low: number;
  readonly high: number;
  readonly exact: boolean;
  readonly appearances: number;
  readonly reason: PresenceReason;
}

/** The office's read of his Presence: a range by his appearances on the air, with its reason. Null without the rules. */
export function presenceRead(world: Pick<World, 'identity' | 'wrestlers' | 'presence' | 'tv'>, id: string): PresenceRead | null {
  const w = world.wrestlers[id];
  if (!world.presence || !w) return null;
  const seed = world.identity.seed;
  const p = presenceOf(seed, w), cam = cameraOf(seed, w);
  const n = appearances(world.tv, id);
  const half = PRESENCE.read[n] ?? 0;
  const centre = p + (2 * drawsOf(seed, w.id).read - 1) * PRESENCE.bias * half;
  const round = (x: number) => Math.round(clamp100(x));
  const look = w.grades.persona.value, talk = w.grades.storytelling.value;
  const reason: PresenceReason = p < 45
    ? (talk >= 60 && cam < 45 ? 'flat' : 'plain')
    : masked(w) && w.camera === undefined ? 'mask' : PRESENCE.look * (look - 50) >= PRESENCE.camera * (cam - 50) ? 'look' : 'camera';
  return half === 0 ? { low: round(p), high: round(p), exact: true, appearances: n, reason } : { low: round(centre - half), high: round(centre + half), exact: false, appearances: n, reason };
}

/** A wrestler's best booking in a town (D178 slice 2): his opponent and the match's appeal there. */
export interface Booking { readonly opponent: string; readonly appeal: number }

/**
 * Who draws where (D178 slice 2): a wrestler's best main event in a town this week, against each active wrestler of his
 * division, from the pair's heat, their Star Power, their sides and television as the attendance model reads them (no
 * hype, no stipulation). Null when he has no one to work.
 */
export function bookingAppeal(world: World, id: string, townId: string, c: Constants): Booking | null {
  const roster = world.promotion?.roster ?? [];
  const me = world.wrestlers[id];
  if (!me || me.status !== 'active') return null;
  const division = (x: string) => world.characters[x]?.division ?? 'men';
  const rels = new Map(world.relationships.map((r) => [r.key, r] as const));
  const tv = world.tv ? freezeTv(world.tv, world.week + 1, roster) : null;
  let best: Booking | null = null;
  for (const o of [...roster].sort()) {
    const them = world.wrestlers[o];
    if (o === id || !them || them.status !== 'active' || division(o) !== division(id)) continue;
    const rel = rels.get(pairKey(id, o));
    const heat = rel?.heat ? heatValue(rel.heat.base, rel.heat.exponent) : 1;
    const same = me.alignment === them.alignment;
    const face = me.alignment === 'face' ? me : them, heel = me.alignment === 'heel' ? me : them;
    const appeal = matchAppeal({ draw: world.career?.draw, label: 'main', heat, starPowerI: me.starPower, starPowerJ: them.starPower, alignMult: alignMult(face.grades.face.value, heel.grades.heel.value, same), fHype: 1 }, c)
      * (tv ? tvAppealMult(tv, id, o, townId) : 1);
    if (!best || appeal > best.appeal) best = { opponent: o, appeal };
  }
  return best;
}
