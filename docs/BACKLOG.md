# The Parking lot

Every development idea not yet built lives here, in one list. Each entry has a status line (raised, designed or partly built) and a pointer to its plan, report or decision where one exists. An idea leaves the lot only when the owner picks it up or drops it; built items move to **Shipped** at the bottom. Open items are split into **Short term** and **Long term**, each in number order, with the Talent follow-ups at the end of Long term; **Shipped** follows, also in number order. This file was formerly the backlog, and its entry numbers are kept, so old references ("backlog 57") still resolve.

**December 23 notes** — The owner raised 130 (a results page you can act on) and 131 (rival promotions, more towns, and a different map in every world), asked for 132 (pick wrestlers from a wall of faces), and flagged the old art now in 124.

**December 22 notes** — The owner raised 120–126: storylines for every feature, the draft and the cast, the sameness of play, an outside art review and a character generator, and heads that match the bodies.

**December 18 playtest** — See items 101–115 below and the [proposed release order](superpowers/plans/2026-12-18-playtest-releases.md). The sound review belongs to 89 and 100.

## Short term

What comes next on the 1952 game: jobs already queued, fixes from playtests, and features with a concrete next step. Tidied on 2026-12-24. Finished items moved to Shipped, overlapping ones were folded together, and the biggest ideas moved to Long term.

### 59. A year from scratch: the booking's memory and the office's screens (raised 2026-12-05, D185)

**Status:** partly built — the settled rules are built for new sandbox runs (D187, D188, I260, I261); the booker's and the Courier's lines, the authored scenarios and the other items remain · D185, `docs/SETTLED-PLAN.md`

**Shipped in Version 334 (I467):** [the booker and the paper remember](queue/Q88-booker-remembers.md) (Q88). **Queued:** [A career's last edition](queue/Q91-last-edition.md) (Q91).

- **Stan remembers what a payoff settled.** A longer record of settled pairs than the town rules' (a blowoff clears those): a recent settlement costs a pair when Stan starts a feud or picks a challenger; a title claim, a disputed result or another identifiable development lifts it, and becomes the Courier's headline when the pair returns. The test case: one pair holding all five reigns of a year, and a pair blown off twice still billed "finally catches". Measure first, as D182 did: how often a settled pair returns, and how soon. *Built for new sandbox runs (D187, D188, I260, I261, docs/SETTLED-PLAN.md): the crowd and the booker both remember; returns within 26 weeks 73% → 14%. Still to do: the booker's line when he passes over or brings back a settled pair, and the Courier's headline naming what reopened it (step 3); and the authored scenarios, each once its goals are measured with the rules (Road's December blowoff and Channel 6's renewal lean on the best pair: AI wins 13 → 5 and 11 → 1).*
- **Stan spreads the payoffs.** On a big show, which feud the night sells, which finishes underneath, which waits for another town or month (roster, crowd and calendar pressure); a second or third payoff still makes the card when it earns it. Today a feud due ends on the next big show (`runningPrograms`).
- **Development as an assignment.** "Give Logan six minutes with a steady hand on the road for a month", then a short report: did he earn another look. And the trade on the books between dates for tomorrow's draw and the names who fill the hall now.
- **Balance, over several starts:** cash doubled and every renewal kept in one Normal run; check across seeds before tuning.
- **The December budget leads with the house:** the projected house and the last comparable gate first; the production multiplier in the detail.
- **Reserve the main event and the title bout from the feud plan;** and the results credit the owner's main event when the owner moved it (the results said "his main event" after the player put the payoff on top and added the title).
- **The year-end review as an artifact:** the accountant's close, the title's lineage, the December clipping, Most Improved with before and after; name the critic's and the official stars wherever both appear.

**From 60** (2026-12-24): a prospect's plan is the same tool as a development assignment. Say who the prospect works with, who talks, where and for how long, then what changed and whether to move them up.

### 65. Grades for judgments, numbers for quantities (raised 2026-12-06, D195)

**Status:** partly built — venue sheets count seats and paid houses (I222), and Smart varies by difficulty (I239, engine 0.36.0). Normal roster comparisons use letters beside quantities (I380, Version 247). Item 8 already treats capacity and travel as quantities under D195. Checked 2026-12-22 on Version 278.

**Shipped in Version 338**, from [Q92's brief](queue/Q92-town-card-grades.md). No Atmosphere letter: no saved fact describes the room.

**Open:** Dated era, division and medium benchmarks on reports. Settle all-time Star Power and show dated and constant dollars with a base year before comparing eras.

- **First, the venue sheet:** "600 seats · Atmosphere A · Local appetite B+", with the records showing how many paid.
- **A benchmark for the letter bands:** grades relative to the era and division (for TV Presence, the medium), kept with each scouting report; difficulty widens or narrows the range, never moves the meaning.
- **Easy's raw scores:** show the same letters as everywhere else, with the range.
- **Backlog 8's capacity and travel distance** are numbers (seats, miles and hours); settle it there before the town and venue systems grow.
- **Star Power across eras:** decide between total drawing reach and standing among contemporaries before any all-time ranking.
- **Money across eras in the Books:** dollars at the time beside inflation-adjusted dollars, with the base year named; the paper keeps the dollars paid.

### 93. After the 0.67.0 playtest: the match show tells the match's story (raised 2026-12-15)

**Status:** quick fixes shipped (I346); three bugs fixed (I347); the headliner is the owner's (I348); the rest waits for design with the owner, one question at a time. From the owner's review of two campaigns on Normal (Road to December 2/3, The First Champion 3/3; six big shows, every one with a match show), desktop, laptop and simulated phones. Overall 8.5; the match show is "the right direction"; the First Champion's crowning, from the booking to the photograph on the office wall, is the benchmark for every big moment.

**Shipped in Version 333 (I466):** [the show's controls](queue/Q87-show-controls.md) (Q87).

**Shipped (I346):** the picture up to 720px on the arena's dark; Next bout ends a bout on its closing picture; the result line holds 2.5 s; the show's buttons 44px; a landscape phone puts the picture beside the words; the stipulations wrap on a phone instead of clipping.

**Bugs fixed (I347):**
- A week's notice no longer stays up after Play ahead moves on (Week 47 had still shown Week 44's).
- After the First Champion's crowning, the goals mark it done and the tile and phone home lead with the first defense.
- A December main event that can't be a blowoff (feud too young, or dropped by the office on a delegated week) now says so under the feud call, with the goal it misses.

**Decided and shipped (I348):** making a running feud the December headliner takes it over, so the office can't drop it at ten weeks.

**Decided (playback, the owner, 2026-12-15):** the first playback release has all four: a standing choice of how much to watch (Full show, Main event only, Results only), beside Motion and Sound and remembered in the browser; in-show controls (Pause/Play on Space, Previous bout on the left arrow, Jump to the main event); Watch again from the results; and Speed 1×/2×. Highlights is still open. Not yet specified or built.

**For design with the owner:**
- Playback: Highlights (the rest is decided above).
- The finish you can see: the decisive move, the cover, the count, the crowd; a near fall unlike the real one; now and then a doubt whether the finish called will happen.
- Two out of three falls: a fall scoreboard and a title card at each fall.
- Title ceremonies: a first champion, a defense ("And still"), a change of hands, a disputed retention; the result line says so first.
- The Lamplight Classic as its own night: the marquee outside, the Deluxe bill's burgundy and gold, introductions, a commemorative close.
- Moves by ring style (two beats each to start) and mannerisms by wrestler; faces for exertion, pain and celebration; heads matched to the body's angle; rim light for dark skin on dark ground.
- Each layer its own job: the show (what happened), the summary (how the night did), the Courier (what people will remember, in its own voice), the office report (what it did to the promotion), the Books (the record).
- Play ahead to the next big show from one place on a phone.

**From 91, 94 and 100** (2026-12-24):
- The order of a big night: the house, the main event, the finish full screen, the reaction, the morning paper, then the Show File.
- Signature moments, and the rest of "complete the show".
- The season's story, told as it goes: what the year has been about so far, and what December will settle.

### 96. What to paint next: the Regulars' later moments (raised 2026-12-16, D235)

**Status:** raised. Queued: [Cheating in full view, and a photograph](queue/Q102-cheats-and-a-photograph.md) (Q102) and [A slip, a telephone and a dark set](queue/Q103-slip-phone-and-set.md) (Q103).

The owner's art pack (`packages/web/art/regulars/README.md`, "What to paint next") lists five later collections, in the owner's order: the heel cheats in full view (the woman in red points first; two house sizes; only for a witnessed offense); the agent sends a photograph (a publicity envelope with the portrait, its reversed impression and a grease-pencil crop, the crop back on the bill); the card changes after printing (a substitution slip across the altered bout on the program, the bill underneath unfolding); an urgent call from the road (the same pay phone on and off the hook, a folded map, a message pad, one mechanical click); the broadcaster goes off air (the same parlor with an end slide, then a bare ring under work lights, a fictional announcer). Also held: the `alternates/` pair (six people in the front row), kept out until it has a matching cheer.

**The Regulars' seven deferred minors** (I356's final review) are fixed (I357, Version 224).

**Before any of these ships:** the packed scene data is 1,117 bytes under its budget after the Regulars, so a new painted scene needs a budget decision first; and a night with a painted finish already runs past the show's 55 s (56.7 s before the Regulars, up to 1.65 s more with a cover), which wants its own look.

### 98. Promotion Mode: an eight-season career from 1952 (raised 2026-12-17)

An outside audit played all six storylines and proposed Promotion Mode: an eight-season career, 1952–1960, in which standalone storyline wins unlock features for new promotions. **Its five bugs are fixed** (I362, Version 229): the Vacant Belt's "first champion", Office edits dropped by Delegate and Play ahead, Road's headliner plan missing its last start week, winning verdicts that marked unneeded routes ✗, and Channel 6's Home goal stuck on the renewal (with the c6-w38 question's $7,000).

**Status:** release 1 built (Version 230, D236, I363): New Game opens on Promotion Mode, an eight-season career from Tuesday, January 1, 1952 to January 1, 1960; The First Champion's win earns championships for the next promotion (the belt letter, the detour and return, Stan's belt proposal, the close). The calendar's Dec 31, 1951 start, the sandbox auto-crowning a champion and the sandbox's TV offer, once open questions, are settled in D236. In Version 243 (I376), the title and Load Game name the unread paper, year review or dated close. See 116.

**Queued:** [A career's last edition](queue/Q91-last-edition.md) (Q91).

**Open:**
- The other five stories (Three Saturdays, Road to December, Channel 6, the Television Bids, The Vacant Belt) as career introductions, locks and awards, in the spec's suggested order; Channel 6's release also switches on the Television Bids gate.
- The schedule planner for many stories (release 1 has one window, written as data so the planner can replace it).
- The final Courier, the last edition of a career.
- The eight-year ledger.
- Faster late-career saves: after the final review's fixes a Save As click at Week 415 measures 97 to 119 ms in desktop Chromium (was 196 to 270), most of it the one deflate a new week's save runs (about 66 ms in node); backups, unchanged saves and the slot listing no longer deflate or inflate. Phones will be slower. The rest of the fix is a deferred or batched write, which must keep the crash safety the win grant relies on, and a Load Game that doesn't read every row on each render. (Compacting old weeks is not needed: a Week 415 save packs to 183,508 characters against a 400,000 room check.)

### 111. A Circuit worth revisiting (raised 2026-12-18)

**Status:** Millbrook Armory approved as the visual reference under 101. The owner wants more pictures, local writing and memorabilia for each stop. Version 312 (I445) adds a [painted street for each stop](../design/five-streets/README.md) above the hall on the booking sheet. The practical details stay on the first phone screen. See 41, 44, 53, 99 and 100.

**Shipped in Version 353 (I486):** the first keepsake, a ticket stub from a Millbrook show the player ran ([Q113](queue/Q113-a-stub-from-millbrook.md), D239). The other six drawings are in [Q75’s study](../design/town-keepsakes/README.md).

**Open:** Give each stop its own interior, local voices and memorabilia. Try an illustrated route and a scrapbook of tickets, bills, clippings and gate tallies drawn from shows the promotion actually ran. Start with Millbrook Armory under 101.

### 123. A simulation, not a set of levers (raised 2026-12-22)

**Status:** Version 279 (I412) adds the packed-card warning, fixes the likely minutes and night reports, fits the falls slip on a sideways phone and tells a late feud how many matches it owes. The replay check loads a saved copy. Step 1 shipped in Version 273 (I406) after the owner's playtest ("much better than the older version"). The new career rules produced 1.33 breakouts and 0.61 year-end fades a year. The opening leader held first in 30.7% of years. See [the comparison and feud replay](SAMENESS-REPORT.md#as-built). The owner's playtest: the general shape of the game is right, but play feels mechanical, symmetrical and predictable. After a while it feels like pulling a series of established levers rather than managing a dynamic simulation, and it leads to repetition.

**Measured** (2026-12-22, [`SAMENESS-REPORT.md`](SAMENESS-REPORT.md)): 100 sandbox seeds over 5 years. The Star Power order hardly moves (rank correlation 0.93 from week 1 to 52), breakouts come once in about 8 years, the zero-sum win transfer decides who rises, and the build-and-rotate loop repeats last week's pairing in 70% of bouts. The owner set the order of six steps: Star Power first, then nights with a long tail, one-sided feuds, the rotate loop, match times and stipulations, and visible change over time.

**Decided, step 1** (the owner, 2026-12-22): Star Power as a random walk, with uneven wins and losses and a crowd reaction per wrestler per match, aiming at a "Lively" year (about one breakout, one fade, #1 holding on about a third of the time). Design: [`2026-12-22-star-power-walk-design.md`](superpowers/specs/2026-12-22-star-power-walk-design.md). Version 273 (I406) is reserved for it.

**Parked, step 3** (the owner, 2026-12-22): a feud that pays both sides each week it draws, with the challenger who has the star's number winning the blowoff clean, was built on `build/feud-pays` and tuned. Inside the Version 273 bands the pay is about 1% of the year's Star Power change: repeat winners reaching the top three 14.3% → 15.9% (target 40%), feuds ending with both up 27.7% → 29.0% (about 50%), veterans ending lower 85.0% → 84.8% (≤60%). The breakout cap is what stops it. See [step 3, parked](SAMENESS-REPORT.md#step-3-parked-a-feud-that-pays). The owner moved on to step 4, the rotate loop.

**Step 4 shipped** (2026-12-23, Version 277, I410): the rotate loop. A weeknight pairing that met last week rates 4% lower for each week in a row, to 12%. One that didn't meet rates 10% higher. The booker rests a feud on a promo when its repeat costs more than it builds. Card repeats fall from 70% to 43% (target about 40%). Main events fall from 94% to 76% against a target of about 50%: no setting reached it inside the Version 273 bands. See [step 4](SAMENESS-REPORT.md#step-4-the-rotate-loop).

**Step 5 shipped** (2026-12-23, Version 278, I411): the night decides. One roll per match per town sets its length and its rating, No DQ and cage are gambles, and the booker says how a surprising match went. 72% of matches run within 3 minutes of the booking, 12% are 6 or more off, and 10% move half a star. The gap between a match's shortest and longest town is 6.7 minutes against a target of about 8. See [step 5](SAMENESS-REPORT.md#step-5-the-night-decides).

**Step 2 closed** (2026-12-23): nights with a long tail of ratings came with step 5, whose star targets are met. One match in 54 moves a full star.

**Step 6 shipped** (2026-12-23, Version 285, I418): towns with tastes. Every world deals each town one love and one hate, and you can name a town for the booker to win over. A named town goes from 50 to about 60 in a year and 64 in two, for about the same money. The best-liked town after year one is still the best after year five in 37% of careers (86% before, target about half). No way of booking is best in more than 39% of worlds. See [the report](TOWN-TASTES-REPORT.md).

**Open:** The heat projection still carries this week’s repeat multiplier forward. The release owner accepted 0.61 fades a year. Of the bottom-half wrestlers who beat one opening top-three rival in at least three weeks, 201 of 1,404 (14.3%) finished in the top three against a 40% target. Each loop counts once, with a second win for a separately booked Saturday. The owner shipped step 1 without that target; a challenger who keeps beating a star and goes nowhere is carried into step 3 (one-sided feuds), which should measure the same 40% figure. Step 3 is parked. The original brief: find where the sameness comes from before adding anything: weeks that play out alike, wrestlers who behave alike, advice that points the same way every time, results that follow the inputs too closely, and towns that respond alike. Measure it with long harness runs and the owner's play: how often the best choice is the same one, and how much two careers from different seeds differ. Candidates already in the lot: short-lived condition and form (45), the crowd's memory of predictable finishes (14), repetition and freshness (117), wrestlers with ambitions and ties (117), rivals and a moving market (88), returns and public promises (100 D) and events the promoter doesn't control. Keep every explanation honest (91).

**From 107** (2026-12-24): any measure of the crowd at the bell, and whether excitement or fatigue carries from one bout to the next. Keep both apart from weekly heat and each town's interest in the next visit.

### 124. The opening, the New Game banners and Home: an outside art review (raised 2026-12-22)

**Status:** Version 317 (I450) adds the [whole-game picture list and comparisons](../design/art-list/README.md), replaces the opening’s lock-up, strike and slam with ink and gives a new free agent the usual portrait on arrival. Road to December already has a painted ticket window. The old marquee appears when the painting is missing. The owner chose the house style (D238) and approved the road repaint and taller phone crop (Version 272, I405). The loading pass is built in Version 275 (I408). An outside review of Version 267 found that the opening and title screen bring Payoff close to a finished release, but that three art directions compete and a few framing, resolution and loading problems remain. Verify each finding at playing size before changing anything.

- **House style.** Two strong directions are on screen together: an inked 1950s screenprint or fight poster (the empty armory) and a painterly mid-century editorial oil (the snowy exterior and Promotion Mode's office). The proposed rule: painterly for places and environments, and inked poster or halftone print for wrestlers and wrestling action. This is the owner's decision. It revisits D237 and affects the finish poses in 110.
- **Opening beats.** Quiet exterior, quiet empty ring, loud match, then back to the empty ring for the menu feels back and forth. Try exterior, match, then the empty ring settling into the menu, or two beats only. Hold the exterior at full clarity a little longer, or move slowly toward the lit doorway.
- **The match painting.** The lifted wrestler's torso and head cross the standing wrestler's shoulder, so the limbs read as tangled at a glance. The front boot nearly touches the bottom edge. Redraw it with a clear silhouette in the chosen style.
- **Title screen.** Group "First-week guide" tightly with Play Road to December, and add space above Load Game and New Game, so the guide reads as part of that choice.
- **New Game.** The Road to December banner looks like pixel art beside paintings. Its ARENA sign is cropped at the top, and its title sits over the bright marquee. Give every banner a dark scrim behind its title, and replace this one with a painted arena exterior.
- **Home.** The MON–FRI · 5 TOWNS road picture looks soft beside sharp type and sharp road markings. Its green road sign is blank: paint period lettering on it or show the week's route there. On a fresh load the picture flashes an empty rectangle, and the matchup cards show flat cartoon portraits before the halftone portraits arrive. Preload them, or fade in from a plain placeholder.

**Earlier work.** The road and first stop (I405) and the [loading flashes](../design/picture-flashes/README.md) on Home and through play (I408) are done. No wrestler in the portrait pool has only flat art. The small venue icons on results are still drawings. A missing assignment, a failed file or a standalone page without its folders can still use the drawing.

**Five halls and the big night** (Version 288, I421). [Q14](../design/five-halls/README.md) replaced the five flat hall views, both seasons of New Game’s small hall, the harbor studies and the marquee close-up. Home’s big show uses an inked arena with an empty ring. The two little wrestlers are gone from the fallback too. The small venue icons on results come after the results page is redesigned (130).

**Open:** Review the opening’s pacing and the title menu grouping separately. Keep the remaining file-free drawings as substitutes for now. The older ring bodies belong with Q41 and the small results venues with 130. See 92, 101, 110, 112 and 113.

**From 76** (2026-12-24): settle the type and palette, then a ringside title screen, the Office as headquarters and a victory screen with a look back at the season.

### 129. Writing that repeats, falls flat or reads oddly (raised 2026-12-23)

**Reopened** 2026-12-23. After playing with the new writing, the owner says it's better but "still feeling very mechanical, wooden, rote and formulaic." [Writing that knows the story](writing/VOICE-PLAN.md) has the causes, eight real weeks before and after, and a five-step plan. The owner approved it the same day, in the voice of its samples. Step 1 is [Q61](queue/Q61-stop-the-repeats.md) (Version 320, I453).

**Status:** Steps 1 to 4 of the writing plan are live: all 174 stories, told only when they're true (Version 388, I522, on 2026-12-25; [the proof](writing/PROOF-REPORT.md)). Next: the owner reads eight weeks in a row, then a skeptical reader does. Still repeating: the clippings when a feud ends, and the lines At ringside ([the brief](writing/LAST-LINES-BRIEF.md)). Earlier: step 1 went live in Version 320 (I453, Q61). The owner approved the [voice pages](writing/VOICES.md) on 2026-12-23, and [the first 55 stories](writing/STORIES.md) are written and edited. The owner picked Gemini in [the blind trial](writing/FEUD-TRIAL-RESULT.md) (D246), and [the brief for the next 84](writing/REST-BRIEF.md) went to the owner on 2026-12-24. All of its answers are in and edited: [the next stories](writing/STORIES-2.md) run from 56 to 174, the belt and television included. **Next:** the paper's memory in code, so each story runs in a week it's true of, then the proof (VOICE-PLAN step 5). Each career draws fresh eligible stories in its own order. The booker rests a wording for eight weeks and checks the last two houses. The paper shortens repeat mentions and prints only reactions it can explain. The line-picking fix shipped in [Q9](queue/Q9-no-repeats.md) (Version 283, I416). The 60 new pools had no premature style repeats. The lists still share sentences, and 65% of wrestlers share at least one program line. The owner chose Gemini from the blind trial on 2026-12-23. [Its twenty pieces](writing/SET-1.txt) are kept, and two briefs ask for the rest: [sixty bios](writing/FULL-BIOS-BRIEF.md) and [eighty Courier stories](writing/FULL-COURIER-BRIEF.md). Q33 (Version 300, I433) rests a column for 52 weeks and varies the monthly Saturday advice with the last house and rating. [The last brief](writing/BELTS-BRIEF.md) covered the belt and television.

The owner's playtest: "it is clear that we need a lot of help writing. Our stories are repetitive, and some are bland, and some are weird." Wrestler bios repeat too.

**Found** (Version 278, 60 new promotions and 20 booker-run years):
- **How lines are picked.** One background sentence goes to usually all 28 wrestlers, and each ring style has a single habit line. Four headlines lead 80% of road weeks, and 71% of the stories are set in Port Quinlan.
- **How they're written.** Background lines avoid names and pronouns, so nobody is in them. Each part is drawn on its own, so the parts don't add up to one life. The 17 written cast biographies follow one thread from childhood to a ring habit, and read well.
- **What the paper has to report.** In those years 91% of road main events ended in a steal (47%) or a disqualification (44%), and 5% ended clean. New wording can't make that varied. It's a booking question for 14 and 123.

**Decided** (the owner, 2026-12-23): fix the picking first, and hold a blind trial of two writers on ten bios and ten Courier stories. The game keeps to fixed, approved lines with names and numbers filled in. Nothing is written while playing.

**How many:** measured on Q9's branch. In 60 opening pools of 28, a style never had more than 15 brawlers, 9 of any other style or 6 masks. The set covers that without a repeat, plus two bios for newcomers in each unmasked style. Over 832 booker weeks, 47% of road stories were steals and 45% disqualifications. In 60% the same two had headlined the week before. The full set has 33 steals, 30 disqualifications, 19 clean wins and 8 draws, and picking the true one that has waited longest should bring each back about once a year.

**So far** (2026-12-23): edited and kept are all [sixty bios](writing/BIOS.txt), [eighty stories](writing/COURIER.txt), and [the five halls' pages and twenty new trades](writing/HALLS-AND-TRADES.txt). The owner flagged the halls' pages, and [the character study](CHARACTER-DISTANCE-REPORT.md) says the trades would halve the near-twins. [Q17](queue/Q17-new-writing.md) put all of it in the game (Version 291, I424).

**Open:** Give the paper a memory in step 2. The story list is unchanged. Later voices for the paper are in 117 (Reviews 32 and 40).

**From 57 and 91** (2026-12-24):
- One record of what matters, read by the booker, the Courier, the Office and the files: past meetings and disputed results, the player's plans, deadlines, title history, last week's crowd, and who should inherit a departing wrestler's heat. This is the paper's memory of step 2, shared.
- The booker may disagree or be wrong, but the reasons show an understanding of the week.
- The other storylines' opening screens (Road to December, Channel 6, The First Champion, The Vacant Belt, The Television Bids) in the approved voices, and the accountant's voice for the gate.

**Bios** (the owner, 2026-12-24): "I also want to break the formulaic nature of the wrestler bios." Of the 60 complete lives, 52 have exactly five sentences, 50 give a job, 44 a way into wrestling and 54 a ring style to match. The [approved voice](writing/VOICES.md) for the files drops that pattern. Vary the length and the form too, and use facts from the wrestler's own file. [The new brief](writing/FILES-BRIEF.md) went to the owner for Gemini on 2026-12-24. [A hundred cards](writing/CARDS.md) came back the same day, from that brief and [a second](writing/CARDS-BRIEF-2.md), and were cut to about 26 words each. Every one of the 28 opening wrestlers gets a card that's true of them. **Shipped in Version 363** (I496, check 1660). Everyone in a new career has a card except the written cast, and so did all 167 hires over twelve careers of three years.

**From the forum scan** (2026-12-24): players name the same voice everywhere and lines that repeat as signs of a machine. Ringside still repeats. In the reading test one cheer came back 636 times. Give the crowd’s lines the same rest the booker’s have.

**From the second Safari playtest** (2026-12-26, [Q130](queue/reports/play-392.md)): the paper's memory ends with the career, so a returning player reads the same column again. "Five Draws" and "Gets Even" ran word for word in two careers. "Gets Even" also fits a man with fifteen wins as well as a man who had never won, and that difference was the story. Remember across careers on the same computer, and split the challenger's first win from his latest.

### 135. Pick a reason, on other screens (raised 2026-12-23)

**Status:** raised. 133 shipped in Version 306, so this is ready to design with the owner.

The owner, on the broadcast sketch: "Once its done, I want to explore whether we can carry any of this over to other parts of the game. It gives the player clear but useful directions, the ability to see the consequences of their choices, and breaks up spreadsheet heavy feel. I'm not sure whether we want to give that on Hard mode."

**What carries over:** choose what you're trying to do, see what it should do, then see what it did.

**First to look at:** booking the main event, starting a feud, and ticket prices.

**On Hard,** recommended: keep the reasons and the results, and hide the forecast ranges and the odds. To settle with 133's design, since the broadcast is the first screen to need it.

### 140. Ring, Talk and Look, and clear types of wrestler (raised 2026-12-23)

**Status:** raised and measured twice. [Q35](RING-TALK-LOOK-REPORT.md) tried the owner's version: workers won 25 of 60 territories, mixed rosters 16, talkers 12, two stars 6, and giants and idols 1. [Q47](RING-TALK-LOOK-REPORT.md#q47--can-the-booker-make-giants-and-idols-win) gave the booker the new way of ranking pairs and that alone changed nothing (3 wins of 60). Counting Look at the gate gave giants and idols 12 and cut the workers’ lead from $34,996 to $5,806. None of 200 real drafts held all six types. [Q57](RING-TALK-LOOK-REPORT.md#part-three--six-clear-types-at-the-draft-table) saved ten draft places in 28 for the six types. Every pool then held all six, and four of them won at least 8 of 60 territories. The ordinary booker earned 15.9% less in the first year, so the draft and the booker have to change together. The design comes next, for the owner to approve.

**How the owner thinks about them**
- Ring mainly drives the match (star rating). Talk drives heat (letter grade). Look can enhance both: "a high Ring score with a good Look will also put on matches with better heat".
- A poor Look can hurt: "a Look score below a certain number can actually act as a multiplier of less than 1".
- Clear types: "a giant who can't work might still get a Look in the 80's or 90s, but we could have great workers who can talk but don't look very good".
- "Do we have a diverse enough roster, with enough permutations, to allow lots of different strategies?"

**How it works today**

| | Match rating | Heat |
| --- | --- | --- |
| Ring (`physicality`) | About 30% of a match's base quality (0.3, 0.2, 0.5, 0.3 across the four phases) | None |
| Talk (`storytelling`) | About 40%, the most of the three (0.4, 0.5, 0.3, 0.4) | Half of where a feud starts, and all of what a promo adds |
| Look (`persona`) | About 30% (0.3, 0.3, 0.2, 0.3) | The other half of where a feud starts |

- They're added together (`match/quality.ts` `PHASE_GRADE_WEIGHTS`, `rel/relationships.ts` `heatBase`, `speakerMult`). Nothing multiplies, so a poor Look adds less but never drags the rest down.
- Talk steadies a match too: `resolve.ts` takes 80% of the match's consistency from it.

**What 20 more points across the whole roster is worth** (40 worlds, 26 weeks, the computer booking; the feuds' starting heat raised to match)

| Raised by 20 | Match rating | Heat | Gate | Average Star Power |
| --- | --- | --- | --- | --- |
| Ring | +0.25 stars | no change | +2.2% | +15 |
| Talk | +0.31 stars | +0.07 | +5.7% | +64 |
| Look | +0.23 stars | +0.04 | +3.9% | +54 |

Talk is the best grade to have for everything. Ring is worth the least money.

**How varied the rosters are** (100 draft pools, 2,800 wrestlers, true grades)
- 90% of wrestlers sit between 23 and 60 in each grade. Half of every pool is between 40 and 60 in all three.
- 80 or more in anything happens only to the one or so specialist placed in each pool (102 in 2,800).
- Talk and Look come from the same two traits, charisma and creativity (`gen/derive.ts`). They're within 10 points of each other for 22 of every 28 wrestlers.
- Size does nothing to Look (correlation 0.03).

| Type | Per pool of 28 | Pools with one |
| --- | --- | --- |
| Big (250 lb or more), Ring 40 or less, Look 70 or more | 0.02 | 2% |
| Ring and Talk both 60 or more, Look 45 or less | 0 | 0% |
| Ring 65 or more, Talk and Look 45 or less | 0.13 | 11% |
| Talk 65 or more, Ring 40 or less | 0.06 | 5% |
| Look 65 or more, Ring 45 or less, Talk 50 or less | 0.01 | 1% |

**The direction I'd take: the owner's version**
1. Ring drives the match, Talk drives heat, and each keeps a small part in the other.
2. Look becomes a multiplier on both. Average is 1. A great Look lifts match and heat, and one under a set mark cuts them.
3. Size feeds Look, so a giant gets a high one without having to work or talk.
4. Every pool draws a mix of clear types: giant, plain-looking worker who can talk, silent technician, talker who can't work, matinee idol, all-rounder. The mix differs by world, so the strongest plan does too.
5. Wider grades: real weaknesses in the 20s and strengths in the 80s, beyond the one specialist.

**Where wrestlers come from** (the owner, the same day: "I also want to make sure we have a variety of backgrounds that are realistic - former athletes, amateur wrestlers, strongmen, etc. I want it to feel true to the era without being a direct representation or facsimile.")
- **What's missing:** none of the sixty new bios (`docs/writing/BIOS.txt`) has a college athlete, an amateur wrestler, a footballer, a boxer, a strongman or a circus or carnival performer. The twenty new trades don't either. My briefs asked only for trades and family businesses. The older pool in `biography.ts` has none.
- **Backgrounds to add, for both divisions:** college and club wrestling, football, boxing, strength shows and weightlifting, circus tumbling, the carnival's wrestling tent, shot put and discus, swimming, gymnastics, softball, rodeo. Military service stays out, as in every bio. The everyday trades stay, as the largest share.
- **A background means something.** An amateur champion leans toward Ring. A strongman leans toward size and Look. A carnival hand leans toward Talk. A tumbler flies. It leans and never decides, so a poor one still turns up.
- **Never a copy.** Every wrestler is invented. No bio may put together two or more details that point to one real wrestler, such as an act, a college, a hometown and a famous match. No real names, teams or schools, and no nationality or race played as a gimmick.
- **How it gets written:** [a brief for Gemini](writing/ATHLETES-BRIEF.md), twenty-four bios tagged by background, division and size. All twenty-four are [edited and kept](writing/ATHLETES.txt), waiting for the design. The tags let the design connect a background to the grades later.

**To measure before choosing numbers** (queued as [Q35](queue/Q35-ring-talk-look.md)): whether three or more kinds of roster can each win, and that no one grade is always the best buy.

**Ties:** 123 (sameness), 139 (who turns up as a free agent), Q7's near-twins study, 125 (distinct characters), Q17 (the new bios and trades).

### 141. The #1 contender (raised 2026-12-23)

**Status:** open; the owner's idea. Today's rule is traced and measured. A sketch is below, and no design is written.

In the owner's words: "For the Road to the Champion mode, and also for the broader game, we need the concept of a #1 contender." Read as The First Champion storyline (item 49) and Promotion Mode's belt (item 98).

**What happens today**
- The champion's match on a big show is the title match (`ai/booker.ts`), so the shot goes to whoever is already facing the champion. Nobody has to earn it.
- For the crowning, the page suggests pairs by best match on paper, hottest rivalry and biggest draw. A wrestler's wins aren't considered.
- The belt adds nothing to ticket sales, by an earlier decision (D138: no lift until one is measured).

**Measured:** 12 worlds, two years each, with the computer booking. 265 title matches.

| Challengers | |
| --- | --- |
| Had won fewer than half their matches in the eight weeks before | 62% |
| Were in the bottom half of the roster by wins | 51% |
| Were among the top three by wins | 23% |
| Hadn't won their last match | 65% |
| Had met the champion already in those eight weeks | about 20 times in the middle case |

The belt had about 8 reigns in two years, close to a new champion every three months.

**Sketch (not decided)**
- **One name everyone knows.** Beside the champion there's a #1 contender, or an open spot. The Office, the Feuds page, the wall and the Courier all show the same name.
- **Earning it.** The booker keeps three names in order, from the last eight weeks: wins, and who they beat. A contender's match between two of them settles it. The player can also just name someone, which is quicker but gives the crowd less reason to believe it.
- **Losing it.** A clean loss to anyone but the champion, losing the title match, eight weeks without a match, or leaving the promotion.
- **What it's worth.** A title match against a contender who earned it sells more tickets, and the longer the two have been kept apart, the more it sells. That gives the player something to weigh: the two best draws can work together every night now, or be saved for the big show. A title match against someone with no claim costs the belt some Prestige.
- **The First Champion.** The two who meet for the first belt are the first two contenders. The route D168 left for later fits here: four wrestlers, two qualifying matches and a final. After the crowning, the next job is finding a contender for the first defense.
- **What each level shows.** Jobber sees the three names and why. Veteran sees the names. Champion sees the contender and works out the rest from the results.

**Measured** in [Q29](TITLE-SHOT-REPORT.md), 60 territories and two years:
- Giving the shot to the best record over eight weeks raises challengers from 41% wins to 76%, and the belt still changes hands as often.
- With an earned challenger selling 10% more tickets, half the big shows carry a title match, and profit rises about $8,400 over two years. At 3% or 6% the title is worth passing up.
- Keeping the champion and the contender apart for up to eight weeks usually costs nothing, so the player can choose it.
- A contender's match is expensive as a rule: the spot was empty on one big date in seven. As a choice it's fine.
- 92% of the time some other match had a better forecast than the earned one. That's the trade the player should see.

**Ties:** 49 and 60 (the championship stories), 98 (Promotion Mode), 123 (sameness), 133 (a contender is a good reason to put someone on television), 139 (a free agent with a name could step in as a contender), 140 (types of wrestler).

**From 56 and 100** (2026-12-24): title history that ticket buyers respond to, and a public promise (a shot, a rematch) that comes due.

### 143. Music (raised 2026-12-23)

**Status:** the owner wants "enough music so it's not noticeably repetitive" (2026-12-24, D240). [The brief](MUSIC-BRIEF.md) now plans twelve tunes by one small band, about 40 minutes before a repeat. **The player and nine tunes shipped in Version 354** (I487, [Q114's report](queue/reports/Q114.md)), on for a new player and easy to turn off (D244). Since Version 364 they're three seconds apart (187), about 22 minutes before a repeat. The owner confirmed the tunes can be used. Music for show night is item 170.

**What the owner asked for:** "high quality but synthetic era appropriate music. I'm thinking just instrumentals, maybe slow jazz or big band, something that repeats simply so we're not having to make massive amounts of music."

**What exists:** the show has a bell, a crowd and impacts, all recorded (89). One Sound switch covers them. The opening montage uses the same sounds. Nothing in the game is music.

**Direction**
- **The office first:** twelve tunes for most of the week, slow and quiet, with a minute of silence after each. This replaces the single loop first planned.
- **Later, one piece each:**
  - The road: one of the office tunes, a little quicker.
  - Show night: a big band, before the bell and on the results.
  - The year's biggest night: its own opening, for item 93.
- **One small band through all of them,** so many tunes still sound like one game.
- **Quiet during matches.** The crowd and the bell carry those.
- **Its own switch and volume,** apart from Sound. It starts only after the player presses something, as browsers require. It's on for a new player (D244).
- **Separate files, loaded when needed.** The page has almost no room left under its 3 MiB limit. A tune is about 2 MB. The offline single file plays without music.
- **How it gets made:** the owner runs a generator from a brief we write, then picks from a few tries. Ask for an original tune, never a named song, band or player. Keep the generator's license terms with the files, and check they allow a game that's sold.

**The owner's reference** (2026-12-24): the opening music of [this video](https://youtu.be/Wn5ydAVyUz8), "a potential inspiration". Ask what to take from it (tempo, instruments or mood) before writing the brief. The brief still asks for an original tune.

**Try first:** six office tunes, for an hour of play.

**Ties:** 89 (sound), 93 and 100 (the big nights), and the entrance music in the long-term list.

### 148. One trick beats the booker (raised 2026-12-23, from Q28)

**Status:** open. [Q34](STOP-THE-TRICK-REPORT.md) tried three small rules in 60 new territories, and none stopped it: draws still won 47 to 53, disqualifications 53 or 54, and never settling 49 to 54. Today's rules stay for now. [Q49](STOP-THE-TRICK-REPORT.md#part-two--where-does-a-trick-stop-paying) tried rules about a run of the same finish. The best pair cut what draws add from $47,045 to $17,543 and disqualifications from $27,536 to $9,834. Never settling still won 45 of 47 and kept $69,659, so today’s rules stay. [Q58](STOP-THE-TRICK-REPORT.md#part-three--what-does-settling-a-feud-cost) asked what a player loses by settling: $2,255 at the gate over four weeks and $5,941 over 26, because the next feud starts cold. Stopping a feud’s growth after six weeks cut the gap from $75,473 to $41,061, and never settling still won 32 of 40. [Q101](STOP-THE-TRICK-REPORT.md#part-four--a-quicker-start-after-a-payoff) tried the other half, a quicker start for the feud that follows a payoff. Never settling still won 31 to 37 of 40, because fewer than seven of the booker's 24 feuds a year are declared and only a declared one gets the help. Today's rules stay.

**From the forum scan** (2026-12-24): "exploits that just rendered the game boring" is on players’ short list of what’s wrong with AI-made games, and fans of management sims care most about balance.

**Next:** a design with the owner. Five studies of small rules have not stopped it, so the answer is a bigger idea about what a crowd does with a feud that never ends.

[Q28](ONE-TRICK-REPORT.md) had the computer follow one rule blindly for three years in 60 territories. Three rules beat the booker nearly every time:

| Rule | Beat the booker | Added over three years |
| --- | --- | --- |
| Call a draw whenever it fits | 59 of 60 | $113,336 |
| End every main event by disqualification | 56 of 60 | $64,735 |
| Never settle a feud | 56 of 60 | $65,466 |

A draw builds the most heat, spends none of it and nobody refuses it. A disqualification builds a lot and spends little. A feud that's never settled keeps selling. Twelve other rules lost or came out even, a flat $2.50 ticket among them.

The game asks the player to read the night (123, step 5). These three make reading it unnecessary, so they matter more than their size.

### 149. What five years wore out (raised 2026-12-23, from Q30)

**Status:** partly built — the eight problems in [Q33](queue/Q33-year-five-fixes.md) shipped in Version 300 (I433). The rest is for design.

[Q30](YEAR-FIVE-REPORT.md) played one career to the end of 1956. The belt, the vacancies and returning wrestlers kept it alive. What wore out:

- **The writing.** 37 of 52 headlines in year five had run before. The paper lost the player at week 91, when a whole story came back.
- **Money.** $322,995 in the bank and "little reason to risk it". Nothing to spend it on.
- **Promises.** The player wanted to promise a challenger the big show and have the paper remember it. See 141.
- **Unfinished business.** Two champions left for money with the belt. There was no way to go after them or bring them home. See 139 and the rival promotion idea.

**From 100** (2026-12-24): returns after time away, and public promises the crowd remembers.

### 150. An introduction between the draft and week one (raised 2026-12-23)

**Status:** raised. To be designed with the owner before anything is built.

The owner: "We need a better 'onboarding' experience. Right now, the player drafts their roster, and the first thing they do is set ticket prices. We need an intermediary screen where the player gets to know their roster, the circuit, and the promotion. I'm thinking maybe our 'Street Fighter' style intro screen for the players, and a map showing the circuit, the town and their preferences, as well as some kind of visual introduction for the organization and its style. Basically, an overview of all of info that's variable for that game, as a mix of 'we're presenting this in a fun way' and 'we need you to have this information'."

**What it holds**, everything that's different in this territory:

- **The promotion.** Its name, its look, its style and its money.
- **The roster.** Everyone just drafted, on the wall of faces (132). Pick one to see who they are and what they're good for.
- **The circuit.** The map, with each town, its hall, its night, and what it loves and hates.

**To settle in the design:**

- *What the towns give away.* Tastes are hidden on Veteran until you've run enough shows there, and on Champion always. The introduction has to say something about each town without spoiling that.
- *How long it takes*, whether it can be skipped, and whether it can be opened again later.
- *What it replaces.* The note from the booker and the first-week guide say some of this now.
- *Written storylines.* They have fixed towns and rosters, so they may need a shorter one.
- *Room for later.* Rivals and different maps (131) and types of wrestler (140) would join the same introduction.

**What a newcomer needs, measured.** [Q81](queue/reports/Q81.md) played the first four weeks three times, as somebody new to wrestling, a fan new to managing and an experienced player. All three sold every seat on the first Saturday and lost money that week. The first question each of them had was how many tickets pay the bills, and no page answered it. Its ten facts, in the order they were needed:

1. The opening week has four road gates. The draft's loss estimate is a sample of five.
2. What the signed team costs if nobody shows up, and how many weeks $50,000 buys.
3. Rent is only one bill. A sellout can still lose money.
4. A point pays 1% of a gate that wrestler works. Somebody on the bench still has a guarantee and counts toward the 75.
5. The five stops, their sizes, and the Monday that becomes the big Saturday.
6. The biggest draw, the best worker and the best talker actually signed, with a reason to use each.
7. Which rivals the office wants to bring back, and why.
8. A call is an instruction. A road call repeats all week, and a Saturday call is for that show.
9. Which towns' tastes this office knows, and how much it has seen of the others.
10. What December compares, and what folding means.

Nobody needed the locked storylines, the list of openings or another reminder that it's the 1950s.

**From 122** (2026-12-24): a line each for ring name, side, tier and what the wrestler is good for; ambition and ties to others on the roster; and the same view kept in reach from the Roster.

### 163. One look, one name on the phone (raised 2026-12-24, from the phone review)

**Status:** on the list at the owner’s request (2026-12-24). It needs a sketch and the owner’s yes before anything is built.

An outline only on what you can press, three button styles, one name for each step, a small × in place of *Dismiss*, and no words under 12 px. The same clean-up on every screen size is 166. See [the phone review](PHONE-REVIEW.md).

### 164. Shorter first screens on the phone (raised 2026-12-24, from the phone review)

**Status:** on the list at the owner’s request (2026-12-24). It needs a sketch and the owner’s yes, and it waits for the three pages in pictures (Q105, Q106 and Q108), which change the same screens.

One line for the week, one row above the tabs, a Card tab that opens on the match, Draft and Roster rows rebuilt for a phone, and one note at a time on Home. See [the phone review](PHONE-REVIEW.md).

**A tester, after eight seasons** (2026-12-24): "The interface can become overwhelming. Important features are buried beneath expandable menus". That was said of the whole game, not only the phone. Before the sketch, list every fold on Home, Card, Feuds and Talent, with what's in it and how often a career needs it.

### 166. Look like nobody else (raised 2026-12-24, from the forum scan)

**Status:** on the list at the owner’s request. It needs a sketch and the owner’s yes before anything is built.

"It all looks the same" is one of the two most common complaints about AI-made sites and apps. Payoff's posters, halls and faces are its own. Around them, the page uses the marks people have learned to spot. Its styles hold about 50 rules for a coloured bar down the left of a box and 104 for all-caps labels, and there are about 650 middle dots in the code, as in "Heel · Power · 29".

- Keep the paper, which fits 1952, and the poster type for things that really are printed.
- Drop the left bars. Say what a box is some other way, or leave it plain.
- All caps only where a printer would have set them: posters, tickets, mastheads.
- Half the dots. Two facts can take a line each, or a sentence.
- Sketch four screens first, before and after: Home, Roster, the bout and the results.

It joins 163 on a phone. See [the scan](PHONE-REVIEW.md#what-players-complain-about).

### 167. What's new (raised 2026-12-24, from the forum scan)

**Status:** on the list at the owner’s request. Ready to sketch.

People assume an AI-made game was made in a weekend and left. Payoff has had more than 300 versions, but a new player can't see that anybody is minding it. One short page, reached from the title and Settings: dated entries in plain words, three or four lines each, about what changed for the player and why. Newest first, small fixes left out, no version numbers a player wouldn't use. It opens by itself for nobody. Entries come from the releases that shipped, and each release adds its own.

### 175. How Payoff was made (raised 2026-12-24)

**Status:** the owner asked for it (D247, and the goal behind it, D248), and approved the words it opens with (D249). The rest needs a design with the owner before anything is built.

A part of the website that tells how the game was made and says outright where AI was used: the code, the pictures, the music, the announcer's voice, the crowd and the writing. The owner's aim: "people who still dislike AI-coded games as an inherent matter will still dislike it, but people who dislike AI-coded games for specific reasons will have no basis on which to object to Payoff." So every specific complaint gets a fix, or a plain answer about where the game falls short.

- **One disclosure, word for word the same everywhere:** the site, Credits (165), any store page, the profiles and every post. Write it first; the rest quotes it. It names each part and who did what: what the owner decided, wrote and tested, and what the tools made. A short version may leave detail out, never a whole use of AI.
- **Start from [the forum scan](PHONE-REVIEW.md#what-players-complain-about):** each common complaint, what Payoff did about it, and what's still open.
- **Score ourselves on VibeCodingScore before anybody else does.** GM Games, which also keeps [a list of games credited with AI](https://gmgames.org/developer/artificial-intelligence-ai/), posts one under new games on r/gmgames. It says a high score isn't held against a game, so the two to win are Transparency and Product Maturity. Its headings, read on 2026-12-24 from reports on two other games:

  | Heading | What it looks for | What we can show |
  | --- | --- | --- |
  | Scope vs Build | how much game for how many people, how fast | the dated history, and one person directing it |
  | AI Development Evidence | what the maker says, and whether it's the same in each place | the one disclosure |
  | AI-Native Stack & Workflow | the tools and the pace | the tools by name and what each did |
  | AI Transparency (yes or no) | whether AI's part in the game itself is admitted, not only the edges | the code comes first in the disclosure |
  | Overall score | the four above | it will be high, and we say so |
  | Product Maturity | bugs after launch, saves kept, quality reports, time spent testing | how many checks run on every change, the save tests, what went wrong and when it was fixed (167) |
  | Estimated Footprint | a guess at the AI use, and what testing it should have bought | a real figure if we have one, and the simulations we ran |

  It also asks whether the process burdens players: testing, old bugs coming back, odd cases, and saves. Each needs something a stranger can check.

  Both games got a "NO" on transparency and "Some Volatility" on maturity, for reasons we can avoid:

  - **The announcement is read by itself.** One studio had owned up to its AI use elsewhere and still got the "NO", because the release post didn't say so. Every post carries the disclosure in its own text, with the code named first. A link isn't enough.
  - **Saying less in one place than another counts against you.** The other maker named the tools for tests and statistics in one post, and called all the code human-written on the store page.
  - **Bugs fixed after launch count as volatility,** even with good reviews: rules that treated the player and the computer differently, sums that were wrong, slow or broken long saves, and a phone version out after six days of testing. Before launch we show what we tested for each of those, and for how long. For ours that means the same rules for the player and the booker, the money, saves over many years, and the phone.
- **A third report used other headings, and scored the pitch itself.** Plan for both kinds:

  | Marker | What raised suspicion or lowered it | For Payoff |
  | --- | --- | --- |
  | Launch copy | "the old games are dead, so I'm building the modern one", then a list of features | open with a wrestling decision the player makes, not the state of the genre |
  | Features against proof | a big scope is fine if the maker says what isn't done | say what's built and what isn't, in the same post |
  | Address | a custom domain helps; a default hosting address hurts | link only to payoffwrestling.com |
  | Genre authenticity | the working language of the sport, and how the rules were tested against it | the booking: who can afford to lose, why a feud pays once, what a town remembers, the 1950s sources |
  | Account history | an older account that already talks about the subject | post from an account the owner already uses |
  | Evidence elsewhere | an AI mention found on another page counted most against that game | nothing to find, because the post already says it |
- **Show the work, not only the claim:** a few decisions with the pictures that were turned down, a study that changed the game, a bug and how it was found.

### 176. The promotional kit (raised 2026-12-24)

**Status:** the owner picked the logo on 2026-12-24 (D249): number 3, the ticket. The rest of the kit follows from it.

Payoff needs a logo, its social profiles and the artwork to go with them before anybody is invited in. The logo comes first, because the profile picture, the banners and the store art are cut from it. Then: the r/PayoffWrestlingGame page and the other profiles in the game's own voice, a short and a long description, screenshots taken at the right sizes, and a press page. The disclosure in 175 goes on every one of them. The older lists are under Reviews 37 to 39 in the long-term section.

### 177. The page that sells the game (raised 2026-12-24)

**Status:** the owner asked for it. It needs a design and a yes, after the logo (176) and with the disclosure's wording (175).

Somebody who has never heard of Payoff needs one page that shows what it is: the feature list, screenshots, maybe a video walkthrough, and a way to play. The owner's words: "a marketing page that shows the feature list, screenshots, maybe a video walkthrough, etc."

- **Open with a decision, not a feature.** Two wrestlers, one of them has to lose, and the player finds out why that's hard. The demo is the best argument, so Play is on the first screen.
- **Only the real game.** Every picture is a screenshot of a page a player can reach, on a computer and on a phone, taken from the build that's live and retaken when a page changes. No mock-ups and no painting passed off as play.
- **A short feature list with the proof beside it.** Each line gets the screenshot that shows it. What isn't built yet is on its own line and says so. The VibeCodingScore reports in 175 marked games down for long lists with nothing behind them.
- **The video, if we make one:** one week from the price to the paper, played for real, with captions, and no sound until somebody asks for it. The office music and the show sounds are already ours to use.
- **The disclosure is on the page,** in the same words as everywhere else, with a link to How Payoff was made (175).
- Questions for the design: does it replace today's front door at payoffwrestling.com or sit beside it, and does the page collect anything, such as an email address for launch news? My advice is to collect nothing.

### 178. More controls for setting up the universe (raised 2026-12-24)

**Status:** the owner asked for it. It needs a design and a yes before anything is built.

The owner, on New Game's Career setup in Promotion Mode: "Let's put more controls for setting up the universe on the to-do list."

Today it has five controls: difficulty, what you feature, how you build the roster, a first-week guide and a territory number. The first four are about you and the help you get. Only the territory number changes the world, and it's a number with nothing said about what it brings.

- **Everyone gets the same world unless they open Advanced.** An empty territory means number 2, every time. *Random territory* is a link inside Advanced. That works against the owner's aim that each world be truly unique (131).
- **Settings to consider,** from what already changes between worlds or is fixed in one place today:
  - *The money:* opening cash and hall rent.
  - *The roster:* how big it is, how good, and how old.
  - *The free agents:* how many pass through, and how good they are.
  - *The towns:* what each one loves and hates, and how strongly.
  - *Television:* whether a station comes calling, and when.
  - *Belts and visiting stars:* on from the start, or earned.
  - *Later, when they exist:* more towns, a different map, rival promotions (131) and the year it begins.
- **A few named worlds first, the dials behind them.** A boom town, a lean year, a young roster: one press for most players, and *Change it yourself* for the rest. The card says in a line or two what this world has and what makes it hard.
- **Kept fair.** Difficulty stays about information. A world that's easier or harder than the standard one says so, and a finished career names the settings it was played with.

**To settle first:** which settings matter to the owner most; whether a new career should deal a random world unless asked not to; whether changed settings still earn unlocks. Each setting needs a measured range, so none of them makes a career that can't be lost or can't be won.

**Fits with:** 37 (Create a Promotion and a small editor), 71 (one open sandbox), 131 (rivals and a different map), 150 (the introduction, which can show what the settings made).

### 181. Match length needs a real choice (raised 2026-12-24)

**Status:** the first half shipped in Version 367 (I500), with 180. The second half, a real reason to go short or long, needs a design and the owner's yes. The owner: "The UI/UX for match length is not helpful at all."

In the owner's picture 20, 23, 26 and 30 minutes all read 3–3.75★. Only 59 reads differently. The page is telling the truth: those lengths really are worth the same, so there's nothing to choose.

Measured on 774 pairs from twelve territories, a plain main event in the middle of the week:

- The best length is 13 to 18 minutes for most pairs, and about nine different lengths come within 0.05★ of it.
- Six minutes short of the best costs about 0.15★. Thirty minutes costs about 1.2★, because the wrestlers tire at about 21.
- Two out of three falls is paced, so a pair tires much later. That's why the owner's four choices matched.
- The other effects are small or hidden: six minutes or less counts as a squash, which costs the loser more, and minutes come out of the card's 100.

**First half: show it straight.** One line from short to long in place of five boxes. It marks where this pair is best, where they start to tire, and how many minutes the card has left for the matches still open. Move along it and the rating moves with you. Lengths that come out the same aren't offered as separate choices.

**Second half: make it matter.** Give short and long matches something of their own, so the best rating isn't the only answer. A quick win could make a new star look dangerous and leave him fresh. A long one could warm a feud more and leave both men tired for Saturday. Each needs measuring first, so that no one length always wins.

### 183. Choose who talks (raised 2026-12-24)

**Status:** the owner: "We need to make sure we have user selection of promos performers on the to do list." Ready to design with the promo card (75's editor is the base).

The game can do this today, and hardly anyone will find it. The full card has a small *Add a promo* link that opens a speaker, a target, a subject and a tone (75, D211). Book your card match by match and it never comes up. In a new career's first week the booker added two promos himself, and the only sign was "94 left for 5 open bouts (after 2 promos)".

- **Ask on the way.** After the last match is booked, one step: who talks this week? The booker's pick is ready, so it's one press to agree.
- **Pick from faces,** as on Pick wrestlers: each with a Talk grade, who they're feuding with, and what the talk would do to the heat.
- **Then who it's aimed at,** or no one. No promo is a choice too, and gives the minutes back to the matches.
- **Say it in the summary.** "This week: 1 bout, 2 promos" becomes who is talking about whom.

Managers and valets as speakers stay in 75.

### 186. The week's figures as pictures, not a wall of small text (raised 2026-12-24)

**Status:** the owner, on the bottom of the results: "This data is good, but this formatting/presentation is terrible. Just a wall of small text. We need to find a better approach." A sketch comes first, then the owner's yes.

The results page is about 4,200 px tall. The newspaper takes the first 3,150. Under it the page turns dark and lists the same week again as text: a line of costs, five rows of nights, a sum written out to the cent, and a table of matches that are already on the cards above.

**What to build,** in place of everything under the paper:

- **One answer first.** The week's profit or loss, large, with a single bar: what came in on one side, what went out on the other, split into wrestlers, halls, travel and the office.
- **Five nights side by side.** Each is a tile with the hall's picture, seats filled as a row of heads or a bar, the money made on the night, and one mark: sold out, up on last time, or lost money. The big show's tile is larger.
- **Press a night to open it.** Its cost bar, what helped and hurt the crowd as two or three short tags ("Closing promo +2%", "Finishes cost some buzz"), and its matches as the same cards used above, for the ones that differed that night.
- **Say each thing once.** Match results stay on the cards. Cents, the officials' decisions and the full sum move to the Books, one press away.
- **On a phone** the tiles stack two across and nothing scrolls sideways.

**Fits with:** 185. "Crowds against the forecast" and "Bouts against the booker's forecast" are already on this page, folded shut under *The week's numbers*. They belong on the tiles and cards.

### 192. A farewell worth eight years (raised 2026-12-24, from a tester's eight seasons)

**Status:** drawn on 2026-12-25: a clickable sketch with two real careers, in `design/farewell/` (the last paper, a wall with a frame for each year, everybody who worked there, the marquee going dark, one page to keep). **Approved** (D254): built as drawn, with the booker speaking last, as Version 337 (I470, checks 1400–1409). It takes in 98 and Q91's part of 59. Briefed for Codex as [Q128](queue/Q128-the-farewell.md).

The tester: "After eight years of championships, betrayals, financial recoveries and memorable rivalries, the game presented a surprisingly understated career summary. A promotion with this much history deserves a more elaborate farewell."

**Today** the last page is the promotion's name, a date, one line of figures for each year, the stories you've won, and three buttons. No faces, no belt, no matches, and nothing about how you ran the place.

**The game already keeps** each year's best match, biggest crowd, Classic and closing cash, every title reign, every feud and how it ended, and who left and why. So a farewell can be about this career, not a set of figures. A goodbye that could belong to any other career hasn't done its job.

**To settle:** what it's made of (the paper's last front page, the office wall coming down, the people who were there), how long it runs, and what a promotion that went broke gets.

### 202. A roster page as good as the best (raised 2026-12-24)

**Status:** the owner, on the Roster tab: "This screen I would describe as "serviceable" - it works, and it feels fairly standard. But let's look at the best in class management sim games to see if there's any other best practices we can adopt." Looked up on 2026-12-24; the five below are recommended. The sketch is finished ([design/next-pages](../design/next-pages/README.md)) and **approved** (D254): Version 396 (I530, checks 2050–2059). Briefed for Codex as [Q129](queue/Q129-the-roster-in-shape.md).

**What the best do:**

- **Football Manager plans ahead.** Its [Squad Planner](https://community.sports-interactive.com/sigames-manual/football-manager-2023/your-squad-team-report-and-dynamics-r4727/) shows this season, the next and the one after, by who is still under contract, and later versions [mark where depth is short](https://www.footballmanager.com/features/recruitment-revamp). Its Experience Matrix sorts a squad into developing, emerging, peak and experienced, colored by how much each matters.
- **Out of the Park Baseball colors its ratings** [from blue down to red](https://manuals.ootpdevelopments.com/index.php?man=ootp19&page=ratings_overview). One player said of its lists, against a rival's, that [views plus color make a massive difference](https://forums.ootpdevelopments.com/showthread.php?t=258912). Where the color isn't explained, players [complain](https://forums.ootpdevelopments.com/showthread.php?t=256861).
- **Basketball GM compares and acts in bulk.** [Tick several players in any table](https://zengm.com/blog/2025/01/bulk-actions/) to compare them. It has a panel for what a roster is made of, and [brought the old table back](https://zengm.com/blog/2026/12/old-roster-composition/) beside the new one.
- **The warning:** Football Manager 26 swapped its dense tables for tiles, and a [review](https://www.galaxus.de/en/page/football-manager-26-is-floundering-in-an-interface-labyrinth-40507) says it shows fewer figures at a glance and hides the rest behind icons. So the table stays.

Most of this was read through search results, because the sites themselves are blocked from this workspace.

**Worth borrowing, in this order:**

1. **The shape of the roster, above the table.** Who can top a card, who fills the middle, who opens, with faces on one side and heels on the other, so a hole shows as an empty space: "Only one face can carry a main event."
2. **Color behind the grades,** strong to weak, with the letter always there and a key.
3. **What's coming.** Contracts by the month they end, who is still improving and who is past the best years, so a hole is seen before it opens.
4. **Compare two or three wrestlers** side by side.
5. **Use the empty panel.** *Select a wrestler* fills a quarter of the page with nothing. Show the first name on the list, or the shape of the roster.

**And take away:** "Booked" on every row (mark who *isn't*), the pay trade under each name outside the Contracts view, and a Release button on every row (it belongs with the wrestler it's about).

### 203. The circuit as a map you can walk (raised 2026-12-24)

**Status:** the owner: "I'd like some more interconnectivity amongst the venues in the circuit. At the very least, I want to be able to use arrows or buttons to scroll through the other cities without having to go back to the main screen. Also, it might be fun to have a map of the Tidewater Circuit, instead of a table." The sketch is finished ([design/next-pages](../design/next-pages/README.md)) and **approved** (D254): Version 393, with 216 (I527, checks 2010–2029). Briefed as [Q123](queue/Q123-map-and-company.md).

**What's wrong today:** the Circuit tab is a list of five links on an empty page. Each hall's page goes back to the list and nowhere else, so looking at all five takes ten presses. On the list, every town says "no shows yet" in week one, and the hall paintings aren't there at all.

**What there is to use:** the painted map from the air is finished ([`design/illustrated-route`](../design/illustrated-route/README.md)): the five halls, the road between them, places for each town's name, night and taste, and marks for *Tonight* and *Played*. It was made for the introduction (150), which can share it.

**To draw:**

- **The map is the page.** Press a hall to go in. Each label has the town, its night, what it loves, and how its houses have been: empty in week one, "Sold out" or "Half full" after that.
- **Every hall has a way on.** *‹ Port Quinlan* and *Fairview ›* on each hall's page, in the order the road runs, with the arrow keys and a swipe doing the same. From Friday's hall it goes round to Monday's.
- **A small strip of the five halls** at the top of each page, so any town is one press from any other.
- Port Adair joins the map in Television Bids. The studio (204) has its own place on it.
- On Champion the tastes stay hidden, as they are now.

### 204. The television studio (raised 2026-12-24)

**Status:** the owner: "We also need an entry in the circuit page for the TV studio, with art, images, artifacts, sounds, etc. The filming aspect is completely ignored in the game." It takes in the open parts of 82 (a painted view of the televised hour, with its cameras) and 80 (the commentator as somebody). The sketch is finished ([design/next-pages](../design/next-pages/README.md)) and **approved** (D254): a place you visit, with the cameras still going to the halls. Version 397 (I531, checks 2060–2069).

**What's wrong today:** a broadcast is a choice at a desk and a letter from the station. The only picture is a couple at home watching a set. Nobody sees a camera, the lights, the man in the booth, or a wrestler finding out the red light is on.

**To draw:**

- **A place on the map:** the station's building, with its mast, joined to the road once a station carries you.
- **The studio's own page,** like a hall's: the floor painted with the cameras, the lights and the interview corner; who works there; your record on the air; the next broadcast.
- **Things to look at,** which fill up over a career: the run sheet for the last hour, the cue cards, the sponsor's product, a photograph of the first broadcast.
- **The hour itself, seen from the booth:** what goes out on the two cameras, with the commentator's line, on the night of a broadcast. It should tell you something you can use: who the camera likes.
- **Sound:** the floor manager's count, the hum of the lights, a station jingle.

**To settle with the owner:** in the game now, the station sends its cameras to a hall and carries part of that night's card. In 1952 many stations put wrestling on from their own studio, with a ring and a few dozen people on folding chairs. Either works on the page. A studio with its own ring would also be a sixth night of work, and that changes the money.

Shows went out live then, so the page's words stay live: no tape (`era-words.test.ts` holds this).

### 208. What a loss does to Drawing Power (raised 2026-12-24)

**Status:** studied, and the proposal is **approved** (D254): Version 380 (I514, checks 1830–1839). The owner: "Does it make sense that Drawing Power is always an inverse relationship between winner and loser? … In real life, it seems like most matches will increase the drawing power of the loser, even at least a little. … There are circumstances, like a monster heel getting beaten cleanly by a low ranked face, that should result in lower star power. But it needs to be dynamic across a range of variables."

**What happens now** (24 careers, two years each, 52,605 losses):

- 57% of losers go up that night: 38% after a clean loss, 80% after a dirty one, 96% after a disqualification. The usual move is tiny.
- The page says otherwise. It shows a plus for only 22% of losers, and 11% after a clean loss, because it averages in a 1 or 2% chance that the crowd turns on him, which costs an eighth of his power.
- The rules barely ask who beat him. A star beaten by somebody with less than 70% of his power still goes up 37% of the time. A small man who loses clean to somebody with twice his power goes up 53% of the time, against 38% for clean losses overall.

**The proposal.** A good loss to a bigger name lifts him toward that name. A clean loss to a smaller name costs more, most of all at a big show. A crowd rarely turns on a man who lost a great match, and does so more easily on one who was shown up. Finish, crowd, heat and the match itself count as they do now.

| | Now | Proposed |
|---|---|---|
| Losers who go up | 57% | 67% |
| After a clean loss | 38% | 63% |
| The page shows a plus | 22% | 59% |
| Small man, beaten by somebody with twice his power | 53% go up, no gain on average | 67%, +1.8% |
| Star, clean loss to somebody half his size | 15% go up, −0.2% | 1%, −0.7% |
| Star who loses a match of 4★ or better | Not split out | 83% go up |
| Average roster power after two years | 499 | 496 |

It changes the engine, so new careers only, with a full calibration (Version 380, I514, checks 1830–1839).

### 216. The promotion's file and the circuit's, in pictures (raised 2026-12-25)

**Status:** drawn as page 7 of `design/next-pages/`, beside 203's map; **approved** (D254): Version 393, with the map (I527, checks 2010–2029). The owner, with a screenshot of the promotion's file: "The circuit info also needs a UI/UX/visual upgrade, and we need to introduce the logo." Briefed as [Q123](queue/Q123-map-and-company.md).

This is what opens from the round badge beside the promotion's name: *Letterhead*, with a button at the bottom to *Itinerary*, the circuit's own file.

**What's wrong today:**

- It's one long page of headings with a line or two under each, then a table of towns. The only picture is a small flag with three letters on it, and the page runs past the bottom of the window.
- The promotion wears two different marks at once: a round badge at the top of the screen and a two-color flag on its letterhead.
- The same facts are said twice. "Remember who cheated whom" is in the history and again under *Known for*.
- The part that changes from week to week (champion, best match, biggest crowd) is last, below the fold.
- The territory is a table of seats and rent, though the halls are painted and the map from the air is finished.
- "Colours" is spelled the British way in an American game.

**To draw:** one mark for the promotion, used everywhere; the map with its five halls in place of the table; the champion, the best match and the biggest crowd as pictures near the top; the history once, and short. One press from here to any hall.

### 220. Streets in the right season (raised 2026-12-25)

**Status:** the art is in (2026-12-26): [three streets, with Channel 6's building](../design/seasons-and-a-station/README.md), painted as [Q126](queue/reports/Q126.md). The month still has to pick the street. What Version 384 (215) left.

For the build: the new streets have blank signs, while today's five carry painted lettering, so the page sets the type itself on the new ones. The closer pictures of the halls keep the weather they were painted in, so the Armory has snow in every month; a street in June above a hall in snow would be a new fault, and both need the same season. The station's cut-out and its place on the map are for Version 393, and its wide view for 397; both are measured in the design's README.

Each town has one painted street, so Millbrook has snow in June and Fairview has summer in January. Paint winter streets for Fairview and Cedar Falls and a bare one for Millbrook, matched to the [five streets](../design/five-streets/README.md), and let the page pick by the month the way the road already does.

### 223. Sounds that belong to the place (raised 2026-12-25)

**Status:** filed. Next: a short list of sounds, then the owner's word on it.

The owner: *"Could the game use background sound effects during page or screen transitions or movement? The music is great, but it feels like of one dimensional."*

- Short and quiet, and from the place you're in: a drawer opening on the Books, a letter sliding out in the Inbox, a rubber stamp when you sign somebody, tires on the road between towns, a low room tone under the music.
- Two or three takes of each, so none of them wears thin. As easy to turn off as the music.
- Some can be cut from the recordings we have; the others need a short recording prompt for the owner.

### 225. The Feuds tab, in pictures (raised 2026-12-25)

**Status:** **approved as drawn** (D258, [design/feuds-and-posters](../design/feuds-and-posters/README.md)), as Version 398 (I532, checks 2070–2079). The owner, with a screenshot of the tab in week three: "Are we planning a UI/UX/visuals upgrade on the Feuds tab? If not, we need to. It's another example of the spreadsheet type style I want to move away from." *Start a feud* (201) is the other half of this tab and is approved, so the two should look like one place.

**What's wrong today** (week three, four feuds, a wide window):

- The feuds are the best stories in the game, and the page is a table of eight columns. The faces are two overlapping circles about the size of a thumbnail.
- It never says what a feud is about. One row names its story (*Cut Him Down to Size*); the other three say only who labelled them: *The booker's*, *Grown*.
- Two columns say the same thing on every row: *First eligible Feb. 23* and *Stale by December*. A column that can't tell two feuds apart isn't helping anybody choose.
- *Built* is a bar with a green tick and a red tick that nothing on the page explains.
- *Book this feud* is on every row, including the two that are already on this week's card.
- The bottom half of the page is empty.

**To draw:** each feud as a face-off with both portraits large; one line for what it's about and one for what happened last; the heat as something you can feel rising or cooling; where it is on the road from its first match to its payoff, with the dates; and the one thing worth doing about it this week. The hottest feud leads. The table stays one press away, for a career with a dozen of them, with its search and filters. On Champion it must show no forecast.

### 226. The Classic decides the money ending in Television Bids (raised 2026-12-25)

**Status:** approved (D255, D259), as Version 399 (I533, checks 2080–2089). [Q124](queue/Q124-the-classic-counts.md) measured it and stopped where its brief says to: no single money goal set in week 40 lets the Classic decide it, because the difference between just clearing the hall's gate and selling out is about $597. It proposes two figures instead, $25,500 clear **and** a Classic that draws $500 more than every ending needs. That decided 25, 28 and 22 of 40 fresh territories at the three levels, with each level winning about as often as today. The owner said yes to both (D259). Tested once more on territories 201–240, it decided 29, 29 and 26 of 40 and cost Jobber four wins where the limit was three. The owner accepted that and asked for a warning when even a full house at the price set can't reach the gate (D261). Codex builds it now.

The owner: "Make the Classic count." Q90 found that the last show of the story never decides its money ending. One figure, $26,500, serves every territory, and they arrive at the Classic too far apart for it: 23 of 40 had the money already and 17 couldn't reach it with a full house.

- **Measure first,** on Q90's forty territories and forty fresh ones: what's there before the Classic, and what a weak, an ordinary and a full Classic each leave.
- **Then set the goal for the territory** when the letters come, not one figure for all, so the night decides it in most territories. It's said once, in week 40, and doesn't move afterwards.
- **Keep** how often each level of play wins the ending today, the other two endings, and what the money plan says about the gap (Version 336).
- **New stories only.** One under way keeps its $26,500.

### 227. A small, cheap roster makes too much money (raised 2026-12-25)

**Status:** the study is in ([report](CHEAP-ROSTER-REPORT.md), Codex's Q125, 26 December 2026): it's real, and bigger over four years. Next is a design with the owner, after the salary talks (389) and Drawing Power (380), which both change it.

**What it found (40 territories, four years, the booker's cards):**

- **The cheap crew is richer in all forty.** The bank at the median: no cap $141,736, a cap of 45 points $266,467, the ten cheapest men signed by hand $627,029, the lowest cap $770,440. The ten cheapest men save $763,787 of pay over four years and give up $307,393 at the door.
- **Only the top of the card sells.** The main event brings 27% of a night's draw and the next match 9%; every match under them brings less than 5%. In ten careers, two wrestlers and one match a night beat every full roster.
- **Three rules were tried.** Making towns want new faces over four visits did the most: it cut the ten cheapest men's lead over the 45-point crew from $364,771 to $19,265, but it broke four of ten of the smallest crews. None of the three yet makes an expensive roster pay for itself.
- **To try next:** the faces rule, with a way to see it before signing anybody, on all forty territories.

Twelve new careers (seeds 1–12) run by the booker for two years, each played three ways: no cap, a cap of 45 points, and the lowest cap the page allows (32 to 43 points).

| | No cap | 45 points | Lowest cap |
|---|---|---|---|
| Cash after two years, median | $97,835 | $190,937 | $332,480 |
| Gate and refreshments, against no cap | | 1% lower | 5% lower |
| Wrestlers at the end, median | 11 | 11 | 9 |

The lowest cap finished richer in all twelve careers. The crowd hardly notices the smaller, cheaper roster, so nearly everything saved on pay is kept. The cap only made it easy to see: anybody can sign that roster by hand today.

- **Check first** that it holds over more territories and a longer career, and when a player, not the booker, runs the cards.
- **Then find out why the gate barely moves:** how much a card's draw rests on its top two or three wrestlers, what the men underneath add, and whether towns tire of seeing the same nine.
- **Judge it against** what the owner wants from pay: a roster that costs more should be able to earn it back.
- **Goes with** the salary talks (212, Version 389) and the share of the gate (139), which both change what a point costs.

### 229. The announcer's lines, recorded again (raised 2026-12-25)

**Status:** waiting for January 2027, on the owner's word. Today's recordings stay in the game until then.

The owner: *"The voiceovers "This match is scheduled for one fall" sound very robotic. We'll need to do another pass on them in the future."* Then: *"let's keep them as they are for now, and add re-recording on the list for after the new year."*

- **What there is:** nineteen spoken lines (I506), one take of each, all in one voice. On a six-match card "This contest is scheduled for one fall" is heard up to five times, the same reading every time.
- **All nineteen together, in one new voice.** The voice used now is one of ElevenLabs' default voices, which expire on December 31, 2026, so a new take of one line wouldn't match the other eighteen. The recordings we have keep working.
- **Several takes of the line heard most,** and two or three of the calls for the main event, the winner and a draw. The show picks a different one each time.
- **A man in a hall, not a reader.** Each prompt says where he's standing, how big the house is and what he's announcing. The owner's prompts have to stay under about 300 characters.
- **First:** two or three voices reading the same line, for the owner to choose from by ear.
- **With them:** the radio and Channel 6 (233), recorded in December as placeholders.

### 230. The promoter's desk, painted (raised 2026-12-25)

**Status:** the painted sample is in ([Q122](queue/reports/Q122.md), [the two desks side by side](../design/painted-desk/README.md)), reviewed and accepted, and the owner said yes on 2026-12-26 (D260). To be built as Version 406 (I540, checks 2150–2159), with the letter's fold moved off the text. It adds about 320 KB of pictures beside the page on a desktop and 125 KB on a phone, none of it inside the page.

The owner, on the Inbox in week 5: *"This version of the desk is a good start, but we'll need to give it a polish. It's still looking a little "16-bit"."*

The layout stays (387): the blotter, the open paper, the spike, the folder, the drawers. What makes it look that way is that every object is a flat shape the browser draws, while the halls and the ring are paintings.

- **The wood** is upright streaks that repeat. It should be one painted desk top with grain that runs along it, worn at the front edge, and never the same streak twice.
- **The blotter** is flat green with a grid of dots and four plain triangles. It wants felt, ink stains, and leather corners with stitching and thickness.
- **The nameplate, calendar, spike, folder and drawer** each have their own light and their own kind of shadow. One lamp should light the whole desk from one side.
- **The paper** is one flat cream. It wants a little tooth, a fold or a curl where it was mailed, and an edge. The words on it stay real text, dark on light and as readable as now.
- **The empty places** under the drawers and beside an open letter can hold what a promoter has lying around: an ashtray, a telephone, a coffee ring, a ticket roll. Nothing there looks like a button.
- **It still has to work:** 320 px to a wide window, the largest text, both themes, and pictures that arrive late or not at all. The art loads beside the page, never inside it.

### 232. Your card, as the town sees it (raised 2026-12-25)

**Status:** **approved as drawn** (D258, [design/feuds-and-posters](../design/feuds-and-posters/README.md)), as Version 405 (I539, checks 2140–2149).

The owner, on Home in a big-show week with the card set and not yet run: *"Shouldn't we be using in universe artifacts like posters, announcements, etc. here?"*

The page (347) has the right facts and good portraits, in the same dark panels as everything else. The game already prints a wall poster, a handbill, a ticket, a program and a newspaper advertisement for every big show. They sit in the Show File, where a player sees them after pressing for them.

- **A big show:** the wall poster goes up on Home, with the main event's faces, the names, the hall, the date and the price. The rest of the card is printed under it in order. It's what a promoter would be looking at that week.
- **On the road:** a window card for each town, in that town's own stock, with its date. The town's sheet is one press away.
- **What it's worth to you** stays beside the print: the expected rating, the heat before and after, Drawing Power, the gate. It looks like your own notes and never like part of the poster, since no poster would say who wins.
- **Announcements:** the advertisement in the Courier, a title match called as one, a telegram from a visiting star, a *Change of bill* slip when somebody can't appear.
- **Not the same as the Card tab.** That page (200, Version 394) is where you change the card. This is where you see what you've made before you run it.
- **Keep:** *Approve & Run* as the one main button, *Change the card*, *Undo*, Saturday and the road apart, every figure from a forecast the game already makes, and nothing hidden from Champion showing on it. Reads at 320 px. It reuses the printed pieces the game has, so the page barely grows.

### 237. The paper, the radio and Channel 6 as places with people in them (raised 2026-12-25)

**Status:** the owner: *"We need to make sure the local TV, radio station and newspaper feel like they have an identity."* One design covering all three, for the owner's yes before anything is built.

**Today:** the Courier's editor has a written voice (VOICES.md, 129) and no name or face. Channel 6's manager counts telephone calls and worries about the sponsor. The radio has a few lines between songs and nothing else.

**To settle for each one:** its look (masthead, call letters, mark), its sound, two or three people you'd recognize, what it cares about, what it thinks of wrestling and of you, and how that opinion moves with what you do. They should also know about each other: the paper reviews the broadcast, the radio reads the paper's headline.

It joins three things already planned: the television studio's page (204, Version 397), the voices to be recorded again in January (229) and the sounds that belong to a place (223). The writing rules hold: every line rests on something that happened.

### 239. The show's close-ups, in ink (raised 2026-12-26)

**Status:** the bell, the referee's hand and the cheering crowd are [drawn](../design/close-ups-in-ink/README.md) (Q127, reviewed 2026-12-26). Four more were missed in the brief: the crowd's hush and its groan, each in a full and a thin house. They play right beside the cheer with the same people in the seats, and the two wrestlers at the count still show the brush. They're [Q131](queue/Q131-the-rest-of-the-crowd.md). All of it goes in together, as one version.

Seen in the live check of Version 403. The show now opens on a drawn hall and cuts to a drawn match, and between them the bell, the referee's counting hand and the two crowd close-ups are still the old painting. It's the same complaint the owner made about the opening hall (234): *"The painting here doesn't seem to be the correct style."* Redraw the four with the matches' line and tones, keeping each composition.

One small thing on the page at the same time: on a phone, "SATURDAY · PORT QUINLAN · 4,000 / 4,000" breaks before the last number. Keep the house on one line.

### 241. What the second Safari playtest found (raised 2026-12-26)

**Status:** next free fixes, Version 408. The [report](queue/reports/play-392.md) (Q130) covers three careers in Safari's engine, WebKit 26.6 on Linux. Each point below was read against the code or its picture before it was filed.

- **Two calls for one finish.** The booker's pick says 15 minutes, and further down the same page he calls for two out of three falls at 20. The number box says 15 under a slider that starts at 20. One call, everywhere on the page.
- **The Office jumps** back to the road's ticket when a phone player changes Saturday's price.
- **"Fresh now" beside a repeat penalty.** The feud's age and the match's repeat cost read as a contradiction. Say which is which.
- **Names broken inside a word** when choosing the Classic's headliner at the Largest text size.
- **The big-nights setting can't be read** in light mode: cream letters on a white box, about 1.09 to 1. Safari on a Mac draws the box itself too, so it's likely there as well.
- **One tune goes silent for 7.5 seconds** before its last chord (measured, 2:03 to 2:10 of the file). Close the gap.
- **The win screen names the wrong feud.** With two payoffs at four stars the headline took the opener, and the main event the player had built for ten weeks was folded under "Other". On a tie, the main event leads.
- **Two voices at once.** Channel 6's manager was still talking when the hall announcer began. The caption also stayed on the paper after the show was skipped. Seen once.

### 242. Two openers, one show (raised 2026-12-26)

**Status:** open. From the same playtest (Q130). A heel lost the opener in October and again in December, to two different men, and the match show drew the same punch, the same comeback from one knee and the same raised hand both times. *"I'd like the second one to win by doing something Crane couldn't."* Remember what each wrestler's last shows used, and don't repeat a sequence for the same man while another fits.

## Long term

Bigger directions for later: other eras and territories (the 1960s, Japan, the prequel), new systems still at the idea or design stage, expansions, and work the owner has parked or deferred. An item moves to Short term when the owner picks it up.

### 1. Era attributes as letter grades (raised 2026-11-28)

**Status:** raised — an idea; nothing planned or built

Each era (and possibly each territory or promotion) carries letter-graded attributes describing its audience, for example:
- **Suspension of Disbelief:** how much the crowd buys the work as real (kayfabe strength).
- **Crowd expectations:** how much the audience values Physicality, Storytelling, Persona, heat and finishes.

These would weight existing formulas (e.g., the phase grade weights in match quality, the appeal terms, buzz from finishes) by era, so the same wrestler draws and rates differently in different eras. They also give the news media and inbox (design doc §23) data to talk about.

*Caution from the Codex design audit (2026-11-28):* a single Suspension of Disbelief grade (and design doc §7's era-only kayfabe assumption) would flatten very different reactions into one number. Skeptical fans could still enjoy a feud; an exposure story hurts trust in the promoter more than interest in the show. Grade the era's defaults, but let towns and outlets vary around them (item 7).

**From 65** (2026-12-24): dated benchmarks by era, division and medium on reports; all-time Star Power; and dated and constant dollars with a base year, before eras are compared.

### 2. Show time as a limiting resource (raised 2026-11-28)

**Status:** partly built — the hard running-time limit is in (D116, O105) and the booker's cards fit it (I233); running times by era and promotion size, entrances, intermission and planning lengths to the time remain · D116

Every show gets a fixed running time, set by era, promotion size and show type (house show vs TV vs big show). The booker must fit everything into it:
- match lengths (which already drive quality through t_opt and stamina, spec §4.6);
- segments: interviews, announcer segments, backstage segments, promos.

The booker allocates minutes and can't go over. This turns time into a real tradeoff alongside focus, production and hype (spec §4.7), and gives backstage segments a real cost and value.
- *Started (D116, O105):* a hard running-time limit per show type (loop 100 minutes, big show and tentpole 130; matches plus 3 minutes per promo). Still to come: running times by era and promotion size, entrances, intermission, and the booker planning lengths to the time available.

### 3. A first-class name and place generator (raised 2026-11-28; started in parallel with step 8)

**Status:** partly built — ring names are wired in (D118, engine 0.15.0); legal names, town, venue and promotion names, and show, event and feud names remain · `packages/engine/src/gen/naming/`

The generator should produce high-quality, varied names that fit their characters: people, ring names, nicknames, arena and venue names, promotion names, show and event names, and match and feud names. Rules:
- **A name must fit the character's own biography and chosen ring name** (family origin, region, era). Mixed-heritage names are allowed when the biography supports them; what's rejected is a name that contradicts its own biography. (Reframed 2026-11-28 after the Codex design audit, D87: the earlier rule, "coherent first and last names, e.g. never 'Jose Wong'", would have rejected real mixed-heritage names on sight.)
- Keep a person's identity separate from his billed persona and from how the crowd receives it.
- Never use real people or real organizations (no real wrestlers, promoters, promotions or named arenas).
- Invented organizations and regions are fine; real cities may be used.
- Not repetitive across a world or across worlds.

Status: the module (`packages/engine/src/gen/naming/`) is merged. **Ring names are wired in (D118, engine 0.15.0):** every wrestler is billed under a generated ring name, distinct in his territory, with his legal name kept on the record. Still to wire: legal names (`gen/names.ts`, which would move results), town, venue and promotion names (O27), and show, event and feud names.

### 4. Talent recognition as a graded, growing skill (raised 2026-11-28)

**Status:** raised — the design questions are open; nothing built · D87

A letter-graded "talent scout" / "talent recognition" skill that reduces the fog of war, alone or combined with other skills.

- **What it does:** shrinks estimate error (spec §1.6). It could act on the estimate error σ directly, speed up how fast an observer learns from watching (n_obs), or extend to hidden values estimates don't cover today (ceilings, potential; ceiling inference is M1b).
- **What it is (reframed 2026-11-28 after the Codex design audit, D87):** skill at *judging evidence*: how much an observer learns from a given match, reference or rumour, how well he discounts interested or second-hand sources, and how much he knows that a piece of evidence can't tell him (a short TV bout shows crowd connection, not stamina or reliability).
- **How it develops:** with exposure and experience (matches watched, references weighed, territories worked), **never** by checking guesses against the hidden ceiling. The earlier idea (it grows when an underrated wrestler you pushed proves you right) is dropped: scoring a scout against hidden truth turns progression into an oracle that leaks true values, and confuses successful development with successful scouting.
- **Hooks in M1a:**
  - the estimate model (`core/belief.ts`): σ0 = 20 × (1.2 − skill);
  - the owner's and booker's Talent Evaluation grades, which are fixed in M1 (spec §2.4);
  - the disclosed facts (O88): each received fact can inform specific attributes, weighted by access, source and relevance (see item 7).
- **Design questions:**
  - who holds it (owner, booker, a new scout role);
  - which attributes each kind of evidence can inform, and how much;
  - whether it can be gamed;
  - how it interacts with Talent Evaluation (replace it, or sit on top of it).

### 5. Platforms: web first, desktop for Steam (raised 2026-11-28; plan agreed 2026-11-28)

**Status:** partly built — the web version is built and hosted (I147; the public demo, I232, I279); the desktop build for Steam remains · `docs/HOSTING.md`

Build the game once with web technology and ship it two ways: a browser version for demos and playtests, and the same code wrapped as a desktop executable for the Steam release. The engine is pure TypeScript with no file, network or clock access, so it runs identically in both: a 30-year world takes about 3 s, a single year about 0.1 s, with no server.

**Phase 1: web version (demos and playtests)**
- **Front end (to build):** a page that shows a week's cards and results, the books and the year-end scores. Run the simulation in a web worker so the page stays responsive.
- *Started (D113):* the playable owner prototype, `packages/web` (`pnpm build:web` writes one self-contained page), published as a private claude.ai page. It runs on the main thread for now; a week takes a fraction of a second.
- *Next for the prototype (D114):* a segment editor (who talks, at whom); adding and dropping bouts, with the minimum card size shown before approval; and timing a week with several refusals and recoveries on a slow phone before optimizing the replay (Codex measured 22–30 ms per decision on routine weeks at 6× CPU throttling). Browser regressions run with `pnpm test:web` (Playwright pinned in the workspace; a separate CI job, I111).
- **Why first:** zero-friction feedback (a link, no install) for testers, early fans, publishers and outside reviewers, and every player always runs the newest build while tuning continues.
- *Set up (I147):* the playtest is hosted on a Cloudflare Worker (static assets) behind Cloudflare Access; the steps are in [HOSTING.md](HOSTING.md).
- **Hosting (free):** Cloudflare Pages is the first choice (free, deploys from the private GitHub repo `jtsmith509/payoff`, free `*.pages.dev` address, custom domain optional). Netlify and Vercel offer similar free tiers. GitHub Pages is free only for public repos.
- **Quickest share:** a single-page build can also be published as a private claude.ai page and shared by link.

**Phase 2: desktop executable (the Steam release)**
- **Why:** Steam sells executables; a desktop build unlocks Steamworks (achievements, cloud saves, the overlay, workshop mods); players expect offline play and save files they can find, back up and mod (30-year careers make large saves); and an installed game reads as a finished product.
- **Wrapper:** Electron is the default: the most proven route to Steam, mature Steamworks bindings, and the same rendering everywhere, since it ships its own Chromium. Its 100–150 MB install hardly matters for a text- and data-heavy sim. Tauri (about 10 MB, but it uses each OS's own web view, so rendering can differ on macOS and Linux, and its Steam integration is less mature) stays an option to revisit.
- **Costs:** Apple's developer program (about $99 a year) to sign and notarize a macOS build; Windows signing is optional for a Steam-distributed game; the Steam Direct fee per title.

**Design rules for both phases (from the start of the front end)**
- Keep the engine pure: no host APIs in `packages/engine` (already enforced by tsconfig and ESLint).
- Put saving behind one small interface: browser storage (IndexedDB) on the web, real files on desktop. That is the only real platform difference for this game.
- Keep Steam-specific features (achievements, cloud saves) behind an optional platform layer, so the web build runs without them.
- No accounts or backend needed for either phase. Only shared leaderboards or online features would need one (for example Supabase's free tier). A custom domain is optional (about $10–15 a year).

### 6. Territory-era fidelity (from the Codex design audit, 2026-11-28)

**Status:** partly built — some pieces landed elsewhere (stipulations and draws in the engine, I176; a national star's visiting dates in Three Saturdays, item 62); the booking office as a business relationship, talent moving through trust, the visiting champion, local terms, locker-room credibility and social history remain · the Codex design audit, 2026-11-28

Codex audited the design against how the territory era worked. Its verdict: the touring loop, nightly settlement, local goodwill and the split between the planned finish and what happens in the ring are a strong foundation. The essential loop it named is to keep a town's date, assemble a card people will pay for, deliver what was promised, and keep enough goodwill and trust to return. Gaps, by milestone (confidence as Codex rated the history):

- **The booking office as a business relationship** (missing; high). One recurring date agreement and one outside booking contact, each bringing decisions by call or letter: a visitor offered, a return booking demanded, a venue reconsidering the date. *First beta;* full alliance and rival simulation later.
- **Talent moves through people, dates and trust** (underdeveloped; high). Introduce one prospect through a named referral (*owner prototype*). Then outside offices offer "three dates, terms and a reference" with a reply deadline; departures get a cause the owner could learn; keeping your word decides whether a contact calls again (*first beta*).
- **The visiting champion as a scarce date** (underdeveloped; high). A one-night visit with fee, date, opponent approval and a protected result, built around a credible local challenger; title recognition can differ by market. *First beta, after the local belt works.*
- **Gimmicks and match variety** (misdeveloped; high for existence, medium for frequency). Angles with a public action and consequence (a challenge, an advertised stipulation, a promised rematch); the booker proposes the presentation and the announcer sells it (*owner prototype*). One tag format and time-limit draws or falls; a bout's announced time limit is a promise to the audience, separate from total show time (item 2). Managers and divisions as regional attractions (*first beta*).
- **Local variation in pay, travel, venues and commissions** (underdeveloped; medium). Keep today's settlement as a scenario default, not as a claim about period practice. Add one consequential venue term, a visiting worker's negotiated minimum, and a jurisdiction rule where relevant (a commission notice can change a referee, impose a fee or affect a date). *First beta.*
- **Locker-room credibility is not cooperation** (underdeveloped; medium). Separate who can handle a legitimate contest, who is trusted to protect a colleague, and who reliably honours a finish. A peer reference or conflicting locker-room account behind one booking decision (*owner prototype*). Avoid a universal toughness grade or making coercive discipline the default route to a reliable roster.
- **Social history and access** (missing; high). Original workers, promoters and fans with agency and credible access constraints; documented barriers placed on institutions, venues and routes, not on people's abilities. Women and Black performers present in the era, not erased by a narrow starting roster. *First beta.*

Codex's sources (period newspapers, court records, archive finding aids) are cited in its audit report of 2026-11-28.

### 7. Information channels and the owner's view (from the Codex design audit, 2026-11-28)

**Status:** partly built — the three-channel incident is built (D89–D92, O91–O94); the period channels, beliefs that update on receipt (M1b) and reach and consequences (first beta) remain · D85–D92

The audit's main finding: Payoff models the economics of touring but not how a territory learns what happened. Decided so far: disclosed facts in M1a (D85, O88), Do Business as a band plus dated record for the player (D86, O89), early TV as a footprint (D88, O90). Still to build, by milestone:

- **Owner prototype: three channels for one incident.** *Built 2026-11-28 (D89–D92, O91–O94, `pnpm sim incident`).* Channels as data (era and market availability, sender and recipients, reach, delay, claim types, reliability by claim type, editorial bias, framing). An item = source + claim + fact reference + published and delivered times; prose rendered from the item. One fictional no contest should produce: the sports page (no decision, the promoter's announced rematch), the booker's memo (the planned finish, who saw the deviation, the decision needed), and a phone message from another office with a conflicting account. At least one choice must matter before more channels are added. Player and AI owners get the same permission and receipt rules.
- **Period channels to model:** live show and word of mouth; locker-room talk and the road grapevine; booking-office calls, letters and telegrams; the newspaper sports desk, the paid ad and the arena program (three sources: two promoter-controlled, one independent); wrestling and boxing periodicals (promoter-published ones are publicity); local radio and early TV; commission notices. Insider newsletters belong to later eras.
- **M1b: beliefs update on receipt.** Each received claim informs specific attributes, weighted by firsthand access, source reliability, relevance, age and corroboration. A story repeated by several outlets counts as one originating report. Old estimates are marked stale. Mail arrives before owner decisions, urgent messages at the show boundary, post-show coverage before the next affected booking. A report can change a future choice, never a gate already counted.
- **First beta: reach and consequences.** Advance coverage of an attraction adds awareness in the towns it reaches. A credible reference changes a worker's willingness to accept terms. A rumour moves an estimate or prompts a conversation; Promoter Loyalty changes only when the worker hears the claim or experiences the conduct himself. An exposure story separates interest in the show from trust in the promoter. One incident is charged once, however many outlets reprint it.
- **What the owner never sees:** exact ceilings, private thoughts, hidden relationships, unseen incidents, the probabilities the simulation used. Star ratings, if shown in playtests, are labelled as game feedback and kept off the in-world sports page.
- **The web build renders the owner's view from the start** (item 5), with diagnostic truth available to developers only.
- **Event fields still to add when their systems arrive:** public announcements and corrections (before news depends on them), offers, references, official notices and obligations; billed identity on the date, so old articles keep the right ring name.

### 8. Towns and venues with letter grades and character (raised 2026-11-28)

**Status:** raised — the grades, characteristics and discovery are not built; seat counts and hall rent exist as numbers (D198) · D195, `docs/RENT-PLAN.md`

Every town and every venue gets letter-graded attributes and a few distinguishing characteristics, generated so territories differ: a legendary venue in a small town, a hot wrestling town with a cramped hall, a big city with a dead building. Part of the joy is **discovering** what your territory holds, and what a great venue lets you do even with an ordinary roster.

- **Towns (graded):** size, wrestling appetite (how hot the town runs), spending power, media (a paper that covers wrestling, a radio or TV footprint, O90), rival attractions, and travel distance in the loop.
- **Venues (graded):** capacity, atmosphere (how much the building lifts a crowd and a match), prestige or legend (history, past great nights), acoustics and sightlines, rent terms and the operator's goodwill (the date agreement, backlog item 6), condition, and availability (other bookings that compete for your dates).
- **Characteristics:** short tags with mechanical effects, e.g. "the old armory where the crowd sits on top of the ring" (a match-quality lift), "a legendary building" (draws on its name; Prestige grows faster), "a fight town" (loves brawls, punishes dull finishes), "a fickle crowd" (buzz swings wider), "the operator's nephew wrestles" (strings attached).
- *Under D195 (2026-12-06):* a town's size and travel distance and a venue's capacity, rent and availability are quantities, shown as numbers (population, miles and hours, seats, dollars, dates); the judgments (appetite, spending, media, atmosphere, prestige, acoustics and sightlines, condition, the operator's goodwill) are grades.
- **Discovery:** grades are revealed through play (the town and the venue as estimates that tighten with shows run there, like the fog of war on wrestlers), so finding out your small-town hall is a legendary building is a moment.
- **Hooks in M1a:** towns already have population, capacity, buzz and popularity (§5); venue atmosphere could feed match quality (a build or booth-like multiplier, §4.6) and the draw (appeal, §5.2); the per-town goodwill and the Codex audit's "keep a town's date" loop (backlog item 6) are the natural home for operators and rent terms; the name generator (item 3) supplies venue names.
- **Design questions:** how many attributes are worth showing; how big a venue's edge may be against the roster's (a great building should matter, never decide); whether venues change over time (a fire, a renovation, a new operator); whether a promotion can move a town to a better venue, and at what cost.

### 9. Statistics and records: cards, wrestlers, the promotion (raised 2026-11-28)

**Status:** partly built — the Records section is built (item 42 in Shipped: I200, I221); full statistics for cards, wrestlers, pairs, towns and staff remain · `docs/RECORDS-PLAN.md`

Keep and show rich statistics, as a way to track performance and as part of the fun: the record book of your territory.

- **Cards:** every card your promotion has run, sortable by the average star rating of its matches (and by its best match, attendance, gate, number of 4★+ and 5★ matches). The best cards of the year, the decade, the promotion's history.
- **Wrestlers:** career and by-year records. Average star rating of the matches he's been in, best match, 4★+ and 5★ counts, win–loss by finish (clean, DQ, count-out, no contest), main events worked, title reigns once titles exist, Star Power peak, money drawn as a main-eventer.
- **Pairs and feuds:** the best pairings by average stars, the hottest feuds (peak heat, weeks to blowoff, the blowoff's rating and gate).
- **Towns and venues:** best-drawing towns, the best matches in each building (ties in with item 8), sellout streaks.
- **Staff:** the booker's cards by average rating, the announcer's sells, the owner's year-by-year books and Method B scores.
- **Leaderboards and milestones:** personal and promotion records ("first 5★ match", "best card ever") feed the milestone system (design doc §23) and, later, shared leaderboards (§20).
- **What players see vs. the truth:** star ratings and records shown to the player follow the information rules (O88, O97). In-world sources (the paper, the programs) report results; ratings are labelled as game feedback. The developer view keeps exact values.
- **Already within reach:** a full trace (`sim run`) writes every match with its stars (`matches.csv`), every show (`shows.csv`) and every wrestler's weekly state (`characters.csv`). A first version is a `sim stats` command or a harness report over those files, with no engine change. The game version needs a stored, queryable history: append-only per-match and per-card records kept with the save, never recomputed from the world.

### 10. Promotion reputation, per town (raised in the design interview, 2026-11-28; D98)

**Status:** partly built — the per-town value and its effects are built (O103); the letter grade, losses on exposure and gains over a longer horizon remain · D98

A letter grade for each town: how far its fans trust the promotion to deliver what it advertises. It is separate from popularity, which measures how much they like it. It falls when an overhyped show disappoints (a big event budget, then a weak card) and when the business is exposed (D104, G7). It rises when the promotion keeps its promises. It works with the event budget's promotion share (D98) and the town and venue grades (item 8).
- *Built (O103):* the per-town value, promise vs delivery, and its effects on promotion and demand. *Still to come:* showing it as a letter grade to the player, losses when the business is exposed (G7), and gains from keeping promises over a longer horizon.
- *Raised while building it:* the tentpole usually sells out its 4,000 seats at the loop price, so promotion on the night is mostly wasted. A separate tentpole ticket price (a big night costs more) would let a big promotion budget pay through the gate.

### 11. Crowd fatigue, set by era (D99)

**Status:** raised — the era setting is not built; within the 1950s, repeats are now charged by a town's repeat cost (I252) and the settled-pair memory (D188) · D99

Repeated matchups lose their edge (one seed's red-hot loop feud produced 414 5★ matches in 30 years, I106). How fast crowds tire is an era attribute (item 1): 1950s crowds tolerate repeats, later eras much less.

### 12. Media as the player's window (D100, C6)

**Status:** partly built — the Courier covers each bout and opens the dated nights with the critic’s stars (I374, Version 241). It leads with one town on a repeat run (I407, Version 274). Night reports place promos in the running order (D211, I314, engine 0.65.0). Checked 2026-12-22 on Version 278.

**Open:** Cover standalone angles as they arrive (item 6). Check a whole show across paper, Inbox and results for missing story beats and private details that should stay in the office (D100 C6, O88, O97).

Media are the primary way the player learns what happens, beside his own rosters and clipboard. Across channels, every match result is covered and whole shows are described: promos, angles, the night's story. Backstage matters still travel only through those who could know (O88, O97). Ratings shown to the player are a fictional critic's fallible estimate (D99, B4).

### 14. Falls and time-limit draws (D104, G3)

**Status:** partly built — falls, draws and the four stipulations are on the card for every new game (D207, I306, engine 0.63.0); tag teams, mask and hair matches, and the crowd's memory of predictable finishes remain · D150, D207

Best-of-three falls and time-limit draws come before tag teams: simple multipliers on quality and draw that also absorb card time (with item 2, show time).
- *Planned (D150, 2026-12-03):* time-limit draws, two out of three falls, no DQ / Texas death, the steel cage and loser leaves town, at big shows only (draws on any card), with a fading lift for overuse. Mask and hair matches follow once a mask is part of the wrestler.
- *Step 1, the engine, done (I176, engine 0.22.0):* the rules, lifts, freshness, draws and loser leaves town with the return.
- *Steps 2–3, done (D207, I306, engine 0.63.0):* the finishes rules on every new game; the booker books draws (8.8% of bouts), falls (47.9% of main events, scored 2–1, 2–0 or 1–1) and the other three stipulations on big-show blowoffs, with Iowa 1950–58's habits; the builder's Stipulation step, the draw and the fall score; every result surface words them; the two warnings; the storylines' goals retuned. Falls doesn't fade on the loop under the rules.
- *Next (with item 71's project 4, crowd taste and freshness):* the crowd remembers predictable finishes: a town that sees the same finish or format week after week tires of it, and a fresh one lifts. D207 left it out; falls' freshness counts big shows only until then.
- *Next:* a Codex packet for 0.63.0 (D150's step 4); tag teams (with item 6's tag format); mask and hair matches once a mask is part of the wrestler.

### 15. Learn from organizational sims (D106, I3)

**Status:** raised — a survey still to do

Survey other organizational sims for features they share and for how they support accomplishments and consequences. The goals: lots of accomplishments, hyper-realism, and events with lasting consequences, with the depth people love in GTA6 as the reference.

### 16. Crowd character: Mark and Smart grades, per town (raised 2026-11-29; D110)

**Status:** partly built — the Smart grade per town is built (I239, engine 0.36.0); the Mark grade, the drift and how the player learns them remain · D110, `docs/STYLE-PLAN.md`

Two independent letter grades for each town's crowd, on the usual scale (the designer chose independent grades over a single mark-to-smart slider or a mix of fan segments):
- **Mark:** how far the crowd buys the show. It scales how much heat, faces and heels, angles and Star Power drive the draw and buzz.
- **Smart:** how far it judges the work. It scales how much stars, match length, screwy finishes and repeated matchups move buzz and reputation.
- A crowd can be high on both (hot and knowledgeable), low on both (apathetic), or anywhere between.
- Both drift slowly: with the era (1950s crowds mostly mark; Smart rises in later eras), and with what the promotion feeds them (a diet of angles and screwy finishes, or of long, clean matches).
- *Ties:* crowd fatigue by era (item 11: Smart crowds tire of repeats faster), promotion reputation (item 10: a Smart crowd sees through hype), exposure of the business (D104, G7: lowers Mark), the town and venue grades (item 8), and media (item 12: the critic writes for Smart fans).
- *Still to decide:* the starting grades for each town and era, the exact effects and their sizes, how fast they drift, and how the player learns them (likely as fallible estimates, D99 B4).

### 17. Difficulty and the owner's character creation (raised 2026-11-29; extends D102 E6)

**Status:** raised — the levers and their values are undecided · D102 E6

Difficulty may also shape how the player builds their owner. Character points count as a resource, so this fits the ruling that difficulty affects resources only (E6), with separate leaderboards. Ideas to choose from:
- **How many points** to spread across the owner's grades (Talent Evaluation, Negotiation, Promotion, Financial Mgmt, Locker Room Leadership): generous on Easy, scarce on Hard.
- **Initial maximums:** a cap on any one grade at the start, so Hard can't open with a 90 negotiator.
- **Something else:** the floor for untouched grades; how fast grades grow with years in business; whether the archetype is chosen or drawn; how many rerolls of the drawn traits.
- *Why it matters:* owner skill now moves the books (O102). Negotiation and Financial Mgmt decide whether a weak owner folds (D107, D108), so the point budget is a real difficulty lever.
- *Ties:* starting cash by difficulty (T8: harder difficulties can start leaner), the playable owner prototype (D102), and the scoring leaderboards.
- *Still to decide:* which levers, their values per difficulty, and whether hidden traits stay hidden from the player at creation.

### 18. A prequel expansion: carnivals and catch-as-catch-can (raised 2026-11-29; future expansion)

**Status:** raised — an expansion for after the first release

Go back in time from the 1950s start: the carnival athletic shows ("AT shows"), where the house wrestler took on all comers from the crowd, and the catch-as-catch-can and early professional era of the 1910s–1920s, when the line between a contest and a show was still being drawn.
- **The hook the designer likes:** a modern "pretty boy" (all charisma and look, no shoot skills) wrestles in a carnival in 1928. It's a fish-out-of-water challenge: crowds that came to see a real fight, local tough guys who want a piece of him, and veterans who can stretch him if he fails to earn their respect.
- **What the era would need:**
  - a legitimate grappling (hooking, shooting) skill that matters more than Persona;
  - challenge matches against marks from the crowd, as a draw and a risk;
  - side bets and gate splits with the carnival owner;
  - kayfabe guarded hard (exposure is ruinous);
  - travelling with the show, not a fixed loop of towns.
- **How the modern wrestler fits:** as a scenario (D102 E5: scenarios with win conditions) or a mode: a character from a later era's grade profile dropped into an earlier era's crowds.
- *Ties:* era attributes (item 1), crowd character (item 16: carnival crowds are deep Mark, with no Smart fans), territory-era fidelity (item 6), the era data model (D105 H2), and promotion reputation (item 10: a carnival lives on its word).
- *Status:* an idea for after the first release. Nothing to build now, but H2's data model should leave room for eras before the 1950s.

### 19. Gimmicks that grow with the eras (raised 2026-11-29)

**Status:** raised — an idea; gimmick types should be era data (D105 H2)

Gimmicks should change over time: more kinds of gimmick, and more complex ones, era by era. Item 6 covers angles and match variety within the territory era; this item is about how the gimmick palette itself grows.
- **Early (carnival and catch era, item 18):** little or no gimmick; the draw is the contest. At most a billed origin or title ("the Terrible Turk", "champion of the county").
- **1950s (the starting era):** simple, broad characters: the clean-cut hero, the villainous foreigner, the masked man, the flamboyant showman, the brawler. One trait carries the character.
- **Later eras:** layered gimmicks (a persona with a backstory, entrance, catchphrase and props), managers and stables, tag identities, characters that turn and evolve over years, and eventually meta and reality-based characters.
- **How it could work:** each era unlocks gimmick types (data, not code), each with how complex it is to pull off (it needs Persona, Creativity and the booker's support), what it draws, and how it ages. Crowds react by era and crowd character (item 16): Mark crowds buy a simple gimmick; Smart crowds reward a complex one done well and punish one done badly.
- **Fit with the prequel (item 18):** a modern performer's complex gimmick could fall flat, or look like the future, in an era that hasn't seen it.
- *Ties:* era attributes (item 1), crowd character (item 16), crowd fatigue (item 11: gimmicks wear out too), the name generator (item 3: gimmick names), and the era data model (D105 H2).
- *Status:* an idea; nothing to build yet. H2's data model should treat gimmick types as era data.

### 20. Objects characters carry (raised 2026-11-29)

**Status:** raised — an idea; nothing built

Items a character carries that give a buff, bonus or multiplier.
- **Examples:** a title belt (draw and Star Power while held), a manager's cane or a foreign object (heel heat, at the risk of a DQ or a blown finish), a mask (persona and mystique, at stake in a mask match), a robe or other ring gear (entrance appeal), a lucky charm (a small, superstitious edge in the dressing room).
- **Shape:** each object has an owner, what it modifies (which formula term, by how much), conditions (only in the ring, only when seen, only for heels), and whether it can be lost, stolen, won or broken. Objects with stories (a stolen belt, a torn-up mask) are angles in themselves.
- *Ties:* gimmicks by era (item 19: what objects an era allows), angles and stipulations (item 6), the local and visiting champions (item 6), and milestones (D102 E7: small, non-compounding boosts, which objects should respect).

### 21. Show production budgets: pyro and the rest (raised 2026-11-29)

**Status:** raised — an idea; the weekly production dial still stays at normal

Spend on what makes a show feel bigger: in the 1950s lighting, a ring announcer, an organist or band, ring entrances and the building's dressing; later, entrance music, video, staging and pyro.
- **Shape:** a per-show or per-event production budget, generalizing the December event budget's production share (O103) to any show. Diminishing returns, an era-gated menu (no pyro in 1955), and effects split between match quality on the night, crowd appeal and buzz.
- **Today:** a weekly production dial (low/normal/high) exists but stays at normal. This would replace or extend it.
- *Ties:* the event budget (O103), venue grades (item 8: what a building can stage), promotion reputation (item 10: a lavish show sets a bigger promise), crowd character (item 16: Mark crowds love spectacle, Smart crowds less so).

### 22. More mega events: pay-per-views and the like (raised 2026-11-29)

**Status:** raised — an idea; nothing built

Big events besides the annual December tentpole.
- **By era:** a summer spectacular or outdoor stadium show (any era), closed-circuit broadcasts (from the 1960s), pay-per-view (from the 1980s), and later a calendar of named events.
- **Shape:** generalize the tentpole: any big event gets its own build window, saved feuds, event budget (production and promotion, O103) and promise to the crowd. More events dilute each one (crowd fatigue, item 11) and crowd the booker's feud calendar; broadcast events add revenue beyond the gate and reach beyond the loop towns.
- *Ties:* the tentpole's booking (O98, O100), the event budget (O103), early TV as a footprint (O90), media (item 12), and statistics (item 9: event histories and records).

### 23. The promotion's house rules (raised 2026-11-29)

**Status:** raised — an idea; nothing built

Let the owner set the promotion's local rules, within what the commission allows.
- **Examples:** the count-out length; the time limit and falls (item 14); whether titles change hands on a DQ or count-out; disqualification for going over the top rope, a closed fist or outside interference; how strict the referees are; banned holds (a piledriver ban); tag rules (item 14's tag format).
- **What they'd change:** how often matches end in DQs and count-outs and how the crowd takes them (buzz and reputation); injury risk (banned holds lower it); how a champion can be protected (no title change on a DQ is the classic territory tool); the booker's options for finishes; and the commission's attention (item 6: a jurisdiction rule can impose a referee or a fee).
- **Shape:** rules as data with an era-appropriate default set, changed by the owner at a cost in crowd trust if changed too often or too conveniently.
- *Ties:* finishes and their crowd costs (§4.8, O83), refusals and double-crosses (§4.12: stricter referees make a broken finish harder to cover), crowd character (item 16: Smart crowds notice rule games), promotion reputation (item 10).

### 24. Weight classes (raised 2026-11-29)

**Status:** raised — an idea; nothing built

Give wrestlers a body weight and the promotion weight classes.
- **Era:** the 1950s already had heavyweight and junior or light-heavyweight divisions and titles; heavyweights drew the biggest houses. Later eras add cruiserweights and fluid divisions.
- **What it'd need:** height and weight for each character (generated by source and era, changing with age and conditioning); classes with limits, each with its own title (the local belt, item 6) and a place on the card; and rules for matches across classes (credibility, crowd appeal, a David-and-Goliath draw).
- **Effects to consider:** size and style (a lighter worker's Physicality and stamina, a bigger man's presence in Star Power), draw by class and era, card balance, and the scarcity of top heavyweights as a reason to book visiting champions.
- *Ties:* character generation (§2), card positions and the booker (§7.2), titles (item 6), the name generator (item 3: billed weights and hometowns), and gimmicks (item 19).

### 25. A Japanese promotion, with American wrestlers on loan (raised 2026-11-29; long-term goal)

**Status:** raised — a long-term goal, after the US game

Run a promotion in Japan and bring in American wrestlers on loan or tour, the mirror of what the design already plans for foreign wrestlers in the US (design doc §18: off-map promotions offering talent trades and loans, "a Japanese promotion proposing an exchange"; the country expansion packs in §1).
- **The mirror:** the same loan and exchange system works both ways. A US promotion borrows a Japanese star for a tour; a Japanese promotion books American gaijin for a series. Each loan has dates, a fee, terms (who wins, who can't be beaten clean), and the home office's expectations.
- **What a Japanese promotion would need:**
  - Tour-based scheduling (named series of shows across many cities, not a fixed weekly loop of five towns).
  - TV as the backbone of the business from early on.
  - Crowds that judge differently (crowd character, item 16: more Smart, rewarding fighting spirit and credibility).
  - Its own hierarchy (seniority and dojo-trained young boys), customs about losing, and the gaijin's role as the foreign invader or rival.
- **The touring American:** visiting wrestlers come with their own Star Power and grades but a fresh reputation in a new market. How they fare abroad can feed back into their value at home.
- *Ties:* the visiting champion as a scarce date (item 6), talent moving through people, dates and trust (item 6), the outside world and loans (design §18), era and territory attributes (items 1, 6), crowd character (item 16), weight classes and styles (item 24), and the era data model (D105 H2: countries as data, like eras).
- *Status:* a long-term goal, after the US game. The loan system the first beta builds for the outside world should be symmetrical, so a Japanese promotion can use it unchanged.

### 26. Ratings judged against the era's expectations (raised 2026-11-29)

**Status:** raised — a design principle for when eras arrive

Crowds judge a wrestler against what their era treats as normal, not on an absolute scale. If the industry standard Persona is about C+ and a wrestler with an A− Persona comes along, he should be a spectacle: far more draw and buzz than the same A− in an era where A− is common.
- **Shape:** each era (and, within it, each town's crowd) carries an expectation for each grade: the industry standard. What the crowd reacts to is the gap between the wrestler and that standard, with an outsized, convex payoff for standing far above it (novelty) and a penalty for falling well below it (looking dated or amateurish).
- **Expectations move:** a standout raises the bar. As crowds see more A− performers, the A− stops being a spectacle, so expectations drift up with what the territory and the industry show them. This is a gentler cousin of crowd fatigue (item 11), applied to grades rather than matchups.
- **Where it would apply:** match appeal and the draw (Persona and Star Power), buzz from match quality (stars against the era's typical card), and reputation promises (item 10: what counts as a big night). It needs care so the star rating itself stays comparable across eras for records and all-time lists (item 9): the crowd's reaction can be era-relative while the logged rating stays absolute, or both are kept.
- **The fun case:** the modern pretty boy in a 1928 carnival (item 18) is exactly this: an A Persona where crowds expect none, a spectacle, at least until the locals test whether he can actually fight.
- *Ties:* era attributes as letter grades (item 1), crowd character (item 16), gimmicks by era (item 19: a complex gimmick in a simple-gimmick era), the 5★ calibration (T6, T9: a standout's matches should be the ones that break through), and the era data model (D105 H2).
- *Status:* a design principle to build in with eras. Nothing to change in the 1950s-only game yet, beyond keeping grade effects in one place so an era baseline can be slotted in.

**From 56** (2026-12-24), each waiting on a matched-seed test: price sensitivity by town and card; short-term fatigue; a second route for each way of selling a feud; a town's familiarity, then fatigue.

### 27. The dirt sheet: a media outlet that breaks kayfabe (raised 2026-11-29)

**Status:** raised — waits for a kayfabe measure

When a territory's kayfabe drops low enough, a new kind of outlet emerges: a dirt sheet, a newsletter written by and for insiders and smart fans that reports the business as a business (planned finishes, pay, backstage trouble, who's leaving, which "injury" is a storyline).
- **What it needs first:** a kayfabe measure for the territory (or each town), which doesn't exist yet. It would fall with exposures (D104 G7: a broken finish reported for what it was, an angle the crowd sees through, a double-cross that makes the papers), with time and the era, and with a Smart crowd (item 16). It recovers slowly when the promotion keeps its secrets.
- **Emergence:** below a threshold, a dirt sheet starts publishing; it can fold again if kayfabe recovers. Its circulation grows with the Smart share of the crowd and with how much there is to report.
- **As a channel (O88, O91):** it is one more source in the information layer, with its own reach, delay, reliability and bias. It reports facts the office would rather keep private (a booked finish, a refusal, a payoff, a pending departure), sometimes wrong, sometimes planted. The owner can leak to it, deny it, or try to freeze its writer out.
- **Consequences:** its reports lower kayfabe further for the readers who see them, and make Smart fans judge harder (promotion reputation, item 10: a hyped show that the sheet already panned). They also make it easier for the owner to learn what other offices are doing, and harder to keep his own plans quiet.
- *Ties:* media as the player's window (item 12), the critic (D99 B4: a dirt sheet editor is the natural star-rating critic of later eras), crowd character (item 16), era attributes (item 1: Suspension of Disbelief, with the Codex caution about one grade), territory-era fidelity (item 6), and exposure hurting trust in the promoter more than interest in the show (D104 G7).
- *Status:* an idea for after a kayfabe measure exists. The channel model already supports adding an outlet as data.

### 32. Promotion History and personal bests (raised 2026-11-30, D132)

**Status:** raised — the Records (item 42) are a first slice; finished campaigns and personal bests are not built · D132

- Finished campaigns with the final balance, biggest house, best match and the feud that defined the run; personal bests by difficulty.

### 33. Opportunities from an outside relationship, and a little ceremony (raised 2026-11-30, D132)

**Status:** partly built — Three Saturdays gives a visitor’s manager dates, terms and a counteroffer (D192, I266–I270, engine 0.47.0–0.48.0). The show has bells, a crowd that responds to the house, Sound off and a skip (I333, I372, Version 239). Checked 2026-12-22 on Version 278.

**Open:** Give a returning contact a date offer that competes with the regular plan in Promotion Mode (item 6). Give the Lamplight Classic its own sound cue with item 93.

- One recurring outside contact (a venue manager offering a better Saturday date for a particular draw) that creates a real decision against the plan; builds on the venue and outside-booking contacts (item 8 and the owner prototype's outside offices).
- A bell when the card runs, a crowd swell for a full house, a distinct cue for the Winter Classic; a mute control and a way to skip the presentation.

### 35. A small promotion record book (raised 2026-12-03, D145)

**Status:** partly built — title lineage (I160, engine 0.19.0), show records (I200, I221) and dated wrestler highlights (I388, Version 255) survive the week. The promotion has an authored name (I383, Version 250). Checked 2026-12-22 on Version 278.

**Open:** Let the owner name the company. Keep a dated list of arrivals and exits with reasons, and recall those choices in year two. See 9 for wider statistics and 32 for finished campaigns.

Built alongside D145's feature cycles, as a first slice of items 9 and 32. The owner names the promotion. The record keeps title lineage, the major shows, and who came in, who left and why. Year 2 should remind the player which decisions made their territory distinctive.

### 36. Art from three places in the business (raised 2026-12-03, D152)

**Status:** partly built — the bill and newspaper photo (I178), distinct halls (I222), title portrait (I212), Show File clipping (I202) and result-based ring shot (I294, engine 0.55.0) exist. The painted venues (I315) ship as files (I397, Version 264) and four finishes use ink (I402, Version 269). Checked 2026-12-22 on Version 278.

**Open:** Keep the dated title-change clipping in the wrestler’s file and show the recorded route lighting up on a map. Use the current art direction (D237, D238) for any new work.

The promotion's posters, the audience's arenas and the local paper's photographs, from the same halls, ring and faces.
- *Step 1, one complete Harbor City Saturday:* done (I178): the arena in pixels with its before, light, strong and sold-out states against its own seats; the bill with both faces in the promotion's ink; the *Courier*'s photograph of the bout that delivered.
- *Next:* a second recognisable venue (a squat loop hall with a low awning and one bright window), the first title-change clipping, and the clipping kept in the wrestler's file as career history.
- *Later:* a ringside shot for an exceptional night (a title change, the Classic's main event), its pose tied to the result; the territory map in pixels with a route dot lighting as each show is recorded.

### 37. Create a Promotion, a second scenario, a small editor (raised 2026-12-03, D153)

**Status:** partly built — hand-built scenarios exist (the Vacant Belt's vacant title, D177, I242) and New Game was reworked (I179, I262); Create a Promotion's identity step, the lean start and the editor are not built, as far as checked · D153

In that order. Create a Promotion: two tested starts (standard and lean), name, initials and a look, the booker's picks or your own draft, difficulty separate. Then a hand-built scenario (a vacant title, a slipping gate, eight weeks to make a headliner), tracking the settings it needed. Then an editor built from them, with checks for an unplayable opening and test play. Every start writes the same versioned record of how the save began, kept in the save.

### 38. Promotion and circuit style (raised 2026-12-04, D158)

**Status:** partly built — booking, roster and Smart rules are live (D158, I236–I240, engines 0.33.0–0.37.0). The Vacant Belt tests a different start (I242, 0.38.0). The itinerary shows the weekday loop and big Saturdays (I222), now at Port Quinlan Memorial Hall on the Tidewater Circuit (I383, Version 250). Checked 2026-12-22 on Version 278.

**Open:** Item 52 owns the second circuit with scarce big dates. Item 16 owns Mark, drift and learning the crowds. The first touring rhythm needs no new schedule.

A booking philosophy the booker actually follows (Ring-first, Feud-first, Attraction-led, Balanced; Veteran-led, Mixed, Develop prospects), a touring rhythm for the circuit, and a crowd taste per town (D110's Smart grade first). Planned in `docs/STYLE-PLAN.md`; built after the salary plan's step 3. Its acceptance test and second-scenario step meet item 37's hand-built scenario, and item 16's Mark grade comes after its first Smart towns.

### 44. The Show File's other paper (raised 2026-12-04, I202)

**Status:** partly built — the printed pieces are done (I211, I214–I216); the booking wire, the deal memo, the itinerary and the scrapbook remain · I202

Each big Saturday now has a Show File: the bill as advertised (wall poster and handbill from the same booking), the box office's tally and the Courier's clipping. The Change of Bill slip is built, with the marquee substitution (I211), and so are the Classic's deluxe bill on the same bill data (I214) the ticket and the folded program (D170, I215), and the Courier ad (D171, I216): the printed pieces are done. Later, the office paperwork around a show: the booking wire, the deal memo, the itinerary and the scrapbook.

### 45. Short-lived condition (raised 2026-12-04, D165)

**Status:** designed — waits on a judgment: built only if cards still feel predictable after the booker's jobs and the length range (built, engine 0.29.0) · D165, `docs/BOOKER-PLAN.md`

Form from recent workload and recovery: three long weeks leave a wrestler gassed by Friday, and a week off brings him back. A small bounded variation that tends back to normal, so spells of good or bad form have a traceable cause; permanent grades unchanged. Easy shows the condition and its effect; Normal carries it in the length range and the booker's advice ("Slade looked gassed by Friday after three long weeks"); Hard leaves it to the wrestler, the booker and recent results. Built only if cards still feel predictable after the booker's jobs and the length range (`docs/BOOKER-PLAN.md`).

### 47. Future eras' public face (raised 2026-12-04, D166)

**Status:** raised — the shared interface is to be defined; each era's art comes with its scenario · D166

Keep navigation, hierarchy and booking controls recognizable across eras; change the promotion's public face as the business changes. A television-led era: studio portraits, station cards, taped promos, a broadcast rundown. A cable or national era: livelier show graphics, larger venue profiles, regional comparisons. A modern era: cleaner photography or illustration, event stills, contemporary media. Define the shared interface now; produce each era's art with its scenario.

### 48. Pixel art for consequences and the passage of time (raised 2026-12-04, D167)

**Status:** partly built — the arena reveal (I209), the road and program week turn (I210), the marquee substitution and the title-change photo (I211, I212) and the ring shot (D200, I294) are built; the office, paper and Saturday week turns and the other big-event scenes remain · D167, `docs/ART-PLAN.md`

The Harbor City arena's interior crowd reveal (light, strong, sold out), then a short week turn (the road, a program insert), then punctuation for the biggest events (a marquee substitution, the title-change photo, a feud payoff, an attraction's arrival, the Classic's return, television's ON AIR light). Every scene plays once, can be skipped, sits beside the exact numbers, and obeys one Motion setting. Planned in `docs/ART-PLAN.md`.

### 49. The First Champion (raised 2026-12-04, D168)

**Status:** partly built — the scenario is built (I213, engine 0.30.0); the qualifiers route and Found a Championship in the sandbox (the plan's step 5) remain · D168, `docs/CHAMPION-PLAN.md`

A one-quarter scenario: a territory that has never crowned a champion announces a belt, crowns its first champion, and books the first defense, with a recovery path for a failed crowning. Then Found a Championship in the sandbox. Planned in `docs/CHAMPION-PLAN.md`; built before Wrestling on Channel 6.

### 51. Television changes who has leverage (raised 2026-12-05, D178)

**Status:** partly built — slices 1 and 2 are built (I243, I244, I246, I247); slice 3 (the house split and one real outside offer), slice 4 and slice 5 remain · D178, `docs/LEVERAGE-PLAN.md`

Five slices: feud premises (Cut Him Down to Size, Last Word, The Old Guard); TV Presence and one visible shift in what covered towns pay for; the house split as the owner's decision, with one real outside offer; backstage consequences and Legit in The First Champion; the association and a barnstorming scenario. Planned in `docs/LEVERAGE-PLAN.md`. Slice 1 is built (0.39.0, 0.40.0); slice 2 is built (2a, the engine, 0.42.0, docs/PRESENCE-REPORT.md; 2b, the page). Slice 3 (the house split and one real outside offer) is next, with its own detail pass.

### 53. The office's paper (raised 2026-12-05, D179)

**Status:** partly built — the payoff check and envelope (I248) and the bookkeeper's memo (I448) are in. Slices 3–5 remain · D179, [paper plan](PAPER-PLAN.md)

The bookkeeper files one folded note under the night's results and keeps it with that week in the Books. The biggest gate shortfall comes first, then a hall under a third full on at least the third poor visit in a row. Skipping last week's town unless the shortfall grew brought [Q46's](MEMO-REPORT.md) 15.6 memos a year to 10.7 in ordinary careers.

**Open:** The next paper is the booker's marked-up card, followed by tickets and feud clippings.

### 64. Signature moves (raised 2026-12-06, D196)

**Status:** partly built — parked (D203): new games play without the move rules; each wrestler's file names his signature move as information only; old saves keep their moves · D196, D203, I302, `docs/MOVES-PLAN.md`

- **Plan:** `docs/MOVES-PLAN.md`. One move per wrestler; reliability and town-by-town recognition, growing at different rates; Stan's two suggestions for a prospect in the talent file; one road line; the feature-bout call (try it, save it, win with it); the Courier's how-he-won line and the card's billing.
- **Order:** engine, harness (`sim moves`), page, paper, acceptance; after Three Saturdays.
- *Engine built (I271, 0.49.0):* the move rules, Stan's two suggestions by style, reliability and each town's recognition, the hit and its lift, the booker's routine, the owner's switch and calls, the blowoff payoff.
- *Harness run (I272, docs/MOVES-REPORT.md):* the lift set to ×1.08 at full recognition (+0.056★ a matched bout with a hit); a prospect's move reliable in about two months and known in his first town in a spring; no move dominates.
- *Page built (I273):* the rules on in a new sandbox run; the talent file's move, grades, record and switch; the Office's switch line; the feature bout's optional fourth step (Stan's call, Try it, Save it); the road line in the week's results.
- *Paper built (I274):* the Courier's how-he-won line; the program's "Famed here for his ..." once the town knows it; the "Master of the ..." picture card after a blowoff won with the move on the owner's call.
- *Acceptance (I275, browser check 131):* a move switched at the first Office, taught over the spring, wins week 25's blowoff; the Courier, the program and week 30's picture card say so. **Done.** *Authored scenarios (I276, engine 0.50.0):* every scenario's new games start under the move rules; Road's Classic now has to sell out and the First Champion's defense rate 3.25★, which keeps their win rates near the old ones; Channel 6, the Vacant Belt and Three Saturdays keep their bars. **Done.**

#### Bringing it back

Built in engine 0.49.0 and 0.50.0 (I271–I276) and on for every new game through 0.59.0. Parked in engine 0.60.0 (D203; the goals retuned without it, I302). The engine's move code, its tests, `sim moves` and `docs/MOVES-PLAN.md` / `docs/MOVES-REPORT.md` are kept. The park's design and plan: `docs/superpowers/specs/2026-12-10-park-signature-moves-design.md` and `docs/superpowers/plans/2026-12-10-park-signature-moves.md`.

What returning it would take:
- Set `NEW_GAME` in `packages/web/src/scenarios.ts` back to include `moves: true`.
- Restore the page pieces removed in the park commit (`git show d25f806`): the move's grades in the talent file, the Office's switch, the feature bout's call, the road's lines, the Courier's fall line, the program's mention, the bill's move and the master's card, with the move lines in the report.
- Drop the `withoutMoves` bars layer in `packages/engine/src/play/scenario.ts` (retune commit 294039e), or retune every scenario's goals again with the moves on.
- Set the harness defaults back to moves on (commit d77ba9b).
- Bump the engine version, as the park did (b006c77).

The original build commits (D196):
- 98ae211 Record the designer's three proposals: the display rule, signature moves, the Television Bids (D195-D197)
- 1880278 Signature moves, step 1: the engine (D196, I271; engine 0.49.0)
- 07b8ccf Signature moves, step 2: sim moves sets the lift (D196, I272)
- 83e856b Signature moves, step 3: the page (D196, I273)
- f68207a Signature moves, step 4: the paper (D196, I274)
- e4db5fc Signature moves, step 5: acceptance (D196, I275)
- 64da464 Move rules in every authored scenario, goals retuned (D196, I276; engine 0.50.0)
- Merges: bfdc01f (steps 1–3), 46ed979 (steps 4–5)

The park commits: c8fe381 (design), b158b29 (plan), b006c77 (engine 0.60.0: the name without the rules, the `withoutMoves` layer), d77ba9b (harness defaults), d25f806 (the page), 294039e (the goals retuned), 2728b64 (browser checks).

### 66. The Television Bids (raised 2026-12-06, D197)

**Status:** partly built — the scenario is built through acceptance (I277–I282), with Easy's advice (D201, I295); the sandbox version (D197's "the sandbox later") remains · D197, `docs/TV-BIDS-PLAN.md`

- **After Channel 6:** a territory that has proved it can produce a local telecast gets two competing offers: accept either, counter on one term, or stay local. A DuMont-style challenger (a dependable early Saturday evening hour, more guaranteed dates, fewer stations) against an NBC-style network (a late half-hour, fewer dates, more markets). The offers are fictional.
- **Track which stations carry the show and when it airs.** A reliable hour makes a wrestler known in neighbouring towns; a late half-hour reaches farther and gives a reason to try a paid show in a new market. Either deal can cost the home gate if it gives away the rematch.
- **Prototype:** one authored scenario with two offer letters, a TV listings clipping and the accountant's report on what the deal did for the territory. Plan it after Three Saturdays and signature moves.
- *Planned (2026-12-06, `docs/TV-BIDS-PLAN.md`):* the designer answered its six choices (D197): autumn with Channel 6 renewed, a sixth town as the new market, the hour's two bouts, one counter, separate endings with a home floor, the sandbox later.
- *Step 1 built (2026-12-06, I277, engine 0.51.0):* network deals with stations and slots, the hour's second bout, the offers and the counter, the new market (Port Adair) and its Saturday, the scenario's start and judge. Next: the harness (`sim bids`).
- *Step 2 built (2026-12-06, I278, engine 0.52.0):* `sim bids` over 40 seeds sets money at $28,000, a face at 0.45, the network's fee $1,400 and the counter's bar 22.5. The Classic's floor is its gate against a full house at week 40's price, and the Classic remembers each time the air settled its pairing since the letters, so giving away the rematch costs the home gate (it won 90% before, 58% now). Every choice wins on some seeds (local 25%, the hour 38–68%, the half-hour 40–68%). Next: the page.
- *Page built (2026-12-06, I280, browser check 132):* the New Game entry and letter; the Office's three letters with the counter, the answer and Port Adair's Saturday; the hour's second bout on the broadcast desk; the Feuds panel with the Classic's line and what the air gave away; the Books' deal line; the finale.
- *Paper built (2026-12-06, I281, check 132 extended):* the networks' letters in the Inbox (the offers, the answer to a counter, the welcome, the regrets, Channel 6's word) with "Read the letter" on the Office; the Saturday listings clipping on the Feuds panel and at the finale; the accountant's report on the deal at the finale.
- *Acceptance built (2026-12-06, I282, browser check 133):* on territory 21, each ending is played through the page to its finale and met: the money (the network's half-hour, the booker's picks, $28,842), a face (the hour with the office's prospect talking each week; Professor Rocco Harlan known in four away towns) and Port Adair (the network with its Saturday in week 50 and the main event and biggest star on the air; 2,129 of 3,000).

### 71. The universe: one open sandbox with storylines inside it (raised 2026-12-10)

**Status:** designing — the owner's answers so far below; a Codex review of the direction is next, then the design doc for project 1

The owner wants an open sandbox that runs every feature, plus storylines that isolate features, limit time and set goals. The answers so far (2026-12-10 to 2026-12-11):
- **The sandbox is the game:** every feature live, year after year. A storyline becomes a lens on it later (a start moment, features switched off, a time limit, goals); rebuilding the six storylines that way is a separate, later project.
- **Moments arise from the state of the world,** not from a menu (Channel 6's sandbox offer, D174, is the model).
- **A long run is about change:** television grows and then oversaturates, what the fans want shifts, and the work after a few years is keeping the shows fresh.
- **History's calendar plus the player's choices:** national events happen on schedule in every run (the TV boom, the networks dropping wrestling, the 1956 antitrust decree, the mid-50s slump); the player's choices decide how the territory rides them. Names stay invented; the broad history is real.
- **The order, approved:** (1) history's calendar, in four phases (Expansion to 1952, Consolidation 1953–55, Disruption 1956–57, Restructuring 1958–59), with homes with a set, stations on the air, the networks' appetite and each town's own path; (2) television's life cycle in the sandbox (Channel 6, more stations, the networks, overexposure); (3) a national promoters' alliance that develops over the run, and a storyline of its own: joining, its politics, the player's rising role, control of talent, its touring champion against a regional one, the decree; (4) crowd taste and freshness (tag teams, juniors, masked men and other attractions; the crowd's memory of predictable finishes, item 14); (5) founding a championship as a sandbox moment.
- **Open:** how hard the mid-50s downturn bites (read from the owner's notes as real but uneven, to be confirmed). The start year is settled: January 1952, for eight years (item 86, 2026-12-14).
- **Shipped as part of the "sandbox as default" direction (2026-12-14, D225, I338):** New Game opens on A year from scratch and the six storylines sit behind one Storylines menu; storylines as lenses on the sandbox remains the later project.
- **The owner's redesign (2026-12-14), item 86:** the sandbox as an eight-year game ending on January 1, 1960; storylines in an area of their own; every feature an Evolution.

### 74. Into the 1960s (raised 2026-12-11)

**Status:** raised — to explore after the 1950s universe (item 71) · ties items 19, 22, 26, 47

A run that crosses into the 1960s, and the decade as a setting of its own: different graphics and paper, different characters and gimmicks, different audiences, and a different scope and context for wrestling (regional promoters breaking from the national alliance, new national promotions, closed-circuit shows, studio television). The 1950s calendar (item 71, project 1) should be built so a later decade can follow it as data.

### 75. The promo editor, with managers and valets (raised 2026-12-11)

**Status:** partly built — release 1 shipped (D211, I314, 2026-12-12): the owner books promos as rows in the running order, each with a speaker (a promo-only appearance allowed), a target, a focus and a tone, before or after a bout. Release 2, managers and valets as speakers, is open; ringside interference (the cane, item 20) later

Today the booker decides every promo on the cards: one per building feud on the loop card, cut by the better talker of the pair, 3 minutes of the show and the week's heat. The owner sees them but can't add, drop or change one; only the TV interview (Channel 6, D166) is the owner's choice. Interviews are also one of the segments a show's minutes go to (item 2).

- **The promo editor:** the owner chooses who talks, at whom, or no promo, with the booker's pick ready, as the TV interview works today.
- **Managers:** a manager talks for a wrestler who can't, so the speaker's-promo rule (the better talker cuts it) can take the manager's Talk; at ringside a manager brings heel heat and a distraction finish, at the risk of a DQ (the cane in item 20). Managers as regional attractions (item 6) and stables in later eras (item 19).
- **Valets:** period-true from the late 1940s (a showman's valet in the ring before the bout); a valet lifts the entrance and the wrestler's Look-led draw, and can be part of a premise.
- **Ties:** item 2 (segments and minutes), item 6 (managers as attractions), item 19 (gimmicks by era), item 20 (the manager's cane), the speaker's promo (D164), the TV interview (D166). The only manager in the game today is the visiting star's business manager in Three Saturdays (D192), who negotiates terms and isn't a ringside character.

### 80. Two voices: the TV commentator and the ring announcer (raised 2026-12-13)

**Status:** open. The owner (2026-12-13): the commentator on television and the ring announcer in the arena should be
distinct personalities, each with art.

- **The ring announcer** works the house: introduces the bouts, reads the decisions and the time, and is heard by the
  crowd in the building on every card.
- **The commentator** calls the action for the viewers on the broadcast (Channel 6, the bids' stations): those words
  belong to the televised hour, not the house.
- Each is a named character of the era with a portrait in the game's painted style, a voice of its own in the copy (the
  announcer formal and brief, the commentator conversational), and a place on the screens where each speaks: the announcer
  in the arena and the results, the commentator in the broadcast rundown and the Courier's TV lines.
- Not decided: whether either is hired or paid, changes over a career, or affects anything beyond the words.

### 82. The television show: production, the network's notes, and stars made on TV (raised 2026-12-14)

**Status:** open; belongs with the game hub's step 4 (television-style big moments) and item 80 (the commentator). The
owner (2026-12-14): "more communication/production/art related to the TV show. Maybe a highly rendered screen showing
the cameras, feedback from the network on how the show is doing, but designed to give you information that's useful.
TV feedback should be how you know more about your stars. And stars that make it on TV should get a noticeable bump."

- **The production screen:** a painted, highly rendered view of the televised hour (the cameras, the booth, the
  floor), in the hub's poster look, shown on broadcast weeks.
- **The network's notes as information, not decoration:** the station's feedback on how the show did, worded so each
  note tells the player something they can act on (who came across, which segment lost the audience, what the station
  wants more of).
- **Television as scouting:** the network's notes are how the player learns more about their stars. A wrestler seen on
  the broadcast is read more sharply afterwards (today's TV Presence and talk reads are estimates through the office,
  `EstimateBook`); the notes narrow those reads, so putting someone on TV is also how you find out what they have.
- **A noticeable bump for stars who make it on TV:** a wrestler featured on the broadcast gains visibly, beyond today's
  gradual TV recognition by town, and the player sees the gain named (the Courier, the Talent File, the hub's tiles).
  This is a rule change: it needs a harness to size the bump and a check that it doesn't move the scenarios' calibrated
  goals.
- Not decided: which stations and scenarios get it (Channel 6, the bids' stations, the sandbox), how big the bump is and
  what it raises (recognition, Star Power, draw), how much a note sharpens a read on each difficulty, and the art brief.

### 84. One event system: every interruption, offer and decision built the same way (raised 2026-12-14)

**Status:** open. The owner (2026-12-14): "formalize 'events' - right now, we have contract signings, wrestlers refusing
to do jobs, TV tapings, etc., but they aren't unified in an 'event' system with dialog boxes, popups, interrupts, etc.
Let's put the standardization and formalization of events on the list of things to develop."

- **Today each is its own thing.** The engine stops a week for five decision kinds (`DecisionKind`: owner, cards,
  refusal, recovery, renewal; `play/session.ts`). Inside the Office step sit more, each built separately: the opening
  prices, December's budget, Channel 6's letter, the commission, a visitor's dates, the television bids, a signing.
  Around them: the Inbox's letters and telegrams, the Courier, plan stops (`#plan-ask`), the Show File after a big show,
  the year review, the underpaid list, the headliner shortlist. Each has its own panel, dialog, wording and rules for
  when it appears.
- **One definition of an event:** what set it off, who it's about, when it reaches the player (it can't wait, it's
  waiting for its step, or it's a heads-up), how it arrives (in person, a letter, a telegram, the paper, the phone),
  the choices and what each costs, what happens if it's ignored or its deadline passes, and how it's recorded (the
  decision log, the Inbox, the record book). New events are written as data against that definition.
- **One way of showing them:** a dialog or panel with the same parts every time (portrait or letterhead, the ask, the
  choices with their consequences, the default); one set of rules for interrupting, for queueing several at once and
  for their priority; the same keyboard, phone and reduced-motion behaviour.
- **What it builds on:** the game hub's calls list (step 1: `callsFor`, owed / waiting / optional, one panel per call)
  already gathers the week's decisions in one place on the page. This item goes further, into a shared definition the
  engine and page both use. The owner prototype's channels as data (item 6's "three channels for one incident", D89–D92)
  and the Inbox paper (item 73) are the start of how an event is delivered.
- **Anti-goal:** more interruptions. Most events wait for their step; only what can't wait interrupts.
- Not decided: whether the engine's five decision kinds become events or stay as the week's steps with events inside
  them; save and decision-log changes for old saves; random events (an injury, a no-show, a fire marshal); whether AI
  promotions face the same events; and the order to move today's events across.

### 85. Prestige that means the same in every era and territory (raised 2026-12-14)

**Status:** open. The owner (2026-12-14) asked whether Prestige, as the prime measure, should be era-agnostic and
unbounded; it is unbounded already (a number from 0 up, not a letter; the hub's top bar shows it as `Prestige 1,240`),
but it is not era-agnostic, and the owner asked for that to go on the list.

- **How it works today** (`dev/ratings.ts` `prestigeWeek`, spec 6.7, override O53): each week
  `OP ← OP × (1 − 0.003) + 0.002 × attendance_week × (avg_stars_week / 2.5) × max(0, 1 + buzz_avg)`, and it lifts a
  show's draw by `× (1 + 0.10 × ln(1 + OP))` (`econ/draw.ts`).
- **The problem:** it grows from raw crowd counts. Its settling point is about `0.67 × weekly attendance × (stars / 2.5)
  × (1 + buzz)`, so a territory that draws twice the people settles at twice the Prestige for the same quality of work.
  A big modern territory would dwarf a 1952 circuit, and two scenarios' Prestige figures can't be compared. The draw
  effect's logarithm softens what it does to the gate, but the number the player reads, and any goal or record built
  on it, carries the territory's size.
- **What to explore:** scale each week's gain by the market it was earned in (the territory's or era's reference
  crowd, its halls' capacity, or the population it draws from), so a promotion that fills its buildings with good
  matches earns the same Prestige in any era; or measure Prestige against the other promotions in the same world. Keep
  it unbounded.
- **What it touches:** a rule change in the engine, so it needs a harness over every scenario to retune the draw
  effect and the decay, a check that the scenarios' calibrated goals don't move, a save migration for the stored value,
  and the record book's Prestige history read on the new scale. The title's Prestige (0–100) is a separate measure and
  stays as it is.
- Not decided: which reference to normalise by; whether old saves are rescaled or keep their number; and whether the
  top bar's figure changes scale when it lands.

### 86. The sandbox as an eight-year game, storylines on their own shelf, and Evolutions (raised 2026-12-14)

**Status:** raised. Extends item 71 (the universe) with the owner's answers of 2026-12-14; ties item 84 (events) and
item 74 (into the 1960s).

- **Eight years, 1952 to 1960:** the sandbox runs from January 1952 to January 1, 1960. That day the game ends on a
  painted closing scene and the line "[Promoter Name] will return in Payoff: The Next Era." The 1960s game (item 74)
  takes over from there later; for now the run simply ends.
- **The default game, with a better name:** the sandbox is what a new player starts, ahead of the storylines. It needs
  a better name than "sandbox" (today's card reads "A year from scratch", badge "Sandbox"). Not decided.
- **Storylines on their own shelf:** the title screen offers two choices, the sandbox and Storylines; choosing
  Storylines shows the list. Today's six (Road to December, The First Champion, Wrestling on Channel 6, The Vacant
  Belt, Three Saturdays, The Television Bids) sit side by side with the sandbox in one list (`packages/web/src/scenarios.ts`).
  A storyline is for focusing on one thing or learning it.
- **Every storyline also plays out in the sandbox:** each one happens in the eight-year run as part of the world, not
  only as a separate scenario.
- **Paced for people who stop early:** the storylines land over the first few years, not all at once and not evenly
  spaced; front-loaded, because not everyone plays eight years.
- **Evolutions (the owner's working name):** every feature (championships, women wrestlers, television, travelling
  attractions, rival promotions, and so on) becomes both a storyline and a first-order type in the game: an Evolution,
  which changes the game's mechanics when it arrives (the world gains television, a title, a women's division, a rival)
  and stays changed. Whether an Evolution is a kind of event (item 84) or its own thing is open; the owner noted it may be its
  own thing, because it changes the rules, where an event is a moment.
- **What it touches:** item 71's calendar (the four phases become the eight years' frame, with Evolutions placed on
  it); the run's end (a fixed last date in place of "year after year"); the title screen and scenario registry
  (`scenarios.ts`, `packages/engine/src/model/run-identity.ts`, `gen/world.ts`); each storyline rebuilt so it can start
  as an Evolution inside a running sandbox as well as on its own; the closing art (a new painted scene).
- Not decided: the sandbox's name; the Evolutions' list and which year each lands in; whether the player can turn an
  Evolution down or delay it; how a storyline's goals read when it arrives inside the sandbox (a goal, a headline, or
  nothing); what the closing screen shows beyond the line (a retrospective of the eight years, item 76's victory
  screen); and how Evolutions relate to item 84's events.

### 87. The promotion's identity as a scheme: choose what kind of show to run, with fit bonuses and misfit costs (raised 2026-12-14)

**Status:** raised. Builds on item 38 (the booking and roster philosophies, D158, `docs/STYLE-PLAN.md`), which today
decide the booker's close calls but give no bonus for fitting and no cost for not fitting.

The owner (2026-12-14) wants the promoter to choose what kind of promotion they run, and the choice to matter
mechanically, in the spirit of a football game's schemes, playbooks, coaches and players:

- **The choice:** a small set of identities, not many. The owner's examples: a technical promotion (the wrestling
  itself), a spectacle show (attractions, giants, masks, stipulations), a promotion of slick talking heels (promos and
  heat). Item 38's four feature styles (Ring-first, Feud-first, Attraction-led, Balanced) and three roster philosophies
  are the natural starting point; whether this replaces, renames or sits above them is open.
- **A recommendation:** the game proposes the identity that best fits what the promoter has (the roster's strengths, the
  towns' tastes, the booker, the era), with the reason, and the player chooses.
- **Alignment pays:** when the roster, the booker, the cards and the towns fit the identity, buffs, bonuses or
  multipliers apply (for example a technical promotion's well-worked matches rate higher and its Smart towns reward them
  more; a talking-heel promotion's promos earn more heat).
- **Misalignment costs and causes problems:** a roster or card that doesn't fit the identity weakens results, and it
  should cause trouble beyond the numbers: wrestlers unhappy with their place, a booker who disagrees, crowds that feel
  shortchanged, the paper noticing.
- **Like a football game's layers:** the identity is the scheme; the booker is the coach, with an identity of their own
  that fits it or not; each wrestler fits the scheme or not, the way a player fits a system; the cards are the plays.
- **Ties:** item 38 (philosophies, the Smart grade), item 16 (Mark and Smart crowds), item 86 (Evolutions may open new
  identities over the eight years), item 84 (the problems as events), D182's ring styles that fit.
- Not decided: the list of identities and how many; whether the player can change identity and at what cost; the size
  of the bonuses and costs (a harness first, as with every rule change); which problems a misfit causes; how a wrestler's
  fit is shown on the roster and in signing.

### 88. Success buys talent: money, a run of good weeks, the budget and hiring linked (raised 2026-12-14)

**December 23:** the wider market moved to 139.

**December 18 playtest** — See 108–109 for the owner's direction on taking financial risks, the points limit and changing the roster during booking. The wider market ideas below remain open.

**Status:** raised. The owner (2026-12-14): there are only three levels of pay, doing well doesn't feel like it lets you
hire new and better wrestlers, and the way free agents work makes it worse. Doing well locally should pay off early with
fun things: hiring a giant, or a bunch of talent at once.

- **How it works today:**
  - A year from scratch opens with a hiring allowance of $35,000 that the draft and signings through week 8 draw on.
    Every wrestler costs one of three fixed charges by card rank: star $5,000, regular $2,500, prospect $1,000
    (`gen/draft.ts` `DRAFT`, `econ/allowance.ts`). After week 8 the allowance closes.
  - Each wrestler's deal is priced by his Star Power, temperament and a market factor (`econ/payroll.ts`). That market
    factor rises with the loop shows' gate, so a promotion that draws well finds every wrestler asking more. Success
    raises the price of talent rather than opening doors to it.
  - The free agents are this week's arrivals (prospects, and in a mixed world a woman prospect every six weeks), a thin
    list with nobody you would build around. Touring attractions (the giant) come by scenario or offer, not by hiring.
- **What the owner wants:** a visible chain from a good week, or a good run of weeks, to money in a budget, to talent you
  can go out and get. Early wins should unlock something fun and soon: a giant, a masked attraction, a name from
  another territory, or several new hands at once.
- **What to explore:**
  - a talent budget that grows with profit or with a run of strong weeks (a share of the gate set aside, or a backer's
    money that follows results), shown on the books and in the Office;
  - a deeper free-agent market: wrestlers of every level, names from other territories who come at a price, touring
    attractions for hire for a run of dates, and who is available changing with the promotion's standing (Prestige,
    item 85) as well as its money, so success opens doors and doesn't only raise prices;
  - more than three levels of pay, or pay that follows each wrestler's own worth when you sign him, not only at renewal;
  - the moment of signing as a reward: an offer that arrives because you did well, the paper announcing a big signing.
- **Ties:** item 70 (the allowance's refunds), item 85 (Prestige), item 86 (Evolutions: travelling attractions as a
  feature), item 87 (fit: a giant suits a spectacle promotion), item 84 (offers as events), the salary plan
  (`docs/SALARY-PLAN.md`, D156–D157), D135 (the allowance), the touring giant (Attraction step 5).
- Not decided: where the money comes from and how fast it builds; whether the market factor keeps rising with the gate;
  how wide the free-agent list should be and how often it changes; how a big signing's cost is balanced against what
  he draws (a harness first).

### 89. Sound: the crowd, the bell, the bodies hitting the mat (raised 2026-12-14)

**Status:** the owner approved the Version 239 listening set on December 18. Ringside C05 (I372) adds the referee's
counts, one bell for each decision, varied ring sounds and crowd reactions to the big Saturday show. The show and
desk share one Sound switch, on by default and remembered in this browser. The recorded B set now ships with 36 clips.

**Open:** Other uses of sound, including the announcer, music and television, remain separate design choices.
See 21, 80, 82 and 100. No new voice lines or volume controls in C05.

**December 18 playtest** — The owner asked about variety, frequency and where sound belongs. Check for repetition over a whole card and consider distinct cues elsewhere after C05.

**Original listening review (2026-12-14).** The first comparison of synthesised A and recorded B is in
`packages/web/art/sounds/` with the masters, listening copies, source credits and recipes. The original brief and
ideas below led to the match show and the later additions in I356, I357 and I372.

- **What the owner decided by listening (2026-12-14):**
  - **Recorded:** "I generally like the 'B' sounds." B is the direction. B's crowd is built from CC0 recordings of other
    things (cloth, footsteps on wood, filtered saxophone and flute, a handclap), because no CC0 recording of a real crowd
    was found; its bells and ring sounds are real hits.
  - **The house:** "It's slight, but I can tell them a bit." The crowd's sound backs up what the screen shows (empty
    seats, the gate) and never carries the information alone. When it is wired in, widen the gap: the thin house
    sparser and more echoey, the sell-out denser and louder, then listen again.
  - **Where it goes:** "I want to have those sounds saved and ready to go for when we work on developing our cut
    scenes/loading scenes." The first use is item 83 (the week played out). Which sounds go in the first release is
    decided there; the proposal on the table is the three house murmurs, the opening and finishing bells (the fall bell
    in two-out-of-three-falls bouts), the pop and the groan.
- **Checked on delivery:** lengths within ±20%; ring sounds about −16 LUFS, crowd beds 7–11 dB under; true peak at or
  below −1.4 dBTP; A and B matched within 0.5 LU; loops without a jump at the seam; the page makes no outside requests.
  Licences traced to their CC0 releases (VCSL, VSCO-2-CE, Kenney via the jinglescript copy, a Freesound CC0 pack); the
  two melon slaps come through a copy of the lavender CC0 pack, a secondhand trail.

- **What it covers, first ideas:**
  - **The building:** the house's murmur before the bell, sized by the crowd (a thin house sounds thin); cheers for a
    face's comeback, boos for a heel, the pop on a finish, the groan on a DQ or a draw, the hush before a fall.
  - **The ring:** the bell (opening, the fall, the finish), the referee's count, bodies on the mat, slaps and chops,
    grunts and effort, the ropes.
  - **The period's own sounds:** the ring announcer (item 80), an organ or a band on big nights (item 21), a 1950s
    television hum and the station's sign-on for the broadcast (item 82), the typewriter and the telegram for the
    office and the inbox.
  - **Where it plays:** the result reveal and the painted finishes (the pop on the hit, the bell on the result), the
    week played out live (item 83), the arena crowd reveal, the big Saturday's marquee, the title change.
- **How it should behave:** off until the player turns it on, or on after their first tap (browsers block sound before
  a gesture); one sound switch and a volume, remembered; never in the way on a phone in a quiet room; reduced motion
  and the screen reader unaffected; the sound follows what the simulation decided (a bigger crowd and a bigger pop for a
  hotter match), never made up.
- **Making it:** recorded or synthesised effects with clear rights (made for the game, or public-domain/CC0 with the
  source recorded in the licences block), small files loaded beside the page like the painted finishes (not inside the
  6 MiB page), period-plausible (no modern arena music).
- **Ties:** item 83 (the week played live), item 80 (the announcer and commentator), item 82 (the television show),
  item 21 (production budgets: an organist or band), item 84 (events: a sound for an interruption), the painted
  finishes (I323 when shipped), the arena crowd reveal (D167).

### 95. Two outside audits of 0.67.x: television, and the game against its genre (raised 2026-12-16)

**Status:** the confirmed bugs are fixed (I354, Version 221, 2026-12-16): the five television bugs and the five from the playtest, each test-first. Open: the television presentation and the genre audit's design asks (for the owner). The bug claims were checked against the code on 2026-12-16 (audit-pass-3 branch): nine are real, one partly. The owner chose (2026-12-16) to fix them in a bug release of their own right after Version 220, before audit pass 3's Talent release (now Version 222). From two audits the owner passed on: a television presentation audit, and a cross-genre playtest (8.3/10) with a PDF. The audits' Broadcast File prototype and 5,300-word brief were links the session could not open; they are not in the repo.

**Television bugs (confirmed):**
- The Keystone desk says the hour "goes out live Monday" (the taping night) while the network slot is Saturday 7:00–8:00 p.m. The results line has the same "Live Mon". Say the slot, and that it was taped on the night.
- The Books' TV rows list one bout and the interview, never the network hour's second bout; the judged-weeks table counts the second bout's stars under "known faces".
- The audience forecast on the desk ignores the second bout, though the engine counts it (stars at the second-bout weight, and its wrestlers as faces). The forecast runs low for every hour slot.
- After an outright accept of Keystone's offer, the desk still shows "This week's audience answers your counter" and the counter target, until the week runs. With no counter sent at all, "your counter" is wrong too.
- The broadcast archive is headed "All Keystone Television Network broadcasts" though it holds every deal's weeks, Channel 6 included. Head it "All broadcasts", with the station on each row.

**Playtest bugs (confirmed unless marked):**
- *Critical:* on the Call the main event panel, the reason and the crowd note ("I'm keeping it anyway") describe Stan's winner and finish while the estimate above them uses yours. The advice must follow the pick on screen.
- *High, partly:* an assisted card can put the title on an undercard bout with a finish that changes hands. The preview says "title match" but never that the belt changes hands, and the warnings have no title check.
- *High:* in Three Saturdays the goal line keeps showing the money goal while you play for Millbrook. The pinned route is honoured only on Easy; Normal defaults to the star plan and Hard always shows money first.
- *High:* the TV Bids accountant's report is wider than a 390 px phone (a global `th { white-space: nowrap }`). The audit's CSS fix works as written: let the report's headers wrap and keep the amounts on one line.
- *Medium:* the Courier calls Graves's Millbrook date "the third of three Saturdays here" (his third on tour, his first in Millbrook), and the visitor sheet still prices a full Harbor City house for him after his dates are over, whatever town the date is in.

**Medium, checked and fixed (I358, Version 225):** Play Ahead stopped for every TV decision but its recap left out what aired; it now gives the broadcast, the station's review and the market's lines for each week it plays. The weekly reports repeated one line (the sold-out takeaway, and the headline's sell-out); both now say "again" and a repeat at the same price no longer leads. The run also found every promo result reading "his Star Power" (fixed).

**Television presentation (design, for the owner):** TV looks underdeveloped beside the live shows. The audit proposes a Broadcast File: opening title cards, station identification slides (WHCV-TV, Keystone, Meridian), a sponsored ringside interview ("At Ringside", from a local bakery), one recurring announcer, a director's cue sheet in place of the broadcast picker, TV listings in the Courier, viewer postcards and fan mail, publicity photos, an affiliate map and clearance sheets, kinescope film cans for the archive, and an "As seen on Channel 6" rematch handbill. In four passes: identity, history, personalities, prestige. No new TV mechanics until the presentation is done. Overlaps 80 (two voices).

**The game against its genre (design, for the owner):** the playtest puts Three Saturdays forward as the first campaign a new player meets. For a 9/10, in order: stories that react to what happened (a Courier lead such as "Forty bouts. One win.", a dressing-room callback); wrestler personalities; the promoter's own identity; an industry that moves without you; the first fifteen minutes; and an editorial pass. Smaller asks: a note pinned to the desk; "what the office did while I was away" after Play ahead (Port Adair's recognition went unexplained); on a phone, the Three Saturdays ledger puts the office's net first.

### 117. Booking review

**Status:** Partly shipped at [Version 267](https://github.com/jtsmith509/payoff/tree/1780670d12b2ff435e0a7822f1e158d9be3dcbdf). Keep all 42 decisions numbered 00–40 and 35A. [Reviews 00–07](#117-booking-review-the-reviews-that-shipped) shipped in Versions 250–257 (I383–I390). Version 256 (I389) closed A–D with save recovery, booking controls, archived names and campaign verdicts. The opening and Goals handoffs are closed too. All 14 phone findings are covered in 259, 261 and 263 (I392, I395, I396). See the [assignment register](BOOKING-REVIEW-PLAN.md#assignment-register) for checks and branch evidence.

[The Circuit Report](queue/reports/Q95.md) (Review 24) shipped in Version 341 (I474). [When a pairing wears thin](queue/reports/Q96.md) (Review 19) shipped in Version 342 (I475) on 2026-12-25. **Queued:** [Compare two periods](queue/Q97-compare-two-periods.md) (30) and [A wrestler's career record](queue/Q98-career-record.md) (34).

**Open:** The [remaining work from these assignments](BOOKING-REVIEW-STATUS.md) covers physical-device and player trials (35), transfers (35A), broader recovery (36), the optional campaign review and attempt comparisons (31) and the rest of the design work (40). E (historical records) and F (Millbrook and the five towns) remain unassigned. Follow the [integration gates](INTEGRATION-PLAN.md#gates-between-the-tracks) and [reservations](INTEGRATION-PLAN.md#reservations). Apply 35 and 40 to visible changes. Public discovery under 39 remains a separate decision.

Use **117 / Review 01**, for example, to distinguish a review number from the earlier Parking lot numbers. The references below point to related work in this file or [Decisions](DECISIONS.md). Compare the latest build with the proposed check before drafting a spec. Where two changes touch the same screen or rule, agree on the order before editing it.

#### Review 00. Replace Harbor City and Harbor City Wrestling

**Status:** Shipped in [Version 250](https://github.com/jtsmith509/payoff/commit/13dc1432453bb3125720556368eb6ab4bd7fd66b) (I383). The archived-name correction shipped in Version 256 (I389). The owner approved **Port Quinlan**, **Port Quinlan Wrestling (PQW)** and **the Tidewater Circuit**. Coordinate with Reviews 01, 23, 24, 32, 37, 39 and 40.

Replace the default city “Harbor City” with “Port Quinlan”, the promotion “Harbor City Wrestling” with “Port Quinlan Wrestling” and the abbreviation “HCW” with “PQW”. Keep **Payoff Wrestling** as the game's title. Retain the 1952 waterfront setting. Use the approved names when working from later review items that still refer to the old setting.

Apply the city name consistently in Port Quinlan Memorial Hall, The Port Quinlan Courier, championship and event names, scenario text, posters and public copy. Check artwork for old lettering. Use the Tidewater Circuit as approved in I383. Preserve internal identifiers, unrelated geographic references and player-created names.

**Archived names · C.** The fix on main is `e88c0d0e`. Archived contracts, headlines and letters preserve recorded names, including “Harbor City Jack”, while the actual town and venue on the same line change to Port Quinlan. Export, import and reload passed with the original backup intact. Check 379 covers the archived name alongside the house rename.

**Open:** None for the correction. Retain browser checks 378–379. Use the original backup where a previous export already changed a recorded name. The reader cannot recover a spelling absent from the source. Millbrook stays under 111.

#### Review 01. Improve the title screen and communicate the game's premise

**Status:** Shipped in [Version 251](https://github.com/jtsmith509/payoff/commit/27283e39f3ef70c523ba309eb71a8ae66a7946b6) (I384). Keep **PAYOFF** as the displayed title and Payoff Wrestling as the full game name. See Reviews 00 and 02, items 92, 99 and 113, and I339 and I369.

Keep the arena painting, period lettering and existing layout. On the public demo's first visit, put the premise beside the primary action so players can read it without hovering. Use the approved Port Quinlan setting from Review 00. Keep the cover to one screen with no extra menu or introductory step.

**Recommended first-visit copy**

> OFFICIAL PROGRAM • 1952
>
> **PAYOFF**
>
> You've taken over Port Quinlan Wrestling. Five towns depend on you to bring them a show every week.
>
> You have twelve weeks to build a rivalry, sell out Memorial Hall and settle the score at the Lamplight Classic.
>
> **Play Road to December**
>
> Free browser demo · No account required

**Persistent demo button.** Always show “Play Road to December” on the public splash page, including when a saved game, a promotion or an unfinished roster draft exists. Keep it visible directly on the splash page without opening another menu or scrolling. Only the introduction is conditional on having no game to continue. Keep the optional first-week guide beside the demo action. Preserve Continue, save details, draft recovery, Load Game, New Game and Settings. Leave the beta menu unchanged.

With no story save at risk, one click starts a fresh demo on Easy. If starting would replace a story in progress, reuse the existing replacement confirmation and backup behavior. Cancel keeps the current game intact and returns focus to the demo button. Continue resumes the saved game directly. Keep promotions and drafts intact.

**Open:** Cover handoff closed. The [Version 256 browser run](https://github.com/jtsmith509/payoff/runs/156493801828) covered 110, 320 and 380–381 alongside 02’s first call. Verify a first-time visitor can identify the job, five-town circuit, 12-week deadline and December goal. Test the demo button on first visit, after returning to the menu, after a reload, with a story save, with a promotion and with a draft. Check start, cancel, backup recovery and Continue. Test desktop and 320, 390 and 430 px phone widths for legibility, reachability and fit. Check that both actions stay visible without clipping, overlap or scrolling when Continue is present.

#### Review 02. Make the first meaningful decision a wrestling decision

**Status:** Shipped separately in [Version 254](https://github.com/jtsmith509/payoff/commit/a48ff4b7b96e4c894b2049b3017f65d427407ee3) (I387). Every fresh start through “Play Road to December” opens on the main-event call, including repeat plays. Preserve the live choice, the editable Office draft and one weekly approval. The save handoff with Review 36 closed in Version 256. See 103 and I369. Coordinate with Reviews 01, 03 and 06.

The first-week guide controls the amount of coaching only. Both guide settings use the same opening sequence. Keep the traditional Office-first sequence for New Game, including Road to December selected there. Continue and Load Game resume at the saved step. Preserve the existing beta flow.

1. Introduce Port Quinlan Wrestling and the current week's situation on the opening screen. Have Stan Colter prepare provisional ticket prices, the December budget and the remaining bouts.
2. Put Stan's suggested main event first. Introduce the actual pairing using Review 03. Suggested line from Stan — “I've put the card together, boss. How do you want the main event to finish?”
3. Let the player call the finish before asking about prices or budgets. Use the existing legal choices for that pairing. A clean victory can build the winner, a dirty finish gives the loser a grievance, a disqualification risks frustrating the crowd and a time-limit draw can build demand for a rematch. Use the game's actual forecasts. Keep the options to change the pairing, book every bout or open the Office immediately.
4. Show Stan's financial proposals and remaining card together for optional review. Let the player accept or edit them before running the week. Preserve the chosen finish across edits when legal. If a change makes it impossible, identify the conflict and let the player revise it.
5. Run the week once on approval. Show how the finish affected the wrestlers, feud and five-town tour. Return to the standard management flow in week two.

**Open:** None for the first call. Keep checks 389–393 on the public opening. In Version 256, the first call and price edits survived reload. One approval ran the week once with either guide setting. Continue to test undercard delegation, price edits and midweek recovery. Confirm that the guide never changes the choices or result, and that a reload preserves the pending decisions. Compare with a New Game run using the same territory, difficulty and decisions. Expect the same card, one budget charge and the same results and closing balance. Preserve the existing financial rules, roster approvals and simulation.

#### Review 03. Introduce each wrestler at first booking and revisit significant changes

**Status:** Shipped in [Version 253](https://github.com/jtsmith509/payoff/commit/f87e687909d338ff4cd259481a1fb4a38ab9ae27) (I386). The call, builder and expanded running order introduce the pair and explain the stakes. A career remembers prior introductions and revisits significant changes. See 56, I243 and I244. Coordinate with Reviews 02, 07, 14, 15 and 36.

At the first booking of each wrestler in a campaign or promotion, show a brief introduction on the booking screen. Use the same feature for the demo's suggested main event, later signings and other modes, with the guide on or off. Introduce only the unfamiliar participant when the player already knows the opponent. Let the player proceed straight to booking or open either wrestler's full profile.

Keep a short, permanent biography in the wrestler file. Draw the booking introduction from that background, current standing, experience and recent results. Give Stan one or two sentences about what each wrestler stands to gain or lose. Use the actual pairing, previous encounters and the feud's premise where available. When there is no shared history, use the contrast between the wrestlers. Leave out unsupported backstory.

On later bookings, show a shorter update only when something significant has changed since the last introduction or update. Examples include winning a title, a breakthrough victory, a major change in drawing power or a turning point in the rivalry. Explain how that development affects today's decision. Keep routine bookings clear. Track what the player has seen by wrestler and campaign so reopening a card or loading a save does not repeat it.

**Open:** None for the introductions. Use the same call in 02 and the program profile in 07. Keep the optional introductions record intact through 36.

**Checks:** Keep the booking introductions and save tests plus browser checks 385–388. Cover the first pairing, an ordinary rematch, one update for a breakthrough, a changed opponent, two territories and a new signing. Verify Skip, both profiles, guide choices, an older save, another career and Promotion Mode.

#### Review 04. Give new players a recommended opening strategy

**Status:** Shipped in Version 257 (I390). Stan’s optional takeover letter and monthly reports cover the draw, the next bill, the books and campaign goals. Home flags a threatened headliner. The Inbox keeps each original letter. See the [design](superpowers/specs/2026-12-20-booker-reports-design.md).

Use a dated note from Stan in the existing correspondence system. Keep it available from Home and in the Inbox for later reading. Let the player dismiss it and go straight to booking. In the demo, the opening report must leave the main-event finish as the first decision. A takeover at the beginning of a month counts as that month's report.

At takeover, draw three to five brief observations from the actual promotion. Cover the strongest attraction, a promising feud, a financial concern and a possible direction for the next major event where the evidence supports them. Link each observation to the relevant wrestler, feud, card or financial decision. Use Stan's judgment and the information available to the office. Keep all decisions in the player's hands.

At each new month, summarize what changed and what deserves attention next. Keep quiet months short. Send an urgent letter only when waiting until the next report could cost the player an opportunity or jeopardize a plan, such as a headliner becoming unavailable before a major show. Use an existing letter for the same issue where possible. Avoid repeated warnings unless the facts change. Retain dated reports as history, retire resolved advice and disable obsolete actions.

**Difficulty.** Keep the schedule and important deadlines consistent. Vary how much help Stan gives within the game's existing information rules.

- **Easy** — Recommend a specific action, explain the tradeoff and show available forecasts and costs.
- **Normal** — Describe the options and risks using staff estimates and ranges. Let the player weigh the alternatives.
- **Hard** — Give a brief judgment grounded in known events, grades and observations. Leave the solution to the player and keep hidden forecasts and estimates private.

**Open:** None for the reports. Leave Ask Stan, personal follow-ups and preferences to Review 29.

**Checks:** `booker-reports.test.ts`, `save.test.ts` and browser checks 153, 252 and 404–409 cover delivery, difficulty, older saves, the unfinished call, Play Ahead, urgent mail, expired links, the archive and the offline page limit.

#### Review 05. Make campaign victory conditions permanently accessible

**Status:** Shipped in [Version 252](https://github.com/jtsmith509/payoff/commit/b32b3689e23ed027f2445a0ad5877932f6bdd96c) (I385). Open Goals from the countdown, phone dock or working panel and return to the same decision. On Hard, keep exact requirements, deadlines and confirmed results visible. Allow occasional qualitative assessments from Stan without numerical forecasts or suggested solutions. Reuse the evidence from [campaign-goals.ts](https://github.com/jtsmith509/payoff/blob/b32b3689e23ed027f2445a0ad5877932f6bdd96c/packages/web/src/campaign-goals.ts) in Reviews 04 and 31. See 98, 99 and I369.

Make the existing Goals panel available in one action from every main campaign screen, including while booking. Use a clearly labeled Goals control, incorporating the countdown where it fits. On phones, keep the control in reach without requiring a trip back to Home. Opening and closing the panel must preserve the current screen, unfinished decisions, scroll position and focus.

Show the active campaign, deadline, time remaining and the requirements for the current save. Identify whether the player must meet every condition or can choose among routes. Link each objective to the relevant decision or record. Distinguish a forecast, a condition currently met that can still change, and a confirmed result. Reserve completion marks for settled outcomes. Use text labels alongside any color cues.

For Road to December, track the Classic's paid house against the required attendance, closing cash against the actual opening balance, and the best qualifying feud conclusion against the required official rating. A predicted sellout is pending until the show runs. A positive cash margin can disappear before December. A high-rated headliner only counts toward the feud goal if it settles a feud. Read thresholds from the run's rules and reconcile each result with the final verdict.

**Guidance by difficulty**

- **Easy** — Show detailed forecasts where available, labeled progress indicators, early warnings and a specific next action with its likely consequences.
- **Normal** — Use staff estimates in ranges, general assessments, limited warnings and broad advice about the tradeoffs.
- **Hard** — Show confirmed facts and critical deadlines. Stan may occasionally comment on the situation in words. Keep numerical projections, odds, color-coded predictions and recommended solutions out of the panel and linked advice.

Use the same evidence and difficulty rules for Stan's reports in Review 04. Keep the requirements themselves equally clear at every difficulty. A report can point to the relevant goal without repeating the whole panel.

**Open:** Goals handoff closed. The Version 256 browser run restored the unfinished draw, scroll and focus on phone and desktop. Keep Stan’s reports in 04 and the verdict in 31 consistent with the same saved requirements and official outcome.

**Checks:** Retain the campaign goals, story goals and season headline tests, plus browser checks 100, 190–191, 202, 298, 312, 321–322 and 382–384. Verify the six stories, alternative routes, all difficulties, forecast sellouts, disappearing cash leads, exact ties, qualifying bouts and focus on return to an unfinished booking.

#### Review 06. Explain the consequences of the first week's decisions

**Status:** Shipped in Version 256 (I389). The guide ends after the first week’s results. Optional tips appear on later encounters. The combined release kept checks 398–402 for coaching and 403 for recovery. See I365 and I369. Coordinate with Reviews 02–05.

Keep the guide optional. Put each short lesson beside the decision it explains, with extra detail available on request. In the public demo follow the booking-first order in Review 02. In New Game follow the existing order of play. Turning coaching on or off must leave the booking choices, simulation and outcomes unchanged.

1. **Call the main event.** Explain the selected finish's tradeoff for Star Power, feud heat, crowd reaction and a potential rematch. Use Stan's voice for judgment. Compare a clean win that can build a wrestler with a draw that can preserve demand for a return.
2. **Review the Office.** Connect ticket price to attendance, gate, concessions, payroll and net income. Show the effect of committing money to December when that decision applies. Use the current card and the player's actual proposals.
3. **Complete the card.** Explain how the undercard can develop talent and protect attractions. Show what Stan will fill in if the player delegates and which decisions the player keeps.
4. **Read the results.** Recall the player's final call and the forecast available at approval. Compare the expected and actual outcomes where the difficulty permits. Explain what changed, which causes the records support, and what that means for the next booking and campaign goals. Keep the experience meaningful when the player delegates or the finish changes during the show.

**After week one.** Offer a short, dismissible explanation at the first relevant injury, contract dispute, refusal to accept a finish, championship opportunity, major event and feud conclusion. Place it alongside the actual situation. Acknowledged or dismissed tips should stay dismissed after a reload. Keep all lessons available through Settings and allow players to disable further tips. Avoid forced interruptions, including during Play Ahead.

**Difficulty.** Easy gives numerical examples, detailed explanations and recommendations. Normal explains tradeoffs with estimates and ranges. Hard explains rules and confirmed outcomes while leaving strategy to the player. Preserve the information limits in Reviews 04 and 05, including when revisiting a lesson.

**Open:** None for coaching.

**Checks:** Compare a clean win with a time-limit draw for the same pairing. Both can earn the same critic rating while leaving different rematch prospects. Test guide on and off, changed calls, delegation, each difficulty and both opening sequences. Check that the structured guide ends after week one, each later tip appears only when relevant, and dismissal, review and disabling work across saves and reloads.

#### Review 07. Expand individual wrestler biographies

**Status:** Shipped separately in [Version 255](https://github.com/jtsmith509/payoff/commit/bc902dd6454fd76b47c91e4cca91b49788c3afff) (I388). All 17 established wrestlers have individual stories. Generated backgrounds remain stable, and dated career records reflect play. Keep the private assessment separate from the public program. Preserve checks 394–397. Version 256 combined biographies, the opening and recovery using Review 06’s font packaging. Check 409 now covers the notices and the 3 MiB page limit (I390, I397). See 41, I196 and I370. Coordinate with Reviews 03, 08, 14 and 34.

Give each wrestler a full profile with four sections. Use the same material for the brief booking introductions and significant updates in Review 03.

1. **Personal biography.** In about 75–125 words, tell a period-appropriate story about the wrestler's upbringing, work before wrestling, entry into the business, early motivations, distinctive habits and the origins of the ring persona. Keep these facts stable throughout a career. Leave changing ambitions to Review 08.
2. **From the program.** Keep the existing short description for spectators. Sell the wrestler's style, reputation and signature moves in the voice of a 1952 wrestling program. Respect the distinction between a billed story and a personal history. Protect masked identities and private information.
3. **The booker's assessment.** Give Stan a short, private assessment that develops as the office works with the wrestler. Ground it in what the promotion has learned, respect difficulty settings and keep hidden traits out of the copy. Allow Stan to reserve judgment on a newcomer.
4. **Career history.** Build a dated record from actual events. Include the promotion debut, first main event, title wins and reigns, important rivalries, standout matches, major shows, departures, returns and retirement. Connect related milestones into short stories when the record supports them. A wrestler who lost a first title challenge and later beat the same champion has a story worth telling. Preserve the original biography when that happens.

Give both divisions the same depth. Match generated backgrounds to age, era, experience and established profile details. Reuse the existing seeded profile generation where practical. Keep identities consistent through reloads and changes of employer without an external text service. Never invent prior accomplishments or fill gaps in a sparse record with fictional results.

**Future Create a Wrestler.** The owner may revisit the backstory system if this feature is introduced. Keep the source of a background separate from its display and the earned career record. A player-written background should eventually be able to appear in the same profile and booking introductions. Preserve existing identities and history in older saves. Leave the editor and any wider overhaul for a separate decision.

**Open:** None for the four sections. Further records belong to 14 and 34.

**Checks:** Compare established and generated wrestlers in both divisions, including a masked wrestler and a newcomer with no match history. Confirm that a title win updates the record and booking introduction once, leaves the biography intact and reveals no private information in the program. Compare profiles before and after signing, release, return and reload, including an older save.

#### Review 08. Give wrestlers personal ambitions

**Status:** Accepted. Stan gradually interprets what a wrestler wants, wrestlers can speak for themselves and difficulty controls the extra guidance available to the player. Implementation is pending. Coordinate with Reviews 07, 09, 10 and 11.

1. **Give each wrestler a primary ambition.** Choose a goal that fits the wrestler's personality, age, experience, standing and opportunities. Examples include regular bookings, moving out of the preliminaries, headlining a Saturday in Port Quinlan, challenging for a title, beating a particular opponent, becoming a top draw, earning better pay, establishing a tag team, travelling less or making one last title run. Offer only goals the current game and promotion can support.
2. **Let careers change priorities.** Define what counts as progress and what fulfils each goal. Use actual appearances, results and agreed pay changes. For a wrestler who wants to headline a Saturday in Port Quinlan, a road main event can build standing. The ambition is fulfilled when the wrestler actually headlines a Saturday in Port Quinlan. Close a fulfilled goal and stop its reminders and demands. Reconsider ambitions after meaningful changes such as a breakthrough, injury, championship reign or approaching retirement. Avoid random weekly changes.
3. **Let the player learn what matters.** Build on Stan's private assessment in Review 07. He might notice that a wrestler keeps asking about Saturday's main event. Identify that as Stan's impression until the wrestler confirms or corrects it. Let wrestlers raise important wishes directly. Show the last relevant decision and how it helped or frustrated a known goal. Keep private ambitions and hidden traits out of the program, press and public reports.
4. **Connect ambitions to existing decisions.** Use progress and sustained frustration to inform loyalty, negotiations, requests for opportunities, willingness to accept a finish, interest in other promotions and retirement decisions where supported. Account for existing pay, inactivity and refusal effects so the same incident is counted once. An unmet wish carries less weight than a broken promise. Only an explicit agreement creates a commitment under Review 09.

**Difficulty.** Easy shows the current ambition, progress and suggested actions. Normal uses Stan's developing assessment, observable behaviour and direct conversations. Hard offers fewer hints and leaves interpretation to the player. Keep a wrestler's own words clear on every difficulty. Changing difficulty affects guidance only.

**Future Create a Wrestler.** If introduced, allow a player to supply a starting ambition. Let subsequent priorities develop through play without rewriting the permanent biography. Leave the editor for a separate decision.

**Open:** Test a wrestler seeking a Saturday main event. Compare a road headliner, an advertised appearance lost to substitution and an actual Saturday main event. Confirm that the last one fulfils the goal once even in defeat. Check Stan's initial impression against a different direct request, a changed career priority, all three difficulties, Play Ahead and a reload. Verify that fulfilling the ambition stops its demands, a private request stays private and an unanswered wish never registers as a broken promise.

#### Review 09. Introduce promises made by the promoter

**Status:** Accepted. Enforce promises according to the circumstances and let wrestlers accept, reject or counter proposed revisions. Implementation is pending. See 100 for public promises. Coordinate with Reviews 08, 10, 11 and 17.

1. **Give your word.** Let the promoter offer a commitment voluntarily or in response to an ambition, contract negotiation, dispute or refusal to accept a finish. Show the wrestler, exact terms and inclusive deadline before agreement. Allow the promoter to decline or ask for cooperation without committing. Only explicit agreement binds both parties. Keep private promises separate from pinned plans and public announcements.
2. **Define what counts.** Support a title challenge or title victory, a main event, protection from a specified defeat, a win over a named opponent, a raise at renewal, a minimum number of appearances, time off or a specific creative opportunity. Translate a vague offer such as a singles push into measurable terms both sides can see. A title shot is fulfilled when the wrestler competes for the belt, even in defeat. A promised championship win requires winning it.
3. **Track the agreement.** Give the Office and the wrestler's private profile the same record of terms, deadline, progress, status and outcome. Reuse the pinned plan checks where they fit. Warn when a booking, finish or release puts a promise at risk and flag the last eligible date before the card locks. Changing or deleting a plan must leave the agreement intact.
4. **Renegotiate before the deadline.** Offer a new date or equivalent opportunity. Let the wrestler weigh the reason, proposed remedy, personality, loyalty and the promoter's history. An injury, cancellation or departing champion makes an extension easier to negotiate. Replacing a headliner for a better gate is harder to justify. Preserve the original terms until both parties agree to a revision. Keep the original deal and any revision in the same record.
5. **Settle from actual events.** Check results, appearances, absences and effective pay terms through the agreed date. A substitution can leave an advertised promise outstanding. Explain why a commitment was kept, broken or excused. Weigh unavoidable setbacks more leniently than deliberate reversals. A release that makes delivery impossible triggers review of the circumstances immediately. The promoter cannot erase an obligation by firing the wrestler.
6. **Remember the promoter's record.** Keeping promises can improve loyalty, cooperation and confidence in later offers. Broken promises can increase resistance, financial demands or interest in leaving. Repeated breaches should erode locker-room trust in the promoter's word while keeping private terms confidential. Apply each outcome once and avoid duplicate penalties from the original ambition, dispute or refusal.

**Difficulty.** Easy gives advance reminders, flags conflicts and suggests remedies. Normal gives deadline reminders and warnings from Stan. Hard keeps the agreement, progress and deadline available with limited advice. Use the same terms and settlement rules on every difficulty.

**Open:** Promise a Saturday main event by October 25. Test fulfilment on the deadline, a substitution, an injury, a cancelled show and a deliberate replacement. Compare an accepted extension with a rejected revision and a counter awaiting agreement. Check release, a protected finish that changes in the ring, a raise at renewal, delegation, Play Ahead and a reload either side of settlement. Verify that each promise resolves once, no private terms reach the press and a pinned plan alone creates no debt.

#### Review 10. Expand wrestler negotiations

**Status:** Accepted. Keep routine transactions quick and allow several rounds of bargaining when the stakes or disagreements warrant them. Implementation is pending. See 109, 114 and I377–I379. Coordinate with Reviews 08, 09 and 11. Track the separate salary overhaul, including lockstep starting pay, in [item 118](BACKLOG.md#118-overhaul-wrestler-pay-and-vary-starting-salaries).

1. **Keep straightforward deals quick.** Preserve grouped raises, renewals, signings and releases. Let the promoter accept reasonable terms immediately. Open a longer exchange for an important renewal, a sought-after free agent, a dissatisfied wrestler or a significant disagreement over money or booking. Keep the other decisions and the player's place in the group.
2. **Trade specific terms.** Offer a weekly guarantee, gate points and contract length alongside a minimum number of appearances, main events, a title opportunity, protection from a particular defeat, scheduled time off or fewer road dates. Specify the dates, counts and conditions. For example, a wrestler asking for $100 a week and 2.5 points might settle for $90 and 2 points with a Saturday main event within eight weeks.
3. **Give each wrestler priorities and limits.** Use drawing power, perceived worth, loyalty, personality, career stage, ambitions and the promoter's record. Consider other employment when the game supports it. A prospect may trade pay for regular work, a veteran may value a lighter road schedule and a wrestler who needs money may insist on the guarantee. Respect existing agreements.
4. **Allow both sides to counter.** A wrestler may accept, explain a sticking point, propose revised terms or walk away. Let the promoter agree, revise or end talks. Repeated low offers can exhaust patience and an insulting offer may end talks immediately. Keep the same response to the same offer in the same circumstances after a reload.
5. **Show the cost before signing.** Compare current terms, the request and the latest offer. Show weekly guarantees, total points and room under the applicable limit, estimated pay at different gates and workloads, dates owed, clashes with other commitments and any championship consequences of a departure. Refresh the group totals after each agreement.
6. **Apply accepted terms once.** Carry pay and effective dates into the roster and payroll. Put agreed time off and appearance obligations on the schedule and register each booking commitment once in Review 09. Use those records for later satisfaction checks. Unaccepted offers create no obligations. If a renewal fails, honour the expiring deal through its existing end date and show when the wrestler leaves.

**Difficulty.** Easy gives clear priorities, estimated chances and suggested offers. Normal gives Stan's assessment, an approximate willingness to compromise and financial projections. Hard shows stated demands, observable behaviour and financial facts with limited advice. Keep private limits hidden.

**Open:** Compare a routine group renewal, a prospect seeking dates, a veteran seeking time off and a star who walks away. Check a revised package against payroll, the points limit and an already promised main event. Test rejection, acceptance, editing another deal, Play Ahead and reloading mid-negotiation. Verify that only the agreed participants are bound and that a promised appearance is recorded and settled once.

#### Review 11. Expand resistance to booking decisions

**Status:** Accepted. Combine Stan's early warnings with immediate objections to contentious bookings and the possibility of a late backstage refusal. Let Stan handle minor disagreements when authorised. Implementation is pending. See 91, 100 and I367. Coordinate with Reviews 08–10, 12 and 13.

1. **Give objections a reason.** Consider the opponent's standing, repeated defeats, the proposed finish, card position, personal animosity, safety concerns, physical condition, title prestige, promises and creative direction. Use actual history and supported booking choices. A wrestler might agree to lose to a newcomer but object to a third clean defeat. State what the wrestler objects to and what remains acceptable.
2. **Vary the response.** A reluctant wrestler may cooperate while expressing concern. A stronger objection can mean a request to reconsider, conditional acceptance, an outright refusal or, rarely, an ultimatum. Let personality, standing, relationships and previous treatment shape the response. Keep routine bookings quick.
3. **Choose the right moment.** Build on existing booking warnings and the backstage refusal check. Let Stan flag foreseeable trouble beside the bout while the player can still edit it. Base his assessment on what he knows about the wrestler and their working relationship. Distinguish his suspicion from a direct objection. Bring serious known conflicts to the promoter before the card locks. Leave room for a surprise backstage when the matter is still unsettled.
4. **Offer a way through.** Let the wrestler suggest an alternative. Show the legal choices, including accepting or negotiating a different finish, offering compensation or a return victory, replacing a participant, dropping the bout, leaning on the wrestler or calling a bluff where permitted. Preview the revised result, cost, risks and effects on the feud, title, stipulation and existing agreements before confirmation. Respect contractual protections and visiting stars' agreed terms. Record explicit new promises under Review 09.
5. **Delegate minor disagreements.** Let Stan resolve routine concerns privately, including during Play Ahead. Summarise the outcome. Reserve significant spending, new promises and changes to important matches for the promoter. Stop for those decisions while there is still time to act.
6. **Remember the outcome.** Carry the response into loyalty, cooperation, relationships, locker-room respect and the risk of future refusals or double-crosses. Repeated payoffs may encourage further demands. Apply each cost and consequence once. Reopening the card or reaching the backstage check must not restart a settled dispute. Reassess only when relevant terms change.

**Difficulty.** Easy gives early warnings, clear reasons and suggested resolutions. Normal uses Stan's assessment and the reasons wrestlers give. Hard offers fewer advance hints and leaves more uncertainty about cooperation. Keep direct demands and binding terms clear on every difficulty.

**Open:** Compare a routine booking, a warning followed by cooperation, an immediate objection settled by a revised finish and an unexpected backstage refusal. Check a protected visitor, a changed feud ending and an agreed return match. Test delegation, Play Ahead, editing an unrelated bout and reloading before and after settlement. Verify that the final card reflects the chosen terms and that no duplicate prompt, payment, promise or penalty occurs.

#### Review 12. Develop relationships between wrestlers

**Status:** Accepted. Start with relationships between individuals. Let larger groups, influential veterans and locker-room divisions emerge through shared experiences over time. Implementation is pending. See 7 and 84. Coordinate with Reviews 07, 11, 13 and 14.

1. **Build on existing relationships.** Reuse each wrestler's affinity toward the other and private memory of cooperation. Allow friendship, professional respect, mentorship, friendly competition, jealousy, resentment, dislike, distrust and grudges to overlap. Feelings can be one-sided. A veteran may respect an opponent's ability while disliking them personally.
2. **Give the opening roster a past.** Establish a few credible ties such as travelling companions, former partners, a mentor and protégé or an unresolved disagreement. Check both biographies, ages, experience and any recorded history. Keep generated ties consistent across reloads. Leave room for newcomers to form relationships in play.
3. **Let conduct change relationships.** Repeated cooperation, protecting an opponent or helping a newcomer can build trust. A double-cross or a pattern of being passed over can strain it. Consider each wrestler's personality and perspective. A booked defeat alone need not create resentment. Keep backstage relationships independent of public feud heat. Close friends can sell a bitter rivalry and two wrestlers can have a private grievance without a public feud.
4. **Let groups emerge gradually.** Repeated support, shared loyalties and a veteran's influence can lead several wrestlers to recommend a signing, defend a colleague or resist a decision together. Let each person react according to what they know and their own ties. A friend can disagree, stay neutral or leave a group. Let alliances weaken and divisions heal. Avoid forcing every roster into factions.
5. **Show what the office knows.** Add a private Backstage Relationships section to each profile. Distinguish direct statements, Stan's assessment and unverified locker-room talk. Give the source and date of significant developments. Surface a brief note when relevant to a booking, signing or release. Keep exact values, undiscovered relationships and private reports out of public coverage.
6. **Connect relationships to decisions.** Use the existing cooperation rules when considering match chemistry, willingness to accept a finish and tag partnerships. Let mentorship affect development and trusted recommendations influence hiring. Consider the effects of negotiations, incidents and departures on connected wrestlers, including interest in following a colleague where supported. Count each consequence once.
7. **Give the promoter ways to respond.** Offer a private meeting, mediation by Stan or a respected veteran, temporary separation, a chance to rebuild trust, monitoring or appropriate discipline. A serious betrayal should take sustained cooperation to repair. Carry unresolved disputes into Review 13.

**Difficulty.** Easy summarises known relationships and suggests responses. Normal uses Stan's assessments and credible reports. Hard relies more on conversations, observations and incidents. Keep the underlying relationships and consequences consistent across difficulties.

**Open:** Test friends working a heated feud, one-sided resentment without a public storyline and a veteran mentoring two wrestlers. Release the veteran and check that each protégé can react differently. Compare mediation with leaving a dispute unresolved. Verify gradual recovery, a group forming and dissolving, stable history across a save and reload, and no leak of private motives to the Courier.

#### Review 13. Expand the consequences of backstage incidents

**Status:** Accepted. Resolve most incidents quickly. Let serious or poorly handled incidents develop over several weeks when circumstances warrant it. Stan can handle routine matters. Implementation is pending. See 7 and 84. Coordinate with Reviews 09, 11 and 12.

1. **Ground incidents in the territory.** Draw on the schedule, fatigue, pay, commitments, personality, relationships and previous conduct. Examples include lateness, a missed date, a dressing-room fight, a disputed payoff, an unsafe match, a creative dispute, a rival promoter's approach or a public breach of kayfabe. Allow occasional 1952 travel problems and personal emergencies. A missed train and a deliberate no-show call for different responses.
2. **Establish what the office knows.** Build on the existing reports, investigations and decisions after a double-cross. Date each account, identify the source and distinguish an allegation from a finding. Let the promoter hear both sides or ask Stan to investigate where appropriate. An uncertain report can justify a precaution without establishing guilt.
3. **Give the promoter relevant choices.** Depending on the evidence, offer a private conversation, help or time off, a warning, mediation, temporary separation, suspension, dismissal or no action. Explain known effects on availability, upcoming bookings, pay and existing promises. Preserve the rules for a broken finish and avoid reopening a settled booking objection as a second disciplinary decision.
4. **Follow the decision through.** Carry the chosen response into subsequent events. After a disputed rough match, separation may leave a rematch to reschedule. Mediation might let both wrestlers agree to work together, with their next outing testing that agreement. Bring the matter back only for new evidence, a due commitment, changed circumstances or a meaningful decision. Close resolved cases and stop reminders. Apply consequences once.
5. **Remember how the promoter treats people.** Let wrestlers who know what happened form individual opinions about fairness, consistency, favouritism, leniency and discipline. Repeated choices can influence loyalty, cooperation, recruiting and locker-room stability. A veteran and a newcomer may read the same decision differently. Use the ties from Review 12 and avoid a second penalty for the same conduct.
6. **Keep a private history.** Link the Office and affected wrestlers' files to one record with date, location, participants, accounts, findings, response, outstanding consequences and eventual resolution. Keep confidential details out of the Courier and public profiles. Public coverage can report a visible change to the bill without revealing the private reason.
7. **Limit interruptions.** Summarise routine matters and Stan's actions in his weekly report. Stop for consequential choices, including during Play Ahead. Keep outstanding decisions available in the Office without repeating the same request each week.

**Difficulty.** Easy explains likely consequences and suggests responses. Normal uses witness accounts, Stan's assessment and identifiable risks. Hard allows incomplete or conflicting reports and offers less guidance. Keep confirmed facts, deadlines and the promoter's own decisions available throughout.

**Open:** Compare mediation and separation after the same incident. Verify different next steps, booking availability and reactions from each wrestler. Test a routine delay, a serious repeat offence, conflicting evidence, a departed participant, delegation, Play Ahead and a reload during an investigation. Check that resolved cases stay closed, earlier decisions persist, consequences apply once and confidential information stays private.

#### Review 14. Make individual wrestler development more visible

**Status:** Accepted. Keep detailed history available on demand. Give Stan a concise monthly report, a fuller annual assessment and occasional observations about a significant breakthrough or decline. Implementation is pending. Build on 106, I380 and the existing scouting and results in the talent file. Coordinate with Reviews 03, 07, 12, 15 and 34.

1. **Add Development to the wrestler's file.** Put the current reading beside the selected baseline and date both. Offer takeover, signing, the start of the year and one, three, six or twelve months ago where records exist. Show Star Power, Ring, Talk, Look, effectiveness as a face or heel, television presence, experience and estimated potential. Use the assessment the office had on each date. Start from the first known reading for a later signing or older save. Mark missing values explicitly and keep a genuine zero.
2. **Trace changes over time.** Offer optional line charts on period office stationery with an equivalent dated table. Include trends in grades, Star Power, average match ratings, local drawing performance and estimated potential. Label the period, source and number of appearances behind an average. Let the player open the bout, promo or show behind a significant point and return to the same date. Label attendance as the crowd for the whole show. Credit a wrestler with headlining a sellout only if they actually worked the main event.
3. **Explain the evidence.** Let Stan describe sustained improvement, a plateau or decline in plain language. Separate recorded results from revised scouting estimates. More observations can change the office's view of a wrestler without a corresponding change in ability. Keep true ceilings and hidden traits private. Connect opponents, experience, promos, television work and mentorship to progress only where the simulation supports the link. Flag any new development mechanics for separate review. A booking suggestion never guarantees improvement.
4. **Recognise milestones.** Share one dated record with Review 07 for a known professional debut, promotion debut, first win, first main event, first title shot and reign, first sellout as a headliner, first four-star bout, best match, biggest crowd headlined, peak Star Power and the 100th, 250th, 500th and 1,000th career matches. Distinguish career firsts from firsts on the promotion's books. Link to the source where available. Count actual appearances, including individual nights on tour, and honour substitutions.
5. **Report what matters.** Give the roster a development report linking each name to the relevant history. Surface fast improvement, rising drawing power, breakthrough performances, stagnation, limited opportunities, decline, nearing an estimated peak and exceeding earlier expectations. Stan's monthly note highlights the most useful changes. His annual review compares the year with its opening assessment and suggests booking opportunities. Reserve unsolicited observations for exceptional changes. Avoid repeat notices for one milestone across the profile, booking introduction and reports.

**Record book direction for Reviews 14, 15 and 34.** Take inspiration from ProFightDB's links between wrestling records. Let players follow a milestone to a match, open the full card, browse the town or date and return through either wrestler's file. Use the player's simulated results and stable links to the same underlying records. Create original PAYOFF wording, artwork, navigation and page layouts in the style of a 1952 territory office. Do not import outside results, text, images, code, branding or page designs. Keep any acknowledgement in the credits factual and avoid implying an affiliation.

**Difficulty.** Easy provides detailed visible numbers, charts and development suggestions. Normal uses letter grades, historical trends and Stan's assessments. Hard emphasises observed performances, historical results and limited scouting comments. Apply the same information limits to graphs, comparisons and linked reports.

**Open:** Compare a new signing, a rising prospect, a declining veteran and an older save with gaps. Check a revised estimate with unchanged performance, a substitution on a sold-out card and a milestone during a five-night tour. Verify links from both wrestlers to the same match, accurate comparisons across year boundaries and consistent monthly, annual and exceptional reports through delegation, Play Ahead and reloading. Keep unknown values distinct from zero and never backfill earlier assessments with today's knowledge.

#### Review 15. Create a visual feud history

**Status:** Accepted. Build the feud archive as the first part of the interconnected Territory Record Book. Extend it progressively through later reviews. Implementation is pending. See 56, I251 and I309. Coordinate with Reviews 07, 14, 16, 19, 22 and 34.

1. **Give every feud a permanent file.** Open it from Feuds or either wrestler's profile. Record the premise, how it began, dates, duration, matches, victories for each wrestler, draws, title contests, average and best ratings, biggest crowd and how it ended. Keep the file after the recent Ended filter expires, after either wrestler leaves or retires and when the pair starts another feud.
2. **Separate one feud from the complete rivalry.** Give each run its own identity under the same pair of wrestlers. Switch between that run and their career head-to-head record, including bouts outside a formal feud. Preserve distinct starts and endings. Taking over a running feud continues the same file.
3. **Tell the story in order.** Date the matches, finishes, promos, announcements, turning points, title changes and unexpected developments. Show what actually happened when a plan changed. Distinguish an announced match from its eventual result. Expand a timeline entry to open its bout, full card, show report or newspaper coverage where available. Keep private backstage information out of the public record.
4. **Chart weekly heat.** Plot recorded estimates of audience interest alongside the timeline, with a dated table for the same information. Mark significant changes and link to the week's events. Show heat once per week even on a five-night tour. Respect difficulty limits and gaps in older saves. Describe audience reactions and causes only where supported by the record.
5. **Make the match ledger searchable.** Include date, event, town, venue, participants, match type, title stakes, winner, finish, duration, rating and show attendance. Support sorting and filtering by those fields. Group a tour into one expandable row. Keep each night's actual participants, result and report accessible and count every bout once regardless of how the rows are displayed.
6. **Review the outcome.** Let Stan look back at peak interest, match quality, the wrestlers' changes in Star Power, championships, timing and whether the ending delivered the advertised payoff. Distinguish a decisive conclusion from a feud dropped, lapsed, faded or interrupted by a departure. Attribute the house and gate to the whole show. Let players browse long, hot, highly rated, frequently contested, championship, large-crowd and unfinished rivalries.
7. **Connect the record books.** Use stable links between wrestlers, opponents, feuds, matches, championships, full cards, venues, towns and dates. Open the same underlying event from either participant. Preserve filters, expanded rows and scroll position on return. Follow Review 14's ProFightDB homage through connected records, original PAYOFF wording and 1952 office ledgers, almanacs and clippings. Use the player's own simulated history throughout.

**Open:** Follow one pairing through two separate feuds and a match between them. Check the totals for each feud and the complete rivalry. Expand a five-night tour with a substitution and verify each town, result and the single weekly heat reading. Follow a match from both files to the same full card, browse earlier shows at the venue and return to the original row. Test a declared and a naturally grown feud, an abandoned ending, an older save with missing data, a retired participant, Play Ahead and a reload well beyond the cooling period.

#### Review 16. Give feuds identifiable stages of development

**Status:** Accepted. Keep the current simulation and payoff eligibility rules. Add Stan's assessment of how each rivalry is developing, informed by recent events and audience demand. Implementation is pending. See 56 and I309. Coordinate with Reviews 15, 17, 19, 23 and 28.

1. **Separate timing from judgment.** Keep the current number of completed weeks, availability, eligibility and next possible payoff date visible. Show Stan's assessment alongside them. A feud may qualify for a payoff while still gaining interest. A hot rivalry may still need more weeks before a formal payoff is available. Let the promoter continue, change direction, settle where eligible or drop a feud early.
2. **Describe the current stage.** Use emerging, establishing, building, heating up, approaching its peak, ready for the payoff, losing momentum and stale as useful descriptions. Allow changes in either direction and skipped stages. Mark an interruption as on hold when appropriate. Record whether a feud concluded or was abandoned and preserve the actual reason it ended. Recognise an organically growing pairing without declaring a formal feud on the player's behalf.
3. **Explain the evidence.** Distinguish current heat from its recent direction, freshness, progress on the original premise and eligibility. Use recorded encounters, finishes, promos, audience reactions, title stakes, prior meetings and earlier settlements where supported. A sudden surge between two established draws and a gradual build between newcomers can follow different paths. Avoid inferring a cause from attendance alone. Give the assessment no independent effect on heat, ratings, demand or availability.
4. **Show Stan's reasoning on request.** Give one brief observation, the events behind it and a legal next step where the difficulty permits. For example, two rivals may still draw well but another identical disqualification could disappoint a town that has already seen it twice. Identify the town, explain the local evidence and keep that warning separate from the territory-wide assessment. Let Stan's knowledge and ability limit his judgment.
5. **Preserve the history.** Mark significant changes on the Review 15 timeline with the date, the assessment made then and the supporting match or report. Keep one heat reading per week across a tour. Do not rewrite earlier judgments with later results or fill gaps in an older save with invented reactions.

**Difficulty.** Easy explains stages, numerical trends and suggested actions. Normal shows descriptive stages, visible trends and Stan's assessment. Hard relies on observed results and audience reactions with limited, fallible advice. Keep confirmed rules and dates clear on every difficulty.

**Separate balance review.** Revisit the four completed weeks required for a formal payoff and the current staleness threshold after ten built weeks. Test how a well-booked rivalry might sustain interest over six months or a year alongside shorter feuds. Preserve both thresholds for this work. No new limits or bonuses have been agreed.

**Open:** Compare two eligible feuds at the same heat, one gaining interest after a new development and one losing it after repeated finishes. Test an early surge, a stalled premise, recovery, a local warning, an unavailable wrestler, a dropped feud and a completed payoff. Check the four-week and ten-week boundaries, all difficulties and a reload. Confirm that the assessment leaves the underlying simulation, available dates and outcomes unchanged.

#### Review 17. Expand long-term booking plans

**Status:** Accepted. Offer an optional, flexible Booking Calendar. Let the promoter set broad objectives, reserve individual bookings, script a rivalry or lay out entire future cards. Stan fills the gaps within the promoter's instructions. On 21 December 2026 the owner approved the proposed screens and all five wording calls in the [copy deck](superpowers/specs/2026-12-21-review-17-copy.md#choices-for-the-owner). Implementation is pending. See 59, I251, I297 and I299. Coordinate with Reviews 09, 15, 16 and 18.

1. **Use the actual calendar.** Extend the calendar, pinned plans and feud scripts with weekly, monthly, quarterly and annual views and filters for a wrestler, feud or championship. Show real dates, towns, venues, road loops, major events, visiting dates and commitments. Make clear when a change affects several nights on the same loop. Use the style of a 1952 office desk calendar with pencilled entries and circled dates.
2. **Plan at any level of detail.** Let the promoter aim to establish a challenger by December, schedule an interview in November or specify both wrestlers, the title, position, winner and finish of the December main event. Support matches, promos, challenges, stipulations, title defences and changes, turning points, feud conclusions, debuts, returns and rest. Add turns and tag team developments as their mechanics become available. Leave unscheduled details to Stan or the player.
3. **Reserve part or all of a card.** Let the player hold a main event or a title bout while leaving other positions open. An idea is a note. A tentative entry is a preference Stan may adjust. He should preserve a firm booking whenever possible and flag any change. A locked booking requires the promoter's permission to alter. Keep these priorities separate from a private promise or a public announcement. Editing a plan cannot silently change either commitment.
4. **Check feasibility as plans change.** Identify the affected date, wrestlers, booking and objective. Check double bookings, injuries, suspensions, absences, contract expiry, departures, visitor terms, title eligibility, promises, financial commitments, repeated finishes, projected staleness, an early payoff and too few weeks to build a feud. Distinguish confirmed restrictions from risks. Recheck affected plans as the week advances. Review 18 covers alternative bookings.
5. **Revise only what the player chooses.** Allow a single edit or move, replanning the next four weeks, rebuilding the lead-up while keeping the conclusion, asking Stan to revise the whole storyline or abandoning it. Preview affected dates and remaining conflicts before applying changes. Preserve locked bookings, manual edits outside the chosen scope and completed results. Provide undo for planning edits.
6. **Compare intentions with results.** Retain the original plan, approved revisions and what actually happened. Link played bouts to the Territory Record Book in Review 15. If a refusal changes a planned title victory into a disqualification, show what happened to the belt and the rivalry. Keep unplayed plans and backstage reasons private.
7. **Keep planning optional.** Support weekly manual booking, partial delegation and Play Ahead without requiring a calendar entry. When an injury makes a locked match impossible, keep the intended match visible and return the decision to the promoter. Never silently replace it or run an illegal card.

**Difficulty.** Easy gives detailed forecasts, warnings and suggested schedules. Normal offers estimates, calendar warnings and Stan's recommendations. Hard shows confirmed commitments and known restrictions with limited advice. Keep the player's controls and authority the same on every difficulty.

**Open:** Reserve Logan vs. Keller for the December 20 Lamplight Classic main event. Move an October encounter, preserve a November interview and let Stan fill the open slots. Verify the December booking, unrelated manual edits and promise terms survive. Check an injury, an expiring deal, a changed champion, a locked conflict, preview and undo, a save and reload, delegation and Play Ahead. Compare the plan with the actual finish and confirm that week-by-week play still works without a plan.

#### Review 18. Make booking conflicts into creative opportunities

**Status:** Accepted. Let Stan offer several legal alternatives with distinct consequences. The promoter can preview a change, ask for a revised plan, edit manually, restore the draft or proceed where permitted. Routine conflicts may be delegated. Implementation is pending. Build on 105, I299 and I373. Coordinate with Reviews 09, 11, 16, 17 and 19.

1. **Explain the conflict before the booking locks.** Name the wrestlers, the proposed decision and the date and outcome at risk. Link the affected bout, feud, promise and calendar entry where relevant. Distinguish information, creative advice, a threatened plan, a commitment at risk and an invalid booking. Only a genuinely invalid booking blocks play until corrected. Keep intentional, legal departures from a plan available to the promoter.
2. **Offer useful alternatives.** Check each option against the actual card, roster, calendar, title rules, contracts, availability, finances and remaining time. Consider another finish, a draw, a substitute, a postponement or a different path to the intended payoff. Keep the existing quick fixes when they work. If a challenger is injured, consider promoting an available contender, revisiting a rivalry with renewed demand or bringing in an affordable visitor. Suggest a tournament only when supported. Explain when no legal alternative preserves the original goal.
3. **Compare before applying.** Preview the original and proposed winner, finish, champion, feud status, affected dates, costs, obligations and likely audience response. Separate definite rule effects from Stan's estimates. For example, if Logan is due to take Keller's title at the December 20 Classic, preview what winning it on October 25 would change. Where permitted, compare a draw or a Logan win by disqualification that leaves Keller champion. Check the feud ending separately from the belt and identify any risk that remains.
4. **Give Stan a point of view.** Use his booking philosophy, ability, experience and knowledge of the territory to explain his preferred option. A conservative booker might protect an established draw. Another might give a prospect an unexpected opportunity. Let the player compare different strategies, request a revision within a chosen scope or supply a solution of their own.
5. **Protect the player's work.** Apply only the selected changes. Preserve unrelated edits and locked bookings. Require approval to alter a lock or significant commitment and use Review 09 for renegotiation. Refresh all affected checks, show new or unresolved conflicts and allow undo before the show runs. Preserve the promoter's original intention and approved revisions in the private history from Review 17. Record actual results separately.
6. **Keep routine decisions quick.** Group related warnings and let Stan handle routine matters within his delegated authority. Pause Play Ahead when the promoter must approve a change. Avoid repeatedly asking about the same accepted risk unless relevant terms change.

**Difficulty.** Easy compares the alternatives with detailed forecasts and a recommendation. Normal gives Stan's preference, other options and estimated consequences. Hard shows known conflicts, restrictions and available choices with limited strategic advice. Keep confirmation and undo available throughout.

**Open:** Reproduce a legal October title finish that jeopardises the December plan. Preview each alternative without changing the draft. Apply one, undo it and try proceeding with the original booking. Check that retaining the title alone cannot silently settle the feud or guarantee the December match. Test a genuine rules violation, an injured challenger, two protected opponents, a locked main event, a change that creates another conflict, delegation and a reload. Preserve unrelated bookings and verify each remaining warning against the revised card.

#### Review 19. Explain when repeated booking hurts interest

**Status:** Accepted. Improve the accuracy and visibility of existing repetition rules first. Show the history behind a warning, recognise worthwhile rematches and offer creative alternatives. Implementation is pending. See 11, 115, I252, I261 and I375. Coordinate with Reviews 15, 16, 18, 23 and 28.

1. **Show the pair's history at selection.** Give the last meeting, recent dates and results, wins and draws over a stated period, repeated finishes and the direction of the rivalry. Link to the complete head-to-head record in the Territory Record Book. Update the guidance as the player chooses the card position, winner, finish and stipulation. A familiar pairing alone is no reason to warn.
2. **Identify the towns affected.** For each town on the proposed card, show what its audience last saw, the number of successive visits with that result and whether the proposed booking repeats it. Summarise the strongest warning and let the player expand the full circuit. Use the save's actual rules. The current town memory covers featured bouts in the main event or semi-main within eight weeks. An undercard result does not add to that streak.
3. **Correct the finish advice.** The town remembers the winner and the kind of victory. If Keller won dirty in Millbrook, giving Keller a disqualification win there counts as another escape. Show that before confirmation. A different winner or a switch between a clean win and an escape starts a new pattern. A draw, no contest or relevant interview between the pair in that town can clear the old one. A booked blowoff clears the pair's town memory. Preview only legal options and recalculate the affected towns after an edit.
4. **Explain what each effect costs.** Separate local repetitions that cool the feud from a clean feud conclusion that temporarily reduces the pairing's drawing appeal across the territory. Keep both separate from a storyline losing momentum. When the settlement rules apply, show when the reduction expires and how a turn or a change of champion involving the pair can reopen the issue. Under the current defaults, the drawing penalty starts at 50% the following week and disappears 26 weeks after the clean blowoff. Read the active rules before quoting figures. Convert any projected heat loss to the scale shown to the player and keep the internal exponent private.
5. **Recognise a return worth booking.** Use evidence such as an unresolved draw, a disputed decision, rising interest or new title stakes. Let Stan explain why another meeting could work and where. Offer options such as a decisive finish, a relevant interview, another opponent, time apart or settling the feud. Say which changes actually clear a warning and which are creative suggestions. Do not promise demand or infer it from attendance alone.
6. **Preserve the promoter's choices.** Keep Hide matchups with warnings and Show all, including recovery when every choice is hidden. Keep legal rematches selectable. Offer filters for fresh pairings, previous opponents, credible return matches, recently settled pairs, local repetition and pairings with no known repetition cost. Keep the chosen wrestler, search and unrelated bookings intact.

**Difficulty.** Easy includes detailed local history, supported numerical effects, recovery dates and alternatives. Normal uses results, descriptive warnings and Stan's assessment. Hard keeps the historical record, observed reactions and limited qualitative advice. Avoid revealing hidden values on any difficulty.

**Separate balance review.** Examine individual overexposure, repeated headliners, predictable winners, recurring formats and regional or era differences in tolerance. Check existing stipulation and town rules first. Preserve the viability of successful return matches on a 1952 circuit. No new penalties or tuning changes are approved in this review.

**Open:** Compare a disputed finish with a clean feud conclusion, then book the same pair in two towns with different histories. Test dirty-to-DQ with the same winner, a new winner, an interview in only one town, a move to the undercard and expiry at the town and settlement boundaries. Verify a turn and a qualifying title change. Check the planner, bout editor and results agree, Show all restores filtered choices and an older save without the relevant rules gets no spurious warning.

#### Review 20. Expand match psychology options

**Status:** Accepted. Keep basic booking unchanged. Offer optional match objectives and broad instructions for the four existing phases. Stan fills in anything the promoter leaves open. Implementation is pending. See 14, 79, 91, 100, D165 and D207. Coordinate with Reviews 11, 14, 18 and 21. Defer beat-by-beat scripting to [item 119](BACKLOG.md#119-script-the-beats-of-an-individual-match).

1. **Choose what the bout should accomplish.** Add an optional Match Instructions section. Allow one primary objective, one compatible secondary objective and a named wrestler where relevant. Offer putting someone over, keeping the loser credible, establishing dominance, building sympathy or heel heat, encouraging a return, settling a feud, showcasing ability, introducing a newcomer, protecting an attraction or giving a prospect experience. Preserve quick winner and finish selection, accepting Stan's full recommendation and delegating the details of a chosen objective.
2. **Separate the objective from the result.** Keller can beat Logan cleanly in twelve minutes either by dominating or by narrowly overcoming a credible challenger. Record the intended story separately from the winner, finish and time. Changing an instruction must never silently rewrite a locked result, a title condition or a promise.
3. **Let the promoter expand individual phases.** For the opening, offer an even exchange, an aggressive start or a surprise advantage. For control, allow sustained pressure or a competitive struggle. For the comeback, allow a brief rally, repeated attempts or a strong recovery. For the finish, indicate a decisive victory, narrow escape, reversal or controversy consistent with the official result. Leave any phase to Stan. Keep instructions broad and avoid requiring individual moves.
4. **Ground execution in the simulation.** Start with Stan's existing judgments about putting someone over, building a feud and settling it. Map objectives to actual finish, duration, falls, stamina, cooperation and Star Power rules. A straight-falls win can establish dominance at a cost to the match rating. A time-limit draw needs enough time and cannot settle the feud. Introduce additional effects progressively with separate balance tests. Give no automatic bonus for filling in instructions.
5. **Allow imperfect execution.** Use relevant ability, storytelling, experience, role suitability, condition, personality, trust and cooperation where supported. Let Stan flag conflicting requests before confirmation, explain the tradeoff and offer a legal alternative under Review 18. A six-minute sweep gives the newcomer little chance to look competitive. Suggest a closer score or more time where possible. Keep a questionable creative choice available when legal.
6. **Review what happened.** Compare the requested objective, planned finish, actual result and observed response in the post-show report. Let Stan explain what worked, what failed and what remains uncertain. Assess creative success separately from the match rating. Ground claims about a comeback, crowd sympathy or rematch prospects in recorded evidence. Account for refusals, substitutions and broken finishes. Keep private instructions out of public reports.

**Difficulty.** Easy recommends objectives and explains compatibility and likely effects. Normal gives Stan's judgment, warnings and qualitative expectations. Hard keeps instructions and known restrictions available with limited predictions.

**Open:** Compare the same pairing, winner, finish and duration with different objectives. Test conflicting instructions, a compatible secondary objective, a delegated phase, a changed finish, a substitute and a reload. Verify that leaving instructions blank preserves normal booking and simulation results. Check each new effect separately for balance and ensure that the report reflects the actual performance even when it departs from the plan.

#### Review 21. Offer occasional decisions during a show

**Status:** Accepted. Offer optional interactive show management, beginning with major Saturday events. Consider the touring schedule later. Implementation is pending. See 83, 84, 100 and I367. Coordinate with Reviews 13, 15, 17, 18, 20 and 22. Beat-by-beat scripting remains deferred under 119.

1. **Choose how to run the night.** Let players set a default and override it for a particular event. Simulate goes straight to results. Watch plays the existing presentation without additional decisions. Run the Show lets the promoter intervene voluntarily between bouts and respond to significant developments. Preserve the current pace of routine weeks, automatic booking and Play Ahead.
2. **Pause while a choice can still matter.** Today's Saturday presentation plays back settled results. Extend the simulation's existing decision and answer system so an interactive show can stop before the affected bout is resolved. Reveal only what the promoter knows at that moment. Keep completed bouts, incurred costs and recorded attendance fixed. Handle an injury reported after a bout through its consequences for later bookings.
3. **Offer realistic decisions.** Start with events the engine can establish, such as a wrestler sidelined earlier in the week. Show eligible replacements, the consequences of a substitution and Stan's recommendation. Introduce late arrivals, unexpected crowd support, a disappointing opening, overruns, equipment failures, curfews and other incidents as the simulation supports them. A recorded crowd response might justify a later interview or challenge. A sound cue alone cannot establish that reaction.
4. **Edit the remaining card.** Allow legal changes to order, duration, participants, winners, finishes, match instructions, interviews and announcements before each affected segment begins. Preview the effects on time, finances, advertised attractions, title eligibility, contracts, promises and locked bookings. If 53 minutes remain on the bill with only 43 available, let the promoter trim upcoming bouts, cut an optional interview or accept Stan's revision. Offer paid overtime only where the venue permits it.
5. **Keep interruptions proportionate.** Stan handles routine matters. Advisory updates leave the show running. For a significant development, offer intervention, Stan's recommendation or delegation. Pause for critical decisions that require the promoter's authority. A quiet show may need no interruption. Let the player hand the rest of the evening to Stan within his authority. Respect existing Play Ahead stop settings without introducing mandatory interactive pauses.
6. **Preserve a private record.** Keep the original booking, what changed, Stan's advice, the promoter's answer and the actual outcome with any financial or creative consequences. Link the played event to the Territory Record Book. Limit public reports to information spectators or the press could know.
7. **Resume safely.** Save each pending decision and its answer against the correct event and bout. Restore the same situation on reload. Keep earlier outcomes fixed and apply each payment, injury, title change and other consequence once. Accepting the same decision as Stan under identical conditions should produce the same outcome as delegation.

**Difficulty.** Easy explains the alternatives and likely consequences in detail. Normal gives Stan's recommendation and identifiable risks. Hard shows observed circumstances and known restrictions with less predictive help. Keep legal choices and delegation available at every difficulty.

**Open:** Compare Simulate, Watch and Run the Show on the same starting state with equivalent decisions. Test a quiet night, an injured headliner, a replacement who cannot inherit the original feud payoff, a time shortage and an attempt to alter a completed bout. Save immediately before and after a decision, reload and delegate the rest. Verify that no future result leaks, no choice or transaction repeats and automatic weeks remain uninterrupted by optional show decisions.

#### Review 22. Give major feud conclusions a stronger presentation

**Status:** Accepted. Scale the presentation to the rivalry's importance, make it skippable and preserve every ending in the Territory Record Book. Implementation is pending. See 100 and I367. Coordinate with Reviews 15, 16, 20, 21 and 31.

1. **Choose the treatment before the bell.** Give a minor feud a brief results summary. For an established rivalry, add a short retrospective and Stan's assessment. Give a major feud the full retrospective, an enhanced finish and an aftermath. Expand the retrospective for a historic rivalry and feature it prominently in the record book. Use the heat, longevity, championship stakes, audience interest and booking history known going in. A disappointing finish still deserves the coverage the rivalry earned. Keep the treatment independent of eligibility, match ratings and campaign scoring.
2. **Recall what is at stake.** Before a planned conclusion, use dated Courier clippings, photographs or handbills in the style of 1952 to recall how the feud began, a key encounter, an outstanding grievance and tonight's stakes. Draw on the saved history of this particular feud, including disputed decisions, betrayals, injuries and title changes where relevant. Avoid spoilers. Recheck the participants and stakes after any change to the card. A substitute cannot inherit the original pair's payoff.
3. **Let the finish breathe.** Build on the existing Saturday presentation. Give the deciding sequence, referee's ruling, recorded crowd response and any title change enough time to register before the next bout. Use only events the simulation established. A sound cue or star rating alone cannot establish how the crowd reacted. Omit missing details and provide a readable version with motion off.
4. **Explain what the result settled.** Show the official winner and finish, title outcome, feud status, success of the advertised premise or private objective where known, official match rating and applicable campaign result separately. Logan might win by disqualification while Keller keeps the belt. Use the recorded feud outcome to say whether that settled their grievance. Identify the exact bout that counted toward the campaign, even when another bout headlined, changed a title or earned more stars.
5. **Give Stan a private assessment.** Have him explain what each wrestler gained or lost, whether the loser retained credibility, whether the audience got the promised payoff, whether a return could draw and where each wrestler could go next. Ground his opinions in what he could know at that difficulty. Distinguish observations from judgment. Keep booking instructions and backstage details out of public coverage.
6. **Keep the ending with the rivalry.** Extend Review 15's permanent file with the retrospective and aftermath. Link the dates, participants, meetings, turning points, championships, highest-rated encounter, decisive match and reason for closure to the original records. Record a feud that faded, was dropped or was interrupted by an injury or departure with its actual history. Leave the decisive match blank if none took place.
7. **Respect the player's pace.** Simulate gives an expandable written account. Watch and Run the Show include the appropriate presentation automatically and allow the player to skip it. Play Ahead saves it for later without stopping. Opening, skipping or replaying the account must leave results, simulation state and pending decisions unchanged.

**Open:** Compare all four levels, including a major feud with a poor finish. Test a disqualification with the champion retaining, a late substitution, a feud ending without a match and two conclusions on one card. Check the bout and feud links against Review 31's case where the higher-rated match did not settle the feud. Verify no spoilers, invented history or duplicate consequences across all viewing modes, skipping, motion off, older saves and reloading.

#### Review 23. Give each town a stronger individual identity

**Status:** Accepted. Give each stop a distinctive starting character, let the promoter discover the audience and allow it to change gradually over a career. A first release has shipped (2026-12-23, Version 285, I418): [the design](superpowers/specs/2026-12-23-town-tastes-design.md) and [the numbers](TOWN-TASTES-REPORT.md) (123, step 6). The owner chose tastes that are different in every world, in place of the fixed ones in point 2. See 8, 16, 41, 72, 101, 111, D237 and I371. Coordinate with Reviews 00, 15, 19, 24–29 and 34.

**Millbrook coordination.** Check current branches and open work before editing. The [Progress over time design, section 4](https://github.com/jtsmith509/payoff/blob/2e9d03187e759923a02ad68d2180c89af1de3b9f/docs/superpowers/specs/2026-12-14-progress-design.md#4-the-town-card-town-and-hall) proposes adding crowd history, popularity, reputation, feud memories and a four-show trend to the existing venue card in its third release. Share that card and its records. The design's Elks Hall and 2,400 seats are illustrative. The standard circuit uses **Millbrook Armory, 2,500 seats**. Read capacity from the saved town and the Three Saturdays attendance goal separately from the scenario's rules. Keep the existing Armory illustration, [approved visual reference](art/README.md#millbrook-armory) and the Circuit work under 111 coordinated. Reuse work already delivered and check for concurrent changes before starting new art or screens.

1. **Extend the existing booking sheet.** Open the same town and hall from the Circuit, booking and historical records. Keep the next date, capacity, rent, attendance and financial history easy to find. Add a short 1952 promoter's account of local industries, spending power, competing attractions, newspapers and radio, wrestling traditions, regular night and venue character. Link memorable rivalries, local favourites and important houses to the Territory Record Book. Distinguish local colour from established gameplay effects.
2. **Give the original five stops different starting tastes.** Port Quinlan's Memorial Hall is the metropolitan showcase for big names, championships and heated rivalries. Millbrook Armory's regulars value technical wrestling, competition and decisive results. Fairview Sports Arena favours personalities, spectacle and visiting attractions. Cedar Falls Legion Hall favours physical wrestling and personal grudges. Lone Pine Grange Hall rewards familiar faces, local favourites and enduring heroes. Treat these as tendencies to develop and test. Leave room for other approaches to succeed.
3. **Model preferences in stages.** Start with the existing crowd rules and local history. Where those rules apply, Millbrook's 1.5× and Port Quinlan's 0.7× scale the finish cost to local buzz alone. The other three start at the ordinary rate. Coordinate technical ability, physical wrestling, showmanship, title prestige, familiarity, novelty, finish tolerance and price sensitivity with 8 and 16. Test moderate effects individually. Avoid counting the same finish, repeated result or attraction twice. Keep ticket sales distinct from reactions after the bell.
4. **Bring local evidence into booking.** Add an expandable Around the Circuit section when choosing a match, finish or attraction. Show the stops actually playing that card and have Stan flag the most important difference, the evidence and a legal alternative. For example, Millbrook takes a disqualification harder than Port Quinlan. If Keller already escaped Logan in a featured bout there, also explain the repeat risk. Respect the shared road card and separate Saturday date. Link back to the relevant local report without losing the draft.
5. **Let audiences develop.** Over months and years, let sustained booking, outstanding matches, local heroes, championship traditions and broken promises shape preferences and confidence. Allow changing economic conditions and generations of fans to matter over longer careers. Keep the original character recognisable. Distinguish lasting changes from one week's buzz. Retain dated evidence so later judgments cannot rewrite earlier reports.
6. **Give the stops a visual history.** Use Millbrook as the first example under 101 and 111. Coordinate street scenes, interiors, seasonal details, local advertising and voices with that work. Build tickets, handbills, clippings, photographs and gate tallies from events that took place in the save. Keep approved reference paintings separate from production assets.
7. **Support generated territories.** Pair compatible industries, buildings, audiences and local details using the saved territory. A small mill town can have a devoted following and a prosperous city can struggle to fill a hall. Keep names, capacities, art, traditions and mechanical traits consistent. Avoid assigning Millbrook's identity to a different town because it occupies the same route position.

**Difficulty.** Easy gives numerical preferences, economic detail and practical advice. Normal reveals letter grades and Stan's assessments through experience. Preserve the existing four completed visits for the crowd reading. A cancelled date does not count. Hard relies on observed results and limited, fallible advice. Keep recorded facts and confirmed rules legible at every level.

**Delivery order.** Extend the shared profiles with existing data first. Then introduce and balance additional preferences and economic conditions, integrate them into booking advice and finally enable long-term evolution. Preserve older saves under their applicable rules.

**Open:** Compare a clean finish and a disqualification in Millbrook and Port Quinlan, with and without repeat history. Verify that the town sheet, booking advice and I371 report agree. Check a fourth completed visit after a cancellation, all difficulties, a generated second stop, older saves and a long career after reload. Recheck the Three Saturdays visitor route, pricing, eligibility, target and verdict for each supported rule set. Verify the Armory, records and trend appear once and that no new modifier silently rebalances the scenario.

#### Review 24. Explain why the same card drew differently in five towns

**Status:** Accepted. Extend Circuit Returns with a weekly Circuit Report, explanations of the draw, local reactions, historical trends and practical advice from Stan. Implementation is pending. Start with reporting only. Preserve attendance, booking rules, campaign scoring and financial balance. See 111, I207, I208, I288, I370 and I371. Coordinate with Reviews 23, 25–29.

1. **Compare the same tour.** Open the report from weekly results and the Books. Group the nights that actually played the same touring card that week. Keep Saturdays and other special events separate. Identify changes of bill, missing stops and cancellations. Never fill a gap with a town's latest visit from a different week. Keep the existing Circuit Returns history available.
2. **Show the business at a glance.** Give each stop its town, venue, paid attendance, capacity, percentage full, original forecast where available, change from the previous comparable visit, price charged, gross gate, net on the night and local interest trend. Date the comparison and flag price or venue changes. Open the original night report and settlement from the row. Reconcile the figures with the Books and keep weekly overhead separate. A sold-out hall establishes a lower bound on demand.
3. **Explain the principal differences.** Expand a row to see the strongest supported reasons for that house. Consider population, local popularity, reputation, interest going in, advertised attractions, feud appeal, price, promotion, prior appearances, an earlier closing interview and the seating limit. Distinguish what helped sell the whole tour from what differed between towns. Use local preferences, individual drawing power and audience memories as Reviews 23, 27 and 28 establish their effects. Never credit one wrestler with the entire gate.
4. **Separate ticket sales from the response after the bell.** Put advance publicity, advertised promises and the factors affecting the draw under At the box office. Put the actual performances, finishes, promises kept or broken, response to the feud and recorded change in interest under After the final bell. A sellout can leave a crowd disappointed. A poor house can see a fine show and leave interest rising. A finish that night cannot explain tickets already sold. Use I371's local result and avoid treating a rise in buzz as a guaranteed return crowd.
5. **Keep the evidence with the report.** Save the relevant facts and original forecast with the correct week, town and show when the week runs. Preserve them through saving, archiving and reopening. Never rerun the draw, use today's standings to explain an old report or infer a precise loss from a coincidence. Mark gaps in earlier saves. Leave room for ordinary variation and let Stan say when the evidence is inconclusive.
6. **Recognise patterns over time.** Reuse the town history and four-show direction planned under Review 23 and Progress over time. Flag meaningful growth, decline, recovery, repeated sellouts, local attractions, fatigue and recurring losses despite respectable houses. Compare like dates and distinguish a single disappointing night from a developing problem. Update or retire observations when the evidence changes.
7. **Give Stan a short weekly assessment.** Lead with the most useful finding, link to the supporting nights and suggest a feasible response. For a declining Millbrook, consider a decisive result, fresh challenger, rested pairing, title defence, price review or special attraction. Respect contracts, availability, finances, commitments, the shared road card and Saturday's separate booking. Link to the appropriate booking or financial control without changing the player's draft. Avoid repeating unchanged advice. Distinguish Stan's fallible judgment from the ledger.

**Difficulty.** Easy gives numerical estimates, detailed comparisons and suggested corrections. Normal gives the principal factors, forecast ranges, trends and Stan's assessment. Hard preserves actual attendance and financial records with limited observations. Respect existing limits on forecasts, scouting and when local reactions become known, including on linked screens.

**Open:** Compare a Port Quinlan sellout and a weak Lone Pine house on the same tour. Check a good gate followed by declining interest, a small crowd with rising interest, a profitable night and a loss despite high occupancy. Test a changed bill, cancelled date, separate Saturday, a first visit, a forecast with only a lower bound and a shortfall with no clear explanation. Verify the figures against each settlement, all difficulties, older saves, reload and Play Ahead. Confirm identical attendance, cash and outcomes with the report opened or skipped.

#### Review 25. Explain the full consequences of ticket prices

**Status:** Accepted. Expand the Office's pricing worksheet, town comparisons, break-even figures, historical records and advice. Implementation is pending. Preserve the current pricing model and economic balance. See I259, I286, I289, I292 and I379. Coordinate with Reviews 06, 23, 24, 26 and 29 and the compensation review under 118.

1. **Compare the current and proposed prices.** Put both prices and the difference side by side. Recalculate as the player steps through admission prices without committing a choice, changing the simulation or using a future result. Compare the same scheduled shows, card assumptions and available information at both prices. Keep last week's actual business separate. Show projected paid attendance, gate, concessions, wrestler payoffs, other direct expenses and net from shows at the permitted precision.
2. **Offer a price worksheet.** Let the player compare several legal prices at once and expand each to see the projected result by town. Show the tradeoffs between filling seats, taking the largest gate and keeping the most cash. Explain when one town's gain is outweighed by losses elsewhere. Keep the existing controls for setting prices. Review 26 will decide whether to allow local exceptions.
3. **Explain how the money works.** Follow the settlement calculation from paid attendance to gate and concessions, then subtract wrestler payoffs, rent, travel, production and any applicable visiting attraction's guarantee, gate share or agreed fee. Use the career's own contract and hall rules, including direct gate points or the older payoff pool. Use known terms when the card is available. Label estimates and assumptions when the card or payroll is unsettled. Keep weekly guarantees, salaries, overhead and event commitments separate and deduct them once in the weekly reconciliation. Preserve the distinction between covering rent, net from shows and the week's overall cash result.
4. **Give three break-even figures.** Show how many paid admissions cover the hall alone, the complete night's direct expenses and the combined week's commitments. Include concession income and expenses that vary with the gate where applicable. For a mixed-price week, state the assumed distribution of sales across shows or give the remaining cash requirement. Respect each building's capacity. Flag an unattainable target even at a full house. Distinguish these figures from special event and campaign targets.
5. **Keep the business and booking advice distinct.** Have the Office explain a higher gate that could leave less cash after concessions and payoffs. Let Stan explain when a larger crowd might help establish a wrestler or build interest, where the simulation supports it. Offer the reasons and uncertainty behind each view. Leave the decision with the promoter unless delegated.
6. **Retain the admission history.** In the Books and town profiles, record dates, prices charged, changes, attendance, capacity, sellouts, gate, concessions, costs, net and the original forecast where available. Link to the Circuit Report and each night's settlement. Compare like visits over time. Flag changes of venue, show type, advertised attractions or local popularity that complicate a comparison. Never explain an old forecast using later knowledge.
7. **Respect existing price choices.** Keep the standard road price and the separate Saturday controls. Honour Office pricing, a price set by the promoter and Saturday following the road. An independent Saturday change leaves the loop untouched. A linked Saturday updates with the road. Preserve special event targets, Play Ahead, delegated decisions and older careers with a single price. Forecast only the scheduled nights and count each once.

**Difficulty.** Easy offers detailed numerical comparisons, estimates and Office recommendations. Normal gives ranges, comparative trends, significant risks and professional advice. Hard keeps the historical ledger, known terms, costs and calculable break-even requirements without predicted attendance or profit. Respect the owner's financial management ability and the amount of relevant history. Identify partial coverage, missing records and uncertainty above a sold-out house. Avoid suggesting an exact optimal price.

**Open:** Compare the recorded five-night opening tour at $2.00, $2.25 and $2.50. The move from $2.25 to $2.50 drew 636 fewer customers, added $72 in gate, lost $159 in concessions and added $35.05 in payoffs. Net from shows fell $122.05 despite a $45.62 gain in Port Quinlan. Reconcile the individual nights and weekly costs to the cent. Use this as a historical example. Test forecasts separately from actual outcomes, including incomplete history, repeated sellouts, an impossible break-even, a visiting star, older pay rules, linked and independent Saturday prices, all difficulties and reload. Confirm that previewing or discarding prices leaves the original booking and outcome intact.

#### Review 26. Investigate individual town ticket prices

**Status:** Accepted. Keep standard road admission and allow optional town prices, individual Office delegation and independent Saturday pricing. Develop local price sensitivity in a later stage. Implementation is pending. See 56, D199, I289 and I292. Coordinate with Reviews 23, 24 and 25.

1. **Keep one road price as the default.** Add an expandable Admission by Town section to the Office. A promoter who leaves it closed can continue to set one road price with the existing behaviour, forecasts and outcomes. Show each town's effective regular admission and who controls it. Allow a single action to restore standard road admission everywhere without changing Saturday's arrangement.
2. **Allow three choices at each stop.** Standard follows the road price. Promoter's price holds the specific amount the player chose, even when it happens to equal the current road price. Office managed delegates that town alone. Support any combination, including full delegation. Use the existing 25-cent steps and 50-cent floor. Keep choices between visits and attach them to the saved town so moving a show or changing the route cannot transfer a price to the wrong place.
3. **Price Saturday separately.** Let Saturday follow the standard road price, follow the host town's regular price, use the Office recommendation or charge a specific special-event price. Show the amount and its source before approval. A moved Saturday follows its actual host where applicable. Preserve the meaning of older Same as the road choices. An independent Saturday price leaves regular admissions alone. Respect older careers with a single weekly price.
4. **Honour the advertised price.** Keep regular admission stable between decisions. Warn before a substantial increase and identify the first date it can affect. Honour the price already advertised for a show. Make the bill, posters, tickets, handbills, booking confirmation and settlement agree. Retain each night's actual amount in the Books, town history and Circuit Report. Defer any new penalty for changing prices until the basic feature has been tested.
5. **Show the tradeoff before approval.** Use Review 25's worksheet to compare the existing arrangement, the draft and a uniform road price by stop and across the circuit. Include attendance, gate, concessions, wrestler payoffs, expenses and net where permitted. Count a Saturday and its host's road appearances only when scheduled. Reconcile the figures to Review 24 after the tour. Preserve the same prices through delegation, Play Ahead, saves, imports and replays.
6. **Give the Office responsibility for admission.** Review delegated regular prices monthly using each town's comparable visits, prices, attendance, sellouts, financial results and known attractions. Respect the owner's financial management ability and gaps in the books. Separate price histories by town and show type so two different prices on the same tour cannot be mistaken for successive price changes. Leave manual choices alone. Let Stan advise on audience and booking considerations. Start with Balanced, weighing profit, attendance and stability. After testing, consider optional objectives to maximise profit, build attendance, maintain stability or develop weaker markets.
7. **Introduce local sensitivity separately.** Test the controls first with the existing demand curve. Later compare town and card sensitivity with matched starting conditions under 56 and Review 23. Explore Port Quinlan's tolerance for premium events, Millbrook's response to a strong wrestling card, Fairview's interest in entertainment value, Cedar Falls' moderate sensitivity and Lone Pine's tighter household budgets. Treat these as hypotheses to test. Avoid counting differences in capacity, popularity or attraction value twice.

**Difficulty.** Easy offers numerical comparisons, recommendations and warnings. Normal gives forecast ranges, local trends and professional advice. Hard provides actual business records, known expenses and limited judgment. Keep manual pricing, delegation and the source of every effective price available at all levels.

**Delivery order.** Introduce local admission controls, connect forecasts and financial records, add delegated pricing and test its objectives, then assess local price sensitivity. Preserve existing rules for players who use the standard arrangement.

**Open:** Compare the same tour with a uniform price, one exception and full delegation. Recombining the recorded opening tour's settlements at $2.50 in Port Quinlan and $2.00 elsewhere suggests 6,722 paid and $5,486.69 net from shows, up 74 admissions and $189.64 against $2.25 everywhere. Verify the mixed arrangement in an actual run before drawing balance conclusions. Test a manual price equal to the road rate, a subsequent road change, an advertised date, a moved Saturday, all four Saturday settings, monthly review, restoring defaults and older saves. Check Three Saturdays, Television Bids, Channel 6 and Road to December for unintended changes to targets or difficulty.

#### Review 27. Make local drawing power visible

**Status:** Accepted. Expand local drawing assessments, performance records and booking advice, then develop persistent local followings and audience fatigue beyond television. Implementation is pending. See 10, 11, 38, 56, 58, 111, D178, I246 and I247. Coordinate with Reviews 14, 15, 19, 23–26, 28, 29 and 34.

1. **Extend the Talent File.** Add Local Drawing Power beside overall Star Power. Show each town, estimated local standing, direction, confidence and most recent appearance. Open the evidence for any assessment. Keep territory-wide Star Power, local recognition, estimated ability to sell tickets, observed audience response, rivalry appeal and freshness distinct. A hated heel can sell tickets. A familiar face or a loud reaction alone proves little about paid demand.
2. **Keep a record for each town.** Link the first and latest visits, appearances, time away, main events, semi-main events, advertised headline dates, opponents, results, average and best match ratings, championship changes, significant feuds and sellouts to Review 15's Territory Record Book. Show attendance trends for comparable featured appearances. Open each original bill, bout and show settlement where available. Preserve the difference between who was advertised and who appeared.
3. **Show how much the evidence supports.** Use Unknown, Preliminary, Developing, Established and Outdated. Consider recency, billing, number of comparable dates and variety of opponents. A few advertised main events against different opponents may say more than many opening bouts. Weigh ticket price, venue limits, local momentum, publicity, television, visiting attractions, opponents and other matches on the card. Avoid assigning a show's full house or gate to any participant. A late substitute can earn performance credit without inheriting the advertised attraction's ticket sales. Missing evidence stays unknown.
4. **Expand Who draws where.** Make the comparison reachable from the Books, Circuit and roster. Sort by town, strongest or rising draws, declines, unusual local strength relative to Star Power, time away and limited evidence. Retain the separate ranking of available main-event pairings and the existing television recognition history. List each pairing once and link it from both wrestlers' files. Show both participants as part of a leading match without assigning either sole credit. Keep live records useful in towns without television.
5. **Help with a booking.** Show the most relevant local finding beside the wrestler and a town breakdown on request. Compare eligible opponents or alternative matches with the town, price, slot and rest of the card held constant. Distinguish a pairing's appeal from the expected attendance of the whole show. Explain when a popular rival, broadcast, visitor or title match limits what can be learned about one wrestler. Respect the shared road card, Saturday location and current availability.
6. **Let Stan identify opportunities.** Have him flag a preliminary wrestler attracting unusual local interest, an established attraction who may need time away or a strong pairing with little evidence of independent appeal. Link to the dates behind the observation and offer a booking the promoter can actually make. Respect Stan's knowledge and ability. Avoid repeated advice and preserve the player's opportunity to discover an overlooked performer in Channel 6.
7. **Develop local followings over time.** In a later simulation stage, let a wrestler build a following in a town without television. Test exceptional performances, significant wins, championships, regional ties, interviews, rivalries, effective heel work, absence, anticipated returns and overexposure. A preliminary wrestler elsewhere could become a genuine headliner in Lone Pine. Balance gains, fading interest and recovery against existing Star Power, television, attraction and feud rules. Coordinate fatigue with Reviews 19 and 28 so one incident cannot earn the same benefit or penalty twice.

**Difficulty.** Easy gives numerical estimates, grades, confidence, trends and suggested opportunities. Normal gives estimated grades, history, descriptive trends and Stan's assessment. Hard gives actual appearance and attendance records, observed responses and limited scouting opinions. Preserve uncertainty and respect the same information limits on every linked screen.

**Delivery order.** Extend existing matchup and television information first. Add individual local records and evidence-based assessments, then booking comparisons and Stan's advice. Keep these steps observational. Introduce and balance persistent local popularity and fatigue separately, preserving older careers under their existing rules.

**Open:** Compare two wrestlers with similar Star Power and different town histories. Test a rookie opening a sellout, a late substitution, two successful dates with the same popular opponent, a different opponent, a long absence and a town outside television coverage. Reverse the order of a top pairing and check both Talent Files. Verify that the Books, Circuit, roster and booking screen agree across difficulties and reloads. Check the reporting stages leave attendance unchanged. Later test a local rise, overexposure and recovery over multiple seasons without an automatic boost in every town.

#### Review 28. Expand persistent local crowd memory

**Status:** Accepted. Give each audience a lasting local history, evolving expectations and memories that can build anticipation, wear out or be resolved. Extend awareness through regional media in a later stage. Implementation is pending. See 10, 56, 91, 111, I252, I261, I371 and I375. Coordinate with Reviews 15, 17, 19, 22–24, 27, 29 and 32.

1. **Show what this town remembers.** Add a dated section to the existing town profile. Link each entry to the original bill, match, interview, title record or report. Name the people involved, what the audience learned, whether it still matters and what resolved it or when its influence fades. Retain the history in the Territory Record Book after the effect ends. Keep the short list of active concerns easy to scan.
2. **Start with the rules in that career.** Reuse Review 19's local finish history, the settled-pairing warning and the current limits on what the player knows. The town's eight-week repeat rule tracks featured winners and clean wins or escapes. Where the settlement rules apply, a clean feud payoff reduces the pair's rematch appeal across the territory, initially by half under the current defaults and fading over 26 weeks unless reopened. Show the correct scope and reason for each effect. Clearing a repeat warning leaves the historical event on file.
3. **Record significant events.** Include disputed decisions, repeated disqualifications, unanswered challenges, championship victories, outstanding performances, humiliating defeats, betrayals, memorable debuts, advertised returns, substitutions, cancellations and extended absences. Require evidence for each description. A loss alone says little about humiliation. Distinguish the advertised participants from those who appeared and record what actually happened in each town.
4. **Distinguish anticipation from frustration.** A disputed Keller win over Logan might generate demand for a decisive return in Millbrook. Repeated escapes without progress may exhaust that patience. Consider the crowd, rivalry, prior encounters, significant developments and how much interest remains. Let later events reinforce, resolve or replace an expectation. Avoid a fixed number of matches before every rivalry must end.
5. **Keep public commitments visible.** Link publicly announced defences, rematches, appearances, title opportunities and stipulations to Review 17's calendar. Track who heard the announcement, the promised date, changes, notice given and eventual delivery. Keep private ideas, firm internal bookings and backstage promises separate. If an injury intervenes, account for the replacement and any later effort to honour the commitment. Reuse the existing advertising and reputation calculations.
6. **Bring the relevant history into booking.** Give Stan one concise observation with the affected town, supporting dates and a feasible response. Expand to compare all stops on the proposed card. Explain where the same return could sell and where it could frustrate regulars. Respect the shared road card, Saturday location, existing commitments and the promoter's right to choose a legal rematch. Link the original events to the feud, wrestler, title and town files.
7. **Let the story travel only where it could be known.** Start with the live audience. Later use documented newspaper coverage, radio, television, promotional interviews, word of mouth and travelling fans according to their reach and timing. A championship change in Port Quinlan may reach the territory while a routine Lone Pine opener stays local. Distinguish witnessing an event from hearing about it. Repeated reports of one incident must not create multiple copies of its effect.
8. **Assign each consequence once.** Before adding any modifier, identify which rule accounts for local repetition, finish tolerance, feud heat, settlement, advertising trust, television exposure, individual drawing power or fatigue. Let the town profile, booking advice, Circuit Report and Courier read the same event. Check that a single disputed finish incurs each intended consequence once and cannot change tickets already sold.

**Timing to test.** Try 2–4 weeks for routine results, 4–8 for disputed decisions, 4–12 for unanswered challenges, 8–16 for outstanding performances, 12–26 for major betrayals and 6–12 months for championship changes. Test gradual fading, reinforcement and earlier resolution. These are starting ranges for experiments. Preserve current eight-week repetition and 26-week settlement tuning pending separate balance tests. Keep historically important records permanently.

**Difficulty.** Easy gives detailed memories, supported effects, recovery dates and remedies. Normal shows descriptive strength, relevant history and Stan's recommendations. Hard keeps actual events, press coverage, observed reactions and limited judgment. Keep the underlying behaviour consistent across difficulties.

**Delivery order.** Consolidate existing information first. Add significant local events and public commitments, then test positive and negative effects, fading and resolution. Integrate local popularity, historical coverage and regional awareness last. Older saves retain their own rules and known history.

**Open:** Give Millbrook and Lone Pine different histories for the same pairing. Check an initial disputed result, repeated escapes, an interview in one town, a decisive return, a clean feud payoff and a later reopening. Test a private plan against an advertised return, injury, replacement, cancellation, rescheduling and eventual fulfilment. Confirm correct timing and scope before and after a local broadcast or newspaper report. Verify fading and expiry, permanent history, no duplicate effects after reload or Play Ahead and unchanged simulation results during the reporting stage.

#### Review 29. Expand Stan Colter's analytical advice

**Status:** Accepted. Make Stan a persistent, fallible professional adviser who understands the promotion, remembers decisions, offers independent opinions and follows up on results. Implementation is pending. Build on 91 and I336. Coordinate with Reviews 04, 05, 13–19, 21–28, 30, 32 and 33.

1. **Work from a shared record.** Give Stan, Home, the Office, the Courier and the relevant files consistent facts about results, attendance, finances, the roster, injuries, availability, local interest, rivalries, championships, commitments, contracts, plans and campaign deadlines. Limit each speaker to what they can know or disclose. Keep private plans and backstage details out of public coverage. Recheck dates, available actions and the current card before offering advice. Retire recommendations tied to a replaced booking or an objective that has closed.
2. **Use the existing correspondence and Home screens.** Keep Review 04's takeover and monthly Booker's Reports, including its first-month rule. Offer up to three unsolicited strategic observations on Home in a week when there is something worth saying. Allow quiet weeks. Give contextual advice while booking, assess important outcomes after shows and revisit major decisions in the season review. Send urgent correspondence separately when waiting could jeopardise an event, opportunity or commitment. Reuse existing calls and letters for the same issue. Keep routine advice dismissible and out of the way of the demo's first decision and Play Ahead.
3. **Prioritise what the promoter can act on.** Lead with threats to advertised events and binding commitments, then irreversible deadlines, serious financial or roster concerns, time-sensitive creative opportunities, developing trends and general suggestions. Look for developing or declining talent, weak roster depth, a shortage of challengers, a feud approaching its peak, falling local gates, overexposure, an expensive attraction, expiring deals, locker-room concerns, overlooked television performers and a major card lacking a headliner. Use only evidence the game records. Group related concerns such as several underpaid wrestlers. Keep an imminent departure distinct. Suppress unchanged or dismissed advice until the circumstances materially change.
4. **Explain the judgment.** State the observation, evidence, likely consequence, uncertainty and a feasible alternative. Link to the relevant dated records and the exact decision, preserving drafts. Stan may challenge a legal choice, acknowledge its possible purpose and accept an override. For example, he might question giving Rourke another win while Logan is gaining support, yet recognise a need to protect next month's attraction. Never quietly edit a booking or turn advice into a mandatory action.
5. **Offer Ask Stan.** Start with structured, situation-specific questions answered from the simulation. In a Talent File ask about potential, readiness to headline, strongest markets, opponents, value and development. In a feud ask about timing, finish, location and the loser's future. On a card ask about the headliner, workload, promises, weak spots and changes. In the Office ask about losses, affordability, costly talent, troubled towns and next month's priorities. Show applicable questions and acknowledge gaps in the evidence. No external conversation service is required.
6. **Keep a dated advice history.** Record what Stan recommended, the facts available then, what the promoter actually chose and the subsequent relevant results. Link any follow-up to the original note. Distinguish acting on the advice, choosing another course and a plan becoming impossible. Let Stan acknowledge a good result, revise a mistaken judgment or say when it is too soon to tell. Avoid crediting a single decision for a whole show's performance. Keep past advice readable with obsolete actions disabled.
7. **Keep distinct professional voices.** The Office handles cash, contracts, payroll, pricing, costs and sustainability. Stan advises on matchmaking, audience response, creative direction, development, morale, champions and future attractions. They can disagree on whether to retain an expensive veteran while a replacement develops. Give them the same contract terms and cash figures. Write brief, varied observations in the voice of a 1952 territory booker. Keep internal formulas out of his dialogue.
8. **Make professional judgment fallible.** Reuse staff attributes and estimates for talent evaluation, matchmaking, crowd judgment, development, rivalries, locker-room handling, business sense and long-term planning. Let mistakes arise from uncertain evidence and imperfect judgment. Keep verified results, accounts, legal choices and deadlines accurate. Preserve the identity of the adviser who gave each opinion so a future change of booker can be supported without rewriting history.

**Difficulty.** Easy explains tradeoffs, visible figures and concrete corrective actions. Normal offers professional opinions, evidence, estimates, alternatives and risks. Hard gives concise observations and limited predictions from known facts. Keep the booker's underlying ability independent of difficulty. Check linked screens and Ask Stan for hidden information.

**Advisory preference.** Offer Full for all relevant observations and contextual help, Standard for monthly reports and significant weekly developments, Limited for monthly reports and urgent concerns, and On request for advice primarily through Ask Stan. Keep essential notices, mandatory decisions, contractual deadlines and critical warnings available at every setting. Changing advice preferences leaves delegated authority and simulation outcomes intact.

**Delivery order.** Establish consistent facts first. Integrate reports and contextual advice, add Ask Stan, then introduce decision history, follow-ups and disagreement. Expand professional competence and personality last. Keep hiring and replacing bookers for a separate decision.

**Open:** Follow Logan through a recommendation, acceptance or override, several Millbrook appearances and a follow-up with good, poor or inconclusive results. Test a quiet week, competing concerns, grouped pay complaints, a contract ending before the Classic, a changed main event and a July campaign with no December objective. Check takeover at a month boundary, a dismissed observation, every difficulty and preference, Play Ahead, save and reload and switching careers. Verify no duplicate or stale notices, hidden information, lost drafts or changes to results from merely reading advice.

#### Review 30. Improve historical financial comparisons

**Status:** Accepted. Add comparative statements, town accounts, financial ratios, historical charts, business analysis and permanent annual reports to the Books. **Points 1 to 3 and four of the ratios in 5 shipped in Version 343** on 2026-12-25 (I476, [the report](queue/reports/Q97.md)). Quarters, rolling and custom periods, accounts by town, charts, the Office's explanations and yearly reports are still to come. Keep the economic simulation and balance unchanged. See 9, 32, 42, 118, I288, I361 and I380. Coordinate with Reviews 15, 23–27, 29, 33 and 35.

1. **Compare periods side by side.** Add Comparative Statements to the existing Books in the style of a 1952 accounting ledger. Offer successive weeks, months and quarters, the same month last year, year to date against the equivalent period last year, two completed seasons, rolling 4, 13, 26 or 52 weeks and two custom periods. Use the game's 4–4–5 calendar. Show actual dates, weeks, performances, major events and available seats on each side. Flag partial periods, missing records and differences in the mix of events. Show totals and comparable averages per week and per performance.
2. **Prepare a profit and loss statement.** Compare gate, concessions, television income and other receipts with guarantees, wrestler payoffs, visiting attractions, staff salaries, rent, travel, production, advertising and other expenses. Show both periods, the change and links to the underlying settlements or transactions. Keep amounts in cents through aggregation. Make the dates, selected filters and figures readable on phones and preserve the comparison when returning from a source record.
3. **Reconcile profit and cash.** Distinguish gross revenue, direct net from shows, operating profit and cash movement. Explain exceptional transactions and the timing of commitments such as the December budget. Show opening cash, actual inflows and outflows and closing cash. Count each weekly cost once, including payoffs already included in nightly settlements. Use the actual accounting treatment in the save. Identify any unclassified balance or unavailable breakdown instead of manufacturing a category.
4. **Follow the money by town and event.** Filter by town, venue and event type, including touring dates, Saturday spectaculars, championship events, annual flagship shows, visiting attractions and television dates. Count each performance once when filters overlap. Show attendance, seats, sellouts, average paid price, gate, concessions, direct costs by category, direct profit or loss, profitable dates and average profit per show. Keep shared weekly overhead and guarantees separate from individual town results. Explain any future allocation assumptions explicitly.
5. **Explain the ratios.** Include revenue per paying customer, profit per show, payroll as a share of revenue, venue cost as a share of gate, operating margin, occupancy, each town's share of revenue and weeks of cash remaining at a stated loss rate. Define each calculation and its scope. Divide total attendance by total seats available for occupancy and gate by paid admissions for average ticket price. Handle zero denominators and profitable periods without misleading percentages or cash warnings.
6. **Have the Office explain material changes.** Identify the main contributions from admission prices, attendance, show count and mix, roster costs, renewals, visitors, promotion, venue costs, television and exceptional commitments. Show how the figures add up and link to the relevant nights. Distinguish arithmetic from a judgment about customer behaviour. Let Stan address the booking implications under Review 29. Avoid repeating unchanged observations.
7. **Extend charts and dated tables.** Chart cash reserves, revenue, expenses, profit, attendance by town, payroll, admission, venue profitability, revenue composition and sellouts. Mark relevant title changes, visiting dates and television deals. Let the player open the event and compare periods on either side. Avoid attributing a financial change to an event solely because the dates coincide.
8. **Retain historical accounts.** Audit what is kept when weekly reports are archived. Preserve weekly summaries, monthly and annual statements, individual settlements, prices, payroll, significant commitments, opening and closing balances and available original forecasts. Respect information limits and gaps in older saves. Derive totals from the recorded facts without rerunning the simulation. Keep the history through reload, long careers, closure and folding.
9. **File an annual assessment.** Coordinate with Review 33. Summarise annual revenue, expenses, profit or loss, cash movement, strongest and weakest markets, most profitable show, costliest attraction, roster cost changes, comparisons with prior years and concerns for the coming season. Retain each statement in the promotion's history.

**Difficulty.** Give all players full access to recorded accounts. Easy adds detailed explanations, highlighted trends, ratios and suggested corrections. Normal adds selected comparisons and professional observations. Hard keeps the historical records with limited interpretation and predictive assistance.

**Delivery order.** Establish historical data coverage and reconciliation first. Build comparative statements, then town accounts, filters and ratios. Extend charts and Office analysis before integrating the annual reports. Evaluate economic balance separately.

**Open:** Reconcile a complete week to the cent, a town to its night reports and a month spanning a major event to its weekly accounts. Compare the recorded Weeks 47 and 48, when paid attendance fell from 8,607 to 8,511 while gate fell from $18,214 to $14,894.25. Explain the different admission prices and Saturday mix. Check a four-week month against a five-week month, partial first and last years, unequal capacities, overlapping filters, a cancelled show, zero revenue, a one-time budget commitment and a legacy save with missing detail. Verify chart and table agreement, archival continuity, reload and no change to simulation outcomes.

#### Review 31. Clarify campaign victory and defeat explanations

**Status:** Partly shipped. Version 256 (I389) puts the verdict and objective scorecard before the poster. It uses Review 05’s saved evidence from Version 252 (I385). The optional campaign review remains open. Preserve scoring, difficulty, campaign balance and unlock requirements. See 32, 91, 99, I369 and the Progress over time design. Coordinate with Reviews 05, 15, 17, 22, 29, 30 and 33.

1. **Put the reason before the poster.** Show the outcome, decisive reason and scorecard ahead of the commemorative artwork. Make the verdict understandable in a few seconds on desktop and phone. Keep the detailed review optional. If the promotion folded, give the date and financial reason first. Preserve the save warning, export and exit controls.
2. **Use the same objectives as Goals.** For every campaign show the requirement, actual result, margin, status and link to the decisive record. Read thresholds and comparison rules from the current save and use the game's official verdict. Keep exact cents, paid admissions and official ratings when they decide the outcome. Distinguish meeting a minimum from needing to exceed it. Show every required condition, lead with a winning alternative when any route suffices and keep shared requirements separate. An unused route is not a failed objective. Show an achieved route even if a mandatory condition blocked victory.
3. **Name the match that counted.** In Road to December, show the best qualifying feud conclusion at the Classic with its participants, official rating, target and margin. Explain why a higher-rated headliner was ineligible. If the same bout did both jobs, show it once with both distinctions. Let the player inspect all qualifying bouts and preserve the judge's ordering on a tie. Distinguish no qualifying bout, an unrated one, a show that did not run and a missing historical record. Label the critic's opinion separately wherever shown. Keep the official verdict consistent across Goals, results, the Courier, records and historical comparisons.
4. **Offer Review the Campaign.** Explain defining moments, strong decisions, setbacks, financial developments and opportunities that were still open at the time. Let players follow a dated timeline of manual decisions, delegated calls and actual outcomes to the relevant booking, show, financial statement or report. Reuse the turning points and decision history in Progress over time. Distinguish a personal plan from a scoring requirement. Never promise that another booking would have won.
5. **Give Stan a closing assessment.** Draw on Review 29's dated recommendations and what the promoter actually did. Have Stan recognise decisions he made or recommended when work was delegated. Let him explain the creative tradeoff and acknowledge uncertainty. In the reviewed loss he might question relying on one feud conclusion when two programs could have been prepared. Keep his interpretation separate from the official reason.
6. **Recognise accomplishments in either outcome.** Use supported records of exceptional houses, profit, memorable matches, championship reigns, developing wrestlers, financial recovery or local growth. Link to the underlying evidence. Keep these achievements separate from the verdict and unlocks.
7. **Preserve attempts and replay choices.** Keep the campaign, territory, difficulty, applicable targets, result, decisive matches, attendance, closing cash and accomplishments for each completed attempt. Compare like attempts and flag changes in conditions. Allow replay with the same campaign and territory, another territory or another difficulty. Retain access to the final card, financial statements, timeline, save or export and main menu. Reloading a verdict must not duplicate the attempt or alter its history.

**Difficulty.** Explain the full factual result and exact margins at every level. Easy adds detailed opportunities and replay suggestions. Normal adds turning points, Stan's assessment and broad strategic observations. Hard keeps the evidence and limited commentary without prescribing a solution or revealing hidden forecasts.

**Delivery order.** Build on the released scorecard with the optional review, accomplishments and Stan’s assessment. Integrate permanent campaign history and replay comparisons last.

**Verdict · D.** The delegated Hard loss explains which bout earned 2.25★ against 3.25★ required, separate from the 3.75★ headliner. The [Review 40 layout](superpowers/specs/2026-12-21-design-review-40.md#owner-calls) remains open. It places an Office report marked “Private” beside the public lead on desktop and below it on phones. Check 322 passed for the three difficulties, keyboard return, opening the bout, exact margins, alternative routes, folding and a missing report. The judge and unlock rules are unchanged.

**Open:** Keep the 4,000-seat sellout, $33,045.34 gain and 2.25★ qualifying payoff as the delegated loss regression. Retain the controlled four-star Condor–Radford main event and tied official ratings. Verify the same award and outcome when comparing later releases. The optional campaign review, Stan’s assessment, turning points, accomplishments, permanent comparison of attempts and replay choices remain open.

#### Review 32. Expand the Port Quinlan Courier

**Status:** Accepted. Develop **The Port Quinlan Courier** into a weekly sporting paper with continuing stories, recurring writers, regional coverage, permanent editions and a personal scrapbook. Explore the influence of the press on the business in a later stage. Implementation is pending. See 12, 27, 99, 101, 107, 111, I370 and I374. Coordinate with Reviews 00, 15, 22–24, 27–31 and 33.

1. **Give each Sunday a front page.** Lead with the week's most newsworthy development, a short account and a link to the evidence. Keep the full circuit in Around the Territory, with At Ringside for individual bouts. Retain the actual opponents, substitutions, counts of distinct decisions on the road, Saturday's separate results and the finish that stood. Add Championship Corner, Wrestlers in the News, From the Record Book and Next Week's Attractions when there is material. Preview only announced attractions. Allow a quiet week to produce a short paper and keep Continue easy to reach.
2. **Separate public news from the promoter's report.** Write about wrestling as a competitive sport. Report official decisions, witnessed incidents, public challenges, announced attendance and acknowledged injuries. Attribute criticism, disputed calls and predictions to the writer. Keep planned finishes, private motives, heat, forecasts, internal ratings, medical details, negotiations, backstage incidents and accounts in a clearly separate Office report. Move existing private feedback there and retain its difficulty limits. Draw both accounts from the same dated evidence. Keep the proposed dirt sheet in backlog 27 separate.
3. **Follow a story as it develops.** Link a challenge, interview, disputed finish, return engagement and eventual settlement to the relevant bouts and earlier editions. Recall the last development in a sentence, explain what changed and leave an open question where warranted. Choose the lead by significance, local interest, historical importance and recent coverage. Use varied, authored wording and stable selection rules. Avoid repeating a lead without new evidence, inventing quotes or giving away an unannounced booking. No external writing service is required.
4. **Give the paper regular contributors.** Develop a veteran sports editor, wrestling correspondent, sceptical columnist, technical critic, local correspondents and ringside photographer. Give each a recognisable interest and voice. Let The Sporting Column argue for a contender, question a champion's form, spot overlooked talent or revisit an earlier prediction. Writers may disagree about the merits of the same decision. Keep the official result intact and identify a critic's assessment as opinion.
5. **Make the paper feel local to 1952.** Use a masthead, date, volume and issue number, cover price, bylines, period type, narrow columns, captioned black-and-white photographs and boxed advertisements for promotions and fictional local businesses. In Letters to the Editor, let individual fans react to recorded events, admission prices or a champion's conduct and ask for a return match. A letter represents one reader. Keep the reading order clear in a single column on phones. Give exceptional occasions such as a title upset, record crowd, retirement, anniversary, the Classic or the year's end a special edition when justified.
6. **Preserve each edition as published.** Save the dated issue, article text, headlines, bylines, names, captions, image references and links to the underlying records at publication. Keep these through weekly report compaction, save and reload, later name changes, retirement and closure. Publish a correction in a later issue without rewriting the original. Mark gaps in older saves. Search by date, wrestler, title, rivalry, town, venue, event, article type or milestone. Link both ways with the Territory Record Book, wrestler and town files, title histories and annual summaries.
7. **Let the player keep a scrapbook.** Bookmark an issue or clip a headline, article, photograph, advertisement, handbill or title notice. Keep its source and date, add private notes and organise clippings by wrestler, feud or season. Coordinate with the Circuit memorabilia in 111. Consider printing or sharing a selection later, exporting only public material and excluding notes and Office records by default.
8. **Develop regional coverage in stages.** Begin with local reports from Millbrook, Fairview, Cedar Falls and Lone Pine. Reflect each town's history and interests in the stories its correspondent follows. Coordinate Millbrook with 101 and 111. Later consider separate regional publications with their own priorities. Start with reporting alone. Before introducing any business effect, test how circulation, reach and timing could affect recognition, rivalry interest, public pressure, advertising and trust under Review 28. Check that news of a result never awards the original crowd response twice.

**Delivery order.** Separate the public paper and private report first. Add continuing stories and permanent editions, then contributors, columns, advertisements and letters. Connect the searchable archive, scrapbook and historical records. Develop regional editions before testing any effect on the simulation.

**Open:** Follow Earl Radford and Midnight Condor across the December 7, 14 and 21, 1952 editions. Check Radford's five disqualifications, Condor's five wins by dirty tactics the next week, then Radford's four road victories and clean 18-minute win before 4,000 at the Lamplight Classic. Verify each issue knows only what was public by press time. Test an unannounced substitute, a quiet week, an undisclosed injury, differing critic and official assessments, a correction, phone reading and a private scrapbook note. Reopen the same issues after eight weeks, a title change, a departure, reload and a long career. Check gaps in old saves and confirm that the first release leaves business results unchanged.

#### Review 33. Create memorable end-of-season summaries

**Status:** Accepted. Expand the existing annual review into a year-end Courier, permanent yearbooks, career honours, private business reports and Stan Colter's annual assessment. Implementation is pending. See 32, 42, 98, D135, I363 and I380. Coordinate with Reviews 14, 15, 27–32 and 34 and the [approved year-end edition design](https://github.com/jtsmith509/payoff/blob/2e9d03187e759923a02ad68d2180c89af1de3b9f/docs/superpowers/specs/2026-12-14-progress-design.md#7-the-season-look-back-the-couriers-year-end-edition) on the progress-over-time branch.

1. **Publish a special year-end edition.** At the close of Week 52, lead with **The Port Quinlan Courier — 1952 Year in Review**, using the actual year. Choose a defining story from the season's recorded developments. Give it a front page with a photograph or clipping where available, then short retrospectives, championship history, the largest crowd, the Classic and annual honours. Preserve the current comparison with the previous year and the option to continue immediately. Keep confidential material in the Office under Review 32.
2. **Recognise achievement in the ring.** Select **Wrestler of the Year** for sustained prominence, championship accomplishments and performances. Keep **Most Improved Wrestler** on the existing measure of genuine improvement of at least one point over ten or more bouts since the first assessment that season. A revised scouting estimate alone earns nothing. Give **Breakthrough Wrestler** to a performer who progressed from preliminary bouts to repeated featured appearances. Judge **Rivalry of the Year** by sustained interest, peak heat and the quality of the resolution. Link each selection to its decisive dates.
3. **Distinguish two match honours.** Award **Match of the Year** to the highest officially rated individual bout in any position. Give **Critics' Choice** to the highest ringside critic's rating. This refines the earlier edition design. A bout may win both. Exclude missing ratings from the affected award and never substitute one scale for the other. Keep private scores out of the paper. Preserve official campaign scoring under Review 31.
4. **Recognise the box office and the audience.** Use Review 27's comparable advertised appearances for **Biggest Draw**. Compare **Attraction of the Year** candidates across documented visiting engagements, accounting for opponents, venue, prices and other draws. Select **Most Popular Wrestler** and **Most Hated Wrestler** from sustained favourable and hostile responses respectively, where recorded. For **Town of the Year**, compare average crowds on comparable dates in the first and last quarters of each town's shows. Show the samples and flag capacity or schedule changes. Avoid awarding one wrestler the full gate or treating a scripted role as proof of a crowd's feelings.
5. **Make selections explainable.** Define and test eligibility, minimum evidence and ordering for each award before release. Allow joint winners on an exact tie. Leave an honour unawarded where evidence is insufficient. Give a short reason for each selection, link to the supporting records and keep the same winners on reload. Use only public evidence in the Courier and respect difficulty limits in the Office.
6. **Tell the season in order.** Link championship changes, record crowds, upsets, controversial decisions, debuts, departures, retirements, career milestones, rivalry conclusions, promotional gambles and major television or territorial developments to their original matches, cards and editions. Include setbacks where the record supports them. Let the player step from each moment to the relevant wrestler, feud, town or promotion file and return to the same place.
7. **File a private annual report.** Reuse Review 30's accounts for the highest direct profit on a show, largest actual loss, greatest shortfall against a recorded pre-show forecast, best supported investment return, strongest and weakest comparable markets and significant cost changes. Show the basis of each comparison. Retain the previous review's gate, payroll, renewals, profit, cash, Prestige, plans and roster comparisons. Keep unavailable figures distinct from zero. Have Stan assess accomplishments, missed opportunities, developing talent, unresolved issues and priorities for next season within his knowledge and the difficulty rules under Review 29.
8. **Keep a permanent yearbook.** Open any completed season from the Books and the Territory Record Book. Preserve the published edition, photographs, awards, title history, dated highlights and linked private report as they stood at the close. Index the roster, towns, feuds and records. Link each honour to the recipient's file and list past winners, repeat winners and consecutive awards. Later departures, retirements, name changes and broken records must leave previous editions and honours intact.
9. **Support every run length.** Offer **Season So Far** from Home and the Books, showing emerging stories, records and provisional contenders. Finalise once at year-end or the close of a shorter run. Label partial periods by dates and weeks played, compare equivalent spans where possible and avoid claiming a full year's results. Give short campaigns a retrospective alongside their verdict, Promotion Mode annual editions and a career retrospective at closure, and Sandbox an ongoing archive. If the promotion folds early, preserve the final partial period and explain the closure.

**Delivery order.** Extend the planned edition and existing review together. Add award rules and linked highlights, then the private report and Stan's assessment. Connect permanent yearbooks, career honours and the final retrospective. Keep the existing simulation, campaign verdict and unlock rules unchanged.

**Open:** Check different official and critic winners, a shared winner, a tie, an unrated bout, a late signing below the improvement threshold, a short visiting engagement and a town with too few comparable dates. Test a profitable show that missed its forecast, a missing forecast and a season without a loss. Compare two full seasons, a short campaign and an early closure. Verify links and unchanged winners after a departure, a new record, report compaction, Play Ahead, export and reload. Check the final career year, a long Sandbox save, older saves with gaps, phone reading and private information on every difficulty.

#### Review 34. Improve wrestler history and statistical records

**Status:** Accepted. Extend the Talent File and Territory Record Book with career statistics, searchable results, comparisons, earnings, career timelines, alumni and linked historical records. Implementation is pending. See 9, 35, 42, 106, 118, D162, I200, I221 and I380. Coordinate with Reviews 07, 10, 14, 15, 23–30 and 32–35 and the [wrestler card design](https://github.com/jtsmith509/payoff/blob/2e9d03187e759923a02ad68d2180c89af1de3b9f/docs/superpowers/specs/2026-12-14-progress-design.md#3-the-wrestler-card).

1. **Add Career Record to the Talent File.** Keep recent results handy. Offer this season, previous seasons, a date range and the full recorded career. Show bouts, wins, losses, draws, no contests, main events, title challenges, reigns, defences, average and longest duration, biggest crowd headlined, sellouts headlined and peak Star Power with its date. Keep official and critic averages, best matches, four-star-or-better counts and five-star counts separate. Show the denominator for each rate, exclude unrated bouts from rating calculations and distinguish verified career history from the first appearance on the promotion's books.
2. **Extend the searchable match ledger.** Sort and filter by date, event, town, venue, opponent, card position, match type, stipulation, title stakes, winner, finish, duration, each rating, attendance and rivalry. Group tour dates into an expandable row and preserve every individual result. Count a five-night tour as five bouts for a wrestler who worked all five. Credit substitutes with the nights actually worked. A multiple-fall bout counts once. Use the existing run, week, night and card position to distinguish performances even when a booking ID repeats. Preserve names as billed and link by wrestler ID where known.
3. **Open the head-to-head record from either file.** Show each side's victories by finish, clean and dirty wins, disqualification losses, draws, no contests, championship results, first and latest meetings, average and best ratings, largest crowd and every feud. Switch between all encounters and one feud, including matches outside any feud in the full record. Opening a result from either side must reach the same bout and full card.
4. **Give every champion a résumé.** Link to the existing title lineage. Show titles held, number of reigns, combined time as champion, longest and shortest reigns, defences, unsuccessful challenges, changes of champion, vacancies and highest-rated title bout. Open each reign from its winning match through every defence to its end or the current date. Identify an ongoing reign and the recorded reason for a vacancy.
5. **Compare opponents.** List frequent opponents, best and worst win records, highest-rated and most commercially successful pairings, longest rivalries and opponents never beaten or never beaten cleanly. Show the number of meetings, the period and relevant dates. Require meaningful samples for rankings. Keep the entire card's attendance and gate distinct from evidence about an advertised pairing.
6. **Compare towns and venues.** For each location, show appearances, victories, main events, title bouts, average ratings, crowds, sellouts headlined and changes in local drawing power. Use Review 27's evidence and confidence levels. Distinguish billing from actual appearances and show attendance from the demand attributable to one wrestler.
7. **Keep streaks and milestones.** Track winning, losing, unbeaten and clean-win runs, consecutive main events, successful defences and sellouts headlined. Define which appearances qualify and whether a draw, disqualification or no contest ends, extends or leaves each streak alone. Share the dated firsts and the 100th, 250th, 500th and 1,000th bouts with Reviews 07 and 14. Link them to the Courier, timeline and yearbooks without duplicate announcements.
8. **Retain private earnings.** Record original terms, weekly guarantees or retainers, nightly payoffs, raises, renewals, annual and cumulative earnings, largest payday, average per appearance and total cost to the promotion. Preserve actual payments when the week settles, before the eight-week check history rolls off. Count each payment once, including a check also kept as a souvenir. Reconcile against Review 30's accounts and coordinate with the separate pay overhaul in 118. Mark incomplete coverage in old saves. Keep individual pay out of public clippings and exports of public records.
9. **Build a chronological career timeline.** Combine signings, debuts, changes of alignment, injuries, returns, title changes, major feuds, personal milestones, honours, departures and retirement with dated photographs, handbills and newspaper coverage. Link to Review 14's development charts and Review 33's yearbooks. Restrict confidential details to the Office.
10. **Compare two wrestlers side by side.** Select a season, date range or comparable stage such as each wrestler's first year with the promotion. Include ability, experience, development, drawing power, championship accomplishments, match quality, earnings and results. Use the assessments available at the time, respect scouting limits on every difficulty and label incomplete periods.
11. **Expand historical leaderboards.** Filter by season, decade, custom range or all recorded history. Rank victories, appearances, main events, average ratings, four-star and five-star bouts, title reigns, successful defences, longest reign, sellouts headlined, private earnings and annual honours. Publish sample requirements for averages and percentages. Show joint ranks for ties and link every entry to its supporting record.
12. **Maintain an alumni directory.** Retain regulars, visiting attractions, released and retired wrestlers. Keep recorded arrival and departure dates, separate engagements and the same identity on return or a change of ring name. Do not merge namesakes or assign ambiguous older results to a wrestler without evidence.
13. **Connect the Territory Record Book.** Follow Review 14's ProFightDB homage through linked records using original PAYOFF layouts, wording, artwork and simulated history. Follow a wrestler to a bout, full event, venue, previous cards, another wrestler, title lineage, rivalry and Courier coverage. Preserve filters, sort order, expanded dates, focus and scroll position on return. Use legible 1952 office ledgers, almanacs and index cards, including on a phone.

**Delivery order.** Start with reliable individual results, identities, payment retention and a searchable ledger. Add career summaries, head-to-head records, reigns and location comparisons. Then connect the timeline, honours, alumni, side-by-side comparisons and leaderboards. Leave booking, scoring and salary rules unchanged.

**Open:** Trace a five-night tour with one replacement from both opponents' files. Verify four appearances for the original wrestler, one for the substitute and five for their opponent. Reconcile two distinct feuds and an intervening bout. Test a draw, no contest, disqualification, multiple falls, missing rating, shared rank, vacancy, name change, namesakes, departure and return. Compare earnings with settled checks beyond eight weeks and confirm a saved souvenir adds nothing twice. Recheck links, totals, filters and private information after Play Ahead, compaction, export, reload, career closure and an older save with gaps.

#### Review 35. Review mobile usability throughout the game

**Status:** Partly shipped. Version 256 (I389) fixed booking rows, touch controls, Books and the desktop save header. At 1280 px and up the save status shares the date line. On the corrected Round 2 build, check 125 measured 437.84 px for the first bout, below the unchanged 450 px limit. All 14 [phone audit findings](https://github.com/jtsmith509/payoff/blob/f353b6b44ef2fdcb78e2b70cba99031a4581075e/docs/superpowers/specs/2026-12-21-phone-audit-35.md#ranked-findings) are covered. Physical-device and player trials remain open. Build on 78, 97, 102, 116, I344, I360, I361, I366, I373, I376 and I382. Coordinate with Reviews 01, 02, 30, 32–34, 35A and 36.

1. **Audit complete playing sessions.** Walk through the splash page and demo, new game, draft, Office decisions, roster management, guided and manual booking, simulation, results, the Books, Talent Files, saving, loading, annual review and campaign completion. Test portrait phones at 320 × 568, 360 × 800, 390 × 844 and 430 × 932, landscape phones at 667 × 375 and 844 × 390, and tablets at 768 × 1024 and 1024 × 768. Check both themes, larger text, zoom, browser bars and display cutouts. Record build, device, browser, dimensions, steps, screenshot, expected and actual behaviour and severity for each reproducible issue. Verify earlier fixes before reopening them.
2. **Keep navigation within reach.** Measure how much playable space remains beneath the header and above the shared action bar with browser controls visible. Keep the date, cash, current section, pending decisions and one clear primary action easy to find. Test a more compact header during long reads if space is tight. Keep the demo button visible on the splash page and prevent fixed controls from covering the last row, focused input or confirmation.
3. **Support one-handed booking.** Show the bout's position, opponents, finish, duration and stipulation together with access to the card overview. Keep Previous, Next and wrestler replacement within reach. Preserve valid selections when moving between steps or consulting a file. Retain the quick main-event call, the booker's proposal and full manual control. Make clear which card will run and when a broadcast decision follows. Verify a second tap cannot accidentally run a week, skip a decision or commit a duplicate action.
4. **Give tablets their own layout.** Try a roster beside a Talent File, a card beside the bout editor and a ledger beside a selected settlement. Use two panels when the available width supports both. Collapse to a single view in narrow windows and preserve the selected row, draft and scroll position through rotation or resizing. Test touch, external keyboard, pointer and split-screen use in both orientations. Keep the same gameplay choices on phone, tablet and desktop.
5. **Make statistics usable on a small screen.** Extend the existing phone rows, Filters, Sort, Compare and Books navigation to new statements, career records, yearbooks and leaderboards. Show the essential figures first, let the player choose comparison statistics and expand details, and keep complete records accessible. Avoid page-wide horizontal scrolling or any need to pan sideways to reach an action. Give charts a readable table or text alternative.
6. **Preserve the route back.** Follow a filtered roster through a wrestler, match, event, venue and earlier card. Close or go back one view at a time, restoring the search, filters, sort, season, expanded dates, scroll position and keyboard focus. Keep Close reachable throughout a long file. Test browser Back with nested views and ordinary navigation out of the game once the views are closed.
7. **Check every touch target and reading surface.** Extend the 44 × 44 CSS pixel tap area to menus, number controls, finishes, sort options, calendar dates, record links and dismiss buttons. Separate destructive actions from frequent taps. Maintain visible keyboard focus and at least 4.5:1 text contrast in both themes. Reflow the Courier, letters, reports and yearbooks into a single reading column on phones. Allow larger type and tap-to-enlarge photographs, card backs and memorabilia. Retain PAYOFF's 1952 design.
8. **Recover gracefully from interruptions.** Test a phone lock, incoming call, app switch, prolonged suspension, rotation, virtual keyboard, refresh and temporary network loss during drafting, booking and week advancement. Keep the active field and action visible. Return to the last safe step with the unfinished work that was saved. If the browser discarded unsaved changes, explain what survived and offer the available recovery choices under Review 36. Resume a completed week exactly once. Check offline capabilities separately under Review 35A.
9. **Measure performance as a career grows.** Compare first launch, resume, save time and size, memory use, list scrolling, image loading and archive searches on new and mature saves. Include a final-year promotion and a long Sandbox run on a lower-powered phone. Load historical images and expanded records on demand where measurements show a benefit. Verify that deferred content preserves selection, reading position and complete totals.
10. **Keep testing after the audit.** Extend the existing automated browser checks for affected screens and critical paths with each release. Include phone and tablet widths, touch, focus return and accidental double taps. Periodically repeat the key tasks on real iPhones and iPads in Safari and Android devices in Chrome. Carry forward the item 78 benchmark. At least four of five new players should book a main-event finish and explain their choice unaided within three minutes, with no unintended week advances. Also observe them completing a week, finding a wrestler's history and resuming a saved game. Record where help was needed and repeat after fixes.

**Delivery order.** Reproduce and prioritise problems that prevent play, lose work or advance the game accidentally. Address navigation, booking and tablet layouts next, then data displays, reading and performance. Add a regression check alongside each fix and retain the physical-device playtest as a separate check.

**First layout repair · running order.** In [Version 251](https://github.com/jtsmith509/payoff/blob/27283e39f3ef70c523ba309eb71a8ae66a7946b6/packages/web/src/page.html#L385-L389), “MAIN EVENT” printed over “LEFTY LOGAN” at seven of nine widths. The editor’s grid rules reached inside the locked row. B scoped those rules to the editor’s own cells and increased line spacing for wrapped main-event names. At 390 px the finish now occupies one line instead of six. The measured row shrank from 223 to 155 px. Check 260 measures the actual text rectangles, row action and changed finish. It went from 28 failures to none across nine sizes, two themes and both open and closed rows. The 320 px case with text enlarged to 150% also passed. Retain this test with the released opening in 02.

**Books on tablets · shipped in Version 256.** The first completed week needed 724 px of table in 668 px of space on the 768 px tablet. Three forecasts were cut off. Allowing the count to wrap beneath the attendance bar kept all five forecasts in view. The four jump links were 25 px high and some ledger links were 18 px. After increasing their touch areas, all 40 links passed 25-point hit tests in each of 22 cases. Prices, attendance, forecasts and balances matched before and after. Retain browser checks 291, 294 and 295 for keyboard jumps, returns, Records, town history, Channel 6 and scrolling.

**Phone and tablet audit on main**

- **1–4 · Version 259 (I392), checks 410–413.** Back keeps the roster draft by default. A failed write leaves the editor open with Retry. Replacement needs confirmation and a newer tab’s picks are protected. These checks cover the roster editor. Review 36 covers active careers.
- **10 and 12–14 · Version 261 (I395), checks 460–463.** Office prices, tabs and View feud have full touch targets. Night reports and Top star fit. Circuit returns already fit at 768 px on Version 258, so 461 guards the existing layout.
- **5–9 and 11 · Version 263 (I396), checks 480–487.** Simulated keyboards, Back, archived nights, Books and Office focus, and tablet Feuds are covered. Check 375 now waits for the visible week button after each resize, retaining the label, width and 44 px height checks that gave inconsistent results in Version 260.

**Booking controls · B · Version 256.** Checks 209, 260 and 312 cover the shortlist, running order and touch targets. The nine controls passed 25-point tap tests in 31 layouts, including larger type. More and Delegate stayed within the screen. After Escape or Close, Choose a headliner returned focus to the card link. After choosing a pair, the link disappeared and focus went to the card heading. All 14 touch trials kept the edited finish.

**Open:** Repeat the touch and reading checks and full route on hardware and document remaining failures by device. Check landscape keyboards with resizing and overlay behavior, native text enlargement, pinch zoom, tablet rotation during booking, a deep archive visit and phone lock immediately before and after week approval. Compare fresh and mature saves. Report automated coverage separately from physical-device results and the five-player exercise.

#### Review 35A. Platform architecture and distribution strategy

**Status:** Partly shipped. One game serves desktop, tablet and phone. The [platform plan](PLATFORM-PLAN.md#owner-calls) moved hosted portraits and scenes into files in Versions 260 and 264 (I393, I397) and kept the lite page. Version 267 (I400, checks 560–567) added offline play after one online visit in the same browser. Saves stay local. The [transfer study](https://github.com/jtsmith509/payoff/blob/88d93e9d20cc8d3bd35cb217679fed0b08c3be83/packages/harness/history-trial/REVIEW-35A.md) maps [V4.2 Part 2](superpowers/specs/2026-12-20-world-history-v4-2/02-exact-saves.md). The device round trip remains unverified. Coordinate layouts with 35 and recovery with 36.

1. **Maintain a shared game.** Use one TypeScript engine, set of simulation rules, game data model and versioned save format. Keep device storage, file access, installation, updates and storefront services outside the engine. A given save and the same decisions on equivalent builds should yield the same wrestling results, financial settlements and career progress on every supported device.
2. **Adapt the interface to the available space and controls.** Let desktop players use multiple panels, detailed tables, side-by-side comparisons and mouse and keyboard shortcuts. Give tablets a two-panel view where space permits, touch controls, readable ledgers, portrait and landscape layouts and external keyboard support. Use a single column, expandable statistics, persistent primary actions and one-handed booking on phones. Preserve the player's selections when resizing or rotating. Keep the same gameplay options available within each edition.
3. **Keep the browser as the starting point.** Maintain the public demo and browser playtests. Keep offline play after the first visit. Investigate home-screen installation and standalone launch separately. Test which browsers support each feature, what happens if caching or an update is interrupted and whether existing browser saves are available after installation. Explain any transfer needed. Keep ordinary browser play available.
4. **Plan desktop distribution through Steam.** Prioritise a Windows build using the shared game, then evaluate macOS packaging, signing and testing. Use the approved Electron shell if the owner opens desktop distribution. Plan for offline play, accessible local save files, backups and updates. Keep Steam Cloud, achievements and other Steam services optional. Evaluate Workshop support, a downloadable demo and Steam Deck compatibility separately as the desktop release matures.
5. **Revisit dedicated mobile apps after playtesting.** Assess repeat use, player demand, the commercial model, long-term save reliability and what an app would add beyond the browser. Consider a universal Apple app with distinct iPhone and iPad layouts and assess Android demand separately. Leave native releases and launch dates open.
6. **Make careers portable.** Start with validated manual export and import between compatible builds. Preserve the run, scenario, difficulty, current week, unfinished booking, finances and historical records. Identify incompatible versions or unavailable content before replacing anything and protect the last good save. Consider automatic cross-platform synchronisation later, with explicit handling of conflicting copies. Steam Cloud alone does not transfer a career to the browser or a mobile app.

**Delivery order.** Verify manual transfers on compatible builds. Desktop and Steam remain unscheduled pending the owner’s decision and qualification of the exact save writer at P3. Mobile stores are outside the current platform plan.

**Open:** Move an unfinished booking from a Windows browser to an iPad, continue on a phone and return to desktop. Verify the same selections, history and balances, then play the same week on matching builds and compare the results. Repeat with a long career, an older save and an interrupted transfer. For each proposed installation, test a cold launch offline after setup, an update with a save in progress and recovery after a failed update. Record actual device and browser coverage before promising support.

#### Review 36. Improve save and recovery visibility

**Status:** Partly shipped. Version 256 (I389, checks 4 and 403) added save status, bounded retries, export of unsaved work and recovery to a separate career. Recovery requires a playable earlier weekly backup from the same run. Keep today’s save writer until [V4.2 P3](INTEGRATION-PLAN.md#after-257) qualifies exact saves and maps these recovery paths. See I141, I264, I298, I347, I349, I350, I363 and I366. Coordinate with Reviews 02, 30–35, 35A and 38.

1. **Show whether progress is safe.** Put a compact status indicator on the main interface. Distinguish Saved, Saving, Unsaved changes and Save failed. Flag low storage and available recovery copies separately. Keep successful saves quiet. Make failures conspicuous, accessible to screen readers and visible across tabs in the game until resolved. A failed or cancelled operation must never display a success message.
2. **Date the last successful save.** On demand, show the real date and local time of the last confirmed write, time since that write, the in-game date and week it captured, storage location and number of usable recovery copies. Keep the last successful time unchanged after a failed write, a reload or an unchanged save. Show the latest failure and any work at risk. Label missing timestamps on older saves as unknown.
3. **Expand Load Game.** Retain the grouped list, poster and one-press Continue. Put the promotion and emblem, mode or campaign, territory, difficulty, in-game date, save time and resume step within easy reach. Expand for elapsed years and weeks, cash, champion, Prestige, shows promoted, last major event, version, file size and recovery copies. Distinguish the current autosave, named saves, checkpoints, backups and alternate careers, including on a phone.
4. **Add a Recovery Centre.** Compare recoverable copies with the active career before restoring. Show which week, decisions and unfinished booking each contains. Offer the latest validated copy after an interruption, restoration of an earlier week, opening a separate career, export of the original damaged file where readable and a supported repair where available. Preserve the current valid save before replacement. If there is no room for a safety copy, stop the replacement and offer export or storage management.
5. **Make backup retention configurable.** Retain three rolling weekly backups as Standard. Assess storage costs for Minimal (one), Extended (five) and Comprehensive (ten) before enabling them. Explain the retention scope for stories and individual promotions, the effect of Play Ahead and which copies will rotate out. Consider milestone backups before the annual flagship show, season close, major migration, replacement import and restoration. Show when backup creation fails even if the main save succeeds.
6. **Protect named checkpoints and alternate careers.** Let the player name a point such as “Before the Lamplight Classic” and keep it outside automatic rotation. Create Alternate Career starts an independent continuation with its own identity, autosave and subsequent history while preserving the original and the checkpoint. Label the source career, branch date and starting week. Keep past records intact and prevent duplicate campaign rewards.
7. **Validate before activation.** Identify the run, save format, game version and compatible content. Tell the player whether the file can load directly, needs conversion or cannot be read here. Preserve the original before conversion. Explain what can be recovered and what may be missing. Validate the result before switching games. Leave incompatible newer files and the last good save intact if migration, repair or storage fails.
8. **Guide transfers.** Add Transfer Your Game with export, instructions for locating and moving the file, an import preview and explicit confirmation of the destination. Explain that each website and browser keeps its own local saves. Use recognisable promotion, date and week filenames such as PQW_1954-10-18_Week42.payoff. Continue to accept existing JSON saves. Distinguish a career from the separate record of campaign victories and unlocks. Retain current import eligibility rules. Distinguish handing a download to the browser from confirming that a file was written.
9. **Use one portable format.** Under Review 35A, keep career data independent of browser storage, desktop files and platform services. Test transfer between compatible web, Windows, macOS, iPhone, iPad, Android and Steam builds as each becomes available. Carry over the unfinished decision, booking and simulation state as well as the historical records.
10. **Plan optional cloud saves later.** Defer online implementation until the commercial platform plan is further developed. Allow account-free local play. Explore automatic backups, manual synchronisation, offline changes, reconnection and recovery on a replacement device. If two copies have diverged, show both and allow both to be kept. Never silently overwrite either based on a timestamp alone.
11. **Provide storage management.** List individual save and backup sizes, total usage and remaining capacity where the platform can estimate it. Identify estimates clearly. Offer selective export and removal, with the space affected visible before confirmation. Never remove a named save or protected checkpoint automatically to free space.
12. **Act on failures immediately.** Offer Retry Save, Export Current Game, Manage Storage and View Recovery Options beside a failed write. Export the latest recoverable state in memory, including unfinished work. Retain protection against stale writes from another tab. Confirm before permanent deletion, replacement of newer progress, rollback or abandoning unsaved changes. Cancel must leave the active career and previous valid copy intact.
13. **Make reliability tests permanent.** At each major release, exercise earlier game versions, truncated and damaged files, failed writes and conversions, blocked or full storage, concurrent tabs, mobile interruptions, long Sandbox careers, rolling backups, protected checkpoints, branches and export/import round trips. Compare finances, wrestlers, title history, relationships, booked matches, historical records, eligible achievements and simulation state. Run the next week with the same decisions on equivalent builds and verify the same outcome.

**Delivery order.** Prioritise accurate status, safe writes, validation, recovery and portable exports. Then add storage controls, configurable retention, checkpoints and alternate careers. Keep cloud synchronisation a separate later project.

**First repair · blocked storage.** When writes and removals were denied, the [Version 251 writer](https://github.com/jtsmith509/payoff/blob/27283e39f3ef70c523ba309eb71a8ae66a7946b6/packages/web/src/slots.ts#L151-L164) tried the same backup repeatedly. The bounded probe stopped it after five writes and four failed deletions. A’s fix returned after one denied write with zero deletions. The writer retries only on a quota error, oldest eligible rolling backup first. It checks that the save and candidate are unchanged, verifies removal and limits attempts to the initial candidates. If space still runs out, eligible copies may have been consumed. Named saves and protected copies stay out of that pool. In the combined browser test the last save and backup stayed intact through a denied edit. The draft stayed on screen, and a later edit survived reload after access returned. Keep the 16 regression cases alongside 02’s opening checks.

**Save status and retry · shipped in Version 256.** A denied write shows the last known save beside the unsaved draft. Retry saved a 12-minute bout without altering the week, cash or log and restored focus to the minutes field. On reload the promotion retained its timestamp. Stories have no stored timestamp, so the time stays unknown until the next successful write. In two tabs, the stopped tab exported a 13-minute draft while the other tab’s 14-minute save stayed intact. Repeated attempts after a failed weekly write kept the same backup ID and advanced the week and log once. A successful backup still returns its ID if cleanup cannot list older backups. A refused write still fails. Keep the existing save format and retain the interrupted opening case from 02.

**Recovery · A · check 403.** The export kept the unsaved 12-minute draft while the browser still held 11 minutes. Cancellation returned focus. Creating a copy refused a full store without deleting anything. In both a story and a promotion, each career advanced a week while the inactive one stayed byte-for-byte unchanged. Each copy has its own run ID and key, a new promotion ID where applicable and no award eligibility. Earlier saves lack the optional local `recovery` metadata (year, week and creation time). The portable format is unchanged.

**Open:** The Recovery Centre, conversions, storage management, retention settings, protected checkpoints and guided transfers remain open. Cloud synchronisation is a later decision. Retain the mid-booking export, cancel and independent recovery tests for both modes. Extend the preview beyond validated, directly playable weekly backups. Verify the original survives a failed conversion, a second tab, a full device and backup rotation. Test a return from phone to desktop, an interrupted import, a cancelled download and a separate progress file. Verify the last good save remains usable and that no import, repair or alternate career grants an unearned victory.

#### Review 37. Create downloadable event posters

**Status:** the first printing shipped in Version 281 (I414). The Show File offers a public 2400 × 3200 PNG for the two-ink wall poster and the Classic’s deluxe bill. It marks a proof or an older reconstruction and keeps the advertised card after the show. Still open are individual circuit dates, more designs and formats, customisation, revised and results editions, other keepsakes, the scrapbook and voluntary sharing. See 44, 63, 76, 101, 111, D237, I202, I211, I214–I216, I265 and I324. Coordinate with Reviews 00, 01, 23, 24, 32–36 and 38.

1. **Add Download Poster.** Offer it from booking, the Show File, completed event reports and the historical event archive. Start with big Saturdays and the Lamplight Classic. Extend to individual circuit dates using the correct local card. Render a high-resolution image from the public bill independently of screen size. Include the promotion and emblem, event, town, hall, full date, admission, doors, bell time, portraits, main event, supporting bouts, title stakes, stipulations, visiting attractions and promotional lines where known. Exclude interface controls.
2. **Offer period designs.** Use the existing two-ink arena poster and the Classic's oxblood, aged gold and cream deluxe bill first. Add a single-ink local handbill, an ornamental championship special, opposing portraits for a grudge match, a visiting attraction feature and an illustrated commemorative edition. Follow the [approved art direction](art/README.md) for likenesses, paint, local colour and printing. Set variable names, dates, prices and results in type.
3. **Let players customise a proof.** Preview the design and colour combination, featured wrestlers, headline, supporting line, full bill or selected attractions, admission details, venue illustration, slogan and championship emphasis. Offer a custom promotional headline with a length limit, wrapping and a legibility check. Restrict selections to the relevant event. Keep the booking, official results and original printing unchanged.
4. **Suggest promotional headlines.** Use recorded challenges, public rivalries, previous encounters, announced title contests and visiting engagements. Offer a line such as “Radford demands revenge!” only when the record supports it. Carry forward I324's protection against repeating the same selling line on a bill. Avoid invented quotes, unannounced plans and unsupported claims.
5. **Separate the editions.** Mark an unfinished card as a proof. Preserve the **Advertised** bill exactly as issued. Offer a **Revised** edition after announced changes, retaining the original and its change-of-bill notice. After the show, use the actual participants, decisions and durations for **Results**, and verified public milestones for **Commemorative**. Make results opt-in on each share. Allow attendance, sellout status, public ratings and honours where available. Label older cards reconstructed from results and omit unknown facts.
6. **Reflect the town.** Give Port Quinlan bold metropolitan arena billing, Millbrook an athletic-club emphasis on competition, Fairview colourful personalities, Cedar Falls physical contests and grudges, and Lone Pine local favourites. Use the relevant hall and local landmarks under 111 while keeping the promotion recognisable across the circuit.
7. **Extend downloads to the other printed pieces.** Include tickets and stubs, official programs, newspaper advertisements, Courier front pages and clippings, publicity photographs, both sides of picture cards, title announcements, annual awards, yearbook covers and change-of-bill notices. Reuse the original dated material from the Show File, Courier and historical records.
8. **Keep one permanent scrapbook.** Extend the collection in Review 32. Browse by year, event, town, venue, wrestler, championship, rivalry or kind of memorabilia. Preserve original and customised printings separately, including names and portraits as billed, the design version, artwork references and chosen text. Retain enough information to reproduce each piece after a name change, retirement, reload or transfer without embedding a full-resolution image for every issue in the save.
9. **Provide suitable export formats.** Start with a high-resolution PNG. Add printable PDF layouts for US Letter and A4, then square, portrait and landscape images. Recompose each layout around the main attraction, full names and event information. Check margins, readable type, portrait crops and the final downloaded file. Consider larger print sizes after testing.
10. **Make sharing voluntary.** Preview exactly what will leave the game. Offer download, save to device, copy image, the device's share menu and plain-text card copy where supported. Keep a download option when sharing is unavailable. Handle cancellation and failure without publishing, altering the save or losing the player's selections.
11. **Keep the promotion prominent.** Add a discreet printer's credit such as “Produced with PAYOFF Wrestling · payoffwrestling.com” in the lower margin. Give the player's own promotion, event and wrestlers the principal billing.
12. **Export only approved public fields.** Build each piece from the public bill and any explicitly selected public results. Exclude planned winners, private finishes, hidden attributes, disputes, negotiations, salaries, internal forecasts, accounts, save identifiers and private scrapbook notes from the image, filename, metadata and copied text. Check that filenames, captions and optional decorations cannot spoil results on an advertised poster.
13. **Offer commemorative printings.** Recognise the inaugural show, first champion, first sellout, record crowd, first five-star match, historic reign, significant rivalry conclusion, retirement, anniversary and final career show when recorded. Link the offer to the event and let the player keep it in the scrapbook. Avoid duplicate offers after reload or revisiting a report.

**Delivery order.** Deliver a public, spoiler-free PNG from the existing Show File first. Add results and commemorative editions, preview controls, local designs and print formats. Connect the remaining memorabilia, scrapbook, milestone offers and sharing in stages.

**Open:** Use a main-event substitution to compare the original, revised and results editions. Confirm that the first still shows the advertised pair and the last names those who wrestled. Test a partial bill, long names, repeated feud premises, missing artwork, an older reconstructed card and a sold-out Classic. Inspect actual exports on a narrow phone, tablet and desktop and print at Letter and A4. Check for clipping, accidental spoilers and private information. Reopen the original after a name change, a career transfer and a design update. Test a cancelled share, unsupported clipboard and failed download.

#### Review 38. Introduce shareable booking challenges

**Status:** Accepted. Begin with reproducible offline challenges, shareable codes and links, and comparative scorecards. Extend to recurring official challenges, player-created scenarios, memorabilia and separate friendly and competitive formats. Defer online rankings until results can be verified independently. Implementation is pending. See 31, 32, 37, 42, 98, D162 and the [plan for comparing runs](RECORDS-PLAN.md#later-comparing-runs). Coordinate with Reviews 01, 02, 30, 31, 35, 35A, 36, 37 and 39.

1. **Share the same opening.** Offer Create Challenge, Copy Code, Copy Link and Enter Code. Show a preview before starting. Reuse the existing run record and scenario setup. Specify the campaign or mode, territory number, opening version and date, starting roster and contracts, cash, promotion philosophy, venues, championships, active rivalries, difficulty, duration, permitted rules and objectives. Include engine, economy, draft pool, content and scoring versions where applicable. Recreate and check the opening from supported settings, including actual draft picks when needed. A territory number alone cannot capture all those choices.
2. **Offer focused contests.** Start with Road to December under its existing victory conditions. Add Best Booker for card quality, Biggest Draw for attendance, Box Office King for profit, Save the Territory for financial recovery, Build a Star for wrestler development, The Perfect Rivalry for a feud and its conclusion, Championship Prestige for building a title, Local Hero for developing a town's following and The Underdog for a restricted roster. Define the target and how to measure it before play.
3. **Support different lengths.** Offer one event, four, eight or twelve weeks, a full season and eventually multiple seasons where the objective fits. State the first and last dates, which performances count and how an early closure is treated. Give single-event players a ready-to-book card and enough context to make an informed decision.
4. **Run a recurring PAYOFF Promoter's Challenge.** Publish a weekly booking problem and a monthly management exercise. Examples include replacing an unavailable attraction at Millbrook Armory and rebuilding attendance in Port Quinlan over twelve weeks while staying profitable. Keep an archive with the original dates, rules and targets so players can revisit earlier challenges. Start with challenges bundled with the game, playable without accounts or a live competition service.
5. **Let players create challenges.** Provide a controlled editor for territory, cash, roster restrictions, difficulty, duration, championship circumstances, permitted match types, required wrestlers, financial and attendance targets and secondary goals. Check conflicting rules, unavailable wrestlers, venue capacity and calendar feasibility. Require a playable opening and offer a test run. Later allow isolated historical situations from a career using only the facts needed to start the challenge. Keep the original career untouched.
6. **Compare scorecards.** Show objective, target, actual result, margin and verdict, then compare total and average attendance, sellouts, profit, average and best match ratings and successful rivalry conclusions side by side. Use the Books' accounting and the campaign's official ratings. Distinguish cash change from profit. Explain which matches, shows and dates counted. After completion, allow voluntary comparison of selected booking decisions without revealing the other player's strategy in advance.
7. **Publish fair scoring rules.** Set the primary measure, qualifying conditions, secondary measures, tie-breaks and treatment of exact ties before the first decision. Apply Review 31's official campaign verdict. Compare results only under matching openings, difficulty, scoring windows, material simulation rules and permitted assistance. Clearly label different conditions and keep them out of the same ranking. Show when a rebuilt or older attempt cannot be compared reliably.
8. **Separate friendly and competitive play.** Allow reloads, checkpoints and unlimited retries for friendly attempts. For a later competitive format, state the retry, delegation and assistance rules in advance, preserve decision histories and restrict replacement by unrelated saves. Allow a genuinely interrupted attempt to resume without advancing twice. Label locally supplied results as unverified. Keep competitive restrictions out of ordinary career play.
9. **Print invitations and results.** Use Review 37's designs for challenge posters, invitations, completion certificates and comparative results. Include an optional QR code, readable challenge code and discreet PAYOFF credit. Preview the exact invitation or selected result before sharing. Keep results and future decisions out of the default invitation. Offer a text alternative.
10. **Keep personal records.** Retain challenge identity, attempt history, completion, scores, personal bests, difficulty, official participation and challenge honours. Link a finished attempt to the decisive events and the player's own booking choices. Allow replay from the same opening and comparison with earlier attempts. Give each attempt a separate identity and count a resumed attempt once.
11. **Defer public leaderboards.** Evaluate voluntary weekly, monthly and all-time boards for official challenges, display names and downloadable winning scorecards only after the offline system works. Independently verify completed results before accepting public rankings. Keep local comparison available without an account or a server.
12. **Protect careers and private information.** Validate the code or link, required content, supported versions and opening before creating an independent position. Explain damaged or incompatible invitations without changing Continue, autosaves, drafts, checkpoints or earned features. Exclude private save identifiers, account details, notes, unrelated progress, concealed ratings, planned outcomes and future bookings. Preserve campaign eligibility and prevent unintended unlocks from challenges or imports.

**Delivery order.** Prove Road to December from a shared opening through to a local scorecard first. Add categories, durations, recurring challenges and personal records, then the editor, historical situations and printed invitations. Test competitive play and verification before considering an online service.

**Open:** Start Territory 2 on Easy from a code and a link in two fresh sessions. Confirm matching rosters, contracts, cash, rules and objectives, then identical results for identical decisions on compatible builds. Change one finish and inspect the independent outcomes. Test a draft with different picks, an impossible objective, ties, folding, a cancelled preview, a damaged code, an incompatible build, interrupted play and a transfer between devices. Verify that a career already in progress survives the entire sequence and that no invitation or scorecard leaks private information or awards unearned progress.

#### Review 39. Improve the public website and search visibility

**Status:** Accepted for development and launch planning. Keep the current playtest indexing restrictions until the owner explicitly authorises public discovery. Keep beta access protected throughout. Implementation is pending. See [Hosting](HOSTING.md), I150, I232 and I279. Coordinate with Reviews 00–02, 35, 35A, 36–38 and 40.

1. **Keep the game immediately playable.** Retain the illustrated, single-screen PAYOFF splash page and Review 01's persistent Play Road to December button, including for returning players. Preserve Continue, draft recovery, Load Game and the existing demo links. Offer secondary navigation to About, Features, Campaigns, Screenshots, How to Play, Development News, Community, FAQ and Support. Keep the route back to the demo clear on every page.
2. **Explain the job.** Use the approved Port Quinlan Wrestling setting and 1952 date. Suggested website headline — “Five towns. One promotion. Your reputation.” Describe signing wrestlers, building rivalries, negotiating contracts, booking finishes and keeping the territory profitable. Explain the twelve-week challenge of selling out Memorial Hall and settling a feud at the Lamplight Classic. Identify the free browser demo and lack of a required account or download. Retain Review 01's approved cover copy.
3. **Write useful search listings.** Suggested homepage title — “PAYOFF Wrestling – Pro Wrestling Booking & Management Simulator”. Suggested description — “Run a 1952 wrestling promotion. Book matches, build rivalries, manage contracts and fill arenas across a five-town territory. Play the free browser demo.” Give each public page a distinct title, description and heading. Use natural language about fantasy booking, wrestling management, territory simulation and browser play where relevant.
4. **Prepare the site for discovery.** Serve meaningful HTML before the game loads. Return real text at /robots.txt and XML at /sitemap.xml instead of the game document. Provide canonical URLs, accurate VideoGame structured data, useful image alternatives and genuine error responses for invalid addresses. Review deployed indexing headers for each route. Include only approved public URLs in the launch sitemap. Keep restricted pages, tester tools, saves and private or personalised links out of discovery. Plan Google Search Console and Bing Webmaster Tools verification for launch.
5. **Show real gameplay.** Build a captioned gallery covering the Office, booking, roster, Talent Files, rivalries, titles, circuit, finances, live matches, Courier, posters and record books as each becomes available. Use current screenshots with the relevant decision explained. Include desktop, tablet and phone examples, accessible descriptions and lightweight previews. Check images for personal or private save details.
6. **Explain the major features.** Give prospective players concrete examples of promoting, booking cards, developing rivalries and wrestlers, managing towns, balancing the books and building a recorded history. Include real game images, an example decision, its consequences and a direct route to play. Publish pages as those features become available.
7. **Give each campaign a public description.** Lead with Road to December. Include a poster, premise, opening circumstances, objectives, difficulty, estimated playing time and featured mechanics. Distinguish what is available in the public demo from other releases and show only playable routes for the visitor's build.
8. **Maintain a development journal.** Publish dated release notes, historical research, design choices, fictional personalities, artwork, balancing changes and responses to feedback. Distinguish shipped features, work in progress and longer-term ambitions on the public roadmap. Avoid speculative release dates.
9. **Prepare a press and media kit.** Supply approved PAYOFF logos, promotional artwork, high-resolution screenshots, sample event posters, short and long descriptions, feature summaries, public developer contact and official links. Add video and store links when available. State permitted uses for each downloadable asset and keep internal reference art out of the kit.
10. **Tailor link previews and community material.** Extend the existing social image and metadata to campaigns, articles and approved official challenges. Use period advertisements under Reviews 37 and 38. Give each preview a public title, description, image and image alternative. Exclude spoilers, private notes, save data and individual progress. Check real shared links before launch.
11. **Answer practical questions.** Explain supported devices and browsers, local storage, backup and transfer, difficulty, objectives, historical research, the fictional roster, bug reporting and feedback. Put essential save guidance within reach before a long career starts. Distinguish supported platforms and confirmed availability from future plans.
12. **Prepare commercial distribution.** Allow for Steam wishlist and purchase links, Windows and macOS requirements and downloads, price, release news and a demo comparison. Add mobile store links only for confirmed releases. Keep unavailable products and inactive purchase controls out of the current demo experience.
13. **Limit analytics to useful, disclosed measures.** Consider aggregate visits, sources, device groups, demo starts, first-week and campaign completions, return visits, challenge participation and future store referrals. Minimise collection, explain measurement and apply appropriate consent choices. Exclude personal save contents, identifying challenge data and private player information. Keep the demo usable without analytics.
14. **Protect existing players during migration.** Test payoffwrestling.com and www.payoffwrestling.com separately, along with existing demo links and bookmarks. Saves belong to the origin that created them. Before any redirect or consolidation, provide a tested way to reach and export the original game and import it on the destination under Review 36. Keep working game and challenge links distinct from informational routes. Verify returning players can resume a saved week and unfinished draft.
15. **Stage the launch.** Prepare the website, metadata and materials during development with the current noindex and nofollow policy intact. Only after explicit owner authorisation, allow indexing for selected public URLs, submit the sitemap and check search and social presentation. Keep beta authentication in force. Introduce store integrations, sales material and commercial announcements separately when ready.

**Delivery order.** Protect existing links and saves first. Build the public information pages around the persistent demo, then prepare search files, screenshots, support, press and community material. Test the deployed routes before enabling public discovery. Treat commercial launch as a later milestone.

**Open:** Verify fresh and returning visits on desktop, tablet and phone, including a save on each hostname and a pending draft. Test the demo, Continue, export and import, an old bookmark, a challenge link and an invalid URL. Inspect the HTTP status, content type, metadata, canonical link, preview image and indexing directives for each route. Confirm the crawler files return their intended contents, private pages remain protected, analytics can be declined and no unapproved route becomes indexable. Record the owner's approved URL list before changing discovery settings.

#### Review 40. Establish a consistent historical brand identity

**Status:** Partly shipped. Option C covers the PAYOFF Brand and Design Guide, a complete set of brand assets, reusable interface and print components, guidance for future eras and a standing review for every release. B drafted a first guide and mobile audit against Version 251. The owner approved [six design decisions](superpowers/specs/2026-12-21-design-review-40.md#owner-calls). Version 258 (I391, `art.test.ts`) shipped the wide Classic lettering. The remaining layouts need implementation and checks. Build on 76, 99, 101, 110–113, D151, D183, D237, the [art direction guide](art/README.md) and [writing guidance](TEXT-PLAN.md). Coordinate with Reviews 00, 01, 23, 32–35, 35A and 37–39.

**Standing design direction.** Continually move away from the generic fonts, interchangeable layouts and colour combinations common in automatically generated interfaces. For each changed surface, identify the job and its period reference, compare the current version with a more specific treatment and record what improved. Revisit inherited defaults as well as new work. A parchment background alone does little for a screen still built from identical rounded panels. Keep proven controls, readable text and the player's way back familiar.

1. **Keep one register of names.** PAYOFF is the displayed title, Payoff Wrestling the full game name and payoffwrestling.com the public address. The 1952 opening uses Port Quinlan, Port Quinlan Wrestling (PQW), Port Quinlan Memorial Hall, The Port Quinlan Courier, the Lamplight Classic and Stan Colter. Extend the register to titles, towns, publications, stations and recurring characters. Follow Review 00 for existing saves, custom names and stable internal identifiers. Use the Tidewater Circuit as confirmed in I383.
2. **Prepare the wordmark package.** Preserve the existing condensed PAYOFF lettering. Supply title, horizontal, compact icon, square avatar, single-ink and reversed versions, store artwork and a small printer's mark. Specify clear space, minimum sizes, permitted backgrounds and examples at phone, print and storefront sizes. Keep the promotion's emblem and billing foremost on its own paperwork.
3. **Assign colours a purpose.** Record today's cream paper (#F1E8D4), light stock (#F8F1E1), navy ink (#1C2742), rust (#A2312A) and gold (#B8892C) as the starting palette. Reserve oxblood (#582A33), aged gold (#C6A15B) and cream for the Classic. Derive new combinations from a specific venue, ink, paper or broadcast reference. Review both themes, financial signs, warning symbols, focus and contrast. Avoid interchangeable purple gradients, glowing accents, generic navy dashboards and uniform beige washes. Use words and symbols alongside state colours.
4. **Review type by role.** Inventory Big Shoulders Display for the wordmark and bills, Public Sans for controls, IBM Plex Mono for figures and Georgia or an appropriate newspaper serif for editorial text. Treat these as the current baseline. Compare alternatives against real uses such as a tall fight bill, a dense sports column and a ruled cash ledger. Keep the approved wordmark. Evaluate distinctive letterforms, small-size clarity, long billed names, tabular digits, fractions, currency, loading cost and licence terms before adopting a face. Document sizes, leading, spacing, fallbacks and print behaviour.
5. **Carry the approved paintings across media.** Use all four D237 references. Millbrook establishes place and light, the Stroud–Slade strikes establish contact and likeness, and Channel 6 establishes expression. Preserve gouache strokes, restrained colour, period clothing, convincing anatomy and consistent faces from portraits to ringside action. Check the crop in motion, as a still, at roster size and in print. Keep full-size reference art separate from production assets.
6. **Let the task determine the layout.** Give Home a working desk, the Office letterhead and contracts, Talent a personnel file, booking a running order, Feuds a dated dossier, Circuit an illustrated itinerary, Books ruled columns and Records an almanac. Use a newspaper hierarchy for the Courier, station titles for television, painted action for shows and formal lineage records for championships. Share buttons, navigation, focus handling and document components. Avoid repeating a centred headline, oversized statistics, floating badges, equal tiles and decorative gradients across unrelated screens.
7. **Give promotions their own material.** Use PQW as the first complete example with crest, initials, colours, slogan, stationery, contract, ticket, handbill, title presentation and station identification. Allow future custom promotions to supply their identity without changing the game's controls. Work with the existing Millbrook effort under 111 to develop local character across the five towns.
8. **Maintain a period glossary.** Use promoter, booker, territory, dressing room, house, gate, main event, championship and publicity where they fit. Show civil dates and consistent currency and minus signs. Use concise present-day language for accessibility, support, storage and device controls. Respect the existing copy rules for wrestlers in both divisions and use fictional people, promotions and venues.
9. **Give each writer a voice.** Put facts on the screen and explanations within reach. Let Stan make a practical judgment, the accountant reconcile the figures, the Courier editor report public decisions and the columnist dispute their merits. Give correspondents local knowledge, wrestlers personal priorities and television representatives commercial concerns. Protect private Office information under Review 32. Keep approved wording where it applies.
10. **Keep a dated reference file.** Document sources and examples for attire, holds, equipment, ring construction, halls, travel, television, printing, advertising, admission, contracts, correspondence and everyday business practice. Record which details are historical, fictional or simplified for play. Check rights and credits before distributing any typeface, picture or promotional asset.
11. **Unify public materials.** Apply the guide to the website, social previews, store pages, press kit, videos, development journal, challenges, exports and future application icons. Retain “Every feud. Every card. Every crowd.” and “Five towns. One promotion. Your reputation.” as candidate lines. Show a current example of the game at each size and avoid claims about unavailable features.
12. **Separate the game from the era.** Preserve PAYOFF, its core interaction patterns, readability and management principles. Give 1952 its own documented typography, publicity, broadcasts, architecture, appearances, belts, photography, tickets and office equipment. Keep these replaceable for future eras without redrawing existing career history or committing to an era expansion.
13. **Review every visible change.** Keep a single versioned guide and examples in the repository. Each coding chat should cite its reference, show before and after at actual size, name a generic treatment removed or a deliberate choice retained and explain the effect on play. Check both themes, keyboard focus, large text, 44 × 44 touch areas, at least 4.5:1 text contrast and layouts from 320 px through tablet and desktop. Review representative screens, print exports and public assets together before a major release. Record remaining inconsistencies and reuse successful solutions in the next pass.

**First design evidence.** B tested five screens in both themes at nine Chromium viewport sizes. Keep the booking and cash-ledger studies as proposals. At 390 px the proposed main event fits above the dock. It still needs scrolling at 320 px. Keep the Books jump links reachable. The original gold Classic title reached only 3.50∶1 on the painting. Version 258 uses cream lettering on an oxblood wash with gold rules. Across five widths the lowest contrast was 5.63∶1 on paint and 7.29∶1 on the flat bill. Long names reached 5.39∶1. The stacked sheet below 750 px of available width remains open.

**Continuing standard.** Use Old Standard TT for the Books and Courier names, IBM Plex Mono for money and Big Shoulders for billing and section heads. Give Home a dated work sheet, Books a ruled ledger and the Courier a lead story. Keep urgent costs and conflicts on the card and the explanation behind Why. Check light paper against the dark desk on a real phone. Preserve visible focus, 44 × 44 px touch targets, text contrast of at least 4.5∶1 and readable enlarged type at 320, 390 and 430 px.

**Delivery order.** Use the approved comparisons of the cover, booking sheet, Books, Courier and Classic poster to finish the guide and shared components. Extend the assets to promotions, publicity and other platforms as each surface is touched. Keep the review active throughout development.

**Open:** Test a long wrestler name, a negative balance, a change of bill, a busy sports page and a custom promotion. With headings covered, can a player distinguish the Office, booking sheet, newspaper and ledger and find the next action? Compare Millbrook with another town, a weekly show with the Classic, and a 1952 keepsake with the public website at phone and desktop sizes. Inspect a real export when Review 37 is available. Check that a save warning remains obvious and that a future-era style could change without losing the PAYOFF identity.

### 119. Script the beats of an individual match

**Status:** Deferred for a future design review. The owner wants an optional mode for scripting individual matches eventually. There is no target release. Review 20 can ship independently. See 83 and 117 / Reviews 20–21.

Let the promoter eventually lay out an ordered sequence of moments within a single bout, such as an early advantage, a cutoff, a comeback, a near fall and the finish. Keep this optional alongside broad phase instructions and delegated matches. Leave the detailed editor and simulation changes for that later decision.

**Open:** Decide the level of detail, which moments the wrestlers can improvise, how a script interacts with timing, cooperation and unexpected events, and how the show and results will reflect what actually happened.

### 120. Every feature is a storyline and a Promotion Mode unlock (raised 2026-12-22)

**Status:** Raised. The owner's rule: every feature beyond base singles matches (championships, television, touring stars, women wrestlers, tag teams and whatever comes later) needs a storyline that introduces it and wiring into Promotion Mode, so winning that storyline brings the feature to the next promotion. Build out more storylines to cover them.

Where each feature stands at Version 268:

| Feature | Storyline | Promotion Mode |
|---|---|---|
| Championships | The First Champion; The Vacant Belt | Unlocked by winning The First Champion (D236) |
| Television | Channel 6; The Television Bids | Open to every promotion for now |
| Touring stars | Road to December | Open to every promotion for now |
| The December budget and the Classic | Road to December | Open to every promotion for now |
| Added Saturdays | Three Saturdays | Not listed |
| Women wrestlers | None | Not listed; check what the draft offers |
| Tag teams | None; not built | Not built |

**Open:** Decide the storyline and the unlock for each feature, the order, and what an unlock changes for a new promotion. 98 already lists the other five stories as career introductions. Write new storylines for features without one, starting with women wrestlers and tag teams (100 E, 14, 34). Apply the same rule to later features: mask and hair matches, a rival promotion, television's later eras.

### 125. A wrestler generator for endless distinct characters (raised 2026-12-22)

**Status:** Raised for design. The owner wants a system that generates an unlimited number of unique characters by combining names, sides, nicknames, origins, backgrounds and more. Each character should feel distinct and true to life, and new to the player unless the player has met them before.

The parts a character could draw on: legal name and ring name (3), nickname and billed persona, side, hometown and family origin, upbringing, work before wrestling, how they broke in, build and look, ring style and signature move (64), temperament, ambition, habits and ways of talking, ties to other wrestlers, and the portrait.

Rules to start from:
- Combine at the level of a life, not a list. The parts must agree with each other, with the era and with the 1950s territory business.
- Avoid near-duplicates within a world and across careers. A deliberate return is allowed, such as a veteran the player knew in an earlier promotion.
- Keep a person's identity separate from the billed persona and from how the crowd receives it (3).
- Never use real people. Give both divisions the same depth. Stay seeded and stable across reloads.

**Open:** How to measure "unique" (a distance between two characters), how much hand-written material it needs, how ratings and pay follow from the life (118), and how it feeds the draft and the roster introduction (121, 122). Builds on 3, 117's biographies (Review 07), the curated recipe pool and the portraits.

### Talent follow-ups (from D164, 2026-12-04)

**Status:** partly built — the opening note is built (I283); the other follow-ups are ideas · D164, `docs/TALENT-PLAN.md`

- **A separate microphone skill:** Talk is one grade, used in the ring and on the microphone. Split it only when a scenario needs an elite talker who can't work.
- **Novelty for repeat attraction dates:** once a world lets attractions come back, test whether a repeat appearance loses its premium (a visitor's tour) or keeps it (a true giant).
- **Weight-limited championships:** a cruiserweight or light heavyweight belt's limit belongs to the belt's eligibility, not the wrestler's style.
- **Specialists in other eras and promotions:** the talent mix by scenario is a design choice for each era as it's authored.
- **Watch the elite tentpole 5★ rate:** after the speaker's promo (I194) it reads 10.1%, at the floor of its 10–25% target. Most of the drop is run-to-run swing, but read it again once step 3's specialists land.
- **Opening note (built, I283):** the year from scratch opens on the booker's short note; the cold start, feuds and finish flavor moved to the price, the Feuds page and booking. Apply the same rule (explanation where it changes a decision, flavor where it marks a consequence) to the other scenarios' takeovers as they're revisited.

### 131. Rival promotions, more towns, and a different map in every world (raised 2026-12-23)

**Status:** raised. Needs the owner's design before anything is built.

The owner wants a second circuit, or a circuit that varies from world to world by having more towns than it needs. They also expect the game to need a rival promotion, or several. The two are one idea: once a rival exists, the player can choose to run it, and today's circuit becomes the competition. Then towns can be mixed and matched between worlds, "so each world is truly unique."

**How the parts fit:**
1. **A pool of towns.** More towns than one circuit uses, each with a hall, a size, a night, a temper and a page. A world deals out which ones are on your road.
2. **A rival with its own office.** It has its own towns, roster, booker and money, and runs shows every week whether or not you're looking. You meet it when it bids for a wrestler, runs a town near yours, or takes a Saturday you wanted.
3. **Either side of the map.** Any promotion the game can run can be played, with the others run by the computer.
4. **A different map each time.** Which towns, which promotions, who holds which town and who already hates whom.

**What it builds on:**
- [Towns with tastes](superpowers/specs/2026-12-23-town-tastes-design.md) (123, step 6) already deals each town a different love and hate in every world.
- The computer's offices already book, hire and price for themselves, because every test season is played that way.
- Television Bids and Three Saturdays each add a sixth town for one story.
- "A second circuit with one difference" in 53 and the wider talent market in 88 are smaller versions of parts 1 and 2.

**To settle first:** what a rival does to you in the first ten weeks; whether you can take a town from it or lose one; how much of its business you can see on each difficulty; and how a phone shows two circuits. Several offices also make each week slower to run, so measure that before designing the screens.

**A sensible first step:** one extra town per world, drawn from a pool of eight, on today's single circuit. It proves the pool, the art and the pages without needing a rival.

**From 52** (2026-12-24): a second circuit with one difference first, smaller regular halls and a scarce large Saturday date, before any change to the number or order of shows. And a monthly wrestling magazine with one cover story and a short page on the other territories. The full notes are in 52.

### 142. Shoot: who could win a real fight (raised 2026-12-23)

**Status:** open, for later. The owner: "It's not needed right now, but as we get deeper into national championships, other territories and a national alliance, it will be a relevant metric."

**The idea:** a "Shoot" or "Hooker" grade, for who can really wrestle. A champion who defends the belt in other people's territories needs to be someone who can't be beaten for real by a local who decides not to follow the plan.

**What exists**
- "Legit" is already planned in the television and leverage work (`docs/LEVERAGE-PLAN.md`, slices 4 and 5; D178). It's meant to be tried in The First Champion before it goes on every wrestler's card. This item carries that part from now on.
- A wrestler can already refuse the finish in the ring, about once in five years per territory. Who could win a real fight has no part in it.
- Item 18's carnival prequel calls for the same skill, and item 6 warns against one toughness grade that decides everything.

**Direction**
- **Name:** the grade is "Shoot". "Hooker" was the word for the most dangerous few, and most players won't know the wrestling meaning, so keep it for a rare line in a wrestler's file, with the meaning beside it.
- **What it does:** protects a champion away from home, makes other offices and the alliance accept a champion, and decides who comes out on top when someone breaks the finish.
- **What it doesn't do:** raise a match's stars, sell tickets by itself, or make anyone trustworthy. The most dangerous person on the roster can also be the least cooperative.
- **The choice it makes:** the best draw against the champion nobody can take the belt from.
- **Where it comes from:** background first (140). Amateur wrestlers and carnival hands lean high. It needs its own hidden trait, so that Ring doesn't already tell you.
- **What you know:** the office's guess, which gets surer when something happens. Champion level shows only the background and the stories.
- **Lay the ground now:** when 140 gives wrestlers a background, save it with the wrestler. This grade can then use it later without changing anyone.

**When:** with the first national title or outside office that books your champion (131, 51's slice 5). Until then it would be a number that does nothing.

**Ties:** 6, 18, 49 and 60, 51, 98, 131, 140, 141.

### 139. A share of the gate you set (raised 2026-12-23)

**Status:** release 1 shipped in Version 295 (I428, [Q24](queue/Q24-living-market.md) and [Q25](queue/Q25-living-market-page.md)). New Promotion Mode careers have a living market and names that draw. [Measurements](MARKET-REPORT.md) and [the page report](queue/reports/Q25.md) cover the owner's [approved design](superpowers/specs/2026-12-23-talent-market-design.md). This item takes over the wider market in 88. Release 2, the share of the gate (Version 296, [Q50](queue/Q50-gate-share.md)), is built and switched off: a player who keeps swapping for bigger names earns about $29,000 more over two years than the best steady share. [Q50's second look](SHARE-REPORT.md) found it's the new rule, not the market: under today's pay the same player loses to the ordinary office in 33 of 40 territories. A price for breaking a deal shrinks the lead, and by the time it's gone it has closed offices that did nothing unusual. **Shelved by the owner on 2026-12-24 (D239)** until rival promotions arrive (131): pay stays as it is. The branch `queue/q50-gate-share` is kept.

**Speed (Version 321, I454).** In [14 paired Q56 rounds](queue/reports/Q62.md) the living week fell from 3.61 to 3.08 ms of main-thread CPU time, a median saving of 13.6% per round. The older market sped up too. Against that faster week the living market still cost 18.1% extra in a separate 16-round comparison, above the 15% target. See 154.

**When it comes back:** release 2 lets the player set the wrestlers' share of the gate. [Q50](queue/Q50-gate-share.md) and [Q51](queue/Q51-gate-share-page.md) follow [the Version 296 plan](superpowers/plans/2026-12-23-gate-share.md).

**What the owner asked for**
- Hiring and firing from day 1.
- A pool that doesn't dwindle: new wrestlers turn up at random, and others sign elsewhere and leave. "Only having one mediocre wrestler left after a few months doesn't work."
- New wrestlers coming in, "especially to experience booms and busts".
- "The primary budget constraint needs to be a percentage of the gate allocated to wrestlers." That share is a hard cap on the points you can promise. Guarantees then have to be balanced against costs, revenue and margin.

**Before release 1** (100 worlds, two years, the computer running the office; economy 1, whose pool rules are the same)
- The pool opens with the 14 wrestlers nobody drafted. They leave between weeks 6 and 16, best first (`DRAFT.LEAVE_FROM`, `LEAVE_TO`).
- After that, newcomers arrive at 0.4 a week and stay eight weeks (`ARRIVAL_SCHOOL_RATE`, `ARRIVAL_OTHER_RATE`, `UNSIGNED_WEEKS`). All of them are beginners with no Star Power.

| Week | Free agents, middle world | Worlds with two or fewer |
| --- | --- | --- |
| 1 | 14 | 0% |
| 10 | 12 | 0% |
| 14 | 7 | 0% |
| 21 | 3 | 49% |
| 52 | 3 | 41% |

- From week 17 on, the best free agent is no better than anyone on the roster 54% of the time, and better than half of it under 1% of the time.
- Signing and releasing already work in week 1, at the Office (browser check 356). The booker suggests nothing until he has four weeks of results.
- Someone you release leaves the game. They never go back on the market.
- The limit is a fixed 75 points, 1% of the gate each. In the owner's week 21, pay came to $8,255 on a $13,511 gate, 61%.

**The history, as far as search excerpts show** (the pages themselves weren't read)
- Promoters usually set aside 30 to 40% of the gate for wrestlers, and Fred Kohler set aside 60% ([Pro Wrestling Stories](https://prowrestlingstories.com/pro-wrestling-stories/1950s-wrestling-gimmicks-changed-business/)). That's one website, with no source given.
- The undercard was usually paid a flat fee. Main eventers were usually paid a share of the gate ([an LSU dissertation](https://repository.lsu.edu/cgi/viewcontent.cgi?article=3328&context=gradschool_dissertations)).

**Three ways to run the market**
1. **Top it up.** Keep about a dozen on the list, replaced at random. Simple, but it feels like a shop.
2. **A living market (recommended).** About a dozen on average, swinging between a rich stretch and a thin one. Everyone has a reason to be there and is only around for so long: a name between territories, a veteran on the way down, a beginner, someone you let go. The good ones get signed first.
3. **Real rivals with real rosters.** The truest version. It needs 131 first.

**The share of the gate**
- You set it, between about 30% and 60%, starting at 40%. Points can never add up to more. Raising it brings bigger names to the market and costs you on every show. You can't lower it past what you've already promised.
- The points wrestlers ask for come down to fit, since a fixed 75 is more than even Kohler's figure.
- The lever: points for the names who draw, flat money for the undercard. Version 271's trade between guarantee and points already works per wrestler.
- **Measured on 2026-12-23** (a throwaway copy, 16 worlds, two years): with Star Power selling what it sells today, 30% is best in all 16. Star Power barely sells tickets: 200 more for the whole roster raises the gate 3%. With names that draw (11%) and guarantees that fall as the share rises, a steady office does best at 50% in 9 worlds and at each other share in 2 or 3. An office that keeps swapping people for bigger names does best at 60% in 15.

**Booms and busts, two kinds:** stretches when the market is rich or thin, and newcomers whose future is uncertain, so a few become stars and most don't.

**Ties:** 70 and 88 (money and hiring), 108 (the 75 points), 131 (rivals), 134 (Star Power's name).

**From 118** (2026-12-24): trade offers at renewal, on raises or for later hires, and any change to sandbox or storyline pay.

### 188. Two opponents with the same numbers shouldn't be the same opponent (raised 2026-12-24)

**Status:** raised, for later. A second engine audit, before rival promotions (131) add a new set of wrestlers to face.

The owner: "We also need to make sure, at some point, the styles and personalities of the wrestlers all interact. A wrestler facing Opponent A and Opponent B might have different outcomes, despite A and B having similar stats, because of other factors like style or background. It shouldn't dominate, but I think we'll need to do an engine audit at some point, focused on whether we have enough variables, the right variables, and whether they interact properly as the game matures."

**Where the game stands** ([the first audit](ENGINE-AUDIT.md), on Version 273, item 128):

- **Two like opponents already differ, mostly by luck.** Each pair gets a hidden draw when they first meet, and it sets most of how hot their feud can run. Talk and Look explain only 3.5% of the spread. The player can't see a reason for it, because there isn't one.
- **Ring styles barely show.** Three pairs of styles suit each other (Brawler and Technical, Technical and Aerial, Power and Aerial), for about 5% of a match's quality. That changed the printed rating in 5.9% of matches. Every other pairing gets nothing, and no two styles clash.
- **Personality is hidden.** Ego and loyalty decide who refuses to lose, who asks for more money and who leaves. How much two wrestlers like each other moves a match by 0.06★ at most.
- **Background is only words.** A former strongman and a former schoolteacher with the same grades wrestle the same match.

Towns with tastes came later (Version 285). They do read styles, so a town that wants a fight is one place where Opponent A and Opponent B differ.

**What the audit should answer**

1. For one wrestler against pairs of opponents with matching grades: how far apart are the rating, the heat and the gate, and how much of that has a reason the player could name?
2. Which facts about a wrestler change nothing? Give each one a job, or stop showing it as if it mattered.
3. Which are missing? Candidates: styles that clash, size against speed, two egos in one main event, a shared past, experience beside a beginner.
4. Do two or more of them ever combine, or does each act alone?

**The limit:** these are a nudge. The better wrestlers in the better spot should still have the better match. Set the largest share they may explain before changing anything, and check that no one type of roster wins more for it.

**Fits with:** 140 (Ring, Talk and Look, and clear types), 142 (who could win a real fight), 125 (a wrestler generator), 129 (stories need reasons to tell).

### 189. Build the career database (raised 2026-12-24)

**Status:** the design is finished and the plan is written. The work stopped on 20 December, after the first trial, and nothing from it is in the game. It had no backlog entry until now. The next step can start whenever the owner wants it.

The owner: "Is the new database design complete? If so, is its implementation on the road map? If not, is completion on the road map?"

**What exists**

- **The design:** [V4.2](superpowers/specs/2026-12-20-world-history-v4-2-design.md), frozen on 20 December. It settles all the conditions from the V4.1 review.
- **The order of work:** [eight phases, P0 to P7](superpowers/plans/2026-12-20-world-history-roadmap.md), and [Track 2 of the integration plan](INTEGRATION-PLAN.md#track-2--world-history), which the owner approved the same day.
- **The trial:** test code on the branch `study/history-on-255` that saves the same career in a desktop database and in a browser one, then interrupts it at seven points. It has never been written up as a result, and it's pinned to Version 255.

**Why it matters, and how soon**

- Today's saves have room: three careers of eight years each, with their backups, use about 57% of what the browser allows ([Q66](queue/reports/Q66.md)).
- Saves aren't the main reason, then. The record book, year ends, feud files and accounts all wait for it, and so do ambitions, promises and negotiations ([the gates](INTEGRATION-PLAN.md#gates-between-the-tracks)).
- A rival promotion (131) roughly doubles what a career has to remember. The database should come first.

**Next steps**

1. **Finish the trial (P0 and P1).** Bring it up to the current version, run it on this container's browser and in Safari and Firefox where it can be, and write one page: does a browser keep a long career safe, how big does it get, and how fast does it open. It touches no game file.
2. **The owner picks a storage layout** from that page, or stops here.
3. **Record the world (P2),** as its own release that changes nothing the player sees.
4. P3 onward follow the roadmap, one release decision each.

**One thing to settle first:** the design spends a lot on converting careers made before it. The owner has since said "We can delete and scrub old saves, if necessary." If old careers don't have to come along, part of P3 and P7 falls away. The design is frozen, so that needs a written change to it.

**Where it goes:** after the short-term list, before rival promotions (131).

## Shipped

Built in full, or built in part with the rest folded into another item, which it names. Kept here with their numbers so old references still resolve.

### 13. Display rules (D100, C5)

**Status:** designed — replaced by D195's rule; its follow-ups are item 65 · D195

Era-agnostic traits (athleticism, the grades) appear as letter grades. Measures that must compare across eras (money, organization value) appear as numbers. Matches appear in stars at half- or quarter-star steps (step to choose).
- *Replaced by D195 (2026-12-06):* grades for judgments against the standards of the day; numbers for quantities with units and for ratings held constant across eras; stars for matches. The follow-ups are item 65.

### 28. Launch-year occupancy, with headroom (raised 2026-11-30)

**Closed** on 2026-12-24. The owner leaves the first year as it is (D243).

Before that: owner prices filled 80.2% of seats in year one over 100 standard territories (Version 278, engine 0.73.0, I411). The 40–80% target still misses at the top (D78, I129, I138). Checked 2026-12-22 on Version 278.

**Measured again (Q99, 100 territories):** [Promotion Mode fills 83.5% of seats in year one and Sandbox 77.1%](queue/reports/Q99.md). The squeeze is Port Quinlan, which sells out 94% of its nights; the other four towns fill 73.3%. By year three Promotion is down to 69.3%. The only start that gets Promotion under 80% halves opening popularity, and that costs $28,000 of first-year profit and more than half of the First Champion and Channel 6 wins.

- **Why:** since O106 (finishes move heat, engine 0.16.0), year-1 occupancy at owner prices is 80.4%, just over the 40–80% target. Paired 100-territory reruns (in the calibration report) put the shipped rule at 80.4%, neutral finish factors at 79.2%, and the two re-centred sets at 80.2% and 80.0%. The rule stays, as the designer chose; the miss is recorded (I129, I138).
- **What to do:** tune launch occupancy against the known launch-year peak (D78, O76: year 1 beats the mature territory) so it sits with some headroom below 80%, not on the edge, without touching O106. Candidates: the starting world (roster careers, starting prestige or popularity), not the finish factors.
- **Codex's reading (I138):** the shipped factor averages 0.980 across non-blowoff pair-weeks, yet stock runs had 2,292 blowoffs against 2,274 with neutral factors. That supports O106 as the cause through the simulation's feedback, without identifying a single driver.

### 29. Settings and dependable keyboard controls (raised 2026-11-30, D132)

**Shipped:** the last of it in Version 335 (I468), on 2026-12-24: a choice of light, dark or your device's colours, and keys that do nothing while held down. Earlier parts: I350, I382, I396, I437.

**Shipped in Version 335**, from [Q89's brief](queue/Q89-theme-back-and-keys.md).

**Open:** Add a saved theme choice. Check Back, confirm and view shortcuts for consistent focus and accidental approval. Item 61 covers short windows.

- Text scaling, comfortable and compact table density, and a theme setting that persists. Consistent keyboard behaviour for back, confirm and the common views, with visible focus and no accidental approval from a shortcut.

### 30. Undo for unsubmitted decisions (raised 2026-11-30, D132)

**Shipped:** built. Suggested finishes and roster moves have Undo (I368, I378). Q39 (I436, Version 303) covers the last ten card edits across both cards, including a fill. I441 (Version 308) puts the pending changes and the staff’s remaining work beside Run week.

- "Undo last edit" while drafting (a replaced matchup, a wrong release, a booker fill), and a clear view of what approval will commit.

### 31. Retry from the start of Classic week (raised 2026-11-30, D132)

**Shipped:** I423. Road to December and The Television Bids keep the finished paper and offer another try.

- After the Classic, alongside a full replay, restore the start of Classic week to try a different main event, finish or budget decision. With the decision log (D132 K1) this is a replay to week 50.

### 34. Gendered copy for the women's division (raised 2026-12-03, build 2 cycle 1)

**Shipped:** one pronoun helper in the engine, by division (I169, build 2's second cycle, 2026-12-03).

The page says "he", "his" and "each man's" throughout: potential ("near his peak"), the talent and feud views, the paper's stories and the booker's advice. A mixed run (D143) needs the right pronoun from the wrestler's division wherever a wrestler is described. Cycle 1's draft note says "wrestler" in a mixed pool; the rest belongs with cycle 2, before the mixed setup opens to ordinary play.
- *Status:* done (I169): one pronoun helper in the engine, by division; the men's text is unchanged.

### 39. Decision flow, pass 2 (raised 2026-12-04, D159; built, I189)

**Shipped:** pass 2 built (I189, 2026-12-04), after pass 1 (I187).

One live decision at the top of the Office (deadline first), names and figures that open their evidence (the December shortlist's aligned outlook, heat and timing risk with Open feud; occupancy cells into the town's night; named Roster headers), and different pacing for ordinary and big weeks (a short attendance strip; Review before running / Run now). Planned in `docs/FLOW-PLAN.md`; pass 1 is built (I187), and pass 2 (I189).

### 40. Book a Feud: from a wrestler to a first match (raised 2026-12-04, D160)

**Shipped:** Book a Feud built in two steps (I197, I198, 2026-12-04), with browser checks 85 and 86.

Book a Feud opens on the roster: pick either wrestler, compare opponents the way the card builder does, or Ask the Booker for a few ideas for different reasons. Book the First Match is the primary action; Ask the Booker to Lay It Out and Lay It Out Myself are the full-plan options. Planned in `docs/FEUD-PLAN.md`; built after the salary review's fixes, with the wrestler card (item 41).

### 41. Cards for wrestlers, the promotion, the circuit and its buildings (raised 2026-12-04, D161)

**Shipped:** the wrestler card and the talent file (I196, I201), then the world cards (I222).

- *Status:* built: the wrestler card (I196, I201) and the world cards (I222).
Click a name to open its card; close it to return exactly where you were. A wrestler's card reads like a program over the office file; the promotion, the circuit and each of the five buildings share the same frame. Planned in `docs/PROFILES-PLAN.md`: the wrestler card with Book a Feud (item 40), the world cards second. Item 36's next venue art and item 38's style meet the circuit and venue cards.

### 42. Records: the promotion's record book (raised 2026-12-04, D162)

**Shipped:** the record book's facts (I200) and the Records section with the paper's record line (I221).

- *Status:* built (I200, I221): the Records section in the Books, and the paper's New promotion record line.
A Records section in the Books with This Season and All Time: Best Matches, Biggest Crowds and Peak Star Power, five each, every entry opening what's behind it. Planned in `docs/RECORDS-PLAN.md`: the facts are kept now (I200), and the page comes after items 40 and 41. A first slice of items 32 and 35; its run record is what item 37's start record and any later comparison of runs build on.

### 43. Office stationery for the other cards (raised 2026-12-04, I201)

**Shipped:** with the world cards (I222).

- *Status:* done with the world cards (I222): the letterhead, the itinerary and the booking sheet share the talent file's paper and folder.
The wrestler card is now a talent file: warm paper (#E8DEC9), near-black ink, a navy folder and an oxblood tab, the display face for names, the body face for fields, the serif for the program's words. Carry the same paper, ink and type to the other cards as they're built (item 41): the promotion's letterhead, the circuit's itinerary, a venue's booking sheet. Try one before redesigning the rest.

### 46. Wrestling on Channel 6 (raised 2026-12-04, D166)

**Shipped:** Channel 6's engine and harness (I217), the scenario and its page (I218), and the sandbox's station (D174, I220).

Local television as a three-quarter scenario: a pilot on one show night, one featured bout and one interview from the running card, recognition by town, the free show against the paid one, the station's money and reviews in the Books. Planned in `docs/TV-PLAN.md`; built after the commercial polish passes and the Show File's slices 2–3; the sandbox offer follows once the scenario plays well.

### 50. The booker's 101-minute card at the takeover (raised 2026-12-04, found with D175; fixed, I233)

**Shipped:** fixed in I233 (engine 0.32.1, 2026-12-04), with seeds 975 and 1406 pinned in a test.

**Fixed in I233 (engine 0.32.1), the same day:** `fitToShow` trims the booker's bouts to the show's running time, and `show-time.test.ts` pins seeds 975 and 1406. Rechecked on engine 0.43.0 (2026-12-05): Road to December sets up on every territory from 1 to 3,000 under New Game's rules, and the sandbox's seed 6 plays under both pay rules, with and without the station. The original report:

Road to December can't start on territories 975 and 1406, under either pay: in the weeks before the handover the AI booker builds a loop card one minute over the 100-minute show (`C10-L` and `C23-L`), and `validateCards` rejects it, so the page says the territory couldn't be set up. A scan of 1–3,000 found only these two. The sandbox hits it too: seed 6's Booker's draft builds a 102-minute card (`C2-L`) under either pay and either station (`sim dealstv`, D175). Find where the booker's length ranges and promo minutes can sum past the show, make it never propose an over-length card, and pin both seeds in a test. An engine change: version, calibration report and save compatibility as usual.

### 52. After the 0.38.0 review (raised 2026-12-05, I245)

**Shipped:** the last of it in Version 340 (I473), on 2026-12-24. Earlier parts: I245, I467.

**Shipped in Version 334 (I467):** [the booker and the paper remember](queue/Q88-booker-remembers.md) (Q88).

**Shipped in Version 340**, from [Q94's brief](queue/Q94-three-leftovers.md).

The review's findings are fixed in I245. These are its suggestions that change how styled runs play, or that are new features, so each needs its own decision:

- **Develop's second newcomer:** `credibleNewcomer` picks the best-rated newcomer before checking that he has a legal, free opponent; when he can't be used, a bookable second newcomer is skipped that week. Fixing it changes Develop runs, so rerun `sim style` with it.
- **Feud-first, measured apart:** the style report's Feud-first floor credits nearly any change (1,202 of 1,229 changed sandbox weeks were the promo speaker). Count speaker changes, headline changes and blowoff timing separately, and decide whether Feud-first should sometimes protect a headliner or carry a feud to the better date.
- **The style harness on the shipping game:** run it with personal deals (New Game's default) and add an explicit Smart 50 arm. For literal neutral parity, route a factor of 1 through the legacy buzz arithmetic and test events, ledger and the normalized world separately.
- **The booker's line names the change it made:** `styleNote` picks one reason by priority, so an extension can hide a changed main event or speaker. For the assistant and owner edits, put the explanation beside the choice it influenced (a style reason beside Suggest this bout and Booker finishes card), and use the settled finishes after the show.
- **Attraction-led's trade, beside the headliner:** show "better draw / weaker match outlook" next to the proposed headliner when that is the trade.
- **The Vacant Belt's price lesson:** teach it outright ($1.75 needs a sellout for $7,000; $2.00 needs 3,500 tickets). The reviewer's policy sweep: the office at its own price won 0%, raising the price 40%, the veteran 48%, crowning the prospect in May at $1.75 45%.
- **A second circuit with one difference:** smaller regular halls and a scarce large Saturday date, the weekly schedule kept. The owner decides which feud gets the room, how long to build it and what price the gate can stand. Defer per-town loop cards, changing the number or order of shows, the scenario editor, a Mark grade and crowd drift until players can explain Millbrook against Harbor City from the booking screen.
- **A monthly wrestling magazine (working title *Mat & Arena*):** one cover story and a short Around the Territories spread, delivered to the Inbox and kept in the Books; a public voice (billed results, announced cards, a correspondent's report, dated and attributed), apart from the booker's private read and the office's files. First issue for the Vacant Belt: the departed champion on the cover, a dispatch from his new office, a Harbor City sidebar on who fills the vacancy, and one lead that opens an existing file. Its look: an oversized halftone portrait, a condensed masthead, one accent colour an issue. Test: after reading it, does the player open another promotion's file or change a plan?

### 54. This Week in the Books' hand (raised 2026-12-05, D180)

**Shipped:** partly built — the shared rules and slice 1 are built (I249), and Cards as a running order followed (D191, I263); Feuds, the title screen and New Game, Roster, and the gate report and Inbox remain, as far as the log shows · D180, `docs/SHEET-PLAN.md`

**Closed** on 2026-12-24. The later screen passes (94, 97, 132, 155) covered Feuds, New Game, the Roster and the Inbox. A reload keeps the held Cards.

The designer's review of 0.41.0: make This Week and Cards read like the Books. Six slices: the shared rules with the results line and the Office as one sheet (editable until Run); Cards as a running order; Feuds; the title screen and New Game; Roster and square portraits; the gate report and the Inbox. Planned in `docs/SHEET-PLAN.md`. The first release (the shared rules and slice 1) is built (I249); Cards as a running order is next. Follow-up: keep the held Cards in the save, so a reload while the Office is reopened keeps the owner's bouts.

### 55. Close the small gaps (raised 2026-12-05, D181)

**Shipped:** D181, I250, I264, I444 · `docs/FINISH-PLAN.md`

**Open:** None for this page work. The frequency of the separate D179 letter is under study in Q46.

A playtest of 0.41.0: close the places a player wonders what just happened, whether it saved, or what to do next. Three releases: links that land where you meant and buttons that say what they commit (Open bout, the shortlist's Lay it out, contract links, one feud-timing vocabulary, the commit lines); saves you can see, kept place and a keyboard booking; staff notes with a point of view, the last result beside the next booking, quiet screens. Planned in `docs/FINISH-PLAN.md`.

- **Release 1: built (I250).** Open bout opens a bout record, Lay it out to the Classic, contract links open the file, one feud-timing vocabulary, the commit lines beside their buttons.
- **Release 2 built (I444).** Confirmed week and place, resume details and file actions, Roster and Books positions and a whole card by keyboard.
- **Release 3 built (I444).** Existing staff notes lead with the call or figure, rematches show the recorded nights and quiet screens say when to look again.

### 56. Feuds that develop, and what the engine can see (raised 2026-12-05, D182)

**Shipped:** partly built — releases 1–3, the interaction map (I251–I254) and feuds that grow (I309) are built; title history in demand and the waiting items remain · D182, `docs/VARIETY-PLAN.md`

**What was left** moved on 2026-12-24: title history in demand to 141, a feud ready by December to 161 (measured in [Q100](queue/reports/Q100.md)), and the waiting items to 26.

Two reviews: the planner books every feud the same way, and the engine reads little of what a fan can see. Planned in `docs/VARIETY-PLAN.md`.

- **Release 1 (built, I251):** the booker lays out a feud by one of three routes, with the premise tiebreak, the finale forecast at projected heat, the shortlist's spare place, and the paper's leads. Measured in docs/ROUTES-REPORT.md.
- **Release 2 (built, I252):** a town's repeat cost on consecutive visits in a main event or semi-main, shown in the planner and the bout editor before it costs. Measured in docs/TOWNS-REPORT.md.
- **Release 3 (built, I253):** ring styles that fit in one phase, with cooperation and time, named in the bout editor's forecast and the finish step. Measured in docs/STYLEFIT-REPORT.md.
- **The interaction map (built, I254):** docs/INTERACTIONS.md, generated beside the registry and checked by a test; docs/MAP-REPORT.md (`sim map`) measures what decides the booker's card. Found: Star Power never changes his main event.
- **Feuds that grow (built, D209, I309, engine 0.64.0):** a feud is declared or grows from a pair's heat; the Feuds tab is one table with Start a feud and Book this feud on every row. Measured in docs/FEUDS-REPORT.md. Open: the booker declares late toward December (26 of 100 Road runs reach the Classic with no feud ready).
- **Then:** title history in demand.
- **Waiting, each with a matched-seed test:** price sensitivity by town and card; short-term fatigue; a second route per premise; a town's familiarity-then-fatigue curve and per-town readiness.

### 57. Who says it (raised 2026-12-05, D183)

**Shipped:** partly built — the text pilot shipped (`docs/TEXT-PLAN.md`, I300), and the Office's plans said once (I301); rollout slice 2 (the other scenarios' opening screens: Road to December, Channel 6, First Champion, Vacant Belt, Television Bids) is paused mid-design: the Bids letters option (a) chosen; still open whether the scenarios share one layout or get per-scenario rewrites · `docs/TEXT-PLAN.md`, I300, I301

**What was left** moved on 2026-12-24: the reasons in the week's own terms and the slipped payoff are in [Q88](queue/Q88-booker-remembers.md). The other storylines' opening screens and the accountant's voice are in 129.

Facts in the interface, judgment in the characters' voices, mechanics on demand (the shared rules, docs/SHEET-PLAN.md).

- **This Week, first pass (built, I255):** the crowds as one note from the booker with the figures behind Crowd forecast; the card's head as one line with Forecast details; a reason only where it adds; the footer for problems and what changes.
- **The text pilot (built, I300, docs/TEXT-PLAN.md):** the Three Saturdays opening and Office, the price rows every scenario shares, the broadcast desk and an ordinary week's results each say a thing once, where it's used; three degrees of control depth everywhere. Measured before and after, and walked by check 150.
- **The Office's plans, said once (built, I301):** the rollout's first slice. Easy's Office top line is the plan's status; the last episodes' average and the deal said once; the desk's plan block one line with its pick badged; "Opening price" only before the first week; the Saturday slip lands on the live ask. The desk still misses 60 words before the first choice (93–135).
- **The rollout, next:** the same pass on the other scenarios' openings, the Cards desk, Feuds, Roster, the Books and the Inbox; the game-wide icon vocabulary and the 8-bit art. Still not in it (the pilot's non-goals): no engine, save or balance change; the shared "one home per fact" system waits until the rollout shows which facts actually repeat (the pilot's play found three, all in the Office's plans: the top line quoting the suggested plan's check, the Bids plan cards each giving the last episodes' figure, and the offer advice as both a plan note and an answer label — I300); reporting the audience after airing belongs to TV's results side.
- **Next:** the booker's reasons in the week's own terms ("Keller gets out on a foul. Save the clean finish for Saturday."); a line when a planned payoff slips ("Settle Keller–Phantom Saturday"); the accountant's voice for the gate in the results.
- **Then:** the same editing pass, screen by screen, with the sheet slices (Feuds, Roster, the Books, the Office).

### 58. Channel 6's numbers beside the decisions (raised 2026-12-05, D184)

**Shipped:** the last of it in Version 336 (I469), on 2026-12-24. Earlier parts: I256, I257 (D184).

**Shipped in Version 336**, from [Q90's brief](queue/Q90-what-the-classic-must-gross.md). Item 3's one TV effect went with the old desk: Version 306's offers each say what they do to tickets.

A playtest of Wrestling on Channel 6 (0.45.0): put the answers beside the decisions; let the letters, Stan and the box-office slips carry the period voice.

- **1–2 (built, I256):** one renewal count on every screen, auditions apart; Saturday's ceiling and the paid house beside the price.
- **3:** one TV effect, from the live draw model with what the office may see: bout appeal in the row (Stan's line, the towns a click away), a whole-card gate estimate apart; a Saturday attendance estimate for the office.
- **4:** Review broadcast → Set broadcast → Run the week; Stan's line on the set before leaving Cards; audience, live-gate effect and interview together in the picker.
- **5:** "Pilot terms confirmed"; recording and air dates on the letter and the rundown, in 1952's words (a live telecast, a filmed kinescope).

### 60. The Vacant Belt's underdog (raised 2026-12-05, D186)

**Shipped:** partly built — Saturday's price apart from the road's is built (D199, I289, item 67); the prospect's plan, booking Saturday from the shortlist and the champion's rise remain · D186

**What was left** moved on 2026-12-24: the prospect's plan to 59, the crowning shortlist to [Q94](queue/Q94-three-leftovers.md) (already there; Version 340 checks it), and the champion's rise to [Q98](queue/Q98-career-record.md).

- **A prospect's plan from Stan, with a checkpoint:** who he works with, who talks, where, for how long, and what to look for; afterwards what changed, and the player's call to move him up. One tool with backlog 59's development assignment. Run the authored prospect route over several starts before changing the 500 target.
- **Price Saturday apart from the road:** one ticket price covers the week, so a Saturday priced for 4,000 seats prices the road's small halls out (Lone Pine 189 of 600 at $2). An engine change: the owner's decision, the forecast, the ledger and the AI owner's pricing.
- **Book for Saturday from the shortlist:** the winner, finish and time open with both names filled in; the faces warning stays.
- **The champion's rise in the verdict:** Star Power on arrival, after the belt, after each defence, linked to the towns and bouts that moved it.

### 61. Playing by keyboard in a short window (raised 2026-12-06, D190)

**Shipped:** built. I263 compacted the Cards bar. I382 kept the draft clear of the live totals. I420 checks focus in both directions at 640 × 360, gives Play ahead one scrolling sheet, adds Jump to card actions and pins the name at each pay figure in the narrow Roster’s Compare table. The phone’s Rows view already opens the talent file. See D190 and item 69.

- **Sticky bars that never cover focus (first):** at 640×360 the results headline sits under the Continue panel, the booking bar takes 176 of 360 pixels, and Edit buttons take focus behind the top navigation. One compact row for the primary action, the secondary actions out of the sticky area, and every focused control scrolled clear of both bars (a browser check that tabs through each screen at 640×360 and asserts it).
- **Play ahead in a short window:** a dialog or full-width sheet when the window is short, with one scroll area and the confirmation in view.
- **A way past the card:** a "Jump to card actions" link by the heading that moves focus to the action bar (47 Tabs to Run the booker's card today).
- **The roster at 390px:** name, program and availability at narrow widths, with pay in the talent file (or a frozen name column), so tabbing to pay never hides whose pay it is.
- *Keep the model:* the talent file and pay envelope focus their titles, and Escape returns to the opener.

### 62. Three Saturdays: a national star's three dates (raised 2026-12-06, D192)

**Shipped:** the engine, harness, page, paper and acceptance run (I266–I270, engines 0.47.0–0.48.0, 2026-12-06). Easy's advice for it came later (D202, I296).

- **Plan:** `docs/THREE-SATURDAYS-PLAN.md`. Engine (added Saturdays, Vane's record, guarantee plus share, the manager's answers, the judge), then the harness (`sim saturdays`) that sets his lift and the three bars, then the page, then paper (telegram, settlement, Courier, trading cards).
- *Answered (D192):* three Saturdays in a row, Harbor City in summer, Vane's loss earned on the last date for a fee, no title matches.
- *Engine built (I266, 0.47.0):* added Saturdays, the visiting star's terms and his manager, the owner's three choices, the scenario start and the judge.
- *Harness run (I267, 0.48.0):* `sim saturdays` set his terms ($1,000 plus 15% over a full house at the old price), his lift (1.5), the visit's buzz, and the bars (money $2,000 over three full houses without him; a local who faced him +10 Star Power before 3,000; Millbrook 2,100); each approach wins on some seeds (`docs/SATURDAYS-REPORT.md`). Next: the page.
- *Page built (I268):* New Game, the wire and the endings, the Office's section (counter, towns, the loss on the last date and the manager's answer at the Cards), the cards' line, the Feuds panel, the results and the finale.
- *Paper and cards built (I269):* the accountant's settlement of each date and of the run, the Courier's line on his dates and on the house without him, his guest card and the local's next card.
- *Acceptance run (I270):* each approach played through the page on territory 2 reaches its own ending (browser check 129); the run widened the scenario's price menu to $4.00. Three Saturdays is complete.

### 63. Picture cards (raised 2026-12-06, D194)

**Shipped:** the last of it in Version 339 (I472), on 2026-12-24. Earlier parts: I265, I269 (D194, `docs/PICTURE-CARDS-PLAN.md`).

**Shipped in Version 339**, from [Q93's brief](queue/Q93-two-more-cards.md). With it this item is finished.

- **First pass (built, I265):** the opening series of six and the champion's card; the Show File's Picture cards, the wrestler's printings and the printer's checklist (`docs/PICTURE-CARDS-PLAN.md`).
- **Later:** the Classic's two-shot of the marquee rivals, a new portrait after a change of billing, and the visiting star's guest card (Three Saturdays, D192).

### 67. After the 0.53.0 review (raised 2026-12-06, I288)

**Shipped:** every item built (I289, I290, engine 0.54.0, 2026-12-06 to 2026-12-07); Easy's second benchmark went on to item 68 and was built as D201 (I295).

- **Saturday's own price (built: I289, engine 0.54.0):** Saturday's admission apart from the road's, inheriting the road's until the owner changes it, through the forecast, the reports, the hand-off and replay. With it, Port Adair's demand at a reference price, then price sensitivity, then its hall's cap (2,129 drawn at both $1.75 and $2.75 today); the AI owner compares the same towns when it judges a price change; the hall defaults as versioned calibration values, with `sim rent` an explicit check beside the stock calibration.
- **Rebuild keeps the settled rule's tuning (built: I290):** a rebuild replays on the save's own hall rate, but not the settled rule's tuning fields; carry them the same way.
- **The bids harness chooses from the forecast (built: I290):** a policy that takes the offer the forecast favours, beside the fixed policies. It takes the network on every seed and wins 40%, as `late-market`.
- **The market and the late slot apart (built: I290):** say on the page which reach is the new market's Saturday and which the late half-hour's.
- **Regression fixtures (built: I290):** a cancelled tentpole with its prepaid spend accounted for; a relocated show with exactly one rent entry in the ledger; a genuine version-pinned 0.52.0 save.
- **Easy's second benchmark:** can a player following the page's pricing and booking advice see trouble early and recover on the seeds the office folds? That tests Easy's goal; the delegated fold rate measures only the AI's policy. *(I290: in the Television Bids, following the Office's money figures alone wins 40%; the counters win 68%. The advice would need to speak to the air and the counter.)*
- *Already listed:* settled-rematch lines (59), the keyboard pass (61), the outside offer and the house split (51).

### 68. After the 0.54.0 review (raised 2026-12-07, I292)

**Shipped:** the retune (I293) and Easy's second benchmark (D201, I295), 2026-12-07.

- **Retune Channel 6 and Three Saturdays on 0.55.0 (built: I293; Channel 6 $9,500, Millbrook 2,350):** the AI office's Saturday price from each town's own record lifts Channel 6's booker from 43% to 63% at the $9,000 gross (builds 48% → 58%), and Three Saturdays' best Millbrook route from 48% to 80% at 2,000. Sweep each bar back to its I289 win rate, or keep the easier goals and say so.
- **Easy's second benchmark** (from 67): carried here, to be designed with the user before it is built.

### 69. After the 0.57.0 review (raised 2026-12-07, I297)

**Shipped:** the last of it in Version 336 (I469), on 2026-12-24 (I297).

**Shipped in Version 336**, from [Q90's brief](queue/Q90-what-the-classic-must-gross.md). With it this item is finished: the house split and the outside offer are kept in 51, and the keyboard pass shipped (61).

- **The money plan's projection:** the money plan's checkpoint projects the deal's money and the guaranteed weeks; say on the page what the Classic must gross on top, and whether the new market's Saturday helps or risks it.
- **Booking the new market below target at the last call:** the row says how short the house falls; whether the Office should advise booking it anyway (a smaller second ending, the money it brings) is a design question for the user.
- **Next, in Codex's order:** close the advice and pricing pass with the browser cases still missing (a Three Saturdays date missed or moved by hand, a changed main event against the plan's, through the page; the engine tests cover their checkpoints), keeping the Classic sweep as a diagnostic beside the ordinary-pricing benchmark; then the house split and an outside offer (51); then the keyboard pass (61).

### 70. Hiring allowance: departures you didn't choose give the money back (raised 2026-12-10)

**Shipped:** built (D204, I303, 2026-12-10), engine 0.61.0.

In a year from scratch, when a man leaves without the player choosing it (a jump, a retirement, an injury; not a release), his charge returns to the opening hiring allowance while it's open (through week 8). The screen says plainly that the allowance is spent once and when it closes; after week 8 it shows "room to hire" as weekly payroll against the weekly gate. Code: `DRAFT.CHARGES`, `ALLOWANCE` and `EARLY_WEEKS` in `packages/engine/src/gen/draft.ts`; `packages/engine/src/econ/allowance.ts`.

### 72. Easy's Three Saturdays advice without the move rules (raised 2026-12-10)

**Shipped:** closed by the owner's call ("Keep +5, try a fix, else close", D219, I330, 2026-12-14). At his last date the advice keeps the star plan only while the prospect is within 16 Star Power under the takeover; further off, the Saturday after goes to Millbrook (engine 0.67.0). No signal cleared +5 on both judgment sets, so bar 1 is now "ties or beats every fixed plan". The advice ties `town2` on both: 66% and 75%. Bar 3's star gap is the hedge's honest cost: his second date in Millbrook's smaller hall earns the prospect less Star Power. `docs/SATURDAYS-REPORT.md` has the signals tried and the numbers.

As raised: without the move rules the advice ties or beats every fixed policy (67% against `town3` 64% on seeds 401–500; 69% against 69% on 501–600) and wins about 4 in 10 of the seeds `town3` loses, but not the 5 points over it the bar asks. Most of its losses are the star plan kept after the manager agreed, where the prospect still missed the star ending and a Millbrook route would have won; a few are Millbrook missed where money at $3.50 won. Dropping the star plan at the checkpoint when the prospect hadn't gained made it worse. A better signal at the checkpoint, or a different provisional pick, is the open question. Judge any change on two seed sets.

Also in scope (the designer, 2026-12-12): under the feud rules (0.64.0) bar 3's star plan, tied with `local-loss` before, trails it by three points and two (`docs/SATURDAYS-REPORT.md`); why was not looked into.

### 73. The Inbox in the era's voice, on the era's paper (raised 2026-12-10)

**Shipped:** built (D205, I304, 2026-12-11), engine 0.62.0: every piece of mail on 1952 paper, the pile, the wire for a jump, call letters no real station held. The interface wording outside the mail followed (D206, I305, 2026-12-11), engine 0.62.1: the page says broadcast, live, trial broadcasts and the station's fee, never episode, taped, auditions or pilot fee.

The Channel 6 offer in a year from scratch reads like modern generated text on a bare page: no letter, telegram or memo around it, and wording no 1952 station manager would write ("pilot fee", "auditions", "you are free to take the show off the air whenever you like", one long run-on paragraph of terms). It should arrive as a period document (a letter on the station's letterhead, signed by a person, or a telegram), in the language of the time, with the terms set out the way a 1952 offer would set them out. Then sweep the rest of the Inbox the same way: every memo and letter, the hiring allowance's new refund memo included (I303), gets a period form and a period voice, and the plain facts the player needs stay findable.

### 76. Art direction and portraits, after the UI polish pass (raised 2026-12-12)

**Shipped:** partly built — painted portraits shipped (D210, I312, 2026-12-12): the named cast, Stan, a pool of 78 and staff stand-ins, inside the game file; painted scenes, batches 1–3, shipped (D212, I315, 2026-12-12): the arena outside and in, the marquee, the title, the road, the small hall, the four circuit buildings and the Courier's ring, with the game's words on their signs; batch 4, the wall and the paper, shipped (I317, 2026-12-13): the office wall and the champion's frame, the clipping, the Classic's sheet and skyline and the cards' stock. The match finishes painted, layered and composited with the portraits' heads (D213, brief `docs/art/FINISH-BRIEF.md`, approved 2026-12-13), shipped (I323, 2026-12-14): the big night's results show them, with the pixel ring shot as the fallback. Next: type and palette. The scenes' brief: `docs/art/SCENE-BRIEF.md`. The owner's order (2026-12-12): the UI polish pass (done, I311), then this, then the promo editor (75), then the universe (71)

**What was left** moved to 124 on 2026-12-24: the type and palette pass, a ringside title screen, the Office as headquarters and a victory screen with a look back at the season.

The owner pasted an art-direction review and a second opinion on polish against depth (both "polish first"). What it asks for, to bring to this item's design:

- **One visual world:** a 1950s American sports magazine (halftone, letterpress, handbills, typewritten letters, carbon contracts, stubs, marquees, ledgers) in place of three competing languages (letterpress paper, pixel-art buildings, flat geometric portraits).
- **Tokens proposed:** newsprint #F3EBDD, midnight navy #142338, oxblood #8B302B, antique brass #C59A50, forest green #315D45, charcoal #454541; a heavy condensed display sans, an editorial serif and a humanist UI sans, with tabular numerals; limited-colour halftone; texture sparingly. The polish pass's controls and pictures are built on tokens so this palette and type can be swapped in without rebuilding the screens.
- **Portraits first:** legible at 48px, a bust, a square headshot and a three-quarter pose per wrestler, with named looks (Condor's bird mask, Flash Radford's clean-cut smile, the Weasel's receding hair and grin, Kruger's neck and stillness, Steady Sam Calder's cauliflower ears, Sunny Sam Hale, the Phantom Terror's mask) and a portrait and fixed place for Stan Colter. Generated wrestlers need the same system (the universe, 71).
- **Later in the same direction:** a ringside title screen, the Office as headquarters, a navigation hierarchy, a three-pane booking screen, phone layouts (roster table 1,525px in a 427px column; 18px targets), pacing tiers up to a finale sequence, a victory screen with a season retrospective, sound, records and collectibles.
- **Second opinion's allocation for the cycle:** UI/UX 35%, art and portraits 25%, presentation and sound 15%, mechanics, balance and bugs 15%, groundwork for later depth 10%; major mechanics frozen meanwhile; then put the polished Road to December in front of 20–50 strangers.

### 77. The booker's falls call sinks the local-star plan's first date in Three Saturdays (raised 2026-12-12)

**Shipped:** fixed on the page (I313, 2026-12-12); engine 0.64.0, no rule change.

Found by browser check 129 during the UI polish pass (I311): on territory 2, in the local-star approach, the first of the visitor's dates (the prospect against him) came out about 1.4★, under the 1.6★ his manager asks before he'll put a local over. It was first read as the booker's falls call being too long for the prospect, and the designer decided (2026-12-12) that the booker should weigh stamina and the manager's star ask and book straight when falls would fall short.

The reproduction showed otherwise. The booker's call on that date is two out of three falls at 20 minutes, and worked as falls it rates about 2.0★ (a straight match at his 9 or 10 minutes about 1.95★). What sank the date was the page: it marked the booker's call on the Stipulation and Time steps from the bare pairing, so after the owner chose the finish it still showed falls and 20 minutes as his call. But the booker makes no finishes call over the owner's finish (D207), so the bout locked as a straight 20 minutes, which the pair can't carry (1.43★). Now each step's call is asked with the owner's choices before it: once the finish is chosen, the booker's stipulation is none and his length the straight one, and a falls call is forecast as the paced match it would be. The stamina and star-ask weighing wasn't needed. Check 129 keeps the booker's call on each date and meets the ask.

### 78. The mobile milestone (raised 2026-12-13, from the mobile playtest of 0.65.0 · a3945f4)

**Shipped:** the last of it in Version 335 (I468), on 2026-12-24. Earlier parts: I316, I318, I419 and the ones listed below.

**Shipped in Version 335**, from [Q89's brief](queue/Q89-theme-back-and-keys.md).

The playtest (three campaigns at 360–430 px, Chromium and WebKit with touch) found the short session good but the player's own decision hard to find and its effect unsaid. Its release plan, after the fixes above:

- **The first three minutes:** the December goal above one main-event choice ("Call the main event": the booker's pairing, each finish naming its format), a compact estimate and one primary action ("Lock & fill five bouts", with "Book every bout myself"); the Courier after the run leads with the player's call, the forecast against the result, the feud's heat change and one next decision. The opening Office is 3,748 px tall at 390 px: Review cards at 803 px, the first instruction at 888, the headliner pick at 2,726, the goals at 3,573.
- **Management at 360 px:** Underpaid and Feuds as rows of a portrait, the deal or the heat, and the action (Raise, Book), the full table kept as Compare; no horizontal pan to an action (Roster 1,526 px wide, Underpaid 1,468, Feuds 1,039, Free agents 880 in 372 visible); a feud's plan in a full-width sheet.
- **Fit:** repeated targets at least 44 × 44 px (Review cards 30 px, Lock & next and Run week 34); the bar and tabs take 32% of a 360 × 800 screen; "Time-limit draw" overlaps the heat change; More widens the page to 382 px; at 667 × 375 the December headliner grid widens the page to 860 px; card backs' 7–8 px text gets a tap-to-read view; browser Back from a Talent File should close the file first.
- **The booker's one voice:** the October-versus-November finish (he calls for October 25 and preselects November 22); the Condor–Tully conflict disclosed beside the December recommendation, with "Pin for later" and "End Condor–Tully and start"; a repaired plan kept through an edit and a fill, or the footer's success line replaced at once with "2 plans need review".
- **Next test:** five new players on real iOS Safari and Android Chrome book a finish and explain it; four of five unaided within three minutes; no unintended week advances; again after a phone lock and with larger text.

### 79. Call the main event: the final review's minors (raised 2026-12-13, I318)

**Status:** shipped (I319, 2026-12-13). Five small things the branch review of the call (BACKLOG 78) found, each fixed with a test that failed first:

- **A called draw on a full card:** a draw needs 20 minutes, and `applyCall` raises the main event's length without refitting the undercard, so a card within five minutes of its limit goes over (about 1 card in 66 sampled); the bar names the overage and Run waits. Fit the undercard with the engine's `fitToShow` after the call.
- **The Office priority from the loop tab:** "Book Saturday's main event" falls back to the full builder (`#book-main`) when the call isn't on screen; it should go to the call.
- **Key order:** `applyCall` re-adds the main event's falls, blowoff and stipulation at the end, so a call identical to Stan's on such a main event reads as an edit (Restore enabled, "Keep my edits" offered).
- **The auto-taken Office line:** it names only the loop ticket; an old save's pending Office draft (turns, raises, a hire or release) and an office-set Saturday price are taken without being named.
- **Rebuilt saves:** a save rebuilt by replaying its log drops `officeAuto`, `called` and `mine.call`, so a rebuilt locked call loses its Courier lead.

### 81. Promos that open and close the show earn something of their own (raised 2026-12-13)

**Shipped:** built (D218, I329, engine 0.66.0, 2026-12-14): the owner chose (2026-12-14) to build the rules now, ahead of
the promo card redesign, which may restyle them. The owner (2026-12-13) had chosen that the show's opening and closing
promos carry only a promo's own effects in their first release (option A), with their own effects later (option B):

- **The opener warms the house:** a small lift to the night's first bout.
- **The closer sells the next show:** a small lift to the next show's crowd in that town.

Both are new rules, so they need the promo harness to size the lifts and a check that the booker's use of them doesn't
move the season's calibration.

### 83. Watch the week play out: results one at a time, with flashes of the match (raised 2026-12-14)

**Shipped:** shipped (D223, I333): after Run on a big Saturday the night plays bout by bout with the painted flashes and sound, ending the ring moment's bout on its painted finish, then the Show File, then the results. Still open: commentary over the frames (item 80) and a Watch again for a past night. A presentation layer until the in-ring game exists. Sound for it is ready: the item 89 library
(`packages/web/art/sounds/`, the owner chose the recorded B set). The owner (2026-12-14): "explore slowing each
week, or at least each monthly big show, down. Each result can come one at a time, maybe there can be cut scenes or
'loading' scenes in between. Eventually, this won't matter once we develop the actual in-ring variations of the game,
but for now, a way to watch progress live. Something that simulates the match, maybe anime/Street Fighter style flashing
images that fade in every few seconds, that way you can build some anticipation while things are simulating."

**What was left** moved on 2026-12-24: Watch again is in [Q87](queue/Q87-show-controls.md) (93), and commentary is 80.

- **Results one at a time:** after Run, the card plays bout by bout instead of landing as one results page: each bout
  gets its build-up, then its result, then the next. The results screen follows as today, as the summary.
- **Flashes of the match:** while a bout "runs", painted impact frames fade in every few seconds, in the anime/fighting
  game style the owner described (hard cuts, speed lines, a freeze on the hit), building to the finish.
- **The finish lands on the painted finishes** (`docs/art/FINISH-BRIEF.md`, items 317 and 318): the moment with the
  crowd rising on the impact, then the result held. The flashes before it are new art: a brief for mid-match frames
  (holds, strikes, a near fall, a comeback) on the same layered bodies and cutout heads, so any two wrestlers can appear.
- **What it builds on:** the week is settled instantly by the engine, so this replays a known result for drama. The
  sequence comes from what the settlement already records (each bout's finish, rating, falls, heat, the crowd's
  reaction), as the animation pass did (#231, "from settled results"). No engine change. The arena reveal (D167
  slice 1), the week turn's road scene (D167 slice 2) and the Show File already set the stage around it.
- **Where it fits:** the hub's step 4 (television-style big moments) and item 82's production screen; the TV
  commentator and the ring announcer (item 80) could carry the words between bouts.
- **Where it plays (the owner, 2026-12-14): "just the big Saturday shows."** An ordinary week stays as fast as today.
  The flashes are briefed for Codex in `docs/art/FLASH-BRIEF.md` (branch `flashes-art`): wide beats composited like the
  finishes, and close-up inserts with no heads, each with its sound from the item 89 library.
- **Anti-goal:** a routine week must not get slower for a player who doesn't want it. Not decided: how long a bout plays; skip, speed-up and "show results now" controls; what the
  player sees for a bout with no painted art yet; sound; and the phone layout.
- **Ends when** the in-ring variations of the game are built: then the bout is played or watched for real, and this
  becomes their replay.

### 90. Painted finishes: the final review's minors that live in main.ts (raised 2026-12-14, I323; part done, I328)

**Status:** done (I342, 2026-12-15): the planner guarded, a skip during the wait remembered, the timer and unseen observers let go; the substitute and leave-and-return cases were already in check 188, and the other-tab case stands. The branch review of the painted finishes (BACKLOG 76, I323) found these; the ones outside `main.ts` are fixed (I328: pinned pages off the main host, the zero-width-image test, `hex()` shorthand, the NaN mask band, the head-count test, the test servers' parsers, `finish-sheet.cjs`'s output path, the FINISH-BRIEF "Delivered" line). What is left is all in `main.ts`, small, and none of it changes what a player normally sees:

- **The planner isn't guarded:** `finishPlanOf` and `planFinish` run outside a try in `main.ts`; a throw from a bad index would blank the ring scene instead of giving the pixel shot. Wrap it so a throw gives `{ ok: false, reason }`.
- **Two cases have no test:** a substitute working the bout (the figures come from `m.ids`, correct by reading) and leaving the results before the art loads, then coming back. Add a browser step for each.
- **Timers and observers:** the 4-second timer is never cleared, and an observer on a frame left unseen never disconnects.
- **Skipping during the wait:** a click or Escape while the art loads doesn't stop the painted moment that arrives later; remember the skip on the frame.
- **Another tab from open results** counts as leaving the visit, so coming back may show painted where pixel was seen (a fresh frame, never a swap in view).

### 91. After the 0.66.0 playtest: trust first, then a booker who knows the story (raised 2026-12-14)

**Shipped:** I419 names the cost of going against the advertised story, distinguishes early reviews from renewal, dates the plans and keeps the week’s headliners and settled feuds out of the bigger-spot advice. The letters use the current booker’s name. Built (proposal A); B and C approved, planned. From the owner's desktop replay of Three Saturdays (Normal, territory 2, 0.66.0 · 61bd50e), against the same run on 0.65.0. Overall 8 → 8.5; booker intelligence unchanged at 5.5. The reviewer's advice: no more wholesale redesign; refine, remove friction, make the promotion feel alive.

**What was left** moved on 2026-12-24: a booker who knows the story (B) to 129, and the big night and the season's story (C) to 93.

**Trust (first):**
- **Home's Saturday forecast is the road's.** Confirmed in code: on a big week `hubFacts` shows `cardCrowd(...).short`, the loop forecast a night at the road price, under "Saturday Night · Harbor City · 4,000 seats" (5,776–6,100 expected for a 4,000-seat hall). Show three figures: Saturday's house against its seats, the road across its towns, and the gate range at each price.
- **Finished calls stay on top.** "The visitor's dates" stays the week's first call after his last date; a money goal that can no longer be met stays the headline while the goal still open to him (Calder headlining before 3,000) sits in Goals. Home should lead with the goal still in play.
- **Underpaid calls one each.** Six identical "Underpaid" calls by Week 28 (`callsFor` pushes one per wrestler). Group them ("Six wrestlers want more money · Review payroll"); keep a call of its own for one who threatens to leave.
- **A card that can't run is found at Run.** The visitor's unpaid clean loss locks and the card completes; "That won't work" appears only after Run the Week. Flag it at the bout, as an empty promo speaker already does ("Fix the card").
- **Still present from 0.65.0:** the booker calls a rematch "a new pairing" and says "a decisive win builds" the departing visitor; December advice in a July scenario; conflicting nightly profit figures; a time-limit draw asks for a winner; heat shown to two decimals.

**Big-show night (with BACKLOG 83, the match show):** the Show File opens over the results, and "On to the results" lands below the painted finish. Sequence: the house, the main event, the finish full screen, the reaction, the morning paper, then the Show File; a lasting option to speed up or skip.

**The action bar names the next step:** "Finish the card" is the largest button while the bout still needs a winner. Choose winner, Choose finish, Choose length, Lock main event, Book semi-main, Review and run, Fix (the problem).

**A booker who knows the story (design with the owner):** one shared record of what matters, read by the booker, the Courier, the Office, Home and the files: past meetings and disputed results, the player's plans, contracts (the visitor's paid loss), scenario deadlines, title history, last week's crowd, departing talent and who should inherit his heat. Stan may disagree or be wrong, but his reasons show he understands. Home's last week of Three Saturdays as the test: "Can Calder draw without Graves?"

**Later, from the same review:** promo subjects that set a short-lived promise the game remembers (demand a rematch, challenge the champion, promise revenge, thank the town); more finish compositions by circumstance (upset, title defense, feud's end, dirty win, DQ, draw); roster and feud tables at narrow widths (BACKLOG 78, Manage 360); persistent history (progress over time, spec 2026-12-14).

### 92. A taller title painting for tall screens (raised 2026-12-15, D226)

**Status:** done (D235, I356): the owner's 4:3 painting on landscape screens from 4:3 to 16:9, 880 px and wider; narrower screens and phones keep the strip.

The title painting is a 3.8:1 strip. Since D226, wide screens show it edge to edge on its own dark, with the top and bottom faded. A 4:3 or 16:10 version, with more rafters above and more seats below, would fill an iPad without the dark bands. The layout's rule stays the same: the painting fills the width and the menu sits on its plain right side. Only the art changes. This waits on the owner's art.

### 94. "This still feels like a website": the screen audit of 0.67.0 (raised 2026-12-15)

**Shipped:** pass 1 shipped (D229, D230; I349, I350), and Home on a laptop (D231, I351, from the owner's screenshot); pass 2 shipped (D232, I352: replies on the letters, the Office report, empty Feuds, every greyed control says why). Pass 3 shipped: release 1 (D233, I353: Your decision and Other business, the printed running order, promos from the open row, the segment slip, the booker's main event; Version 220) and release 2 (D234, I355: Talent's views, the picked wrestler's panel and phone sheet, no row actions; Version 222), with the audit bugs (BACKLOG 95) between them as Version 221. Next: pass 4, signature moments. The four follow-ups from I353's final review are fixed (I357, Version 224). Follow-ups from I352: Stan's price memo has one browser test that runs only when a delegated week changes the price (the Go back path is pinned by unit tests); a native option in a picker can't carry a link, so the card editor's finish options and the pairing pickers say why in the option text and in a line beside them. Follow-up: a challenge rating per campaign (spec call: length only for now). Follow-up from I351: remember a dismissed takeover across a reload (a browser flag keyed by the run; no save-format change). The owner approved Load Game with a mockup ("Yes, build it"). From the owner's audit of every screen outside the match show. The guiding question for every screen: *what would the promoter actually be looking at or doing in this moment?*

**What was left** moved on 2026-12-24: signature moments (pass 4) to 93, and the dismissed takeover to [Q94](queue/Q94-three-leftovers.md), built for Version 340 on `build/leftovers-340`.

**The screens, by priority:**
- **Critical:** Load Game, Inbox, the Office when closed, Talent, Championship creation.
- **High:** Storyline selection, Game customization, Settings & Info, This Week's Calls, Feuds, Draft, Match editing, Promo editing, Play Ahead.
- **Medium:** Visiting wrestlers, Save As, confirmation dialogs.

**What each should become:**
- **Load Game.** Two columns, as in the owner's mockup. On the left, saves in order, each with its scenario, progress (Week N · the step) and when it was last played (Current, a time, Yesterday). On the right, the selected career: the arena painting, the promotion's crest and name, the scenario, the week and year, the step, the difficulty and territory, and one Resume button. Later, career facts: the current champion with portrait, cash on hand, the most popular wrestler, the next scheduled show, the scenario's objective. Export and Delete move to a menu on the save, and Delete asks first (today it deletes at once). "Saves are stored in this browser." stays on screen. The backup explanation goes into a help section you can open. The hidden-ratings warning shows at export. Held (protected) backups are shown apart from the rolling ones (the screenshot showed 4 backups where the text says 3 are kept). On a phone the selected save opens in place. Use `infoParts()`, not `infoLine()`; the save format doesn't change.
- **Inbox.** A correspondence desk: a masthead, categories down the left, a reading pane. An illustrated empty state ("No new messages. You're caught up through Saturday, October 11."), and actions that do something.
- **The Office when closed.** A "Weekly Office Report … APPROVED" document listing the decisions actually taken, with an understated Reopen Office.
- **Talent.** Roster views: Booking, Scouting, Contracts, Performance, All attributes. The Underpaid filter opens the Contracts view. Bigger portraits, ring name with real name, an alignment marker, a selected-wrestler panel, and an action that fits it. The table wraps and clips at desktop width today.
- **Championship creation.** An announcement you can preview ("BY ORDER OF THE PROMOTER / A CHAMPION WILL BE CROWNED … HARBOR CITY HEAVYWEIGHT CHAMPIONSHIP … Saturday, April 26"), with belt art, the name and date edited in place, what follows listed, an "Announce the championship" action, and a newspaper announcement saved to the history.
- **New Game.** Storylines as an illustrated campaign catalog: number, title, length and difficulty, one sentence, shared information said once, the illustration following the choice, radio buttons and keyboard kept. Customize splits into Career setup (difficulty, booker assistance, guided intro) and Advanced (territory number, randomize, reproducibility), closed by default.
- **This Week's Calls (home).** "Your decision" and "Other business"; whole rows act; no generic Open; fewer boxes inside boxes.
- **Feuds.** Organized by time: the two portraits side by side with one timeline; a shared deadline warning shown once; when no one is free, a sentence ("Everyone available is already in a rivalry…") instead of a search showing "0 of 0".
- **Booking.** Committed bouts read as a running order (Position, Booking, Finish, Time); one bout opens at a time; quick edit when wanted.
- **Promo editor.** A live preview of the segment ("RINGSIDE INTERVIEW …").
- **Play Ahead.** A calendar that shows which decisions are kept and which are handed to the booker, with one primary "Simulate to …" action.
- **Settings.** A game's options screen (Presentation: Sound, Motion…), with About, Credits, Privacy and Feedback as secondary places. Drop the Continue confirmation where it's safe to.

**One vocabulary, by purpose:**
- Entertainment: posters.
- Business: cream paper ledgers, as in the Books.
- Personnel: portraits and contracts.
- Planning: calendars and running orders.
- Communication: newspapers and memos.
- The system itself: restrained navy menus.

**Ten patterns to stop using:** repeated generic cards; metadata strung together with middle dots; paragraphs explaining the interface; generic action labels; screens that are empty destinations; the same warning repeated; editing controls always showing; decorative badges everywhere; more than one primary action; page width standing in for composition.

**In the code:** split `.slot-row`, which save rows and booking slots share today.

**The passes, in order:**
1. The front end: Load, Continue, Save As, Settings, New Game.
2. Incomplete states: Inbox, the closed Office, empty Feuds, actions that aren't available.
3. Daily play: Talent, home, booking, promos.
4. Signature moments: the championship, contracts, announcements.
5. Consistency across all of it.

### 97. The Polish Audit: a refinement cycle before the next feature (raised 2026-12-16)

The outside Polish Audit of 2026-12-15 (7.4/10) asks for a development cycle of refinement before another major feature. **Release 1, states that mislead, is done** (I359, Version 226): roster actions follow the visible selection, each view has its own visible sort, the Bids goal shows its 45% mark, the guide follows the card, no −0.00, and no quotes inside Stan's.

**Release 2, decision screens on phones, is done** (I360, Version 227): Filters behind one button on a phone, phone rows for Start a feud and the matchups, the finishes as cards, Talent's drawer below 1000 px and in All attributes, 44 px targets on phones and touch screens, and Version 226's five deferred minors.

**Release 3, the Books on phones, is done** (I361, Version 228): a jump row pinned under the top bar on a phone, the occupancy and TV ledgers as long lists (sort, town or station, latest 10, Show all), and every Books table fitting from 320 px.

**Shipped:** built through Version 310 (I443). I382 fixed draft entry, I437 set the type scale and spacing, and I443 grouped the Feuds controls on phones, separated Contracts figures, reviewed headings and filters, kept Back visible and folded close crowd comparisons.

**Open:** None for these tables. See 61 and 116 for the remaining design work.

### 99. The copy deck: an editing pass over the live game (raised 2026-12-17)

The owner copyedited the live game (the six storyline introductions, the eight tabs, booking, correspondence, the Courier and the endings). The main finding: the game often explains what the player can already see. Direction: a terse interface, an opinionated booker, personal letters and lively sportswriting.

**Status:** §1, the six misleading lines, fixed in Version 231 (I364). §2 (Home) and §5 (the card and the booker) done in Version 232 (I365), with the Ringside audit’s A01, A02 and A05 (BACKLOG 100). Copy release 2 shipped in Version 236 (I369). It covers §§3, 4 and 9, from New Game and the optional guide through the six sets of goals and the final papers. Send feedback stays in Settings. Copy release 3 shipped in Version 237 (I370). It covers §§6–8, the Office and television, the Roster, Feuds, Circuit, Books and the Courier.

**Open:** None from the three copy releases. Keep the pronoun rule and civil dates in later copy.

### 100. The Ringside audit: the next round (raised 2026-12-18)

The owner's audit (Next-Round notes and the Ringside Audit PDF) found the game simulates promoting wrestling far more completely than it simulates experiencing it. Its list runs A (small obstacles), B (one complete Saturday), C (complete the show), D (let an ending create the next decision) and E (larger bets, tag teams first).

**Shipped:** A01 (the road's days from the actual loop nights), A02 (name the towns with no estimate) and A05 (the count-sensitive crowd line) shipped in Version 232 with the copy pass (I365). A03, A04 and A06 shipped in Version 233 (I366). Version 234 (I367) covers B01–B03 and B05–B07, the October regression, private order, house crew and official decisions on the page and in the ring. Version 235 (I368) adds B04, one legal finish change in Review Saturday with Apply and Undo. Version 236 (I369) and Version 237 (I370) complete copy releases 2 and 3 and keep the October 25 regression. Version 238 (I371) completes B with B08. Each eligible night reports the change in local interest and, where known, what the finishes cost. Version 239 (I372) completes C05, the sound of wrestling. The count, bell and crowd follow the recorded decision. See 89 for the approved listening set. Version 243 (I376) defers audio downloads for a muted show until the player switches Sound on.

**What was left** moved on 2026-12-24: complete the show (C) to 93, returns and public promises (D) to 141 and 149, and tag teams (E) to 14.

**Open:** The rest of C (complete the show), D (returns and public promises) and E (larger bets, tag teams first) remain open.

**Regression case:** the October 25 card, which closed on three straight DQs. Keep it as a saved test for B01 and B02 (a quiet flag at 3 consecutive DQs, or 4 dirty wins and DQs in a five-bout span). B04 tests a clean fourth, the two closing DQs that remain, the locked main and Undo.

### 101. Art direction for the whole game (raised 2026-12-18)

**Shipped:** art direction approved by the owner on 2026-12-18 (D237). Use the [four approved paintings](art/README.md) for all future artwork. Millbrook Armory sets the light and colour, the two Stroud–Slade strikes show faces in action and Wrestling on Channel 6 shows expression in conversation. The owner approved the first three match-show scenes in stills and in motion for Version 248 (I381). The [picture list](../design/art-list/README.md) records the playing copies, the drawings in code and the fallback views at Version 317 (I450). The opening’s three wrestling shots now use ink. See 76, 90, 93 and 110–113.

**Open:** D238 (2026-12-22) amends the direction: wrestling action is drawn in ink, places stay painted. Review the remaining painted bodies in motion with their inked heads under Q41. Keep the inventory current as pictures change. Use the approved match-show scenes in 110 for movement and expression.

### 102. Close a file from anywhere in it (raised 2026-12-18)

**Shipped:** in Version 240 (I373). × Close stays at the upper right down to Pay. Escape and Close return to the opener on Home or in the scrolled Roster sheet. The same header serves Show Files, pay envelopes and world cards. Checks 89 and 336.

**Open:** Confirm the original Home case on a Mac running Safari. The automated check passed in Chromium and Playwright WebKit.

### 103. Start with difficulty (raised 2026-12-18)

**Status:** shipped in Version 240 (I373). New Game starts with difficulty and its description. Advanced holds the philosophy, roster preferences, guide and territory. It keeps choices and reveals a bad territory. The story, goals and start action stay outside it. Checks 16, 124, 247 and 337.

**Open:** None for this playtest item. Play Demo keeps its own guide choice.

### 104. Draft by keyboard and see both sides (raised 2026-12-18)

**Status:** shipped in Version 240 (I373). Up and Down follow the displayed order. Home and End jump to either end. Space changes a pick. The footer keeps both sides, allowance, weekly cost, problems and advice in view through every change and on resume. Checks 49, 126 and 338.

**Open:** None for navigation and side counts. Draft averages and career comparisons remain in 106.

### 105. See the warning before locking the bout (raised 2026-12-18)

**Status:** shipped in Version 240 (I373). Current warnings stay high in the editor through the winner, finish and time choices. Blocking problems come first and advice allows a lock. Check 339 uses Ken Harlan and Hank Rourke in the fifth bout and corrects the pairing.

**Open:** None for this playtest item. Keep both October 25 drafts under 100.

### 106. The promotion's character, from the first pick onward (raised 2026-12-18)

**Status:** shipped in Version 247 (I380). Star Power, Ring, Talk, Look and age follow every draft pick. The Roster compares the first Office assessment, today’s regulars and proposed changes. Monthly figures, December reviews and the last four main events show how the promotion changes over time. See 87, 98, 104 and 108–109.

**Open:** None for the roster averages. Any effect of a promotion’s identity on booking or performance belongs to 87.

### 107. How every bout went (raised 2026-12-18)

**Shipped:** in Version 241 (I374). Around the territory gives every bout's result and critic's rating, groups the road nights by pairing and prints the full Saturday card. Open a pairing for its dated results or a town for the whole show. Weekly heat appears once. The paper reports repeated finishes, stale feuds and payoffs when the week supplies the evidence. See 11, 83, 93, 99 and 100.

**Moved to 123:** design any new measure of crowd reaction at the bell with the owner. Decide separately whether excitement or fatigue carries from bout to bout. Keep both distinct from weekly heat and each town's interest in the next visit.

### 108. Let the promoter overspend (raised 2026-12-18)

**Shipped:** in Version 246 (I379). New Promotion Mode careers start with $50,000. Draft ten or more, with fourteen recommended. All contracts share a 75-point limit. A point pays 1% of the ticket gate on a night worked. Guarantees cover the bench. The draft and roster show the cost and a sample week before the promoter commits. See [roster trials](ROSTER-REPORT.md), 70, 88 and D156–157.

**Open:** Watch how often crowded promotions fold in play. The initial tuning used 30 territories, with the computer free to cut costs after the draft. Stories and existing careers keep their terms.

### 109. Sign and release straight from the roster (raised 2026-12-18)

**Shipped:** in Versions 245 (I378) and 246 (I379). Sign and release several wrestlers in one review on the new terms. Filter free agents by side, availability, points and guarantee. See the effective dates, the new payroll and the bookings that need repair. Apply to the Office and confirm once. See 88, 97, 106, 108 and 114.

**Open:** The wider rotating market and rival promotions remain in 88. The promoter's roster averages and changes over time belong to 106.

### 110. Faces that belong in the action (raised 2026-12-18)

**Shipped:** Version 248 (I381) added the forearm strike, arm lock and raised wrist. Version 269 (I402) adds [three inked drawings per view](../design/finish-poses/batch/README.md) for the slam, knee drop, referee's signal and submission result. The cast includes the Midnight Condor and a women's division pairing. The submission comparison is staged. A working hold stops at the reach. Version 282 (I415) adds [six more views](../design/finish-poses/batch-2/README.md) for the belt, a match called off and a stoppage, including a giant and the women’s division. Version 284 (I417) gives the other casts and incomplete sets their own inked faces on the earlier figures. Version 305 (I438) adds [whole figures for heavy and light wrestlers](../design/finish-poses/bodies/README.md) in both views of decisions, title changes and matches called off. The same twenty careers go from 18 to 1,804 fully drawn finishes out of 1,920. Version 323 (I456) adds [the lean and strong women](../design/finish-poses/women/README.md). All 808 women’s finishes on the booker’s cards in twenty qualifying mixed careers now have both drawings. Version 322 (I455) adds [the giant](../design/finish-poses/giant/README.md) on either side, for the last 71 decisions, 23 matches called off and 22 title changes in the first twenty careers. All 1,920 now have drawings in both views. See 101, D213, D237 and D238.

**Open:** No build is left to draw. Keep the places painted. See 124 and 126.

### 112. A different picture for every New Game choice (raised 2026-12-18)

**Status:** Seven [New Game paintings](../design/new-game/README.md) ship in Version 266, with snow, steam and leaves on three storylines. A year from scratch keeps its small hall.

**Open:** Complete. See 98, 101 and 110.

### 113. A short opening sequence (raised 2026-12-18)

**Shipped:** in Version 262 (I394). A "Press any key" screen on the title painting, then a 16.4-second montage of the game's paintings and ringside sounds that ends on the title screen. It plays once per page load, any key skips it, and it follows the Sound and Motion settings. See the [design](superpowers/specs/2026-12-21-opening-sequence-design.md), 89, 92 and 101.

**Open:** None. Version 265 (I398) fixed the final review's eight minor findings: the crowd now fades under the closing bell, the skip button takes focus and says "Tap · skip" on touch screens, it sits inside the safe-area insets, the strike and the slam are cropped for phones, the sound check is stronger, the build enforces the 1 MiB cap, and no audio context starts before the first press. Version 260 moved the portraits out of the page, so the opening fits under the interim 4.5 MiB limit. The lock-up, the front row and the slam use Codex 15's 2000 × 1200 paintings in `design/opening/`; the nine paintings come to 1.0 MB, under the opening's 1 MiB cap.

### 114. Handle several decisions without losing your place (raised 2026-12-18)

**Status:** Shipped in Versions 244 (I377), 245 (I378) and 246 (I379). “About our pay” keeps several raises on one letter. Contracts due keeps the terms and answers together. The roster review handles several signings and releases for new promotions and one of each on the older rules. See the [design](superpowers/specs/2026-12-19-contracts-design.md), I352, I370 and 109.

**Open:** Complete for raises, renewals, signings and releases. See 108 for the balance follow-up.

**Playtest:** On Easy, start with the Office closed. Select The Phantom Terror (+$25), Sailor Elmer Tully (+$20) and Sergeant Stan Yates (+$42). The total should read +$87 a week. Undo Tully's raise and check for +$67. Review the two remaining raises together without reopening the letter or losing the current row on phone or desktop.

### 115. Hide matchups with warnings before booking (raised 2026-12-18)

**Status:** shipped in Version 242 (I375). In the fifth bout, the promoter can now see the cost of a Calder–Maddox rematch two weeks after the blowoff before choosing it. Hide matchups with warnings covers quick picks, Matchups, Pick wrestlers and requests for a suggested pairing. Show all brings the choices back. See 105 and the [design](superpowers/specs/2026-12-18-matchup-warnings-design.md).

**Open:** None for this playtest item. Warnings about a winner, stipulation, finish or length stay with those decisions. The booker still handles delegated cards.

**Playtest:** Hide Calder against Maddox while the warning applies. Keep both available against other opponents. Show the pair again on request with the reason visible before booking. When the penalty expires or a turn or title change reopens the pairing, the settled warning should stop excluding it. Check that a rematch with no warning remains available and that the player can recover when every choice is hidden.

### 116. Keep settings, Office figures and the way back in reach (raised 2026-12-19)

**Status:** shipped in Versions 243 (I376) and 249 (I382). See the [audit](PLAYABILITY-AUDIT.md) and [design](superpowers/specs/2026-12-19-playability-audit-design.md). Sound and Motion take effect even when the browser refuses storage. A muted show waits for Sound on before loading sounds. Send feedback reads clearly on navy. The Office shows both December budget effects on a phone. More and Dismiss keep keyboard focus in the new view. Small touch targets on the first screens and in files have room for a 44 px tap. A finished promotion names its unread paper, year review or dated close. The week button names the booker's card while browsing an untouched proposal and says when the broadcast comes next. See 94, 98 and 114.

**Open:** None for the seven fixes or card approval. See 114 for raises, 108–109 for roster rules and 101 for art. The delivery budget remains separate.

**Checks:** `save.test.ts`, `career-close.test.ts`, `show-sound.test.ts`, `show-play.test.ts`, `hub-next.test.ts`, `draft-controls.test.ts` and browser checks 299, 306, 322, 335, 338, 345–349 and 373–377. Keep both October 25 cards under 100.

### 117. Booking review: the reviews that shipped

**Status:** Reviews 00–07 shipped in Versions 250–257 (I383–I390). Version 256 also included the archived-name correction for 00, the verdict for 31, booking and Books repairs for 35 and recovery for 36. Versions 259, 261 and 263 covered the phone audit. The [assignment register](BOOKING-REVIEW-PLAN.md#assignment-register) lists the checks for each delivery.

**Open:** None for 00–07. The wider reviews, including 31, 35, 35A, 36 and 40, stay under [117 in Short term](#117-booking-review). Use the names below for later work, including Reviews 23, 24, 32, 37, 39 and 40.

#### Review 00. Replace Harbor City and Harbor City Wrestling

**Status:** Shipped in Version 250 (I383). Version 256 (I389) preserved custom names in archived letters and contracts through export, import and reload. The owner chose **Port Quinlan**, **Port Quinlan Wrestling (PQW)** and **the Tidewater Circuit**. Keep Payoff Wrestling as the title and the 1952 waterfront setting. See the [design](superpowers/specs/2026-12-20-port-quinlan-design.md).

Use Port Quinlan Memorial Hall, The Port Quinlan Courier and Port Quinlan Lamplight Classic. Earlier saves use the new house names throughout the career. Keep the four other stops, player names, save labels and internal identifiers.

**Open:** None for the rename. The illustrated Millbrook Armory sheet remains under 111.

**Checks:** `port-quinlan.test.ts`, `identity.test.ts` and browser checks 378–379 cover both a new game and the earlier names, including direct export, import and backup recovery. Keep the two October 25 cards under 100.

#### Review 01. Improve the title screen and communicate the game's premise

**Status:** Shipped in Version 251 (I384). The public cover introduces Port Quinlan Wrestling, the five towns, twelve weeks and the Lamplight Classic. Play Road to December stays beside Continue with the optional first-week guide. See the [design](superpowers/specs/2026-12-20-demo-title-design.md).

**Open:** None for the cover. See Review 02 for the opening booking decision.

**Checks:** Browser checks 110, 320 and 380–381 cover the introduction, both palettes, phone and desktop layouts, guide, story replacement, backup recovery, promotions and unfinished drafts.

#### Review 02. Make the first meaningful decision a wrestling decision

**Status:** Shipped in Version 254 (I387). Every fresh Play Road to December start opens with Stan's main event. The player can call the finish, change the pairing, book every bout or open the Office. One review covers the card, admission and December spending. The Courier follows the call across the tour. The guide adds coaching only. See the [design](superpowers/specs/2026-12-20-demo-opening-design.md).

**Open:** None for the demo opening. The opening uses Review 03’s wrestler introductions. Review 06 covers further coaching.

**Checks:** `save.test.ts`, `booking-intros.test.ts` and browser checks 320, 380 and 388–393 cover fresh and repeat starts, both guide settings, editing, delegation, conflicts, restoring the week and parity with New Game. Keep both October 25 variants under 100.

#### Review 03. Introduce each wrestler at first booking and revisit significant changes

**Status:** Shipped in Version 253 (I386). The call, builder and expanded running order introduce unfamiliar wrestlers and explain the stakes of the actual bout. A career remembers what the player has seen. See the [design](superpowers/specs/2026-12-20-wrestler-introductions-design.md).

**Open:** None for the introductions. Review 02 uses the same call. Use the permanent program profile for Review 07. Keep the optional introductions record through Review 36.

**Checks:** `booking-intros.test.ts`, `save.test.ts` and browser checks 385–388 cover the demo, two territories, a free agent, a rematch, a breakthrough, guide choices, profiles, skipping, old and current saves, separate careers and Promotion Mode.

#### Review 05. Make campaign victory conditions permanently accessible

**Status:** Shipped in Version 252 (I385). The campaign countdown, phone dock and working panels open Goals without leaving the current decision. Keep the saved requirements and the official results visible on every difficulty. See the [design](superpowers/specs/2026-12-20-campaign-goals-design.md).

**Open:** None for the Goals control. Use the same evidence for Stan's reports in Review 04 and the expanded verdict in Review 31.

**Checks:** `campaign-goals.test.ts`, `story-goals.test.ts`, `season-head.test.ts` and browser checks 100, 190–191, 202, 298, 312, 321–322 and 382–384 cover the six stories, earlier saves, the three difficulty levels, mid-booking focus, milestones, margins and the final marks.

#### Review 07. Expand individual wrestler biographies

**Status:** Shipped in Version 255 (I388). Each Talent File separates the personal biography, spectator program, booker's assessment and dated career history. Booking introductions use a detail from the same background. The 17 established wrestlers have individual stories. Generated wrestlers in both divisions keep a consistent background.

**Open:** None for the four sections. Leave changing ambitions to Review 08, wider development and comparisons to Reviews 14 and 34, and a possible background editor to Create a Wrestler. Keep the source of a personal history separate from the displayed program and the record earned in play.

**Checks:** `biography.test.ts`, `career-file.test.ts`, `save.test.ts` and browser checks 394–397 cover the cast, generated names, masks, sparse records, both divisions, a title change, signings, release, return, retirement and older saves.

#### Review 06. Explain the consequences of the first week's decisions

**Status:** Shipped in Version 256 (I389). The optional guide follows the chosen finish, Office proposal, undercard and actual results. Six later tips appear alongside the relevant events. Settings keeps the lesson book and the switch for later tips. See the [design](superpowers/specs/2026-12-20-first-week-coaching-design.md).

**Open:** None for Review 06. Keep the existing information limits on each difficulty when revising forecasts and results.

**Checks:** `coaching.test.ts` and browser checks 38, 40, 199, 320, 390 and 398–402 cover both openings, guide choices, change of finish, delegation, difficulty, results, all six later tips, dismissal, Play Ahead, Settings and reload.

#### Review 04. Give new players a recommended opening strategy

**Status:** Shipped in Version 257 (I390). Stan’s private reports cover takeover, monthly changes and urgent threats to a headliner. See the [design](superpowers/specs/2026-12-20-booker-reports-design.md).

**Open:** None for reports. Ask Stan and follow-ups belong to Review 29.

**Checks:** `booker-reports.test.ts`, `save.test.ts` and browser checks 153, 252 and 404–408 cover delivery, difficulty, the first call, older saves and the archive. Check 409 protects the shared font terms and page budget.

### 118. Overhaul wrestler pay and vary starting salaries

**Shipped:** Version 271 (I404, engine 0.71.0) passed the owner's playtest. The merged build combines opening trades, the Star Power walk and the draft Talent File. On 80 matched seeds, credit for dollars given up reduced pull weeks by 131 at 10 picks and 55 at 14. At 18 picks it missed the target by 21 (1,850 against 1,829), with zero pay-attributed exits in either mode. No promotion with credit folded. Existing saves keep their rules. [Design](superpowers/specs/2026-12-22-pay-trade-design.md) · [Both seed sets and pooled results](PAY-OPTIONS-REPORT.md#as-built).

Earlier status: raised for a separate design review. The owner wants to break the lockstep pattern in starting salaries and revisit the whole salary system. No replacement formula or implementation date has been agreed. The [opening pay study](OPENING-PAY-REPORT.md) measured 40 territories: every opening contract matches the wrestler's current ask (rating and guarantee correlate at 0.91), stars returned more gate per dollar than prospects, and Promotion Mode's guarantees take 33.9% of first-year pay against 12.4% in sandbox. See 88, 108, 109, 114, 117 / Review 10, the [salary plan](SALARY-PLAN.md) and I379.

Start with opening contracts. The current personal deals vary by wrestler, but the opening roster starts at each wrestler's calculated worth. Examine how existing pay, present market value and the terms a wrestler will accept could differ. Compare two similarly rated wrestlers, such as a prospect still on an inexpensive early deal and a veteran who signed at the height of a drawing run. Consider how much each values guaranteed money versus a share of the gate.

Review the full pay cycle from the opening roster and free-agent asks through nightly payouts, raises, renewals, underpayment and departures. Check how guarantees, gate points, roster limits and market changes affect the promoter's ability to hire and retain talent. Keep this work open independently of the negotiation changes in Review 10.

The owner accepted the 18-pick miss on 2026-12-22 and Version 271 is live. Seeds 1–40 gave +73 pull weeks and 41–80 gave −52. The wider pay review moved to 139: trade offers at renewal, on raises or for later hires, and any change to sandbox or storyline pay.
### 121. Open a wrestler's file from the draft (raised 2026-12-22)

**Shipped:** Built in Version 276 (I409). On Draft your roster the name opens the Talent File and the checkbox picks. Read the biography, spectator’s program, booker’s assessment and asking terms before signing. Close, Escape and Back return to the same name with the picks and totals in place. Checks 740–744.

### 122. Meet your roster after the draft (raised 2026-12-22)

**Status:** Raised for design with the owner. After Start the year, add a page between the draft and the first week. It shows the wrestlers just signed as a "choose your fighter" grid: portrait, ring name, side, tier and one line each. Selecting one introduces them properly: biography, look, ring style, strengths, ambition and ties to others on the roster. The aim is to get to know the cast before booking them.

**Folded into 150** on 2026-12-24. The wall of faces is live (132), and the introduction uses it.

**Open:** What the grid shows at a glance, how long the page should take, whether Stan comments, how it works on a phone, and whether the same view stays available from the Roster. See 106, 110, 117's biography and ambition reviews, 121 and 125.

### 126. Heads that match the bodies in the match pictures (raised 2026-12-22)

**Shipped:** Complete in Versions 270 (I403) and 284 (I417). The owner approved Slade and Radford beside the pin referee at 200 px. All 95 portrait keys now have both inward views in ink in the [six wide flashes](../design/inked-heads/batch/README.md) and [all twelve finish pictures](../design/finish-heads/README.md). The pale edge at the neck is toned down in both.

**Decided** (the owner, 2026-12-22) to draw each head from its portrait key so every wrestler keeps the right face. A failed strip keeps its painted cut-out.

### 127. A week on the road told as a story, not five copies (raised 2026-12-22)

**Shipped:** built, Version 274 (I407). Version 279 (I412) gives the smallest house its own sentence in the Courier and corrects the note about a repeated result in Your Calls. Version 283 (I416) rotates leading towns and headline forms, mentions the repeated ending at most once in three stories and keeps the printed choice in the Books.

The owner: the Courier and the results repeat "five nights running", "won dirty five times" and "on all five nights". Each town did see the same booked result, but the paper reads as if the five nights were identical. It should be told more subtly, within the story.

**Found:** the booked winner and finish hold every night of the loop, but the crowd, the gate and the critic's stars differ by town. The lead (`packages/web/src/courier.ts`, `loopLead`) and the bout lines (`boutGroups`) count the repeats instead of using those differences. The same counting appears in the results recap and Your Calls (`packages/web/src/main.ts`).

**Open:** No remaining copy fixes here. Version 278 (I411, item 123) varies the nights within the booked result.

### 128. An engine audit: do the variables interact the way they should? (raised 2026-12-22)

**Shipped:** done. [The audit](ENGINE-AUDIT.md) is on main, with what it suggests trying next.

The owner asked how much the two wrestlers' styles and numbers affect their heat and their matches, and wants an audit that every variable interacts in an interesting and appropriate way.

**Found** (engine on main at 19a5cc8):
- **Match quality** rests on the pair's Physicality, Storytelling and Persona, weighted 60% to the weaker worker. Face and heel strength (×0.70 to ×1.30, or ×0.85 for the same alignment), heat (Heat^0.41), length against the pair's range, slot, production, hype and whether both cooperate (×1.00, ×0.70 or ×0.45) multiply it.
- **Ring styles** matter very little. Only three pairs fit (Brawler and Technical, Technical and Aerial, Power and Aerial), each worth about 5% of the match, and only in bouts of 14 minutes or more. Every other pairing, including the same style twice, gets nothing.
- **Heat** starts from the pair's mean Storytelling and Persona plus a random draw, then builds each week from that week's stars, a framed promo, the booker's Long-Term Planning, a story angle and the finish. Styles, Physicality, size and weight play no part in it.

### 130. A results page you can act on (raised 2026-12-23)

**Shipped:** in Version 348 (I481, [Q107](queue/Q107-why-it-went-that-way.md)), the reasons behind each result, and Version 349 (I482, [Q108](queue/Q108-the-paper-in-pictures.md)), the page itself. Version 361 (I494) then put the headline first, over one picture (173). The owner approved the second sketch: [page 3 of A week in pictures](../design/week-in-pictures/week-in-pictures.html) ([still](../design/week-in-pictures/paper.webp)). See [the design](superpowers/specs/2026-12-24-week-in-pictures-design.md).

The owner, on the page after a week is run: "This page, especially its layout, and especially its art placement, need review. It also needs to be more practical, about what worked, what didn't, and why, so its actionable." On 2026-12-24, on the Courier after week 1: "Same thing with this page. No graphics, no visuals, nothing to engage the player."

**The second sketch** keeps the first one's order and shows it: the finish as the front-page photograph, what worked and what didn't with a face or a hall and one button each, every match as a photo result with the loser in shadow, the halls coloured in as far as they filled, and the wrestlers whose Star Power moved.

- [Q20's study](WHAT-WORKED-REPORT.md) ranks the causes on 15,600 nights. Over 12 weeks, today's page never named the biggest thing the player could have changed. The causes worth a line, in order: feud heat (moved 85% of houses and 31% of ratings), the ticket price (63% of houses), the weaker partner (27% of ratings), sides and roles (22% of houses, 13% of ratings), and a pairing that needs a rest (16% of ratings). Chance alone moved 31% of ratings by more than a quarter star, so one bad night shouldn't be blamed on the booking. The report has a line written for each of the 12 weeks.
- [Q15](queue/Q15-last-time-here.md) adds what each town saw last time, inside the rows the page has now.
- See 24 and 117 (Reviews 19, 24, 29 and 30) for earlier requests along the same lines, and 124 for the art.

**The first sketch** (`design/results-page/`, the owner's own week 14; the changes since last time and some stars are stand-ins):

1. The Courier's story with the main event's finish beside it, and the week's money once. Today the page gives the money three or four times and puts its largest picture, the couple watching television, halfway down.
2. *What worked* and *What didn't*, at most three each. Each has the fact, the reason and one button that goes to the place to act on it. Today the clearest lesson ("Another sellout at $1.25, up from $1.00") is a small grey line where the paper ends.
3. Night by night: seats filled as a bar, the change since last time, the main event's stars and what the night made.
4. The card in one line a match, and Channel 6 in its own box with a small picture.

The second sketch replaced this one.

### 132. Pick wrestlers from a wall of faces (raised 2026-12-23)

**Shipped:** in [Q21](queue/Q21-face-wall.md) (Version 292, I425). The owner approved the sketch on 2026-12-23. Version 318 (I451) adds the pair's heat, which the owner missed on the wall.

The owner, on the Cards screen's Pick wrestlers tab: "This 'Pick Wrestlers' screen should show your wrestlers' portraits in a grid like classic Street Fighter. When you click on a face, it should show you stats about that wrestler. Once you select them, you click on a second wrestler, and that shows a proposed matchup between the two."

Today the tab is two pick lists of names, with a box to hide matchups that carry a warning. The painted portraits are already in the game for every wrestler, so this needs no new art.

**The sketch** (`design/pick-wrestlers/pick-wrestlers.html` can be clicked; the faces are the game's, the numbers are made up):

- *The wall:* every wrestler on the roster, strongest names first, with Star Power on each. Anyone hurt or already on the card is dark and says why, and can still be looked at.
- *The first click* puts a wrestler in the left corner with side, style, age, Star Power, Ring, Talk, Look and the running feud. Another click swaps them. Pick, or a second click on the same face, keeps them.
- *Then every other face shows the match it would make,* with the booker's choice marked. A click fills the right corner and the proposed match appears between them: the rating, one line on why, any warning, and Book this match. Clicking other faces compares opponents.
- *After that* the winner, finish and length are chosen as they are now.
- *Phones:* the corners sit side by side over a wall four across, and a pick brings the face-off back into view.

**My calls:** the wall replaces both pick lists. It never hides anyone, so Hide matchups with warnings leaves this tab and the warning is given in the face-off. Each level shows only what it shows now: on Hard there's no rating on the faces and no booker's choice. In a mixed game the wall has men and women in two groups, and the first pick darkens the other group. The arrow keys move around the wall.

### 133. Make the broadcast pick a real choice (raised 2026-12-23)

**Shipped:** the owner chose offers, one for each reason to be on television, and liked [the sketch](../design/broadcast-offers/broadcast-desk.html). [The design](superpowers/specs/2026-12-23-broadcast-offers-design.md) is approved, and [the build plan](superpowers/plans/2026-12-23-broadcast-offers.md) covers the first release, Version 306. It shipped in Version 306 (I439, [the report](BROADCAST-REPORT.md)) with three small gaps closed (I461). The owner accepted the six limits it misses on 2026-12-23.

The owner, on the Broadcast Pick for Channel 6: "This needs a UI/UX/gameplay redesign. At the moment, I just pick the highest rated match, and the highest rated talker, maybe tweaking for facts and circumstances if glaring. There's no sense of choice or tradeoff, no big upside, no busts. It's just kind of rote. It needs a complete redesign in how it works, both visually and within the game."

**Why it's rote** (`packages/engine/src/sim/tv.ts` and [the TV report](TV-REPORT.md)):

- *Everything points the same way.* A better match and a better talker always raise the one number on the page.
- *An interview can't flop or catch fire.* It's worked out from Talk and charisma alone. Only the match varies on the night.
- *The cost is out of sight.* Tuesday's broadcast does nothing for that Saturday's house. Giving a match away hurts the same pairing one and two weeks later.
- *Little is at stake.* In the last test (100 territories, engine 0.32.2), the best way of using television beat the worst by about $8,500 over 25 broadcasts, in territories finishing with about $120,000. The home hall was sold out on over 90% of nights, so a match given away hardly shows at the gate.

**Three directions** (the owner chose the first):

1. *Three offers.* Each week the desk holds three ways to use the half-hour, each somebody's idea and each good for something different: win the audience by giving away a match people would pay for, sell Saturday with a challenge that lands or falls flat, or take a chance on somebody who may die on the air or come out a star. The names can be swapped. About half a minute a week. **Recommended,** with a live moment from the second on some nights.
2. *Run it live.* The player directs the show piece by piece while a dial shows who's still watching. The most drama, the most time each week, and the hardest to keep fresh.
3. *Build a story over weeks.* Put somebody's story on the air, and each week keep building it or cash it in at a paid show. Holding on pays more and risks more.

With any of them, Tuesday's broadcast has to move that Saturday's house, and the results have to show who broke out and who bombed. Numbers come from testing.

**Related:** 82 (the production screen, the network's notes, and "stars that make it on TV should get a noticeable bump"), 80 (the two announcers) and 58 (Channel 6's numbers).

**One offer for each reason** (the owner, 2026-12-23): "Let's also think about the various purposes of putting matches on TV in this historical era, and have the game reflect that. You would put a match on because it would draw viewers, but also to build stars, to promote local feuds or visiting champions, etc. We can have more than three offers, if they each are designed to accomplish a unique goal. But we have to measure and display those effects." On the sketch: it "looks excellent so far."

| Offer | What it's for | How it's measured | What can go wrong |
| --- | --- | --- | --- |
| Win the audience | Give the station a match people would pay to see | Audience, against the 20.5 the station wants | The feud cools, and Saturday sells less if it's the same match |
| Heat up a feud | A challenge or an attack | The feud's heat | It falls flat and the feud cools |
| Make a star | Somebody new on the air | The newcomer's Drawing Power | The newcomer freezes, and fewer watch |
| Sell Saturday | The big card's main event, face to face | Tickets | It sells nothing |
| Bring in the visitor | A visiting star before his date | Tickets for that date | The local who loses to him draws less |
| Win over a town | What the station's own town loves (Version 285) | That town's popularity | They boo it |

Only the offers that fit the week come up. Each shows a range before the broadcast and the result after it, and a running table keeps what television has done. Some nights a live moment asks for one more decision.

**From the period,** as far as web searches can check it: promoters used free television to advertise paid cards, local title matches and [visiting world champions](https://en.wikipedia.org/wiki/National_Wrestling_Alliance_on_television). [Chicago's promoter](https://en.wikipedia.org/wiki/Fred_Kohler_Enterprises) made stars on a national show and hired them out to other territories. In Southern California some of the best main events were [kept off the air](https://legacyofwrestling.com/BeatChamp.html) to protect the gate. Buying television time to starve a rival is one for 58's rival promotions, if they come.

**Next:** the owner's approval, then the plan. Two things changed from the sketch. Big Saturdays sell out 82% of the time, so Saturday is sold a week ahead, while its price can still be raised. Ordinary careers have no visiting stars, so "Bring in the visitor" waits for them (6).

### 134. Rename Star Power (raised 2026-12-23)

**Shipped:** in Version 351 (I484, [Q111's report](queue/reports/Q111.md)). The owner chose Drawing Power on 2026-12-24 (D239). The tier called Star keeps its name.

The owner: "I'm also afraid 'Star Power' of a wrestler is too similar to 'star rating' of a match. Should we change 'Star Power' to 'Draw Power'?" **Recommended:** Drawing Power. "Draw" already means a match nobody wins, on about 135 lines.

**Size** (main at `0d721baf`): about 65 lines the player reads, in 16 files. The short label SP would be DP. About 150 lines in tests change with them. The code can keep its own name for it. The new name is three letters longer, so table headings and phone rows need a look. One Build job.

**Also to decide:** the tier called "Star" on the roster, in promos and in the records.

### 136. Jobber, Veteran, Champion (raised 2026-12-23)

**Shipped:** in [Q22](queue/Q22-level-names.md) (Version 293, I426). Veteran remains the default. The three save identifiers and information limits are unchanged.

The owner: "The difficulty levels should be changed to 'Jobber', 'Veteran', and 'Champion'." They replace Easy, Normal and Hard. What each level shows stays the same.

### 137. The approved cards look unfinished (raised 2026-12-23)

**Shipped:** in [Q23](queue/Q23-approved-cards.md) (Version 294, I427). Each bill opens on its own card. The other card stays as approved.

The owner, on the Card tab after both cards are approved: "I'm not sure what we want here, but I know this definitely doesn't look finished."

**Why:** the week's work shrinks to one receipt line ("loop: … on top (the booker's, approved), 76 min · Saturday: …"), one button, and an empty page (`cardsOffStep` in `packages/web/src/main.ts`). The Office's page in the same state got its own Approved report. This one never did.

**Approved:** two printed bills side by side, stamped Approved. One is the road card with its four towns, the other the big Saturday. Each shows the main event's two faces, every match with who wins, how and how long, the running time and the ticket price. Under each: who booked it, and a button that reopens that card alone. Saturday also opens the wall poster. On a week without a big Saturday, there's one bill. The level's own rules decide what's shown.

**Checked:** browser check 960 reopens and changes each card in turn. The other card and its call stay as approved.

### 138. Then and now, on more pages (raised 2026-12-23)

**Shipped:** in Versions 310, 316 and 330 (I443, I449, I463). The results page, the last row below, goes with 130.

Version 310 (I443) aligns the numeric averages and changes to one decimal on every roster comparison. Version 316 (I449) brings Opening, Current and Change to each town in the Circuit and each signed wrestler in the Talent File. Version 330 (I463) compares four weeks in the Books and the first and latest matches of an open feud. [Q59](queue/Q59-last-of-the-old-art.md) replaces the masked face (101).

The owner, on the roster's averages (Opening, Current, Change): "This Opening and Current comparison is great, and I'd like to find ways to incorporate the ideas elsewhere as appropriate."

**Why it works:** the same few numbers twice, one under the other, with the change worked out. No chart to read, and no advice.

**Where it would help:**

| Page | Then | Now |
| --- | --- | --- |
| Circuit, each town | Opening feeling and average paid attendance and gate over the first four visits | Current feeling and the last four visits (I449) |
| Talent File | Opening day or the latest signing | Current Star Power, Ring, Talk, Look, age and weekly pay (I449) |
| Books | The opening four weeks or the same four last year | Closing cash, average weekly gate and crowd over the last four weeks (I463) |
| A feud | Its first two matches, or its first in a short run | Heat at week’s end, average crowd and rating over the last two or the latest (I463) |
| The results page | What you expected | What happened, as in 130 and 133 |

**Where it wouldn't:** pages where the player is choosing, such as Matchups. There, 135's "what it should do" is the better tool.

**Small fixes on the page the owner likes:** I443 keeps the decimal on whole numbers ("55.0" under "54.8", "+3.0" beside "+48.2"). A masked free agent (The Iron Challenger) still has the old drawn face, which is one for 101's list of old art.

### 144. A good early match can steal the show (raised 2026-12-22, from Q6)

**Closed** on 2026-12-24. The owner keeps today's split (D242). On today's rules the change would cost 7.8% of weekly profit ([Q112](queue/reports/Q112.md)). The numbers below are the older study's.

The main event is the best match on 71% of nights, so the card's order rarely surprises anyone. [Q6](EARLY-MATCH-REPORT.md) tried moving some of the main event's production money to the opener. [Q19](OPENER-SHARE-REPORT.md) checked the answer on 200 fresh territories.

- **At 30%,** an early match is the best of the night 10.2% of the time, up from 8.7%. The main still wins 66%. Put your best pair on first and it steals the show 24% of the time, up from 19%.
- **The cost** is about 1.8% of weekly profit, and could be anywhere from a 6% loss to a 3% gain. At 40% the loss is 5.7%, so Q6's first answer doesn't hold.

**Recommended:** build it at 30%, with a line in the booker's voice so the player knows an opener can be worth a good pair. It changes ratings in every new career, so it should ship away from the towns (backlog 123, step 6) and the living market (139), one at a time.

### 145. The same game in every browser (raised 2026-12-23, from Q18)

**Shipped:** in Version 297 (I430, [Q26](queue/Q26-draft-check.md)).

[Q18](SAME-EVERYWHERE-REPORT.md) played 40 territories on a Mac in four ways and compared them with Linux. Every winner, crowd, star rating and bank balance matched for a year. The last digit of some hidden numbers doesn't, and one safety check reads that digit. A save moved between browsers can be refused a rebuild for no real reason.

**Open:** whether to use one set of maths everywhere, so worlds match to the last digit. Nothing needs it yet. It would matter if two players ever compare or share a world.

### 146. Play ahead sits under the bar in Safari (raised 2026-12-23, from Q23)

**Shipped:** complete in Version 298 (I431), built from [Q31](queue/Q31-safari-play-ahead.md).

In WebKit, the engine behind Safari and every iPhone browser, **Play ahead** in the Office was under the bar at the bottom of the screen and a tap missed it. The keyboard didn't start it either. CI only runs Chromium, so nothing caught it. The job also adds a short WebKit run anyone can start by hand.

### 147. Six small fixes from the next-ten playtest (raised 2026-12-23, from Q27)

**Shipped:** complete in Version 299 (I432), built from [Q32](queue/Q32-playtest-fixes.md).

[Q27](queue/reports/Q27.md) played three careers on Versions 280, 281, 286, 287 and 289 to 294 before they shipped and found nothing broken. Still rough: a length warning printed twice on phones, neighbors with the same childhood, "pilot" after the pilot is over, the feud payoff line that joins two sentences, "a night" for a single Saturday, and one Courier story printed twice in a season.

### 151. Three lines the towns playtest caught (raised 2026-12-23, from Q36)

**Shipped:** in Version 307 (I440).

[The towns playtest](queue/reports/Q36.md) asked to hold towns with tastes for two false claims. The towns had shipped a few minutes earlier, so the fix follows as its own version.

- **Port Quinlan's crowd.** Monday's crowd is compared with the last Monday show, because Saturdays draw differently. After a big Saturday the page still called that Monday the "last visit". It now says "since the last Monday show".
- **A disqualification called clean.** When the booker protects a star from a clean loss he books a DQ, but his reason still said "clean". Every reason now says the finish he booked.
- **Two winners that read as one piece of advice.** In a week with a Saturday card, his line about the town you're winning over now starts "On the road" or "On Saturday".

**Left alone:** the feuds that ended early in week 17 of two careers. The page warned first, and the player took the warning.

### 152. A plan could book a finish the match doesn't allow (raised 2026-12-23, from the Version 299 playtest)

**Shipped:** in Version 313 (I446).

In [the playtest](queue/reports/play-299.md), a feud plan called for a disqualification in a week when the booker had made Saturday's main event a no-disqualification match. The show couldn't run, and "Book it as scripted" put the forbidden finish back.

- **The plan wins.** The plan is the player's choice and the rule was the booker's, so the rule comes off. The main event's call says so before it's locked, and so does the line beside "Book it as scripted".
- **The other one-click fixes had the same gap.** "Make it the blowoff" and "Give them the clean win" could leave a two-out-of-three-falls match with a drawn score. Swapping a feud into the main event left each match's rule behind. All of them now leave a card that can run.

**Left alone:** a plan's week doesn't stop the booker from ending the feud early. The call offers "Keep it going", and the plan warns.

### 153. The plan said December, the card said November (raised 2026-12-23, from the Version 313 playtest)

**Shipped:** the two High findings below are fixed in Version 314 (I447), now live. The quiet weeks stay open under 123 and 133.

[The playtest](queue/reports/play-313.md) finished three careers on Version 313. The planned disqualification now runs (152). Two High problems came up twice each:

- **Book it as scripted** said the December plan was on track, then put the end of the feud on the November card. The warning at approval asked for the winner and finish already chosen. **Keep it going** cleared it.
- After Channel 6 ended in September, Load Game said "Classic finished".

It also found stretches of three to five weeks with little to decide: 13–16 and 26–29 in Promotion Mode, 48–50 in Road to December, 31–33 and 35–37 on Channel 6. The TV offers (133) should help the last. See 123 for the rest.

### 154. How long a week takes (raised 2026-12-23)

**Shipped:** in Versions 321 and 329 (I454, I462). A living week now costs 12.15% and 14.92% more than an older one in the two samples, inside the 15% limit. A repeat gave 14.97% and 14.00%.

[Q56](queue/Q56-where-a-week-goes.md) studied it. [Q62](queue/reports/Q62.md) built three changes, live in Version 321 (I454). On the same 20 careers every weekly save matched through two seasons and a reload. Delegate went from six to four engine calls and eight weeks of Play ahead from 34 to 25.

[Q71](MARKET-REPORT.md) repeated the original test after Q62. Weeks still cost 15.88% and 17.88% more against a 15% allowance. [Eight weeks in the browser](WEEK-TIME-REPORT.md#q71--two-shipped-markets-in-the-browser) fell from 411 to 365 ms since Version 295, one week rose from 197 to 206 ms. Version 329 closed the gap.

### 155. Matchups as a face-off, not a table (raised 2026-12-23)

**Shipped:** in Version 319 (I452, Q60) from the [approved sketch](../design/matchups/matchups.html). Champion keeps the booker's pairing, as agreed in Q60.

The owner, on the Cards screen: "The Matchups Page needs the same UI/UX improvements as the Pick Wrestlers page, with showing the two portraits larger, details about the match, etc. Again, I like this experience better than the table/spreadsheet."

Matchups suggests matches. Pick wrestlers starts with a wrestler. Both show the same large portraits, details and warnings. Matchups opens on a booked pairing, a due plan, the booker's pick or the first tile. Selecting a tile previews the match. Book this match takes it to Winner.

The wall shows ten tiles and a button for the rest. Best rating and Most heat order the best 25 plus every running feud. Feuds only and Hide warnings narrow the list. Champion lists every pairing with the feuds first, shows current heat and hides ratings and forecasts.

Related: the owner also wants to see whether the broadcast offers' cards can be used elsewhere (135).

### 156. Six things the last two playtests found (raised 2026-12-23)

**Shipped:** in Version 331 (I464, [Q85](queue/reports/Q85.md)).

From [the first hour, by three newcomers](queue/reports/Q81.md) and [the Version 325 playtest](queue/reports/play-325.md).

- **Different towns compared.** The paper sets a forecast for four towns against the crowd in all five, so the first trip to Port Quinlan looks like double the forecast.
- **A draw chosen, a win described.** The booker's proposal stays under the choices without his name on it.
- **One finish, "4 of your bouts".** The booker's own changes to lengths are counted as the player's.
- **A last broadcast that can't sell anything** still offers to, in the older Wrestling on Channel 6.
- **A minus on its own line.** At 320 px a loss in the Play ahead recap reads as a gain.
- **Back in week 51** of a story that ends in week 38.

**Kept for other items:** why a main event with a best guess of 4★ came in below the low end of 3★, and how many seats the promotion money bought (130); five of seven broadcasts between the same two (133, where the new offers should help).

### 157. A payoff booked after the visitor has gone (raised 2026-12-24, from the Version 327 playtest)

**Shipped:** in Version 332 (I465, [Q86](queue/Q86-payoff-in-reach.md)).

In [Road to December](queue/reports/play-327.md) (territory 333, Jobber) the booker told the player to hold a feud's payoff until December 20, week 51. The opponent was a visiting star whose tour ended in week 49, with three dates left. The plan read "on track" until week 45. The booker should count the visitor's last date and the dates left before naming a payoff, and the plan should say so as soon as the two no longer fit.

### 158. Book the bout face to face (raised 2026-12-24)

**Shipped:** in Version 346 (I479, [Q105](queue/Q105-book-the-bout.md)). The sketch is [page 1 of A week in pictures](../design/week-in-pictures/week-in-pictures.html). See [the design](superpowers/specs/2026-12-24-week-in-pictures-design.md).

The owner, on the screen that sets a bout's winner, stipulation and finish: "This page needs a UI/UX enhancement like the other booking pages. It's still a text screen/spreadsheet/table." The wall of faces (132) and Matchups (155) show the way: two large portraits, the key facts between them and one choice at a time. The screenshot is week 1, the main event of a new Promotion Mode career, with The Phantom Terror against Bob Tully.

- The wrestlers are introduced in two lines of text under two small portraits. One name sits below its picture and the other above, and the right third of the header is empty.
- The finish is a table of heat, Star Power and the crowd's reaction, one tall row each.
- The booker's two ideas, the way the match is sold and the first choice all say who might win, one after another.
- Keep every figure the screen shows today, the keyboard order, Easy's narrower ranges and what Champion hides.

**The sketch:** tap the face of the wrestler who wins, then one of four drawn endings of this very match. Each ending carries its heat, Star Power, the crowd's reaction and what it does to the story. The kind of match, the length and the booker's two ideas follow, and *Lock & next* stays beside the result.

### 159. A finished card worth looking at (raised 2026-12-24)

**Shipped:** in Version 347 (I480, [Q106](queue/Q106-the-finished-card.md)). Home shows the main event drawn in the ring, what's at stake, the rest of the matches as photo pairs, each stop on the trip and the microphone spots. The sketch is [page 2 of A week in pictures](../design/week-in-pictures/week-in-pictures.html) ([still](../design/week-in-pictures/finished-card.webp)). See [the design](superpowers/specs/2026-12-24-week-in-pictures-design.md).

The owner, on Home with the whole card set and not yet run: "This page also needs a UI/UX upgrade. We just selected a whole card, and we just show two photos and a bit of info. We need to get people excited about the card, about the circuit, about the matchups, about the impact the matches will have on the feuds and the wrestlers, etc."

- Today the page shows one road painting with the main event's two faces, the ticket price, the top star and the date of the next big show. The other five matches, the towns ahead and what each match could change aren't there.
- **The sketch:** the main event drawn in the ring, with what's riding on it: whose Star Power moves, how hot the feud gets and what happens to the story. Then the other five matches as photo pairs, the four towns with what each one likes and whether this card gives it to them, the microphone spots, and the weeks left to the next big show.
- Keep *Approve & Run* as the page's one main button, and keep *Change the card*, *Undo*, the booker's report and the week's notices. Every figure comes from forecasts the game already makes. A town shows an expected crowd only after its first show, and Champion hides the figures and the tastes.

### 160. The dropped feud and the silent call (raised 2026-12-24, from the Version 306 playtest)

**Shipped:** in Version 345 (I478, [Q104](queue/Q104-the-dropped-feud.md)).

From [the first playtest of the new broadcast](queue/reports/play-306.md), where the offers earned their place: the last sales pitch was the difference between a September gate of $10,000 and one of $9,425, against a goal of $9,500.

1. The office dropped its own feud in week 49 while the player's pinned December ending read "on track". Pinning an ending should take the feud over, as *Make it the headliner* does, and the card should warn before approval.
2. After a live call, nothing says what reached the people at home. One sentence belongs beside the audience figure.

### 161. A payoff at every December Classic (raised 2026-12-24, from Q100)

**Shipped:** in Version 356 (I489, checks 1590 and 1591, [the report](queue/reports/Q117.md)). The owner said yes on 2026-12-24 (D241). With the booker making every choice, the season is won in 65% of territories, up from 46.5%, more than the 15 points the brief allowed. The owner then chose to raise the goals to about half (D249). That shipped in Version 375 (I509) on 2026-12-25: the payoff has to rate 3.75★.

In Road to December, 26 of 100 territories still reach the Lamplight Classic with no feud ready to settle. [Q100](queue/reports/Q100.md) found one cause for 23 of them: the booker settles every feud he has in November, and a new one can't be ready in the weeks left. An ordinary career doesn't have the problem. All 100 had a feud ready for their first December.

**Tested:** he starts a third feud in weeks 44 to 47 when both of his would be past ten weeks by December. If November would still use up every feud, he saves the hottest one. Together these gave all 100 territories a payoff at the Classic, for about the same gate.

**The catch:** the same two people headline November and December in 38 territories, up from 21.

**Decided:** build both, for Road to December only. The final night of a story called Road to December should have a payoff on it.

### 162. Repair the phone (raised 2026-12-24, by the owner)

**Shipped:** in Version 350 (I483, [Q110's report](queue/reports/Q110.md)). The findings are in [the phone review](PHONE-REVIEW.md). The next two releases are 163 and 164.

"Let's do an audit of the iPhone mobile layout. The buttons and text are still a little confusing, and haven't adapted perfectly." This is the first of three releases: the Card tab's overlapping boxes, the bell over HOME, the More sheet's cut row, the boxes that make Safari zoom, and buttons too small for a thumb.

### 165. Say how the game is made (raised 2026-12-24, from the forum scan)

**Shipped:** in Version 374 (I508) on 2026-12-25, in the words the owner approved (D249). The announcer and the crowd joined them with Version 372.

Players' angriest complaint is finding AI pictures nobody told them about. Credits lists the typefaces and says every name is invented, but not that the pictures were made with AI. One plain line in Credits, and the same on the store page if there is one. Steam asks for it there. Music (143) belongs in the same line, and so do the code, the voices and the writing: it is the short version of the disclosure in 175, in the same words.

### 168. Five places where two pages disagree (raised 2026-12-24, from Q109 and the Version 331 playtest)

**Shipped:** in Version 355 (I488), on 2026-12-24, from [Q115's brief](queue/Q115-one-answer.md).

[Q109](queue/reports/Q109.md) compared 6,663 pairs of readings of the same fact on Version 331 and found four disagreements. [The playtest of the same version](queue/reports/play-331.md) met one of them in another career and added another. A fifth turned up on 2026-12-24 while joining the new paper.

- Home calls a feud the hottest when the face-off above it is hotter (33 of 59 weeks).
- The broadcast result puts $868 down to a 25¢ rise that brought in $833.25. The rest came from ticket sales.
- The booker pitches a new feud without counting a turn already waiting in the Office.
- The paper says to keep building a feud after the visitor's last date.
- In a career's first week the paper can blame four weeks of heavy bookings.

Two more from the playtest are already fixed on the next release: what happened after your live television call (160, Version 345), and a loss whose minus sign broke away from the figure (the new paper, checked over five losing weeks at 320 px).

### 169. Five smaller things from the test of the next release (raised 2026-12-24, from Q116)

**Shipped:** in Version 358 (I491), on 2026-12-24, from [Q118's brief](queue/Q118-reasons-you-can-act-on.md).

[Q116](queue/reports/Q116.md) played the next release for three 12-week careers. It found seven problems. The two serious ones are fixed in Version 357: taking over the card wiped the main event just chosen, and the paper could picture the wrong match under a new champion's headline. The rest:

- The same paper can say 46 more paid and 63 fewer paid. Both are right, but they compare different things.
- A timing reason opens a record without marking the night, or a minutes box without last week's figure.
- Two opposite reasons open the same page about a hall, and neither names the match behind it.
- A steel cage match gets a picture with open ropes.
- One line calls a pairing fresh and says it's wearing thin. This goes into [Q96](queue/Q96-when-a-pairing-wears-thin.md).

### 170. The sound of show night (raised 2026-12-24)

**Shipped:** in Version 372 (I506) on 2026-12-25, as proposed below (D249).

The owner bought credits "to make more songs or sound effects. Ring announcing, etc." The office music (143) stops when a show starts, and the show has only a bell, a crowd and impacts.

**In hand** ([originals and notes](../design/show-sounds/README.md)): a big band for before the bell, a short piece for a new champion, an opening for the December Classic, and nineteen calls by a ring announcer, with a welcome for each of the five towns. The crowd came on 2026-12-24: waiting, a cheer, a boo, a gasp, an uneasy murmur, a swell and a level roar (the owner: "That recording sounds great"). Today's crowd is built from cloth, footsteps and filtered instruments, because no free recording of a real crowd was found (89).

**Proposed**
- *Before the first bell:* the band plays under the night's title. The Classic has its own opening. The announcer welcomes the town.
- *Each match:* "This contest is scheduled for one fall", or the call for its kind of match. The main event gets its own.
- *At the finish:* the winner, a disqualification, a draw, and "still" or "new champion". The page prints the names, because every career makes up new ones.
- *A new champion* gets the short piece, once, over the belt.
- *Quiet in between.* Matches keep the crowd and the bell. Double speed stays silent.
- *One switch.* The Sound switch covers all of it. The announcer needs his own only if he wears thin.
- *Loaded when needed,* like the tunes, so the page doesn't grow.

**Ties:** 89 (sound), 93 (the big nights), 143 (office music), 165 (an honest line in Credits, which has to cover the voice too).

### 171. Heat as a number in the list of matches (raised 2026-12-24)

**Shipped:** in Version 359 (I492).

The owner, on the list of matches: "this screen needs to show the numerical delta on Heat so the user can know if its worth exploring without clicking on it." Each match and each face shows the week's change beside the heat letter, and it's the same figure the match sheet gives once you book it.

### 172. Faces that don't blend with their bodies (raised 2026-12-24)

**Shipped:** in Version 360 (I493).

The owner, on a picture from the show: "Some of the faces still are not blending well." The heads are paler and more finely shaded than the bodies they sit on. In the owner's picture Harv Kruger has a light face on a dark body, and the Jackal's face is lighter than his neck.

### 173. The results page opens on pictures, and the headline comes third (raised 2026-12-24)

**Shipped:** in Version 361 (I494, checks 1640 and 1641). The headline runs across the top, one large picture sits under it, and the story, the three figures and your call stand beside the picture. A broadcast's result comes right under that.

The owner: "This layout is not very useful. Three images stacked on top of each other, various sizes, the headline is in the middle of the page, etc." After a show the page stacks the full hall, the referee's decision and then the paper with two more faces. Put the headline first with one main picture, and what the week means straight after it. [The paper in pictures](queue/Q108-the-paper-in-pictures.md) (Version 349) already rebuilt the paper itself.

### 174. "Met last week" stays up when you tap another match (raised 2026-12-24)

**Shipped:** in Version 362 (I495, check 1650). While a list is open, the match on show says its own notes and the pinned advice stays away.

The owner, on the Matchups list in week 5: "The "met last week" banner does not update properly." The advice above the list is about the pair already in the slot. Tapping another match changes only the face-off, so the advice goes on about the old pair, and because it's pinned to the top it covers the names. While a list is open, the match you've tapped already carries its own notes.

### 179. Export or delete several saves at once (raised 2026-12-24)

**Shipped:** in Version 370 (I503), on 2026-12-24. The owner asked for it: "We need checkboxes for bulk export and deletion."

Load Game exports and deletes one save at a time, each from its own poster. The owner's list runs off the bottom of the screen, eight promotions and more, so clearing it takes a pick, a *Delete…* and a *Delete it* for every one.

- **A checkbox on every row,** beside the save, not on top of it: pressing the row still opens its poster. At least 44 px on a phone, and it works from the keyboard. Each group's heading gets one that ticks the whole group.
- **A bar appears once something is ticked:** "3 saves picked", *Export*, *Delete…* and *Clear*. With nothing ticked the page looks as it does now.
- **Export gives one file** holding every save picked, and *Import save…* reads it back and says how many came in. A damaged save still goes in as it stands.
- **Delete asks once,** names how many and lists them, and offers *Export them first*. The game you're playing can't be ticked for deletion, as it can't be deleted today.
- **While we're there, each row says things twice.** "Port Quinlan Wrestling · Promotion Mode · Week 2, 1952" sits over "Port Quinlan Wrestling · 1952 · Week 2". One name, then the week and where you left off, so more saves fit and the ticks line up.

### 180. See what your picks do without scrolling (raised 2026-12-24)

**Shipped:** in Version 367 (I500), on 2026-12-24.

Measured on the new page in a window the size of the owner's (1373 × 771):

- The page is three screens tall. The full forecast starts about 2,100 px down, and the finishes about 1,300.
- The rating and heat sit between the two faces, so you see them while you pick the winner. They scroll away before you reach the finish, the kind of match and the length, which all change them.
- About 520 px come before the bout: the week's date and price, the premises, the undo button. *Meet the wrestlers* takes another 120 before the first choice.

**What to build**

1. **The result follows you.** One strip stays at the foot of the window for as long as a bout is open: rating, heat before and after, each wrestler's Drawing Power change, what the crowd will think, and *Lock & next*. It changes with every pick. It takes the place of the forecast box and the bar at the bottom of the page, so nothing is said twice.
2. **The bout comes first.** The premises, the price and the undo go under the running order at the left, or fold to one line on a phone. *Meet the wrestlers* folds once you've read it for that pair.
3. **Winner and finish on one screen.** At 1280 × 720 the faces and the four finishes both show without scrolling.

**Done when:** at 1373 × 771, 1280 × 720 and 390 × 844, every choice on the page can be made with the rating and heat in view.

**A tester, after eight seasons** (2026-12-24): "Important features are buried beneath expandable menus, and booking a single match sometimes involves considerably more scrolling than necessary."

### 182. The heads look pasted on (raised 2026-12-24)

**Shipped:** in Version 402 (I536), on 2026-12-25.

**What's wrong,** from the owner's picture and the bare drawing:

- Every body in the lock-up is painted with its own cut neck. The head sits forward of it, so the end of a second neck shows behind Varga's ear and behind Flynn's.
- The heads are the wrestlers' portraits redrawn in ink. Flynn smiles and Varga looks past the referee, while their arms are straining.
- The drawing was approved at 200 and 480 px wide. This page shows it at about 865, where every join shows.

**Quick step:** take the lock-up off this page. Put the two portraits in its place, large and facing each other over the hall, as the booking page does. The owner likes those faces, and the four matches below already use them.

**Proper step:** repaint the necks of the wide drawings so a head covers the whole joint, move the heads back onto them, and draw a second, straining face for each wrestler to use in holds. Check them at the size each page shows them. The lock-up is used in the opening show and on big Saturdays too, so this fixes all three. It follows 126 and 173.

### 184. The halls' signs look stuck on (raised 2026-12-24)

**Shipped:** in Version 371 (I504), on 2026-12-24.

All five halls have it. Each picture was painted with a blank sign, and the page sets the word on top in its own headline typeface: flat, dead level, one colour, with clean edges on a soft painting. The Armory's wall runs away at an angle and its letters don't. All five signs also share one typeface, so a stone lintel, a wartime hut and a farmers' hall look lettered by the same hand.

Four of the five words never change: *Armory*, *Sports Arena*, *Legion Hall* and *Grange*, and the skating board beside the arena. They can go into the pictures.

- **Give each sign its own lettering.** Cut capitals in the Armory's stone, painted block letters on the arena's board, gold on the Legion's navy board, and a sign painter's hand at the Grange.
- **Fit it to the building.** Follow the wall's angle. Take the light, snow and grain of the paint around it. Wear it a little.
- **Port Quinlan's marquee does change,** so it stays lettered by the page. Make it real marquee letters: separate tiles on the rails, slightly uneven, lit from behind. The upright ARENA sign goes into the painting.
- **Then check the same words elsewhere:** the marquee on Home, the show, Load Game and the title page, and the blank signs in the town pictures above.

**Done when** each hall is looked at twice its page size and the word looks painted with the rest.

### 185. What you expected, beside what you got (raised 2026-12-24)

**Shipped:** in Version 367 (I500), on 2026-12-24.

Each match card on the results says what the critic gave it, and the heat before and after. It doesn't say what the booking page promised, so a good call and a lucky one read alike.

Part of it is there already, where nobody would look: *The week's numbers*, a closed fold under the paper, lists crowds and bouts against the forecast as text.

- **Rating.** One line on each card: "Expected 3–3.75★ · got 3.75★". The bar under it marks the expected stretch, and the result lands inside it or outside. The game already saves this forecast with every match.
- **Heat.** "Expected 1.25 · got 1.30". The forecast is shown while you book but isn't saved with the week, so saving it comes first.
- **Drawing Power,** for a match where the booking page forecast a change. This needs saving too.
- **One verdict for the week,** at the top: "3 of 5 matches did as well as you expected, or better." Then the biggest hit and the biggest miss, each a link to its card.
- **Why it missed,** where the game knows: tired, too short, no feud behind it, or the night went against them. The card already has a place for this on some weeks.
- **On Champion** the booking page gives no numbers, so the results keep to what happened. A match changed at the last minute isn't judged against the old forecast.

**Fits with:** 180, so the numbers you see while choosing are the ones you're judged by.

### 187. The music stops, and it's choppy (raised 2026-12-24)

**Shipped:** in Version 364 (I497, checks 1570 to 1577). The stutter wasn't reproduced, so the owner's ear on Safari decides whether it's gone.

**What the owner said:** "The second song doesn't seem to play automatically.", then "It did, it's just choppy".

**What was wrong:** the game left 45 to 75 seconds of silence between songs on purpose, which sounded like the music had stopped. Songs also played through the mixer that keeps the show's bells and falls on time, which holds only a sliver of sound ready.

**Now:** three seconds between songs, played through the browser's own audio player, which reads well ahead.

**If it still sounds choppy:** after a show the music starts a new song instead of finishing the one it was on. In a quick week that cuts every song short. It could pick up where it left off.

### 190. The office works against the December main event you pinned (raised 2026-12-24, from a tester's eight seasons)

**Shipped:** in Version 365 (I498), on 2026-12-24.

The tester: "During my final season, I repeatedly had to resolve conflicts between my planned December main event and the office's proposed bookings."

**Tried in four new careers** (territories 1, 4, 5 and 7, Veteran). Play ahead to week 40, press *Make it the headliner* on a pair from the December list, then take the office's cards every week.

- **All four hit a conflict in week 47, November's big show.** In 4 and 5 the booker suggested a different winner or finish from the one his own plan set down. In 7 he settled the feud that night, a month before the date you pinned.
- **In 1 the plan never had a chance.** One of the pair was in a feud of the office's. The office never ended it, so yours never started. The December list and the Feuds tab named the feud in the way. The Card page, where you run the week, said *on track* from week 41 to 46. Its first warning came in the last week yours could start, with nothing to press.
- After that it stopped the week four more times over a plan that was already lost.

**Cause of the first:** in a big show's week the plan's result went onto the road card only. Saturday's card kept the booker's own version.

**What it should do**

1. The booker's suggested call follows the plan you made with him, at the big shows too.
2. Pinning a December main event ends any feud of the office's that's in the way, and says so when you press it. If that feud is yours, it asks.
3. A plan that has missed its start says so that week, with the fix beside it.
4. A plan that can't happen is said once.

**Done when** the same four careers reach the Classic with the pinned main event and no warning the player didn't cause.

### 191. The station says the same thing every time (raised 2026-12-24, from a tester's eight seasons)

**Shipped:** in Version 366 (I499), on 2026-12-24. The owner shipped the 180 lines unread and may strike any of them later.

The tester: "Channel 6 blaming disappointing ratings on a rival puppet show was hilarious the first time. By the third consecutive appearance, the illusion was wearing thin."

After a broadcast the station has 20 things to say: one for each of the five reasons and four results. Any two weak nights in a row for the same reason get the same line, and a career airs about 50 broadcasts a year.

**Build:** six lines for each, and never one it used in its last ten broadcasts. The best jokes come up once a year at most. The stamp on the set (*A dud*, *Fell flat*) gets the same treatment, three to each. Part of 129.

### 193. The office's refusal loop on a pinned plan (raised 2026-12-24, from the owner's testing)

**Shipped:** in Version 368 (I501), on 2026-12-24.

A wrestler refuses a finish. The office settles it by changing the finish, and that breaks the plan you pinned, so Play ahead stops. *Book it as scripted* puts the refused finish back, he refuses again, and it goes round. Only *Run anyway* got the tester out. Version 365 doesn't cover this: it keeps the office's own bookings on the plan, and a refusal comes after them.

**To build:** reproduce it first. Then either the plan takes the settled finish and moves on, or the stop offers a way out that he won't refuse. A fix button must never lead back to the same question.

**Done when:** a refusal on a planned match can be settled with one press, and Play ahead goes on.

### 194. The December list recommends a start it calls stale (raised 2026-12-24, from the owner's testing)

**Shipped:** in Version 368 (I501), on 2026-12-24.

The list says "best start Week 41 · last start Week 47. Stale by December." for one pair. The best start is the week that builds the most, and nothing weighs that against the feud going stale by the Classic.

**To build:** recommend the week that brings the pair to the Classic hottest, staleness counted. Say *stale* only of a start the player picks against the advice, or of a feud already running too long.

**Done when:** no pair is recommended a start that the same line calls stale, across at least 20 careers.

### 195. Low-cash warnings that aren't true (raised 2026-12-24, from the owner's testing)

**Shipped:** in Version 368 (I501), on 2026-12-24.

Play ahead paused again and again over low cash, once with $141,113 in the bank. The warning divides cash by the last four weeks' costs and ignores what those weeks brought in, so a promotion making money every week is told that it's running short. Costs of about $17,700 a week are enough to set it off at that balance. It also comes back each time cash crosses the line.

**To build:** judge the runway by what's being lost each week, costs less income. A promotion that isn't losing money doesn't get the warning. The two emergency stops stay (a severe one-week drop, and under two weeks of costs).

**Done when:** no pause for low cash in a career that made money over its last four weeks, and one still comes in time for a career that is going broke.

### 196. The crowd estimate doesn't move with the match type (raised 2026-12-24, from the owner's testing)

**Shipped:** in Version 368 (I501), on 2026-12-24.

*Loser leaves town* promises 30% more, and the crowd estimate stayed at 2,182–3,372. The night sold 4,000. The engine does count the match type when tickets sell, so the estimate and the night are using different facts, or the page isn't asking again.

**To build:** the estimate changes when the match type does, by what the engine will count. If 30% is the match's own pull and not the crowd's, the words say so. Compare estimates with results for every match type.

**Done when:** each match type moves the estimate, and the houses land inside the range about as often with one as without.

### 197. Big news is buried (raised 2026-12-24, from the owner's testing)

**Shipped:** in Version 368 (I501), on 2026-12-24.

Tully's retirement was only in his file. A cancellation was only in the Inbox. Both change what you can book.

**To build:** a retirement, a departure and a cancelled show each lead the week's news, or stand beside the lead, on the paper and on Home that week, with a link to the file or the letter. Play ahead says it in its summary.

**Done when:** every retirement, departure and cancelled show in 20 careers is on that week's paper.

### 198. Five smaller things from the owner's testing (raised 2026-12-24)

**Shipped:** 1 to 4 in Version 369 (I502), on 2026-12-24. 5 is closed by the owner's choice (D249): Cloudflare's visit counter stays out of the page, and the owner turns Web Analytics off in Cloudflare so nothing tries to load it.

1. **Contract memos with no text.** A *Contract up this week* memo is made with an empty body. It should say who, what he asks and by when.
2. **Undoing a feud keeps its old premise.** Start one, undo it, and *Cut Him Down to Size* is still there the next time. The premise also made the tester's hero the cheat: check who it casts.
3. **One match under both *What worked* and *What didn't*.** Good for one reason and bad for another. Say it once, in the list that matters more, with the other reason beside it.
4. **The free agents' Points column is cut off at about 1,000 pixels wide.**
5. **The site's security policy blocks Cloudflare's visit counter,** so visits may not be counted. The page allows no outside scripts and talks only to its own address. Letting the counter in is the owner's choice, because the page would then load a script from Cloudflare on every visit. The other way is to turn the counter off in Cloudflare and count visits there from its own traffic figures, with no script.

### 199. Room in the page (raised 2026-12-24)

**Shipped:** in Version 341 (I505), on 2026-12-24: 66,956 bytes freed.

**Being built with Version 341** (I505): four long lists of words and figures travel squeezed beside the script, which frees 66,956 bytes. The page opens as fast, and an older browser opens it too. More files can follow, one line each: the blocked names, the office's cards, the booker's and the station's lines come to about 34 KB more.

### 200. The full card, in pictures (raised 2026-12-24)

**Shipped:** in Version 394 (I528), on 2026-12-25.

This is the Card tab once the bouts are booked, the last look before *Approve & Run*. It's the one booking screen still made of text.

**What's wrong with it, from the owner's screen (1,000 px wide):**

- **The card starts halfway down.** The road's name, its first date, the price, *Winning over*, the premises, the minutes, the undo button, the warnings and *Add a promo* all come before the main event.
- **Nobody is pictured** except two tiny pairs in the premises. The main event is a line of type.
- **Things sit far from what they're about.** Two warnings at the top are about the third bout and the fifth. Each premise is about one match, and one was for a pair who weren't booked against each other at all.
- **The order misleads.** The promo row stands above the main event and says it comes after it.
- **Small faults to fix with it:** a warning says "in the third bout" and then "(third)"; it has a bullet and a triangle; the main event's forecast begins with a stray dot; the undo button floats alone in the middle.

**To draw:** the main event large with both faces, every other bout with its faces, each warning and premise on its own match, the promos where they happen in the night, and the minutes as one strip. Reads at 320 px.

**Seen on the newer screenshot** (1,000 px wide, main event open), to keep working in the new page: the winner, finish and minutes can be changed in place; *Promo before* and *Promo after*; the two wrestlers' files; the three premises to choose from with the fit of each; *Undo*; *Forecast details*. The undo button there named a match (*Stranger vs Talbot*) that isn't on the page in view, so it should say what it brings back.

Next to it: 183 (choose who talks) changes the promos here, and 164 (shorter first screens) asks for a Card tab that opens on the match.

### 201. Start a feud, in pictures (raised 2026-12-24)

**Shipped:** in Version 395 (I529), on 2026-12-26.

**What's wrong with it, from the owner's screen:**

- **The order means nothing.** The list is sorted by heat, and in week one every pair stands at 1.00. So it falls back to the roster's order, and the first eleven rows are one man's opponents.
- **66 rows, each saying the same thing.** The styles column is a dash in all but one of them. What does differ (whether anybody can cheer one and boo the other, and what the feud could be about) isn't on the page.
- **Two faces against each other look like any other pair.** Only the color of a small ring says so, though the crowd holds back when there's nobody to boo.
- **A feud is a story, and the page offers a spreadsheet.** No faces to speak of, nothing on where it could lead by December, and nothing about what you'd be selling.

**To draw:** pick a wrestler from the wall of faces, and see his best opponents in order, each with a reason; the pair large, face to face; what the feud would be about; where the heat could be by the Classic. The booker's few ideas first, for anybody who'd rather not search. The full list stays for whoever wants it, sorted by something that tells the pairs apart. Running feuds get the same treatment above it.

It should share its parts with *Pick wrestlers* and Matchups, which already work this way.

### 205. Pages that fit the window (raised 2026-12-24)

**Shipped:** in Version 376 (I510), on 2026-12-25. The owner, on Home in week four: "I want to see if we can avoid getting away from the bottom cutting off pages unnecessarily. There's not much below the line, so we should be able to fix this."

**What pushed pages past the bottom:** in a big show's week the top bar wrapped onto a second row; Home stacked three notices over its own panel; and every page ended in up to 88 px of empty paper.

**Left for their own items:** the Card (200), the Roster (202), the Books' week (186) and the finished card on Home (164) hold more than one screen of real content.

### 206. One press picks a wrestler and his opponent (raised 2026-12-24)

**Shipped:** in Version 377 (I511), on 2026-12-25. The owner, on *Pick wrestlers*: "Once you select a wrestler here, it should preselect the recommended opponent."

**What changes:** the first press picks the wrestler and puts the booker's opponent across the ring, with the pair's rating, heat and *Book this match* ready. Anyone else takes that place with one press. On Champion the box stays empty, because the booker keeps his opinions to himself there.

### 207. One wrestler, one skin (raised 2026-12-24)

**Shipped:** in Version 378 (I512), on 2026-12-25. The owner, on a lock-up drawing on Home: "Some shading still needs to be reviewed and audited."

**What the audit found:** the lock-up's arms lay on one line with a pale copy of hands pasted over them; the paintings' own orange skin was left above boots, beside a belt and on fingertips; shine showed as white chalk on dark wrestlers; thirty of the show's bodies had specks of trunks colour on the skin; and the moving bodies had pale strips above the boots. All of it came from cutting the paintings up, so nothing needs repainting.

**Left for 182:** the necks on the wide drawings, which do need repainting. The referee's bare arms are a stronger orange than any wrestler's, as they were painted.

### 209. The wrong picture for an instant (raised 2026-12-24)

**Shipped:** in Version 379 (I513), on 2026-12-25. The owner: "The game will occasionally hiccup and upload the wrong photo for an instant, or otherwise the screen just takes a second to refresh. Consider whether we want to add a short, even 1-2 second, loading screen in between each screen."

**The cause.** Every ringside drawing showed two portraits first and then became the drawing. It did so again on each press of the booking page, even when the drawing was already made: up to 0.3 seconds here, and 0.4 to 0.7 on a processor four times slower.

**No loading screen.** On that slow processor nearly every page opens in 0.1 to 0.4 seconds, so a fixed wait would make each one slower. A drawing that's made stays on the page, the next ones are made while Home is up, and a first picture waits as a plain frame.

### 210. The Office opens as the Office (raised 2026-12-25)

**Shipped:** in Version 381 (I515), on 2026-12-25. The owner: "I want the office to stop defaulting to being closed. When you click on the "Office" tab, it should just show the second screen." The tab opens on the full Office. Looking and leaving changes nothing: the card in progress stays as it was, with nothing to confirm.

### 211. The Office, in pictures (raised 2026-12-25)

**Shipped:** in Version 385 (I519), on 2026-12-25. The owner: "This page needs a UI/UX/visuals refresh. Talent shouldn't be a tiny button, and the layout isn't effective. We don't need the portraits of each wrestler, but maybe the portrait and info on the one it recommends releasing, the one it recommends hiring, and does a better job at using artifacts or images to convey information." **Drawn** as a clickable sketch from four real weeks ([design/office-pictures](../design/office-pictures/README.md)). The owner on 2026-12-25: "build the Office page the way it's drawn in the sketch" (D250).

**With it:** "Keep him" stops the booker asking about the same man for a month unless something changes, as the sketch has it. Today he has no memory of a no: he asked about one man 11, 18 and 9 weeks running in three careers.

**Found while drawing:** counting the wrestlers' share and the money at the stands, the road price hardly matters between $1.00 and $2.00 (about 4% in week 13). That is a question for the rules, and it goes with Review 25.

### 212. Salary talks that hold up (raised 2026-12-25)

**Shipped:** in Version 389 (I523), on 2026-12-26.

**Already visible in the rules, before any study:**

- One offer, one answer. A refusal ends the talks and he leaves.
- By the formula, an average man refuses a counter a dollar under his ask about 12 times in 100.
- His ask is his Drawing Power, the town gates and his temper. It doesn't know about his place on the card, a title, a rival office or what the man beside him earns.

### 213. What the game says is what happened (raised 2026-12-25)

**Shipped:** in Version 382 (I516), on 2026-12-25. First of three sets from the cold review.

The owner had a reader who had never seen the game play eight weeks on Veteran and write down everything that felt off: fifteen points, and one line for a forum, "Payoff: nobody in this game knows what happened in this game." Every point was checked against the code before anything was changed. Fourteen hold up in whole or in part.

- **Fixed here:** the poster that sells somebody on wins that never came; a belt letter in the third person with a date that moves; mail that says the same thing with the names swapped; the Courier's one-line account of the biggest nights; a week when every town came down reported as a triumph; a first sellout missed; "no better or worse for it"; two crowd lines for one match; the same verdict on 25 of 28 new wrestlers; a story about The Weasel told of somebody not called that.
- **Not so:** *What Worked* and *What Didn't* aren't close to random. They're a fixed ranking of one cause at a time. Nothing on the page said so, which is fixed.
- **Deliberate:** the belt letter stays under Invitations after it's answered (Ringside A04). Only its words and date changed.
- **Not fixed here:** a two-out-of-three-falls match booked for 20 minutes can still run 10 on the night. The page now says it's the booking that has the minimum. A floor on the night is an engine change.
- **The deeper answer** is the paper's memory in 129, which this makes room for.

### 214. Buttons, numbers and one booker (raised 2026-12-25)

**Shipped:** in Version 383 (I517), on 2026-12-25. Second set from the cold review.

- **Buttons:** *Finish card* with an empty slot changes nothing you can see, and "the bar below" is at the end of the page. It should go to the button that fills the card, with that bar in view. (*Confirm office changes* and *Review cards* were fixed by 210.)
- **The booker argues with himself:** the opening line names whoever has less Drawing Power as the one to gain, with no floor, and doesn't know his own pick in the builder. "If you go with" the booker sometimes shows the player's winner. Give him one opinion, own the repeat when he picks one, and say "Your winner, his finish" when that's what it is.
- **Choices:** hide *The office's price* while it equals the road's. Keep a road price the player set, and make the office's change a suggestion with its reason; today the first week of a month can put it back unasked. On the winner buttons show both changes on each. When the finishes leave about the same heat, name the one that wins on Drawing Power or the crowd.
- **Money:** "short" in the bookkeeper's memo means short of payoffs and rent, which the page should say. *Room to hire* leaves out every other cost: call it what it is, and once there are books show what the last four weeks really made.
- **The first ten minutes:** say why somebody took less money for points, use a word other than *Prospect* for a veteran low on the card, and show what the booker's fourteen leave each week where the choice is made.
- **Belongs elsewhere:** what a price does to the money is Review 25 in 117; the money page is 186; the introduction is 150.

### 215. Pictures that agree (raised 2026-12-25)

**Shipped:** in Version 384 (I518), on 2026-12-25. Third set from the cold review. The painted streets, which it leaves, are now 220.

- **The road** is snowy only in December. January and February are winter too.
- **Two bouts running** can open on the same drawing in the show. The next bout should know what the last one showed.
- **The referee** has black hair in the lock-ups and gray in six finishes. Darken the six.
- **The falls slip** in the show prints names in nearly the paper's color in the dark theme.
- **Not so:** the *Roster averages* heading measures 15.9 to 1. Look at it on screen before closing it.
- **An art job later:** each town has one painted street, so Millbrook has snow in June and Fairview has summer in January. Winter streets for Fairview and Cedar Falls, and a bare one for Millbrook.

### 217. The ticket goes into the game (raised 2026-12-25)

**Shipped:** in Version 392 (I526), on 2026-12-26.

Today the browser tab shows an orange square with a P, the picture sent with a link is the older wordmark, and nothing inside the game carries the ticket at all. Places to draw it: the browser tab and the home-screen icon, the title page, the picture sent with a link, the loading moment, Credits. The promotion's own mark (216) stays separate: Payoff is the game, and Port Quinlan Wrestling is the company in it. The rest of the kit is 176.

### 218. A book, a checkbook and ticket stubs in the Books (raised 2026-12-25)

**Shipped:** in Version 386 (I520), on 2026-12-25. Drawn on 25 December, page 1 of [`design/books-and-inbox/`](../design/books-and-inbox/); the owner said "Build both pages" (D251). The owner, with a screenshot of the Books: "I don't want it to the be predominant UI/visual because its not practical, but I'd like some artifacts here that give me a sense of the time and place. Part of it that actually looks like a book, but also a checkbook, canceled ticket stubs, etc. We call it "the Books", and its modern, which we need, but we need some nostalgia."

The tables, bars and figures stay as they are: modern, and quick to read. The period pieces sit around them, and each one says something true, so none of it is wallpaper.

**What there is to use:**

- **Room for them.** At the owner's window the right third of *Circuit Returns* is empty, and *Cash* has half a row to itself.
- **Paper already drawn:** the settlement check and the pay envelope in the game, the ticket on the Show File, and Millbrook's saved stubs.

**To draw:**

- **A ledger you'd open:** a cloth spine down the side with the year on it, ruled paper with a red margin line behind one part (the week's accounts, where the lines are already a ledger's), and the bookkeeper's name inside the cover. The other parts keep plain paper.
- **The checkbook:** the week's biggest checks as stubs with the real payee, date and amount, in the bookkeeper's hand. A stub opens what it paid for.
- **Canceled tickets:** one torn stub for each show of the week, with its town, date and price and the number sold, in the empty third beside the returns. A sold-out house gets its stamp.
- **Nothing in the way:** no figure appears only on a period piece, nothing has to be opened to read a number, and on a phone they fold away before the tables do.

### 219. The Inbox as the promoter's desk (raised 2026-12-25)

**Shipped:** in Version 387 (I521), on 2026-12-25. Drawn on 25 December, page 2 of [`design/books-and-inbox/`](../design/books-and-inbox/); the owner said "Build both pages" (D251). The owner, with a screenshot of the Inbox: "This feels like a modern inbox, almost like an email inbox. Unlikle the Books, where useable books are important, the formatting and presentation of the inbox can be more whimsical or interesting."

**What's wrong today:**

- A column of cards with a date, a subject and a sender, and a reading pane beside it: that's an email program. The letter itself is right (typed, signed in ink), and it's the only thing on the page that is.
- The pay letter is a sheet of paper with a dark form stuck under it. Its rows run past the bottom of the window.
- Two letters in the list have the same title from the same sender a week apart, and nothing says which one matters.

**What there is to use:** the station's letterhead, the booker's memo, telegrams, newspaper clippings, contracts and calls are already drawn as different kinds of paper, and the list flattens them all into the same card.

**To draw:**

- **The mail as it lies on a desk:** envelopes with stamps and postmarks from the towns, a yellow telegram, the booker's note held by a pin or a spike, a pink *While you were out* slip for a call. You tell what it is before you read a word.
- **Opening one** slits the envelope and lays the letter down; the answer is given on the paper itself (tear off the reply, sign the contract, stamp it, drop it in the wastebasket).
- **A raise letter** has the names on it, each with his figure and a box to tick, in place of the form underneath.
- **Answered mail goes somewhere:** onto the spike or into a drawer you can open, by month.
- **Still a game screen:** what needs an answer is on top and says by when; every piece is a button with its name read out; it works with a keyboard and at 320 px; motion can be turned off.

### 221. Crowds are whole people (raised 2026-12-25)

**Shipped:** in Version 388 (I522), on 2026-12-25. Found while photographing the Books for Version 386 (218).

The "Then and now" tables print an average crowd with a decimal and no comma ("6984.0", "607.0") in the Books, on a feud's page and on a town's page. Print whole people the way every other crowd is printed ("6,984"), and let the change column be the difference of the two printed numbers. The code is `townComparisonRows`, `reading` and `display` in `packages/web/src/then-now.ts`; `then-now.test.ts`, `books-feud-comparison.test.ts` and two browser checks expect the decimal today.

### 222. The Office is a page, every button can be read, the Roster keeps its names whole (raised 2026-12-25)

**Shipped:** in Version 390 (I524), on 2026-12-25.

Three messages from the owner, each with a picture of the live game:

- *"The Office can't be a sliding page like this. It needs to be a full page."* Home's week button, its rows, the guide's link and the Roster's Apply opened the Office in a panel over Home. Only the Office tab opened the page.
- *"A button isn't visible on a white background."* "Not yet" on the championship letter. In dark mode the letter set its own dark ink and left the button the page's dark navy: a contrast of 1.2 to 1.
- *"Layout problems."* The Roster's "All" view in Safari. Safari ignores a table cell's own minimum width, so the name column gave way to every other column and names broke in the middle of a word.

### 224. Set your own cap on what you promise the wrestlers (raised 2026-12-25)

**Shipped:** in Version 391 (I525), on 2026-12-25.

The owner: *"I want the booker to be able to set a maximum percentage of the gate available to promise wrestlers, and I want the drafting and roster screens to show scheduled expenditure against that cap, and flag an error if the player tries to spend above the cap. This has nothing to do with revenue or profit, just to guide the player so that if they want to set a global salary cap for promotion, they can."*

Today the only limit is the game's own 75 points (one point is 1% of the gate on a night worked).

- **Setting it.** On the draft and on the Roster, beside the figure it governs. Anything from what the smallest legal roster costs up to 75. Off until the player sets it, and theirs to change in any week.
- **What it shows.** What's promised, what the changes waiting for review would add, and what's left under the cap, with the game's 75 still marked. On the Roster, also what comes free as deals end.
- **Going over.** A signing, a raise or a renewal that would pass the cap is stopped, and the message says by how much. It offers both ways out: promise less, or raise the cap there.
- **A cap set below what's already promised** cancels nobody's deal. The screens say how far over it is, and nothing more can be promised until it's back under.
- **The booker keeps to it** when he runs the Office for you or plays ahead.
- It never looks at revenue or profit, and it doesn't cover weekly guarantees, which are dollars and not a share of the gate.

### 228. What the Safari playtest found (raised 2026-12-25)

**Shipped:** in Version 400 (I534), on 2026-12-25.

- **The Books rank only the rows on show.** *Open the Books* from the paper lists the towns under a third full, and the line above them then calls the best of those "the fullest house" of the week. Ranking always covers the whole circuit.
- **The paper forgets who won.** When the little man beats the big man clean before the big night, the feud stalls because the question was answered too early. The clipping says the opposite: his fans "went home doubting it will ever happen." It has to say what happened.
- **Space pauses the show from any button.** It should press the button that has the outline, and pause only from Pause or from the show itself.
- **Every clean finish ends on the same sentence.** "Keene signals for the bell and raises his hand" closed six bouts of six. The line should say something true about that match.
- **The same jokes in every career.** The paper rests a story for a year inside one career and remembers nothing of the one before. A story read in one career should rest in the next on the same computer.
- **A losing streak reads as a winning one.** "Fifteen straight for Pike" was fifteen losses. And *Two records in Fairview* counts one record twice: the biggest crowd in a hall always leaves the fewest empty seats.

From the paper's own table: in the last week of *Road to December* the lead was Cassidy's four disqualifications on the road, above the Classic he won clean that decided the season.

### 231. More office tunes (raised 2026-12-25)

**Shipped:** in Version 401 (I535), on 2026-12-25.

The owner: *"The music is starting to get repetitive. We'll need some more tracks."*

- **Why it wears thin:** nine tunes last about 22 minutes, and most measured closest in sound to the first. The same small band, mostly between 60 and 90 beats a minute.
- **Ten more, each unlike the others:** a new lead instrument, speed and mood every time, in the same room and year. With all ten, about 47 minutes pass before a repeat.
- **Add them as they come.** Four are enough for a version, at about 32 minutes. Match the loudness, and check each one against the nine for how close it sounds.
- **The order should help too.** Two tunes with the same lead or nearly the same speed shouldn't follow each other.

### 233. Voices on the radio and on Channel 6 (raised 2026-12-25)

**Shipped:** in Version 401 (I535), on 2026-12-25.

The owner: *"What about recording radio or TV voices to include as sounds? I know we have announcers, but we'll need to fix him. Let's put voices in now, knowing we'll likely replace them after the new year."*

- **The radio is on in the office.** The tunes are already what's playing. Now and then a man talks between two of them: a plug for Saturday, a notice from the harbor, the time. It also breaks up the music (231).
- **Never often.** One line after every third or fourth tune at the most, the least recently heard first, and only when it's true that week: the Saturday lines in a big-show week, the road line in the others, the Classic line in December.
- **Channel 6 has a man in the booth:** the station's name, *stand by*, the sponsor, running out of time, good night. Only for a career that's on television.
- **Through a small speaker.** The recordings come in clean and the game's copies get the narrow sound of a 1952 set.
- **The words are on the screen too,** in one short line, for anybody playing with the sound off. The radio goes quiet with Music and Channel 6 with Sound.
- **For now.** They're recorded again with the announcer (229) in January, in voices that will still be there.

### 234. The show opens in another style (raised 2026-12-25)

**Shipped:** in Version 403 (I537), on 2026-12-25.

The empty hall was redrawn in ink on 23 December (I421), but the people laid over it are still the flat, faceless cut-outs of 12 December. The file is 800 × 360 and the show stretches it about three times, so it's soft. Its floor is mustard, while every match after it has a navy house and a cream mat. The white dots are meant to be camera flashes.

**The fix needs no new painting.** The match drawings already have the same hall drawn empty, with a full house, a thin house, the front rows on their feet and the ropes. The show opens on that: the same ink, size and light as the first match. A thin night looks thin and a sellout stands up.

Home's big-night panel and Load Game keep the older painting behind their words, where it's dim and small. A wider view of the same hall would be a painting job, if the owner wants one.

### 235. The referee looks like he's from another picture (raised 2026-12-25)

**Shipped:** in Version 402 (I536), on 2026-12-25.

The game tints each wrestler to his portrait's skin color. Nothing tints the referee: he's painted in gold with highlights close to white, in all eighteen drawings. The bodies have the opposite fault, highlights too faint to see. The build gives the referee a skin color from the same set as everybody else, leaves his shirt and buckle alone, and puts one light on all three men.

### 236. Reject a raise, or counter it (raised 2026-12-25)

**Shipped:** in Version 389 (I523), on 2026-12-26.

- **Send it back signed** and **Leave it for now** stay as they are.
- **Reject:** he stays on his deal and stops asking for a while. He likes you less for it, and he asks for more when the deal is up.
- **Counter:** you name a smaller raise. He takes it, or he names his last price, the same however you got there, as in the new talks. Then you pay it or leave him on his deal.
- The letter says what each answer costs before it's sent. The office has the same three answers when it's writing the letters.
- Engine change, new careers only, measured with 212's study: no way of answering these letters may beat paying what's fair.

### 238. Room on the page for the approved builds (raised 2026-12-26)

**Shipped:** in Version 404 (I538), on 2026-12-26.

The page may be no bigger than 3 MiB, and the salary talks put it 12,438 bytes over. Eight more approved builds follow them. The game's code is now packed like the page's styles and lists, which leaves about 1.2 MB free. The download stays the same size.

### 240. Every date on Start a feud stays there to press (raised 2026-12-26)

**Shipped:** in Version 407 (I541), on 2026-12-26.

Picking a later date on the heat curve could take an earlier one's button away. Found in the live check of Version 395.
