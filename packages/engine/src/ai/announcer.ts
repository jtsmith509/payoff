import type { Constants } from '@payoff/constants';
import { defineEntry } from '../registry/types';
import type { Alignment } from '../model/types';

/**
 * The announcer sets each wrestler's alignment at debut (spec §7.3), from his
 * own estimates of Face and Heel aptitude (§1.6, skill = Framing): argmax of the
 * two; ties go to whichever side keeps the roster closer to 50/50; the roster
 * is held within 40–60% faces. No turns in M1.
 */
export const FACE_SHARE_MIN = 0.4;
export const FACE_SHARE_MAX = 0.6;

export interface AlignmentCandidate {
  readonly id: string;
  readonly estFace: number;
  readonly estHeel: number;
}

/** Face-count bounds for a roster of n: [ceil(0.4 n), floor(0.6 n)]. */
export function faceBounds(n: number): [number, number] {
  return [Math.ceil(FACE_SHARE_MIN * n - 1e-9), Math.floor(FACE_SHARE_MAX * n + 1e-9)];
}

/**
 * Assign alignments to a batch debuting together (the starting roster), joining
 * an existing roster with `existingFaces` of `existingTotal`.
 * 1. Each candidate, in ID order, takes the side with the higher estimate; a tie
 *    goes to the side that keeps the running roster closer to 50/50 (face if level).
 * 2. If the whole roster's face count is outside the bounds, flip candidates from
 *    the majority side with the smallest estimate margin (ties by ID) until it is
 *    inside. [override O29] A roster of 1 or 3 has no count within 40–60%; it is
 *    held as close to 50/50 as possible instead (otherwise the flips never end).
 */
export function assignDebutAlignments(candidates: readonly AlignmentCandidate[], existingFaces = 0, existingTotal = 0): Record<string, Alignment> {
  const sorted = [...candidates].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const out: Record<string, Alignment> = {};
  let faces = existingFaces;
  let total = existingTotal;
  for (const cnd of sorted) {
    let side: Alignment;
    if (cnd.estFace > cnd.estHeel) side = 'face';
    else if (cnd.estHeel > cnd.estFace) side = 'heel';
    else side = faces * 2 <= total ? 'face' : 'heel';
    out[cnd.id] = side;
    total++;
    if (side === 'face') faces++;
  }
  let [lo, hi] = faceBounds(total);
  // A roster of 1 or 3 has no face count within 40–60% (n = 3: [2, 1]); hold it as close to 50/50 as it can be.
  if (lo > hi) [lo, hi] = [Math.floor(total / 2), Math.ceil(total / 2)];
  const margin = (x: AlignmentCandidate) => Math.abs(x.estFace - x.estHeel);
  // Each flip moves the face count one step toward the band and never back, so at most one flip per candidate.
  for (let guard = 0; (faces < lo || faces > hi) && guard <= sorted.length; guard++) {
    const from: Alignment = faces > hi ? 'face' : 'heel';
    const pool = sorted.filter((x) => out[x.id] === from).sort((a, b) => margin(a) - margin(b) || (a.id < b.id ? -1 : 1));
    const flip = pool[0];
    if (!flip) break; // the existing roster alone is outside the band; nothing in this batch can fix it
    out[flip.id] = from === 'face' ? 'heel' : 'face';
    faces += from === 'face' ? -1 : 1;
  }
  return out;
}

type In = { candidates: AlignmentCandidate[]; existingFaces?: number; existingTotal?: number };

export const debutAlignmentEntry = defineEntry<In, Record<string, Alignment>>({
  id: 'ai.announcer.debut_alignment',
  specSection: '7.3',
  description: "The announcer makes each debuting wrestler a face or a heel by his own estimates, keeping the roster between 40% and 60% faces.",
  formulaText: [
    'side = argmax(estimated Face, estimated Heel)  (estimates per §1.6, skill = Framing)',
    'tie → the side that keeps the roster closer to 50/50',
    'roster held within 40–60% faces: flip the smallest-margin wrestlers from the majority side  [override O29]',
  ].join('\n'),
  constants: [],
  compute: ({ candidates, existingFaces, existingTotal }: In, _c: Constants) => assignDebutAlignments(candidates, existingFaces ?? 0, existingTotal ?? 0),
  boundaryCases: [
    {
      input: { candidates: [{ id: 'C', estFace: 60, estHeel: 40 }], existingFaces: 2, existingTotal: 2 },
      expected: { C: 'heel' },
      note: 'a roster of 3 has no face count within 40–60%: held near 50/50 (2 faces of 3 at most), so the face-leaning arrival flips (no endless loop)',
    },
    {
      input: { candidates: [{ id: 'C', estFace: 60, estHeel: 40 }], existingFaces: 1, existingTotal: 2 },
      expected: { C: 'face' },
      note: 'a roster of 3 with 2 faces is as close to 50/50 as it can be',
    },
    {
      input: { candidates: [{ id: 'A', estFace: 40, estHeel: 60 }] },
      expected: { A: 'heel' },
      note: 'a roster of 1 takes his better side',
    },
    {
      input: { candidates: [{ id: 'A', estFace: 60, estHeel: 40 }, { id: 'B', estFace: 30, estHeel: 50 }] },
      expected: { A: 'face', B: 'heel' },
      note: 'each takes his better side',
    },
    {
      input: { candidates: [{ id: 'A', estFace: 50, estHeel: 50 }, { id: 'B', estFace: 50, estHeel: 50 }] },
      expected: { A: 'face', B: 'heel' },
      note: 'ties balance the roster',
    },
    {
      input: { candidates: ['A', 'B', 'C', 'D', 'E'].map((id, i) => ({ id, estFace: 60 + i, estHeel: 40 })) },
      expected: { A: 'heel', B: 'heel', C: 'face', D: 'face', E: 'face' },
      note: 'all five lean face: the two smallest margins flip to heel (3 faces = 60%)',
    },
    {
      input: { candidates: [{ id: 'X', estFace: 70, estHeel: 20 }], existingFaces: 6, existingTotal: 10 },
      expected: { X: 'heel' },
      note: 'joining a 60%-face roster, a 7th face would make 64%: he debuts as a heel',
    },
  ],
});
