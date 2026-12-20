import { bind, carry, grades, issue, modes, project, referenceRule, version, type Session } from './journal';
import { check, equal } from './reference';

export function validate(x: Session, n: number) {
  const { mode, opening, confirm, offer, input, binding, result, ready } = x;
  const manual = mode === 'manual',
    paused = mode === 'pause',
    key = 'refusal:C23-L-6:W08';
  equal(x.id, mode + '-' + x.grade, 'scope');
  equal(
    [
      opening.world.week,
      opening.world.identity.seed,
      opening.decision.key,
      opening.decision.situation.doBusiness,
      opening.decision.situation.reliability,
      opening.world.promotion!.staff.owner.archetype,
    ],
    [22, 1950, key, x.grade, 'doubts', 'old_schooler'],
    'fixture',
  );
  const { doBusiness, ...terms } = opening.decision.situation;
  equal(terms, opening.terms, 'permitted terms');
  equal(opening.decision.proposal, doBusiness === 49 ? 'threaten' : 'call_bluff', 'pinned legacy policy');
  equal(offer, version(x.id, opening, manual), 'issued version');
  equal(x.issues.length, n < 2 ? 0 : manual && n >= 4 ? 2 : 1, 'copy inventory');
  for (const [i, p] of x.issues.entries()) equal(p, issue(x, p.copy, i ? 4 : 2), 'copy scope');
  if (x.issues.length === 2) equal(x.issues[0]!.copy, x.issues[1]!.copy, 'redisplay terms');
  if (n >= 3) {
    const a = x.issues[0]!;
    check(confirm && confirm.visible.length > 0, 'confirmed issue');
    equal(
      [confirm.issue, confirm.at, confirm.version, confirm.recipient, confirm.buttons],
      [a.id, 3, a.version, a.recipient, a.copy.buttons],
      'confirmation',
    );
  } else equal(confirm, null, 'premature display');
  if (n < 5) equal([input, binding], [null, null], 'premature input');
  else equal(binding, bind(x), 'authority or submission');
  if (n >= 6 && manual) equal(x.carry, carry(x, opening), 'original reply mapping');
  else equal(x.carry, null, 'invented restore');
  if (n >= 6 && (manual || mode === 'delegate')) {
    check(ready, 'missing receipt');
    const rows = ready.rows.filter((r) => r.key === key),
      mine = manual && x.grade === 51;
    equal([rows.length, rows[0]?.mine, ready.label], [1, mine, mine ? 'yours' : 'office'], 'historical receipt');
    check(ready.visible.includes(ready.label), 'visible label');
  } else equal(ready, null, 'invented ready');
  if (n < 7 || paused) {
    equal(result, null, 'unearned settlement');
    equal(project(x), null, 'unearned summary');
    return;
  }
  check(result && binding?.submission, 'missing accepted response');
  const events = result.events.filter((e) => e.type === 'refusal');
  equal(events.length, 1, 'native action count');
  const e = events[0]!;
  equal(
    [
      e.payload.matchId,
      e.payload.wrestlerId,
      e.payload.response,
      e.payload.cost,
      result.world.week,
      Object.keys(result.world.rng).length,
    ],
    ['C23-L-6', 'W08', binding.submission.response, 0, 23, 12],
    'accepted action',
  );
  equal(
    result.ledger.filter((l) => l.account === 'refusal_payoff'),
    [],
    'no payoff',
  );
  equal(
    result.summary.openingCash + result.ledger.reduce((s, l) => s + l.amount, 0),
    result.summary.closingCash,
    'cash',
  );
}
export function audit(xs: Session[], n: number) {
  equal(
    xs.map((x) => x.id),
    modes.flatMap((m) => grades.map((g) => m + '-' + g)),
    'trial order',
  );
  for (const x of xs) validate(x, n);
  for (let i = 0; i < xs.length; i += 2) {
    const a = xs[i]!,
      b = xs[i + 1]!;
    equal(a.offer.terms, b.offer.terms, 'public input parity');
    check(a.offer.trusted !== b.offer.trusted, 'different private contexts');
    if (n >= 3) equal(a.confirm!.visible, b.confirm!.visible, 'visible pair');
    if (n === 7 && a.mode === 'manual') equal(project(a), project(b), 'manual privacy');
  }
  return xs.map((x) => ({
    id: x.id,
    mode: x.mode,
    willingness: x.grade,
    band: x.offer.terms.reliability,
    receipt: x.ready?.label ?? null,
    policy: x.opening.decision.proposal,
    issue: x.binding?.submission?.inReplyTo ?? null,
    authority: x.binding?.handoff?.id ?? null,
    carried: x.carry !== null,
    actual: project(x),
    stop: x.input?.stop ?? null,
    designOnly: x.mode === 'delegate' || x.mode === 'ahead' ? referenceRule(x.offer.terms) : null,
  }));
}
