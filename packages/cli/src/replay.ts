/**
 * `sim replay` (brief §7, §6 step 12): re-simulate a recorded run from its identity up to week W and check
 * what can be checked against the recording:
 *   - the closing-state digest of every week 1..W (summary.json `weekDigests`),
 *   - the full world fingerprint at every year end up to W, and at the end of the run,
 *   - week W's events line for line (when the run was a full trace).
 * Results are split into what was *verified* (compared with the recording and equal) and what was only
 * *reconstructed* (produced, with nothing recorded to compare it to) (Codex review #6). Writes, in the run
 * directory:
 *   replay-week-W.jsonl        week W's events
 *   replay-week-W-world.json   the reconstructed world at the close of week W
 *   replay-week-W.json         the manifest: identity, both runtimes, verified, reconstructed, warnings, problems
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { constantsHash, type Constants } from '@payoff/constants';
import { DEFAULT_HOOKS, ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, generateWorld, tick, type SimEvent, type World } from '@payoff/engine';
import { closingDigest, currentRuntime, fingerprint, identityLine, type Runtime } from './outputs';
import type { RunRuntime, RunSummary } from './run';

export interface ReplayResult {
  /** No comparison failed (and the run could be replayed at all). */
  readonly ok: boolean;
  /** Both week W's closing state and its events were compared with the recording and matched. */
  readonly verified: boolean;
  readonly week: number;
  /** Comparisons against the recording that matched. */
  readonly checks: readonly string[];
  /** Outputs produced with nothing recorded to compare them to. */
  readonly reconstructed: readonly string[];
  /** Things that weaken the result without failing it (a different runtime, an older recording). */
  readonly warnings: readonly string[];
  readonly problems: readonly string[];
  readonly events: readonly SimEvent[];
  /** The reconstructed world at the close of week W (null if the run could not be replayed). */
  readonly world: World | null;
}

const runtimeLine = (r: Runtime) => `node ${r.node} (V8 ${r.v8}) ${r.platform}-${r.arch}`;

export function replay(dir: string, week: number, c: Constants): ReplayResult {
  const summary = JSON.parse(readFileSync(join(dir, 'summary.json'), 'utf8')) as RunSummary;
  const id = summary.identity;
  const problems: string[] = [];
  const checks: string[] = [];
  const reconstructed: string[] = [];
  const warnings: string[] = [];
  // The run can only be reproduced by the same engine, rules, scenario and constants.
  if (id.engineVersion !== ENGINE_VERSION) problems.push(`engine version ${id.engineVersion} ≠ this engine's ${ENGINE_VERSION}`);
  if (id.rulesetVersion !== RULESET_VERSION) problems.push(`ruleset ${id.rulesetVersion} ≠ ${RULESET_VERSION}`);
  if (id.scenarioId !== STANDARD_SCENARIO) problems.push(`scenario ${id.scenarioId} is not available (only ${STANDARD_SCENARIO})`);
  if (id.constantsHash !== constantsHash(c)) problems.push(`constants hash ${id.constantsHash.slice(0, 12)}… ≠ the pinned constants' ${constantsHash(c).slice(0, 12)}…`);
  if (!Number.isInteger(week) || week < 1 || week > summary.weeksRun) problems.push(`week ${week} is outside the run (1–${summary.weeksRun})`);
  if (problems.length) return { ok: false, verified: false, week, checks, reconstructed, warnings, problems, events: [], world: null };

  // Float results can differ between JavaScript runtimes; a mismatch doesn't fail the replay but is reported.
  const here = currentRuntime();
  const runtimePath = join(dir, 'runtime.json');
  const recordedRuntime = existsSync(runtimePath) ? (JSON.parse(readFileSync(runtimePath, 'utf8')) as RunRuntime).runtime : null;
  if (!recordedRuntime) warnings.push('the recording has no runtime.json: the runtime it was made on is unknown');
  else if (runtimeLine(recordedRuntime) !== runtimeLine(here)) warnings.push(`recorded on ${runtimeLine(recordedRuntime)}, replayed on ${runtimeLine(here)}: a difference may be the runtime's, not the engine's`);

  const digests = summary.weekDigests ?? [];
  if (digests.length < week) warnings.push(`the recording has no closing-state digests${digests.length ? ` past week ${digests.length}` : ''}: only year-end worlds can be checked`);
  let w = generateWorld(id, c);
  let events: readonly SimEvent[] = [];
  const recorded = new Map(summary.yearHashes.map((h) => [h.week, h.hash]));
  let digestsChecked = 0;
  let firstDigestMismatch: number | null = null;
  while (w.week < week) {
    const r = tick(w, { constants: c, hooks: DEFAULT_HOOKS });
    w = r.world;
    const d = digests[w.week - 1];
    if (d !== undefined) {
      digestsChecked++;
      if (closingDigest(w) !== d && firstDigestMismatch === null) firstDigestMismatch = w.week;
    }
    const expected = recorded.get(w.week);
    if (expected !== undefined) {
      if (fingerprint(w) === expected) checks.push(`world at week ${w.week} matches`);
      else problems.push(`world at week ${w.week} differs from the recorded run`);
    }
    if (w.week === week) events = r.events;
  }
  if (firstDigestMismatch !== null) problems.push(`closing state first differs from the recording at week ${firstDigestMismatch}`);
  else if (digestsChecked > 0) checks.push(`closing state of weeks ${week - digestsChecked + 1}–${week} matches the recorded digests`);
  const closingVerifiedByDigest = firstDigestMismatch === null && digests[week - 1] !== undefined;
  if (week === summary.weeksRun) {
    if (fingerprint(w) === summary.finalHash) checks.push(`final world matches`);
    else problems.push('final world differs from the recorded run');
  }
  const closingVerified = closingVerifiedByDigest || (recorded.get(week) !== undefined && !problems.some((p) => p.startsWith(`world at week ${week} `)));
  if (!closingVerified) reconstructed.push(`world at the close of week ${week} (no recorded digest or fingerprint for that week)`);

  const lines = events.map((e) => JSON.stringify(e));
  const recordedPath = join(dir, 'events.jsonl');
  let eventsVerified = false;
  if (existsSync(recordedPath)) {
    const all = readFileSync(recordedPath, 'utf8').split('\n').filter((l) => l.length > 0).slice(1); // skip the identity line
    const mine = all.filter((l) => (JSON.parse(l) as SimEvent).week === week);
    if (mine.length === lines.length && mine.every((l, k) => l === lines[k])) { checks.push(`week ${week}: ${lines.length} events identical to the recording`); eventsVerified = true; }
    else problems.push(`week ${week}: events differ from the recording (${lines.length} replayed vs ${mine.length} recorded)`);
  } else reconstructed.push(`week ${week}'s ${lines.length} events (summary-mode run: no events.jsonl to compare against)`);

  const ok = problems.length === 0;
  const verified = ok && closingVerified && eventsVerified;
  writeFileSync(join(dir, `replay-week-${week}.jsonl`), [JSON.stringify({ type: 'run_identity', ...id }), ...lines].join('\n') + '\n');
  writeFileSync(join(dir, `replay-week-${week}-world.json`), JSON.stringify(w) + '\n');
  const manifest = {
    identity: id, week, ok, verified, closingDigest: closingDigest(w), fingerprint: fingerprint(w),
    recordedRuntime, replayRuntime: here, checks, reconstructed, warnings, problems,
  };
  writeFileSync(join(dir, `replay-week-${week}.json`), JSON.stringify(manifest, null, 2) + '\n');
  return { ok, verified, week, checks, reconstructed, warnings, problems, events, world: w };
}

export { identityLine };
