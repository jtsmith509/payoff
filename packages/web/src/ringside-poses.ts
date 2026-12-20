import art from '../art/poses/derived/index.json';
import type { Fighter, Layer, PaintingPlan } from './finish-plan';

/** Three registered cels per layer. A close shot of the raised wrist has no opponent in frame.
 * The casting keys are the actual portrait and build, independent of seed, billing and name. */
export interface Pose {
  scene: 'strike' | 'tap' | 'raise';
  house: string;
  layers: string[];
  cage?: Layer;
}
export function withPose(plan: PaintingPlan, a: Fighter, b: Fighter, thin: boolean, cage?: Layer): PaintingPlan {
  const set = (scene: Pose['scene'], layers: string[]): PaintingPlan => ({
    ...plan, pose: { scene, house: thin ? art.thin : art.hall, layers, cage },
  });
  switch (plan.id) {
    case 'strike':
      if (a.build === 'heavy' && a.head === 'm-heavy-37p-06' && b.build === 'heavy' && b.head === 'm-heavy-u30-06')
        return set('strike', art.forearm);
      break;
    case 'tap-1':
      if (a.build === 'giant' && a.head === 'abe-slade' && b.build === 'light' && b.head === 'flash-radford')
        return set('tap', art.armbar);
      break;
    case 'knee-2': // includes the slam and ordinary decision, which share this painting
      if (a.build === 'light' && a.head === 'midnight-condor') return set('raise', art.condor);
      if (a.build === 'strong' && a.head === 'w-strong-u30-01') return set('raise', art.victory);
  }
  return plan;
}

/** Keep these out of the required file list. A late or missing cel never holds up a show. */
export const poseFiles = (p: PaintingPlan): string[] => p.pose ? [p.pose.house, ...p.pose.layers] : [];
