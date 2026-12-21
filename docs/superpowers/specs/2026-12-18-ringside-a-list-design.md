# Ringside A list (A03, A04, A06): design

Source: the Ringside audit (`PAYOFF-Next-Round.md` lines 50–53, `Ringside-Audit.pdf` page 8). Ships as Version 233.

## Why

The audit's A list is three places where Home talks over the player or hides what matters:

- **A03.** A Save As success stays on screen for the rest of the career. The notice outlives the action that caused it.
- **A04.** The belt letter is an optional invitation. It is filed under "Needs your answer", next to letters the week can't run without, and on a phone it is only reachable under More.
- **A06.** The road turn at the top of the week names the town in a caption. On a phone it shrinks to a one-line "Open" fold, so the next town, day and hall are hidden behind a second button. Some of Home's links are too small to tap.

## Goals

1. A success notice is heard once and gone at the next screen or week. A warning stays until it is dealt with.
2. A new invitation is visible on Home, phone included, once. It never blocks the week. It lives under **Invitations** in the Inbox.
3. The week's first screen shows a painted road sign with the next town, day and hall. The week button stays the one primary action.
4. Home's and the card's tap targets reach 44×44.

## Non-goals

- No bell times. The game has no bell-time data and none will be invented.
- No new letters or awards. The belt letter's rewards don't change.
- No redesign of the Inbox beyond the new group.
- The B list, and copy releases 2 and 3, come later.

## Anti-goals

- An invitation that reads like a duty: a "needs your answer" badge, a count on the week button, or a blocked week.
- An award granted twice because a letter was reopened.
- A second competing primary button on the week's first screen.
- A screen reader hearing the same success on every re-render.

## Approaches considered

**A04, where the letter shows on Home** (owner picked the first):
- *Envelope tile (picked).* A folded-envelope tile takes the Hottest feud tile's slot until the letter is opened once. It uses space that was showing feud information already shown in the face-off, and it is visible on a phone.
- *Strip above the big panel.* More prominent, but it competes with the road sign for the same slot.
- *Row in the calls list.* Easy to find, but it puts an optional invitation among duties.

**A06, where the sign lives** (owner picked the first):
- *Same strip, fuller sign (picked).* Keep the road scene where it is and make its painted sign carry the facts.
- A separate sign card, or a sign inside the week button: both add a second thing to read or press.

**A03** (my call, stated to the owner): scope success by screen and week; keep warnings until dismissed or the week runs. A timed fade was set aside because it can vanish before it is read.

## Design

### A03: notices scoped to the action

- A notice has a kind: **success** (Save As worked) or **warning** (no room to save, a rebuilt save, dropped wrestlers on load).
- **Success** shows on the screen where it happened. It is gone after the next screen change or the next week, whichever comes first. A screen reader hears it once: re-renders of the same screen don't announce it again.
- **Warning** stays across screens until the player dismisses it, or the next week runs. It has a Dismiss button with a 44×44 target. Focus moves sensibly after dismiss (to the main heading), never to the top of the document.
- Starting a new career or loading still clears any notice, as now.
- Old saves are unaffected: the notice is not saved.

### A04: the belt letter on Home, Invitations in the Inbox

- **Envelope tile.** While the belt letter is open (not filed, not earned) and the player has not yet opened it, Home's tiles row shows a folded-envelope tile in place of the Hottest feud tile:
  - eyebrow: `A letter from Stan` (Stan is the booker, fixed male character; the booker's name comes from the game, not a literal);
  - title: the letter's heading, e.g. `A belt for Harbor City?`;
  - action: `Read it`, which opens the letter in the Inbox with focus on it.
- Opening the letter, from the tile or from the Inbox, marks it seen. From then on the tile is gone and the Hottest feud tile is back.
- The seen mark is saved in the promotion record (`PromoRecord.letter`, which already has room for a state). An old save with an open letter shows the tile once.
- **Invitations.** The Inbox gets a third group, `Invitations`, between `Needs your answer` and `Earlier`. The belt letter (open, filed or earned) and Stan's proposal letter go there and never under `Needs your answer`. The belt letter's row badge stays `When you're ready`, not `Answer owed`. The group shows only when it has a letter.
- **Never blocks.** The belt letter is never owed, never counted on the week button, and the week runs with it unanswered.
- **Never twice.** Pressing Play, Carry on, or reopening a filed letter grants nothing new. Carry on files it (as now); reopening a filed letter shows the filed stamp.
- On a phone the tile appears in the same tiles row; the Inbox stays under More.

### A06: the painted road sign

- The road turn stays at the top of the week's first screen, in the same strip, whenever it shows now.
- The painted sign in the road scene reads three lines: the **day**, the **town**, and the **hall** (venue) of the next stop, e.g. `TUESDAY / ASHTON / Grange Hall`. Long town or hall names shrink or wrap to stay on the sign at 320 px.
- Under the scene, one line: `On the road · Week N · Tue–Fri · 4 towns` (the week's span and the number of towns).
- On a phone (the 640 px rule) the scene shows as a short painted banner with the sign, not as a one-line `· Open` fold button.
- The road turn is not a button and has no `Open` action. The week button stays the one primary action on the screen.
- The sign words are real text for screen readers (the figure has a text caption giving day, town and hall), not only paint.
- Where art is plain (no painted scenes), the caption carries the same facts.

### Tap areas

- On Home and the card, every interactive control (the `Open bout` link, chips that open files, tile actions, Dismiss, the envelope tile) has a hit area of at least 44×44 CSS px, without changing how the text looks.
- Checked in the browser at 320, 390 and 430 px wide: no target smaller than 44×44, none overlapping, no horizontal scroll; keyboard focus visible on each; at 200% text size nothing overlaps; closing an opened file or letter returns focus to the control that opened it.

## Constraints

- No "his/her/him/himself" for wrestlers. Stan may be "he".
- 1952 words: never "taped", "audition", "pilot fee" or "episode".
- Minus sign in copy is U+2212.
- Existing browser checks that assert the road fold line (`On the road: … · Open`) migrate to the banner.

## Left to the builder

- How the success notice avoids re-announcing (for example, a live region updated once rather than re-rendered).
- The envelope tile's drawing, in the house style of the existing tiles.
- How the sign text fits (font size steps or wrap), as long as nothing is clipped at 320 px.
- Which CSS technique gives the 44×44 hit areas (padding, pseudo-element, min-size).
