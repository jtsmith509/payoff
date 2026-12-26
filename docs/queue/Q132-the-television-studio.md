# Q132 · The television studio

**Lane** Build · **Branch** `queue/q132-the-television-studio` · **Version** 397 · **Decision** I531 · **Browser checks** 2060–2069

## Why

The owner: *"We also need an entry in the circuit page for the TV studio, with art, images, artifacts, sounds, etc. The filming aspect is completely ignored in the game."* Today a broadcast is a choice at a desk and a letter from the station. Nobody sees a camera, the lights or the man in the booth. The page is drawn and approved ([backlog 204](../BACKLOG.md), D254).

## Read first

- [`design/next-pages/`](../../design/next-pages/README.md), page **3 (the studio)**. Open it through a small web server, press everything on the studio floor, and watch the hour from the booth. That's what was approved: build it as drawn.
- [`design/seasons-and-a-station/`](../../design/seasons-and-a-station/README.md) for the station's two paintings and where each one goes, measured.
- Backlog 204, and 80 and 82, which it takes in.
- `packages/engine/src/sim/tv.ts`: what a broadcast records (`presenceMult`, `AUDIENCE`, the episodes). In `packages/web/src/`: `screens/road.ts` (the map and the row of stops), `main.ts` (`circuitPage`, `venueCard`), `screens/broadcast-desk.ts`, `airwaves.ts`, `station-lines.ts`.
- [The voices](../writing/VOICES.md). The station's manager counts telephone calls and worries about the sponsor.

## Settled

- **It's a place you visit.** The cameras go to the halls, as they do now. There's no ring at the station, no sixth night of work, and no change to money, the schedule or any result.
- **Shows went out live.** Nothing on the page says otherwise, and `era-words.test.ts` holds that.

## What to build

1. **On the map.** The station and its mast, joined to the road once a station carries you. Before that it isn't there. Place it where the design's README measured it. The circuit's map arrived in Version 393, so check the numbers against the map in the game.
2. **Its own page,** the sixth stop in the row, reached by the arrows, the arrow keys and a swipe like the halls. The view from the road goes above the studio floor. The page sets the station's own letters on the front of the building.
3. **Who the camera likes.** Everybody who's been on twice or more, with what the station's audience did when he was, against the line the station wants. Beside it, what works on the air: matches, brawls or face-offs.
4. **Things to look at,** which fill up over a career: the run sheet for the last hour, a photograph of the first night on the air, a cue card, the sponsor's product. An empty place says what will hang there.
5. **The hour from the booth,** for the last broadcast: the wide camera and one on each man, the commentator's line under the picture, a few steps through the match, and what the audience came to. Cutting between cameras is for looking and changes nothing.
6. **The next broadcast:** when it is, and one press to the desk where you choose it.

**Every line rests on something that happened.** In the drawing, the run sheet, the refrigerator and Fred Becker's remarks are illustrations. In the game the people on the sheet were on the show, the minutes add up to the match that was recorded, and the commentator describes the finish that happened. The drawing's choice between *Stay with it* and *Tell them to wrap it up* would change a result, so leave it out. Write enough lines that thirteen weeks in a row don't repeat, and list them all in the report.

**Levels.** Audience figures are results, so every level sees them. Champion gets no forecast here that the broadcast desk doesn't already give.

**Sound.** The floor manager's count, the hum of the lights and the station's jingle have no recordings yet. Use what's in the game now (the announcer's channel is off this page), wire nothing that plays silence, and list in the report what should be recorded.

Start from `origin/release-next`.

## Room

Under **16 KB** on `packages/web/dist/site/index.html`. The two paintings load as separate files, from a folder of their own beside `packages/web/art/streets/`, because the scenes folder is full. If you add a folder, `serve()` in `smoke.cjs` and the service worker have to know it.

## Files

New files in `packages/web/src/` and `src/screens/`, `screens/road.ts`, `main.ts`, `page.html`, `packages/web/art/`, tests, `packages/web/test-browser/smoke.cjs`, `docs/DECISIONS.md`, `docs/BACKLOG.md`.

**Leave the broadcast desk alone** (`screens/broadcast-*.ts` and its styles). Version 409 is turning it from a slide-out into a page while you work. Leave the farewell (`farewell*.ts`) and the Inbox alone too.

## You decide

What each object says when it's pressed, how many steps the hour has, and how the page stacks on a phone.

## Ask

Anything that has to differ from the drawing. Build the rest, and put a picture of the difference in the report.

## Done when

- A script plays five careers through thirteen broadcasts each and reads every line the page can say. No line names somebody who wasn't there, no minute or audience figure disagrees with the report, and nothing repeats inside a career's thirteen weeks.
- A career with no station, one with its first broadcast still to come, one the station dropped, and an older save all open the circuit without a fault.
- It fits at 320 × 568, 390 × 844, 640 × 360, 700, 820, 1,100 and 1,656 × 930, in both themes and at the Largest text. The booth works by keyboard and by touch.
- With the pictures blocked, every word is still there.
- New checks 2060–2069 fail on the build you started from. `pnpm check` and the browser suite pass. The report gives the page's size before and after.
- I531 and backlog 204 say what's built. Pictures at 1,656 × 930 dark and 390 × 844 (map, floor, booth) go in `design/television-studio/`, beside the approved drawing.
