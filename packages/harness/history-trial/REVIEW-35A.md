# Review 35A · Moving careers between devices

[Review 35A](https://github.com/jtsmith509/payoff/blob/2cf6793/docs/BACKLOG.md#review-35a-platform-architecture-and-distribution-strategy) adopts [V4.2 Part 2](../../../docs/superpowers/specs/2026-12-20-world-history-v4-2/02-exact-saves.md) as its transfer design. This maps the first [rank 7 deliverable](https://github.com/jtsmith509/payoff/blob/2cf6793/docs/BOOKING-REVIEW-PLAN.md#L130) to that text.

| Ask | Where Part 2 answers it |
| --- | --- |
| Compatible fields | §§2.1–2.2 cover run and branch identity, scenario, difficulty and settings, versions, week, World including RNG and finances, ordered history, outstanding decisions, acknowledged booking edits and settlement receipts. §2.4 checks compatibility, historical gaps and conversion evidence before play. See [Version 255 sources](SOURCES-255.md) for current fields. |
| Storage boundaries | §§2.3–2.4 require an independently reopenable SQLite snapshot including private evidence, manifest, checksums and draft. Validate a copy in isolation and protect the last good file. Browser storage, file access and platform services stay outside the engine. §2.5 keeps slots, preferences and launch authority local. Warn before export. Independent imports keep in-world wins but cannot earn profile credit or deliver copied claims, even on return. Earned progress travels separately. |
| Transfer examples | §2.4 covers a draft moving to a different runtime, a writable child and restoring before or after week 24. Keep the accepted past fixed. Recheck only the open week, reissue changed terms and renew final consent on a copied ready draft. §§2.2–2.3 cover interrupted writes and retries. §2.5 covers web ↔ desktop and return to the original device. |

**Still open.** Verify an unfinished Windows browser booking → iPad → phone → desktop. Compare selections, history, balances and same-week results on equivalent builds. Repeat with a long career, an older save and an interrupted transfer. Record real device and browser coverage. The harness exercises synthetic transfers. It cannot qualify these devices.

Part 2 leaves the supported build and content matrix, missing-content messages, adaptive layouts, offline launch, installation and update tests, Steam packaging, native apps and any later automatic sync or conflict handling to follow-up work. It gives independent copies separate paths without merging them. Moving live earning authority is outside this design.
