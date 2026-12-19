# The sound of wrestling Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal** — Give each Saturday a readable decision and a crowd that reacts to it, ready for the owner's listening pass.

**Architecture** — Plan the count, fall marks, bell and response against the existing show timeline. The player owns timing and cancellation. The shared mixer owns decoded buffers and active sources. Use the same plan and assets for the listening set.

**Tech Stack** — TypeScript, Web Audio, Vitest, Playwright, Python, NumPy, SciPy and FFmpeg.

**Spec** — `docs/superpowers/specs/2026-12-18-ringside-sound-design.md`

## Global Constraints

Paths below are relative to packages/web. Follow AGENTS.md. Use Node 22 and pnpm 10. Preserve the Oct. 25 fixture, the existing show duration and the single Sound switch. Leave the engine and saves alone. Never rebuild dist while a browser run reads it. Hold the release for listening approval.

## Review Focus

- A pin, a near fall, an unknown clean win and a submission must sound different where the record allows.
- A wronged favorite can get a cheer even on a DQ. Missing allegiance must stay unknown.
- A painted result, a crowd insert and a written ruling can describe one decision. Give it one bell.
- Cut live sounds as well as future timers. A late decode must never revive an old scene.
- Variations keep the right level, fit the existing timeline and leave the simulation untouched.

## Task 1. Plan the bout's sound

**Files** — src/show-plan.ts, src/show-cues.ts, src/main.ts, test/show-plan.test.ts, test/october.test.ts, test-browser/smoke.cjs.

- [ ] Write the reactions and counts tests, extend the October regression and add browser checks 334 and 335. Run the unit tests and new browser checks against Version 238 and confirm the missing behavior.
- [ ] Give a ShowBout one ending with its planned response. Match the actual victor and opponent to their known sides. Keep a two-count on a raised shoulder. Give each nondeciding fall a single bell. Tie variations to the week, night and bout independently of gameplay.
- [ ] Run show-plan, official, fall-slip and october tests to green. Commit the planner and tests.

## Task 2. Keep real sounds within their scene

**Files** — src/show-sound.ts, src/show-play.ts, src/main.ts, test/show-sound.test.ts, test/show-play.test.ts, test-browser/smoke.cjs.

- [ ] Test painted, covered, ordinary and missing pictures, thin crowds, navigation, mute, skip and source cleanup. Verify failures against the existing player and mixer.
- [ ] Play the ruling once on its first actual reveal. Schedule the response afterwards. Stop live sources and cancel pending cues on interruption, including a delayed load. Keep quiet stepping and the desk switch.
- [ ] Run show-play and show-sound to green. Commit player, mixer and tests.

## Task 3. Give the house and ring several takes

**Files** — art/sounds, test/show-sound.test.ts, test-browser/smoke.cjs.

- [ ] Test the asset inventory and watch it fail. Make the new variations from cleared B masters and original synthesis. Record the inputs and recipe. Verify decoding, levels and peaks.
- [ ] Run `pnpm build:web` then the new checks, match-show neighbours and October regressions. Exercise the phone sizes and palettes. Commit by name.
- [ ] Render the listening set from the game, compare repeated runs, check the level of the mixed clips and verify the listening page. Review the branch. Run `pnpm check` and the full `pnpm test:web` before merge.

## Approval and release

- [ ] Send the owner the listening set. Wait for approval before shipping.
- [ ] After approval, address feedback test-first. Record I372 and update BACKLOG 100 and 89. Verify the final tree and both suites. Merge with --no-ff, push main and verify both Workers Builds and the public payoff-build hash.
