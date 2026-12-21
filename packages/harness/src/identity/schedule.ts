import { referenceVersion } from '../history-trial/baseline';
import { isDeepStrictEqual } from 'node:util';
import { calendarOf, weekNights, type NightPlan } from '@payoff/engine';

export function check(ok: unknown, reason: string): asserts ok {
  if (!ok) throw Error('WH02 rejected · ' + reason);
}
export function equal(actual: unknown, expected: unknown, why: string) {
  check(isDeepStrictEqual(actual, expected), why);
}

// Two controlled host registrations, each backed by a separate single-promotion
// simulation. Neither a local P1 alias nor a promotion's display name is a key.
export const hosts = { A: { key: 'office-A', seed: 19688 }, B: { key: 'office-B', seed: 19689 } } as const;
export type Host = keyof typeof hosts;
export type Branch = 'main' | 'remade' | 'edited' | 'calendar';
export type Slot = NightPlan['card'];
export const cases = [
  { branch: 'main', host: 'A', week: 4 },
  { branch: 'main', host: 'B', week: 4 },
  { branch: 'main', host: 'A', week: 51 },
  { branch: 'remade', host: 'A', week: 4 },
  { branch: 'edited', host: 'A', week: 4 },
] as const;
export type Case = (typeof cases)[number];
export function scope(x: { branch: Branch; host: Host; week: number }) {
  return x.branch + '/' + hosts[x.host].key + '/w' + x.week;
}
const calendarVersion = `${referenceVersion}` as const;
type Change = 'cancel' | 'reinstate' | 'relocate';
export type Assignment = {
  branch: Branch;
  host: Host;
  week: number;
  slot: Slot;
  kind: NightPlan['cardKind'];
  identity: string;
  bill: string;
  id: string;
  revision: number;
  previous: string | null;
  calendarVersion: typeof calendarVersion;
  status: 'planned' | 'canceled';
  action: 'schedule_assignment' | Change;
  relocation: number | null;
  dates: (NightPlan & { key: string })[];
};
function assign(
  branch: Branch,
  host: Host,
  week: number,
  slot: Slot,
  prior?: Assignment,
  action: Assignment['action'] = 'schedule_assignment',
  town: number | null = null,
): Assignment {
  check(
    Object.hasOwn(hosts, host) && ['main', 'remade', 'edited', 'calendar'].includes(branch),
    'unregistered host or branch',
  );
  check(prior ? action !== 'schedule_assignment' : action === 'schedule_assignment', 'assignment predecessor');
  if (prior)
    check(
      prior.status === 'canceled' ? action === 'reinstate' : action === 'cancel' || action === 'relocate',
      'invalid transition',
    );
  check(
    action === 'relocate' ? Number.isInteger(town) && town !== null && town >= 0 && town < 5 : town === null,
    'relocation',
  );
  const relocation = town ?? prior?.relocation ?? null;
  const cal = calendarOf(relocation === null ? {} : { saturdays: [{ week, townIndex: relocation }] }, week);
  check(!(cal.isTentpole && relocation !== null), 'tentpole relocation');
  const nights = weekNights(cal).filter((n) => n.card === slot);
  check(nights.length > 0, 'unscheduled bill');
  const identity = hosts[host].key + '/w' + week + '/' + slot;
  const bill = branch + '/' + identity;
  const revision = (prior?.revision ?? 0) + 1;
  // Loop dates in this calendar are fixed to their towns. A moved Saturday
  // keeps its engagement. A displaced loop date leaves the revised coverage.
  const dates = nights.map((n) => ({ ...n, key: bill + '/date/' + n.day }));
  return {
    branch,
    host,
    week,
    slot,
    kind: nights[0]!.cardKind,
    identity,
    bill,
    id: bill + '/r' + revision,
    revision,
    previous: prior?.id ?? null,
    action,
    calendarVersion,
    status: action === 'cancel' ? 'canceled' : 'planned',
    relocation,
    dates,
  };
}
export function validateSchedule(rows: Assignment[]) {
  const latest = new Map<string, Assignment>();
  for (const row of rows) {
    const prev = latest.get(row.bill);
    equal(
      row,
      assign(
        row.branch,
        row.host,
        row.week,
        row.slot,
        prev,
        row.action,
        row.action === 'relocate' ? row.relocation : null,
      ),
      'schedule lineage',
    );
    if (prev) equal([prev.branch, prev.identity, prev.bill], [row.branch, row.identity, row.bill], 'assignment carry');
    latest.set(row.bill, row);
  }
  return latest;
}
export class Scheduler {
  readonly rows: Assignment[];
  private latest: Map<string, Assignment>;
  constructor(rows: Assignment[] = []) {
    this.rows = structuredClone(rows);
    this.latest = validateSchedule(this.rows);
  }
  issue(branch: Branch, host: Host, week: number, slot: Slot) {
    const candidate = assign(branch, host, week, slot);
    const active = this.latest.get(candidate.bill);
    if (active) return active;
    this.rows.push(candidate);
    this.latest.set(candidate.bill, candidate);
    return candidate;
  }
  change(prev: Assignment, action: Change, town: number | null = null) {
    equal(this.latest.get(prev.bill), prev, 'stale schedule revision');
    const row = assign(prev.branch, prev.host, prev.week, prev.slot, prev, action, town);
    this.rows.push(row);
    this.latest.set(row.bill, row);
    return row;
  }
}
export function calendarTrial() {
  const s = new Scheduler();
  for (const { branch, host, week } of cases) {
    s.issue(branch, host, week, 'loop');
    const big = s.issue(branch, host, week, 'big');
    if (branch === 'edited') s.change(s.change(big, 'cancel'), 'reinstate');
  }
  s.change(s.issue('calendar', 'A', 8, 'big'), 'cancel');
  const loop = s.issue('calendar', 'A', 12, 'loop');
  const big = s.issue('calendar', 'A', 12, 'big');
  s.change(loop, 'relocate', 3);
  s.change(big, 'relocate', 3);
  return s.rows;
}
export function forCase(rows: Assignment[], plan: Case) {
  const latest = validateSchedule(rows);
  const find = (slot: Slot) => {
    const r = latest.get(scope(plan) + '/' + slot);
    check(r?.status === 'planned', 'inactive assignment');
    return r;
  };
  return { loop: find('loop'), big: find('big') };
}
