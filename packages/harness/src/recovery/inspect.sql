-- Private data. Open only these study snapshots, read-only.
SELECT kind, count(*) AS records, count(release) AS published FROM evidence GROUP BY kind ORDER BY kind;

-- The same second authorization, four continuations.
SELECT r.address, json_extract(r.body,'$.key') AS inquiry,
 json_array_length(t.body,'$.room') AS reactions,
 json_extract(r.body,'$.finding.offset') AS info_words_used,
 round(json_extract(r.body,'$.finding.sample'),6) AS sample,
 json_extract(r.body,'$.finding.account') AS account,
 json_extract(r.body,'$.finding.correct') AS correct
FROM evidence r JOIN evidence t ON r.n=t.n AND t.kind='trace'
WHERE r.kind='resolution' AND json_extract(r.body,'$.subject')='W09' AND r.n<=12 ORDER BY r.n;

-- Restricted history of the overwritten issue and the accepted finding.
SELECT address,kind,coalesce(json_extract(body,'$.account'),json_extract(body,'$.finding.account')) AS account
FROM evidence WHERE address LIKE 'edit/25/%' AND kind IN ('discarded','resolution')
 AND json_extract(body,'$.subject')='W09' ORDER BY pos;

-- Decisions for the town when a wrestler retired.
SELECT address,json_extract(body,'$.outcome') AS result,json_extract(body,'$.town') AS town,
 json_extract(body,'$.cost.amount') AS charge_cents FROM evidence
 WHERE kind='remedy' AND json_extract(body,'$.outcome')='offenders_gone' ORDER BY n;

-- Follow two equal charges to two different postings.
SELECT r.address, json_extract(r.body,'$.incident') AS incident, p.address AS receipt,
 json_extract(p.body,'$.townId') AS town,json_extract(p.body,'$.amount') AS cents
FROM evidence r JOIN evidence p ON p.address=json_extract(r.body,'$.cost.posting') AND p.n=r.n
WHERE r.kind='remedy' AND r.address LIKE 'overlap/%' ORDER BY r.pos;

-- Events after a fold, and the one-cent difference that prevents closure.
SELECT json_extract(q.body,'$.key') AS scenario,json_extract(r.body,'$.summary.closingCash') AS cash_cents,
 json_extract(r.body,'$.world.status') AS status,json_array_length(w.body,'$.open') AS pending,
 (SELECT count(*) FROM evidence c WHERE c.n=w.n AND c.kind='closure') AS closed
FROM evidence r JOIN evidence w ON r.n=w.n AND w.kind='week' JOIN points q ON q.n=w.n
WHERE r.kind='result' AND (json_extract(r.body,'$.summary.folded') OR w.address='foldZero/24/week') ORDER BY w.n;

-- An archive must outlive the eight-week inbox.
SELECT w.address,json_extract(w.body,'$.inbox') AS current_items,
 (SELECT count(*) FROM evidence d WHERE d.kind='delivery' AND d.address LIKE 'expire/%' AND d.n<=w.n) AS recorded_items
FROM evidence w WHERE w.kind='week' AND w.address LIKE 'expire/%' ORDER BY w.n;
