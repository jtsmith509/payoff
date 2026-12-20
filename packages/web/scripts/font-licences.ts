/** Group notices by the complete, byte-identical licence that follows them. Unknown formats stay intact. */
export function fontLicences(files: string[]): string {
  const groups = new Map<string, string[]>();
  for (const file of files) {
    const at = file.search(/^-+\r?\nSIL OPEN FONT LICENSE /m);
    const terms = at < 0 ? '' : file.slice(at);
    const names = groups.get(terms) ?? [];
    names.push(at < 0 ? file : file.slice(0, at).trimEnd());
    groups.set(terms, names);
  }
  return [...groups].map(([terms, names]) => [...names, terms].join('\n\n')).join('\n\n----\n\n');
}
