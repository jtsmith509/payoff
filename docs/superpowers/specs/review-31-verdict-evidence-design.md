# Review 31 · Evidence behind the campaign verdict

Review 31, first delivery (items 1–3). The delegated regression started on Version 251. Review 05 shipped in
Version 252. Use its facts for the ending on the combined Version 253 branch. Only the existing weekly commit
judges a game and awards wins. Keep the verdict, eligibility, difficulty, score and save format unchanged.

## The delegated loss

Start Road to December in territory 2, opening 3, with the current New Game rules for Port Quinlan Wrestling on
the Tidewater Circuit. Accept every decision with `stepWeek` and `takeProposal` through Saturday, December 20, 1952.
Judge the final week's events with `ROAD.judge`. Read the same results from `weekReport` after saving and reloading.

| Requirement | Evidence | Verdict |
| --- | --- | --- |
| Sell out the Classic | 4,000 paid out of 4,000 | Met exactly |
| Earn at least 3.25 official stars for a Classic feud payoff | The Phantom Terror against Rocky Oakes, 2.25 stars, bout `51.Sat.3` | Missed by 1 star |
| Finish above opening cash | $178,853.08 at takeover and $211,898.42 at close | Met by $33,045.34 |

The Weasel and “Steady” Sam Calder headlined at 3.75 official stars in `51.Sat.5`. That match did not settle a
feud. Only the fourth bout qualified. The report records a separate critic's rating for each. The judge's cash
detail rounds to dollars, so the scorecard needs the two balances in cents.

`bestMatches` omits unrated bouts and the payoff flag. Use the Classic night in the final report and read
`bestPayoff` in card order. `boutsOf` supplies a stable key even when a saved bout lacks a match ID.

The engine's `autoWeek` shortcut produced the same two ratings but a $33,012.34 gain on Version 251. The regression
follows the decisions the Office accepts. Treat the two runs as distinct evidence.

## The final paper

- Lead with the stored outcome and deciding reason. Follow a fold with the actual week and financial cause.
  Give each objective a ruled line before the artwork, personal plans or secondary statistics. Keep the save
  warning, export, award and guarded exit controls. Reuse the programme type, paper and status inks in both palettes.
- Read `roadEvidence` for the saved thresholds, paid admissions, seat gap, best qualifying bout and star gap.
  Name the official rating first. Keep the critic separate. Explain why a different main event didn't qualify.
  When the chosen bout also headlined, identify both distinctions on one line. Allow inspection of any additional
  qualifying bouts in card order, even on an official tie. Link to the reported bout or the actual card on older
  saves without match IDs. Keep missing reports, cancelled shows, no qualifying bout and unrated bouts distinct.
- Use `cashProgress` with balances in cents for a strict gain. Breaking even leaves a cent to find. For inclusive
  gate, audience, attendance and rating thresholds, report equality as reaching the target. Use existing report,
  title and station records. An absent record can't reverse a saved outcome or supply a numerical result.
- Use the existing tour, Television Bids and route evidence. Keep the required Classic gate separate from any
  winning or reached route. Keep alternatives a win didn't need neutral. Link to the supporting dates or accounts.
- Use confirmed facts at every difficulty. Never show a forecast or replay advice here. Check the current record,
  keyboard navigation, long names and 44-pixel controls at phone widths as well as on desktop.

## Acceptance matrix

The new regression is in `packages/web/test/review-31-verdict.test.ts`. It combines one fully delegated season
with controlled inputs for boundary cases. A controlled result cannot predict a booking outcome. Browser
check 322 exercises the scorecards on loaded saves.

| Case | Required evidence | Verification |
| --- | --- | --- |
| Delegated Road loss | The two distinct bouts and exact balances above survive reload | New delegated run, judge and saved report |
| One bout does both jobs | Condor and Radford headline and settle a feud at 4 stars. One occurrence supplies both distinctions | Controlled Classic result and browser check 1 |
| Several qualifiers | Use the highest official grade and retain the first card position on an exact tie | Controlled Classic results and browser check 322 |
| Narrow margins | A 3.25 tie passes, 3,999 paid misses a sellout, and a cash tie or a cent down fails. A cent up passes | Controlled judge boundaries |
| Legacy rules | A saved 90% house and 4-star requirement stay in force | Controlled legacy rules and `story-goals` |
| Missing evidence and folding | Keep missing history, cancellation, no qualifier and unrated distinct. A fold takes precedence | `season-head` and browser check 322 |
| Three Saturdays | Show margins for all winning alternatives and keep unused routes neutral | Controlled tour result, `verdict-rows` and browser check 322 |
| Television Bids | Reaching a target cannot make up for a missed Classic gate | Controlled judge boundary and `verdict-rows` |
| Other all-goal stories | Check the first champion, June defense, September gate, renewal and Star Power | `ending-copy` and browser checks 100, 101, 115 and 322 |
| Integration | Match Goals at each difficulty, preserve awards and keyboard focus, omit forecasts on Hard | Browser checks 15 and 322 |

Campaign history, Stan's assessment, comparisons and replay choices remain later work. Reuse dated observations
from I380 and the progress design where available. Review 36 owns any new persistent attempt data.
