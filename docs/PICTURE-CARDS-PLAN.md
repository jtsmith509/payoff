# Picture cards: who the promotion was selling (plan, D194)

**Status (2026-12-06): first pass built (I265): the opening series and the champion's card, in the Show File, the wrestler's file and the Books' checklist.** The designer proposed the cards as one of Payoff's signature pieces of paper. This plan checks the proposal against the game and sets the first pass.

**The idea.** Programs remember the night. Picture cards remember who the promotion was selling at the time. The fun is finding an April card billed "Captain Cliff Calder · Young Contender" beside the champion's card you earned for him a month later.

**Period precedent.** Chicago's Exhibit Supply Company sold wrestling picture cards from arcade machines in the 1950s, and Parkhurst issued a numbered wrestling set in 1954–55. For 1952, Payoff's cards are a fictional Harbor City Wrestling picture-card series handed out at selected Saturday shows, with a local sponsor's name on the back.

**Ready when:** a player who has seen a champion's card goes looking for that wrestler's first card, and finds it as it was printed.

## The card

- **The front, readable at thumbnail size:** one large portrait, a cream border, one ink per series, the ring name, and a small card number. Masks and silhouettes do most of the work. The lettering stays crisp; the portrait carries the coarse print texture. Drawn for about 128 × 176 pixels, with a larger view on a click.
- **The back, in the promotion's public voice:** the billed hometown, height and weight, a two-sentence pitch, the issue date, the series and number, and the sponsor's line. A card can call Calder "the fighting pride of Newport News"; his private talent file is where the office rates his ring work F+.
- **As issued, for good.** A card keeps its name, billing, pitch and portrait as printed. A later turn, a new ring name or a lost belt doesn't change it; that makes the old card a better souvenir.

## When the printer has a reason

- **The opening series:** six wrestlers, at the run's first Saturday: the six the promotion bills highest that night (the advertised bouts, then Star Power), numbered 1–6.
- **A champion's card:** when someone wins the belt, the next Saturday's issue is his champion's card (the first pass's variant).
- **Later issues, all built now:** a two-shot of the marquee rivals at the Lamplight Classic and a new portrait after a wrestler changes his billing (a turn or a new ring name), both in Version 339 (I472); a guest card for a visiting star (Three Saturdays, D192: Jack Vane's guest card and the local's next card).

## Where the player finds them

- **The Show File:** a Saturday that issued a card has a **Picture card** among its printed pieces, beside the poster, handbill, ticket, program and ad.
- **The wrestler's file:** his printings, oldest first, each opening large.
- **The printer's checklist:** the series in number order, issued cards shown, gaps left blank; it doubles as the collection.
- The player is given each card when it's issued; collecting follows the season played.

## What's in the game today

Checked against `fa2f17d`:
- **The wrestler's profile** (`wrestlerProfile`, `gen/profile.ts`): the billed hometown ("Parts Unknown" under a mask), height, weight, weight class, a role label and one or two program sentences, all stable per wrestler and seed. The card's back is drawn from these, in the program's voice.
- **Portraits** (`art.ts`): `portraitSvg` (the pixel headshot, with masks), `inkPortraitSvg` (two inks on a tighter crop, already used for the show bill and the paper), and `championPhotoSvg` (the champion with the belt over his shoulder, D167).
- **The Show File** (`showFile`, D152, D170, D171): tabs of printed pieces for each big show, kept per week.
- **The record book** (D162): title reigns with their start weeks, so the champion's card knows its reign.
- **Saves:** page facts that must stay as they were (the bill as advertised, the run record) are written into the save when they happen; a save rebuilt on a later version replays its weeks and writes them again.

## The first pass

1. **The series and the card's record.** `cards` in the save: each issued card's number, series, week and date, the wrestler's id and everything printed (billed name, role line, hometown, height, weight, pitch, portrait options, and for a champion's card the title's name). Issued from the run's first Saturday report (six cards) and from the first Saturday report after a title change (one champion's card). An older save issues its opening series at its next Saturday.
2. **The card's art.** The front and back as above, in the series' ink on cream; the champion's variant uses the belt-over-shoulder portrait and the title's name across the foot.
3. **Where it shows:** the Show File's Picture card piece, the wrestler's printings, and the printer's checklist (from the Books' Records section).
4. **Tests:** a unit test that a printed card never changes after a turn or a new ring name; a browser check that the opening Saturday issues six, that a new champion's card appears the Saturday after the belt changes hands, and that his earlier card is still in his file as printed.

**The first pass's test** (the designer's): does the player go looking for Calder's first card after seeing his champion edition?

## Choices taken (the designer's proposal; say if any should change)

- **Every scenario gets the series.** It's page and paper only; no simulation rule changes.
- **The sponsor:** a fictional local business, one per run, drawn from the town's names.
- **One series ink per year,** so a second year's cards look like a new issue.
