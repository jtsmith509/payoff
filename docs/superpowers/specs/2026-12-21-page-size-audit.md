# Payoff page size audit

**21 December 2026 · Updated for Version 261 · No game or save changes**

The **hosted beta has 705,090 bytes free** under the interim 4.5 MiB limit. The downloadable page has 706,859.
Version 260 already moved all 200 portrait files out of the HTML. That removed **2,280,178 bytes** from the
portrait index without changing the WebPs. The [platform plan](../../PLATFORM-PLAN.md) now calls for moving
the scenes except the two titles.

Keeping today's art, that next move would save **about 1,134,821 bytes** and bring the beta to **2,878,681 bytes**.
That leaves **267,047 bytes** under the proposed 3 MiB cap for the loader and other additions. If more room is
needed, the finish and flash indexes could save another 92,765 bytes losslessly. I would leave the image settings
alone pending [review of the crops](#playing-size-proofs).

## What fits today

I built [Version 261 on main](https://github.com/jtsmith509/payoff/tree/6e60942dc437836b6af5d6e42d103e1fb684845b)
with Node 22.23.5, pnpm 10.28.0 and the frozen lockfile. [build.ts](../../../packages/web/build.ts) checks the
UTF-8 byte length of **both** documents against [PAGE_BUDGET](../../../packages/web/art/pack.ts).
The hosted wrapper changes with site mode. The downloadable page is the same size in both builds.

| Version 261 output | UTF-8 bytes | Free of 4,718,592 | Projected after scene move | Free of 3,145,728 before new code |
|---|---:|---:|---:|---:|
| Beta · `dist/site/index.html` | 4,013,502 | 705,090 | 2,878,681 | 267,047 |
| Demo · `dist/site/index.html` | 4,013,492 | 705,100 | 2,878,671 | 267,057 |
| Download · `dist/payoff.html` | 4,011,733 | 706,859 | 2,876,912 | 268,816 |

The scene block still uses **1,309,603 of 1,310,720** bytes including metadata. Only 1,117 remain there.
The build separately checks a single portrait folder at **1,711,452 of 3,670,016** bytes. HTTP compression
does not change any of these checks.

### Page inventory

Run from the repository root. Use `PAYOFF_SITE_MODE=demo pnpm build:web` for the demo.

```sh
pnpm build:web
node packages/web/scripts/size-report.mjs
```

The [script](../../../packages/web/scripts/size-report.mjs) measures `packages/web/dist/payoff.html` and
reports the hosted file size too when `dist/site/index.html` is present. Pass `--budget 3145728` to compare
with the proposed cap or `--budget 6291456` when examining an old build. The default is 4,718,592 bytes.
The script uses Node built-ins and needs no game source or network access.

| Largest first on Version 261 | Page bytes | Share | Version 257 review bytes | Share |
|---|---:|---:|---:|---:|
| JavaScript | 1,855,613 | 46.25% | 1,849,641 | 29.43% |
| 20 scene bases, 4 variants and 16 layers | 1,305,852 | 32.55% | 1,305,852 | 20.78% |
| 19 font files, 10 families | 425,757 | 10.61% | 425,757 | 6.77% |
| CSS | 271,758 | 6.77% | 270,851 | 4.31% |
| Four JSON blocks after image URLs | 141,013 | 3.52% | 134,367 | 2.14% |
| Font, Preact and fflate licences | 11,238 | 0.28% | 11,238 | 0.18% |
| HTML | 502 | 0.01% | 479 | 0.01% |
| Portrait image URLs | 0 | 0.00% | 2,286,824 | 36.39% |
| Embedded sound | 0 | 0.00% | 0 | 0.00% |
| **Total** | **4,011,733** | **100%** | **6,285,009** | **100%** |

Page bytes include the entire data URL, including its MIME prefix, base64 expansion and padding. File bytes
give the decoded file length for comparison. Count only the page column toward the limit. CSS includes font
declarations. JSON keeps keys, quotes, external filenames and other metadata. HTML includes block tags and
separators. Percentages round independently.

<details>
<summary>Version 261 · All 73 rows from payoff.html, largest first</summary>

| Kind | Item | Format | Pixels | File bytes | Page bytes | Share |
|---|---|---|---:|---:|---:|---:|
| JavaScript | Main screen logic and closing wrapper | — | — | — | 767,750 | 19.138% |
| JavaScript | Engine | — | — | — | 579,152 | 14.436% |
| JavaScript | Portraits, media, UI helpers and libraries | — | — | — | 383,987 | 9.572% |
| CSS | Styles including font declarations | — | — | — | 271,758 | 6.774% |
| Scene | tv-parlor/base | WebP | 1440×864 | 163,196 | 217,619 | 5.425% |
| Scene | title-tall/base | WebP | 1360×1020 | 77,288 | 103,075 | 2.569% |
| Scene | harbor-venue/variants/snow | WebP | 1200×270 | 60,884 | 81,203 | 2.024% |
| JSON | finish-data | — | — | — | 79,729 | 1.987% |
| JavaScript | Scenes, art and cast biographies | — | — | — | 79,703 | 1.987% |
| Scene | classic-sheet/base | WebP | 768×768 | 55,750 | 74,359 | 1.854% |
| Scene | title/base | WebP | 1360×360 | 50,126 | 66,859 | 1.667% |
| Scene | harbor-venue/base | WebP | 1200×270 | 48,886 | 65,207 | 1.625% |
| Scene | arena-inside/base | WebP | 600×270 | 44,240 | 59,011 | 1.471% |
| Scene | small-hall/variants/snow | WebP | 1200×270 | 43,422 | 57,919 | 1.444% |
| Scene | small-hall/base | WebP | 1200×270 | 35,374 | 47,191 | 1.176% |
| JavaScript | Constants and validation | — | — | — | 38,663 | 0.964% |
| Scene | bld-millbrook-armory/base | WebP | 840×270 | 28,920 | 38,583 | 0.962% |
| Scene | card-stock/base | WebP | 768×768 | 28,666 | 38,247 | 0.953% |
| Font | Reenie Beanie 400 | WOFF2 | — | 28,512 | 38,039 | 0.948% |
| JSON | flash-data | — | — | — | 37,219 | 0.928% |
| Scene | bld-cedar-falls-legion/base | WebP | 840×270 | 27,764 | 37,043 | 0.923% |
| Scene | bld-fairview-arena/base | WebP | 840×270 | 27,726 | 36,991 | 0.922% |
| Scene | bld-lone-pine-grange/base | WebP | 840×270 | 27,270 | 36,383 | 0.907% |
| Scene | classic-skyline/base | WebP | 1800×312 | 26,892 | 35,879 | 0.894% |
| Scene | courier-ring/base | WebP | 720×420 | 24,432 | 32,599 | 0.813% |
| Font | Old Standard TT 700 | WOFF2 | — | 24,016 | 32,047 | 0.799% |
| Font | Old Standard TT 400 | WOFF2 | — | 23,676 | 31,591 | 0.787% |
| Scene | wall-bare/variants/belt | WebP | 300×402 | 21,990 | 29,343 | 0.731% |
| Font | Cutive Mono 400 | WOFF2 | — | 21,824 | 29,123 | 0.726% |
| Font | Courier Prime 700 | WOFF2 | — | 19,348 | 25,823 | 0.644% |
| Font | Mrs Saint Delafield 400 | WOFF2 | — | 18,812 | 25,107 | 0.626% |
| Font | Courier Prime 400 | WOFF2 | — | 18,640 | 24,879 | 0.620% |
| Scene | arena-inside/layers/ringlight | WebP | 600×270 | 16,012 | 21,375 | 0.533% |
| Font | IBM Plex Mono 600 | WOFF2 | — | 15,620 | 20,851 | 0.520% |
| Scene | arena-inside/layers/sro | WebP | 600×270 | 15,436 | 20,607 | 0.514% |
| Scene | clipping-apron/base | WebP | 600×330 | 15,390 | 20,543 | 0.512% |
| JSON | portrait-data | — | — | — | 20,314 | 0.506% |
| Font | IBM Plex Mono 400 | WOFF2 | — | 14,708 | 19,635 | 0.489% |
| Font | Public Sans 500 | WOFF2 | — | 14,656 | 19,567 | 0.488% |
| Font | Public Sans 400 | WOFF2 | — | 14,632 | 19,535 | 0.487% |
| Font | Public Sans 700 | WOFF2 | — | 14,600 | 19,491 | 0.486% |
| Font | Public Sans 600 | WOFF2 | — | 14,592 | 19,479 | 0.486% |
| Font | Big Shoulders Display 800 | WOFF2 | — | 14,556 | 19,431 | 0.484% |
| Font | Big Shoulders Display 700 | WOFF2 | — | 14,424 | 19,255 | 0.480% |
| Scene | road/variants/snow | WebP | 600×144 | 13,462 | 17,975 | 0.448% |
| Scene | wallpaper/base | WebP | 384×384 | 13,258 | 17,703 | 0.441% |
| Font | Oswald 500 | WOFF2 | — | 12,704 | 16,963 | 0.423% |
| Font | Oswald 700 | WOFF2 | — | 12,672 | 16,919 | 0.422% |
| Scene | marquee-close/base | WebP | 450×180 | 12,520 | 16,719 | 0.417% |
| Scene | arena-inside/layers/far | WebP | 600×270 | 12,062 | 16,107 | 0.401% |
| Scene | arena-inside/layers/ringside | WebP | 600×270 | 11,982 | 15,999 | 0.399% |
| Scene | arena-inside/layers/cheer | WebP | 600×270 | 11,040 | 14,743 | 0.367% |
| Scene | road/base | WebP | 600×144 | 10,686 | 14,271 | 0.356% |
| Font | Jost 800 | WOFF2 | — | 10,500 | 14,023 | 0.350% |
| Font | Jost 600 | WOFF2 | — | 10,480 | 13,999 | 0.349% |
| Scene | arena-inside/layers/side | WebP | 600×270 | 10,086 | 13,471 | 0.336% |
| Scene | wall-bare/base | WebP | 300×402 | 9,184 | 12,271 | 0.306% |
| Text | font-licences | — | — | — | 11,238 | 0.280% |
| Scene | harbor-venue/layers/bulbs | WebP | 1200×270 | 7,714 | 10,311 | 0.257% |
| Scene | champion-frame/base | WebP | 300×402 | 7,038 | 9,407 | 0.234% |
| JavaScript | Opening and coaching | — | — | — | 6,358 | 0.158% |
| Scene | champion-frame/layers/belt | WebP | 300×402 | 4,384 | 5,871 | 0.146% |
| JSON | scene-data | — | — | — | 3,751 | 0.094% |
| Scene | marquee-close/layers/ladder | WebP | 450×180 | 2,438 | 3,275 | 0.082% |
| Scene | harbor-venue/layers/walker-2 | WebP | 1200×270 | 2,358 | 3,167 | 0.079% |
| Scene | marquee-close/layers/arm | WebP | 450×180 | 2,140 | 2,879 | 0.072% |
| Scene | road/layers/car | WebP | 600×144 | 1,946 | 2,619 | 0.065% |
| Scene | arena-inside/layers/belt | WebP | 600×270 | 1,870 | 2,519 | 0.063% |
| Scene | harbor-venue/layers/walker-1 | WebP | 1200×270 | 1,866 | 2,511 | 0.063% |
| Scene | marquee-close/layers/crate | WebP | 450×180 | 1,696 | 2,287 | 0.057% |
| Scene | road/layers/beam | WebP | 600×144 | 1,266 | 1,711 | 0.043% |
| HTML | Shell, tags and separators | — | — | — | 502 | 0.013% |
| Sound | No embedded audio | — | — | — | 0 | 0.000% |

</details>

### Version 257 baseline

The original figure of **6,285,009 bytes** reproduces on the review branch. The release merge included an
additional 1,977 bytes in the engine region. For historical comparison I measured both. Each row below uses
the former 6 MiB limit. The build at the time checked the unwrapped page's UTF-16 length, 41 units below its
UTF-8 byte count, and added a separate wrapper for the hosted site.

| Historical build | Download bytes | Bytes free of 6,291,456 | Hosted beta bytes |
|---|---:|---:|---:|
| [First audit base · d8da9aa](https://github.com/jtsmith509/payoff/tree/d8da9aa5ddfb1ea5db043afaa0ebcc353d0fbb5a) | 6,272,107 | 19,349 | 6,273,899 |
| [Version 257 review · b3cbb91](https://github.com/jtsmith509/payoff/tree/b3cbb9189a9b60cf3981f2667c9f38b62adceab0) | 6,285,009 | 6,447 | 6,286,801 |
| [Version 257 shipped · d0d8bb5](https://github.com/jtsmith509/payoff/tree/d0d8bb511832fb4a5616917fefc22a23addbe1db) | 6,286,986 | 4,470 | 6,288,778 |

<details>
<summary>Original Version 257 review · 273 rows, including each of the 100 heads and 100 busts</summary>

| Kind | Item | Format | Pixels | File bytes | Page bytes | Share |
|---|---|---|---:|---:|---:|---:|
| JavaScript | Main screen logic and closing wrapper | — | — | — | 765,335 | 12.177% |
| JavaScript | Engine | — | — | — | 577,139 | 9.183% |
| JavaScript | Portraits, media, UI helpers and libraries | — | — | — | 382,814 | 6.091% |
| CSS | Styles including font declarations | — | — | — | 270,851 | 4.309% |
| Scene | tv-parlor/base | WebP | 1440×864 | 163,196 | 217,619 | 3.463% |
| Scene | title-tall/base | WebP | 1360×1020 | 77,288 | 103,075 | 1.640% |
| Scene | harbor-venue/variants/snow | WebP | 1200×270 | 60,884 | 81,203 | 1.292% |
| JSON | finish-data | — | — | — | 79,729 | 1.269% |
| JavaScript | Scenes, art and cast biographies | — | — | — | 79,332 | 1.262% |
| Scene | classic-sheet/base | WebP | 768×768 | 55,750 | 74,359 | 1.183% |
| Scene | title/base | WebP | 1360×360 | 50,126 | 66,859 | 1.064% |
| Scene | harbor-venue/base | WebP | 1200×270 | 48,886 | 65,207 | 1.038% |
| Scene | arena-inside/base | WebP | 600×270 | 44,240 | 59,011 | 0.939% |
| Scene | small-hall/variants/snow | WebP | 1200×270 | 43,422 | 57,919 | 0.922% |
| Scene | small-hall/base | WebP | 1200×270 | 35,374 | 47,191 | 0.751% |
| JavaScript | Constants and validation | — | — | — | 38,663 | 0.615% |
| Scene | bld-millbrook-armory/base | WebP | 840×270 | 28,920 | 38,583 | 0.614% |
| Scene | card-stock/base | WebP | 768×768 | 28,666 | 38,247 | 0.609% |
| Font | Reenie Beanie 400 | WOFF2 | — | 28,512 | 38,039 | 0.605% |
| JSON | flash-data | — | — | — | 37,219 | 0.592% |
| Scene | bld-cedar-falls-legion/base | WebP | 840×270 | 27,764 | 37,043 | 0.589% |
| Scene | bld-fairview-arena/base | WebP | 840×270 | 27,726 | 36,991 | 0.589% |
| Scene | bld-lone-pine-grange/base | WebP | 840×270 | 27,270 | 36,383 | 0.579% |
| Scene | classic-skyline/base | WebP | 1800×312 | 26,892 | 35,879 | 0.571% |
| Portrait | staff/booker-50p-01/bust | WebP | 300×400 | 26,380 | 35,199 | 0.560% |
| Scene | courier-ring/base | WebP | 720×420 | 24,432 | 32,599 | 0.519% |
| Portrait | named/stan-colter/bust | WebP | 300×400 | 24,370 | 32,519 | 0.517% |
| Font | Old Standard TT 700 | WOFF2 | — | 24,016 | 32,047 | 0.510% |
| Font | Old Standard TT 400 | WOFF2 | — | 23,676 | 31,591 | 0.503% |
| Portrait | pool/w-strong-u30-01/bust | WebP | 300×400 | 23,400 | 31,223 | 0.497% |
| Scene | wall-bare/variants/belt | WebP | 300×402 | 21,990 | 29,343 | 0.467% |
| Font | Cutive Mono 400 | WOFF2 | — | 21,824 | 29,123 | 0.463% |
| Portrait | staff/booker-35p-02/bust | WebP | 300×400 | 21,362 | 28,507 | 0.454% |
| Portrait | pool/w-lean-30s-02/bust | WebP | 300×400 | 20,542 | 27,415 | 0.436% |
| Portrait | pool/w-strong-30s-02/bust | WebP | 300×400 | 19,802 | 26,427 | 0.420% |
| Font | Courier Prime 700 | WOFF2 | — | 19,348 | 25,823 | 0.411% |
| Font | Mrs Saint Delafield 400 | WOFF2 | — | 18,812 | 25,107 | 0.399% |
| Portrait | staff/booker-35p-01/bust | WebP | 300×400 | 18,674 | 24,923 | 0.397% |
| Font | Courier Prime 400 | WOFF2 | — | 18,640 | 24,879 | 0.396% |
| Portrait | pool/w-strong-30s-01/bust | WebP | 300×400 | 18,068 | 24,115 | 0.384% |
| Portrait | named/flash-radford/bust | WebP | 300×400 | 17,870 | 23,851 | 0.379% |
| Portrait | pool/m-light-u30-04/bust | WebP | 300×400 | 17,668 | 23,583 | 0.375% |
| Portrait | named/vern-graves/bust | WebP | 300×400 | 17,364 | 23,175 | 0.369% |
| Portrait | named/sailor-pat-conley/bust | WebP | 300×400 | 17,126 | 22,859 | 0.364% |
| Portrait | pool/m-light-u30-07/bust | WebP | 300×400 | 16,906 | 22,567 | 0.359% |
| Portrait | staff/booker-50p-02/bust | WebP | 300×400 | 16,590 | 22,143 | 0.352% |
| Portrait | pool/m-light-37p-01/bust | WebP | 300×400 | 16,378 | 21,863 | 0.348% |
| Portrait | named/sunny-sam-hale/bust | WebP | 300×400 | 16,180 | 21,599 | 0.344% |
| Portrait | pool/m-light-37p-04/bust | WebP | 300×400 | 16,090 | 21,479 | 0.342% |
| Portrait | pool/w-lean-u30-02/bust | WebP | 300×400 | 16,064 | 21,443 | 0.341% |
| Scene | arena-inside/layers/ringlight | WebP | 600×270 | 16,012 | 21,375 | 0.340% |
| Portrait | named/red-gil-boyle/bust | WebP | 300×400 | 15,938 | 21,275 | 0.339% |
| Portrait | pool/w-strong-any-mask-01/bust | WebP | 300×400 | 15,850 | 21,159 | 0.337% |
| Font | IBM Plex Mono 600 | WOFF2 | — | 15,620 | 20,851 | 0.332% |
| Portrait | pool/m-light-30s-02/bust | WebP | 300×400 | 15,576 | 20,791 | 0.331% |
| Portrait | pool/m-heavy-37p-02/bust | WebP | 300×400 | 15,536 | 20,739 | 0.330% |
| Portrait | pool/w-lean-u30-01/bust | WebP | 300×400 | 15,520 | 20,719 | 0.330% |
| Portrait | pool/w-lean-30s-01/bust | WebP | 300×400 | 15,502 | 20,695 | 0.329% |
| Scene | arena-inside/layers/sro | WebP | 600×270 | 15,436 | 20,607 | 0.328% |
| Portrait | pool/w-strong-u30-02/bust | WebP | 300×400 | 15,414 | 20,575 | 0.327% |
| Scene | clipping-apron/base | WebP | 600×330 | 15,390 | 20,543 | 0.327% |
| Portrait | pool/m-light-30s-03/bust | WebP | 300×400 | 15,074 | 20,123 | 0.320% |
| Portrait | named/weasel/bust | WebP | 300×400 | 15,042 | 20,079 | 0.319% |
| Portrait | named/sid-tully/bust | WebP | 300×400 | 15,036 | 20,071 | 0.319% |
| Portrait | pool/m-light-30s-04/bust | WebP | 300×400 | 15,026 | 20,059 | 0.319% |
| Portrait | pool/m-heavy-37p-04/bust | WebP | 300×400 | 14,976 | 19,991 | 0.318% |
| Font | IBM Plex Mono 400 | WOFF2 | — | 14,708 | 19,635 | 0.312% |
| Portrait | pool/m-light-u30-01/bust | WebP | 300×400 | 14,692 | 19,615 | 0.312% |
| Font | Public Sans 500 | WOFF2 | — | 14,656 | 19,567 | 0.311% |
| Portrait | pool/m-light-30s-08/bust | WebP | 300×400 | 14,658 | 19,567 | 0.311% |
| Font | Public Sans 400 | WOFF2 | — | 14,632 | 19,535 | 0.311% |
| Font | Public Sans 700 | WOFF2 | — | 14,600 | 19,491 | 0.310% |
| Font | Public Sans 600 | WOFF2 | — | 14,592 | 19,479 | 0.310% |
| Font | Big Shoulders Display 800 | WOFF2 | — | 14,556 | 19,431 | 0.309% |
| Portrait | pool/m-light-30s-07/bust | WebP | 300×400 | 14,468 | 19,315 | 0.307% |
| Portrait | pool/m-heavy-30s-06/bust | WebP | 300×400 | 14,428 | 19,263 | 0.306% |
| Font | Big Shoulders Display 700 | WOFF2 | — | 14,424 | 19,255 | 0.306% |
| Portrait | pool/m-light-u30-08/bust | WebP | 300×400 | 14,370 | 19,183 | 0.305% |
| Portrait | pool/m-heavy-u30-07/bust | WebP | 300×400 | 14,304 | 19,095 | 0.304% |
| Portrait | named/rocky-oakes/bust | WebP | 300×400 | 14,270 | 19,051 | 0.303% |
| Portrait | pool/m-light-u30-03/bust | WebP | 300×400 | 14,136 | 18,871 | 0.300% |
| Portrait | pool/m-heavy-37p-05/bust | WebP | 300×400 | 13,944 | 18,615 | 0.296% |
| Portrait | pool/m-light-37p-06/bust | WebP | 300×400 | 13,830 | 18,463 | 0.294% |
| Portrait | pool/m-light-30s-05/bust | WebP | 300×400 | 13,714 | 18,311 | 0.291% |
| Portrait | pool/m-heavy-30s-10/bust | WebP | 300×400 | 13,668 | 18,247 | 0.290% |
| Scene | road/variants/snow | WebP | 600×144 | 13,462 | 17,975 | 0.286% |
| Portrait | pool/m-light-any-mask-04/bust | WebP | 300×400 | 13,464 | 17,975 | 0.286% |
| Portrait | pool/m-heavy-any-mask-04/bust | WebP | 300×400 | 13,390 | 17,879 | 0.284% |
| Portrait | named/midnight-condor/bust | WebP | 300×400 | 13,368 | 17,847 | 0.284% |
| Portrait | pool/w-lean-any-mask-01/bust | WebP | 300×400 | 13,352 | 17,827 | 0.284% |
| Portrait | pool/m-light-37p-03/bust | WebP | 300×400 | 13,304 | 17,763 | 0.283% |
| Portrait | pool/m-light-37p-02/bust | WebP | 300×400 | 13,276 | 17,727 | 0.282% |
| Portrait | pool/m-light-any-mask-02/bust | WebP | 300×400 | 13,264 | 17,711 | 0.282% |
| Scene | wallpaper/base | WebP | 384×384 | 13,258 | 17,703 | 0.282% |
| Portrait | pool/m-light-u30-06/bust | WebP | 300×400 | 13,136 | 17,539 | 0.279% |
| Portrait | named/otto-rourke/bust | WebP | 300×400 | 13,030 | 17,399 | 0.277% |
| Portrait | pool/m-giant-any-02/bust | WebP | 300×400 | 12,826 | 17,127 | 0.273% |
| Portrait | named/professor-kruger/bust | WebP | 300×400 | 12,802 | 17,095 | 0.272% |
| Portrait | pool/m-light-any-mask-03/bust | WebP | 300×400 | 12,770 | 17,051 | 0.271% |
| Portrait | pool/m-light-30s-01/bust | WebP | 300×400 | 12,752 | 17,027 | 0.271% |
| Font | Oswald 500 | WOFF2 | — | 12,704 | 16,963 | 0.270% |
| Font | Oswald 700 | WOFF2 | — | 12,672 | 16,919 | 0.269% |
| Portrait | pool/m-heavy-37p-07/bust | WebP | 300×400 | 12,546 | 16,751 | 0.267% |
| Scene | marquee-close/base | WebP | 450×180 | 12,520 | 16,719 | 0.266% |
| Portrait | named/ed-easton/bust | WebP | 300×400 | 12,502 | 16,695 | 0.266% |
| Portrait | pool/m-light-u30-05/bust | WebP | 300×400 | 12,354 | 16,495 | 0.262% |
| Portrait | pool/m-heavy-u30-11/bust | WebP | 300×400 | 12,348 | 16,487 | 0.262% |
| Portrait | named/cliff-calder/bust | WebP | 300×400 | 12,292 | 16,415 | 0.261% |
| Portrait | pool/m-heavy-30s-03/bust | WebP | 300×400 | 12,268 | 16,383 | 0.261% |
| Portrait | pool/m-light-37p-05/bust | WebP | 300×400 | 12,268 | 16,383 | 0.261% |
| Portrait | pool/m-light-any-mask-01/bust | WebP | 300×400 | 12,264 | 16,375 | 0.261% |
| Portrait | named/steady-sam-calder/bust | WebP | 300×400 | 12,180 | 16,263 | 0.259% |
| Portrait | pool/m-light-u30-02/bust | WebP | 300×400 | 12,170 | 16,251 | 0.259% |
| Portrait | pool/m-light-30s-06/bust | WebP | 300×400 | 12,082 | 16,135 | 0.257% |
| Scene | arena-inside/layers/far | WebP | 600×270 | 12,062 | 16,107 | 0.256% |
| Scene | arena-inside/layers/ringside | WebP | 600×270 | 11,982 | 15,999 | 0.255% |
| Portrait | pool/m-heavy-30s-12/bust | WebP | 300×400 | 11,956 | 15,967 | 0.254% |
| Portrait | pool/m-heavy-37p-06/bust | WebP | 300×400 | 11,902 | 15,895 | 0.253% |
| Portrait | pool/m-heavy-30s-07/bust | WebP | 300×400 | 11,862 | 15,839 | 0.252% |
| Portrait | pool/m-heavy-u30-05/bust | WebP | 300×400 | 11,818 | 15,783 | 0.251% |
| Portrait | pool/m-heavy-u30-04/bust | WebP | 300×400 | 11,700 | 15,623 | 0.249% |
| Portrait | named/abe-slade/bust | WebP | 300×400 | 11,572 | 15,455 | 0.246% |
| Portrait | pool/m-heavy-37p-08/bust | WebP | 300×400 | 11,446 | 15,287 | 0.243% |
| Portrait | pool/m-heavy-u30-08/bust | WebP | 300×400 | 11,234 | 15,003 | 0.239% |
| Portrait | pool/m-heavy-u30-09/bust | WebP | 300×400 | 11,096 | 14,819 | 0.236% |
| Portrait | pool/m-heavy-30s-02/bust | WebP | 300×400 | 11,074 | 14,791 | 0.235% |
| Portrait | pool/m-heavy-37p-01/bust | WebP | 300×400 | 11,058 | 14,767 | 0.235% |
| Scene | arena-inside/layers/cheer | WebP | 600×270 | 11,040 | 14,743 | 0.235% |
| Portrait | pool/m-heavy-u30-03/bust | WebP | 300×400 | 10,920 | 14,583 | 0.232% |
| Portrait | pool/m-giant-any-mask-02/bust | WebP | 300×400 | 10,754 | 14,363 | 0.229% |
| Scene | road/base | WebP | 600×144 | 10,686 | 14,271 | 0.227% |
| Portrait | pool/m-heavy-any-mask-03/bust | WebP | 300×400 | 10,664 | 14,243 | 0.227% |
| Font | Jost 800 | WOFF2 | — | 10,500 | 14,023 | 0.223% |
| Portrait | pool/m-heavy-30s-05/bust | WebP | 300×400 | 10,488 | 14,007 | 0.223% |
| Font | Jost 600 | WOFF2 | — | 10,480 | 13,999 | 0.223% |
| Portrait | pool/m-giant-any-03/bust | WebP | 300×400 | 10,448 | 13,955 | 0.222% |
| Portrait | named/lefty-logan/bust | WebP | 300×400 | 10,442 | 13,947 | 0.222% |
| Portrait | pool/m-heavy-any-mask-02/bust | WebP | 300×400 | 10,398 | 13,887 | 0.221% |
| Portrait | pool/m-heavy-37p-03/bust | WebP | 300×400 | 10,374 | 13,855 | 0.220% |
| Portrait | pool/m-heavy-30s-09/bust | WebP | 300×400 | 10,318 | 13,783 | 0.219% |
| JSON | portrait-data | — | — | — | 13,668 | 0.217% |
| Portrait | pool/m-giant-any-mask-01/bust | WebP | 300×400 | 10,106 | 13,499 | 0.215% |
| Scene | arena-inside/layers/side | WebP | 600×270 | 10,086 | 13,471 | 0.214% |
| Portrait | named/phantom-terror/bust | WebP | 300×400 | 10,062 | 13,439 | 0.214% |
| Portrait | pool/m-giant-any-01/bust | WebP | 300×400 | 9,950 | 13,291 | 0.211% |
| Portrait | pool/m-heavy-u30-10/bust | WebP | 300×400 | 9,910 | 13,239 | 0.211% |
| Portrait | pool/m-heavy-30s-11/bust | WebP | 300×400 | 9,900 | 13,223 | 0.210% |
| Portrait | pool/m-giant-any-04/bust | WebP | 300×400 | 9,770 | 13,051 | 0.208% |
| Portrait | pool/m-heavy-any-mask-01/bust | WebP | 300×400 | 9,696 | 12,951 | 0.206% |
| Portrait | pool/m-heavy-30s-01/bust | WebP | 300×400 | 9,650 | 12,891 | 0.205% |
| Portrait | pool/m-heavy-u30-12/bust | WebP | 300×400 | 9,510 | 12,703 | 0.202% |
| Portrait | pool/m-heavy-u30-06/bust | WebP | 300×400 | 9,280 | 12,399 | 0.197% |
| Portrait | pool/m-heavy-u30-01/bust | WebP | 300×400 | 9,266 | 12,379 | 0.197% |
| Scene | wall-bare/base | WebP | 300×402 | 9,184 | 12,271 | 0.195% |
| Portrait | pool/m-heavy-u30-02/bust | WebP | 300×400 | 9,070 | 12,119 | 0.193% |
| Portrait | pool/m-heavy-30s-08/bust | WebP | 300×400 | 8,982 | 11,999 | 0.191% |
| Portrait | pool/m-heavy-30s-04/bust | WebP | 300×400 | 8,524 | 11,391 | 0.181% |
| Text | font-licences | — | — | — | 11,238 | 0.179% |
| Scene | harbor-venue/layers/bulbs | WebP | 1200×270 | 7,714 | 10,311 | 0.164% |
| Scene | champion-frame/base | WebP | 300×402 | 7,038 | 9,407 | 0.150% |
| JavaScript | Opening and coaching | — | — | — | 6,358 | 0.101% |
| Portrait | staff/booker-35p-02/head | WebP | 144×144 | 4,730 | 6,331 | 0.101% |
| Portrait | staff/booker-50p-01/head | WebP | 144×144 | 4,556 | 6,099 | 0.097% |
| Portrait | pool/m-light-37p-01/head | WebP | 144×144 | 4,452 | 5,959 | 0.095% |
| Portrait | named/red-gil-boyle/head | WebP | 144×144 | 4,414 | 5,911 | 0.094% |
| Portrait | pool/w-strong-30s-02/head | WebP | 144×144 | 4,402 | 5,895 | 0.094% |
| Portrait | named/sunny-sam-hale/head | WebP | 144×144 | 4,388 | 5,875 | 0.093% |
| Scene | champion-frame/layers/belt | WebP | 300×402 | 4,384 | 5,871 | 0.093% |
| Portrait | pool/m-light-u30-01/head | WebP | 144×144 | 4,360 | 5,839 | 0.093% |
| Portrait | pool/m-light-30s-03/head | WebP | 144×144 | 4,356 | 5,831 | 0.093% |
| Portrait | named/stan-colter/head | WebP | 144×144 | 4,346 | 5,819 | 0.093% |
| Portrait | pool/w-lean-30s-02/head | WebP | 144×144 | 4,320 | 5,783 | 0.092% |
| Portrait | staff/booker-50p-02/head | WebP | 144×144 | 4,282 | 5,735 | 0.091% |
| Portrait | pool/m-light-u30-04/head | WebP | 144×144 | 4,278 | 5,727 | 0.091% |
| Portrait | pool/m-light-u30-07/head | WebP | 144×144 | 4,258 | 5,703 | 0.091% |
| Portrait | pool/w-strong-30s-01/head | WebP | 144×144 | 4,228 | 5,663 | 0.090% |
| Portrait | named/sailor-pat-conley/head | WebP | 144×144 | 4,218 | 5,647 | 0.090% |
| Portrait | named/sid-tully/head | WebP | 144×144 | 4,208 | 5,635 | 0.090% |
| Portrait | pool/m-light-37p-04/head | WebP | 144×144 | 4,198 | 5,623 | 0.089% |
| Portrait | staff/booker-35p-01/head | WebP | 144×144 | 4,196 | 5,619 | 0.089% |
| Portrait | pool/w-strong-any-mask-01/head | WebP | 144×144 | 4,088 | 5,475 | 0.087% |
| Portrait | pool/w-strong-u30-01/head | WebP | 144×144 | 4,084 | 5,471 | 0.087% |
| Portrait | pool/w-lean-u30-01/head | WebP | 144×144 | 4,050 | 5,423 | 0.086% |
| Portrait | pool/w-strong-u30-02/head | WebP | 144×144 | 4,042 | 5,415 | 0.086% |
| Portrait | pool/m-light-u30-08/head | WebP | 144×144 | 4,022 | 5,387 | 0.086% |
| Portrait | pool/w-lean-30s-01/head | WebP | 144×144 | 4,004 | 5,363 | 0.085% |
| Portrait | pool/m-heavy-37p-05/head | WebP | 144×144 | 4,000 | 5,359 | 0.085% |
| Portrait | pool/m-light-30s-07/head | WebP | 144×144 | 3,980 | 5,331 | 0.085% |
| Portrait | named/vern-graves/head | WebP | 144×144 | 3,966 | 5,311 | 0.085% |
| Portrait | named/flash-radford/head | WebP | 144×144 | 3,890 | 5,211 | 0.083% |
| Portrait | pool/m-light-any-mask-02/head | WebP | 144×144 | 3,876 | 5,191 | 0.083% |
| Portrait | pool/m-heavy-37p-02/head | WebP | 144×144 | 3,866 | 5,179 | 0.082% |
| Portrait | pool/m-light-30s-02/head | WebP | 144×144 | 3,858 | 5,167 | 0.082% |
| Portrait | pool/m-light-30s-05/head | WebP | 144×144 | 3,820 | 5,119 | 0.081% |
| Portrait | named/midnight-condor/head | WebP | 144×144 | 3,818 | 5,115 | 0.081% |
| Portrait | pool/m-light-37p-06/head | WebP | 144×144 | 3,790 | 5,079 | 0.081% |
| Portrait | pool/m-heavy-u30-05/head | WebP | 144×144 | 3,776 | 5,059 | 0.080% |
| Portrait | pool/m-light-u30-03/head | WebP | 144×144 | 3,774 | 5,055 | 0.080% |
| Portrait | pool/m-light-30s-04/head | WebP | 144×144 | 3,764 | 5,043 | 0.080% |
| Portrait | pool/m-light-30s-08/head | WebP | 144×144 | 3,702 | 4,959 | 0.079% |
| Portrait | pool/m-heavy-37p-01/head | WebP | 144×144 | 3,670 | 4,919 | 0.078% |
| Portrait | pool/m-light-u30-06/head | WebP | 144×144 | 3,664 | 4,911 | 0.078% |
| Portrait | pool/m-light-any-mask-04/head | WebP | 144×144 | 3,640 | 4,879 | 0.078% |
| Portrait | pool/m-heavy-any-mask-04/head | WebP | 144×144 | 3,620 | 4,851 | 0.077% |
| Portrait | pool/m-light-any-mask-03/head | WebP | 144×144 | 3,598 | 4,823 | 0.077% |
| Portrait | pool/m-heavy-u30-07/head | WebP | 144×144 | 3,576 | 4,791 | 0.076% |
| Portrait | pool/m-heavy-37p-04/head | WebP | 144×144 | 3,562 | 4,775 | 0.076% |
| Portrait | pool/m-light-37p-02/head | WebP | 144×144 | 3,562 | 4,775 | 0.076% |
| Portrait | pool/w-lean-any-mask-01/head | WebP | 144×144 | 3,564 | 4,775 | 0.076% |
| Portrait | pool/w-lean-u30-02/head | WebP | 144×144 | 3,550 | 4,759 | 0.076% |
| Portrait | pool/m-heavy-30s-06/head | WebP | 144×144 | 3,544 | 4,751 | 0.076% |
| Portrait | pool/m-light-30s-06/head | WebP | 144×144 | 3,534 | 4,735 | 0.075% |
| Portrait | pool/m-heavy-30s-12/head | WebP | 144×144 | 3,530 | 4,731 | 0.075% |
| Portrait | named/cliff-calder/head | WebP | 144×144 | 3,522 | 4,719 | 0.075% |
| Portrait | pool/m-heavy-any-mask-02/head | WebP | 144×144 | 3,494 | 4,683 | 0.075% |
| Portrait | named/rocky-oakes/head | WebP | 144×144 | 3,476 | 4,659 | 0.074% |
| Portrait | named/weasel/head | WebP | 144×144 | 3,472 | 4,655 | 0.074% |
| Portrait | pool/m-light-37p-03/head | WebP | 144×144 | 3,466 | 4,647 | 0.074% |
| Portrait | pool/m-light-u30-02/head | WebP | 144×144 | 3,448 | 4,623 | 0.074% |
| Portrait | pool/m-heavy-37p-07/head | WebP | 144×144 | 3,416 | 4,579 | 0.073% |
| Portrait | pool/m-light-30s-01/head | WebP | 144×144 | 3,414 | 4,575 | 0.073% |
| Portrait | pool/m-heavy-u30-11/head | WebP | 144×144 | 3,396 | 4,551 | 0.072% |
| Portrait | named/professor-kruger/head | WebP | 144×144 | 3,388 | 4,543 | 0.072% |
| Portrait | named/steady-sam-calder/head | WebP | 144×144 | 3,344 | 4,483 | 0.071% |
| Portrait | pool/m-heavy-37p-08/head | WebP | 144×144 | 3,344 | 4,483 | 0.071% |
| Portrait | pool/m-heavy-30s-02/head | WebP | 144×144 | 3,342 | 4,479 | 0.071% |
| Portrait | pool/m-light-u30-05/head | WebP | 144×144 | 3,340 | 4,479 | 0.071% |
| Portrait | pool/m-light-37p-05/head | WebP | 144×144 | 3,330 | 4,463 | 0.071% |
| Portrait | pool/m-heavy-30s-05/head | WebP | 144×144 | 3,274 | 4,391 | 0.070% |
| Portrait | pool/m-heavy-30s-09/head | WebP | 144×144 | 3,262 | 4,375 | 0.070% |
| Portrait | pool/m-giant-any-mask-02/head | WebP | 144×144 | 3,246 | 4,351 | 0.069% |
| Portrait | pool/m-heavy-u30-09/head | WebP | 144×144 | 3,232 | 4,335 | 0.069% |
| Portrait | pool/m-heavy-u30-08/head | WebP | 144×144 | 3,170 | 4,251 | 0.068% |
| Portrait | named/lefty-logan/head | WebP | 144×144 | 3,106 | 4,167 | 0.066% |
| Portrait | named/ed-easton/head | WebP | 144×144 | 3,064 | 4,111 | 0.065% |
| Portrait | named/otto-rourke/head | WebP | 144×144 | 3,056 | 4,099 | 0.065% |
| Portrait | pool/m-light-any-mask-01/head | WebP | 144×144 | 3,056 | 4,099 | 0.065% |
| Portrait | pool/m-heavy-u30-04/head | WebP | 144×144 | 3,052 | 4,095 | 0.065% |
| Portrait | pool/m-heavy-30s-07/head | WebP | 144×144 | 3,034 | 4,071 | 0.065% |
| Portrait | pool/m-heavy-any-mask-01/head | WebP | 144×144 | 3,020 | 4,051 | 0.064% |
| Portrait | pool/m-heavy-30s-11/head | WebP | 144×144 | 3,012 | 4,039 | 0.064% |
| Portrait | pool/m-heavy-u30-01/head | WebP | 144×144 | 3,010 | 4,039 | 0.064% |
| Portrait | pool/m-heavy-u30-12/head | WebP | 144×144 | 3,010 | 4,039 | 0.064% |
| Portrait | pool/m-giant-any-01/head | WebP | 144×144 | 2,994 | 4,015 | 0.064% |
| Portrait | pool/m-giant-any-02/head | WebP | 144×144 | 2,974 | 3,991 | 0.064% |
| Portrait | pool/m-heavy-37p-06/head | WebP | 144×144 | 2,968 | 3,983 | 0.063% |
| Portrait | pool/m-heavy-any-mask-03/head | WebP | 144×144 | 2,950 | 3,959 | 0.063% |
| Portrait | pool/m-heavy-30s-10/head | WebP | 144×144 | 2,936 | 3,939 | 0.063% |
| Portrait | pool/m-heavy-u30-02/head | WebP | 144×144 | 2,932 | 3,935 | 0.063% |
| Portrait | named/abe-slade/head | WebP | 144×144 | 2,910 | 3,903 | 0.062% |
| Portrait | pool/m-heavy-30s-04/head | WebP | 144×144 | 2,870 | 3,851 | 0.061% |
| Portrait | named/phantom-terror/head | WebP | 144×144 | 2,868 | 3,847 | 0.061% |
| Portrait | pool/m-heavy-30s-03/head | WebP | 144×144 | 2,864 | 3,843 | 0.061% |
| Portrait | pool/m-heavy-37p-03/head | WebP | 144×144 | 2,862 | 3,839 | 0.061% |
| Portrait | pool/m-heavy-u30-03/head | WebP | 144×144 | 2,858 | 3,835 | 0.061% |
| Portrait | pool/m-giant-any-04/head | WebP | 144×144 | 2,846 | 3,819 | 0.061% |
| Portrait | pool/m-giant-any-03/head | WebP | 144×144 | 2,818 | 3,783 | 0.060% |
| JSON | scene-data | — | — | — | 3,751 | 0.060% |
| Portrait | pool/m-heavy-u30-10/head | WebP | 144×144 | 2,788 | 3,743 | 0.060% |
| Portrait | pool/m-heavy-30s-01/head | WebP | 144×144 | 2,648 | 3,555 | 0.057% |
| Portrait | pool/m-heavy-u30-06/head | WebP | 144×144 | 2,572 | 3,455 | 0.055% |
| Portrait | pool/m-heavy-30s-08/head | WebP | 144×144 | 2,568 | 3,447 | 0.055% |
| Portrait | pool/m-giant-any-mask-01/head | WebP | 144×144 | 2,442 | 3,279 | 0.052% |
| Scene | marquee-close/layers/ladder | WebP | 450×180 | 2,438 | 3,275 | 0.052% |
| Scene | harbor-venue/layers/walker-2 | WebP | 1200×270 | 2,358 | 3,167 | 0.050% |
| Scene | marquee-close/layers/arm | WebP | 450×180 | 2,140 | 2,879 | 0.046% |
| Scene | road/layers/car | WebP | 600×144 | 1,946 | 2,619 | 0.042% |
| Scene | arena-inside/layers/belt | WebP | 600×270 | 1,870 | 2,519 | 0.040% |
| Scene | harbor-venue/layers/walker-1 | WebP | 1200×270 | 1,866 | 2,511 | 0.040% |
| Scene | marquee-close/layers/crate | WebP | 450×180 | 1,696 | 2,287 | 0.036% |
| Scene | road/layers/beam | WebP | 600×144 | 1,266 | 1,711 | 0.027% |
| HTML | Shell, tags and separators | — | — | — | 479 | 0.008% |
| Sound | No embedded audio | — | — | — | 0 | 0.000% |

</details>

**What changed.** The 18 named portraits, 78 pool entries and four staff still have a head and a bust each.
The 200 URLs used 2,286,824 bytes in the review build. Their replacement filenames take 6,646, so
`portrait-data` shrank from 2,300,492 to 20,314 bytes. JavaScript grew by 5,972, CSS by 907 and HTML by 23
between the review and Version 261. That accounts for the full **2,273,276-byte** reduction in the download.
All 200 external files matched the earlier inline images byte for byte. The 40 scene URLs and 19 font URLs
also matched.

**JavaScript attribution.** The production build emits a single minified script without a source map or
module labels. The reporter locates declarations for constants, engine random streams, the scene reader,
the portrait set and main page setup. It sorts their offsets because the scenes, art and biographies now
follow the engine. If a landmark disappears or is ambiguous it reports the whole bundle. Constants compiled
from JSON and SVG drawing code count as JavaScript.

For an independent check I repeated the esbuild 0.28.2 call from `build.ts` in memory with `metafile: true`
and the same seven-character build ID. The bundled script matched byte for byte. On Version 261 the 262 inputs
contributed 1,855,588 bytes plus 19 opening and six closing bytes. The five largest modules under `packages/`
were `web/src/main.ts` (767,744), `engine/src/sim/tick.ts` (77,034), `web/src/art.ts` (68,310),
`constants/src/schema.ts` (31,498) and `engine/src/play/scenario.ts` (29,444). Preact, hooks and JSX take
13,808 bytes. The bundled part of fflate takes 9,512.

**Beside the page.** Each of `dist/site/` and `dist/` contains 200 portraits (1,711,452 bytes), 248 finishes
and poses (7,630,164), 80 flashes (4,383,294) and 36 MP3s (1,217,433). Shrinking those files buys **zero**
page bytes. The indexes and audio playback code still count.

## Savings in order of return for the risk

The [integration plan](../../INTEGRATION-PLAN.md) assigns the scene move to a separate release. I would do
that first, then consider the lossless index change and the broader font subset. This order weighs the size
of the saving against the number of screens affected and the consequences of missing or degraded content.
Paths below are relative to `packages/web/` unless specified.

| Priority | Change | Page bytes saved | Risk and release check | Files a later release would change |
|---:|---|---:|---|---|
| 1 | Serve 38 scene files separately, keep both titles inline | **≈1,134,821** | Moderate. Test slow and missing files, layers and readable signs in the offline copy. | `art/pack.ts`, `build.ts`, `src/scenes.ts`, `src/art.ts`, `src/main.ts` and scene checks |
| 2 | Deflate the two match art indexes and decode once when needed | **≈92,765 net** | Low visual risk, some reader risk. Verify old plain JSON, malformed data and fallback art. | `build.ts`, `src/finish-plan.ts`, `src/flash-index.ts`, a shared reader, their tests and `test-browser/smoke.cjs` |
| 3 | Subset the Latin WOFF2s | **42,928** keeping Latin-1, **137,500** for the narrower set | Medium. Entered names, imports and later copy may fall back or reflow. Review font naming rights. | `build.ts`, a generated font directory and subset script, font tests and any required notices |
| 4 | WebP q75 for both titles, same dimensions | **34,988** | Low to moderate. Check ropes and shadow transitions at full laptop size. Subject to proof approval. | `art/derive-scenes.ts` and the two title WebPs under `art/scenes/derived/` |
| 5 | Drop documentation fields from the browser's constants schema | **19,199** | Low to moderate if generated from the same schema. Compare validation errors, bounds and save identity. | `build.ts` and a validation parity test. Keep `packages/constants/src/schema.ts` canonical. |
| 6 | Emit JavaScript as UTF-8 in esbuild | **6,005** | Low. Verify every publishing wrapper and punctuation. | `build.ts` |
| 7 | Try a second JavaScript minifier pass | **23,532** including encoding effects | Higher regression cost across the game. Run replay, save and browser checks. Alternative to row 6. | `build.ts`, `package.json`, root `pnpm-lock.yaml` |
| 8 | Retire likely obsolete CSS after checking dynamic names | **≈4,598** | Moderate. Confirm old feud planner, timeline and move rows cannot mount, including in older saves and phone layouts. | `src/page.html` and relevant browser checks |
| 9 | Full CSS minification in place of whitespace removal | **1,274** | Small return. Check cascade, custom properties, colour output and media queries. | `build.ts` |
| 10 | Eliminate byte-identical assets | **0** | No exact repeats to remove. Dropping head crops changes framing. | None. `art/pack.ts` and `build.ts` are the packing points if duplicates appear. |

### Scene delivery and offline play

- **What moves.** In a copy of the scene index I replaced 1,135,918 URL bytes with 1,097 bytes of bare names
  using the portrait convention, `<derived stem>.<eight hex digits>.webp`. The 38 files total 851,246 bytes.
  Storing a `/scenes/` prefix per filename instead costs another 304 bytes. Both title paintings remain inline
  for first paint. The projection holds Version 261's other content fixed and excludes new code and intervening releases.
- **Rare example.** The parlor appears on a first broadcast or a slot's first interview (`src/parlor.ts`).
  Replacing its 217,619-byte URL with `tv-parlor.12345678.webp` frees **217,596 bytes** and moves 163,196
  to first view. This is part of row 1. Keep the station line and a local stand-in on failure.
- **Offline cost.** The current HTML alone plays with flat drawn portraits. After the scene move a cold
  single-file download also loses the non-title paintings. Preserve type, flat colours and game choices without
  a network. The planned service worker can cache visited art for returning site visitors. It cannot supply
  missing files to a standalone download. It needs registration, a worker file and `worker-src 'self'` in the
  generated CSP. Keep beta API responses out of its cache.
- **Both Workers.** Follow the portrait build. Ship hashed files to `dist/site/` and `dist/`, set immutable
  caching in generated `_headers` and retain old hashes for pinned `/b/<build>/` pages. Use root paths for
  hosted and pinned builds and relative paths for local folders. The [public demo](../../../wrangler.demo.jsonc)
  serves static assets. The [Access-protected beta](../../../wrangler.jsonc) sends only `/api/*` to Worker
  code first. Both publish `dist/site/`. Same-origin images, media and fetches fit the CSP. No new D1 table,
  endpoint or Worker is required. Handle extra requests, decode failures and a missing file returning HTML
  as in `src/finish-load.ts`. Retarget the build and report budgets together once the hosted page fits.

### Image trials

I used Sharp 0.35.5 (libwebp 1.6.0, libaom 3.15.1) on the masters in `art/portraits/` and `art/scenes/`.
I repeated the derivation scripts' crop, resize, fit and alignment in a scratch directory. Repeating q80 reproduced
all 240 shipped files byte for byte. The table preserves the **Version 257 review** comparison in inline URL bytes.
Only the scene column still reduces the Version 261 page. The rows overlap one another and the scene move above.

| Experiment | 100 busts | 100 heads | 40 scene files | All paintings |
|---|---:|---:|---:|---:|
| WebP q75, same dimensions | 468,748 | 98,144 | 240,984 | 807,876 |
| WebP q70, same dimensions | 586,604 | 124,876 | 312,196 | 1,023,676 |
| WebP q65, same dimensions | 716,900 | 147,008 | 374,104 | 1,238,012 |
| WebP q80, smaller copies | 803,892 | 177,880 | 503,712 | 1,485,484 |
| AVIF q50, same dimensions | 915,028 | 213,952 | 578,184 | 1,707,164 |

- **If re-encoding.** Keep WebP alpha quality at 80. Excluding all files with alpha from the q75 pass costs
  only 15,608 bytes in forgone savings and protects layer edges. Inserting the 222 candidate URLs into temporary
  copies of the review build measured **5,492,741** bytes, a saving of 792,268. The parlor alone
  saves 44,984 bytes, the tall title 21,308 and the strip title 13,680. On Version 261 the same trial saves **225,376 page bytes**
  on 22 scenes. It would change `art/derive-scenes.ts` and those derived files. Leave the other 18 at q80.
- **Lower quality.** q70 and q65 use the same derivation files. More of the print grain, facial detail and
  shadow transitions are at stake. Even q65 on every scene saves less than half the 867,774 bytes needed
  to fit the hosted beta under 3 MiB.
- **Dimensions.** The smaller trial used 225×300 busts, 108×108 heads and half-size scene masters in place of
  three-quarter size. The two title images stayed at half size. This involves `art/derive.ts`, `art/derive-scenes.ts`,
  their derived files and `test/{portrait,scene}-art.test.ts`. A 72 CSS px head currently has two source pixels per
  CSS pixel. Reducing it leaves 1.5. A 300×400 bust also supplies the 128 px file photo, the Home poster and
  the parlor receiver. On Home I measured 162×219 inside the desktop frame and 100×136 on 320, 390 and 430 px
  phones. The parlor's 1,440×864 base rendered at 358×215 on a 390 px phone. Its CSS caps the art at 420 px,
  or 320 px in the wide grid. A 960×576 parlor alone saves 86,264 bytes at q80. The 1,360×1,020 tall title
  already fills 1,100×806 here. A blanket reduction risks softness on high-density screens and enlarged posters.
- **Codec change.** The AVIF trial used q50, effort 4 and 4:4:4. Codec quality scales differ. This is a size
  comparison only. A switch requires AVIF support in target browsers, SVG and canvas decode tests including
  transparency, and a fallback for unsupported devices. Embedding both sets loses the saving. Change the same
  derivation and test files, filenames, indexes, MIME types in `art/pack.ts` and the WebP parser in the size script.
  I would defer this higher-risk option.

After the scene move, the q75 trial saves **34,988 page bytes** on the two titles. The other benefits move to the
downloads, where portraits save 425,156 file bytes and non-title scenes save 142,790 file bytes.

### Playing-size proofs

These [PNG crops](../../../design/page-size-audit/) were captured on the first audit base (`d8da9aa`) in Chromium 156
at one device pixel per CSS pixel, with the game fonts loaded. The source WebPs are unchanged on Version 261.
Open the files at 100%. I used the same opening and the same Channel 6 interview on both
passes, substituting the 222 q75 URLs in memory on the second pass. No CSS, filters or game logic changed.
The desktop viewport was 1,100×900 and the phone was 390×844. The phone Home and title crops were byte-identical
between light and dark at each setting, so each has one pair.

| Before · WebP q80 | After · WebP q75 |
|---|---|
| ![Demo call in light mode at q80](../../../design/page-size-audit/call-light-before.png) | ![Demo call in light mode at q75](../../../design/page-size-audit/call-light-after.png) |
| ![Channel 6 in dark mode at q80](../../../design/page-size-audit/tv-dark-before.png) | ![Channel 6 in dark mode at q75](../../../design/page-size-audit/tv-dark-after.png) |

| View | Before · q80 | After · q75 | Look for |
|---|---|---|---|
| Demo call · light | [Before](../../../design/page-size-audit/call-light-before.png) | [After](../../../design/page-size-audit/call-light-after.png) | 72 px eyes and hairlines |
| Demo call · dark | [Before](../../../design/page-size-audit/call-dark-before.png) | [After](../../../design/page-size-audit/call-dark-after.png) | Faces against the dark surround |
| Home · desktop light | [Before](../../../design/page-size-audit/home-light-before.png) | [After](../../../design/page-size-audit/home-light-after.png) | Logan's cheek and shoulder grain |
| Home · desktop dark | [Before](../../../design/page-size-audit/home-dark-before.png) | [After](../../../design/page-size-audit/home-dark-after.png) | Rourke's moustache and the road behind the frames |
| Home · phone | [Before](../../../design/page-size-audit/phone-before.png) | [After](../../../design/page-size-audit/phone-after.png) | Smaller poster portraits |
| Tall title · desktop | [Before](../../../design/page-size-audit/title-before.png) | [After](../../../design/page-size-audit/title-after.png) | Thin ropes, brushwork in the light, dark apron |
| Channel 6 · phone light | [Before](../../../design/page-size-audit/tv-light-before.png) | [After](../../../design/page-size-audit/tv-light-after.png) | Wallpaper and the guest behind the scan lines |
| Channel 6 · phone dark | [Before](../../../design/page-size-audit/tv-dark-before.png) | [After](../../../design/page-size-audit/tv-dark-after.png) | Shadow edges, radio grille and chair fabric |

I see slightly smoother grain behind the wrestlers at q75. The expressions and ropes remain legible in these samples.
The crops cover the proposed settings. They cannot settle high-density display quality or every painting.

### Checks behind the other estimates

- **Lossless index packing.** The 79,729-byte finish index and 37,219-byte flash index repeat filenames, keys
  and rectangles. Raw DEFLATE at level 9 yielded 12,041 and 5,983 bytes. As base64 JSON strings with a leading
  `~` marker they cost 16,059 and 7,983 bytes including quotes. Both round-tripped byte for byte through fflate
  0.8.2, already bundled for saves. An in-memory esbuild trial with a shared reader accepting both forms added
  141 bytes on Version 261. That leaves 116,948 − 24,042 − 141 = **92,765**. Keep the existing null-on-error
  path. Browser checks 188 and 371 read or edit the raw blocks directly and would need the new representation.
  No changes to saved games are needed.
- **Fonts.** FontTools 4.61.1 with Brotli 1.2.1 subset all 19 WOFF2s in scratch. I collected 164 code points
  from printable ASCII, the four packages' web, engine, media and constants sources, emitted JS and CSS,
  decoded entities and JS escapes, case variants, nonbreaking space and U+2212. For every face I checked
  that each sampled code point it originally covered survived. Base64 fell from 425,320 to 287,820 bytes.
  Adding U+00A0–00FF back to the target set gave 382,392. Both estimates keep today's CSS overhead.
  A static scan cannot inventory save names, tester replies or future dialogue. Keep fallback fonts and
  test old saves, amounts, letter signatures and print layouts. Preserve every notice and the OFL terms.
  Mrs Saint Delafield declares a Reserved Font Name. Resolve naming for modified copies or leave that face
  untouched (6,864 fewer bytes saved under the narrow trial).
- **Dead code and data.** esbuild already bundles with `minify: true`, tree shaking and no legal comments in
  the bundle. Turning tree shaking off grew it by 54,783 bytes. Removing debugger statements or marking
  `console.log` pure saved zero. I found no defensible saving from deleting unvisited screens or fallback drawing
  code. An in-memory browser build kept every schema key, section, range, integer flag and relation but left
  `description`, `unit`, `cal` and `override` for the docs generator. Those fields account for the 19,199-byte
  saving. Keep runtime validation in `packages/constants/src/validate.ts` and the pinned constants unchanged.
- **CSS and minifiers.** No literal `fb-`, `ftl-`, `move-lines`, `move-call` or `move-who` appears in the emitted
  JS. Removing the corresponding families in a scratch transform of `src/page.html` (main lines 188–189,
  602–614, 1185–1236, 1255 and 2578–2580) saved 4,598 bytes with the existing whitespace pass. Computed selectors
  can defeat this check. Verify with coverage across scenarios, legacy games, both themes and breakpoints before
  pruning. Full esbuild CSS minification separately took the non-font stylesheet from 266,359 to 265,085.
  In JS, changing the target from ES2022 to `esnext` saved zero. Terser 5.51.4, ES2022, two compression passes,
  mangling and inline-script escaping gave 1,832,081 UTF-8 bytes on Version 261. These are size experiments only.
- **Duplicates.** All 59 embedded files and 200 separate portraits were distinct. The 144 px heads have
  their own crops. Deriving them from the busts would change framing and save no page bytes. The licence
  block already shares identical OFL terms while retaining declarations and the MIT notices. Keep it intact.

## Stroud vs. Slade

The [42-second study](../../../design/stroud-slade/README.md) contributes **zero bytes** today.
Its [93 exposures](../../../design/stroud-slade/Timing.json) reuse 84 different 800×480 WebPs at 24 fps.
The paintings total **7,190,558 bytes**. The 48 kHz stereo 24-bit WAV adds **12,096,128**. As individual
data URLs they cost 9,589,448 + 16,128,194 = **25,717,642 bytes** before timing, markup or playback code.
The existing MP4 is a separate 20,126,559-byte alternative. Never pack repeated claps or counts twice.

| Form | Page addition before player and credits | What it needs |
|---|---:|---|
| Four held pictures with a six-second finish | **523,796 bytes** | Original drawings at frames 645, 686, 732 and 776, plus mono MP3. Leaves 181,294 bytes on the Version 261 beta before controls. Exceeds the proposed cap after the scene move by 256,749 bytes. |
| A dozen key drawings of the same finish | **1,382,022 bytes** | 987,632 bytes of WebP, the same MP3 and a 19-exposure list reusing the count. Exceeds the current beta's headroom by 676,932 bytes. Use a separate download. |
| Full sequence on demand from both Workers | **≈49 bytes** for a manifest pointer, **7,871,680 bytes** of separate assets | 84 original paintings, a 672,812-byte stereo MP3 and an 8,310-byte compact timing manifest with eight-digit hashes. Request on play, buffer ahead, release decoded frames, retain the 21-frame fade and handle a missing file. |

For the short versions I used frames 645 through 788 (26.875 s for 6 s). FFmpeg 7.1.5 with libmp3lame at
64 kb/s mono and short fades produced 48,428 bytes, or 64,595 as a data URL. The long version uses 128 kb/s
stereo. The dozen starts at frames 645, 653, 666, 673, 686, 696, 708, 723, 730, 732, 735 and 776, repeating the
count drawings at 746, 749, 751, 754, 766, 768 and 770. Inline totals include a compact JSON script containing
fps, duration, relative start and image index pairs, distinct URLs and sound. Use a separate block outside the
scene budget. For inline audio, base64-decode to Web Audio as the current CSP limits media elements to
same-origin URLs.

All three need a fixed-cast context so the film cannot contradict a simulated result, an explicit play action,
Skip, a still for Motion off, the Sound switch and [sound credits](../../../design/stroud-slade/Sound/Credits.json).
A later release would change `build.ts`, `src/main.ts`, `src/show-sound.ts`, a new sequence player and browser
tests. Keep the sequence optional and the game playable without the download. For the full cut I would use
the existing static asset route above.
