/** The exact text opened or last written is the revision, including for older drafts.
 * A failed read is distinct from an empty slot. Only a successful change advances the revision. */
export function draftChange(expected: string | null, current: string | null | undefined, next: string | null) {
  if (current === undefined) return 'unavailable';
  if (current !== expected) return 'conflict';
  if (next === current) return 'same';
  return next === null ? 'remove' : 'write';
}
