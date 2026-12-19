# Portrait brief (BACKLOG 76, portraits first)

> **Current art direction (D237).** Use the [four approved paintings](README.md) for all new and revised art.
> They supersede earlier style examples. The technical requirements below still apply.

The brief for the painted portraits that replace Payoff's flat geometric faces. The images are generated outside this
repo (by Codex) and delivered here; the game code that shows them is written separately. This file is the contract
between the two: what each image looks like, its size, its name and the facts recorded about it.

## What Payoff is, for the painter

Payoff is a management game about running a regional professional-wrestling office in 1952: Harbor City Wrestling,
a small promotion touring New England mill towns and one city arena on Saturdays. The player books cards, sets
ticket prices and handles the wrestlers' contracts. The wrestlers are working men (and, in one mode, women) of the
early 1950s: territory regulars, not television stars. Everything the player reads is printed matter of the period:
programs, handbills, the town paper, typewritten letters, ledgers.

The portraits are the publicity photos those programs and papers would have run. They appear everywhere a wrestler's
name does: a 28–48px face beside names in tables, a 72px face on the wrestler's file, a large bust on the trading card
and in the Show File (the record of each big night).

## The look

- **A 1950s sports-program publicity photo, printed.** A posed studio head-and-shoulders shot, reproduced in a
  two-colour halftone on newsprint: deep navy ink (#142338) over warm newsprint (#F3EBDD), with a fine, visible
  halftone dot in the midtones. Not a modern photo with a filter, not a cartoon, not pixel art.
- **One accent at most:** oxblood (#8B302B) or antique brass (#C59A50), used only where the subject carries colour
  that matters (a mask, a robe's trim). Most portraits use none.
- **Lighting and camera are the same in every image:** key light high from the viewer's left, soft fill, a darker
  plain studio backdrop graded toward the top; camera at eye height, subject square to the camera or turned at most
  15°. Consistency across 100 images matters more than any one image.
- **Readable at 48px.** A strong head silhouette against the backdrop, clear value separation between face, hair and
  backdrop, and each named wrestler's defining feature big enough to read at thumbnail size. Test every image small.
- **Period-true:** early-1950s hair (crew cuts, slicked side parts, pompadours, receding hairlines, brush moustaches),
  ring attire visible at the shoulders (bare shoulders, or a ring robe or jacket's collar), nothing post-1955.
- **Dignified.** These are working athletes. Heels can sneer and faces can smile; no one is grotesque, comic or
  sexualised. Women wrestlers in period ring attire, photographed the way the programs photographed the men.

## Never

- No real person's likeness (living or dead), no real promotion, network, brand, logo or trademark, no real
  championship belt designs.
- No text, lettering, numbers, signatures, watermarks or frames in the image: the game sets every word.
- No modern elements: tattoos in modern styles, modern hairstyles, modern logos, colour photography looks.
- No borders or rounded corners baked in: the game frames the image.

## The two image sets

### 1. Named portraits (one per character, drawn to their description)

The fixed cast of the written scenarios on the standard territory, plus the booker. Facts in brackets are the game's
own data (age at the start, height, billed weight, weight class, ring style, side); the look notes are the brief.

| File | Name | Facts | Look |
|---|---|---|---|
| `weasel` | The Weasel | 32 · 5′11″ · 203 lb · heavyweight · all-rounder · heel | Receding hairline slicked back, narrow face, a knowing grin that shows a gap; shifty eyes turned slightly off camera. |
| `sunny-sam-hale` | "Sunny" Sam Hale | 37 · 5′10″ · 196 lb · light heavyweight · all-rounder · face | Open, sun-weathered face, crow's feet, broad easy smile, hair starting to grey at the temples. |
| `phantom-terror` | The Phantom Terror | 29 · 5′10″ · 231 lb · heavyweight · power · heel · masked | Full-head mask, pale (near-white) with dark navy shadowed eye holes and a seam down the centre: a ghost, not a skull. Thick neck and shoulders. |
| `lefty-logan` | Lefty Logan | 34 · 6′0″ · 197 lb · light heavyweight · all-rounder · face | Lean, long jaw, side-parted hair, a boxer's flattened nose, steady look. |
| `rocky-oakes` | Rocky Oakes | 29 · 5′11″ · 170 lb · light heavyweight · technical · face | Slim, neat crew cut, serious and attentive, the look of a man counting holds. |
| `abe-slade` | Abe Slade | 28 · 6′4″ · 305 lb · giant · brawler · face | Huge: head small against massive shoulders that fill the frame, shaved head, heavy brow, gentle eyes. |
| `steady-sam-calder` | "Steady" Sam Calder | 28 · 5′8″ · 182 lb · light heavyweight · brawler · face | Short and square, cauliflower ears clearly visible at 48px, close-cropped hair, flat calm expression. |
| `otto-rourke` | Otto Rourke | 30 · 6′0″ · 170 lb · light heavyweight · technical · face | Wiry, high forehead, thin moustache, precise and composed. |
| `sid-tully` | Sid Tully | 28 · 6′1″ · 202 lb · heavyweight · brawler · face | Rough-hewn, broken nose, curly dark hair, a scar through one eyebrow. |
| `midnight-condor` | The Midnight Condor | 25 · 5′6″ · 185 lb · light heavyweight · all-rounder · heel · masked | Bird mask: midnight navy with brass feather trim sweeping back from the eyes and a short hooked beak shape over the nose; the beak must read at 48px. |
| `flash-radford` | "Flash" Earl Radford | 34 · 6′0″ · 170 lb · light heavyweight · aerial · face | Clean-cut, bright smile, glossy pompadour, the matinee-idol of the card. |
| `red-gil-boyle` | "Red" Gil Boyle | 28 · 5′8″ · 180 lb · light heavyweight · technical · heel | Red hair (the accent colour allowed), freckles, a sly smirk. |
| `professor-kruger` | Professor Kruger | 29 · 6′2″ · 215 lb · heavyweight · aerial · heel · billed as a giant attraction | Enormously thick neck and perfect stillness; round wire spectacles, high-and-tight haircut, a cold appraising stare. |
| `ed-easton` | Ed Easton | 31 · 5′11″ · 232 lb · heavyweight · technical · heel | Barrel-chested, slicked black hair, heavy jowls, a sour look. |
| `sailor-pat-conley` | Sailor Pat Conley | 31 · 5′10″ · 192 lb · light heavyweight · aerial · heel | Navy-style watch cap or dixie cup set back on the head, a sailor's anchor-style robe collar, cocky grin. (No real navy insignia.) |
| `cliff-calder` | Captain Cliff Calder | 28 · 6′0″ · heavyweight · brawler · face | Broad-shouldered, square jaw, military-short hair, a captain's bearing. |
| `vern-graves` | Vern Graves | 24 · 6′2″ · 216 lb · heavyweight · all-rounder · face · the visiting star | Young, handsome, confident; a satin ring jacket's collar (oxblood accent allowed). The one who looks like a draw. |
| `stan-colter` | Stan Colter, the booker | Not a wrestler (no game facts) | An old hand in his late fifties who once wrestled: thick neck gone soft, nose broken long ago, rumpled suit, loosened tie, hat pushed back, a pencil behind one ear. He is the player's right hand: shrewd, tired, not unkind. |

Each named portrait also gets a **three-quarter-length pose** (`<file>-pose`): the same person, standing, from the
knees up, in a classic program pose (arms folded, hands on hips, or a wrestling stance), same backdrop and lighting.
Stan's pose is at his desk or leaning on a ringside barrier with a clipboard.

### 2. The pool (finished portraits for generated wrestlers)

Most wrestlers are generated per game, so the game picks the closest pool portrait by the traits below and keeps it
fixed for that wrestler. The pool needs variety within each cell (skin tone, face shape, hair, facial hair, ears,
nose) so two wrestlers on one roster rarely look alike.

| Division | Cell (build × age) | Unmasked | Masked |
|---|---|---|---|
| Men | Light heavyweight (lean to athletic) × under 30 / 30–36 / 37+ | 8 / 8 / 6 | 4 across the ages |
| Men | Heavyweight (thick, powerful) × under 30 / 30–36 / 37+ | 12 / 12 / 8 | 4 across the ages |
| Men | Giant (enormous, 285 lb+) × any age | 4 | 2 |
| Women | Lean / strong × under 30 / 30+ | 4 / 4 | 2 across the ages |

That is 78 portraits (58 unmasked and 10 masked men, 8 unmasked and 2 masked women), weighted to how often each build turns up in a generated roster (about 62% heavyweights, 34% light heavyweights, 3% giants, 9% masked). Ages: under 30 means smooth,
full hair; 30–36 some lines, an occasional receding hairline; 37+ visible greying and weathering. Skin tones span light
to dark across the pool (roughly the range of 1950s American working men); hair is period-appropriate for each.
Masks in the pool are each an original design: varied patterns (stripes, stars, eye flashes, plain) in navy, oxblood,
brass, white and black.

Pool portraits need no pose image.

### 3. The staff pool (bookers on other territories)

Every territory has a booker, a generated man who speaks to the player each week. Territory 2's booker is Stan Colter
(named set); other territories need a stand-in. Four portraits, all men, unmasked, no pose: two aged 35–49
(`staff/booker-35p-01.webp`, `-02`) and two aged 50 and over (`staff/booker-50p-01.webp`, `-02`). The booker is the
promotion's backstage brain, not a wrestler: an ex-wrestler gone soft, a sharp-suited matchmaker, a cigar-and-ledger
man. Jacket and tie or shirtsleeves, never ring gear. Same look, light and framing as every other bust.

## Format, size and names

- **Every portrait (both sets): a bust, 768 × 1024 px (3:4), WebP at quality 90.** The head is centred horizontally;
  the eye line sits 36–40% from the top and the chin at 55–60%, so a square crop of the top 768 × 768 is the headshot.
  The game crops the headshot itself; don't deliver separate crops.
- **Poses (named set only): 768 × 1024 px, WebP quality 90**, the whole figure from the knees up inside the frame.
- **Folders:** `packages/web/art/portraits/named/`, `packages/web/art/portraits/pool/` and `packages/web/art/portraits/staff/`.
- **Names:** named portraits use the file name in the table (`weasel.webp`, `weasel-pose.webp`). Pool portraits are
  named `<division>-<build>-<age>-<nn>.webp` with `m`/`w`, `light`/`heavy`/`giant` (women: `lean`/`strong`),
  `u30`/`30s`/`37p`/`any` (women: `u30`/`30s`), and `mask` before the number for masked ones: `m-heavy-30s-04.webp`,
  `m-light-any-mask-02.webp`, `w-strong-u30-01.webp`.
- **A manifest,** `packages/web/art/portraits/manifest.json`: one entry per image with its file and its traits, so
  the game can match on them:

```json
{ "version": 1, "named": [{ "file": "named/weasel.webp", "pose": "named/weasel-pose.webp", "name": "The Weasel" }],
  "pool": [{ "file": "pool/m-heavy-30s-04.webp", "division": "men", "build": "heavy", "age": "30s", "masked": false,
             "skin": "medium", "hair": "receding", "facial": "moustache" }],
  "staff": [{ "file": "staff/booker-50p-01.webp", "role": "booker", "age": "50p",
              "skin": "light", "hair": "receding", "facial": "none" }] }
```

  `skin` is one of light, medium, tan, brown, dark; `hair` one of crew, slick, pompadour, curly, receding, bald,
  flat, long (women), set (women), or mask; `facial` one of none, moustache, beard, sideburns. Staff `age` is `35p`
  or `50p`.

- **A contact sheet per batch** (`packages/web/art/portraits/sheets/<batch>.jpg`, JPEG quality 85): every image in the batch shown at
  48 px, 96 px and full bust size, once on the newsprint colour and once on the navy, so legibility can be judged
  at a glance.

## Batches

1. **Style frames (first, and nothing else until they're approved):** The Weasel, The Midnight Condor, Abe Slade,
   "Flash" Earl Radford, one pool woman (`w-strong-u30-01`) and Stan Colter. Busts only, plus the contact sheet.
2. **The named set:** the rest of the table, busts and poses.
3. **The pool,** in two or three batches, each with its contact sheet and manifest entries.
4. **The staff pool:** the four bookers, with their contact sheet and manifest entries (may ride with the last pool batch).

## Delivery

Push each batch to the branch `portraits-art` (create it from `portraits`). Commit only files under
`packages/web/art/portraits/`; don't change code, docs or other assets. One commit per batch, its message naming the
batch.
