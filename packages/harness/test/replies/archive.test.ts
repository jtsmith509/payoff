import { it, expect, afterAll, beforeAll } from 'vitest';
import { DatabaseSync } from 'node:sqlite';
import { join } from 'node:path';
import { copyFileSync, rmSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { writeTrial, readTrial } from '../../src/replies/archive';
import {
  grades,
  modes,
  makeCase,
  issue,
  carry,
  bind,
  project,
  type Session,
  type Copy,
} from '../../src/replies/journal';
import { native } from '../../src/replies/reference';
import { audit } from '../../src/replies/audit';

// Controlled journal inputs for storage tests. The CLI supplies the real
// browser evidence separately. No fabricated copy is shipped as observation.
const root = mkdtempSync(join(tmpdir(), 'payoff-wh06-'));
let saved: Awaited<ReturnType<typeof writeTrial>>;
function controls(x: Session): Copy {
  const { mode: m } = x,
    plan = m === 'ahead' || m === 'pause';
  const ids =
    m === 'manual'
      ? ['refusal-pay', 'refusal-change_finish', 'refusal-threaten', 'refusal-call_bluff']
      : plan
        ? ['play-go']
        : ['delegate-run', 'accept-rest'];
  return {
    html: 'unit',
    text: 'unit',
    buttons: ids.map((id) => ({ id, label: id, enabled: true, recommended: id === 'refusal-threaten' })),
    target: plan ? '24' : null,
    pause: plan ? m === 'pause' : null,
  };
}
beforeAll(async () => {
  saved = await writeTrial(root, async (push) => {
    let xs = modes.flatMap((m) => grades.map((g) => makeCase(m, g)));
    await push(1, xs);
    for (const x of xs) x.issues.push(issue(x, controls(x), 2));
    await push(2, xs);
    for (const x of xs)
      x.confirm = {
        issue: x.id + '/A',
        at: 3,
        recipient: 'Player',
        version: x.offer.id,
        visible: 'unit',
        buttons: controls(x).buttons,
      };
    await push(3, xs);
    for (const x of xs) if (x.mode === 'manual') x.issues.push(issue(x, controls(x), 4));
    xs = await push(4, xs);
    for (const x of xs) {
      const k = x.opening.decision.key,
        m = x.mode,
        p = { site: 'wh06:policy', key: k, proposal: x.opening.decision.proposal };
      const trace =
        m === 'manual'
          ? [{ site: 'wh06:manual', key: k }]
          : m === 'delegate'
            ? [{ site: 'wh06:delegate', run: false }, p]
            : [{ site: 'wh06:ahead', target: 24, pause: m === 'pause' }, ...(m === 'pause' ? [] : [p])];
      const button = m === 'manual' ? 'refusal-threaten' : m === 'delegate' ? 'accept-rest' : 'play-go';
      x.input = {
        trace,
        click: { issue: x.id + '/A', button, trusted: true },
        stop: m === 'pause' ? 'Paused in Week 23 · unit' : null,
        answers: m === 'pause' ? x.opening.answers : native(x.opening, m).answers,
      };
      x.binding = bind(x);
    }
    xs = await push(5, xs);
    for (const x of xs) {
      if (x.mode === 'manual') x.carry = carry(x, x.opening);
      if (x.mode === 'manual' || x.mode === 'delegate') {
        const mine = x.mode === 'manual' && x.grade === 51,
          label = mine ? 'yours' : 'office';
        x.ready = {
          label,
          visible: label,
          html: 'unit',
          rows: [{ mine, key: x.offer.key, what: 'Refusal by The Sabre', detail: 'unit' }],
        };
      }
    }
    await push(6, xs);
    for (const x of xs) if (x.mode !== 'pause') x.result = native(x.opening, x.mode).result;
    await push(7, xs);
  });
}, 30000);
afterAll(() => rmSync(root, { recursive: true, force: true }));
it('preserves distinct issue, draft and settlement cutoffs from sealed files', async () => {
  const early = await readTrial(saved.interrupted, 4);
  expect(early.sessions.every((x) => !x.input && !x.binding && !x.result)).toBe(true);
  const pending = await readTrial(saved.draft, 5);
  expect(pending.sessions.every((x) => project(x) === null)).toBe(true);
  expect(pending.sessions[0]!.binding?.submission?.inReplyTo).toBe('manual-49/A');
  const copy = join(root, 'detached.sqlite');
  copyFileSync(saved.snapshot, copy);
  const end = await readTrial(copy);
  expect(end.sessions).toEqual(saved.sessions);
  expect(end.sessions.filter((x) => x.result)).toHaveLength(6);
  expect(project(end.sessions[0]!)).toEqual(project(end.sessions[1]!));
  expect(project(end.sessions[2]!)?.options.every((r) => !r.recommended && !r.displayed)).toBe(true);
  expect(end.sessions[6]!.result).toBeNull();
  await expect(readTrial(saved.draft)).rejects.toThrow();
});
it('rejects lost, fabricated and crossed records, even if the submitted value is unchanged', () => {
  const attacks: ((t: Session[]) => void)[] = [
    (t) => {
      t[0]!.carry!.issue = 'manual-49/B';
    },
    (t) => {
      t[0]!.carry!.from = 'manual-51/reply';
    },
    (t) => {
      t[0]!.binding!.submission!.controller = 'Office';
    },
    (t) => {
      t[0]!.ready!.label = 'yours';
    },
    (t) => {
      t[0]!.offer.terms.payoffCost++;
    },
    (t) => {
      t[0]!.offer.trusted = 'other';
    },
    (t) => {
      t[0]!.binding!.submission!.acceptedAdvice = true;
    },
    (t) => {
      t[1]!.confirm = null;
    },
    (t) => {
      t[2]!.binding!.handoff = null;
    },
    (t) => {
      t[3]!.binding!.submission!.inReplyTo = t[3]!.id + '/A';
    },
    (t) => {
      t[3]!.input!.trace.pop();
    },
    (t) => {
      t[4]!.binding!.submission!.response = 'pay';
    },
    (t) => {
      t[4]!.binding!.handoff!.scope = 'all';
    },
    (t) => {
      t[5]!.result = t[4]!.result;
    },
    (t) => {
      t[6]!.result = t[0]!.result;
    },
    (t) => {
      t[7]!.binding!.submission = t[1]!.binding!.submission;
    },
    (t) => {
      t.pop();
    },
  ];
  for (const alter of attacks) {
    const bad = structuredClone(saved.sessions);
    alter(bad);
    expect(() => audit(bad, 7), String(alter)).toThrow(/WH06 rejected/);
  }
});
it('refuses missing receipts, altered confirmations, draft use and disclosure of protected evidence', async () => {
  for (const sql of [
    "DELETE FROM evidence WHERE address='manual-49/ready'",
    "UPDATE evidence SET body='{}' WHERE address='manual-51/render'",
    "UPDATE evidence SET release='visible' WHERE address='delegate-51/reply'",
    "UPDATE evidence SET body='{}' WHERE address='manual-49/use'",
    "UPDATE points SET body='{}' WHERE n=5",
  ]) {
    const p = join(root, 'bad.sqlite');
    copyFileSync(saved.snapshot, p);
    const db = new DatabaseSync(p);
    try {
      expect(db.prepare(sql).run().changes).toBe(1);
    } finally {
      db.close();
    }
    await expect(readTrial(p)).rejects.toThrow();
  }
});
