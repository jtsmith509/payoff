# Streets in the right season, and Channel 6 from the air

The Ferris wheel stands still, the barber’s step needs shovelling, and a mill hand walks a bicycle home across the bridge. The five new [masters](masters/) have no lettering. These are [Q126](../../docs/queue/Q126-seasons-and-a-station.md) design files. They add **zero bytes to the game**.

## The same hour on the same street

Each pair shows the [game’s street](../../packages/web/art/streets/) on the left and its alternate on the right. Both fit the same 3∶1 space.

**Fairview, Wednesday at half past two.** The tents are down. Two skaters pass the empty fair gate as the sun catches the ribs of the rink.

[![Fairview in August and under snow, looking along Route 9](pairs/fairview.webp)](pairs/fairview.webp)

**Cedar Falls, Thursday at five.** At Main and Third the flag still blows to the right. Two people cross the ruts while a man clears the barber’s step.

[![The veterans’ post and clock tower in October and February](pairs/cedar-falls.webp)](pairs/cedar-falls.webp)

**Millbrook, Tuesday at four.** A June shower has passed. The pavement catches the reflection of the shop lights.

[![Mill Street from the canal bridge in snow and in June](pairs/millbrook.webp)](pairs/millbrook.webp)

### Check the buildings

[Open the half-opacity overlays at full size](pairs/registration.webp). Each row blends the two masters equally, pixel for pixel. Read down from Fairview to Cedar Falls to Millbrook. Look at the doors and rooflines on the left, then the wheel, steeple and mill windows on the right. The faint lettering comes from the existing streets.

I aligned the new paintings to the original architecture before encoding. On the finished WebPs I compared edges in 44 × 44 pixel windows, searching up to seven pixels in each direction. Of 138 sampled locations, 93 gave a clear match (normalized gradient correlation rounded to at least 0.50). The largest offsets on those matches were **2 px across and 1 px vertically**. I also checked the full overlays by eye, including areas obscured by people and snow.

## Channel 6

![Station and mast against the harbor hills, with the crew loading the van](masters/channel-6-street.webp)

The rounded corner, lit windows and striped mast pick out the same building from the road and from the air. The mast is open between the braces. The gravel drive points back to Port Quinlan.

| On the circuit | At the studio |
| --- | --- |
| [![The station at the end of the dotted road on a 390 px phone](views/channel-6-map-390.webp)](views/channel-6-map-1280.webp) | [![The station above the studio floor with WHCV set over the entrance](views/channel-6-street-390.webp)](views/channel-6-street-1280.webp) |

For the proofs I used pages 1 and 3 of [Eight pages, drawn](../next-pages/README.md), with the sketch toolbar hidden. The [map cut-out](masters/channel-6-map.webp) uses the same canvas as the [five halls](../illustrated-route/plates/).

- **Map.** Place its top left at 74.5% across and 4.3% down. Use 18% of the map width. On a 390 px phone the station takes 67 × 44 px. The caption ends 6 px short of the picture. The dotted spur ends at (1040, 174) on the sketch’s 1280 × 798 map, under the gravel at about (192, 311) on the cut-out.
- **Studio.** Keep the whole panorama above the camera scene. The WHCV type sits on a separate layer, centered on a baseline through (1110, 383) sloping down 3.9° to the right in master coordinates. The fascia is clear in both paintings.

## Files and sizes

All figures are bytes on disk. The five WebP masters total **1,999,610 bytes**. The panoramas are opaque. The small station carries an alpha channel.

| Master | Pixels | Bytes | Phone, 390 × 844 | Desktop, 1280 × 800 |
| --- | ---: | ---: | ---: | ---: |
| [Fairview in winter](masters/fairview-winter.webp) | 2172 × 724 | 440,616 | [63,286](views/fairview-winter-390.webp) | [175,172](views/fairview-winter-1280.webp) |
| [Cedar Falls in winter](masters/cedar-falls-winter.webp) | 2172 × 724 | 548,682 | [64,728](views/cedar-falls-winter-390.webp) | [181,046](views/cedar-falls-winter-1280.webp) |
| [Millbrook in summer](masters/millbrook-summer.webp) | 2172 × 724 | 513,326 | [67,186](views/millbrook-summer-390.webp) | [187,358](views/millbrook-summer-1280.webp) |
| [Channel 6 from the air](masters/channel-6-map.webp) | 512 × 340 | 42,626 | [68,048](views/channel-6-map-390.webp) | [217,920](views/channel-6-map-1280.webp) |
| [Channel 6 from the road](masters/channel-6-street.webp) | 2172 × 724 | 454,360 | [72,226](views/channel-6-street-390.webp) | [191,844](views/channel-6-street-1280.webp) |

The 2184 × 362 pairs use [306,532](pairs/fairview.webp) bytes for Fairview, [354,186](pairs/cedar-falls.webp) for Cedar Falls and [325,032](pairs/millbrook.webp) for Millbrook. The 1164 × 900 overlay sheet uses [317,696](pairs/registration.webp) bytes.

The booking sheets use the built game with a temporary 1296 × 432 WebP copy of each street at quality 80, as in the [street build](../../packages/web/art/derive-streets.ts). The two winter cards use January in Promotion Mode. The snow-free card uses the opening of Road to December. The closer views below the streets are the existing hall paintings, with their own weather. The proofs show placement only. Month selection and street lettering remain for the page.

[Art direction](../../docs/art/README.md) · [Five streets](../five-streets/README.md) · [Q126 report](../../docs/queue/reports/Q126.md)
