-- Developer use only. SQLite 3.38+ in read-only mode. One trial per file.
-- 1. Rebuild coverage, including the last three dates without fabricating
-- a tour event. Missing evidence outside an established scope stays unknown.
WITH dates AS (
  SELECT d.pos, d.address, d.body ->> '$.day' AS day, d.body ->> '$.town' AS town,
         n.body ->> '$.held' AS held
  FROM evidence d
  JOIN evidence n ON n.kind = 'night' AND (n.body ->> '$.date') = d.address
  JOIN evidence e ON e.kind = 'event' AND e.type = 'show' AND e.address = (n.body ->> '$.held')
  WHERE d.kind = 'engagement'
), removals AS (
  SELECT r.body ->> '$.booking' AS booking, r.body ->> '$.removal.event' AS origin,
         a.pos AS start, b.pos AS last
  FROM evidence r
  JOIN dates a ON a.address = (r.body ->> '$.date')
  JOIN dates b ON b.address = (r.body ->> '$.removal.through')
  JOIN evidence e ON e.kind = 'event' AND e.type = 'match_dropped'
                  AND e.address = (r.body ->> '$.removal.event')
  WHERE r.kind = 'resolution' AND r.type = 'removed'
)
SELECT d.day, d.town, d.held, b.body ->> '$.plan.id' AS alias,
       CASE WHEN r.type = 'performed' AND m.origin IS NULL THEN 'performed'
            WHEN r.type = 'removed' AND d.pos = m.start THEN 'removed'
            WHEN r.address IS NULL AND d.pos > m.start THEN 'omitted'
            ELSE 'unknown' END AS status,
       m.origin, r.body ->> '$.performance.event' AS result,
       coalesce(json_array_length(r.body,'$.performance.credits'),0) AS credits
FROM dates d CROSS JOIN evidence b
LEFT JOIN evidence r ON r.kind = 'resolution' AND (r.body ->> '$.date') = d.address
                    AND (r.body ->> '$.booking') = b.address
LEFT JOIN removals m ON m.booking = b.address AND d.pos BETWEEN m.start AND m.last
WHERE b.kind = 'booking'
ORDER BY d.pos,b.pos;

-- 2. Who was booked, who actually appeared and who earned the win?
SELECT e.body ->> '$.day' AS day, b.body ->> '$.plan.id' AS alias,
       b.body ->> ('$.plan.wrestlers[' || c.key || ']') AS booked,
       c.value ->> '$.person' AS actual, e.address AS result,
       CASE WHEN (e.body ->> '$.payload.winnerId') IS NULL THEN e.body ->> '$.payload.finish'
            WHEN (c.value ->> '$.person') = (e.body ->> '$.payload.winnerId') THEN 'win'
            ELSE 'loss' END AS credit
FROM evidence r
JOIN evidence b ON b.kind = 'booking' AND b.address = (r.body ->> '$.booking')
JOIN evidence e ON e.kind = 'event' AND e.type = 'match_result'
                AND e.address = (r.body ->> '$.performance.event')
JOIN json_each(r.body,'$.performance.credits') c
WHERE r.kind = 'resolution'
ORDER BY e.pos,c.key;

-- 3. Show the actual side checks and link each carry to its first search.
-- A provisional release never grants a substitution or a match credit.
SELECT d.body ->> '$.day' AS day, r.body ->> '$.alias' AS alias, s.value ->> '$.side' AS side,
       s.value ->> '$.original' AS original, s.value ->> '$.cause' AS out_event,
       s.value ->> '$.use' AS outcome, s.value ->> '$.stoppedBy' AS stopped_by,
       s.value ->> '$.carry.origin' AS earlier_search, s.value ->> '$.carry.eligible' AS kept,
       s.value ->> '$.carry.cause' AS disqualifying_event, s.value ->> '$.search.id' AS fresh_search,
       s.value ->> '$.selection' AS selection, s.value ->> '$.change' AS confirmed
FROM evidence r JOIN evidence d ON d.address = (r.body ->> '$.date')
JOIN json_each(r.body,'$.sides') s
WHERE r.kind = 'resolution' AND (s.value ->> '$.use') <> 'original'
ORDER BY r.pos,s.key;

-- 4. Distinguish the person used for alignment from the opponent scored.
-- Empty and skipped tiers retain a null valuation rather than a zero.
SELECT r.body ->> '$.alias' AS alias, s.value ->> '$.original' AS unavailable,
       s.value ->> '$.search.other' AS alignment_opponent, s.value ->> '$.search.alignment' AS alignment,
       t.value ->> '$.name' AS tier, t.value ->> '$.state' AS state,
       v.value ->> '$.opponent' AS scoring_opponent, v.value ->> '$.person' AS candidate,
       v.value ->> '$.value' AS score, t.value ->> '$.pick' AS selected
FROM evidence r JOIN json_each(r.body,'$.sides') s
JOIN json_each(s.value,'$.search.tiers') t
LEFT JOIN json_each(t.value,'$.scores') v ON true
WHERE r.kind = 'resolution'
ORDER BY r.pos,s.key,t.key,v.key;
