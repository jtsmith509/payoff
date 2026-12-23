# Q48 · A street for every town

**Lane** Art · **Branch** `queue/q48-five-streets` · **Version** 312 · **Decision** I445 · **Browser checks** 1150–1159

## Why

The owner wants the Circuit to be worth visiting: more pictures, and a reason to remember each stop ([backlog 111](../BACKLOG.md)). [Q14](Q14-five-halls.md) painted the five halls. Each town now has its own taste as well, but the page around the hall still says little about where you are.

## Read first

- [The art guide](../art/README.md) and [Millbrook Armory](../art/references/millbrook-armory.png), the approved painting every place has to match
- D237 and D238 in `docs/DECISIONS.md`: places are painted
- Q14's report and `design/five-halls/`, for the halls these streets lead to
- `BUILDINGS` in `packages/web/src/places.ts`, for what the game says about each town. The picture has to agree with it.

## What to paint

One street scene for each town, looking toward its hall on the afternoon of a show, in the early 1950s: Port Quinlan's harbor front, Millbrook, Fairview by the fairgrounds, Cedar Falls and Lone Pine. Each needs its own weather, time of day and one landmark nobody would mix up. Leave signs blank, so the game can set the words in type.

What a town likes changes from one career to the next. **Don't paint anything that suggests a taste,** such as a hero's poster or a crowd booing.

## Where they go

On the town's page from the Circuit, above the hall, with the practical details still in the first screen on a phone. Pictures ship beside the page, as the halls do. The page itself may grow by up to 10 KB.

## Work in this order

Paint Millbrook and Port Quinlan first and put both on a style sheet in `design/five-streets/`, beside their halls and the armory reference. **Then carry on with the rest.** Don't wait for an answer.

## You decide

Viewpoints, seasons, crops, and whether a street needs a separate picture for phones.

## Ask

A picture that can't be made to match the armory after two honest tries. Finish the others first.

## Done when

- `design/five-streets/` shows every picture at 390, 720 and 1280 px, beside its hall.
- Someone who reads each town's page and looks at its pictures finds nothing that disagrees.
- Browser checks cover all five pages at 320, 390 and 1280 px, and a picture that fails to load leaves no gap.
- `pnpm check` and the browser suite pass. I445 is in `docs/DECISIONS.md`.
