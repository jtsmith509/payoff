/**
 * The closed Office as a report (audit pass 2): once the week's Office is settled, it reads as what was decided, one
 * row per decision, stamped APPROVED. Nothing decided, no row. Pure, so the order and the empty cases are tested.
 */

/** One line of the report: what was decided, in the Office's words. */
export interface ReportRow { label: string; text: string }

/** The report's rows, in the Office's own order; a blank string or an empty list is left out. */
export function officeReportRows(x: { tickets: string; signed?: string; released?: string; turned?: string[]; raises?: string[]; december?: string; announced?: string; television?: string }): ReportRow[] {
  const rows: Array<[string, string | undefined]> = [
    ['Tickets', x.tickets], ['Signed', x.signed], ['Released', x.released], ['Turned', x.turned?.join(', ')], ['Raises', x.raises?.join(', ')],
    ['December', x.december], ['Announced', x.announced], ['Television', x.television],
  ];
  return rows.filter((r): r is [string, string] => !!r[1]).map(([label, text]) => ({ label, text }));
}
