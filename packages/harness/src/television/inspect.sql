-- Private study only. Use snapshot.sqlite read-only. Monetary amounts are in cents.
SELECT kind,count(*) AS records,count(release) AS published FROM evidence GROUP BY kind ORDER BY kind;

-- A counter result and the later signed offer can disagree.
SELECT substr(a.address,1,instr(a.address,'/')-1) AS scenario,
 json_extract(a.body,'$.payload.term') AS term, json_extract(a.body,'$.payload.score') AS score,
 json_extract(a.body,'$.payload.bar') AS threshold,json_extract(a.body,'$.payload.agreed') AS agreed,
 json_extract(t.body,'$.offer') AS signed_version
FROM evidence a JOIN evidence t ON t.n=a.n+1 AND t.kind='terms'
WHERE a.kind='action' AND a.type='tv_bid_answer' ORDER BY a.n;

-- The current broadcast and the added Saturday use different agreements.
SELECT a.type, json_extract(a.body,'$.terms') AS agreement, json_extract(a.body,'$.decision') AS owner_reply
FROM evidence a JOIN points p USING(n)
WHERE json_extract(p.body,'$.key')='earlier/41' AND a.kind='action' ORDER BY a.pos;

-- Exposure affects the new town's gate. Attendance uses knowledge at the start of the week.
SELECT address,json_extract(body,'$.scheduledBy') AS booked_by,json_extract(body,'$.attendance') AS tickets,
 json_extract(body,'$.gate') AS gate_cents,json_extract(body,'$.posting') AS posted
FROM evidence WHERE kind='market' ORDER BY n;

-- Net from actual TV lines only.
SELECT substr(address,1,instr(address,'/')-1) AS scenario,
 count(*) AS postings, sum(json_extract(body,'$.line.amount')) AS net_cents
FROM evidence WHERE kind='charge' GROUP BY scenario ORDER BY scenario;

-- Why the review can have a score even before the counted weeks.
SELECT address,json_extract(body,'$.counted') AS counted_weeks,json_extract(body,'$.used') AS evaluated_weeks,
 json_extract(body,'$.verdict.score') AS score,json_extract(body,'$.verdict.ok') AS passed
FROM evidence WHERE kind='review' ORDER BY n;

-- An explicit local reply is distinct from the deadline default.
SELECT address,json_extract(body,'$.payload.answered') AS explicit_answer,json_extract(body,'$.decision') AS decision
FROM evidence WHERE kind='action' AND type IN ('tv_answer','tv_bid_choice')
 AND (json_extract(body,'$.payload.offer')='local' OR json_extract(body,'$.payload.accepted')=0) ORDER BY n;

-- Every TV posting needs an airing under the matching agreement. Expect zero rows.
SELECT c.address FROM evidence c LEFT JOIN evidence b ON b.kind='broadcast' AND c.n=b.n
 AND json_extract(c.body,'$.broadcast')=json_extract(b.body,'$.id')
 AND json_extract(c.body,'$.terms')=json_extract(b.body,'$.terms')
WHERE c.kind='charge' AND b.n IS NULL;
