# Five halls and the big night

Each column shows the picture at the width in the link. The left side is the game at `1234a72c`. The right side uses the new WebP copies, live type and moving layers held at rest. The 390 px column uses phone lettering. The small hall sheets show the whole panorama so the winter changes are visible. New Game shows its left end on a phone.

| Compare | Phone | Tablet | Wide |
|---|---|---|---|
| Memorial Hall, empty ring, sellout with the belt, approved Armory and title | [390](study-390.webp) | [720](study-720.webp) | [1280](study-1280.webp) |
| Water Street in two seasons, both loading studies, change of bill | [390](waterfront-390.webp) | [720](waterfront-720.webp) | [1280](waterfront-1280.webp) |
| Millbrook, Fairview, Cedar Falls and Lone Pine | [390](circuit-390.webp) | [720](circuit-720.webp) | [1280](circuit-1280.webp) |
| New Game hall in two seasons | [390](small-390.webp) | [720](small-720.webp) | [1280](small-1280.webp) |

![The four stops after Port Quinlan](circuit-390.webp)

## Lettering after review

**Since Version 371 the signs are part of the paintings,** each in its own hand: see [The halls' signs](../hall-signs/README.md). The sheets on this page show the page's lettering from before.

These close views supersede the sign positions in the original sheets above. The first and last A sit inside the two rows of bulbs in both seasons. On the snowy notice board the words sit on either side of the divider. Checks 900 and 544 measure these positions above 680 px.

![Memorial Hall in both seasons and the small hall’s winter notice](signs.jpg)

## What to look for

Memorial Hall and the empty ring came first. We checked them at all three widths against the approved [Millbrook painting](../../docs/art/references/millbrook-armory.png) and the title screen before painting the other towns. Water Street looks down the wharf toward a tug. The ticket window, walkers and marquee are in the left part of the frame so the Saturday crop keeps all three. The close view uses the same amber lights and red brick. At a sellout the old balcony rail, standing row and ringside seats meet the new ink drawing. The belt stays on the right and the ring stays empty.

Millbrook keeps the two towers and the view over the shoulders of arriving fans. Across a wet Route 9, the Quonset roof, fairground wheel and Sunday skating notice identify Fairview. The post flag marks the low hall on the corner at Cedar Falls. At Lone Pine a pickup is parked beside the timber hall, with stove smoke above the roof. The small civic hall still has a striped awning, one lit window and a board for opening night.

## Sources and build

[Painting prompts and inputs](prompts.md) · [Masters, layers and manifest](../../packages/web/art/scenes/) · [Game copies](../../packages/web/art/scenes/derived/)

The built-in image generator made the paintings and the season and lighting edits. The sign faces were left blank; `design/hall-signs/` letters them (Version 371). WebP masters use quality 82, or 87 for the two unshipped waterfront studies. Millbrook and the layered scenes keep four source pixels per game unit. Three pixels per unit for the three smaller towns and the civic hall kept detail in the wide pictures within the existing scene budget. Run `pnpm art:scenes` and `pnpm build:web` to reproduce the game copies and check both size limits.

Check 900 opens each venue at 320, 390, 430 and 720 px. Check 544 returns through the old sandbox draft and watches the two boards clear the title at the three phone widths. Checks 725, 728, 729, 732 and 737 delay individual files, including the last walker, the ring light and the ladder, and check that the frame stays put.
