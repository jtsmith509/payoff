# The halls' signs

The owner, 24 December 2026: "The way the word "Armory" is pasted on looks cheap. And the problem is persistent across the other venues." (backlog 184, I504, Version 371)

![The five halls on the venue sheet, before and after](halls.webp)

![The town pictures' signs, before and after](towns.webp)

![The marquee with a match on it, and the change of bill](marquee.webp)

## How it's made

`signs.py` holds every board's corners, words and face. `letter.py` draws the letters large, fits them to the board's four corners, roughens the edge, and lets the picture's own light and grain through. Cut letters get a shadow under the top edge and a lit lower lip. It is the same every time it runs.

It reads the paintings with blank boards from commit `4bc03308`, so running it again never letters a board twice. To change a sign, edit `signs.py`, then from the repository's root:

```bash
python3 design/hall-signs/signs.py FONTS
```

```bash
pnpm art:scenes && pnpm art:streets && pnpm build:web
```

It needs Pillow and numpy. `FONTS` is a folder with one folder per face, each the npm package `@fontsource/NAME` (version 5.3.1):

| Sign | Face |
|---|---|
| Armory | `cinzel`, cut in stone |
| Sports Arena | `libre-franklin`, brick red with a navy drop |
| Skating · Sun 2 PM | `oleo-script` and `fjalla-one` |
| Legion Hall | `libre-caslon-text`, gold leaf |
| Grange | `vollkorn-sc`, cream |
| Arena, down the blade; Wrestling, on Water Street | `fjalla-one` |
| Ship Chandler; Cafe; Shoe Repair; Fair | `libre-caslon-text`; `lilita-one`; `bowlby-one`; `vollkorn-sc` |

All eight are under the SIL Open Font License 1.1 and are named in the game's Credits. No font file ships for them: the letters are part of the pictures.

The marquee's bill changes with the card, so the page hangs those letters itself (`railLine` in `packages/web/src/scenes.ts`) on the rails painted here.

## What to look for

Look at each hall at twice its size on the page. The word should share the board's angle, light and weather. Nothing on a phone should look enlarged over the painting.
