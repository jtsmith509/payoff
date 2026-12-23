import art from '../art/poses/derived/index.json';
import bodies from '../art/poses/derived/bodies.json';
import type { Fighter, Head, Layer, PaintingPlan } from './finish-plan';

/** Three registered cels per layer. A close shot of the raised wrist has no opponent in frame.
 * The casting keys are the actual portrait and build, independent of seed, billing and name. */
interface BodyStrip { file: string; anchors: number[][] }
type Cast = { ref: string } & Partial<Record<`${'a' | 'b'}${'heavy' | 'light' | 'giant'}`, BodyStrip>>;
const casts: Partial<Record<string, Cast>> = bodies;
export interface Pose {
  scene: 'strike' | 'hold' | 'tap' | 'raise' | 'impact';
  hit?: number;
  house: string;
  layers: string[];
  gear?: { file: string; colour: string }[];
  bodies?: (BodyStrip & { head: Head; trunks: string; scale?: number })[];
  cage?: Layer;
}
type Dressed = { fighter: Fighter; trunks: string };
export function withPose(plan: PaintingPlan, first: Dressed, second: Dressed, thin: boolean, cage?: Layer, hit?: number, view?: string): PaintingPlan {
  const a = first.fighter, b = second.fighter;
  const set = (scene: Pose['scene'], key: keyof typeof art.gear, rooms: typeof art.ink = art): PaintingPlan => ({
    ...plan, pose: {
      scene, hit: scene === 'impact' ? hit : undefined, house: thin ? rooms.thin : rooms.hall, layers: art[key], cage,
      gear: art.gear[key].map((file, i) => ({ file, colour: i === 0 ? first.trunks : second.trunks })),
    },
  });
  const finish = (key: Extract<keyof typeof art.gear, `${string}-1` | `${string}-2`>) => {
    // Never request an incomplete print, even if the index itself lost a layer.
    if (art[key]?.length !== 3 || art.gear[key]?.length !== 2 || !art.ink?.[thin ? 'thin' : 'hall']) return plan;
    return set(key.endsWith('-2') ? 'raise' : 'impact', key, art.ink);
  };
  switch (plan.id) {
    case 'belt-1':
    case 'belt-2':
      if (a.build === 'heavy' && a.head === 'm-heavy-u30-03' && b.build === 'light' && b.head === 'm-light-30s-02')
        return finish(plan.id);
      break;
    case 'called_off-1':
    case 'called_off-2':
      if (a.build === 'heavy' && a.head === 'm-heavy-37p-08' && b.build === 'giant' && b.head === 'm-giant-any-02')
        return finish(plan.id);
      break;
    case 'stoppage-1':
    case 'stoppage-2':
      if (a.build === 'strong' && a.head === 'w-strong-u30-01' && b.build === 'lean' && b.head === 'w-lean-u30-01')
        return finish(plan.id);
      break;
    case 'slam-1':
    case 'strike':
      if (a.build === 'heavy' && a.head === 'm-heavy-37p-06' && b.build === 'heavy' && b.head === 'm-heavy-u30-06')
        return plan.id === 'slam-1' ? finish(plan.id) : set('strike', 'forearm');
      break;
    case 'tap-2':
    case 'hold':
    case 'tap-1':
      if (a.build === 'giant' && a.head === 'abe-slade' && b.build === 'light' && b.head === 'flash-radford')
        return plan.id === 'tap-2' ? finish(plan.id) : set(plan.id === 'hold' ? 'hold' : 'tap', 'armbar');
      break;
    case 'knee-1':
      if (a.build === 'light' && a.head === 'midnight-condor' && b.build === 'light' && b.head === 'flash-radford')
        return finish(plan.id);
      break;
    case 'decisive-1':
      if (a.build === 'strong' && a.head === 'w-strong-u30-01' && b.build === 'lean' && b.head === 'w-lean-u30-01')
        return finish(plan.id);
      break;
    case 'knee-2': // includes the slam and ordinary decision, which share this painting
      if (a.build === 'light' && a.head === 'midnight-condor') return set('raise', 'condor');
      if (a.build === 'strong' && a.head === 'w-strong-u30-01') return set('raise', 'victory');
  }
  // Use the original view key here. Several unrelated results resolve to knee-2.
  const cast = view && casts[view];
  if (!cast || !cast.ref || (a.build !== 'heavy' && a.build !== 'light' && a.build !== 'giant') || (b.build !== 'heavy' && b.build !== 'light' && b.build !== 'giant')) return plan;
  const body = (side: 'a' | 'b', strip: BodyStrip | undefined, trunks: string) => {
    const step = plan.steps.find(s => s.op === 'head' && s.head.side === side);
    if (step?.op !== 'head' || !strip?.file || strip.anchors?.length !== 3) return null;
    // The wave-off alone has both athletes standing. Keep the giant at full height
    // and leave a head and a half above the shorter wrestler, measured from the mat.
    const other = side === 'a' ? b : a, own = side === 'a' ? a : b;
    const shorter = view.startsWith('called_off-') && other.build === 'giant' && own.build !== 'giant';
    return { ...strip, head: step.head, trunks, ...(shorter ? { scale: .86 } : {}) };
  };
  const left = body('a', cast[`a${a.build}`], first.trunks);
  const right = body('b', cast[`b${b.build}`], second.trunks);
  if (!left || !right || !art.ink?.[thin ? 'thin' : 'hall']) return plan;
  const moment = view.endsWith('-1');
  return { ...plan, pose: {
    scene: moment ? 'impact' : 'raise', hit: moment ? hit : undefined, house: thin ? art.ink.thin : art.ink.hall,
    layers: [cast.ref], bodies: [left, right], cage,
  } };
}

/** Keep these out of the required file list. A late or missing cel never holds up a show. */
export const poseFiles = (p: PaintingPlan): string[] => p.pose ? [p.pose.house, ...p.pose.layers, ...(p.pose.bodies ?? []).map(b => b.file), ...(p.pose.gear ?? []).map(g => g.file)] : [];
