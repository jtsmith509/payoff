# Inked heads · the count of two

Read each row from left to right. The current portrait cut-outs come first, then the inked heads, then the bodies alone. Each picture holds on the same frame.

![The pin at 200 px per picture. The raised fist stays in front of the lower face.](nearfall-200.png)
![The comeback at 200 px per picture, with the same two drawings.](comeback-200.png)

| Width per picture | Nearfall | Comeback |
| --- | --- | --- |
| 200 px | [Pin](nearfall-200.png) | [Comeback](comeback-200.png) |
| 480 px | [Pin](nearfall-480.png) | [Comeback](comeback-480.png) |
| 720 px | [Pin](nearfall-720.png) | [Comeback](comeback-720.png) |

![The referee and both wrestlers at the same scale, cropped from the 1920 × 1152 pin.](faces.png)

The [revised slam at adf1778](https://github.com/jtsmith509/payoff/tree/adf177849cdd7a1fe53386b69bfff764e05f6817/design/finish-poses/style-check-ink-2) and the pin referee set the palette. Muted ochre planes meet a navy shadow under the jaw. Coarse dots break up the temples and neck against the paper grain. Matte cream picks out the bald crown and the wave of dark hair against the crowd.

[Abe Slade](heads/abe-slade.webp) takes A, heavy, and [Flash Radford](heads/flash-radford.webp) takes B, light, in both studies. Each layer includes the neck and shoulder. Both faces turn inward within 35° of the camera. Neither is mirrored.

The sheets use the game's full house, layer order, skin and trunks tints, light and shade. The ink column alone refits the chin and crown so the jaw meets the shoulder and Radford can look past the fist. The original arm still crosses the face. These anchors are for review only. The game and finishes are unchanged.

| Chin → crown in pixels | A | B |
| --- | --- | --- |
| Source layer | (500, 750) → (500, 20) | (399, 690) → (399, 7) |
| Nearfall at 720 px | (370, 216) → (370, 129) | (504, 310) → (504, 237) |
| Comeback at 720 px | (357, 200) → (326, 131) | (542, 147) → (542, 69) |

## Angles in the flashes

The [manifest](../../../packages/web/art/flashes/manifest.json) has 12 distinct `rotate` values across six wide frames. Positive angles turn clockwise. The [renderer](../../../packages/web/src/finish-draw.ts) also aligns the chin and crown. These are in-plane rotations, separate from the direction a face looks. The seven inserts have no head placements.

| Flash | A | B |
| --- | --- | --- |
| Strike | 9° light and lean, 10° heavy and strong, 11° giant | 26° |
| Lockup | 13° | −14° |
| Hold | 8° | −5° |
| Nearfall | 16° | 13° light, heavy and giant, 10° lean and strong |
| Comeback | 9° | 30° |
| Cheat | 14° | 7° |
