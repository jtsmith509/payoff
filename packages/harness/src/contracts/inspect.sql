-- Open snapshot.sqlite read-only with SQLite 3.38 or later. Amounts are cents.
-- These experiments overlap. Each path belongs to a separate simulated history.
SELECT (SELECT count(*) FROM ops) AS operations,
       (SELECT count(*) FROM points) AS checkpoints,
       count(*) AS private_rows, count(release) AS published_rows
FROM evidence;

-- Decisions, including the earlier raise and any agreement actually signed.
SELECT address, type, body->>'$.notice' AS warning, body->>'$.decision' AS choice,
       body->>'$.heldAtOpen' AS champion, body->>'$.from.guarantee' AS old_cents,
       body->>'$.event.payload.ask' AS ask_cents, body->>'$.event.payload.offer.guarantee' AS bid_cents,
       body->>'$.after.guarantee' AS effective_cents, body->>'$.after.points' AS points,
       body->>'$.after.endsWeek' AS expiry, body->>'$.replacement' AS signed
FROM evidence WHERE kind='action' AND body->>'$.worker'='C0023' ORDER BY n,pos;

-- Use ordered match, gate and ledger references for the final paid week.
SELECT address, type, body->>'$.day' AS day, body->>'$.matches[0]' AS worked,
       body->>'$.gateLine' AS gate_entry, body->>'$.authority' AS agreement,
       -(body->>'$.amount') AS earned_cents
FROM evidence WHERE kind='posting' AND address LIKE 'let_go/36/%'
 AND body->>'$.worker'='C0023' ORDER BY n,pos;

-- Distinguish the two reasons even when the last paycheck agrees.
SELECT address,type,body->>'$.id' AS occurrence,body->>'$.trigger' AS cause,
       body->>'$.prior' AS preceding_title_event,body->>'$.holder' AS holder
FROM evidence WHERE (address LIKE 'let_go/%' OR address LIKE 'refused/%')
 AND (kind IN ('title','exit') OR (kind='action' AND body->>'$.worker'='C0023'))
ORDER BY n,pos;

-- Compare ordinary exit, attributed exit without contacts and a named office.
SELECT g.address, g.body->>'$.u' AS draw, g.body->>'$.p' AS threshold,
       g.body->>'$.without' AS without_pressure, x.type, x.body->>'$.office' AS office,
       m.body->>'$.channel' AS channel, m.body->>'$.sender' AS sender
FROM evidence g
JOIN evidence x ON x.kind='exit' AND x.body->>'$.trigger'=g.body->>'$.id'
LEFT JOIN evidence m ON m.kind='claim' AND m.type='jumped' AND m.body->>'$.source'=x.body->>'$.id'
WHERE g.kind='risk' AND g.body->>'$.worker'='C0025' ORDER BY g.n;

-- Must be empty. Every contract charge must match the ordinary ledger by sequence,
-- amount and party, and must carry the terms used in that path's settled week.
SELECT p.address FROM evidence p JOIN evidence r ON p.n=r.n AND r.kind='result'
WHERE p.kind='posting' AND (
 NOT EXISTS (SELECT 1 FROM json_each(r.body,'$.ledger') l
  WHERE l.value->>'$.seq'=p.body->>'$.seq' AND l.value->>'$.party'=p.body->>'$.worker'
  AND l.value->>'$.account'=p.type AND l.value->>'$.amount'=p.body->>'$.amount')
 OR json_extract(r.body,'$.world.wrestlers.' || (p.body->>'$.worker') || '.deal.key')
    IS NOT p.body->>'$.deal.key'
);
