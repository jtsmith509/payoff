import type { Input, Ready, Session } from './journal';
import { check, equal, native } from './reference';
export type Comparison = Omit<Input, 'trace'> & {
  result: Session['result'];
  issued: string;
  visible: string;
  ready: Ready | null;
};
export function parity(x: Session, control: Comparison, recorded: Comparison, independent?: Session['result']) {
  equal(control, recorded, 'browser observation changed ' + x.id);
  if (x.mode === 'pause') {
    equal(recorded.result, null, 'pause produced a result');
    equal(recorded.answers, x.opening.answers, 'pause changed replies');
    return;
  }
  const source = native(x.opening, x.mode);
  check(recorded.result, 'no result');
  equal(recorded.answers, source.answers, 'answers ' + x.id);
  equal(recorded.result.world.rng, source.result.world.rng, 'stream positions');
  equal(recorded.result, independent ?? source.result, 'browser engine ' + x.id);
  const differences: { path: string; node: number; browser: number }[] = [];
  function walk(a: unknown, b: unknown, path: string) {
    if (Object.is(a, b)) return;
    if (typeof a === 'number' && typeof b === 'number') {
      check(
        Number.isFinite(a) &&
          Number.isFinite(b) &&
          !Number.isInteger(a) &&
          !Number.isInteger(b) &&
          /^(world\.estimates\.\d+\.e|world\.relationships\.\d+\.affinity\.[ab]|events\.\d+\.payload\.(demand|starsRaw)|summary\.nights\.\d+\.demand|summary\.towns\.\d+\.promises\.\d+\.(delivered|gap))$/.test(
            path,
          ),
        'unexpected runtime field ' + path,
      );
      differences.push({ path, node: a, browser: b });
      return;
    }
    check(
      a && b && typeof a === 'object' && typeof b === 'object' && Array.isArray(a) === Array.isArray(b),
      'runtime shape ' + path,
    );
    equal(Object.keys(a).sort(), Object.keys(b).sort(), 'runtime fields');
    for (const k of Object.keys(a)) walk(Reflect.get(a, k), Reflect.get(b, k), path ? path + '.' + k : k);
  }
  walk(source.result, recorded.result, '');
  return { id: x.id, exact: differences.length === 0, differences, node: source.result };
}
