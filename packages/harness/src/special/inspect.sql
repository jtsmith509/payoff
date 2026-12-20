-- Private review only. Open snapshot.sqlite read-only. Ledger amounts are signed cents.
SELECT kind,count(*) AS records,count(release) AS published FROM evidence GROUP BY kind ORDER BY kind;

-- The fee and the loss are separate facts.
SELECT v.address,json_extract(v.body,'$.answer.local') AS requested,
 json_extract(v.body,'$.answer.agreed') AS approved,json_extract(m.body,'$.opponent') AS opponent,
 json_extract(m.body,'$.winner') AS winner,json_extract(v.body,'$.fee.bonus') AS bonus,
 json_extract(p.body,'$.line.amount') AS payment
FROM evidence v JOIN evidence m ON v.n=m.n AND m.kind='meeting'
 JOIN evidence p ON p.address=json_extract(v.body,'$.fee.posting')
WHERE v.kind='visit' AND (v.address='plain/27/visit' OR json_type(v.body,'$.answer')='object') ORDER BY v.n;

-- The net spent on the build and the remaining budget.
SELECT b.address, json_extract(b.body,'$.net') AS spent, json_extract(b.body,'$.effect') AS effective,
 json_extract(s.body,'$.cancelled') AS cancelled,json_extract(s.body,'$.prepaid') AS lost,
 json_extract(s.body,'$.net') AS show_net,json_array_length(s.body,'$.posts') AS night_postings
FROM evidence b JOIN evidence s ON s.n=b.n AND s.type='tentpole' WHERE b.kind='budget' ORDER BY b.n;

SELECT address,json_extract(body,'$.revision.paid') AS paid,json_extract(body,'$.revision.refund') AS refund,
 json_extract(body,'$.effect') AS remaining,json_array_length(body,'$.revision.posts') AS postings
FROM evidence WHERE kind='budget' AND json_type(body,'$.revision')='object' ORDER BY n;

SELECT address,json_extract(body,'$.opening') AS opening,json_extract(body,'$.available') AS before_hiring,
 json_extract(body,'$.closing') AS carried,json_extract(body,'$.exits[0].leaving') AS leaving,
 json_extract(body,'$.moves') AS noncash_entries
FROM evidence WHERE kind='allowance' AND json_type(body,'$.opening')='integer' ORDER BY n;

-- Each modeled duty has one fulfillment and one actual payment.
SELECT d.type, count(*) AS duties, count(distinct p.address) AS paid,
 sum(json_extract(p.body,'$.line.amount')+json_extract(a.body,'$.amount')) AS difference
FROM evidence d LEFT JOIN evidence a ON a.address=d.address||'/paid' AND a.n=d.n
 LEFT JOIN evidence p ON p.address=json_extract(a.body,'$.posting') AND json_extract(p.body,'$.cause')=d.address
WHERE d.kind='obligation' GROUP BY d.type ORDER BY d.type;

-- Positive fee and negative eligibility evidence in the same touring week.
SELECT json_extract(t.value,'$.day') AS night,json_extract(t.value,'$.paid') AS already_paid
FROM evidence v, json_each(v.body,'$.checks') t WHERE v.address='road/1/visit' ORDER BY t.key;
