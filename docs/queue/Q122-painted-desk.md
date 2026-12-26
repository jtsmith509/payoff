# Q122 · The promoter's desk, painted

**Lane** Art · **Branch** `queue/q122-painted-desk` · **Version** none · **Decision** none

## Why

The owner, on the Inbox in week 5: *"This version of the desk is a good start, but we'll need to give it a polish. It's still looking a little "16-bit"."* It's [backlog 230](../BACKLOG.md), which lists what gives it that look. Every object on the desk is a flat shape the browser draws, while the halls and the ring are paintings.

This is a **sample for the owner's yes**, not the build. Make it good enough to judge.

## Read first

- [Backlog 230](../BACKLOG.md), in full.
- The live desk: `pnpm build:web`, serve `packages/web/dist/site/` over http, start a Promotion career and open the Inbox in week 1 and week 5. Its styles are the "(I521)" block in `packages/web/src/page.html`.
- `docs/art/README.md`, `packages/web/art/halls/` and `design/five-streets/` for the paint. Places are painted and ring action is inked (D238). The desk is a place.

## What to make

1. **One desk, one lamp.** The desk top, the blotter with its leather corners, the brass nameplate, the desk calendar, the letter spike, the folder and the drawer fronts, all lit by the same lamp from the upper left.
2. **The wood** has grain that runs along the desk, worn at the front edge, and no streak that repeats.
3. **The paper** has a little tooth and one mailing fold. Paint it so dark type on it stays as readable as now.
4. **What lies around,** for the empty places under the drawers and beside an open letter: an ashtray, a telephone, a coffee ring, a roll of tickets. Nothing there may look like a button.
5. **No lettering in the paint.** The name, the date, the drawer labels and every word on paper are live text. Leave them clean places.

Paint each thing as its own cut-out over the desk top, because the game moves and stretches them. The desk top must reach from 320 px to 1,656 px wide and grow downward with a long letter, without a seam.

## Deliver

`design/painted-desk/`:

- the finished pieces as WebP at the sizes the game would use, **under 400 KB in all on a desktop and 160 KB on a phone;**
- `index.html`, a page that lays the real Inbox over the paint with live text. Copy the markup and styles of today's page. It shows two states: the desk with six letters on it, and a pay letter open;
- pictures of both states at 1,656 × 930 and 390 × 844, each beside today's desk at the same size, and one at 320 px;
- a README that opens with those pictures, then a table of the pieces with their sizes and bytes.

No game code.

## You decide

Composition, the objects lying around, and which of two takes is better. Try two directions for the wood and the light at a small size first, keep one, and say why.

## Ask

Nothing. If one piece won't come right, deliver the rest and say so.

## Done when

- Seen beside a hall and a street from the game, it looks like the same painter.
- Every word is readable on it: contrast of 4.5 to 1 or better, measured, in both states.
- Nothing is cut off at 320, 390, 760, 1,100 and 1,656 px.
- `pnpm check:docs` passes. Only `design/` and the report change, so end the last commit's subject with `[skip ci]`.
