# Underpay Raise Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** An underpaid wrestler is settled from the Underpaid mark itself, and the Office lists everyone who needs it.

**Architecture:** The words and the choice of fix go in a pure module, `packages/web/src/underpay-copy.ts`, so they're
unit-tested. `main.ts` wires them into the Roster's deal cell, the Office's talent row and the Talent help card. Every
control calls the existing `talentRaise(id)`, so the row chip, the fold and the Office list share one draft.

**Tech Stack:** TypeScript, the page's `h()` DOM helper, vitest, the Playwright smoke suite (`test-browser/smoke.cjs`).

**Spec:** `docs/superpowers/specs/2026-12-11-underpay-raise-design.md`

## Global Constraints

- No engine change. A raise stays D163's; `canRaise` and the raise's terms are unchanged.
- Every raise control calls `talentRaise(id)`. Element ids: row chip `raise-${id}` (unchanged), fold
  `raise-fold-${id}`, Office list `raise-office-${id}`, the Office list itself `underpaid-list`.
- The sentence "Raise him at the Office to settle it." is gone.
- Money is in cents throughout (`dollars(cents)`).
- House style D208: values on the screen, how it works in the help card.

## Review Focus

- A wrestler released this week: every Raise control is disabled with the release title, as the row chip is today.
- Hard level: no dollar figure anywhere in the fold or the Office list.
- A wrestler who's away (injured) or leaving: no button and no "next week" promise; only the why.
- Raised, then Undo from a different control: all three controls show the same state.
- Nobody underpaid: no Office list, no empty heading.

---

### Task 1: The words and the choice of fix

**Files:**
- Create: `packages/web/src/underpay-copy.ts`
- Test: `packages/web/test/underpay-copy.test.ts`

**Interfaces:**
- Produces:
  - `type UnderpayFix = 'raise' | 'next-week' | 'renewal' | null`
  - `underpayFix(o: { atOffice: boolean; canRaise: boolean; active: boolean; leaving: boolean; endsWeek: number; week: number; clearWeeks: number }): UnderpayFix`
  - `raiseCostLine(level: 'easy' | 'standard' | 'hard', worth: number, guarantee: number, dollars: (c: number) => string): string`
  - `fixLine(fix: 'next-week' | 'renewal', x: { him: string; His: string }, endsWeekNo: number): string`
  - `RAISE_HELP: HelpSection` (title `Raises`)

- [ ] **Step 1: Write the failing tests**

```ts
import { describe, expect, it } from 'vitest';
import { RAISE_HELP, fixLine, raiseCostLine, underpayFix } from '../src/underpay-copy';

const dollars = (c: number) => `$${Math.round(c / 100).toLocaleString('en-US')}`;
const base = { atOffice: true, canRaise: true, active: true, leaving: false, endsWeek: 40, week: 10, clearWeeks: 4 };

describe('which fix the Underpaid mark offers', () => {
  it('a raise at the Office when he can be raised', () => expect(underpayFix(base)).toBe('raise'));
  it('next week outside the Office', () => expect(underpayFix({ ...base, atOffice: false })).toBe('next-week'));
  it('the renewal when his deal ends within the clear weeks', () => {
    expect(underpayFix({ ...base, canRaise: false, endsWeek: 14 })).toBe('renewal');
    expect(underpayFix({ ...base, atOffice: false, endsWeek: 14 })).toBe('renewal');
  });
  it('nothing for a wrestler away or leaving', () => {
    expect(underpayFix({ ...base, active: false, canRaise: false })).toBeNull();
    expect(underpayFix({ ...base, leaving: true, canRaise: false })).toBeNull();
  });
});

describe('what a raise adds to the payroll', () => {
  it('Easy: a figure', () => expect(raiseCostLine('easy', 7900, 5000, dollars)).toBe('+$29 a week on the payroll, for a year'));
  it('Normal: a range from the worth range, never below zero', () =>
    expect(raiseCostLine('standard', 7900, 5000, dollars)).toBe('+$15–$40 a week on the payroll, for a year'));
  it('Hard: no figure', () => expect(raiseCostLine('hard', 7900, 5000, dollars)).toBe('More on the payroll, for a year'));
});

describe('the fix line when there is no button', () => {
  it('next week', () => expect(fixLine('next-week', { him: 'him', His: 'His' }, 30)).toBe('You can raise him at the Office, at the start of next week.'));
  it('the renewal', () => expect(fixLine('renewal', { him: 'him', His: 'His' }, 30)).toBe('His deal comes up in week 30: settle it at the renewal.'));
});

it('the help card explains a raise', () => {
  expect(RAISE_HELP.title).toBe('Raises');
  expect(RAISE_HELP.text).toMatch(/year/);
  expect(RAISE_HELP.text).toMatch(/settles/);
  expect(RAISE_HELP.text).not.toMatch(/\$/);
});
```

Normal's range: low `max(100, round(worth × 0.85 / 500) × 500)`, high `round(worth × 1.15 / 500) × 500` (as `worthText`
rounds them), each less the guarantee and floored at 0.

- [ ] **Step 2: Run the tests and watch them fail**

Run: `cd packages/web && pnpm -s vitest run test/underpay-copy.test.ts`
Expected: FAIL, "Failed to resolve import ../src/underpay-copy".

- [ ] **Step 3: Implement `underpay-copy.ts`**

`underpayFix`: null unless `active && !leaving`. Then 'renewal' if `endsWeek <= week + clearWeeks`, 'raise' if
`atOffice && canRaise`, otherwise 'next-week'. `RAISE_HELP.text`: "A raise re-signs a wrestler for a year at what he's
worth, and settles what he's owed: his loyalty stops slipping. You can raise anyone underpaid at the Office, unless his
deal is close to ending; then it's settled at the renewal."

- [ ] **Step 4: Run the tests and watch them pass**

Run: `cd packages/web && pnpm -s vitest run test/underpay-copy.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add packages/web/src/underpay-copy.ts packages/web/test/underpay-copy.test.ts
git commit -m "Underpay: the fix and its words, pure and tested"
```

### Task 2: The fold, the Office list and the help card

**Files:**
- Modify: `packages/web/src/main.ts`: `raiseButton` (~5288), `dealCell` (~10586) and its caller in the roster
  table (~5207), the Office's talent row (~8272), the Talent help card (~5250)
- Modify: `packages/web/test-browser/smoke.cjs`, check 81 (~5129); add check 159
- Modify: `docs/DECISIONS.md` (an I-entry for this change), `docs/BACKLOG.md` if it lists the underpay item

**Interfaces:**
- Consumes: Task 1's `underpayFix`, `raiseCostLine`, `fixLine`, `RAISE_HELP`.
- Produces: `raiseButton(r, week, o, where: 'row' | 'fold' | 'office' = 'row')`; `dealCell(r, office: { week: number; o: OwnerDraft } | null)`.

- [ ] **Step 1: Rewrite check 81's expectations and add check 159 (failing first)**

Check 81, at the Office step on the Roster:
- `#short-${who}` opens and contains `#raise-fold-${who}`, labelled `/^Raise to /`, with a line matching
  `/a week on the payroll, for a year/`.
- `before.why` no longer matches `/at the Office to settle/`.
- Clicking `#raise-fold-${who}` (not the row chip) leaves `#raise-${who}` with `aria-pressed="true"`, and the Office's
  `#raise-office-${who}` too.
- The rest of the check (bar line, memo, new deal after the week) stays.

Check 159 ("Underpaid settles from the mark"), on a fresh Road run:
1. At the Office, `#underpaid-list` lists `who`.
2. Raise from `#raise-office-${who}`; then Undo from the fold. All three controls read `aria-pressed="false"`, and
   `#owner-commit-line` has no "raise".
3. Raise again from the fold, confirm the Office, and open the Roster during the cards step. If `who` is still marked
   (another wrestler, or none), any `details.short-mark` shows no `[id^="raise-fold-"]` and its text matches
   `/at the start of next week|settle it at the renewal/`.
4. No page errors.

Run: `cd packages/web/test-browser && python3 $S/wrapsub.py smoke.cjs sub81.cjs 81,159` (build first:
`pnpm -s build:web`).
Expected: both FAIL (no `#raise-fold-…`, no `#underpaid-list`).

- [ ] **Step 2: Wire it**

- `raiseButton(..., where)`:
  - **'row':** today's chip.
  - **'fold':** a commit button, `Raise to {terms}`, where terms are those `raiseButton` already builds without the
    "up from" clause. Easy: "about $X a week". Normal: the range. Hard: "his ask". Once pressed it reads
    `Raising ✓`, with a `link` button `Undo` (id `raise-undo-${id}`).
  - **'office':** the chip.
  - The same `disabled`/title when he's being released. Each with its own id from the Global Constraints.
- `dealCell(r, office)`: the why as now, minus the old fix sentence. Then, from `underpayFix`:
  - **'raise':** the fold button and `raiseCostLine(level(), dl.worth, dl.guarantee, dollars)`;
  - **'next-week' / 'renewal':** a `note` with `fixLine(...)`;
  - **null:** nothing.

  The roster table passes `d ? { week: d.view.calendar.week, o } : null`.
- **The Office:** a `form-sub` with id `underpaid-list` and heading "Underpaid", after `#talent-row`. It has one line per
  active, not-leaving roster entry with `shortOf(deal) !== 'no'`: `face(id, 24)`, the name, a badge ("sore" in `bad`,
  otherwise "short" in `warn`), `{weeksShort} wk`, then `raiseButton(r, week, o, 'office')` or `fixLine('renewal', …)`.
  It's absent when no one qualifies.
- **The Talent help card:** append `RAISE_HELP` in `talentHelp` (`help-copy.ts`). Update `help-copy.test.ts` if it
  pins the list.

- [ ] **Step 3: Run the checks and the unit tests**

Run: `pnpm -s build:web && cd packages/web/test-browser && python3 $S/wrapsub.py smoke.cjs sub81.cjs 81,159`, then
`pnpm -s check`.
Expected: 81 and 159 ok; check passes (typecheck, lint, test, check:docs). Remove the `sub81.cjs` file before `pnpm -s check`.

- [ ] **Step 4: Docs and commit**

Add an I-entry to `docs/DECISIONS.md` (the next free I-number) naming the change, the spec, and checks 81 and 159.

```bash
git add -A packages/web docs
git commit -m "Underpay: settle it in the mark, list it at the Office"
```

### Finish

Full browser suite (shards 0/3, 1/3, 2/3) and `pnpm -s check`. Then one fresh whole-branch review, merge to main, push,
build, and publish to the game artifact.
