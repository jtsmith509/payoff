/** Why the engine refused a week, in the player's words: no "tick:" prefix, no bout ids (BACKLOG 91). */
const Cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);

export const plainRejection = (message: string): string =>
  message.replace(/^tick: /, '').replace(/(^|; )\w+(?:-\w+)*-S?\d+: /g, '$1').split('; ').map((x) => Cap(x)).join('. ');

/** The alert when a hand-off can't go through: the reason as a sentence, then that nothing changed. */
export const handoffAlert = (message: string): string => {
  const why = plainRejection(message);
  return `${/[.!?]$/.test(why) ? why : `${why}.`} Nothing was handed off; your cards are as you left them.`;
};
