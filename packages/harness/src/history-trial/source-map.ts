import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../../../', import.meta.url));
const spec = 'docs/superpowers/specs/2026-12-20-world-history-v4-2/';
const read = (file: string) => readFileSync(resolve(root, file), 'utf8');
const lines = (file: string) => read(file).split('\n');
const unquote = (s: string) => Array.from(s.matchAll(/\x60(\w+)\x60/g), (m) => m[1]!);
type Binding = {
  name: string;
  role: string;
  producer: string;
  timing: string;
  authority: string[];
  check: string;
  gap: string;
  owner: string;
};
const sourceRoles = ['Control', 'Trace', 'Journal', 'State', 'Profile'];
const traceKinds = [
  'Identity',
  'Booking',
  'Information',
  'Money',
  'Publication',
  'Correction',
  'Consequence',
  'Event',
  'Trace',
];
// Read the frozen dictionary rather than maintaining a second, drifting list of fields.
export function catalog(): Binding[] {
  const index = lines(spec + 'field-guide.md');
  const result: Binding[] = [];
  for (const l of index) {
    if (!l.startsWith('| **\x60')) continue;
    const [, subject, , rule] = l.split('|');
    const [role, from] = subject!.split(' · ')[1]!.split('<br>')[0]!.split(' ← ');
    const [timing, check] = rule!.split('<br>');
    const owner = role === 'Read' || role === 'Deferred' ? 'P4' : role === 'Trace' || role === 'Journal' ? 'P2' : 'P3';
    result.push({
      name: unquote(subject!)[0]!,
      role: role!,
      producer: from ?? timing!.split(' · ').at(-1)!.trim(),
      timing: timing!.trim(),
      check: check ?? rule!,
      owner,
      authority: [],
      gap:
        owner === 'P2'
          ? 'Bind original keys and ordered links before replay or pruning'
          : owner === 'P3'
            ? 'Implement durable boundary, verification and recovery'
            : 'Validate authorized reconstruction without a cache',
    });
  }
  const names = (roles: string[]) => result.filter((b) => roles.includes(b.role)).map((b) => b.name);
  for (const b of result) {
    b.authority = sourceRoles.includes(b.role)
      ? [b.name]
      : [
          ...new Set(
            b.producer.split(' + ').flatMap((k) => {
              if (k === 'Authorized inputs') return names(['Control', 'Journal', 'Trace', 'State']);
              if (traceKinds.includes(k)) return names(['Trace']);
              if (['Control', 'State', 'Journal'].includes(k)) return names([k]);
              throw Error('unknown producer ' + k);
            }),
          ),
        ];
  }
  const tick = lines('packages/engine/src/sim/tick.ts');
  for (const row of index.slice(
    index.findIndex((x) => x.startsWith('| Reference engine event')) + 2,
    index.indexOf('## Logical entries'),
  )) {
    const [name, ...targets] = unquote(row);
    if (!name) continue;
    if (targets.some((t) => !result.some((b) => b.name === t))) throw Error(name);
    result.push({
      name,
      role: 'event',
      producer: 'tick.events / ' + name,
      authority: names(['Trace']),
      timing: 'emission in tick, accepted settlement only',
      check: 'original ID, phase, participants, payload and ' + targets.join(', '),
      gap: 'Preserve source IDs before packing. Check additional typed links in ' + targets.join(', '),
      owner: 'P2',
    });
  }
  const specLines = lines(spec + '01-permanent-record.md');
  for (const row of specLines.slice(specLines.findIndex((x) => x.startsWith('| Baseline cash accounts')) + 2)) {
    if (!row.startsWith('|')) break;
    for (const name of unquote(row)) {
      const paths = tick.flatMap((l, i) => (l.includes("post('" + name + "'") ? [i + 1] : []));
      if (!paths.length) throw Error(name);
      result.push({
        name,
        role: 'account',
        producer: 'tick.ts post at ' + paths.join(', '),
        timing: 'at assessment, before post',
        authority: names(['Trace']),
        check: 'signed sequence, reconcile cash and verify ' + row.split('|')[2],
        gap: 'Carry direct cause through posting queue',
        owner: 'P2',
      });
    }
  }
  return result;
}
export function validate(rows: Binding[]) {
  const types = read('packages/engine/src/sim/events.ts');
  const subset = (roles: string[]) => rows.filter((b) => roles.includes(b.role));
  for (const [role, type] of [
    ['event', 'EventType'],
    ['account', 'LedgerAccount'],
  ] as const) {
    const kinds = types
      .split('export type ' + type + ' =')[1]!
      .split(/;\s*\n/)[0]!
      .matchAll(/\|\s*'(\w+)'/g);
    if (
      Array.from(kinds, (m) => m[1])
        .sort()
        .join() !==
      subset([role])
        .map((b) => b.name)
        .sort()
        .join()
    )
      throw Error(type);
  }
  const ids = rows.map((b) => b.role + '/' + b.name);
  const required = lines(spec + 'field-guide.md')
    .filter((s) => s.startsWith('| **\x60'))
    .map((s) => unquote(s)[0]!)
    .sort();
  if (
    subset([...sourceRoles, 'Read', 'Deferred'])
      .map((r) => r.name)
      .sort()
      .join() !== required.join()
  )
    throw Error('unknown logical entry');
  const roots = new Set(subset(sourceRoles).map((b) => b.name));
  if (
    new Set(ids).size !== ids.length ||
    rows.some(
      (b) =>
        !b.authority.length ||
        b.authority.some((k) => !roots.has(k)) ||
        !b.check ||
        !b.timing ||
        !b.producer ||
        !b.owner ||
        !b.gap,
    )
  )
    throw Error('coverage');
  return [['event'], ['account'], sourceRoles.slice(0, 4), ['Profile'], ['Read', 'Deferred']].map(
    (r) => subset(r).length,
  );
}
