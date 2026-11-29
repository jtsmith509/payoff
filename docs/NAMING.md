# Naming generator

Design notes for `packages/engine/src/gen/naming/`: people's real names, ring names and gimmicks, nicknames, venues, promotions, territories, shows, feuds, stipulations, and a real-cities dataset. The first era is the 1950s US territory era. Fixed-seed output and measured repetition rates are in [naming-samples.md](naming-samples.md).

**Status:** this is a standalone module that is **not wired in**. World generation still uses `gen/names.ts`. Integration notes are at the end.

## Rules this module enforces

1. **No real people or organizations.** It never generates a famous wrestler, promoter, promotion, named arena or wrestling event. It also blocks very famous non-wrestling figures that ordinary name pools could reproduce, such as "George Washington", "Joe McCarthy" and "Fidel Castro".
2. **Invented organizations and regions are fine. Real cities may be used.** Real cities appear only as the location of a venue or a stop on a loop. They never form part of a venue, promotion or territory name (see [Venues](#venues)).
3. **High quality, not repetitive, never nonsensical.** A person's names always come from one heritage. Decorations fit the person, the region and the alignment. Every output passes a form check and can be made unique.

## Public API

Every generator takes an `RngSource` and a `NamingContext` (`{ era: '1950s', region }`) and returns plain data. The same stream state and the same inputs always give the same output. All randomness goes through `RngSource.nextFloat()`.

| Function | Returns |
|---|---|
| `generatePersonName(rng, ctx, { sex?, culture? })` | `{ first, last, full, culture, sex, pattern }` |
| `generateUniquePersonName(rng, ctx, taken, opts?)` | the same, with `full` not in `taken` |
| `generateRingName(rng, ctx, person, { alignment, style? })` | `{ display, shortName, style, alignment, usesLegalName, masked, decoration?, persona? }` |
| `generateNickname(rng, ctx, person, alignment, form?)` | a fitting nickname, or `undefined` |
| `generateVenueName(rng, ctx, { tier?, kind? })` | `{ name, kind, capacity }` |
| `generatePromotionName(rng, ctx)` | `{ name, abbreviation, form }` |
| `generateTerritoryName(rng, ctx)` | `{ name: 'Tidewater Circuit', inProse: 'the Tidewater circuit' }` |
| `generateShowName(rng, ctx, { kind?, season? })` | `{ name, kind, season? }` (kinds: `weekly`, `major`, `tentpole`) |
| `generateFeudName(rng, ctx, { rivals? })` | `{ name, inProse }` |
| `generateStipulation(rng, ctx)` | e.g. `'Loser Leaves Town'` |
| `drawCityLoop(rng, region, size = 5)` | five real `City` records, largest first |
| `drawUnique(rng, taken, draw, nameOf)` | any generator, redrawn until its name is not taken |

Each name generator also has a `generateUnique…` variant. Helpers: `isCoherentPair`, `coherentCultures`, `formProblems`, `nameKey`, and the `isBlocked…` matchers.

## Heritage pools ("name cultures")

There are 18 pools: Anglo-American, Irish, Scottish, German, Scandinavian, Italian, Polish, Czech and Slovak, Hungarian, Croatian/Serbian/Slovenian, Greek, French-Canadian and Cajun, Portuguese, Jewish-American, Mexican-American, Black American, Japanese-American and Chinese-American. Each pool has male first names, female first names and surnames, written for people born roughly 1895–1935, who were adults in the 1950s. Spellings are the Americanized forms common on 1950s paperwork, without diacritics.

**Frequency weighting.** Each list has three tiers (common, regular, rare) with weights 5 : 2 : 1, so common names recur more often than rare ones without dominating. The eight major pools hold 284–645 names each (about 4,900 names in all). Pool sizes and the number of distinct names each pool produces are tabulated in the samples file.

**Coherence.** A person's first name and surname always come from the **same** pool. The one allowed cross pattern is the **Americanized first name**: a child of immigrants with an everyday American first name and a heritage surname, such as "Frank Kowalski", "George Tanaka" or "Ray Hernandez". Each pool sets the chance of this pattern (0% for Anglo, Irish, Scottish and Black American; 10–35% for most immigrant pools; 55% Japanese-American and 75% Chinese-American, matching the American-born generation). The shared Americanized first-name pool holds only mainstream names. That makes a pairing like "Jose Wong" impossible by construction, and a test proves it over 10,000 people.

**Choices made with care:**
- **Black American.** In this era most Black Americans carried surnames shared with white Southerners. The pool reuses those surnames, weighted toward the ones most common among Black families, with era-typical first names (Willie, Leroy, Roosevelt, Booker, Odell). There are no invented "ethnic" names and no caricature.
- **Japanese- and Chinese-American.** These pools are small and weighted only on the West Coast. Their heritage first-name lists cover the immigrant generation; most American-born people take the Americanized pattern. The Chinese-American heritage first names are the least certain data in the module (see [Known limitations](#known-limitations)).
- **Surnames left out on purpose.** Surnames tied to one famous wrestling figure or family (McMahon, Sammartino, Rocca, Londos, Vachon, Rougeau, Gagne, Dusek, Lisowski, Nagurski, Guerrero), to organized-crime families (Capone, Gambino, Genovese, Lucchese, Profaci, Bonanno) or to a single household name (DiMaggio, Sinatra, Tesla).
- **First names left out on purpose.** Adolf/Adolph and the Italian Benito are absent because of their 1940s associations.

## Regions and weights

There are 11 regions: New England & Upstate New York, Mid-Atlantic, Great Lakes & Upper Midwest, Central Plains, Southeast, Mid-South, Texas & the Southwest, Florida & the Gulf Coast, California, Pacific Northwest and Mountain West. `REGION_CULTURE_WEIGHTS` gives each region relative heritage weights. These are judgment calls shaped by the 1950 census and the ethnic geography of the territory era:

- Irish, Italian, Jewish and Polish names are weighted toward the Northeast, the Mid-Atlantic and the Great Lakes.
- German and Scandinavian names are weighted across the Midwest, the Plains and the Northwest.
- Mexican-American names are weighted toward Texas, the Southwest, California and the Mountain West.
- Black American names are weighted toward the South, the Mid-South, Florida and the big Northern cities.
- French-Canadian names appear in New England; Cajun names appear on the Gulf.
- Czech names appear in Texas and the Plains; Portuguese names in New England and California.

Tests check the skew (for example, more than 18% of Texans are Mexican-American, fewer than 1% of New Englanders are, and the Southeast has no West Coast pools).

## Ring names, gimmicks and nicknames

Grammar, with the 1950s weights for faces and heels:

| Style | Example | Face | Heel |
|---|---|---|---|
| `real` | Jack Dolan | 38 | 18 |
| `nickname` | "Iron" Jack Dolan | 28 | 22 |
| `moniker` | Mad Dog Mullins | 12 | 16 |
| `title` | Sailor Jack Dolan, Professor Varga | 10 | 14 |
| `theNoun` | The Sabre | 6 | 8 |
| `masked` | The Crimson Executioner, The Masked Sentinel, Mr. Midnight | 6 | 12 |
| `foreignMenace` | Baron Kurt von Stahlberg, Ivan Sokolov | 0 | 10 |

**Pairing rules** (enforced in code; tested by examples and by property tests):
- A ring name carries **at most one** decoration: a quoted nickname, a moniker, or a title. Gimmick, masked and persona names carry none, so absurd stacks such as "Professor Mad Dog" cannot happen.
- Every nickname, title and gimmick word has an alignment tag: `face`, `heel` or `any`. Faces get clean-cut names (Smilin', Honest, Battling); heels get menacing or pompous ones (Mad Dog, Killer, Pretty Boy, Handsome). The masked adjective and noun must both fit the alignment.
- **Heritage gates.** "Irish" only goes on Irish names, "Dutch" on German, "Swede" on Scandinavian and "Frenchy" on French. Nobility titles fit the heritage: Baron for German or Hungarian, Count for Italian, French or Hungarian, Lord and Sir for Anglo or Scottish.
- **Region gates.** "Tex" appears only in Texas. Cowboy, Bronco and Rawhide appear in the West and Mid-South; Farmer on the farm belt; Lumberjack in timber country.
- **Alliteration** is weighted ×3 ("Mad Dog Mullins", "Iron Jack"), and "Jumping" and "Dandy" require it ("Jumping Joe", "Dandy Dan").
- **Form guard.** Every result passes a form check (no repeated words, sane capitals and spacing), the real-wrestler blocklist and the forbidden-word list. The generator redraws until it passes.

## Venues

Venue names always take the form **distinguishing invented element + era-typical type**:
- **Benefactor:** Harlan Memorial Coliseum, Whitcomb Athletic Club.
- **Neighbourhood:** Eastside Armory, North End Athletic Club.
- **Street:** Fourth Street National Guard Armory.
- **Invented county:** Tolliver County Fairgrounds Arena.
- **Legion or VFW post:** Whitcomb Post American Legion Hall.

There are 23 types, among them Municipal Auditorium, National Guard Armory, Sportatorium (Texas and the South only), Coliseum, Fairgrounds Arena, Memorial Hall, American Legion Hall, Athletic Club, Garden (Northeast and Midwest only), Turner Hall (German Midwest), Labor Temple, High School Gymnasium (small towns) and Field (summer outdoor cards). Each type sets the city tiers it suits and an approximate capacity.

**Decision: no "<Real City> Municipal Auditorium".** Many real cities had a building with exactly that name (Kansas City's and Nashville's were wrestling venues). A real city name plus a generic type therefore names a real building, which the designer's rule forbids. The real city is attached by the caller as the venue's location ("Harlan Memorial Coliseum, Tulsa, OK") and never forms part of the name. The blocklist also rejects the bare generic forms ("Municipal Auditorium", "Coliseum", "Armory"), so every venue carries an invented element. If the designer prefers the authentic generic form, add a `city` prefix to the chosen kinds in `VENUE_KINDS`.

The benefactor, neighbourhood and street lists avoid distinctive words of real venues (Kiel, Cobo, Uline, Ellis, Hirsch, Boutwell, Dorton, Sunnyside, Ridgewood, Marigold, Rainbo, Olympic and others), and no list entry starts with a real city's name. Tests check both.

## Promotions

Promotion names come in three forms:
- **Regional (72%):** an invented regional descriptor plus an organization form. Examples: "Tidewater Wrestling Alliance", "Big Sky Sporting Club", "Piedmont Championship Wrestling".
- **Promoter (20%):** a culture-coherent surname plus a business form. Examples: "Calloway Promotions", "Brennan & Kessler Athletic Enterprises".
- **Corporate (8%):** an era corporate prefix plus a form. Example: "Consolidated Wrestling Enterprises".

Descriptors are invented or plain geographic names, such as Tidewater, Piedmont, Big Sky, Permian Basin, Willamette Valley and Wiregrass. Real cities are never used, because "<City> Athletic Club" is often a real club and many real promotions were "<City or State> Wrestling".

**Two of the example names in the brief are real promotions.** "Gulf Coast Championship Wrestling" ran out of Mobile and Pensacola in the 1960s and 1970s, and the "Tri-State Wrestling Alliance" was a Philadelphia promotion of 1990–92. Both are blocklisted. The descriptors "Gulf Coast" and "Tri-State" are not used at all. The same applies to descriptors that are real brands: Mid-South, Mid-Atlantic, Smoky Mountain, Central States, Heart of America, Pacific Northwest, World Class, Continental and Ohio Valley.

Each promotion also gets an `abbreviation`, its initials. It is never the initials of a real promotion (NWA, AWA, WWA, IWA, TWA, CWA and others), nor a well-known acronym such as FBI or KKK. Promoter surnames never belong to a famous real promoter (Crockett, Gagne, Muchnick, Jarrett, Hart, Owen, Graham and others).

## Territories, shows, feuds, stipulations

- **Territories** use the same regional descriptors with a route word, giving names like "the Panhandle loop", "the Tidewater circuit" or "the Cascade territory".
- **Shows.** Weekly cards look like "Tuesday Night at the Matches". Major shows and the annual tentpole pair an occasion with a show word the occasion allows, so "Christmas Night Grudge Card" can occur and "Christmas Night Fiesta" cannot. Regional occasions stay in their regions (Mardi Gras on the Gulf, Rodeo Week in cow country, Oktoberfest in German country, Cinco de Mayo in Texas and California). Tentpoles may also be a "<Benefactor> Memorial Cup" or "<Descriptor> Classic". Real event names (WrestleMania, Starrcade, Great American Bash, Star Wars, Halloween Havoc, Wrestling at the Chase and others) are blocked.
- **Feuds** take one of three forms:
  - Incident place plus noun: "the Courthouse Steps Grudge", "the Used Car Lot Ambush". Some places are regional, such as Feed Store, Riverboat and Steel Mill.
  - Object plus noun: "the Torn Robe Affair".
  - The rivals' names: "the Dolan-Mullins Feud".
- **Stipulations** are era-typical: Loser Leaves Town, Texas Death Match, Two Out of Three Falls, Lumberjack Match, Bullrope Match (cow country only), Boxer vs. Wrestler and others.

## Real cities

`CITIES` lists 426 real US cities across the 11 regions. Each carries an approximate 1950 population tier: `town` (under 50k), `city` (50–150k), `large` (150–500k) or `metro` (over 500k). Tiers are bands, not exact figures, and a city near a boundary may sit in either neighbouring band. Every region has at least 20 cities, at least 5 small towns and at least 2 possible anchors, enough for several distinct loops. `drawCityLoop` picks an anchor from the region's two biggest tiers, then fills the loop mostly with mid-size cities and small towns, always including at least one small town.

## Blocklists

`blocklist.ts` holds these curated lists:
- Real wrestling-world people of roughly the 1900s–1990s: champions, famous gimmicks, women's-circuit stars, promoters, bookers, managers and announcers.
- Very famous non-wrestling figures of the era: boxers, ballplayers, presidents and public figures, gangsters and entertainers.
- Distinctive ring names (The Sheik, The Destroyer, Gorgeous George, Mr. Moto, The Masked Marvel and others).
- Nicknames so tied to one wrestler that they are never used as decorations (Nature Boy, Whipper, Yukon, Sputnik and others).
- Real promotions, their distinctive brand phrases and their acronyms.
- Real arenas, and the distinctive words of their names.
- Real events.
- Real promoters' surnames.
- Forbidden persona words: notorious historical figures, and the ethnic stage-persona words this generator never uses.

Matching is case-, accent- and punctuation-insensitive (`nameKey`). Full names and ring names are matched exactly. A ring name is also checked without its quoted nickname, as nickname plus surname, and without a leading title, so `"Killer" Walter Kowalski` is caught as "Killer Kowalski" and as "Walter Kowalski". Single and "The X" ring names are checked with and without "The".

**Ordinary names are unavoidable.** Any "John Smith" is a real person somewhere. The rule targets famous wrestling-world figures and real organizations, plus a set of very famous people of the era. Generators redraw on any match, and the tests sweep thousands of outputs against the lists. To extend coverage, add entries to the lists; duplicates are harmless.

## Sensitive content: choices for the designer

- **Foreign-menace heels (included, tasteful).** German-aristocrat personas ("Baron Kurt von Stahlberg") and Russian "Ivan" personas ("Ivan Sokolov") are invented names with no slurs. The German personas carry no Nazi references: Nazi-era names and words are on the forbidden list, and the persona surnames avoid real German nobility and generals. Russian gimmicks were more a 1960s Cold War staple, but "Ivan" heels did work the 1950s. Both are heel-only and make up about 10% of heel names. They can be switched off by setting `foreignMenace` to 0 in `RING_STYLE_WEIGHTS`.
- **Excluded gimmicks.** The generator never makes these, even though the era used them: Japanese "menace" heels (the post-war Mr. Moto and Tojo type), "Sheik" and Arab gimmicks, Native American "Chief" gimmicks and the "Indian strap match", hillbilly, "Gypsy" and Samurai personas. These names are on the forbidden-word list.
- **Ethnic nicknames (included, gated).** "Irish", "Dutch", "Swede" and "Frenchy" were affectionate and ubiquitous in the era. They are used only on people of that heritage. No derogatory ethnic nickname exists anywhere in the vocabulary.
- **Black American names.** See [Heritage pools](#heritage-pools-name-cultures). The pool is respectful and era-typical, with no gimmick tied to race.
- **Omitted on purpose.** "Rebel" and "Dixie", for their Confederate connotations; "Tobacco Road", for its derogatory poor-white connotation; tribal names as promotion descriptors; and "Stolen Valet" as a feud object.

## Nonsense guard

`formProblems(name)` rejects:
- empty names and leading, trailing or double spaces;
- unbalanced or empty quotes;
- words that are not capitalized, except the particles von, de, la, the, of, at and vs.;
- any repeated word, such as "Iron Iron" or "Thomas Thomas".

It allows McCarthy, O'Brien, DeLuca, LeBlanc, St., Mr. and Smilin'. Every generator checks its output with it, and every data list is tested against it.

## Uniqueness

`generateUnique…(rng, ctx, taken)` redraws deterministically until the name is new, comparing names with `nameKey`. Without the helper, a region produces its first exact repeat of a full name after a median of roughly 240–460 people. Among 300 people, 0–1 repeats occur, and the top surname is shared by 3–8 people (realistic: Smith and Johnson in the South). With the helper there are no repeats. Each major heritage alone yields about 7,000–8,700 distinct names in 10,000 draws. See the samples file for the exact figures.

## Known limitations

- **Missing heritages.** There are no pools yet for Cuban- and Puerto Rican-American (Tampa, Miami, New York), Filipino-American (California), Dutch (Michigan), Finnish (Upper Peninsula, Minnesota), Lebanese/Syrian, Basque (Idaho, Nevada) or Native American. In the 1950s many Native Americans had Anglo names, which the Anglo pool covers.
- **Least-sure data.** The Chinese-American heritage first names, Cantonese single and two-part given names, are the data I am least sure of. Most Chinese-American people draw American first names anyway (75%).
- **Approximate weights and tiers.** Regional weights and city tiers are approximate by design.
- **Blocklist coverage.** The blocklists are long but not exhaustive: obscure real wrestlers can still be reproduced by chance.
- **No family names.** There are no "Jr." or brother tags, so wrestling families still need wiring.
- **Venue capacity.** Capacity ranges are typical for each type and do not depend on the city.

## Extending to other eras and countries

- **Eras.** Add the era to `ERAS` in `types.ts`. Data entries can carry an `eras` tag: cultures, nicknames, titles, venue kinds, occasions and stipulations all honour it, and untagged entries apply to every era. Then:
  - add a row for the era to `REGION_CULTURE_WEIGHTS` (for example, more Mexican-American weight everywhere by the 1980s);
  - add the era to `RING_STYLE_WEIGHTS`;
  - add era-specific entries (1970s cage and bunkhouse matches, 1980s TV-era show words);
  - add new first-name pools if they are needed. A 1980s rookie is named for the 1960s, so the existing pools may need an era tag.
- **Countries.** Add a country dimension to the context (for example, `{ country: 'CA' | 'MX' | 'JP' }`) with its own region ids, culture weights, cities, descriptors, venue kinds (an Arena México-style "Arena" or a Japanese "Taiikukan") and blocklist entries. The grammar and helpers do not change.

## Integration notes (for the lead engineer)

- **Replacing `drawName`.** In `gen/world.ts`, replace `drawName` with `generateUniquePersonName(rng.talent, { era: '1950s', region }, names).full`. This changes how many draws the `talent` stream consumes, which shifts every downstream trait draw. Treat it as a breaking change: bump `ENGINE_VERSION` and regenerate the golden fixtures.
- **Using a separate stream.** Alternatively, draw names from a new named stream, appended to `STREAM_NAMES`, so that names never perturb talent. Because streams are seeded by name, adding one does not change the existing streams' sequences, but it does change the shape of the serialized world state. **This is what the game does (D118):** ring names come from the `naming` stream, and legal names stay on `talent`.
- **Wiring the other generators.** Ring names need an alignment from the character. Venues need the town's tier; the standard loop's fictional towns could be replaced by `drawCityLoop`.
- **Regenerating the samples.** `docs/naming-samples.md` is produced by `packages/engine/test/naming-samples.test.ts`, and `pnpm test` fails when it is stale. After changing any data list, run `WRITE_NAMING_SAMPLES=1 pnpm vitest run packages/engine/test/naming-samples.test.ts`.
