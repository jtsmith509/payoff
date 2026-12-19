# Payoff playability audit

December 19, 2026 · [Backlog 116](BACKLOG.md#116-keep-settings-office-figures-and-the-way-back-in-reach-raised-2026-12-19) · Version 242 (`1ea13b1`) compared with the review branch. Page changes only. No release assigned.

## What changed

| Impact | Reproduce on Version 242 | On the review branch | Coverage |
| --- | --- | --- | --- |
| High | Deny access to browser storage, then open Settings. Or start with Sound and Motion on, refuse writes and switch them off. Settings fails to open in the first case. In the second it can read the old choices back and claim success. | Catch access inside the storage guard. Retain a failed write in the tab, tell the player it lasts until reload and clear it on a successful write. Both the desk and ringside use the same choice. | `show-sound.test.ts`, 335, 347 |
| High | After the last review of an eight-season promotion, reload. The title and file still promise a paper. | The title and file follow the actual order of unread results, review and close. A completed promotion closes on January 1, 1960. A fold uses the closing Saturday. Save data and story endings stay as they were. | `save.test.ts`, `career-close.test.ts`, 306, 322 |
| Medium | Confirm the Office in Road to December, answer the pay letter and look for the effects of December spending. At 320 px the grid extends 85 px beyond its own window. The following week's adjustment also overflows. | A narrow Office prints each effect below its figures. The wider sheet retains four columns. | 25, 67, 120, 348 |
| Medium | Use the keyboard to dismiss the opening note or choose Books, Inbox, Circuit or Office under More. Focus falls back to the document when the opener disappears. | Focus lands on the Home heading or the selected page. Escape goes back to More. Visible tabs keep focus. | 345 |
| Medium | A show with Sound off still requests and decodes the full set of sounds. | Load the crowd and cues on first use. When enabling sound mid-show, let the house start when ready and play future cues on time. Keep the skip and silence guards. | `show-play.test.ts`, 335, 349 |
| Medium | In the light theme Send feedback takes the default blue link colour on navy. | Use the Settings accent in both themes. Measured light-theme contrast went from 1.48 to 7.72 against the panel. | 346 |
| Medium | At 320 px, Settings on the title measures 20 px high and each switch 32 px. | Allow a 44 by 44 tap on the affected title, setup, Settings, save, Talent and Feuds controls. Keep the size of the painted switch. | 346 |

Both the close test and browser check 299 gave a win at midnight in universal time and expected the same local day everywhere. The fixtures now construct the intended local day. Check 299 passed in Los Angeles, UTC and Kiritimati. The calendar in play is unchanged. Check 322 expects View the close for a folded promotion and still checks Read the final paper for the older sandbox and the storylines.

## How to check it

- Start the public demo from a fresh browser. Visit Home, the Office, Card, Roster, the contract and free agent lists, Feuds, Circuit, Books and Inbox. Check the build stamp first. Use the local build for fault injection and test imports.
- Try 320, 390, 430 and 1280 px in both colour schemes with reduced motion. Open Channel 6, return to Promotion Mode and draft territory 19688. Confirm opening prices, open the builder and hide warned matchups. Repeat after a reload with one bout locked. Finish card should return to the next bout with the first lock intact.
- Import the Week 415 fixture. Read the last Courier and the 1959 review. Return from Load Game and Continue. The review and eight seasons of records must survive. Keep the old-save, damaged-build, second-tab and backup checks.
- Check October 25 both ways. Three DQs end one card. A clean fourth bout leaves two DQs on the other. The paper reports the actual decisions. A critic's rating, a week's heat and the next house measure different things.
- Check Sound off, Next bout, Show results now and motion off. Test a blocked storage getter separately from a full store. The warning to export an unsaved game is independent of the switches.

## Next decisions

1. **Keep the pay letter open (114).** A raise after confirmation sends the player to the Office. Select names in place, total the commitment at the chosen difficulty and review once. Preserve the ability to undo a single choice. A phone study uses sample amounts only.
2. **Show what the promotion is becoming (106).** The draft counts sides and lists ratings. Add live averages for visible attributes and compare the roster with opening day. Agree on who counts and what each difficulty reveals first.
3. **Make the first screen of the draft useful (104, 108, 109).** On a short phone the explanation and money panels come before the first name. Keep the allowance, guarantees and sides in reach, put the detailed rules behind help and bring the list forward. Decide hiring and release rules separately. Current points divide one pool.
4. **Distinguish the choices in New Game (101, 112).** Test the Channel 6 interview against the familiar hall, then a different viewpoint for Road to December. Keep the first still legible. Use the [four approved paintings](art/README.md).
5. **Fix the pose before adding motion (110).** Check one strike and its recovery at phone size. Draw the neck, gaze, mask and shoulder in the same light. Check the raised arm and referee at the decision. The opening can wait until these stills work.

## A decision before the first lock

In territory 19688 on a 390 px phone, I opened the loop builder and hid matchups with warnings. It hid 43. The order showed 0 of 6 locked and the phone bar offered Approve & run. Pressing it ran the booker's card and opened the Courier for January 6. The promotion was in Week 2. With one bout locked, a reload instead offered Finish card and kept the lock.

The current rule counts a lock or a size change as a build. Looking through pairings leaves the proposal available. I would name the booker's card in the approval action when browsing an untouched card. Keep the shortcut until the owner decides. Cover a plain loop, a broadcast week and a resized card before changing it.

## Delivery and maintenance

- The packed scenes leave 1,117 bytes in their 1.25 MiB allowance. The local standalone page is about 5.97 MiB against a 6 MiB limit. Price any new scene against what it displaces. Keep the reference paintings out of the build.
- One local big night with Sound on through an early skip requested 32 flash files, 22 finish files and 20 sounds, about 3.32 MiB combined. The same show starts muted without requesting the 20 sound files. The show queues pictures for later bouts in advance. Compare a rolling queue on a slow connection with today's opening, rapid skips and missing-file fallback before changing it.
- On the public demo the browser blocked an injected Cloudflare insights script under the existing content policy. Check the hosting setting. Keep the policy intact.
- Keep the career date helper and browser switches outside the page controller. When changing the save list, profile a full career with several backups. The list still reads and parses every row. Keep the backup and win-grant safeguards before considering a different write schedule.
