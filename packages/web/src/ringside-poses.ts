import art from '../art/poses/derived/index.json';
import type { Fighter, Layer, PaintingPlan } from './finish-plan';

/** Three registered cels per layer. A close shot of the raised wrist has no opponent in frame.
 * The casting keys are the actual portrait and build, independent of seed, billing and name. */
export interface Pose {
  scene: 'strike' | 'hold' | 'tap' | 'raise';
  house: string;
  layers: string[];
  gear?: { file: string; colour: string }[];
  cage?: Layer;
}
type Dressed = { fighter: Fighter; trunks: string };
export function withPose(plan: PaintingPlan, first: Dressed, second: Dressed, thin: boolean, cage?: Layer): PaintingPlan {
  const a = first.fighter, b = second.fighter;
  const set = (scene: Pose['scene'], key: keyof typeof art.gear): PaintingPlan => ({
    ...plan, pose: {
      scene, house: thin ? art.thin : art.hall, layers: art[key], cage,
      gear: art.gear[key].map((file, i) => ({ file, colour: i === 0 ? first.trunks : second.trunks })),
    },
  });
  switch (plan.id) {
    case 'strike':
      if (a.build === 'heavy' && a.head === 'm-heavy-37p-06' && b.build === 'heavy' && b.head === 'm-heavy-u30-06')
        return set('strike', 'forearm');
      break;
    case 'hold':
    case 'tap-1':
      if (a.build === 'giant' && a.head === 'abe-slade' && b.build === 'light' && b.head === 'flash-radford')
        return set(plan.id === 'hold' ? 'hold' : 'tap', 'armbar');
      break;
    case 'knee-2': // includes the slam and ordinary decision, which share this painting
      if (a.build === 'light' && a.head === 'midnight-condor') return set('raise', 'condor');
      if (a.build === 'strong' && a.head === 'w-strong-u30-01') return set('raise', 'victory');
  }
  return plan;
}

/** Keep these out of the required file list. A late or missing cel never holds up a show. */
export const poseFiles = (p: PaintingPlan): string[] => p.pose ? [p.pose.house, ...p.pose.layers, ...(p.pose.gear ?? []).map(g => g.file)] : [];
