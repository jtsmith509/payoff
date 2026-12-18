# Flash brief (BACKLOG 83, the big Saturday played out)

> **Current art direction (D237).** Use the [four approved paintings](README.md) for all new and revised art.
> They supersede earlier style examples. The technical requirements below still apply.

The brief for the **flashes**: painted frames from the middle of a match, shown one after another while a big Saturday's
bouts play out, before the painted finish lands. The images are generated outside this repo (by Codex) and delivered
here; the game code that shows them is written separately. This file is the contract between the two: what each frame
shows, its size, its layers, its name and the facts recorded about it.

**Read `docs/art/FINISH-BRIEF.md` first.** The flashes are built the same way as the approved finishes: the same arena,
the same treatment B paint, the same layered bodies in every build, the same cutout heads, the same rules for faces.
Where this brief says nothing, the finish brief's rule holds. The scene brief (`docs/art/SCENE-BRIEF.md`) and the
portrait brief (`docs/art/PORTRAIT-BRIEF.md`) set the period, the people and the palette.

## What the flashes are for

The owner (2026-12-14): "a way to watch progress live. Something that simulates the match, maybe anime/Street Fighter
style flashing images that fade in every few seconds, that way you can build some anticipation while things are
simulating." And for where they play: **"just the big Saturday shows."** An ordinary week stays as fast as it is today.

The engine settles the whole card at once. On a big Saturday the game then replays it for drama, bout by bout: a few
flashes for each bout, chosen from what the settlement recorded (who was the hero and who the villain, the falls, the
heat, how the crowd took it), then the painted finish and the result. The art supplies the frames; the game decides
which ones a bout gets, in what order and for how long. A typical main event might run:
`bell` → `lockup` → `chop` → `hold` → `crowd` → `nearfall` → `comeback` → the finish.

The sounds for these moments are already chosen and kept in `packages/web/art/sounds/` (the recorded B set). Each frame
names the sound it goes with in the manifest, so picture and sound land together.

## The look

- **Treatment B, the finishes' paint:** gouache and poster paint, four or five flat inks from the game's palette
  (newsprint #F3EBDD, midnight navy #142338, oxblood #8B302B, antique brass #C59A50, forest green #315D45, charcoal
  #454541), slight misregistration, paper grain. The flashes must sit beside the approved finishes as one set.
- **Staged like a fighting game.** This is where the flashes differ from the finishes:
  - Hard diagonal framing, low and close camera angles, tight crops on the contact.
  - Painted **speed lines** and an **impact burst** (radiating strokes of flat ink, brass and newsprint on navy), in
    the same misregistered print, never airbrushed or glowing.
  - The moment of contact frozen: a body bent by the blow, sweat flying as flat drops.
  - The game adds the motion (the hard cut, a short zoom or shake, the fade). The art is still frames.
- **The same arena** (`arena-inside`): the ring, the lights above and a little to the left, the house in shadow. Light
  on the bodies and every head's shading in the manifest match it.
- **Readable at 200 px and fine at 480 px,** as the finishes. A flash is on screen for one to three seconds: one idea
  per frame, the contact obvious at a glance.
- **Period-true, 1950–52.** Trunks and boots, women's one-piece suits, the referee's white shirt and bow tie. Holds and
  strikes of the period: collar-and-elbow tie-ups, headlocks, arm wringers, forearms, chops, slams, the dropkick. No
  modern moves (no superkicks, no moonsaults), no weapons, no blood.

## Never

Everything in the finish brief's "Never" list holds: no real person's likeness, promotion, arena or logo; no text,
numbers or lettering anywhere (the game sets every word); no faces painted on a wrestler's body; no borders or rounded
corners. And:

- No comic-book lettering or sound-effect words ("POW", "SLAM"). The burst is shapes only.
- No glow, lens flare, chrome or 3D rendering. The fighting-game feel comes from framing and painted lines, not effects.

## The canvas

The finish brief's canvas, so a flash and a finish share one frame on the page and nothing jumps between them: **5 : 3**,
masters **1920 × 1152**, WebP quality 90, sRGB. Bases opaque; layers full-canvas WebP with alpha, each holding only its
part at its final position.

## The two kinds of frame

1. **Wide beats** show both wrestlers, composited like the finishes: any two men or any two women, in every build. They
   carry the story (who has the upper hand).
2. **Inserts** are close-ups with **no wrestler's head in frame**: a hand on a chest, a back hitting the canvas, the
   referee's hand on the mat, the bell, the front row. They need no head compositing, so they are cheap to paint, and
   they give the fighting-game rhythm of cut-ins between the wide beats. Where a wrestler's skin or trunks show, they
   are split into grey layers like the bodies, so they take the wrestler's own colours.

## What each frame shows

`a` is the wrestler with the upper hand in that frame, `b` the other. The game decides who is `a` in each beat (the
villain may have `a` in `hold`, the hero in `comeback`).

**Wide beats**

| Id | The frame | Sound |
|---|---|---|
| `lockup` | The collar-and-elbow tie-up in the middle of the ring, both men driving forward, the referee watching close behind. The opening of the bout. | `bump` |
| `strike` | `a` lands a forearm to `b`'s jaw or chest, `b` bent back by it, speed lines across the swing, the burst at the contact. | `chop` |
| `hold` | `a` grinds `b` down in a headlock or a chinlock on the mat, `b`'s face buried in `a`'s arm (the finish brief's `-over` rule), the referee kneeling, asking. | `hush` |
| `nearfall` | `a` covers `b`; the referee's hand is high, coming down for two; `b`'s shoulder is just lifting off the mat. Freeze the moment before the kick-out. | `count` |
| `comeback` | `b` of the beats before, now `a`: firing back from the knees or on the rise, a fist or forearm landing, the other man reeling into the ropes. | `pop` |
| `cheat` | The villain `a` chokes `b` across the bottom rope while the referee's back is turned (the referee in the foreground, looking away). For a heel's bout. | `boos` |

**Inserts**

| Id | The frame | Sound |
|---|---|---|
| `bell` | The timekeeper's hammer striking the brass bell on the apron, the ring post and a slice of the crowd behind. Opens a bout. | `bell-open` |
| `chop` | An open hand landing flat across a bare chest, very close, the skin rippling, the burst at the palm. Two figures' skin, no heads. | `chop` |
| `mat` | A back slamming onto the canvas, seen low across the mat: shoulder blades and trunks, the ropes shaking, dust off the canvas. | `bump` |
| `count` | The referee's hand slapping the mat, very close, beside a shoulder pinned under a forearm. | `count` |
| `crowd` | Two or three front rows on their feet, hats and coats, mouths open, a fist up, ringside light on their faces. Painted, small, unnamed. | `pop` |

## Layers

The finish brief's layer stack, unchanged in meaning: the base (and its `-thin` where the house shows), `-react` where
the front rows rise on the hit, the figures back to front with `-<figure>-<build>`, `-skin`, `-trunks` and `-over` as
needed, the referee as one layer `-ref`, the near ropes `-ropes`. Two additions:

- **`-burst`**: the impact burst and speed lines on their own layer, so the game can flash them on the hit and leave
  them out with reduced motion.
- **Inserts** split their bare skin and trunks the same way, by figure: `chop-a-skin` (the hand), `chop-b-skin` and
  `chop-b-trunks` (the chest), with the ink at full colour in `chop-a` and `chop-b`. An insert has no builds: one hand,
  one chest, tinted per wrestler. Where a man and a woman would differ (a chest, a back), paint `-m` and `-w` variants
  (`chop-b-w`, `mat-w`) in the women's ring wear.

The cage (`packages/web/art/finishes/cage.webp`) is shared: the game lays it over a wide beat for a cage match. Paint
the wide beats so the shared cage reads in front of them as it does on the finishes.

## Figures, builds and heads

As the finish brief. Every wide beat is painted in every build for both figures, men `light`, `heavy` and `giant`,
women `lean` and `strong`, sharing the pose's contact points, so any winner can meet any loser. Men meet men, women
women.

- **Use the delivered head cutouts.** The 95 heads are on the branch `finishes-art` in
  `packages/web/art/finishes/heads/`, with their chin and crown points in that folder's `manifest.json`. They will be on
  `main` once the finishes ship. Do not cut new heads or copy them into this folder: the flashes' manifest points to
  them by their path under `finishes/heads/`.
- **Faces within about 35° of the camera, no mirroring,** as the finishes. Fighting-game framing wants the two men
  face to face; keep both turned three-quarters to us, as a fight poster stages them.
- **The face of a man who is held, down or hurt is hidden,** as the finishes: buried in an arm or the mat, the top of
  the real head showing above the cover (`hold`, `nearfall`, the reeling man in `strike` and `comeback`). The man with
  the upper hand, the referee and both men in `lockup` show their faces.

## The manifest

`packages/web/art/flashes/manifest.json`, in the finishes' format, with three more fields per frame:

```json
{ "version": 1,
  "heads": "../finishes/heads/",
  "flashes": [
    { "id": "strike", "kind": "wide", "size": [1920, 1152], "base": "strike.webp", "thin": "strike-thin.webp",
      "react": "strike-react.webp", "burst": "strike-burst.webp", "ropes": "strike-ropes.webp",
      "hit": 0.25, "sound": "chop",
      "order": ["b", "a", "ref"],
      "figures": { "a": { "builds": { "light": { "ink": "strike-a-light.webp", "skin": "…", "trunks": "…",
                                                "head": { "chin": [0, 0], "crown": [0, 0], "rotate": 0, "shade": 0.3, "light": "left" } } } },
                   "b": { "…": "…" }, "ref": { "ink": "strike-ref.webp" } },
      "contacts": { "fist": [0, 0] } },
    { "id": "chop", "kind": "insert", "size": [1920, 1152], "base": "chop.webp", "burst": "chop-burst.webp",
      "hit": 0.2, "sound": "chop",
      "parts": { "a": { "ink": "chop-a.webp", "skin": "chop-a-skin.webp" },
                 "b": { "ink": "chop-b.webp", "skin": "chop-b-skin.webp", "trunks": "chop-b-trunks.webp",
                        "w": { "ink": "chop-b-w.webp", "skin": "chop-b-w-skin.webp", "trunks": "chop-b-w-trunks.webp" } } } }
  ] }
```

- `kind` is `wide` or `insert`.
- `hit` is the moment of contact in seconds after the frame appears (for the burst, the crowd and the sound).
- `sound` is an id from `packages/web/art/sounds/manifest.json`.
- An insert's `parts` replaces `figures`: no builds and no heads, only the tinted pieces, with a `w` variant where the
  women's differs.

## Delivery and review

- **Folder:** `packages/web/art/flashes/`. Push to the branch `flashes-art`, created from `main`. Commit only files
  under that folder. One commit per batch, its message naming the batch. No pull request.
- **A contact sheet per batch** (`packages/web/art/flashes/sheets/<batch>.jpg`, JPEG quality 85): every frame flattened
  with real heads and tones set, at 200 px and 480 px wide, in the pairings the batch names. The owner judges the
  sheets; the game composites the real layers for its own review later, as with the finishes.
- **Size:** keep the folder under 60 MB of masters. The game derives the small copies, loaded beside the page only on
  a big Saturday.

## Batches

1. **Style frames (first, and nothing else until they're approved):**
   - **`strike`,** the men in all three builds as both figures, reviewed as "Flash" Earl Radford (`light`) landing on
     Abe Slade (`giant`), then Slade on Radford, then the heavyweight with each. Tests the fighting-game framing, the
     burst and speed lines, two faces turned to us mid-action, and a giant reeling from a smaller man.
   - **`chop`,** the insert, men's and women's (`-w`), set with Radford's and Slade's tones, then `w-strong-u30-01`'s
     and `w-lean-u30-01`'s. Tests an insert with tinted skin and no heads.
   - **`crowd`,** full and `-thin`. Tests the house read in a close shot.
   - Their manifest entries and `sheets/style-frames.jpg`.

   The owner reviews them at 200 px and 480 px. Nothing else is painted until they are approved.

   **Approved (2026-12-14):** all of batch 1 as delivered (9550013): `strike` in every build for both figures, the
   `chop` insert (men's and women's) and `crowd` with its `-thin`. One change: the women's chop is too dark. At 200 px the
   hand is lost against the suit (`w-strong-u30-01`'s tone over a brown suit). Repaint `chop-b-w`, `chop-b-w-skin` and
   `chop-b-w-trunks` so the hand and the burst read clearly against the suit, with more light on the suit and a
   brighter edge where the palm lands, and re-render its row of the sheet. Deliver it in the batch 2 commit.
2. **The rest of the men's wide beats,** all builds: `lockup`, `hold`, `nearfall`, `comeback`, `cheat`. Contact sheet
   `sheets/men.jpg`, each frame in three pairings that put every build in both roles: Radford over Slade, Slade over
   Easton (`heavy`), Easton over Radford.

   **Approved (2026-12-14):** the five men's wide beats as delivered (d2fb024): `lockup`, `hold`, `nearfall`, `comeback`
   and `cheat`, every build in both roles, with their manifest entries and `sheets/men.jpg`.

   **Not approved: the women's chop repaint** (`chop-b-w`, `chop-b-w-skin`, `chop-b-w-trunks` in d2fb024). The hand now
   reads, but part of the suit is painted a fixed cream in the ink layer, and `chop-b-w-trunks` covers only the upper
   suit. The game tints the trunks layer by multiplying it with the wrestler's colour, so under the hand her suit is
   cream whatever her colour is and reads as two-toned. Repaint it again:
   - The whole suit is in `chop-b-w-trunks`, in light greys, so it takes her colour everywhere. No suit colour in the
     ink layer.
   - The hand stands out through the ink, not the suit: a light rim around the palm and fingers, and a brighter burst
     behind the hand where it lands.
   - Re-render its row of `sheets/style-frames.jpg` four times, once in each of the game's suit colours `#6b4c35`
     (brown, the case that failed), `#1d1d24`, `#8a1f22` and `#1f3a6b`, with `w-strong-u30-01`'s skin.

   Deliver it in the batch 3 commit.
3. **The rest of the inserts:** `bell`, `mat` (and `mat-w`), `count`.

   **Approved (2026-12-14):** batch 3 as delivered (920320d). The inserts `bell`, `mat` (with `mat-w`) and `count`, with
   their bursts, manifest entries and `sheets/inserts.jpg`. The women's chop repaint (`chop-b-w`, `chop-b-w-skin`,
   `chop-b-w-trunks`): the whole suit is in the trunks layer and takes each of the four suit colours, and the hand
   reads through its rim and burst, the brown suit included. In `count` the referee's arm stays in the base painting;
   the tinted parts are the pinning wrestler's hand (`a`) and the pinned wrestler's leg (`b`). When inserts are wired,
   the striking part draws over the struck one (the chop's `a` over `b`).
4. **The women's wide beats,** `lean` and `strong` for both figures, the men's approved compositions repainted for
   women's builds and ring wear. Contact sheet `sheets/women.jpg`, `w-strong-u30-01` over `w-lean-u30-01` and the
   reverse.

   **Approved (2026-12-14):** batch 4 as delivered (7793cfe): `lockup`, `hold`, `nearfall`, `comeback` and `cheat` in
   `lean` and `strong` for both figures, with their manifest entries and `sheets/women.jpg`. Each suit is wholly in its
   trunks layer and takes her colour everywhere; no ink layer carries suit colour.

   **Missing: the women's `strike`.** Every wide beat must work for any two women (see "The two kinds of frame"), and
   `strike` has only the men's builds. It is batch 5.
5. **The women's `strike`,** `lean` and `strong` for both figures, the approved men's composition (`a` lands a forearm,
   `b` bent back by it, speed lines across the swing, the burst at the contact) repainted for women's builds and ring
   wear, on the same layer rules as batch 4: the whole suit in the trunks layer in light greys, skin in the skin layer,
   no suit colour in the ink layer. Its manifest entries under `strike`'s `figures`, every file 1920×1152. Add its rows
   to `sheets/women.jpg`: `w-strong-u30-01` over `w-lean-u30-01` and the reverse, in suit colours `#6b4c35` and
   `#1f3a6b`.

   **Approved (the owner, 2026-12-14, acd73a1).** Every file 1920×1152; `lean` and `strong` for both figures in the
   manifest; no suit colour in the ink; the suits tint fully in `#6b4c35` and `#1f3a6b`; `b`'s `-over` fist and arm sit
   in front of her own head (`"tone": "b"`); the referee is the beat's one shared `strike-ref`. Every beat now has men's
   and women's builds: the flash art is complete.

## Wired

The flashes are in the game (D223, I333; BACKLOG 83). `pnpm art:flashes` derives 720 × 432 copies and an index; the page draws them with the finishes' compositor and plays them after Run on a big Saturday, bout by bout, with each frame's sound. The files serve beside the page under `/flashes/`. A frame whose files are missing is skipped, never replaced.
