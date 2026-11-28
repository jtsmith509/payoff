/**
 * `sim replay` (brief §7, §6 step 12): re-simulate a recorded run from its
 * identity and check it reproduces exactly: the world fingerprint at every year
 * end up to week W, and week W's events line for line against the recorded
 * events.jsonl (when the run was a full trace). Writes week W's events to
 * `replay-week-W.jsonl` in the run directory.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { constantsHash, type Constants } from '@payoff/constants';
import { DEFAULT_HOOKS, ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, generateWorld, tick, type SimEvent } from '@payoff/engine';
import { fingerprint, identityLine } from './outputs';
import type { RunSummary } from './run';

export interface ReplayResult {
  readonly ok: boolean;
  readonly week: number;
  readonly checks: readonly string[];
  readonly problems: readonly string[];
  readonly events: readonly SimEvent[];
}

export function replay(dir: string, week: number, c: Constants): ReplayResult {
  const summary = JSON.parse(readFileSync(join(dir, 'summary.json'), 'utf8')) as RunSummary;
  const id = summary.identity;
  const problems: string[] = [];
  const checks: string[] = [];
  // The run can only be reproduced by the same engine, rules, scenario and constants.
  if (id.engineVersion !== ENGINE_VERSION) problems.push(`engine version ${id.engineVersion} ≠ this engine's ${ENGINE_VERSION}`);
  if (id.rulesetVersion !== RULESET_VERSION) problems.push(`ruleset ${id.rulesetVersion} ≠ ${RULESET_VERSION}`);
  if (id.scenarioId !== STANDARD_SCENARIO) problems.push(`scenario ${id.scenarioId} is not available (only ${STANDARD_SCENARIO})`);
  if (id.constantsHash !== constantsHash(c)) problems.push(`constants hash ${id.constantsHash.slice(0, 12)}… ≠ the pinned constants' ${constantsHash(c).slice(0, 12)}…`);
  if (!Number.isInteger(week) || week < 1 || week > summary.weeksRun) problems.push(`week ${week} is outside the run (1–${summary.weeksRun})`);
  if (problems.length) return { ok: false, week, checks, problems, events: [] };

  let w = generateWorld(id, c);
  let events: readonly SimEvent[] = [];
  const recorded = new Map(summary.yearHashes.map((h) => [h.week, h.hash]));
  while (w.week < week) {
    const r = tick(w, { constants: c, hooks: DEFAULT_HOOKS });
    w = r.world;
    const expected = recorded.get(w.week);
    if (expected !== undefined) {
      if (fingerprint(w) === expected) checks.push(`world at week ${w.week} matches`);
      else problems.push(`world at week ${w.week} differs from the recorded run`);
    }
    if (w.week === week) events = r.events;
  }
  if (week === summary.weeksRun) {
    if (fingerprint(w) === summary.finalHash) checks.push(`final world matches`);
    else problems.push('final world differs from the recorded run');
  }
  const lines = events.map((e) => JSON.stringify(e));
  const recordedPath = join(dir, 'events.jsonl');
  if (existsSync(recordedPath)) {
    const all = readFileSync(recordedPath, 'utf8').split('\n').filter((l) => l.length > 0).slice(1); // skip the identity line
    const mine = all.filter((l) => (JSON.parse(l) as SimEvent).week === week);
    if (mine.length === lines.length && mine.every((l, k) => l === lines[k])) checks.push(`week ${week}: ${lines.length} events identical to the recording`);
    else problems.push(`week ${week}: events differ from the recording (${lines.length} replayed vs ${mine.length} recorded)`);
  }
  writeFileSync(join(dir, `replay-week-${week}.jsonl`), [JSON.stringify({ type: 'run_identity', ...id }), ...lines].join('\n') + '\n');
  return { ok: problems.length === 0, week, checks, problems, events };
}

export { identityLine };
