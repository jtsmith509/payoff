# Q126 · Streets in the right season, and Channel 6 from the air

**Lane** Art · **Branch** `queue/q126-seasons-and-a-station` · **Version** none · **Decision** none

## Why

Each town has one painted street, so Millbrook has snow in June and Fairview has summer in January ([backlog 220](../BACKLOG.md)). And the approved map of the circuit ([backlog 203 and 204](../BACKLOG.md)) has a place for the television station, where the drawing uses a stand-in.

## What to make

1. **Fairview in winter, Cedar Falls in winter, Millbrook without snow.** The same view, the same buildings and the same hour as the three streets in the game (`packages/web/art/streets/`), so the page can swap one for the other and only the season changes. Different people on the pavement, dressed for the weather of 1952.
2. **Channel 6 from the air.** The station's low building and its mast, painted to sit on the aerial map in [`design/illustrated-route/`](../../design/illustrated-route/README.md): same height, same light, joined to the road. One as a cut-out for the map, and one as a wide view from the ground for the top of the studio's page.

No lettering in the paint. The town names, the hall signs and the station's call letters (WHCV) are set by the game, so leave clean places for them, as the present streets do.

## Read first

`design/five-streets/` (its README, `prompts.md` and the `cards/` pictures), `packages/web/art/streets/manifest.json`, `design/illustrated-route/plates/`, and page 1 and page 3 of `design/next-pages/`.

## Deliver

`design/seasons-and-a-station/`: the masters at the same size as today's streets, the station at the size of the map's halls and as a wide view, a phone and a desktop picture of each in its place, each new street beside the old one, and a README with sizes and bytes. No game code.

## You decide

Who's on the street, the weather, and what stands around the station.

## Ask

Nothing.

## Done when

- Laid over the old street, the buildings line up to within a few pixels.
- The station looks like part of the same map at 390 px.
- `pnpm check:docs` passes. Only `design/` and the report change, so end the last commit's subject with `[skip ci]`.
