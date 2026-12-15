# The title page: PAYOFF on the painting — design

Status: short design (small change). Owner chose option A, 2026-12-14: "Go with PAYOFF on the painting".

## Why

The owner, looking at the live title page at about 1000×560: "This is our homepage, and our primary image isn't fully
visible on the homescreen with scrolling." Today the painting is a faded strip placed after the footer. The page opens
on the wordmark and the buttons, and the painting starts at the fold. The painting was made with its right 42% left
plain for a wordmark (SCENE-BRIEF), so the wordmark can go on the painting.

## Goals

- At 1000×560, the whole painting, the wordmark, Load Game and New Game all show without scrolling.
- The painting shows at full strength. Today it is drawn at 75% opacity.
- Phones keep a readable PAYOFF and buttons near the top.

## Non-goals

- No new art. No changes to the menu, its buttons, the footer, or what any button does.
- The small print below the buttons may still need a scroll. That is acceptable.

## Anti-goals

- Wordmark text that is clipped or that runs off the painting at any width.
- A second `h1`, or a wordmark that a screen reader reads twice.
- Sideways scrolling at 360 px.

## Approaches considered

- **A: the wordmark on the painting.** Chosen. It uses the painting's empty side as it was painted to be used. Mockups:
  everything fits at 1000×560 (painting bottom 268, New Game bottom 362).
- **B: move the strip above the wordmark.** Rejected. At 1000×560 the big wordmark pushes both buttons below the
  fold (New Game bottom 677).

## The design

### Wider than 640 px

- One banner opens the page. It shows the whole painting at full opacity, up to 1100 px wide.
- The cover sits on the painting's right 42%, centred in that space. The cover is the kicker, PAYOFF and the tagline.
- The text is sized to the banner, so it never overflows. PAYOFF is about 13% of the banner's width. It is
  drawn in fixed light inks on the painting's navy, whatever the page theme is.
- The double rules above and below the cover are dropped inside the banner. The painting's edge frames it instead.
- Under the banner come the menu, then any discard notice, then the footer. The page sits at the top of the screen;
  it is no longer centred in the window.

### 640 px and narrower

- The banner shows the left part of the painting, which is the lit ring. This is today's crop.
- The cover sits under the banner, with its double rules as today.

### Without the painting

The flat fallback art is used when no painting is available. It has no plain side, so the cover always sits under it.

### One element, crop by CSS

- The painting is one SVG of the full painting, drawn with `preserveAspectRatio="xMinYMid slice"`.
- CSS gives the banner its shape: 680:180 when wide, 400:180 on phones. Slicing from the left then crops to the ring.
- The cover is the same element at every width. The banner is a grid, and the painting and the cover share its one
  cell when the screen is wide. On phones the grid stacks them. There is one `h1`.

### Checks

- A unit test in art.test asserts the full-painting SVG and its slice.
- A browser check, in light and dark:
  - At 1000×560, the banner and New Game both end above 560. The `h1` lies inside the banner's right 42%. PAYOFF is not
    clipped.
  - At 390×664 and at 360 px, the `h1` sits below the banner and the page does not scroll sideways.
- Check 171 keeps working.

### Docs

- A DECISIONS entry with the owner's words.
- Update the `titleArtSvg` comment.

## Left to the builder

- The exact `clamp()` floors for the kicker and the tagline. The kicker should stay at least 9 px and fit on one line.
- The ink colours on the painting. Use the dark theme's ink and accent text, then check their contrast on the navy.
