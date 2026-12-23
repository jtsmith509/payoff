# The giant in the ring

Version 322 · I455 · BACKLOG 110

![Five pairs, in the decision, the wave-off and the championship](pairs.webp)

Read each row as three pairs of pictures, the moment and result of each finish. From the top the casts are giant and heavy, heavy and giant, giant and light, light and giant, and two giants. Each picture here is 200 px across. The referee reaches for a wrist in the decision, crosses both arms on the wave-off and presents the champion with an open hand. Only the champion has the belt.

[The decision beside the heavyweight at 720 px](decision-review.webp) · [Eighteen drawings at 720 px](drawings.webp) · [Masters and prompts](prompts.md) · [Packing](../../../packages/web/art/poses/README.md)

## Room in the ring

I compared the two rows of the decision before drawing the other finishes. The top pair has the giant. The bottom pair has the heavyweight, with the same light opponent. Look at the folds at the shoulder, the plain areas above the knees and the lit knuckles against the referee’s hand. The official’s eyes must stay clear of the arm. Both wrestlers have to meet the same grip.

The giant has long legs and an open stance. On the wave-off both wrestlers can stand upright. A shorter opponent and the matching head then draw at 86% of their usual size about the same floor line. This leaves about a head and a half between the crowns at full height. Two giants keep their full height. In the other finishes the wrestler on one knee leans forward, leaving room behind the heel for the back boot. The two kneeling strips serve the decision and the championship alike.

Read across the [drawings](drawings.webp) for each beat, then down for decision, wave-off and belt. Each moment holds the middle drawing. The result holds the third. The cuts stay at the same times as [the earlier figures](../bodies/README.md).

## Six heads on both sides

[200 px](heads-200.webp) · [480 px](heads-480.webp) · [720 px](heads-720.webp)

The decision sheets use `m-giant-any-01` through `04`, then `m-giant-any-mask-01` and `02` on the left. The order on the right starts three places later. The game’s review canvas supplies the actual head strips, trunk colours, skin and poses. I also looked at both joins through all three drawings of both views of each finish, including the dip of the chin on one knee. The highest crown anchor clears the top by 13 source pixels.

## The same twenty careers

For each line of [the original count](../batch-2/careers.csv), pass the finish, the ordered pair of heads and their builds to `planFinish`. With no reusable heads, the moment and result reproduce both named-cast flags on all 1,920 rows. Supply `flashes.heads` and count the rows with a drawing in both views. Three wave-offs involving a giant already had their own drawings. The other 116 giant appearances account for the whole increase.

| Featured finish | Before I455 | Added | Both views now |
|---|---:|---:|---:|
| Decision | 931 | 71 | 1,002 |
| Called off | 307 | 23 | 330 |
| Championship | 566 | 22 | 588 |
| Total | 1,804 | 116 | 1,920 |

This describes coverage when the files arrive in time. It says nothing about other divisions absent from these careers. A late or missing file keeps the complete earlier painting available for that beat.

The ten additional WebP files weigh 871,614 bytes in all. Each build directory contains identical copies. The five lossless sheets and these comparisons stay out of the game. The page built on `7bcb2a23` is 2,897,195 bytes, up 1,653.
