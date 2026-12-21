# Lamplight Classic · Wide bill

**Lowest contrast in the five-width test** was **5.63∶1** on paint and **7.29∶1** on the flat fallback.
Light and dark gave the same results. No gold rule shared a pixel with a letter. The lowest of two
additional desktop samples was **5.39∶1** with long names. The text threshold is 4.5∶1.

[Review 40 · 21 December 2026](../../../docs/superpowers/specs/2026-12-21-design-review-40.md#lamplight-classic)
uses a two-ink handbill for a fictional 1952 promotion. Every line, including the PQW imprint,
prints in cream (`#F1E6CF`). A 25% oxblood wash (`#582A33`) darkens the painted stock behind the
harbour and type. Aged gold (`#C6A15B`) picks out the rules and harbour detail. Raising the town
line cleared the tail of the Q at 390 px. The wide layout still shrinks the date and hall to about
6.8 px at that width. The stacked layout belongs to *Fit the Classic to the sheet*.

## At playing size

Open the PNGs at original size. Compare [desktop before](classic-1440-before.png) with
[desktop after](classic-1440-light.png), and [phone before](classic-390-before.png) with
[phone after](classic-390-light.png). Both pairs use the same Road to December booking.
The before captures come from [the starting revision](https://github.com/jtsmith509/payoff/commit/6e066a5182bb532814c2b4f0d77e776cc3bef99f).
Every pixel outside the bill matched in both pairs.

| Viewport | Bill width | Painted page | Title on paint | All lettering on paint | Flat bill | All lettering on flat |
| --- | ---: | --- | ---: | ---: | --- | ---: |
| 320 × 568 | 268 | [Light](classic-320-light.png) · [Dark](classic-320-dark.png) | 6.93∶1 | 6.79∶1 | [Light](classic-320-light-flat.png) · [Dark](classic-320-dark-flat.png) | 9.24∶1 |
| 390 × 844 | 338 | [Light](classic-390-light.png) · [Dark](classic-390-dark.png) | 6.88∶1 | 6.79∶1 | [Light](classic-390-light-flat.png) · [Dark](classic-390-dark-flat.png) | 8.45∶1 |
| 430 × 932 | 378 | [Light](classic-430-light.png) · [Dark](classic-430-dark.png) | 6.79∶1 | 6.73∶1 | [Light](classic-430-light-flat.png) · [Dark](classic-430-dark-flat.png) | 8.46∶1 |
| 768 × 1024 | 716 | [Light](classic-768-light.png) · [Dark](classic-768-dark.png) | 6.50∶1 | 6.36∶1 | [Light](classic-768-light-flat.png) · [Dark](classic-768-dark-flat.png) | 8.51∶1 |
| 1440 × 960 | 1388 | [Light](classic-1440-light.png) · [Dark](classic-1440-dark.png) | 5.63∶1 | 5.63∶1 | [Light](classic-1440-light-flat.png) · [Dark](classic-1440-dark-flat.png) | 7.29∶1 |

The lowest contrast on paint came from a light patch under **LAMPLIGHT CLASSIC**,
`#90413F` at viewport pixel (396, 604). The flat minimum was over a halftone dot, `#673D43` at
(128, 466). [Measurements](classic-contrast.json) give both masks’ pixel counts (`n`), minima,
ground colours and viewport coordinates for each capture.

Two extra fixtures use the desktop light page and the same painted SVG renderer. The
[custom imprint and long billing](classic-custom.png) reached 5.39∶1 on the first opponent over
`#934442` at (1042, 547). The [unbooked bill](classic-unbooked.png) reached 5.55∶1 on the
announcement over `#914240` at (1296, 570). Both cleared every rule.

## Repeating the measurement

1. Build the beta page with Node 22.23.5 and pnpm 10.28.0. Serve `dist/site` with the browser
   harness. These captures used Playwright 1.63.0 and Linux Chromium 156.0.8078.79 at 100%,
   device scale 1, reduced motion and touch at phone widths. Select the scheme before loading
   each fresh profile. Mark the guide complete and turn off the match show.
2. Start Road to December with defaults, accept the opening prices and Stan’s call, run the card
   and continue. Delegate to the last stop before the Classic. Open the Dec. 15–20 card with
   The Weasel and “Steady” Sam Calder. Wait for the fonts and images. Scroll 206 px at 320 to
   clear the dock. Leave the other pages at the top.
3. Capture the live bill. For the fallback, render the same booking with `classicPosterSvg` and
   `setSceneSource(null)` and replace just the SVG in place. Keep the fractional origin and the
   viewport fixed. Take the fallback crop only after measuring the full viewport.
4. Render once with all text hidden to recover the ground. Compare black and white renders of
   all text, keeping every pixel that differs in any channel, including edges. Repeat with only
   the event title changing. Replace the entire SVG on each pass and disable partial rasterisation
   (`--disable-partial-raster`) to avoid repaint differences at the edges of the drawn skyline.
5. At each covered pixel compare solid `#F1E6CF` with the ground using WCAG relative luminance.
   Compare the ground with a second copy with gold strokes hidden to detect rule contact.
   Restoring the ink and rules reproduced every bill pixel in all 20 renders.

On the three phone widths a centred 44 × 44 area hit **View Show Bill** throughout. Enter opened
the file and Escape returned focus to the link. At 320, doubling HTML text sizes kept the page
within the viewport. The SVG still scales with its column. The tall result and calendar tile retain
their previous colours and layout.
