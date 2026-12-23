/** Q6 only. No game entry point sets a trial. Each CLI worker runs one synchronous career at a time. */
export type EarlyTrial = { move: number } | { relief: number } | { opener: number };
export let earlyTrial: EarlyTrial | undefined;
export function withEarlyTrial<T>(trial: EarlyTrial | undefined, run: () => T): T {
  const previous = earlyTrial;
  try {
    earlyTrial = trial;
    return run();
  } finally {
    earlyTrial = previous;
  }
}
