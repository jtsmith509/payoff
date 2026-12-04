# The First Champion: founding a championship as a scenario (plan, D168)

**Status (2026-12-04):** steps 1–4 are built (I213), and the first defense is judged on its stars alone (D169, from
the harness in `docs/CHAMPION-REPORT.md`). Step 5 (the qualifiers route, and Found a Championship in the sandbox) is
later. It was built before Wrestling on Channel 6 (D166), as a smaller test of the same idea: start with a familiar
territory, introduce one big change, and make the player live with its consequences.

**The premise.** You inherit a territory that can sell tickets but has never crowned a champion. Over three big shows,
you establish who belongs in the title picture, crown somebody, and find out whether the public will pay to see them
defend the belt.

**What's already there.**
- The local championship (D138, `engine/src/sim/title.ts`) is a sandbox run's vacant belt. A vacant title can be put
  on the line by any two wrestlers on a big show, and it's won only on a decisive finish (clean or dirty). A DQ, a
  time-limit draw or a no contest leaves it vacant. Defenses, lineage and Prestige follow.
- The story needs one new state: **the promotion hasn't created the title yet.** Commissioning it gives the owner a
  decision and a public occasion. From then on, the existing rules carry the vacant belt, the crowning, the defenses
  and any vacancy.
- In the sandbox, this opening state is optional, so a player can still start with a belt ready to book.

## Three big nights

| Show | The owner decides | What the night sets up |
|---|---|---|
| **First Saturday · Announce the belt** | The championship's name, the crowning date, and how contenders earn their places. At least one prospective contender goes in front of the crowd. | The bill announces "First Champion to Be Crowned". The audience has a reason to follow the next weeks. |
| **Second Saturday · Crown the champion** | The final pairing, or the booker's recommendation from the wrestlers the owner featured; who wins and how. | The winner opens the title's lineage as its first champion. The other finalist, and anyone passed over, are the obvious next challengers. |
| **Third Saturday · The first defense** | Who challenges, whether the champion retains, and how much of the show to build around the belt. | Whether crowning that wrestler gave the promotion a main event people come back to see. |

- **Length.** About one quarter. The weekly loop is open for building contenders, and **Play to the next big show** is
  prominent. A player can lay out a long chase, or make the three big decisions and let the booker run the weeks
  between.
- **The first defense matters.** Crown the territory's biggest draw and sell out the final, and you may find nobody
  credible left to challenge. Put the belt on a rising wrestler, and a veteran challenger tests whether the crowd buys
  him at the top of the card. The scenario ends on the first evidence of a championship people care about. A title
  change on the third night can end it well, if the change delivers.

## Two ways to the final

- **Name two contenders** (built first). The booker offers complete pairings, the way the matchup table does: projected
  stars, current heat, draw, and a sentence on what crowning either wrestler would set up.
- **Run two qualifiers.** Choose four eligible wrestlers, book two ordinary singles bouts on the way to the crowning
  show, and put the winners in the final. This uses the existing card builder and tracks the results. A tournament's
  feel comes from two qualifiers and a final; there's no general bracket system.
- **The contenders make different cases:** the proven draw, the wrestler who has the strongest match with several
  opponents, and the hottest rivalry with a less dependable record. Any of them can be a sensible first champion,
  depending on the rest of the roster. Founding the belt isn't gated on a hidden Prestige threshold.

## Recovering from a failed crowning

A DQ, a draw or a no contest leaves the title vacant, and a finalist can back out. Either way, the next Office meeting
offers a real choice: rebook the match, name a substitute, or move the crowning date. The Courier reports the failed
coronation. The scenario judges whether the owner recovered by its close.

## The unlock as an event (with D167)

1. A bare place on the office wall.
2. When the title is commissioned, a pixel illustration of the belt appears, and the full Saturday bill prints **First
   Champion to Be Crowned**.
3. On the night, the belt sits beside the ring in the arena interior.
4. Afterward, the winner's portrait hangs on the wall, and the lineage opens with its first dated entry.
5. Years later, that entry still opens the night's bill and its Courier clipping (Records, D162).

## The finale

It judges what the player could see coming:
- Did you crown a champion?
- Did you deliver a credible first defense?
- Did the run of big shows leave the promotion in sound financial shape?

It shows the two houses, the results, and who's left in the challenger pool. The thresholds are calibrated from harness
runs with several booking policies, so several sensible styles can succeed.

## After the scenario

The sandbox offers **Found a Championship** during a run, using the same workflow with the dates and contenders the
player chooses. The First Champion teaches why a belt matters; the sandbox lets the player decide when their own
promotion is ready for one.

## Build steps

1. **The engine:** a world with no title yet, a commissioning action (name, division, crowning date), and the scenario's
   setup. Sandbox runs keep their vacant belt by default.
2. **The page:**
   - the commissioning decision at the first Saturday;
   - the two named contenders with the booker's case for each;
   - the crowning bout on the second Saturday's builder;
   - the recovery choice;
   - the finale.
3. **The art and paper:** the wall, the belt on the bill and beside the ring, the champion's portrait, and the lineage's
   first entry linking to the night.
4. **Calibration:** harness runs over the booking policies, setting the finale's thresholds.
5. **Later:** the qualifiers route, and Found a Championship in the sandbox.
