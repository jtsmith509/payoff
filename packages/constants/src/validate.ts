import type { ConstantRelation, ConstantSpec } from './schema';

export class ConstantsValidationError extends Error {
  readonly problems: readonly string[];
  constructor(problems: readonly string[]) {
    super(`Invalid constants (${problems.length} problem${problems.length === 1 ? '' : 's'}):\n  - ${problems.join('\n  - ')}`);
    this.name = 'ConstantsValidationError';
    this.problems = problems;
  }
}

/**
 * Validate a raw constants object against a schema. Every problem is collected
 * and reported together; any problem is fatal (brief §4).
 *
 * Checks: not an object; missing keys; unknown keys (likely typos); non-numeric,
 * NaN or infinite values; out-of-range values; inverted relations.
 */
export function validateAgainstSchema<K extends string>(
  raw: unknown,
  schema: Readonly<Record<K, ConstantSpec>>,
  relations: readonly ConstantRelation<K>[],
): Readonly<Record<K, number>> {
  const problems: string[] = [];
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new ConstantsValidationError(['constants must be a JSON object of key → number']);
  }
  const obj = raw as Record<string, unknown>;
  const keys = Object.keys(schema).sort() as K[];
  const out = {} as Record<K, number>;

  for (const key of keys) {
    const spec = schema[key];
    if (!Object.prototype.hasOwnProperty.call(obj, key)) {
      problems.push(`missing key ${key} (spec §${spec.section})`);
      continue;
    }
    const v = obj[key];
    if (typeof v !== 'number' || !Number.isFinite(v)) {
      problems.push(`${key} must be a finite number, got ${JSON.stringify(v) ?? String(v)}`);
      continue;
    }
    if (spec.integer && !Number.isInteger(v)) {
      problems.push(`${key} = ${v} must be a whole number`);
      continue;
    }
    if (v < spec.min || v > spec.max) {
      problems.push(`${key} = ${v} is out of range [${spec.min}, ${spec.max}]`);
      continue;
    }
    out[key] = v;
  }
  for (const key of Object.keys(obj).sort()) {
    if (!Object.prototype.hasOwnProperty.call(schema, key)) {
      problems.push(`unknown key ${key} (not in the constants schema)`);
    }
  }
  for (const rel of relations) {
    const lo = out[rel.lower];
    const hi = out[rel.upper];
    if (lo === undefined || hi === undefined) continue; // already reported above
    const ok = rel.strict ? lo < hi : lo <= hi;
    if (!ok) {
      problems.push(`inverted: ${rel.lower} (${lo}) must be ${rel.strict ? '<' : '≤'} ${rel.upper} (${hi}) — ${rel.note}`);
    }
  }
  if (problems.length > 0) throw new ConstantsValidationError(problems);
  return Object.freeze(out);
}
