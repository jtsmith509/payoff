# Booking review · What remains after Version 267

[Assignment register](BOOKING-REVIEW-PLAN.md#assignment-register) · [Backlog 117](BACKLOG.md#117-booking-review) · [Integration gates](INTEGRATION-PLAN.md#gates-between-the-tracks)

**Start with real devices.** At `1780670`, A–D and Reviews 00–07 have shipped. All 14 phone findings have browser coverage. Test interruptions and transfers together to find any risks to unfinished bookings.

## Suggested order

| Order | Remaining work | Effort | Overlap with shipped work |
|---|---|---|---|
| 1 | **35 · Device and player trials.** Test keyboards, zoom, rotation, phone lock around approval and long careers on iPhone, iPad and Android. Repeat the five-player exercise. | Medium | Test roster drafts (I392) separately from career saves (I389). Recheck touch, Back and focus (I395–I396) on hardware. |
| 2 | **35A · Transfer trial.** Take an unfinished week from Windows to iPad to phone and back. Compare balances, history and results. Include older saves and interrupted imports. | Medium | Offline play (I400) caches the page and art. Saves stay local. Use the [V4.2 transfer rules](superpowers/specs/2026-12-20-world-history-v4-2/02-exact-saves.md). |
| 3 | **36 · Recovery Centre.** Preview conversions, guide transfers and add storage controls, retention settings and protected checkpoints. | Large | Preserve live export, independent copies and award rules (checks 4, 403). Keep today’s writer until P3 qualifies its replacement. |
| 4 | **40 · Layouts.** Fit the Classic below 750 px, then finish the running order, advice, Home, Books and Courier. | Large | Retain the wide bill (I391), touch and focus fixes (I395–I396) and 3 MiB page limit (I397). |
| 5 | **31 · Campaign review.** Add turning points, accomplishments and Stan’s assessment, then saved attempts, comparisons and replay choices. | Large | Reuse Goals (I385), the verdict (I389, check 322) and private reports (I390). Coordinate 40’s layout. Keep scoring unchanged. |
| 6 | **E · 14, 15, 34 · Historical records.** Unassigned. Trace substitutions and separate feuds through compaction. | Large | Build on roster history (I380) and biographies (I388) after P2 capture and P4 read rules. |
| 7 | **F · 23, 24 · Millbrook and the five towns.** Unassigned. Compare paid attendance by date and distinguish it from crowd reactions. | Large | Same gates as E. Reuse the venue file, local reactions (I371) and Circuit returns (check 461). |

**Later decisions.** Desktop and Steam (large) remain [unscheduled](PLATFORM-PLAN.md#owner-calls). Cloud sync (large) needs a policy for conflicting saves.

**No branch merge is needed.** The header fix shipped. Review 06’s font packaging superseded `6bada58cb`. Check 409 protects the released version.
