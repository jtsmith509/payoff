# Hiring allowance refund Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A wrestler who leaves without the player choosing it, while the opening allowance is open, gives his charge back; the page says the rules plainly and shows room to hire after it closes.

**Architecture:** The allowance records each charge (`Allowance.charged`). The week's top-of-week departure loop in `tick.ts` collects refunds; the allowance the owner sees that week includes them. An `allowance_refund` event becomes an office memo (media) and a line in the week's results (page). The Free agents table gains visible rule text and, after week 8, a room-to-hire caption from the owner's history.

**Tech Stack:** TypeScript, vitest, the Playwright browser suite (`packages/web/test-browser/smoke.cjs`).

**Spec:** `docs/superpowers/specs/2026-12-10-hiring-allowance-design.md`

## Global Constraints

- Engine 0.61.0; `COMPATIBLE_ENGINES` gains 0.60.0 (saves without `charged` load and refund nothing).
- Charges, the $35,000, `EARLY_WEEKS` 8 and the written scenarios are unchanged.
- No refund on a release, a firing, a `not_renewed` leaving (let go or refused counter) or `tour_ended`.
- Copy: plain sentences, no tooltips for the rules.

## Review Focus

1. A man let go (renewal) who also retires the same week: no refund (his `leaving` is `not_renewed`).
2. A man released then re-signed: charged his new charge; a later retirement refunds that, not more.
3. A departure at the top of week 9: no refund, no event (allowance closed).
4. A save from 0.60.0 (no `charged`): loads, ticks, refunds nothing, no throw.
5. Room to hire in weeks 9–11, with fewer than 4 weeks of history since a fresh load: averages what there is.

---

### Task 1: Engine refund (0.61.0)

**Files:** `packages/engine/src/model/types.ts` (Allowance), `src/gen/draft.ts` (assemble), `src/sim/tick.ts` (departure loop, allowance0, hire), `src/sim/events.ts`, `src/sim/disclosure.ts`, `src/info/channels.ts`, `src/version.ts`, `packages/media/src/index.ts`; tests `packages/engine/test/draft.test.ts`, media test.

**Interfaces — Produces:**
- `Allowance.charged?: Readonly<Record<string, Cents>>` — what each drafted or signed wrestler was charged.
- Event `allowance_refund`, payload `{ wrestlerId: string; charge: Cents; left: Cents; until: number; why: 'retired' | 'departed' | 'jumped' }`, emitted right after his `retirement`/`departure` event.
- Claim `allowance_refund` (office, office memo), rendered by `renderItem` as a memo.

- [ ] Tests (draft.test.ts, "a departure the office didn't choose gives the charge back"): the draft world's `charged` names every pick with `chargeFor`; a hire adds `charged[id]`; a drafted man set `pendingRetirement` returns his charge in week 1 (`left` up by it, event payload `why: 'retired'`, the owner's view that week shows the new `left`); `pendingDeparture` with `leaving: 'jumped'` → `why: 'jumped'`, none → `departed`; `leaving: 'not_renewed'` → nothing; a released man returns nothing; a departure at the top of week 9 → nothing; an allowance without `charged` → nothing, no throw.
- [ ] Run, watch fail; implement; run engine + media tests; commit.

### Task 2: The page, docs and ship

**Files:** `packages/web/src/main.ts` (draft lead ~2619, Free agents ~5095–5156, `decisionLines`), `packages/web/test-browser/smoke.cjs` (new check), `docs/DECISIONS.md` (D204, I303), `docs/BACKLOG.md` (70 to Shipped), generated docs.

- [ ] Unit test (web): a pure helper `roomToHire(history: readonly WeekRecord[]): { gate: Cents; payroll: Cents; room: Cents; weeks: number } | null` in `packages/web/src/allowance-copy.ts` averaging up to the last 4 weeks (gate = sum of shows' gate; payroll = sum of `pay`), null with no history; and `allowanceRule(left, untilWeekLabel)` text.
- [ ] Page: Free agents caption while open: "{$left} of the hiring allowance left, for signings through {week 8 date}." plus a visible note: "A release gives nothing back. A wrestler who retires or leaves on his own returns his charge while the allowance is open." A Sign button the allowance can't cover shows "{He}'d charge $X: more than is left" as visible text in its cell. After it closes: "Payroll $P a week against a gate of $G a week (the last N weeks): $R a week of room to hire, before rent and costs." Draft lead says the release/departure rule in one sentence. `decisionLines` adds a `money` line per `allowance_refund` with `go: 'inbox'`.
- [ ] Browser check: a sandbox run with a drafted man forced to retire (via a prepared world in the page's test hook if one exists, else the engine event fixture route the suite already uses) sees the results line and the memo; at week 9 the Free agents caption shows room to hire.
- [ ] Docs, `pnpm -s check`, commit, push; build; full browser suite; merge; publish.
