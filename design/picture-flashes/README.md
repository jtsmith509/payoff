# Pictures that change while loading

**Backlog 124 · Version 275 · Step 1 review**

Captured on `main` at `ef2d7046`, before any page changes. [D238](../../docs/DECISIONS.md#L511) calls for painted places and inked wrestlers and action.

**A familiar wrestler can still need a new file.** In week 41 the Roster already had Sid Tully and The Midnight Condor. Home showed two cartoons until their larger portraits arrived. In week 42 the painted road was already on hand, but the week turn drew a pixel road while it waited for just the car and beam. Both happened in one uninterrupted visit.

![Week 41 at both widths, with flat faces while waiting and halftone portraits after the two busts load](frames/home-loop.jpg)

## How to read the frames

Each link opens paired crops from Chromium at **1366 × 900** and **390 × 844** with touch on the phone. Read down each column. Waiting and Loaded are two moments on the **same build**. The match show also has a replay for comparison.

I used the browser suite’s local server and hosted page, blocked the service worker and held selected WebP requests with Playwright routes until the first capture. I then let those requests finish and inspected the same view. This stretches the wait for inspection. It does not measure normal network latency. The selected containers kept their width and height between captures.

I played Road to December, territory 2, from week 40 through the Oct. 25 Saturday and into week 44, accepting the proposed cards. I revisited the tabs, files, paper and New Game in that session. I also opened the saved weeks in fresh tabs to separate first use from repeat draws. Play ahead supplied December. The conditional examples below identify their own setup.

## Home, Card and Roster

| Screen and frames | First picture → finished picture | What triggered it |
| --- | --- | --- |
| [Other business, Top star and Hottest feud](frames/home-portraits.jpg) | Flat circles → halftone heads | Opening a season starts the roster head requests. These 48, 56 and 44 px faces draw before the requests finish. |
| [Home, week 40](frames/home-opening.jpg) and [week 41](frames/home-loop.jpg) | Flat circles on cream cards → full-height busts | Confirm opening prices or continue to the next pair. A ready head cannot satisfy the separate bust request. The painted road stays in place. |
| [Saturday Home, week 43](frames/home-saturday.jpg) | Dark ground and two cartoons → arena interior and the busts of Sunny Sam Hale and Red Gil Boyle | First use of the arena CSS background and two new busts. The ground has no earlier arena drawing. Each face can arrive separately. |
| [Call the main event and Saturday bill](frames/calls.jpg) | Two cartoons → halftone pair on the call, two-ink pair on the bill | Open Card before the head requests finish. The 60 px call and 64 px printed bill use the same head files. On the uninterrupted Saturday the heads were ready. The bill example reopens the approved card cold. |
| [Roster, selected row and Talent File](frames/roster.jpg) | Flat head → halftone in the row, side panel or phone sheet, and clipped photo | The 40 px row uses a head. Selecting Rocky Oakes (120) or opening The Weasel’s file (128) asks for a bust. Opening the file again drew it immediately. |
| [From the program](frames/program-page.jpg) | Cartoon Sid Tully → halftone head | Resume the week 40 results with heads delayed, continue, then open the folded line on the phone. In continuous play the 72 px portrait appeared immediately. |
| [Week turn in October and December](frames/week-turn.jpg) | Pixel hills, road and sign → painted highway, car, beam and lettered sign | Week 42 waited for `road-car` and `road-beam` even with the base loaded. Week 49 waited for `road-snow`. Only Home’s road takes the words-on-blue path from [I405](../../docs/DECISIONS.md#L5983). |

## Saturday and the paper

| Screen and frames | First picture → finished picture | What triggered it |
| --- | --- | --- |
| [Saturday card and results](frames/saturday.jpg) | Pixel marquee → painted Port Quinlan exterior. Pixel stands and ring → full painted house | The exterior waits for the base, bulbs and two walkers. Results reuse Home’s interior base but need ring light, three seating sections, standing room and cheers for this sellout. One pending layer is enough to draw the old scene. |
| [Courier and next Home](frames/courier.jpg) | Drawn spotlights and ropes, sometimes two flat faces → ring photograph and two halftone busts | In continuous play the faces were ready and only `courier-ring` changed. Resume the Oct. 25 paper cold for both changes. Continue with requests still held to see the same picture in the Home tile. The ordinary loop paper had no Saturday photograph. |
| [Show File poster, clipping and picture card](frames/show-file.jpg) and [program](frames/program.jpg) | Flat faces under the print filter → ink portraits. The clipping also changes its ring | Open the bill from cold results. The poster (88), program (96), clipping (104) and collectible (112) all use busts. A collectible can introduce a different wrestler even after the main event has loaded. The clipping shares the Courier drawing. |
| [Change of bill](frames/marquee.jpg) | Pixel letter board → painted marquee | For this conditional case I changed one advertised name and ID in a copy of the Oct. 25 save, following the suite’s substitution setup. The animated scene needs the board, ladder, crate and arm. The still uses the board alone. |
| [Lamplight Classic](frames/classic.jpg) | Flat red sheet and block skyline → textured stock and printed harbour | Play ahead to week 51 and open Saturday’s card. The poster requests `classic-sheet` and `classic-skyline`. The deluxe bill, program and ad also use the skyline helper. |

### What the match show does differently

- [Opening hold and bell](frames/show.jpg). The dark canvas starts with a scheduled one-second hold. The first bout waits up to 1.5 seconds from opening for any drawable frame. Later missing frames can be skipped. The blank interval can therefore appear even on a fast connection.
- [Painted heads before ink](frames/heads.jpg). Delay only `flashes/ink-*`. The first wide shot used the older cut-outs from `finishes/head-*`. After release, the next wide shot used ink. The third row replays the same first shot with ink ready. I traced the source images drawn into the live canvas. [planFlash](../../packages/web/src/flash-plan.ts#L61) chooses per head at each beat. The loader does not repaint the current beat on arrival. Special poses also depend on optional layers at draw time.
- [Results finish](frames/finish.jpg). Resume the Saturday results with the required finish files held. The fixed frame stays dark with `data-art="waiting"`, then shows the decision. [finishFrame](../../packages/web/src/main.ts#L7444) uses a pixel shot on failure or after four seconds in view and keeps that choice. I saw no pixel-to-painted swap here.

## New Game and other places

[New Game](../../packages/web/src/main.ts#L4535) explicitly asks for an older drawing when the chosen base is unavailable. With Motion on, the scene wrapper can also wait for snow, steam or leaves on the first draw. The seven regular selections all showed this at both widths. On a return after week 44, Promotion Mode and Road were ready immediately. Selecting Channel 6 for the first time still showed the old arena.

| Selection and frames | Waiting → loaded |
| --- | --- |
| [Promotion Mode](frames/new-game.jpg) | Pixel Civic Hall → office, green lamp and ledger |
| [Road to December](frames/new-game.jpg) | Pixel Lamplight Classic marquee → snowy box office queue |
| [The First Champion](frames/new-game.jpg) | Pixel title-night marquee → belt on velvet |
| [The Vacant Belt](frames/new-game.jpg) | Pixel vacant-title marquee → belt hanging from a ring post |
| [Wrestling on Channel 6](frames/new-game-stories.jpg) | Pixel broadcast marquee → ringside interview |
| [Three Saturdays](frames/new-game-stories.jpg) | Pixel visiting-star marquee → arrival at the train station |
| [Television Bids](frames/new-game-stories.jpg) | Pixel network marquee → rival TV trucks |
| [A year from scratch](frames/new-game-stories.jpg) | Pixel Civic Hall → snowy small hall. Only reachable here by returning from a legacy draft, reproduced with the suite’s saved-draft setup. |

- [Circuit buildings](frames/venues.jpg). Open the crest, circuit and each building. The pixel exterior gives way to the specific painting at Port Quinlan, Millbrook, Fairview, Cedar Falls and Lone Pine. Port Quinlan shares Saturday’s exterior. The other four each request one base.
- [Office wall](frames/wall.jpg). The First Champion shows a drawn patch, then a drawn belt after announcement, until the corresponding bare or belt painting loads. A clean first title win in the suite’s sandbox save shows a flat frame and belt around an already loaded head until the frame and belt layer arrive. Wallpaper loads separately.
- [Stan, the television and the Inbox](frames/television.jpg). Stan’s Three Saturdays note uses a prefetched 48 px head. The first Channel 6 interview shows a station card on grey until the parlor painting and Rocky Oakes’s bust arrive independently. A parlor scene without a unique guest can legitimately keep the station card. The championship clipping in the Inbox draws grey ropes behind two heads until `clipping-apron` arrives.
- [Load Game](frames/load-game.jpg). The save poster starts with a dark ground and the promotion’s name. The arena arrives through the same CSS property as Saturday Home. Page stock and wallpaper similarly start plain.

The opening behaved differently from New Game. With all nine external intro images held, the first shot used the hall included in the page. [The opening](../../packages/web/src/intro.ts#L65) holds the last available shot if a beat is late. I saw no earlier flat drawing in the opening or on the title screen.

## Why a redraw can show the old picture

[imageLoader](../../packages/web/src/image-load.ts) keeps pending and settled URLs for the visit. It returns `undefined` while waiting and `null` on failure. The drawing paths lose that distinction.

- [portraitLoader](../../packages/web/src/portrait-load.ts) returns no reference in either case. [portraitPainting](../../packages/web/src/art.ts#L203) chooses a head through 72 px and a bust above that. [portraitSvg](../../packages/web/src/art.ts#L216) and [inkPortraitSvg](../../packages/web/src/art.ts#L1265) call the flat drawing code while waiting. On arrival `repaintPortraits` updates the marked SVG or filtered group. [Home](../../packages/web/src/main.ts#L5500) replaces the entire marked bust node with an image.
- [paintedScene](../../packages/web/src/art.ts#L156) needs all selected layers. [sceneLoader](../../packages/web/src/scene-load.ts) draws immediately, records the pending files and redraws connected wrappers when they settle. A new wrapper can repeat the fallback while a request is pending. A settled URL survives a new wrapper. CSS backgrounds update separately.

**Repeat draws.** No `srcset` switching or loss of a settled URL surfaced. Returning from Card to Home gave two complete 300 px source images immediately. Reopening Saturday’s paper gave seven arena images, three Courier images and a painted finish, with zero pending face or bust markers and zero new WebP requests. Revisiting all seven New Game choices made no new requests either.

**Flat-only coverage.** None of the five circuit buildings or wrestlers checked lacked finished art. I ran the shipped portrait assignment against all eight territory 2 starting worlds and the Road saves through the Oct. 25 results. All 100 keys (18 named, 78 pool, four staff) have both files. The pool includes masked and unmasked men and women. Small venue icons in the results are permanent drawings. Unmatched identities, missing files and the standalone page without its asset folders can still use the drawn versions. Some action remains painted under D238, separate from whether a file arrives late.

**Page budget.** The standalone HTML measured 2,870,948 bytes and the hosted HTML 2,873,843 bytes, both under 3 MiB. This review adds no game files, preloads or fresh-load bytes.
