-- Private study data only. Open the verified export read-only with SQLite
-- supporting JSON functions. None of these queries implements player access.

-- 1. Follow the accepted card through the gate, the performed bout and
-- the queued cost. An equal price cannot redirect this join.
WITH s AS (SELECT type, body FROM evidence WHERE kind = 'source')
SELECT a.address AS card_answer, p.body ->> '$.booking' AS booking,
       h.body ->> '$.answer' AS refusal_answer, g.body ->> '$.event' AS gate,
       b.body ->> '$.event' AS result, d.body ->> '$.event' AS deviation,
       i.body ->> '$.pending.incident' AS incident, r.body ->> '$.answer' AS remedy_answer,
       c.body ->> '$.charge' AS charge, l.address AS posting, l.body ->> '$.amount' AS cents
FROM s p
JOIN evidence a ON a.address = (p.body ->> '$.answer') AND a.kind = 'action'
JOIN s h ON h.type = 'hold' AND (p.body ->> '$.booking') = (h.body ->> '$.booking')
JOIN s g ON g.type = 'gate' AND (g.body ->> '$.hold') = (h.body ->> '$.hold')
JOIN s b ON b.type = 'bout' AND (b.body ->> '$.booking') = (g.body ->> '$.booking')
JOIN s d ON d.type = 'deviation' AND (d.body ->> '$.bout') = (b.body ->> '$.bout')
JOIN s i ON i.type = 'incident' AND (i.body ->> '$.bout') = (b.body ->> '$.bout')
JOIN s r ON r.type = 'remedy' AND (r.body ->> '$.case') = (i.body ->> '$.case')
JOIN s c ON c.type = 'charge' AND (c.body ->> '$.action') = (r.body ->> '$.action')
                           AND (c.body ->> '$.case') = (r.body ->> '$.case')
JOIN s x ON x.type = 'post' AND (x.body ->> '$.charge') = (c.body ->> '$.charge')
JOIN evidence l ON l.kind = 'posting' AND l.address = 'L' || (x.body ->> '$.seq')
WHERE p.type = 'plan';

-- 2. Which deliveries actually entered the recovery offer, and in what order?
-- d.n is the routing batch. The delivery clock can be a later week.
SELECT j.key AS ordinal, d.n AS routed_week, d.body ->> '$.deliveredWeek' AS available_week,
       d.body ->> '$.deliveredPhase' AS phase, d.type AS channel,
       d.body ->> '$.recipient' AS recipient, f.address AS fact, f.type AS claim
FROM evidence r, json_each(r.body,'$.items') j
JOIN evidence d ON d.kind = 'delivery' AND d.address = j.value
JOIN evidence f ON f.kind = 'fact' AND f.address = (d.body ->> '$.factRef')
WHERE r.kind = 'source' AND r.type = 'remedy'
ORDER BY j.key;

-- 3. Compare suspension status and the official weekly count against actual matches.
SELECT w.n, w.body ->> '$.state.status' AS status, w.body ->> '$.state.remaining' AS counter,
       w.body ->> '$.state.appearances' AS appearances,
       (SELECT count(*) FROM evidence m, json_each(m.body,'$.participants') who
        WHERE m.n = w.n AND m.kind = 'event' AND m.type = 'match_result' AND who.value = 'C0034') AS results
FROM evidence w WHERE w.kind = 'weekly' AND w.n BETWEEN 22 AND 26 ORDER BY w.n;

-- 4. Real account and alternatives considered by the owner. The first two
-- rows are what-if calculations only. No investigative finding was delivered.
SELECT j.value ->> '$.account' AS report, j.value ->> '$.finding' AS hypothetical,
       j.value ->> '$.probability' AS belief
FROM evidence e, json_each(e.body,'$.beliefs') j
WHERE e.kind = 'source' AND e.type = 'ownerPolicy'
ORDER BY j.key;

