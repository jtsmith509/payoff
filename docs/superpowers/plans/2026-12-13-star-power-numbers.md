# Star Power in Numbers Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The Finish step shows each wrestler's star power change as numbers ("Reilly +10.5" / "Mangler −10.5"), for the
booker's winner until the player picks one, and each Winner card shows that wrestler's star power now and after a win.

**Architecture:** The words and numbers are pure functions in a new module, `src/sp-numbers.ts`, unit-tested. The Finish
step in `main.ts` (the `swing`/`spText`/`finishOpts`/`finishTable` block, about lines 9356–9445) calls them; the
amounts stay today's `swing()` (start-of-week star power × the nights the bout runs this week).

**Tech Stack:** TypeScript, the page's `h()` helper, Vitest, the Playwright suite in `test-browser/smoke.cjs`.

**Spec:** `docs/superpowers/specs/2026-12-13-star-power-numbers-design.md`

## Global Constraints

- Easy one decimal, Normal whole numbers, Hard no Star Power numbers anywhere (no `.sp-side`, no `.so-sp`, no note).
- The minus sign is U+2212 ("−"), as the heat column uses; a change that rounds to zero is "0", unsigned.
- Names are `shortName(id)` (main.ts:6819).
- The booker's winner is `markWinner` (main.ts:9349), else `ideasOf(pair).ideas[0].winner`.
- Exact copy: header `Star Power, if <Name> wins`; note `Star power before what the match itself earns them.`
- The cell's `.so-k` key stays `Star Power` (check 76 reads `Heat|Star Power|Crowd`).
- Over 760 px and at 360 px the table keeps its columns; nothing spills out of a row; no horizontal page scroll.
- Repo rules: stage named files only; no `zz-*` shard files present at `pnpm check` or a commit; commits end with the
  session's two attribution lines.

## Review Focus

1. A finish the stipulation turns away (a disabled row): its Star Power cell still reads as numbers, not blank.
2. A loser with almost no star power: every finish rounds to 0 on Normal; the cell reads "Reilly 0 / Mangler 0" with
   no "+0" or "−0".
3. Picking the non-booker winner, then clearing back (Change): the header and numbers follow the current pick each time.
4. A loop week with several nights: the Winner card's "now → after" uses the same week total as the table, so
   after − now equals the table's figure (within Normal's rounding of each end).
5. The falls stipulation's 2–0 sweep: today's `swing()` doesn't apply the falls lift; the numbers must match what the
   table showed before this change (no new formula), and the bar's scale stays one over the table.

Items 1–3 are pinned in Task 2's check; 4 and 5 go to the final reviewer.

---

### Task 1: The words, pure and tested

**Files:**
- Create: `packages/web/src/sp-numbers.ts`
- Test: `packages/web/test/sp-numbers.test.ts`

**Interfaces:**
- Produces:
  - `spNum(x: number, easy: boolean): string`: Easy `x.toFixed(1)`, else `String(Math.round(x))`.
  - `spSigned(x: number, easy: boolean): string`: `spNum` of |x| with "+" or "−" in front; "0" when that rounds to zero.
  - `spSides(winner: string, loser: string, t: number, easy: boolean): [string, string]`: `[`${winner} ${spSigned(t)}`, `${loser} ${spSigned(-t)}`]`.
  - `spHead(winner: string | null): string`: `Star Power, if ${winner} wins`, or `Star Power` for null.
  - `spNowAfter(now: number, t: number, finish: 'clean' | 'dirty' | 'dq' | 'draw', easy: boolean): string`:
    `Star power ${spNum(now)}` when `t < 0.05` or the finish is a draw; else
    `Star power ${spNum(now)} → ${spNum(now + t)} ${WIN[finish]}` with `WIN = { clean: 'with a clean win', dirty: 'with a dirty win', dq: 'winning by DQ' }`.
  - `SP_NOTE = 'Star power before what the match itself earns them.'`

- [ ] **Step 1: Write the failing tests** in `test/sp-numbers.test.ts`:
  - `spSigned(10.46, true)` → `'+10.5'`; `spSigned(-10.46, true)` → `'−10.5'`; `spSigned(10.5, false)` → `'+11'`;
    `spSigned(0.04, true)` → `'0'`; `spSigned(-0.4, false)` → `'0'`.
  - `spSides('Reilly', 'Mangler', 10.46, true)` → `['Reilly +10.5', 'Mangler −10.5']`;
    `spSides('Reilly', 'Mangler', 0, false)` → `['Reilly 0', 'Mangler 0']`.
  - `spHead('Reilly')` → `'Star Power, if Reilly wins'`; `spHead(null)` → `'Star Power'`.
  - `spNowAfter(38, 10.5, 'clean', true)` → `'Star power 38.0 → 48.5 with a clean win'`;
    `spNowAfter(38.4, 2.1, 'dq', false)` → `'Star power 38 → 41 winning by DQ'`;
    `spNowAfter(38, 0, 'draw', false)` → `'Star power 38'`; `spNowAfter(38, 0.01, 'clean', false)` → `'Star power 38'`.
  - `SP_NOTE` equals the exact copy above.
- [ ] **Step 2: Run** `pnpm vitest run test/sp-numbers.test.ts` from `packages/web`. **Expected:** FAIL, module not found.
- [ ] **Step 3: Implement** `src/sp-numbers.ts` to the signatures above.
- [ ] **Step 4: Run** the same command. **Expected:** PASS.
- [ ] **Step 5: Commit** `src/sp-numbers.ts` and `test/sp-numbers.test.ts` ("Star power numbers: the words").

### Task 2: The Finish step and the Winner cards

**Files:**
- Modify: `packages/web/src/main.ts` (the Finish step block, about 9356–9445), `packages/web/src/page.html` (two CSS rules)
- Test: `packages/web/test-browser/smoke.cjs` (new check 186; checks 183–185 are reserved by the 360 px plan)

**Interfaces:**
- Consumes Task 1's exports.

- [ ] **Step 1: Write check 186, "Star power in numbers, for each wrestler"**, after check 182, in the style of check 166
  (one fresh Road game per level: `fresh`, `#new-game`, `label[for="difficulty-<lvl>"]`, `#start-scenario`,
  `#confirm-owner`, `buildLoop`, then `#matchups tbody tr button[id^="match-"]`, waiting for `#step-finish .ft-row`):
  - **Normal (`standard`), before a winner:** let `W` be the last word, quotes stripped, of the `b` in the
    `#step-winner .step-opt` that carries `.booker-call`, and `L` the other option's. The third `#step-finish .ft-head`
    span reads `Star Power, if W wins`. In `#finish-clean`, the `.sp-side` texts are `W +x` and `L −x` (or `W 0`,
    `L 0`), the same `x` both sides, an integer. Every row (disabled ones included) has two `.sp-side`s. The dirty
    row's `x` is at most the clean row's. A `#finish-draw` row, when present, reads `W 0` and `L 0`.
    `#finish-sp-note` reads `Star power before what the match itself earns them.`
  - **Each Winner card** has one `.so-sp` matching `/^Star power \d+( → \d+ with a clean win)?$/`.
  - **Picking the other winner** (`#winner-<L's id>`): the header becomes `Star Power, if L wins` and `#finish-clean`'s
    first `.sp-side` starts with `L `.
  - **At 360 × 780** (`page.setViewportSize`): `document.documentElement.scrollWidth <= 360`, and no element inside
    any `.ft-row` reaches past that row's left or right edge by more than 1 px.
  - **Easy:** every `.sp-side` matches `/^\S+ ([+−]\d+\.\d|0)$/`.
  - **Hard:** no `.sp-side`, `.so-sp` or `#finish-sp-note`.
  - No page errors at any level.
- [ ] **Step 2: Build and run check 186 alone** (`npx tsx build.ts`; then `python3 ../../../wrapsub3.py
  test-browser/smoke.cjs test-browser/zz-t0.cjs 186`, the shim `sed`, `node test-browser/zz-t0.cjs`).
  **Expected:** FAIL on the header text.
- [ ] **Step 3: Implement in `main.ts`:**
  - Replace `spText` with `spNum(x, level() === 'easy')` everywhere in the block.
  - `const spWin = s.plannedWinner ?? markWinner ?? recIdea.winner` and its loser; move the `recIdea` line above
    `finishOpts` if needed.
  - The bar (`spW`) is sized by `swing(spWin, f)` for every finish (the draw 0), dropping `SHARE` and the `share` words.
  - The Star Power row's value is `spSides(shortName(spWin), shortName(spLoser), f === 'draw' ? 0 : swing(spWin, f), easy)`
    joined with ", " for the button's `title`; in the cell, `.so-v` holds two `span.sp-side` with an `.sr` ", " between.
  - The `ft-head`'s Star Power span reads `spHead(shortName(spWin))`.
  - After the falls pick, `!blind() ? h('p', { class: 'note ft-sp-note', id: 'finish-sp-note' }, SP_NOTE) : null`.
  - Each Winner card's body gains `h('span', { class: 'note so-sp' }, spNowAfter(sp.get(w) ?? 0, swing(w, s.finish ?? 'clean'), s.finish ?? 'clean', easy))`
    under its detail, not on Hard. The existing "takes about …" text stays.
- [ ] **Step 4: CSS in `page.html`,** beside the `.ft-row .sp-bar` rule: `.ft-row .sp-side { display: block; white-space: nowrap; }`
  and `.ft-sp-note { margin-top: 4px; }`.
- [ ] **Step 5: Rebuild and run check 186 alone** again. **Expected:** "all browser checks passed". Then also run
  checks 76, 166 and the desk-layout check that measures `.ft-cell` columns (the one at about line 4582), alone.
  **Expected:** all pass. `rm -f` the shard by its literal path.
- [ ] **Step 6: Commit** `src/main.ts`, `src/page.html`, `test-browser/smoke.cjs` ("Star power numbers: the Finish step and the Winner cards").

### Task 3: Suite, docs, release

**Files:**
- Modify: `docs/DECISIONS.md` (D216 and I321: D215/I320 are reserved by the 360 px plan), `docs/INTERACTIONS.md` if `check:docs` asks.

- [ ] **Step 1: Full suite** in three shards, **0/3, 1/3 and 2/3** (`wrapsub3.py … all N/3`, each with the shim),
  in parallel; then `rm -f` each shard by its literal path.
- [ ] **Step 2: Triage** each failure: a check that read the old words ("the full swing") or an unsigned number moves
  to the new text; a real bug gets a failing check first.
- [ ] **Step 3: `pnpm -s check`** with no `zz-*` files present. **Expected:** green.
- [ ] **Step 4: Docs.** D216: the owner's request (the phone screenshot, "show it for both fighters individually"),
  the choice of A, the approval, and the spec's rules. I321: page only, saves unchanged, check 186.
- [ ] **Step 5: Final whole-branch review** (fresh reviewer, with the Review Focus list), one fix pass, suite green.
- [ ] **Step 6: Merge** to main (`--no-ff`), push, build, publish the next free version to the game's artifact,
  ping the owner.
