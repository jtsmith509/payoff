# Finish brief (BACKLOG 76, the wrestling itself)

> **Current art direction (D237).** Use the [four approved paintings](README.md) for all new and revised art.
> They supersede earlier style examples. The technical requirements below still apply.

**Status:** art approved (batches 1 to 5, 2026-12-13) and in the game (I323, 2026-12-14): the results show the painted finish, composited from the real wrestlers, with the pixel ring shot as the fallback. The owner approved the game's own composites on 2026-12-14.

The brief for the painted match finishes that replace the pixel ring shot: the picture of the main event's decisive
moment that opens the results on a big night. The images are generated outside this repo (by Codex) and delivered here;
the game code that shows them is written separately. This file is the contract between the two: what each image shows,
its size, its layers, its name and the facts recorded about it. Read the portrait brief (`docs/art/PORTRAIT-BRIEF.md`)
and the scene brief (`docs/art/SCENE-BRIEF.md`) first: the period, the people, the palette and treatment B come from
them.

## What the finishes are for

The finish is the payoff of the whole game: the week's booking, the feud, the crowd, settled in one picture. Today it is
the last thing still in pixel art, and it sits under the painted arena. It must be some of the best artwork in the game.

The finish shows **these** wrestlers: the champion the player built, the giant they booked to look like a giant. So
it is **composited**: the bodies are painted in layers, and the game sets each wrestler's own painted portrait head on
them, colours their skin and trunks, and stacks the layers. The pixel version (`packages/web/src/ringshot.ts`) shows
the poses each finish needs; keep what happens, not the look.

**The biggest risk is the pasted-on head**, above all in a hold or with a man on the mat. Every rule under
"Compositing" exists to prevent it, and the style frames exist to prove it before anything else is painted.

## The look

- **Treatment B** (the scene brief's program-cover illustration): painted gouache and poster paint, four or five flat
  inks from the game's palette, slight misregistration and paper grain. Full colour, not halftone.
- **The same arena.** The ring and the house are the painted `arena-inside`: the same ring ropes and posts, the lights
  overhead, the house in shadow behind the ropes, moonlight and lamplight falling as in the scenes. The light on the
  bodies comes from the ring lights above and a little to the left, and every head's lighting in the manifest matches it.
- **Readable at 200 px and fine at 480 px.** The picture is shown 200–480 px wide. Big shapes, clear silhouettes, the
  two bodies apart in value from the mat and the house. Check every image at both sizes.
- **Builds read without faces.** A giant fills the frame; a light heavyweight is lean and quick. Abe Slade must look
  enormous with his head covered.
- **Period-true, 1950–52.** Trunks and boots, the referee's white shirt and bow tie, no modern gear, no logos.

## Never

- No real person's likeness, no real promotion, arena, belt, brand or logo.
- No text, numbers or lettering anywhere: the game sets every word.
- No faces painted on the wrestlers' bodies: the head is always left out for the game to set (see below). The referee's
  face and the crowd are painted, small and unnamed.
- No borders or rounded corners.

## The canvas

- **5 : 3.** Game units 480 × 288; masters at 4×, **1920 × 1152**, WebP quality 90, sRGB. The game derives the small
  copies.
- **Bases are opaque; layers are full-canvas WebP with alpha,** the same pixel size, holding only their part at its
  final position. Every layer lines up with its base when stacked.
- One camera for every finish: ringside, a little above the mat, the near ropes low across the foot of the frame.

## What each finish shows

Two paintings per finish (the owner, 2026-12-13): **the moment**, then **the result**. The game shows the moment with
the crowd rising on the impact, then cuts to the result and holds it.

| Id | The moment (`-1`) | The result (`-2`) |
|---|---|---|
| `belt` | The referee hands the belt to the new champion, the beaten man down behind | The champion holds the belt overhead, the referee raising the other arm |
| `knee` | The winner drops a knee across the loser on the mat | The referee raises the winner's hand over the loser on the mat |
| `slam` | The winner slams the loser, both in the air or just landing | As `knee`'s result |
| `tap` | The winner holds the loser in a submission on the mat; the loser's hand slaps the mat | The referee raises the winner's hand, the loser sitting up holding the hurt arm |
| `stoppage` | The same hold; the referee lifts the loser's limp arm | The referee waves it off and raises the winner's hand |
| `decisive` | The loser flat on the mat, the winner standing over, the referee signalling for the bell | As `knee`'s result |
| `called_off` | No winner (a draw, a disqualification, a finish that broke down): the referee steps between the two, both on their feet | The referee waves it off, both men held apart, no hand raised |

Where two results read "as `knee`'s", one painting may serve them; say so in the manifest (`"same": "knee-2"`).

## The layers of one painting

Stacked bottom to top:

1. **`<id>-<n>`, the base** (opaque): the house, the ring, the mat, the ropes behind. Two variants of the house: the base
   is a full house; **`-thin`** a sparse one (the game picks by the night's attendance).
2. **`-react`**: the people in the front rows who rise on the impact, arms up (the game fades it in on the hit).
3. **The figures, back to front** (in the manifest's order for that painting). For each figure (`a`, `b`, and the
   referee `ref`):
   - **`-<figure>-<build>`**, the ink layer: everything but the skin and trunks (boots, kneepads, outline, cast
     shadow on the mat, a hand's knuckles where shading matters), painted at full colour.
   - **`-<figure>-<build>-skin`** and **`-trunks`**: the skin and the trunks painted **in grey values only** (light to
     shadow), alpha the coverage. The game multiplies each by the wrestler's own skin tone and trunks colour.
   - **`-<figure>-<build>-over`** (only where needed): what passes **in front of that figure's own head**, a hand
     gripping the face, a forearm across the throat, the opponent's leg. The game sets the head between the body and
     this layer. Like the bodies it splits: **`-over`** holds the ink (outline, knuckles, a boot, a kneepad) at full
     colour, and **`-over-skin`** and **`-over-trunks`** (each only where needed) hold the bare arm or leg and any
     trunks in grey values, alpha the coverage. The manifest's `"tone"` says whose skin and trunks they take, `"a"` or
     `"b"` (the loser's own arm is `"b"`, the winner's forearm `"a"`); the game multiplies them by that wrestler's
     colours, so the arm in front of the head matches the body it belongs to. Never paint hair, a scalp, a cap or a
     generic head in `-over`: only arms, hands, legs, the mat's shadow.
   - The referee is one painted layer (`-ref`), not recoloured.
4. **`-ropes`**: the near ropes and post across the front.
5. **`-cage`**: the steel cage mesh and frame, in front of everything; the game shows it for a cage match.

**Figures and builds.** `a` is the winner (in `called_off`, the man on the left), `b` the loser. Every pose is painted
in **every build for both figures**, so any winner can meet any loser: men `light` (light heavyweight, 170–205 lb),
`heavy` (heavyweight, 205–280 lb) and `giant` (6′4″ and over, 300 lb and up); women `lean` and `strong`. The builds of
one figure share the pose's **contact points** (where hands meet the opponent, where a knee lands, where the hold
locks), recorded in the manifest, so a giant's arm reaches the same place on a light heavyweight that a light
heavyweight's does on a giant. Men's builds meet only men's, women's only women's.

## Compositing: the heads

- **Heads are cut from the existing portraits,** not repainted: Codex delivers a cutout of every portrait's head and
  neck with alpha, `heads/<portrait stem>.webp` (the named cast but Stan, the pool), at the portrait master's
  resolution, cropped to the head and neck with a little collar, the mask included for a masked man.
- **Each body leaves its head out** and records, in the manifest, where the head goes: the chin and crown points, the
  rotation in degrees, and the lighting (a shade from 0 to 1 and the side the light falls from). The game scales the
  cutout to the chin and crown, rotates it, and shades it to match.
- **The face stays within about 35° of the camera.** The portraits are painted facing us; a head turned further looks
  pasted on. Where the action turns a face away (face down on the mat, buried in a hold), the `-over` layer or the
  other body covers most of it, so only hair, mask or ear shows.
- **Shadows join the head to the body:** each body's ink layer carries the neck's shadow and the collar's line under
  where the chin lands, and the cast shadow on the mat includes the head.
- **No mirroring.** The portraits are likenesses; a mirrored face is a different man. Poses keep each head turned the
  way its portrait looks, or within the 35° above.
- **The loser's face is hidden** (the owner, 2026-12-13, after the style frames). The portraits smile or stare at us,
  and a calm or grinning face on a man caught in a hold or lying beaten reads as pasted on. In every painting where
  `b` is down, held or beaten, the pose turns his face into the mat or the crook of his own arm, or the winner's arm,
  leg or body (the `-over` layer) covers it, so at most a quarter of the face shows: hair, ear, the side of the jaw,
  the mask. The head is still set by the game and still recorded in the manifest. Only `a`'s face, the referee's and
  `called_off`'s two standing men show in full.
- **The real head shows above the cover** (the owner, after batch 1b). The cutouts face the camera, so there is no back
  of a head to paint around: the face is buried in an arm, not turned away. Set the head low and tilted toward the mat
  (about 45° or less, so it still reads as that portrait), cover the face from the brow down with an arm (the loser's
  own crook of the elbow, folded forearms, or the winner's forearm), and let the top of the portrait's head (its hair,
  its bald dome, its mask) show above. A bald man stays bald and a blonde stays blonde.
- **A beaten man reads beaten:** slumped, head down or turned away, weight on the mat, not propped on an elbow looking
  at the camera.

## The manifest

`packages/web/art/finishes/manifest.json`, one entry per painting:

```json
{ "version": 1,
  "heads": [{ "file": "heads/abe-slade.webp", "portrait": "named/abe-slade.webp", "chin": [380, 610], "crown": [384, 120] }],
  "finishes": [
    { "id": "tap-1", "size": [1920, 1152], "base": "tap-1.webp", "thin": "tap-1-thin.webp", "react": "tap-1-react.webp",
      "ropes": "tap-1-ropes.webp", "cage": "tap-1-cage.webp", "hit": 0.55,
      "order": ["b", "a", "ref"],
      "figures": {
        "a": { "builds": { "giant": { "ink": "tap-1-a-giant.webp", "skin": "tap-1-a-giant-skin.webp", "trunks": "tap-1-a-giant-trunks.webp",
                                      "head": { "chin": [900, 520], "crown": [905, 330], "rotate": -12, "shade": 0.35, "light": "left" } } } },
        "b": { "builds": { "light": { "ink": "tap-1-b-light.webp", "skin": "tap-1-b-light-skin.webp", "trunks": "tap-1-b-light-trunks.webp",
                                      "over": "tap-1-b-light-over.webp", "overSkin": "tap-1-b-light-over-skin.webp", "tone": "b",
                                      "head": { "chin": [1010, 760], "crown": [1180, 700], "rotate": 68, "shade": 0.6, "light": "left" } } } },
        "ref": { "ink": "tap-1-ref.webp" } },
      "contacts": { "grip": [980, 700] } }
  ] }
```

Points are `[x, y]` in the master's pixels. `hit` is the moment of impact in seconds for the crowd (the pixel shot's
timings: belt 0.3, knee 0.45, slam 0.35, tap and stoppage 0.55, decisive and called_off 0.35). `same` replaces a
result's layers with another's.

## Delivery and review

- **Folder:** `packages/web/art/finishes/` (heads in `heads/`). Push to the branch `finishes-art` (create it from
  `main`). Commit only files under that folder. One commit per batch, its message naming the batch.
- **A contact sheet per batch** (`packages/web/art/finishes/sheets/<batch>.jpg`, JPEG quality 85): each painting
  flattened with the named heads set, at 200 px and 480 px wide, so the look can be judged before the game composites
  it. The game then composites the real layers for review at the same sizes.

## Batches

1. **Style frames (first, and nothing else until they're approved):**
   - **The belt, both paintings:** The Midnight Condor (`light`) is handed the belt and raises it; the beaten man
     `heavy`. Tests a masked head, an arm overhead and the referee.
   - **The submission, the moment (`tap-1`), the men in all three builds as both figures:** reviewed first as Abe Slade
     (`giant`) holding "Flash" Earl Radford (`light`), then Radford holding Slade, then the heavyweight with each. Tests
     builds, a head angled on the mat, the `-over` layer and overlapping bodies.
   - **The submission, the moment, the women in both builds as both figures:** `w-strong-u30-01` and `w-lean-u30-01`.
   - The head cutouts for those five portraits, the manifest entries and the contact sheet.
   The owner reviews them at 200 px and 480 px. Nothing else is painted until they are approved.

   **Review (2026-12-13):** the arena, the paint, the builds, the recolouring and the layering are approved. Two fixes
   before batch 2, both under "The loser's face is hidden" above:
   - **`tap-1`, every `b` build:** repaint the held man so his face turns into the mat or is covered by the winner's
     arm or leg (`-over`), at most a quarter of it showing. Keep the hold, the grip and the hand slapping the mat
     (the `grip`, `elbow` and `tap` contact points) where they are; the `a` figures, the referee and the shared layers
     stay.
   - **`belt-1` and `belt-2`, `b-heavy`:** repaint the beaten man slumped on his side or face down behind, head
     down or turned away, not propped up looking at us. One layer may serve both paintings, as now.
   Update the manifest's `b` head points for the new poses, and deliver `sheets/style-frames-2.jpg` the same way.
   Nothing else is painted until these are approved.

   **Review of 1b (2026-12-13):** the poses are approved: Easton face down reads beaten, and the held men lie flat.
   The cover is not: every `-over` is the same painted cap of dark hair, which puts hair on bald Abe Slade and would
   darken a blonde. Batch **1c**, under "The real head shows above the cover" and the split `-over` above:
   - **`tap-1`, every `b` build:** replace the cap with an arm across the face: the held man's free arm folded under
     his face, or the winner's forearm, as `-over` + `-over-skin` (+ `-over-trunks` if any) with its `"tone"`. Re-set
     the head points so the top of the real head shows above the arm. Keep the body poses and contact points.
   - **`belt-1` and `belt-2`, `b-heavy`:** Easton's face buried in his folded forearms, the same way; the top of his
     head showing. Keep the face-down pose.
   Deliver `sheets/style-frames-3.jpg`, set with the real heads and tones (Slade bald, the lean woman blonde).
   Nothing else is painted until these are approved.

   **Approved (the owner, 2026-12-13), as batch 1c** (`sheets/style-frames-3.jpg`): the look, the layering, the split
   `-over` with its `tone`, and the loser's face buried in an arm with the real head's top showing. Every later batch
   follows these frames.
2. **The rest of the men's finishes,** both paintings each, all builds: `belt` completed in every build for both
   figures (batch 1 painted only `a` light and `b` heavy), `tap-2`, and `knee`, `slam`, `stoppage`, `decisive` and
   `called_off` both paintings (`slam-2` and `decisive-2` may be `"same": "knee-2"`). Contact sheet `sheets/men.jpg`:
   each painting in three pairings that put every build in both roles: Radford (`light`) over Slade (`giant`), Slade
   over Easton (`heavy`), Easton over Radford.

   **Review (2026-12-13):** approved but for two repaints, batch **2b**:
   - **`slam-1`, every build of both figures:** it doesn't read as a slam. The loser lies on his shoulders with his
     legs flipped up, his boots across the kneeling referee's lap; at 200 px it is a tangle. Paint the throw: both men
     in the air, or the loser's back just hitting the mat with the winner still holding him, a clear gap between the two
     bodies and the referee (standing back, or kneeling well clear). The loser's face hidden as everywhere.
   - **`belt-1` and `belt-2`, `a` giant:** his round, soft belly makes him a different man from the giant in `tap-1`
     and the other paintings. Repaint him to the same body: enormous, heavy, muscular, as in the approved `tap-1`.
   Deliver `sheets/men-2.jpg` (those three paintings in the same three pairings). Batch 3 waits for its approval.

   **Approved (the owner, 2026-12-13), with batch 2b** (`sheets/men.jpg`, `sheets/men-2.jpg`): every men's finish.
3. **The rest of the women's finishes,** both paintings each, `lean` and `strong` for both figures: `belt` (for the
   women's title to come, D138), `tap-2`, and `knee`, `slam`, `stoppage`, `decisive` and `called_off` (`slam-2` and
   `decisive-2` may be `"same": "knee-2"`). They are the men's approved paintings' compositions, poses and referee,
   repainted for women's builds and period women's ring wear (one-piece suits, boots); `tap-1` is already done. Contact
   sheet `sheets/women.jpg`: each painting in two pairings, `w-strong-u30-01` over `w-lean-u30-01` and the reverse.

   **Approved (the owner, 2026-12-13)** (`sheets/women.jpg`): every women's finish, `lean` and `strong` in both roles,
   the losers' faces buried in an arm or turned to the mat, the period suits. One note for the game, not a repaint: on
   the sheet the lean woman's tinted skin is warmer than her painted face; the game takes each wrestler's skin tint from
   her own portrait, so face and body match.
4. **The `-thin` houses and the cages** for every base (may ride with 2 and 3).

   **Approved (the owner, 2026-12-14)** (`compare.png` review, commit `32e1cc6` on `finishes-art`): the thin house
   lined up with the full house, one shared `-thin` plate for every base and one shared `cage.webp` for every finish.

5. **The head cutouts** for every remaining portrait.
   **Approved (the owner, 2026-12-14)** (`sheets/heads.jpg`, `sheets/heads-dark.jpg`, `sheets/heads-set.jpg`, commit
   `9db92de` on `finishes-art`): 89 new heads, 95 in all, one for every named and pool portrait (Stan Colter has none),
   each with its `portrait`, `chin` and `crown` in the manifest; clean edges on light and dark grounds.

6. **How the sheets were composited** (asked 2026-12-13, for the game to match the approved sheets exactly): the
   script, or the formula, behind setting a head (the pivot for scaling and `rotate`, what `shade` and `light` do to the
   cutout) and behind tinting a grey layer (is white the full colour?), committed as `finishes/COMPOSITE.md` or a script
   beside it. Can ride with 4 and 5.

   **Delivered (2026-12-13)** (commit `ab3d76c`): `finishes/COMPOSITE.md`, the three head-colouring
   formulas by sheet, and `finishes/composite.cpp`, the consolidated program behind the five approved sheets.
