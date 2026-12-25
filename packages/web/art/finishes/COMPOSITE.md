# How the approved PAYOFF finish sheets were composited

The five JPEGs use **three head-colouring formulas**. Choose the formula by sheet. Even the same
two women have different colours in the style frames and the women's sheet.

| Reference | Mode in [composite.cpp](composite.cpp) | Input revision | Crowd reaction |
| --- | --- | --- | --- |
| [style-frames-3.jpg](sheets/style-frames-3.jpg) | `Early`, `sheet3.cpp` | `fd5409d` | On |
| [men.jpg](sheets/men.jpg) | `Early`, `sheet4.cpp` | `12eb838` | On |
| [men-2.jpg](sheets/men-2.jpg) | `Early`, `b2sheet.cpp` | `c190b7f` | On |
| [women.jpg](sheets/women.jpg) | `Women`, `sheet.cpp` | `71f73d7` | On |
| [heads-set.jpg](sheets/heads-set.jpg) | `Set`, `sheets5.cpp` | `9db92de` | On for `tap-1`, off for `belt-2` |

**For the current men's layers use `men-2.jpg` for `slam-1` and both belt paintings.**
Batch 2b replaced the slam figures and referee, changed the slam order and placements, and
replaced both giant belt winners. The original `men.jpg` still contains those earlier assets.
The other four references can be reproduced from the Batch 5 tree.

The companion file consolidates the five original C++ programs and their image helpers.
It reads the manifest in place of the early placement text files, which carry the same
coordinates. It omits working previews and coverage diagnostics. I regenerated all five
JPEGs from the WebPs and compared them byte for byte with the committed sheets.

## Stack and tint

I decoded the WebPs with `WebPDecodeRGBA` and composited at **1920 × 1152**. RGB arithmetic
uses the stored sRGB byte values, with no conversion to linear light. In the formulas below,
`sat(x)` clamps to [0, 1], `byte(x)` rounds to nearest (half up for positive values) and
clamps to [0, 255], and `mix(a,b,t) = a*(1-t) + b*t` per channel.

1. Resolve any `same` alias, then start with the opaque full-house `base`. When enabled, draw `react` immediately above
   it using its own alpha at full strength. The stills never use the timed `hit` fade.
2. Traverse `order` from back to front.
   At `ref`, draw the referee's ink once, in full colour.
3. For either wrestler, draw `ink`, `skin`, `trunks`, **head**, `over`, `overSkin`,
   `overTrunks`, skipping absent layers. Finish the entire figure before starting the next.
   Use its own colours for the body. The `tone` on a cover selects the owner of its skin
   and clothing, independently of the head underneath. The actual covers here are all
   `b`'s own ink and skin. The early programs hard-coded those two passes for `b` except
   in `called_off`. No approved build in these sheets has an `overTrunks` file.
4. Draw the near `ropes` last. None of these five sheets uses the thin house or a cage.

| Painting | Back to front |
| --- | --- |
| `tap-1`, `decisive-1`, original `slam-1` in `men.jpg` | ref → a → b |
| `knee-1`, repainted `slam-1` | ref → b → a |
| `tap-2`, `stoppage-1` | a → b → ref |
| `belt-1`, `belt-2`, `called_off-1`, `called_off-2`, `knee-2`, `stoppage-2` | b → a → ref |

`slam-2` and `decisive-2` both use `knee-2`. On `women.jpg` the completed `knee-2`
row was copied into both slots.

### Cleaning the cut (Version 378, I512)

The scripts clean every body before they shrink it (`art/body-layers.ts`), so the masters stay as approved.
A light patch of the painting's own flesh left in the ink joins the skin, see-through shine becomes a solid
lighter grey, and specks of trunks go back to the skin or the outline. Where the rule can't tell a strap or a
belt from a stray, the build says so in the manifest: `named.cloth` keeps a patch, `named.stray` removes one and
`named.flesh` gives one to the skin. A build may also carry `bend`, which moves an arm drawn on top of another's,
and `front`, the part that lies over both bodies. Look at the result on the lightest and the darkest skin.

### Grey layers

**Skin is measured, not multiplied (Version 360, I493).** The game's skin layers treat a grey of
208, the main flat of every body, as the full skin colour. Darker greys shade it and lighter ones
lean toward the paper. An inked head carries a `tone`, the main colour its own skin was painted in,
and is moved from that tone to the wrestler's. Its hair, mask and lines keep their colours, and its
ring shade is 0.22 where a painted head's is 0.65. The rules below still hold for trunks, clothing
and painted heads.

**White gives the full chosen colour.** For each decoded channel `s` and tint channel `c`
use `s*c/255`. Mid-grey gives approximately half the colour. Use `c=255` for full-colour
ink. There is no gamma, contrast, levels or other adjustment to the greys. The multiply
colours the source only. Composite that source over the destination with normal alpha.

The grouping and rounding make a difference at antialiased edges.

- **Early** draws directly on opaque RGB. With `a = sourceAlpha/255` and destination
  channel `d`, write `byte(d*(1-a) + a*c*s/255)`. Round once per layer.
- **Women and Set** first round `p = byte(s*c/255)`. Use straight RGBA source-over.
  In byte units let `x = sourceAlpha`, `y = destAlpha*(1-x/255)`, `z = x+y`.
  Write `byte((p*x + d*y)/z)` and alpha `byte(z)`. Skip transparent sources and copy
  opaque sources or sources over an empty destination directly.
- **Women** draws on the base but first combines each cover on its own transparent
  surface, then draws that surface over the head. **Set** builds all figures, covers
  and near ropes on one transparent surface, then puts that group over the house and
  optional reaction. See `Image::layer`, `Pixel::put` and `Assets::render`.

## Head placement

`A=(ax,ay)` and `C` are the cutout's chin and crown in its own pixels. `B=(bx,by)` and
`D` are the target build's chin and crown in master pixels. The chin is the pivot for
both scale and rotation. Positive `rotate` is clockwise in degrees with screen y down.

```text
k = length(D - B) / length(C - A)
theta = rotate * pi / 180
dx = i - bx
dy = j - by
u = ax + (dx*cos(theta) + dy*sin(theta)) / k
v = ay + (dy*cos(theta) - dx*sin(theta)) / k
```

For each integer master pixel `(i,j)` sample the cutout at `(u,v)`. There is no half-pixel
offset here. `length` is Euclidean. `women.jpg` used `ay - C.y` for its denominator,
identical for its two vertically aligned anchor pairs. The crown supplies length only.
Use the given angle directly, even if the rounded target crown suggests a slightly
different angle. There is no mirroring or additional rotation to align the two vectors.

A check for `tap-1` with Slade in `a/giant` is `A=(158,372)`, `C=(158,6)`,
`B=(865,241)`, `D=(845,51)`. Scale is `hypot(20,190)/366 = 0.5219938026`
and rotation is `-6°`. Sampling at `B` must return the cutout chin.

Use bilinear interpolation of the four neighbours, treating out-of-bounds pixels as
transparent. Accumulate RGB weighted by both alpha and bilinear weight, then divide by
the accumulated alpha. Skip zero alpha. Early retains fractional RGB and alpha through
colouring and rounds `mix(destination, shadedRGB, alpha)` at the end. Women and Set
round the sampled straight RGB and alpha to bytes, then round shaded RGB before `put`.
`placeHead` retains the original loop bounds.

The cutout's own alpha carries the hair, collar and lower fade. No extra neck matte,
shoulder clip, hair layer or shadow is generated at compositing time. The painted cover
and any later figures supply the occlusion. All target lights are `"left"`. Early and
Women baked that direction into their equations. Set asserted it. No renderer flipped
the source or implemented a second light direction.

## Early — style frames and both men's sheets

### Body colours

These are the literal constants in `early`. They match the seeded swatches from
`portraitParts` in [art.ts](../../src/art.ts) and `trunksOf` in
[trunks.ts](../../src/trunks.ts) using the keys below. Skin comes from the first
weighted `SKIN` draw for `portrait:<key>`. Unmasked gear comes from the first
`gear:<key>` draw into `TRUNKS`. Condor uses the masked look's gold `mask` swatch.
The compositor used the saved constants directly. It never estimated skin from the
navy and cream dots.

| Head | Key | Build | Skin | Trunks or suit |
| --- | --- | --- | --- | --- |
| `flash-radford` | `C0016` | light | `#E9BD94` | `#6B4C35` |
| `ed-easton` | `C0005` | heavy | `#F3D5B9` | `#6B4C35` |
| `abe-slade` | `C0010` | giant | `#D9A274` | `#1F3A6B` |
| `midnight-condor` | `C0015`, masked | light | `#D9A274` | `#C9A227` |
| `w-strong-u30-01` | `w-strong-u30-01` | strong | `#A56B43` | `#1D1D24` |
| `w-lean-u30-01` | `w-lean-u30-01` | lean | `#E9BD94` | `#6B4C35` |

### Head colour and light

All coordinates in the lighting equations are **cutout pixels**, so the shading moves
with the head. Ink is `#142338`, stock is `#F3EBDD` and brass is `#C59A50`.
For a sampled source `(R,G,B)` and cutout width `w`, `earlyHead` computes

```text
t = sat((0.24*R + 0.66*G + 0.10*B - 29) / 200)
face = t < 0.7 ? mix(ink, skin, (t/0.7)^1.13)
               : mix(skin, stock, (t-0.7)/0.30)
z = sat((u/w - 0.12) / (0.98 - 0.12))
amount = shade * (0.24 + 0.76 * z*z*(3 - 2*z))
shadedRGB = mix(q, ink, 0.65 * amount)
```

Here `^` denotes exponentiation. The final mix is toward ink navy. It runs from
`0.156*shade` through the left 12% of the cutout to `0.65*shade` from 98% onward,
with cubic smoothstep between those points and no vertical component.

Normally `q = face`. Apply these exceptions **before** that final mix.

- **Midnight Condor** starts with the original sample to preserve the mask. For
  `v > 365 && abs(u-ax) < 83 && B+32 > R` use `mix(source,face,0.92)` on the
  exposed lower face. The same navy shading then applies to face and mask.
- **Lean woman's blonde roll** uses the exact source-space polyline in `hairline`.
  For `v < hairline(u)` except where `u < 254 && v > 235`, set `q` to
  `mix(ink,brass,(2*t)^0.74)` below `t=0.5` and `mix(brass,stock,2*(t-0.5))`
  otherwise. The ponytail override runs last. Where `(u>301 && v<310) || (u>=256 && v>292)`
  use `mix(ink,mix(brass,stock,0.4),t^0.65)`. This changes colour only on the
  style sheet. The women's sheet uses the two-endpoint ramp below.

## Later sheets — women and head placement proofs

For these two scripts I set the proof colours by eye as fixed RGB constants. Skin and
clothing are separate from the face ramp. The values below are the actual body tints
and **effective** dark and light endpoints used for each face.

| Sheet | Head | Skin | Trunks or suit | Dark | Light |
| --- | --- | --- | --- | --- | --- |
| women | `w-strong-u30-01` | `#AD6F49` | `#213C64` | `#1C1F2A` | `#FDB789` |
| women | `w-lean-u30-01` | `#FFDAB0` | `#AD342F` | `#222730` | `#FFE9C4` |
| heads-set | `m-giant-any-02` | `#FFCB94` | `#9E3129` | `#322623` | `#FFD89C` |
| heads-set | `m-heavy-30s-01` | `#EBA873` | `#264268` | `#2F2726` | `#FFBE81` |
| heads-set | `m-heavy-any-mask-02` | `#FFCB94` | `#9E3129` | `#322623` | `#FFD89C` |
| heads-set | `weasel` | `#EBA873` | `#264268` | `#2F2726` | `#FFBE81` |
| heads-set | `m-heavy-37p-08` | `#FFCB94` | `#9E3129` | `#322623` | `#FFD89C` |
| heads-set | `steady-sam-calder` | `#EBA873` | `#264268` | `#2F2726` | `#FFBE81` |
| heads-set | `w-strong-30s-02` | `#E49D69` | `#253B5D` | `#302221` | `#FEC78E` |
| heads-set | `w-lean-30s-01` | `#FFDAAE` | `#A12F2B` | `#372A27` | `#FFDEA9` |

In `women.jpg` each woman kept her colours in either role. In `heads-set.jpg` the
three men's pairings reused the same winner and opponent palettes. The masked heavyweight
there wore the winner's red trunks. No mask pixel determined the trunks. The last pair
used its own colours. These assignments apply only to the eight heads in this proof.

### Head colour and light

`laterHead` uses two clamped linear ramps. The first runs horizontally from `ax-105`
to `ax+145`, the second vertically from `ay-90` to `ay+10`. Both are relative to the
source chin. Apply them to the sampled cutout and keep its alpha.

```text
t = (0.4*R + 0.5*G + 0.1*B) / 255
f = sat((t - 0.105) / 0.79)
illum = 1 - shade * (0.05 + 0.41*sat((u-ax)/250 + 0.42)
                          + 0.31*sat((v-ay+90)/100))
```

For **women** use `f` unchanged. For **heads-set** only, apply
`f = min(1, f + warmth*4*f*(1-f))`. Warmth was `0.105` for all eight heads.
The code also has unused branches for skin red below 200 (`0.045`) and Easton
(`0.11`). The Set script starts with the raw endpoints in `proofPair` and adds
`(17,3,-9)` to dark and `(0,-9,-19)` to light for this cast. Those offsets are
already included in the table.

For each channel write `byte(dark + (light-dark)*f*illum)`. This attenuates distance
from the dark endpoint. The exception in **heads-set** is any pixel with
`R > B+22 && R > G+22`. Preserve its colour with `byte(sourceChannel * illum)`
instead. This test runs on every sampled head and keeps the red in the star mask.
Neither later sheet uses the Early navy smoothstep.

## Layout and export

There was **no final halftone, grain, misregistration, colour grade, vignette or other
paint pass**. The texture is already in the masters. I reduced the completed full-size
frames directly to each review size, then encoded each complete sheet once.

- The style frames start with the two belt poses of Condor over Easton. Their eight
  `tap-1` pairings are listed in order in `renderSheet`. Men's columns are Radford
  over Slade, Slade over Easton, Easton over Radford. Women's columns are strong
  over lean, then lean over strong. The 14-row sheets sort IDs lexicographically.
  `men-2.jpg` is ordered `slam-1`, `belt-1`, `belt-2`.
- Early uses separable normalized Lanczos-3 in byte RGB, clamped at image edges.
  The pixel centre is `(i+0.5)*ratio-0.5`. Keep double precision between passes.
  The later sheets average an evenly spaced `n × n` grid of bilinear byte samples
  per output pixel, `n = min(10, ceil(1920/outputWidth))`. That gives 4 × 4 at
  480 × 288 and 10 × 10 at 200 × 120. See `taps`, `lanczos` and `blit`.
- `heads-set.jpg` shows `tap-1` on the left and `belt-2` on the right, both
  480 × 288. Each consecutive pair in the Set portion of the table is one row,
  `a` first. The labels are Cairo Helvetica Neue Bold, size 16, in stock.
- All JPEGs are quality 85. Early explicitly uses 4:4:4 and optimized Huffman coding.
  Women and Set use libjpeg-turbo defaults (4:2:0, standard tables).

## Reproduce and check

The reference run used Apple Clang 21, libwebp 1.6.0, libjpeg-turbo 3.2.1,
json-c 0.19 and Cairo 1.18.6 on macOS. Different font backends can change the
Set labels. Codec versions and floating-point code generation can affect byte equality.

Run from the repository root on `finishes-art` with the above Homebrew libraries
installed. The second input is a scratch extraction of the original men's assets.
The executable requires a new output directory and never writes into either input.

```sh
set -eu
art=packages/web/art/finishes
tmp=$(mktemp -d)
prefix=$(brew --prefix)
jpeg=$(brew --prefix jpeg-turbo)
git archive 12eb83824481c362ddb30964f0ce122bb00a38f3 "$art" | tar -xf - -C "$tmp"
clang++ -std=c++20 -O3 -I"$prefix/include" -I"$jpeg/include" \
  -L"$prefix/lib" -L"$jpeg/lib" "$art/composite.cpp" \
  -o "$tmp/composite" -lwebp -ljpeg -lcairo -ljson-c
"$tmp/composite" "$art" "$tmp/$art" "$tmp/proofs"
for proof in "$tmp"/proofs/*.jpg
do
  cmp "$proof" "$art/sheets/$(basename "$proof")"
  echo "Matched $(basename "$proof")"
done
```
