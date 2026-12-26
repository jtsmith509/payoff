/**
 * The game's mark (D249, backlog 217): the ticket, what every fan paid for. One drawing for the browser tab, a phone's
 * home screen, the picture sent with a link, the first thing the page shows, the title and Credits. The letters are Big
 * Shoulders Display at its heaviest (weight 900, SIL Open Font License), traced into outlines, so a tab or a picture needs
 * no typeface and the page doesn't carry a third weight for six letters. The holes are cut out of the paper, never painted
 * over it, so the ticket lies on anything. Payoff is the game; the promotion in it has its own mark (216).
 */
export const TICKET = { navy: '#14203c', cream: '#f4e8cf', red: '#b5372c', ink: '#f7ecd3' } as const;

/** Each letter on a 160-unit cap height, from its baseline up, and how far to the next. */
const LETTERS: Record<string, [outline: string, advance: number]> = {
  P: ['M8 0V-160H46.6Q69 -160 79 -150.9Q88.9 -141.9 89.6 -121Q89.9 -112.6 89.9 -105.4Q89.9 -98.2 89.6 -89.8Q88.9 -69 79 -59.9Q69 -50.8 46.6 -50.8H38V0ZM38 -77.2H46.6Q52.9 -77.2 56.1 -80.1Q59.3 -83 59.6 -88.2Q59.9 -93.1 60 -99.2Q60.1 -105.4 60 -111.6Q59.9 -117.7 59.6 -122.6Q59.3 -127.9 56.1 -130.8Q52.9 -133.6 46.6 -133.6H38Z', 94.1],
  A: ['M2 0 24.2 -160H71.4L93.6 0H62.8L59.4 -33.4H36.2L32.8 0ZM39 -59.8H56.6L53 -95.2L50.6 -133.6H45L42.6 -95.2Z', 95.6],
  Y: ['M31.5 0V-38.2L1.5 -160H32.1L40.7 -121.2L43.7 -74.2H49.3L52.3 -121.2L60.9 -160H91.5L61.5 -38.2V0Z', 93],
  O: ['M49.6 2Q27.6 2 17.8 -7.3Q7.9 -16.6 7.4 -38.2Q7.2 -48 7.1 -58.6Q7 -69.2 7 -80.1Q7 -91 7.1 -101.6Q7.2 -112.2 7.4 -122Q7.9 -143.5 17.8 -152.8Q27.6 -162 49.6 -162Q71.7 -162 81.3 -152.8Q90.9 -143.5 91.6 -122Q92 -112 92.2 -101.4Q92.4 -90.8 92.4 -80Q92.4 -69.1 92.2 -58.6Q92 -48 91.6 -38.2Q90.9 -16.6 81.3 -7.3Q71.7 2 49.6 2ZM49.6 -22.4Q55.5 -22.4 58.5 -25.1Q61.5 -27.7 61.6 -32.6Q62.1 -42.8 62.3 -55Q62.5 -67.2 62.5 -80.1Q62.5 -93 62.3 -105.2Q62.1 -117.4 61.6 -127.6Q61.5 -132.4 58.4 -135Q55.3 -137.6 49.6 -137.6Q43.9 -137.6 40.8 -135Q37.6 -132.4 37.4 -127.6Q37 -117.4 36.8 -105.2Q36.5 -93 36.5 -80.1Q36.5 -67.2 36.8 -55Q37 -42.8 37.4 -32.6Q37.6 -27.7 40.8 -25.1Q43.9 -22.4 49.6 -22.4Z', 99.3],
  F: ['M8 0V-160H77.2V-133.6H38V-94.6H75.2V-68.2H38V0Z', 81.2],
};

/** The word's outlines, starting at `x` on the baseline `y`, each letter `scale` times its drawn size. */
function letters(word: string, x: number, y: number, scale: number, track = 0): string {
  let at = 0;
  return `<g transform="translate(${x} ${y}) scale(${scale})">${[...word].map((c) => {
    const [d, w] = LETTERS[c]!, here = at;
    at += w + track;
    return `<path${here ? ` transform="translate(${Math.round(here * 10) / 10})"` : ''} d="${d}"/>`;
  }).join('')}</g>`;
}

/** A piece of card `w` by `h` with half-round holes of radius `r` down both sides, `step` apart and centred. */
export function punched(w: number, h: number, r: number, step: number): string {
  const n = Math.floor((h - 2 * r) / step) + 1, first = (h - (n - 1) * step) / 2;
  const down = Array.from({ length: n }, (_, i) => first + i * step);
  const arc = `a${r} ${r} 0 0 0 `;
  return `M0 0H${w}${down.map((y) => `V${y - r}${arc}0 ${2 * r}`).join('')}V${h}H0${[...down].reverse().map((y) => `V${y + r}${arc}0 ${-2 * r}`).join('')}Z`;
}

/** The wide ticket's two halves, 924 and 276 wide and 392 high: the name, and the stub somebody at the door tears off. */
export const TICKET_MAIN = [924, 392] as const, TICKET_STUB = [276, 392] as const;
export function ticketMain(cls = 'tk-main'): string {
  const [w, h] = TICKET_MAIN;
  return `<svg class="${cls}" viewBox="0 0 ${w} ${h}" aria-hidden="true" focusable="false"><path fill="${TICKET.cream}" d="${punched(w, h, 18, 54)}"/>`
    + `<path fill="${TICKET.red}" d="M32 40H${w - 32}V${h - 40}H32Z"/><g fill="${TICKET.ink}">${letters('PAYOFF', 51, 316, 1.5)}</g></svg>`;
}
export function ticketStub(cls = 'tk-stub-card'): string {
  const [w, h] = TICKET_STUB;
  return `<svg class="${cls}" viewBox="0 0 ${w} ${h}" aria-hidden="true" focusable="false"><path fill="${TICKET.cream}" d="${punched(w, h, 18, 54)}"/>`
    + `<path fill="none" stroke="${TICKET.red}" stroke-width="6" d="M39 50H${w - 39}V${h - 50}H39Z"/></svg>`;
}

/** The square ticket, tilted on navy, for anywhere 40 pixels or more: a home screen, a profile, the loading moment (`back: null`). */
export function ticketSquare(back: string | null = TICKET.navy): string {
  const card = punched(388, 300, 13, 42);
  const art = `<path fill="${TICKET.cream}" d="${card}"/><path fill="${TICKET.red}" d="M34 24H354V276H34Z"/><g fill="${TICKET.cream}">${letters('P', 119, 272, 1.53)}</g>`;
  return back === null
    ? `<svg xmlns="http://www.w3.org/2000/svg" class="tk-square" viewBox="-8 -8 404 316" aria-hidden="true" focusable="false">${art}</svg>`
    : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><path fill="${back}" d="M0 0H512V512H0Z"/><g transform="rotate(-10 256 256) translate(62 106)">${art}</g></svg>`;
}

/** A browser tab's: at 16 pixels the row of holes closes up, so it keeps one notch a side and a bigger letter. */
export function ticketTab(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path fill="${TICKET.cream}" d="M1 4H31V12.4a3.6 3.6 0 0 0 0 7.2V28H1V19.6a3.6 3.6 0 0 0 0-7.2Z"/>`
    + `<path fill="${TICKET.red}" d="M4.6 6.4H27.4V25.6H4.6Z"/><g fill="#fff6e2">${letters('P', 10.4, 25.2, .115)}</g></svg>`;
}

/**
 * What the page shows while it arrives: the ticket and a row of eight holes, one punched for each eighth of the game's
 * script that's here (`preload-page.ts`). It stays out of sight for the first second (page.html, `.ld`), so a quick visit
 * never sees it. `size` is how long the script's block is.
 */
export const LOADING_HOLES = 8;
export const loadingTicket = (size: number): string =>
  `<div class="ld" id="loading" role="status" data-size="${size}">${ticketSquare(null)}<span class="ld-holes" aria-hidden="true">${'<i></i>'.repeat(LOADING_HOLES)}</span><span class="visually-hidden">Loading the office…</span></div>`;
