import pinnedRaw from '../constants.json' with { type: 'json' };
import { CONSTANT_RELATIONS, CONSTANT_SCHEMA, type ConstantKey, type Constants } from './schema';
import { sha256Hex } from './sha256';
import { validateAgainstSchema } from './validate';

export { CONSTANT_RELATIONS, CONSTANT_SCHEMA, type ConstantKey, type ConstantRelation, type ConstantSpec, type Constants } from './schema';
export { ConstantsValidationError, validateAgainstSchema } from './validate';
export { sha256Hex } from './sha256';
export { renderConstantsMarkdown } from './markdown';

/** The constants file shipped with this build (parsed JSON, not yet validated). */
export const PINNED_CONSTANTS_RAW: unknown = pinnedRaw;

/** Validate a raw constants object against the real schema. Throws ConstantsValidationError on any problem. */
export function validateConstants(raw: unknown): Constants {
  return validateAgainstSchema(raw, CONSTANT_SCHEMA, CONSTANT_RELATIONS);
}

/** Load and validate the pinned constants. */
export function loadPinnedConstants(): Constants {
  return validateConstants(PINNED_CONSTANTS_RAW);
}

/** Canonical form for hashing: keys sorted, numbers in JS shortest round-trip form. */
export function canonicalConstantsJson(c: Constants): string {
  const keys = (Object.keys(c) as ConstantKey[]).sort();
  return '{' + keys.map((k) => `${JSON.stringify(k)}:${JSON.stringify(c[k])}`).join(',') + '}';
}

/** The constants hash recorded in every run identity (brief §3.3): SHA-256 of the canonical JSON. */
export function constantsHash(c: Constants): string {
  return sha256Hex(canonicalConstantsJson(c));
}
