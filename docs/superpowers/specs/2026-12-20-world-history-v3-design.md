# Payoff world history · V3

**Owner decision brief · 20 December 2026 · Design for review**

The archive should be able to explain a lost month of The Sinister Shadow’s career ten years later. The owner can follow the refusal, the finish, the outside call and the money. The crowd gets what was public at the time. A future simulation can consult exactly the evidence its rules permit. A new release can change how future weeks unfold without changing what happened that Saturday.

**Recommendation.** Approve the division of responsibility below for design review. Keep the physical schema, engine changes and platform qualification open. This document grants no approval to implement or ship anything.

| Question | Source of truth | If something goes wrong |
|---|---|---|
| What happened, who knew and why? | **1 · Permanent record.** Preserve original actions, causes, issued evidence and decisions. Accept the result of a week exactly once. | Protect the working draft and prior good week if essential evidence is missing. |
| What can I resume? | **2 · Exact saves.** Restore verified state, pending work and the governing rules from the same career. | Keep an independent backup. Never silently replace the past with a replay. |
| What can someone see or use? | **3 · Queries and privacy.** Generate authorized views and statistics for a particular role and time. | Rebuild a failed view. Deny access when permission is uncertain. |

**Owner requirements.** Preserve permanent identities and the entire simulated world, including off-screen and automated play. Preserve actual choices and modeled reasons, private facts, who learned what and the consequences. Keep secrets private in play. Use one portable SQLite career format for web and desktop. Test browser reliability before promising parity. Verify the original backup before applying compatible changes to future play.

**Scope.** This revision supersedes the V2 design at `6eed568` for review. The reference game is Version 247, engine 0.69.0, source `471fe8227b5873c68ac1e6a175260e787cae377d`. All new capture and storage rules are proposals. The game currently simulates one promotion and outside offices. This design introduces no new competitions, mechanics, careers, UI, sharing service or synchronization.

## Approaches considered

| Approach | Tradeoff |
|---|---|
| Make every typed history table permanent | Direct queries are convenient. Every new display and analytical definition increases the obligations of the original writer and the cost of updating older careers. |
| Keep only a save and the player's answers | Small and familiar. Loses alternatives, in-week reversals, hidden judgments and the exact information available before an action. Replaying later can change outcomes. |
| **Chosen for V3 · retain original evidence and exact state, derive typed answers** | A small set of versioned sources can support new questions. It requires stable identities, preserved decoders, verified projections and enough indexed access to answer common questions without scanning whole careers. |

## The practical changes

1. **One authoritative version of each fact.** Keep a real offer and submitted answer once. A completed week points back to the versions it used. A later database layout can reorganize the same evidence.
2. **Protect both play and history.** A broken search index can wait. Unknown cause of a required payment, an invalid answer or an unverified result stops official advancement. An optional omission is explicit and never silently counted as zero.
3. **Keep original decisions intelligible.** A booking survives reordering. The positional code still serves the existing simulation. Record the advice displayed, the policy recommendation and the action taken separately. Preserve exact forecast precision.
4. **Account for the full tour.** In the measured week 7 case the archive owes five dates, one bout, two credits, a single drop and three later omissions. Keep individual restrictions and actual return eligibility just as carefully.
5. **Isolate reconstruction.** A compatible save can continue directly. Where an old save requires replay, offer a distinct reconstructed copy with its differences disclosed. Preserve the original and keep award rules intact.

## What this review should decide

- Can the permanent record explain a routine week and an exceptional one without guessing, re-simulating or depending on a disposable table?
- Can a player recover a pending decision and continue a long career after a crash, transfer or upgrade, with the same historical facts and permissions?
- Can a new rule ask a bounded historical question and tell the difference between zero, missing evidence and a fact it cannot see?

The three specifications below answer those questions. The appendix keeps all 224 earlier logical names searchable and identifies the source and status of every entry. It is a vocabulary for the design. Physical tables, indexes, compression, page layout and checkpoint intervals remain choices for a later measured comparison.

## Read the specifications

- [1 · Permanent record](2026-12-20-world-history-v3/01-permanent-record.md)
- [2 · Exact saves and recovery](2026-12-20-world-history-v3/02-exact-saves.md)
- [3 · Queries, privacy and proof](2026-12-20-world-history-v3/03-queries-and-privacy.md)
- [Field guide, source index and logical entries](2026-12-20-world-history-v3/field-guide.md)
