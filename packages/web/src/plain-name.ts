/**
 * A name or line as it reads inside someone's quoted words (Polish Audit release 1): a nickname's straight quotes would
 * sit inside the speaker's curly ones, so they go and the nickname reads plain ("Sunny" Sam Hale → Sunny Sam Hale).
 */
export function plainName(text: string): string {
  return text.replace(/"([^"]+)"/g, '$1');
}
