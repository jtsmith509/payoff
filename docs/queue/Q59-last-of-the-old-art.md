# Q59 · The last of the old art

**Lane** Art · **Branch** `queue/q59-last-of-the-old-art` · **Version** 317 · **Decision** I450 · **Browser checks** 1200–1209

## Why

The owner has twice sent pictures of old drawings still in the game: "Still some old art" and "Lots more old artwork". The house style is settled (D238): places are painted, wrestling action is inked. [Backlog 124](../BACKLOG.md) asks for a list of every picture the game shows, and nobody has made one.

## What to do

1. **Find every picture.** Go through the whole game on a phone and a desktop: the opening, New Game and each storyline's banner, the draft, Home, every tab, every paper, the show, the results, the year's end and the empty screens. Include pictures drawn in code and the ones shown only when something is missing. For each, write down where it is, its style (painted, inked, halftone portrait, icon, old flat drawing), and keep or replace.
2. **Put it on one sheet.** `design/art-list/README.md` with a small picture of each, worst first. The owner will look at this.
3. **Replace the worst, up to eight.** Judge by how often a player sees it and how far it is from the style. Known ones to look at first:
   - a masked free agent (The Iron Challenger) still has the old drawn face;
   - the opening's match painting, where the lifted wrestler's torso crosses the other's shoulder and the limbs read as tangled;
   - the Road to December banner on New Game, if it still looks like pixel art.
4. **Leave these alone.** The small venue icons on results (backlog 130 redesigns that page), the ring finishes (Q41), and the five halls and streets.

## Files

`packages/web/art/`, the scripts that make the smaller copies, `packages/web/src/` where a picture is chosen, tests, `smoke.cjs`, and `design/art-list/`.

## You decide

Which eight, and how each is composed. Every person is invented. No real faces, teams or arenas.

## Ask

If a replacement would change a wrestler's face that a player already knows.

## Done when

- The sheet covers every screen, with its count for each style.
- Before and after pictures at 390 and 1280 px for each replacement.
- New pictures load as separate files beside the page. The page itself grows by 2 KB at most.
- `pnpm check` and the browser suite pass. I450 is in `docs/DECISIONS.md`. Backlog 101 and 124 are up to date.
