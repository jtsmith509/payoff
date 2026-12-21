# PAYOFF · The promotion’s papers, 1952

**Review 40 · 21 December 2026 · Design proposal for the owner**

Keep the painted program cover. Inside, let the player recognise **who made each sheet and what to do with it** before reading a line. The promoter sets the week’s business, the booker lays out the bouts, the accountant rules the columns, the editor reports Sunday’s news and the bill printer sells Saturday. Give them the same names, local detail and working controls. Let each sheet lead with the fact the player needs first.

**First build recommendation**

Repair the phone running order independently of the art direction. On the current card the slot prints over Lefty Logan and the finish has no column width. On the Classic poster, gold lettering reaches a low of 2.41∶1 against the paint.

[Owner calls](#owner-calls) · [Type](#type-by-job) · [Paper and ink](#paper-and-ink) · [Card](#card) · [Books](#the-books) · [Courier](#the-port-quinlan-courier) · [Classic](#lamplight-classic) · [Build order](#build-order-after-version-257) · [Method](#how-to-repeat-the-review)

**Viewing the comparisons.** Open [the comparison viewer](../../../design/review-40/index.html) from a checkout with its image folders beside it. It starts at 1∶1. On GitHub use the PNG links in each section at original size. Each change shows the current picture first. Desktop is 1440 × 960, phone is 390 × 844. Each mockup changes only the subject under review. Unchanged surroundings help locate the change. The cover and Office panel are the references to keep.

## Owner calls

The existing wordmark, paintings, vocabulary and controls stand. These choices need the owner’s approval before implementation. Take them one at a time.

**Owner decisions, 21 December 2026.** The owner approved all six recommendations below as written, one at a time, after comparing the current screens with the mockups:

1. **Type.** Old Standard TT for the Books and Courier names, IBM Plex Mono for money columns, Big Shoulders kept for billing and section heads. No font bytes added.
2. **Home.** The dated work sheet, the larger road scene and ruled statistics. The weekly gate may fall below the fold on phones.
3. **Advice above the bouts.** Costs, urgent dates, conflicts and a short warning with links to both bouts stay in view. The explanation moves behind **Why**, routine details behind **Card notes**. The wording still needs approval against the copy deck.
4. **Documents at night.** The ledger and newspaper stay light sheets and the Classic bill stays oxblood. The desk and private report go dark. Check glare on a real phone before extending light paper to another sheet.
5. **The verdict.** The public story leads. A marked **Private** Office report sits beside it on desktop and directly below the lead on phones.
6. **The Classic.** Cream lettering and gold rules, and the stacked bill below 750 px of available width.

The build releases below still wait for Version 257 and the release owner's numbering.

| Call | Recommendation and cost |
| --- | --- |
| Which type belongs to the promotion? | Keep condensed billing. Set the Books and Courier names in Old Standard TT and the columns in IBM Plex Mono. Both ship today. The wider figures need a deliberate phone layout. |
| How much room should Home give the week? | Keep the portraits and give the road scene more room. Trade the small framed statistics for ruled lines. The weekly gate may fall below the fold. |
| How much advice stays above the bouts? | Keep costs, urgent dates, conflicts and a short warning visible. Move the explanation to **Why** and routine details to **Card notes**. This adds a tap for the reasoning. Approve the wording separately against the copy deck. |
| Should documents stay light at night? | Keep distinct light sheets for the ledger and newspaper, and oxblood for the bill. Dim the surrounding desk and private report. Check glare on a real phone before extending this exception. |
| Where does the player read the verdict on their call? | Lead with the public story. Put a clearly marked private Office report beside it on desktop or immediately below on phones. This moves the verdict down one short paragraph on phones. |
| How much space can the Classic take? | Approve cream lettering, gold rules and a stacked narrow bill. At 390 it costs about 204 px in height. The date, hall and opponents become legible without zoom. |

## Names and voices

Use **PAYOFF** on the program, **Payoff Wrestling** in full and **payoffwrestling.com** as the public address. Once inside a career, the promotion signs its own papers. Keep its crest prominent beside any printer’s mark.

| 1952 default | Use |
| --- | --- |
| Port Quinlan Wrestling · PQW | Letterhead and billing · initials in the seal and tight spaces. The promotion’s existing navy `#1F3A5F` and oxblood `#7A2430` belong to its stationery. |
| Tidewater Circuit | Promoting wrestling on the Tidewater Circuit since 1946. Port Quinlan, Millbrook, Fairview, Cedar Falls and Lone Pine supply the five nights. |
| Port Quinlan Memorial Hall · Port Quinlan Lamplight Classic | Name the hall on the bill. Use Lamplight Classic after the first mention or under the town line. |
| The Port Quinlan Courier · Stan Colter | The editor reports the result, a critic may dispute its merits, Stan gives a practical judgment and the accountant reconciles the gate. |

Use the career’s own promotion, towns, titles, station, billing and recurring names. Follow [the profile defaults](../../../packages/engine/src/gen/identity.ts) and [towns](../../../packages/engine/src/gen/towns.ts) through Review 00. Preserve custom text and stable identifiers, including legacy identifiers. Never stamp PQW over a player’s letterhead. [The returning cover](../../../design/review-40/current/resume-phone-light.png) and [today’s bill](../../../design/review-40/current/classic-desktop-light.png) show the change of issuer.

Follow [the writing plan](../../TEXT-PLAN.md). Facts on the sheet, judgments in voices, explanations on demand. Use house for attendance in the hall, gate for receipts and net for the balance after costs. Give a civil date with a week, e.g. Week 40 · Sept. 29–Oct. 4, 1952. Keep literal button labels in sentence case, with display capitals set in type. Use the wrestler’s name or the game’s pronoun helper. Keep file, device and accessibility instructions plain.

## Type by job

Sizes are CSS px at default text size, desktop then phone. Leading follows the slash. Use relative units in production so larger text reflows. Compare [today’s bill](../../../design/review-40/current/classic-desktop-light.png), [accounts](../../../design/review-40/current/accounts-phone-light.png) and [sports column](../../../design/review-40/current/courier-desktop-light.png) with the treatments below.

| Job | Face and setting | Why |
| --- | --- | --- |
| PAYOFF | Big Shoulders Display 800, 158.4 and 105.3, line height 0.8, tracking −0.01 em | Keep the tall silhouette and existing responsive sizing. Never reuse this tight leading on two lines. |
| Billing, sections | Same 800, main pair 28 and 24 / 1.1, +0.01 em. Section 20/24, +0.04 em | Short condensed lines leave space for both names. Narrow capitals crowd small amounts and instructions. |
| Work and navigation | Public Sans 400 body, 600 actions, 700 labels. Body 14–15/20–22, supporting lines 13/18, short slots 12/16 at +0.06 em | Keep default spacing in sentences. Retain the frame’s established display buttons. |
| Money, time and dates | IBM Plex Mono 400 columns, 600 totals and finish. 14/20 and 13/18 in tables, 14/20 on the card | Right-align amounts, align signs, keep the currency with the figure. Public Sans with tabular figures works in prose. |
| Ledger and newspaper names | Old Standard TT 700 over the existing serif stack, line height 1.1. Ledger 34 and 30, normal tracking. Newspaper 45 and 27, −0.035 em | The mixed-case names give a permanent heading a different shape from the day’s news. |
| Reporting | Georgia, Times New Roman, Times, serif. Lead 18/25 and 17/24, results 16/22, critic 15/20 italic | A readable column with a clear change of voice. Chromium here drew Liberation Serif. Check Georgia separately. |

![Type study with long billed names, newsprint, signed money, cents and fractions](../../../design/review-40/checks/type.png)

At 14 px, default spacing, `1111` and `8888` measured 14.3 and 26.1 px in Display 800, 23.4 and 36.8 in Public Sans 600, both 33.6 in Plex 600. In Plex, `+$635`, `−$635` and `$2.25` each take 42 px, and ¼, ½ and ¾ take 8.4 each. Use U+2212 for a loss. These are type samples. Preserve the game’s rounding, signs and cents. Keep full names, wrap at words first, allow emergency breaks and grow the row.

Use the [bundled Latin WOFF2 weights](../../../packages/web/build.ts) and keep their SIL OFL 1.1 notices. Display falls back through Arial Narrow, Helvetica Neue, Arial and sans-serif. Public Sans uses the same stack from Helvetica Neue. Plex falls back through ui-monospace, Menlo, Consolas and monospace. Check accents and missing glyphs with fallback active. **Add no font bytes.** This build is 6,284,226 bytes, just 7,230 under 6 MiB. Recheck the packaged page after the intervening releases.

## Paper and ink

Use the existing [frame](../../../design/review-40/current/call-desktop-dark.png) for navigation and the [proposed desk](../../../design/review-40/proposed/call-desktop-dark.png) for working papers. Match each ink to the surface directly under it. Ratios below are for flat colours, rounded to two decimals.

| Material | Ground | Ink and measured contrast |
| --- | --- | --- |
| Light desk | Textured base `#F1E8D4`, clean sheet `#F8F1E1`, tabs `#E4D7BA` | `#1C2742` 12.15∶1 on base, 13.16 on sheet. Muted `#585C68` 5.48 on base. |
| Dark desk | Base `#141B2E`, sheet `#1C2640`, tabs `#26324F` | `#F1E8D4` 14.06 on base, 12.30 on sheet. Muted `#AEB4C4` 7.23 on sheet. |
| Commit action | Rust `#A2312A` or salmon `#EF8478` | `#F8ECD0` on rust 5.95, `#141B2E` on salmon 6.72. Reserve frame gold `#B8892C` and `#7C5A0A` for trim. |
| Books, both schemes | `#EDE3CF`, binding `#23344A` | `#22211F` 12.63, muted `#5D564B` 5.69, section and focus `#742F35` 7.49. Gain `#2A6340` 5.58 and loss `#9A2E27` 5.90, always signed. |
| Courier, both schemes | Newsprint `#E7D9BE` | `#24211D` 11.50, secondary `#5F5446` 5.30, focus `#6E4700` 5.88. Private notes take desk colours. |
| Classic, both schemes | Painted red over the `#582A33` fallback | Cream `#F1E6CF` 9.45 on flat oxblood. Aged gold `#C6A15B` for ornaments. [Paint test below](#lamplight-classic). |

Preserve the shared navy band (`#1C2742` or `#0A0F1C`), 4 px gold and 3 px rust trim, selected label and underline or check. Use the warning symbol **and** words, with `#8A5800` on `#F5EAD3` or `#DDB05A` on `#2D2515`. Keep a visible 2 px focus outline with 2 px clearance, rust or salmon on the desk, pale gold on navy. Test text at **4.5∶1** over the actual grain, and focus and necessary graphical marks at **3∶1**. No state depends on hue alone.

## The frame and the cover

One continuous page, 16 px outside gutters, existing frame up to 1480 px. Keep the sticky desktop bar, phone bar at 760 px and below, and one primary action. Allow for the measured dock height, which ranges from 120 to 170 px in these phone views. Use 4 px between related lines, 8–12 inside rows, 16 between groups, 20–32 for a wide sheet’s inset. A hairline follows a row, 2 px introduces a section and a 3 px double rule closes a heading. Save strong frames for a bound edge, a photograph or an actual bill. Allow 44 × 44 per action including links, with no overlapping hit areas. Closing a file returns focus to its opener.

**Keep the cover.** The empty ring, overhead lamps, red seats and broad strokes establish a local show before anyone speaks. On desktop the right 42% holds the title and choices against deep blue. Keep the cool white letters (`#E4E6EB`) and warm kicker (`#DC9273`). On phone the 358 × 161 picture sits above double rules and the wordmark takes the theme’s ink. Public Sans 700 sets the program line at 16.6 and 11.5 with generous 0.25 and 0.30 em spacing. Keep New Game at 18.7 and 15, yielding priority to Continue on return. Preserve all four ring posts in the phone crop.

![Current · Cover · New Game, dark phone](../../../design/review-40/current/cover-phone-dark.png) ![Current · Cover · Continue, light phone](../../../design/review-40/current/resume-phone-light.png)
| View at original size | Desktop light | Desktop dark | Phone light | Phone dark |
| --- | --- | --- | --- | --- |
| Cover · New Game | [Current](../../../design/review-40/current/cover-desktop-light.png) | [Current](../../../design/review-40/current/cover-desktop-dark.png) | [Current](../../../design/review-40/current/cover-phone-light.png) | [Current](../../../design/review-40/current/cover-phone-dark.png) |
| Cover · Continue | [Current](../../../design/review-40/current/resume-desktop-light.png) | [Current](../../../design/review-40/current/resume-desktop-dark.png) | [Current](../../../design/review-40/current/resume-phone-light.png) | [Current](../../../design/review-40/current/resume-phone-dark.png) |

## This Week and the Office

**From the Office to Stan’s pick.** Keep the desk’s 1180 px maximum and five tracks split 3 + 2, giving 702 and 462 px with a 16 px gap. Keep its six-track tablet arrangement, then the phone stack with 12 px gaps. Today’s 3 px picture frame, 2 px boxes, inset rules and offset shadows make a weekly average compete with a decision. The 137 px opening panel on phone leaves only a sliver of the road.

**Use a dated work sheet.** Put the date across from This week over a double rule. Give opening prices one illustrated area, 300 px high wide and 210 on phone, with one thin edge. Leave Other business in order, with full-strength waiting text. Use 15/20 Public Sans for work in place of 16 px condensed capitals. Put the three statistics on ruled lines with 13 px labels in place of the 15 px framed headings. Retain the actual figures, trend and links.

![Current · An opening decision and boxed statistics, light phone](../../../design/review-40/current/week-phone-light.png) ![Mockup · A dated sheet with an illustration and ruled business, light phone](../../../design/review-40/proposed/week-phone-light.png)
| View at original size | Desktop light | Desktop dark | Phone light | Phone dark |
| --- | --- | --- | --- | --- |
| This Week · opening prices | [Current](../../../design/review-40/current/week-desktop-light.png) · [Mockup](../../../design/review-40/proposed/week-desktop-light.png) | [Current](../../../design/review-40/current/week-desktop-dark.png) · [Mockup](../../../design/review-40/proposed/week-desktop-dark.png) | [Current](../../../design/review-40/current/week-phone-light.png) · [Mockup](../../../design/review-40/proposed/week-phone-light.png) | [Current](../../../design/review-40/current/week-phone-dark.png) · [Mockup](../../../design/review-40/proposed/week-phone-dark.png) |

Keep the 170 and 108 px portraits and the two ways to book. Lift names from 22 and 17 to 24 and 20, supporting text from 11 and 10 to 12/16. Put forecast, tickets and heat on the same baseline when room permits. Keep the opening Office panel as the working reference, 940 px wide or a full-width phone sheet up to 92vh. Its 22 px condensed heading, 21 px Public Sans subject, 2 px rule and price steppers already read as a dated instruction with a reply.

![Current · Stan’s pick and the existing desk, dark phone](../../../design/review-40/current/call-phone-dark.png) ![Mockup · The portraits retained with larger names and quieter figures, dark phone](../../../design/review-40/proposed/call-phone-dark.png)
| View at original size | Desktop light | Desktop dark | Phone light | Phone dark |
| --- | --- | --- | --- | --- |
| This Week · Stan’s pick | [Current](../../../design/review-40/current/call-desktop-light.png) · [Mockup](../../../design/review-40/proposed/call-desktop-light.png) | [Current](../../../design/review-40/current/call-desktop-dark.png) · [Mockup](../../../design/review-40/proposed/call-desktop-dark.png) | [Current](../../../design/review-40/current/call-phone-light.png) · [Mockup](../../../design/review-40/proposed/call-phone-light.png) | [Current](../../../design/review-40/current/call-phone-dark.png) · [Mockup](../../../design/review-40/proposed/call-phone-dark.png) |
| Office · opening prices | [Current](../../../design/review-40/current/office-desktop-light.png) | [Current](../../../design/review-40/current/office-desktop-dark.png) | [Current](../../../design/review-40/current/office-phone-light.png) | [Current](../../../design/review-40/current/office-phone-dark.png) |

## Card

**Read the order before approving it.** The circuit heading and date are 21 and 18 px condensed, days 17, warning 12.5 Public Sans. Across 1,408 px the forecast and advice run far from their subjects. At 358 px of working width the special attraction, forecast and explanation fill the first screen. The main event starts at y 740, already behind the dock at 724.

**Make a running order.** Limit the clean sheet to 1,120 px with 20 px insets, 8 inside the phone sheet. Set the circuit at 24 and 22, date in Plex 14 and 13. Rule the day against minutes remaining or used. Keep the admission and budget link, five-night forecast, cost of a promo and Stan’s recommendation in sight. The short warning identifies both affected slots and the consequence. Keep links to both bouts and give **Why** the multiplier, remedy and Stan’s reasoning. Keep forecast details and the routine attraction note under **Card notes**. Surface an expiring date, blocked booking or immediate cost next to its choice. The mockup keeps all three actions on their own line on phone. Verify all three targets with the approved wording.

![Current · Advice fills the phone above the dock, light phone](../../../design/review-40/current/card-phone-light.png) ![Mockup · The main event is visible above Approve & run, light phone](../../../design/review-40/proposed/card-phone-light.png)
| View at original size | Desktop light | Desktop dark | Phone light | Phone dark |
| --- | --- | --- | --- | --- |
| Card · top of sheet | [Current](../../../design/review-40/current/card-desktop-light.png) · [Mockup](../../../design/review-40/proposed/card-desktop-light.png) | [Current](../../../design/review-40/current/card-desktop-dark.png) · [Mockup](../../../design/review-40/proposed/card-desktop-dark.png) | [Current](../../../design/review-40/current/card-phone-light.png) · [Mockup](../../../design/review-40/proposed/card-phone-light.png) | [Current](../../../design/review-40/current/card-phone-dark.png) · [Mockup](../../../design/review-40/proposed/card-phone-dark.png) |

**Repair the row first.** At 390 the name begins at y 867, the slot at 872 in the same cell, and the result gets 0 px. Under the 840 px lineup container rule, old `.bout .c-slot` and `.bout .c-match` named areas survive inside the newer single-column `.bout-row` button. Its grid defines neither area. Reset the direct children’s placement to auto in that button. Leave the editor grid alone. Test every row including a Saturday card.

The isolated [390 px light proof](../../../design/review-40/checks/row-390-light.png) and [320 px dark proof](../../../design/review-40/checks/row-320-dark.png) change only grid placement. Six of six rows had intersecting child boxes at 320, 390, 430 and 768 px in the static baseline. None did after the reset, in either theme. The 1,440 px view stayed clear.

**Then set the hierarchy.** Keep main event first, promos beside the bouts they concern and the whole bout as one opener. Above 840 px use 92 px for the slot, a flexible pair and a right-aligned finish, with 12 px gutters. At 840 px and below, stack slot, pair with details, then finish, with 4 px gaps. Replace 11.5 px slots, 25 px billing and 13.5 px result with the scale above. Keep 14.5 px Public Sans for the other pairs. Give the main event two firm rules and the existing blue-grey (`#E4EBF1` or `#212C3A`). Keep the winner’s check beside the name and the written finish in the same row.

![Current · The slot prints over the name and the finish wraps word by word, dark phone](../../../design/review-40/current/order-phone-dark.png) ![Mockup · Slot, pair and finish on separate lines, dark phone](../../../design/review-40/proposed/order-phone-dark.png)
| View at original size | Desktop light | Desktop dark | Phone light | Phone dark |
| --- | --- | --- | --- | --- |
| Card · running order | [Current](../../../design/review-40/current/order-desktop-light.png) · [Mockup](../../../design/review-40/proposed/order-desktop-light.png) | [Current](../../../design/review-40/current/order-desktop-dark.png) · [Mockup](../../../design/review-40/proposed/order-desktop-dark.png) | [Current](../../../design/review-40/current/order-phone-light.png) · [Mockup](../../../design/review-40/proposed/order-phone-light.png) | [Current](../../../design/review-40/current/order-phone-dark.png) · [Mockup](../../../design/review-40/proposed/order-phone-dark.png) |

With the full treatment, the proposed row spans y 568–708 at 390, **16 px clear**. At [430 × 932](../../../design/review-40/checks/card-430-dark.png) it ends at 663 above the dock at 812. At [320 × 568](../../../design/review-40/checks/card-320-light.png) it starts at 608. [After scrolling](../../../design/review-40/checks/order-320-light.png) it occupies 121–309 with the dock at 448. Allow that scroll. Keep long names, never shrink a control to win a line.

## The Books

**Follow cash down one edge.** Today the bound sheet runs 1,408 or 358 px wide, with an 8 or 5 px binding, 26 or 14 px side insets and 22 or 18 px section gaps. It already has a good double heading rule and distinguishes the closed week from the new one in the bar. But three totals read like separate counters. Display sets the title at 34 and 28 and cash at 40 and 34. Other totals are Public Sans 20, with Public Sans also drawing the 13.5 and 12.5 px entries.

**Keep the binding, square the corners, remove the gradient and shadow.** Cap at 1,040 px. Inset 32, 20 on tablet and 12 on phone. Use 16 and 12 between sections. Set a mixed-case title and three ruled entries, label, explanation and value. Put the explanation underneath on phone. Cash leads in Plex 600 at 24 and 21, other amounts at 17 and 16. A thin vertical separates Paid and Gate. A double rule picks out Net. Read across 6,648 paid to $14,958 gate and +$635 net. Retain the charts, town marks, written forecast and links to each night.

![Current · Cash over two summary figures, light phone](../../../design/review-40/current/books-phone-light.png) ![Mockup · A ledger with cash, net and gate on one edge, light phone](../../../design/review-40/proposed/books-phone-light.png)
| View at original size | Desktop light | Desktop dark | Phone light | Phone dark |
| --- | --- | --- | --- | --- |
| Books · circuit returns | [Current](../../../design/review-40/current/books-desktop-light.png) · [Mockup](../../../design/review-40/proposed/books-desktop-light.png) | [Current](../../../design/review-40/current/books-desktop-dark.png) · [Mockup](../../../design/review-40/proposed/books-desktop-dark.png) | [Current](../../../design/review-40/current/books-phone-light.png) · [Mockup](../../../design/review-40/proposed/books-phone-light.png) | [Current](../../../design/review-40/current/books-phone-dark.png) · [Mockup](../../../design/review-40/proposed/books-phone-dark.png) |

**Keep jumps reachable.** The 13 px condensed links measure about 25 px high on desktop, 44 on phone. Accounts currently scrolls the desktop links away and leaves a 720 px table in a much wider sheet. Pin a 44 px row of Public Sans links below the measured sticky bar, or at the top on phone. Allow wrapping for later sections. Recompute its height and heading offset on resize, zoom and font load. Mark the section in view, focus its heading after a jump and keep the heading clear.

At [768 px](../../../design/review-40/checks/books-768-dark.png), put the house bar over its figures so Office forecast stays on the sheet. On phone, put the linked night under Town, the forecast under its own heading and the labeled ticket price under House. In [narrow accounts](../../../design/review-40/checks/accounts-320-light.png) wrap the dated week first. If the values still will not fit, stack labeled amounts within the same entry. Never split a sign from its amount or hide a loss.

![Current · Tightly spaced weekly entries, dark phone](../../../design/review-40/current/accounts-phone-dark.png) ![Mockup · Ruled columns with the section links pinned above Accounts, dark phone](../../../design/review-40/proposed/accounts-phone-dark.png)
| View at original size | Desktop light | Desktop dark | Phone light | Phone dark |
| --- | --- | --- | --- | --- |
| Books · weekly accounts | [Current](../../../design/review-40/current/accounts-desktop-light.png) · [Mockup](../../../design/review-40/proposed/accounts-desktop-light.png) | [Current](../../../design/review-40/current/accounts-desktop-dark.png) · [Mockup](../../../design/review-40/proposed/accounts-desktop-dark.png) | [Current](../../../design/review-40/current/accounts-phone-light.png) · [Mockup](../../../design/review-40/proposed/accounts-phone-light.png) | [Current](../../../design/review-40/current/accounts-phone-dark.png) · [Mockup](../../../design/review-40/proposed/accounts-phone-dark.png) |

## The Port Quinlan Courier

**Lead with the result.** A 20 px condensed masthead and 13.5 px italic date share a line on desktop. A 46 or 28 px banner follows. The private forecast and heat then interrupt the story before the 17/24.65 serif lead. The 1 px tan edge, 20 px side insets and 10 px gaps give the full 940 or 358 px sheet one voice, including the player’s accounts.

**Set a Sunday sports page.** Keep the edition and headline. Centre the mixed-case paper name between double rules and put the date below it. Use a 44 or 30 px condensed headline at 1.05 leading, followed directly by the public lead, up to 62 characters per line. Use a 16 px serif pair and result with the critic’s line below. Keep names and nights openable. Let results stack if their column falls below 450 px. Give extra stories their own rows. Cut the phone inset to 14.

**Separate the Office report.** On desktop give roughly 620 px to news and 304 to the report, with 16 between. On phone, place the result of the player’s call under the lead, before Around the territory. Mark the report **Private** with a strong top rule, Public Sans 14/20 and Plex figures on desk stock. Keep the forecast, exact heat, gate and net there. Put heat by bout under one disclosure. Keep the public result, crowd account and attributed criticism in print. Apply the same boundary below the fold to promo effects, plans, private terms and office judgments. Check every public clipping and export for leakage. The pictures demonstrate placement only. Review 32 owns the reporting policy and history.

![Current · The player’s forecast sits in the paper, dark phone](../../../design/review-40/current/courier-phone-dark.png) ![Mockup · The story leads and a private report follows on the desk, dark phone](../../../design/review-40/proposed/courier-phone-dark.png)
| View at original size | Desktop light | Desktop dark | Phone light | Phone dark |
| --- | --- | --- | --- | --- |
| Courier · weekend edition | [Current](../../../design/review-40/current/courier-desktop-light.png) · [Mockup](../../../design/review-40/proposed/courier-desktop-light.png) | [Current](../../../design/review-40/current/courier-desktop-dark.png) · [Mockup](../../../design/review-40/proposed/courier-desktop-dark.png) | [Current](../../../design/review-40/current/courier-phone-light.png) · [Mockup](../../../design/review-40/proposed/courier-phone-light.png) | [Current](../../../design/review-40/current/courier-phone-dark.png) · [Mockup](../../../design/review-40/proposed/courier-phone-dark.png) |

## Lamplight Classic

**Read the hall and the opponents from the bill.** Keep PQW’s imprint, harbour skyline, painted grain, two-column wide composition and paired rules (3 and 1.2 SVG units). The 1,000 × 300 design is 1,388 × 416 on desktop and 338 × 101 on phone. Big Shoulders Display 800 sets the event, names, date and small lines at 84, 36, 20 and 16 SVG units. That gives nominal desktop sizes of 117, 50, 28 and 22 px. At 390 they dwindle to **28, 12, 6.8 and 5.4**. Enlarging only the headline would leave the ticket buyer guessing.

**Change ink and composition together.** Lay 25% oxblood over the painted ground, behind the skyline and type. Set every letter in cream, keep gold to rules and harbour detail, and separate the rules from the letters. Below 750 px of available bill width, stack issuer, town, event, date, hall, main event and opponents above the harbour. At 390 the bill becomes 338 × 305. Use 14 px for issuer and labels, 16 for date and hall, 24 for names and one eighth of the available width for the title up to 55 px. [The 320 px proof](../../../design/review-40/checks/classic-320-light-scroll.png) shows it after scrolling. Give longer names another line. Keep the Show Bill link and expose the complete date, venue and billing in the accessible text.

![Current · The date and hall in a narrow version of the wide bill, light phone](../../../design/review-40/current/classic-phone-light.png) ![Mockup · A stacked bill with cream type, gold rules and the harbour, light phone](../../../design/review-40/proposed/classic-phone-light.png)
| View at original size | Desktop light | Desktop dark | Phone light | Phone dark |
| --- | --- | --- | --- | --- |
| Classic · Saturday’s bill | [Current](../../../design/review-40/current/classic-desktop-light.png) · [Mockup](../../../design/review-40/proposed/classic-desktop-light.png) | [Current](../../../design/review-40/current/classic-desktop-dark.png) · [Mockup](../../../design/review-40/proposed/classic-desktop-dark.png) | [Current](../../../design/review-40/current/classic-phone-light.png) · [Mockup](../../../design/review-40/proposed/classic-phone-light.png) | [Current](../../../design/review-40/current/classic-phone-dark.png) · [Mockup](../../../design/review-40/proposed/classic-phone-dark.png) |

**Paint test.** Gold over flat oxblood scores 4.82∶1. One sample in the earlier review scored 3.50 on paint. The texture varies across the title. Both schemes returned the same minima.

| Minimum contrast against paint | Desktop | Phone |
| --- | ---: | ---: |
| Current gold event title | 2.41∶1 | 3.12∶1 |
| Cream alone in the same positions | 4.72∶1 | 6.11∶1 |
| Proposed event title including wash and reflow | 5.63∶1 | 6.09∶1 |
| All proposed poster lettering | 5.36∶1 | 4.95∶1 |

For each viewport, render the same SVG with lettering hidden to recover the ground. Compare black and white text renders to locate every covered pixel, including edges. Compare the specified solid ink to the ground at those positions using WCAG relative luminance. The worst current desktop ground was `#A34943` at (396, 604), phone `#923530` at (80, 360). All four unmodified poster-screen renders matched the original capture pixel for pixel. Across the five tested widths in both schemes the minimum for any proposed letter was 4.95∶1. Repeat when the crop, text, artwork or fallback changes. The tall result stamp and small calendar tile still need their own proofs.

## Build order after Version 257

The coordinator schedules one release at a time around save safety, Review 35 and the P2 capture window. These are proposed file lists under `packages/web/`. Each also touches `test-browser/smoke.cjs` in its own reserved window. Keep numbering, release records and publication with the coordinator. No cover, Office panel, packaging, engine, history or save changes are required.

| Small release | Files to touch | Evidence before handing back |
| --- | --- | --- |
| Uncover the bout | `src/page.html` | Isolate grid placement. Open, edit, close and return to each slot at both sides of 840 px, on the loop and Saturday. |
| Restore Classic lettering | `src/art.ts` (`classicPosterSvg`), `test/art.test.ts` | Check the entire painted wide title, other letters and flat fallback in both themes. Preserve other variants. |
| Fit the Classic to the sheet | `src/art.ts`, `src/main.ts` (`showArt`, `posterInfo`), `src/page.html`, `test/art.test.ts`, `test/bill.test.ts` | Switch by available width. Check long and missing billing, custom promotion, rotation, accessible name and Show Bill return. |
| Set the running order | `src/page.html` (shared type and rule settings, lineup) | Change row hierarchy and sheet measure only. Keep outcomes, promo order, editor and warning targets intact. |
| Shorten the card heading | `src/main.ts` (`cardsPanel` and warning rendering), `src/page.html`, `test/running-order.test.ts` | After copy approval, verify notes, cost, deadlines and both warning links with Stan’s reports and the first-week guide. |
| Date the desk | `src/ui/Home.tsx`, `src/ui/frame.css`, `src/main.ts` (pass the existing date into Home) | Keep every call, waiting state, link, portrait and alternative way to book. Check custom and returning careers. |
| Keep Books jumps in reach | `src/main.ts` (`booksJump`, `fitBooksJump`, `markJump`), `src/page.html`, `test/books-ledger.test.ts` | Measure the current top bar instead of relying on older masthead selectors. Exercise later sections, zoom, focus and return. |
| Rule the ledger | `src/main.ts` (`booksFile` and returns table), `src/page.html` | Verify positive, zero and negative balances, an empty book, long town names, visible ticket labels and unchanged weekly figures. |
| Separate the Sunday paper and the Office | `src/main.ts` (`frontPage` and bout rows), `src/page.html`, `src/courier.ts`, `test/courier.test.ts`, `test/call-lead.test.ts` | Use the existing report only. Check a regular week, Saturday photo, delegation and no personal call. Confirm private information stays out of public copy. |

Respect the [integration gates](../../INTEGRATION-PLAN.md#the-gates-between-the-tracks). Any new historical comparison, archive or retrospective press feature under Reviews 23, 30 or 32 waits for live P2 capture and P4 read rules. Keep layout work separate or defer it with the feature if the two cannot be separated.

## How to repeat the review

**Provenance.** [Current main at capture](https://github.com/jtsmith509/payoff/tree/cb5f5dc2276a00dcfab0a93939d7f30eb02266ab) · [Review 40](https://github.com/jtsmith509/payoff/blob/2cf67935e206de30217dd227b0b118000921ef42/docs/BACKLOG.md#review-40-establish-a-consistent-historical-brand-identity) · [rank 3](https://github.com/jtsmith509/payoff/blob/2cf67935e206de30217dd227b0b118000921ef42/docs/BOOKING-REVIEW-PLAN.md) · [working rules](../../../AGENTS.md). This is the first comparison under Option C. Keep the approved decisions here as the guide grows.

1. Run `pnpm install --frozen-lockfile`, then `pnpm build:web`. Serve the built beta site with the project’s browser harness. This run used Node 22.23.5, pnpm 10.28.0, Playwright 1.63 and Linux Chromium 156. Use isolated profiles, no existing career, guide completed and match show off. Choose the OS scheme before loading, reduce motion, wait for fonts and pictures, capture the viewport at 100% and device scale 1. Enable touch at phone width.
2. Take the cover, choose Road to December with defaults and dismiss the introduction. Capture opening prices and Home. Accept the Office figures, take Stan’s pick, then his proposed card. Capture the top and scroll to the lineup. Approve and run. Capture Sunday, Oct. 5 and open the Books on the closed week.
3. Use Delegate to play ahead to the last stop before the Classic. Capture the Dec. 15–20 card, open Books and jump to Accounts, then reload for Continue. Repeat in both schemes. The 44 current PNGs show the live build. No saves are supplied.
4. Mockups use script-free copies of those pages, the same embedded assets and new layout and sample text. The extra 320 × 568, 430 × 932 and 768 × 1024 checks resize these studies. They test the supplied content and geometry. They cannot prove live controls, other devices, print, future careers or every state of a sheet. Retest against the shipping base before building.

**Standing review.** For each visible change record its job, dated reference, what is fictional or simplified, an actual-size pair, the choice retained or removed and the effect on play. Check 320, 390, 430, tablet and desktop in both schemes. Try keyboard-only use, focus return, 200% text, long names and a wrapped action bar. Measure targets and contrast, including text over paint. No sideways page scroll or hidden action. Carry the evidence and any exception forward with the release.

Use [all four approved paintings](../../art/README.md). Keep Millbrook’s winter light and small warm accents, the same faces and convincing contact through both Stroud–Slade strikes, and the Channel 6 expression, ropes and camera. Check full action, still, portrait and print crops. Keep the reference originals out of the build. The program, running order, ruled daybook, sports page and two-ink handbill are period models for a fictional territory. These modern fonts approximate their jobs. Keep a source date, rights and credits with each future historical reference.

For print proofs start with 11 pt editorial text, 10 pt accounts, 0.5 pt rules and solid ink on untextured paper. Repeat headings, keep a bout together and replace interactive disclosures with the relevant printable facts. Exclude navigation and private notes from publicity. Check at physical size and in one ink before approval. Future work covers the wordmark kit, PQW stationery, local handbills, other screens, press and store assets. Keep those 1952 materials replaceable while PAYOFF, navigation, readability and existing career history endure.
