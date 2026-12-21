import { check, manifest, type Key, type Pack } from './contract';
type Mode = 'omit' | 'drop' | 'replace' | 'cross' | 'release' | 'empty' | 'checkpoint' | 'order';
type Case = { key: Key; title: string; address: string; path: string; mode: Mode; replacement?: unknown };
const cases: Case[] = [];
function change(key: Key, title: string, address: string, path: string, mode: Mode = 'omit', replacement?: unknown) {
  cases.push({ key, title, address, path, mode, ...(mode === 'replace' ? { replacement } : {}) });
}
const tour = (mode: string, date: number, slot: number) => {
  const prefix = 'promotion/19688/' + mode + '/week7/loop/';
  return prefix + 'engagement/' + date + '@' + prefix + 'proposal/' + slot;
};
change('identity', 'Erase a planned cancellation', 'calendar/office-A/w8/big/r2', '', 'drop');
change('identity', 'Lose the previous assignment on reinstatement', 'edited/office-A/w4/big/r3', 'previous');
change('identity', 'Unlink a refusal check from its booking', 'main/office-A/w4/check/E196', 'booking');
change('identity', 'Erase an input to a signature move', 'main/office-A/w4/move/4/Tue/C4-L-1/C0014', 'seed');
change(
  'identity',
  'Lose the version behind an edited appearance',
  'edited/office-A/w4/loop/date/Tue/show@edited/office-A/w4/loop/doc1/booking1',
  'version',
);
change('shadow', 'Erase the caller’s modeled grudge', 'w21/source/call', 'stake');
change('shadow', 'Replace the motive with an explicit null', 'w21/source/call', 'stake', 'replace', null);
change('shadow', 'Hide an unreported draw behind the same outcome', 'w21/source/callDraw', 'u');
change('shadow', 'Drop the caller’s stake from the original event', 'E1298', 'payload.stake');
change('shadow', 'Omit the office’s actual belief', 'w22/source/ownerPolicy', 'beliefs.2.probability');
change('shadow', 'Remove one wrestler’s private input', 'w21/source/finish', 'inputs.0.memory');
change('shadow', 'Lose a zero-valued night index', 'w21/source/gate', 'cardNight');
change('shadow', 'Omit the source of a delivered account', 'IE1298.0@C0001', 'factRef');
change('shadow', 'Make a private report public', 'w21/source/call', '', 'release');
change('shadow', 'Swap two real event positions', 'E1291', '', 'order');
change('shadow', 'Remove the week 13 state checkpoint', 'w13', '', 'checkpoint');
change('shadow', 'Suppress an explicit empty source list', 'w1', '', 'empty');
change('tour-reference', 'Forget how long the bout stayed off the bill', tour('reference', 2, 5), 'removal.through');
change('tour-reference', 'Erase the search that failed', tour('reference', 2, 5), 'removal.failedSearch');
change('tour-carry', 'Erase the substitute’s original selection', tour('carry', 3, 1), 'sides.0.carry.origin');
change('tour-double', 'Drop one side’s eligibility assessment', tour('double', 3, 1), 'sides.1.carry.check');
change('tour-release', 'Erase a discarded provisional selection', tour('release', 2, 2), 'sides.0.selection');
change('tour-stop', 'Remove why the second check was skipped', tour('stop', 2, 1), 'sides.1.stoppedBy');
change('cash', 'Unlink a paid refusal from its assessment', 'paid/books/1883', 'charge');
change('cash', 'Erase the cause of a routine payout', 'shadow/books/1796', 'direct');
change('cash', 'Cross equal payments and both matching receipts', 'both/books/1972', '', 'cross');
change('cash', 'Lose an incident from the assessment', 'both/charge/recovery:W21-Sat/C21-B-2:first', 'incident');
change('cash', 'Lose the proof for a controlled correction', 'link/finding', 'proof');
change('replies', 'Assign a manual reply to the office', 'manual-49/reply', 'controller', 'replace', 'Office');
change('replies', 'Redirect a click to the undelivered copy', 'manual-49/reply', 'inReplyTo', 'replace', 'manual-49/B');
change('replies', 'Erase the render confirmation', 'manual-49/render', '', 'drop');
change('replies', 'Lose the inherited answer link', 'manual-51/carry', 'from');
change('replies', 'Lose the delegated scope', 'delegate-49/handoff', 'scope');
change('replies', 'Remove system authority', 'ahead-51/reply', 'authority');
change('replies', 'Erase the stop that left a choice pending', 'pause-49/pause', '', 'drop');
change('replies', 'Erase a false advice acceptance flag', 'manual-49/reply', 'acceptedAdvice');
change(
  'direction',
  'Reverse the private relationship holder',
  'league/pair/33/007-014',
  'values.0.holder',
  'replace',
  'league/person/007',
);
change('direction', 'Lose the first run behind the restart', 'league/run/E622', 'previous');
change('direction', 'Credit a defense to a vacant belt', 'league/title/E678', 'kind', 'replace', 'defended');
change('direction', 'Lose the inherited baseline', 'import/aggregate', 'baseline');
change('direction', 'Treat missing override evidence as empty', 'import/coverage/27', 'overrides');
change('direction', 'Shorten the proof of the individual end', 'import/term/E128/end', 'proof.3');
export const examples: readonly Case[] = cases;

export function corrupt(original: Pack, t: Case) {
  check(original.key === t.key, 'fault scope');
  const p = { ...original, rows: [...original.rows], ops: [...original.ops] };
  const i = p.rows.findIndex((r) => r.address === t.address);
  const row = p.rows[i];
  check(row, 'missing target ' + t.address);
  function edit(address: string, change: (data: Record<string, unknown>) => void) {
    const k = p.rows.findIndex((r) => r.address === address);
    const v = p.rows[k]!;
    const data = JSON.parse(v.body);
    change(data);
    p.rows[k] = { ...v, body: JSON.stringify(data) };
    check(p.rows[k]!.body !== v.body, 'no change ' + address);
  }
  switch (t.mode) {
    case 'omit':
    case 'replace':
      edit(t.address, (data) => {
        const path = t.path.split('.'),
          field = path.pop()!;
        const target = path.reduce<object>((a, b) => {
          const value = Reflect.get(a, b);
          check(value && typeof value === 'object', 'invalid path');
          return value;
        }, data);
        check(Object.hasOwn(target, field), 'missing target ' + t.path);
        if (t.mode === 'replace') Reflect.set(target, field, t.replacement);
        else if (Array.isArray(target)) target.splice(Number(field), 1);
        else Reflect.deleteProperty(target, field);
      });
      break;
    case 'release':
      p.rows[i] = { ...row, release: 'public' };
      break;
    case 'drop':
      p.rows.splice(i, 1);
      break;
    case 'order': {
      const b = p.rows[i + 1]!;
      p.rows[i] = { ...b, pos: row.pos };
      p.rows[i + 1] = { ...row, pos: b.pos };
      break;
    }
    case 'checkpoint': {
      const old = p.ops[row.n - 1]!;
      check(old.point, 'not a checkpoint');
      p.ops[row.n - 1] = { ...old, point: null };
      break;
    }
    case 'cross': {
      const paths = ['both/books/1972', 'both/books/1973'];
      const pay = paths.map((k) => JSON.parse(original.rows.find((r) => r.address === k)!.body));
      check(pay[0].line.amount === pay[1].line.amount && pay[0].charge !== pay[1].charge, 'equal postings');
      paths.forEach((id, n) => {
        const other = pay[1 - n];
        edit(id, (d) => {
          d.charge = other.charge;
        });
        edit(other.charge + '/receipt', (d) => {
          d.posting = id;
          d.seq = pay[n].line.seq;
        });
      });
      break;
    }
    case 'empty':
      break;
  }
  // Let the damaged writer regenerate counts and digests. Its own declaration
  // can agree with every surviving record and still be incomplete.
  const index = manifest(p);
  if (t.mode === 'empty') {
    const j = index.findIndex((x) => x.n === row.n && x.family === 'source' && x.count === 0);
    check(j >= 0, 'no empty inventory');
    index.splice(j, 1);
  }
  return { p, index };
}
