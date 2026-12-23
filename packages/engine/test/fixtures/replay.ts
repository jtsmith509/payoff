import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { brotliDecompressSync } from 'node:zlib';
import { sha256Hex } from '@payoff/constants';

// Q78. Only the paths that differed between the two recordings. Absolute limits in the field's own units.
// A night in the CLI history is [ [ [minutes, raw stars], ... ], closing Star Power[] ].
const limits: [RegExp, number][] = [
  [/^world\.wrestlers\.C\d+\.grades\.physicality\.value$/, 8e-15],
  [/^world\.wrestlers\.C\d+\.grades\.storytelling\.value$/, 1.5e-14],
  [/^world\.pastProspects\[\d+\]\.wrestler\.grades\.(heel\.value|storytelling\.ceiling)$/, 8e-15],
  [/^world\.characters\.C\d+\.traits\.workEthic\.ceiling$/, 8e-15],
  [/^world\.estimates\[\d+\]\.e$/, 2.3e-16],
  [/^world\.relationships\[\d+\]\.affinity\.a$/, 1.5e-14],
  [/^world\.relationships\[\d+\]\.affinity\.b$/, 8e-15],
  [/^world\.towns\[\d+\]\.buzz$/, 1.1e-17],
  [/^world\.towns\[\d+\]\.popularity$/, 8e-15],
  [/^world\.yearToDate\.announcer$/, 1.2e-13],
  [/^world\.yearToDate\.wrestlers\.C\d+$/, 8e-15],
  [/^world\.promotion\.title\.lineage\[\d+\]\.starsRaw$/, 4.5e-16],
  [/^nights\[\d+\]\[0\]\[\d+\]\[1\]$/, 4.5e-16],
  [/^report\.sources\.gain$/, 1.4e-17],
];

function mismatch(week: number, path: string, expected: unknown, actual: unknown): never {
  const show = (v: unknown) => JSON.stringify(v)?.slice(0, 96) ?? 'missing';
  throw new Error(`Replay week ${week} at ${path}: expected ${show(expected)}, received ${show(actual)}`);
}

function visit(actual: unknown, expected: unknown, exact: boolean, path: string, week: number): void {
  if (actual === expected) return;
  if (!exact && typeof actual === 'number' && typeof expected === 'number') {
    const tolerance = limits.find(([pattern]) => pattern.test(path))?.[1];
    if (tolerance && Math.abs(actual - expected) <= tolerance) return;
  }
  if (Array.isArray(expected) && Array.isArray(actual)) {
    for (let i = 0; i < Math.max(actual.length, expected.length); i++) {
      visit(actual[i], expected[i], exact, `${path}[${i}]`, path === 'nights' ? i + 1 : week);
    }
    return;
  }
  if (!actual || !expected || typeof actual !== 'object' || typeof expected !== 'object'
    || Array.isArray(actual) || Array.isArray(expected)) mismatch(week, path, expected, actual);
  const ref = expected as Record<string, unknown>, got = actual as Record<string, unknown>;
  if (typeof ref.week === 'number') week = ref.week;
  const keys = Object.keys(ref), received = Object.keys(got);
  for (let i = 0; i < Math.max(keys.length, received.length); i++) {
    const key = keys[i] ?? received[i]!;
    const field = `${path}.${key}`;
    if (keys[i] !== received[i]) mismatch(week, field, keys[i], received[i]);
    visit(got[key], ref[key], exact, field, week);
  }
}

/** Compare the same JSON data that went into the recording. The season summary closes in week 52. */
export function compareReplay(actual: unknown, expected: unknown, exact: boolean): void {
  const root = Array.isArray(expected) ? 'nights' : expected && typeof expected === 'object' && 'week' in expected ? 'world' : 'report';
  visit(actual, expected, exact, root, root === 'report' ? 52 : 0);
}

// The keys are the existing Linux expectations, including the CLI report's 16-character prefix.
// A missing or stale reference cannot silently approve a different result on a second platform.
let records: Record<string, unknown> | undefined;
export function expectReplay(value: unknown, digest: string): void {
  const json = typeof value === 'string' ? value : JSON.stringify(value);
  const exact = process.platform === 'linux';
  const hash = (s: string) => sha256Hex(s).slice(0, digest.length);
  if (exact && hash(json) === digest) return;
  records ??= JSON.parse(brotliDecompressSync(readFileSync(join(__dirname, 'replays.json.br'))).toString()) as Record<string, unknown>;
  const ref = records[digest];
  if (!ref || hash(JSON.stringify(ref)) !== digest) throw new Error(`Missing or stale replay reference for ${digest}`);
  compareReplay(JSON.parse(json), ref, exact);
  if (exact) throw new Error(`Replay serialization differs from the Linux recording ${digest}`);
}
