# Four finishes in ink

Version 269 · I402 · BACKLOG 110

![The throw, the knee across the chest, the signal for the bell and the winner's raised wrist](held-480.png)

Each panel uses the game's 720 × 432 canvas, its downloaded WebP strips and its kit colours. The loops start the four views together so the different cuts can be compared. Each view lasts 1.6 seconds. In the game the submission result follows the deciding hold.

| Width per picture | Held | In motion |
| --- | --- | --- |
| 200 px | [Stills](held-200.png) | [Loop](motion-200.webp) |
| 480 px | [Stills](held-480.png) | [Loop](motion-480.webp) |
| 720 px | [Stills](held-720.png) | [Loop](motion-720.webp) |

[All twelve drawings](drawings.png) · [Thin house and cage](thin-and-cage.png) · [Full-size faces and the pin referee](faces.png) · [Cast and layers](../../../packages/web/art/poses/README.md)

## Reading the cuts

| View | Opening | Second drawing | Third drawing | Held | Five strips in bytes |
| --- | --- | --- | --- | --- | ---: |
| `slam-1` | Lift | Throw at 350 ms | Landing at 580 ms | Throw | 183,714 |
| `knee-1` | Rise | Knee at 450 ms | Cover at 680 ms | Knee | 182,010 |
| `decisive-1` | Look down | Signal at 350 ms | Salute at 580 ms | Signal | 179,638 |
| `tap-2` | Take the wrist | Lift at 250 ms | Decision at 525 ms | Decision | 170,370 |

The two rooms add 79,900 bytes between them. Each row counts the body, both head layers and both clothing strips. The build ships 795,632 new bytes in all. These review sheets and the full-size layers stay out of the build.

The [approved slam](../style-check-ink-2/README.md) keeps its three masks, crop and single thigh grip. Compare the forehead and shoulder with the referee. The lit planes are flat, with dots and paper texture in the shadows and on the mat. The face sheet shows the masters at one pixel per pixel.

The submission is staged for comparison. Current games give Slade no deciding submission. The working hold ends with Radford reaching. Only a report recording the deciding submission can lead to the tap and this result.

## Reviewing a frame

Open the local game with `?sheet`. The review function `window.__finishSheet.render(input, view, elapsed)` takes a finish input and one of `moment`, `result` or `hold`. Omit elapsed milliseconds for the held drawing. Motion off also holds the drawing. The normal game keeps its existing results and skip behaviour.
