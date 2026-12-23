# The wrist, the belt and the wave-off

Version 305 · I438 · BACKLOG 110

![Three new finishes above four earlier views](held-480.webp)

Read across the first three rows from the moment to the result. The decision has a heavy winner and a light opponent, the championship a light winner and a heavy opponent, and the wave-off two heavyweights. The last two rows show the [second batch](../batch-2/README.md) and the [first batch](../batch/README.md) with their original casts. Each loop starts all ten views together. The game plays the two beats one after the other.

| Width of each picture | Held | In motion | Six heads, held | Six heads, in motion |
|---|---|---|---|---|
| 200 px | [Compare](held-200.webp) | [Loop](motion-200.webp) | [Necks](neck-200.webp) | [Loop](neck-loop-200.webp) |
| 480 px | [Compare](held-480.webp) | [Loop](motion-480.webp) | [Necks](neck-480.webp) | [Loop](neck-loop-480.webp) |
| 720 px | [Compare](held-720.webp) | [Loop](motion-720.webp) | [Necks](neck-720.webp) | [Loop](neck-loop-720.webp) |

[All eighteen drawings](drawings.webp) · [All four combinations at 200 px](pairs.webp) · [Packing the layers](../../../packages/web/art/poses/README.md)

| View | First | Second | Third | Cuts in ms |
|---|---|---|---|---|
| Decision | Both catch their breath | Signal for the bell | Reach for the wrist | 350, 580 |
| Result | Take the wrist | Lift | Hold it up | 250, 525 |
| Belt | Take the belt | Turn the plate to the crowd | Draw it to the chest | 300, 530 |
| Result | Show the plate | Raise it | Hold it overhead | 250, 525 |
| Called off | Step between the two | Open palms | Both step back | 350, 580 |
| Result | Cross the arms | Both lower their hands | No decision | 250, 525 |

The moment holds the second drawing and the result holds the third. Only the champion has the strap in hand. The other wrestler rests on a knee after the decision or title change. On a wave-off the first billed wrestler is on the left. Neither man celebrates.

## Checking the join

The raised wrist came first. Read the six heavy pairs across, then down. On the left are `lefty-logan`, `m-light-30s-03`, `m-heavy-u30-07`, `otto-rourke`, `flash-radford` and `m-heavy-any-mask-04`. On the right the order starts three places later. These include the darkest swatch and the widest solid rows of the light and heavy strips. The test deliberately puts light heads on heavy bodies too.

On the first pass the long nape stuck out on the kneeling side as the head dipped. On the second pass the shoulder carries the colour right up under the ear. The end of the nape fades out over it and the angle of the dip is smaller. The front of the jaw and the mask stay in the head drawing. Check the three positions and the final still at each width. The earlier paintings retain their longer nape.

In the four-combination sheet the rows run heavy/light, light/heavy, heavy/heavy and light/light. The second row has masks on both sides and the fourth has a third mask on the right. These are game canvases from `?sheet`, using the two inward views of the head, the game's swatches and the downloaded files.

## Counting the same twenty careers

Each of the 1,920 rows of [careers.csv](../batch-2/careers.csv) supplied the kind, both keys and both builds in order. Running the named casts alone reproduced both I415 flags on every row. With the same inputs and the ink strips available, count a finish once if either beat has a complete drawing. Assume the files arrive in time. A player can still skip a beat.

| Finish | Featured | Before | After | Still on painted bodies |
|---|---:|---:|---:|---:|
| Decision | 1,002 | 10 | 931 | 71 |
| Championship | 588 | 5 | 566 | 22 |
| Called off | 330 | 3 | 307 | 23 |
| Total | 1,920 | 18 (0.94%) | 1,804 (93.96%) | 116 |

Both beats now have a drawing on all 1,804 of those finishes, up from eight. Three named wave-offs already had a giant. All 116 left involve a giant. No women's division bout appears in this sample, so it gives no estimate of that audience. A giant on either side of the decision would add the most here.

## Download cost

There are 30 new files, 1,559,816 bytes in all. A new pairing reuses each half of a drawing independently. Take the first ten distinct combinations of finish and ordered builds in the file that use the new bodies for both views. HH, HL, LH and LL give the two builds in order.

| In order of first appearance | Bytes with no files cached |
|---|---:|
| Decision HH | 298,062 |
| Belt HH | 328,178 |
| Called off HH | 305,680 |
| Belt LH | 320,808 |
| Belt HL | 321,502 |
| Decision LH | 289,230 |
| Decision HL | 291,386 |
| Belt LL | 314,132 |
| Called off HL | 294,840 |
| Decision LL | 282,554 |

On one visit those ten need 28 distinct files, **1,458,226 additional bytes**. Fetching every file afresh for each finish would take 3,046,372 bytes. These are WebP payloads only. Rooms, heads, cage and the fallback paintings were already available. Different names with the same build cost no further body files.
