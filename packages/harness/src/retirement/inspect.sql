-- Open snapshot.sqlite read-only with SQLite 3.38+. Money is in cents.
-- Weeks overlap. Native event and person IDs are local to each path.
SELECT (SELECT count(*) FROM ops) AS operations,
       (SELECT count(*) FROM points) AS checkpoints,
       count(*) AS private_rows, count(release) AS published_rows
FROM evidence;

-- A failed injury test, a private weekly decision and a draw never taken are distinct.
SELECT kind,type,count(*) AS records FROM evidence
WHERE kind IN ('check','drift','gate','exit','title')
GROUP BY kind,type ORDER BY kind,type;

-- Final work and observed source. The controlled rebound crosses, then closes above the edge.
SELECT f.address,f.body->>'$.name' AS wrestler,f.body->>'$.reason' AS cause,
       f.body->>'$.opening' AS opening,f.body->>'$.close' AS closing,
       f.body->>'$.retirement' AS retiring,f.body->>'$.departure' AS leaving,
       json_array_length(f.body,'$.work') AS worked,f.body->>'$.earned' AS earned_cents,
       f.body->>'$.trigger' AS trigger
FROM evidence f WHERE f.kind='focus' AND (f.body->>'$.reason' IS NOT NULL OR
 f.address IN ('equal/40/focus','return/40/focus','minor/11/focus')) ORDER BY f.n;

-- Trace the actual exit, the immediate end of the reign and the next winning match.
SELECT x.address, x.body->>'$.trigger' AS earlier_cause, x.body->>'$.competing' AS competing,
       v.body->>'$.id' AS vacancy,v.body->>'$.event.payload.reason' AS reason,
       round(v.body->>'$.transition.before.prestige',3) AS before,
       round(v.body->>'$.transition.after.prestige',3) AS after,
       s.body->>'$.trigger' AS successor_bout, s.body->>'$.event.payload.to' AS successor
FROM evidence x JOIN evidence v ON v.type='title_vacated' AND v.body->>'$.trigger'=x.body->>'$.id'
LEFT JOIN evidence s ON s.type='title_change' AND s.body->>'$.previousVacancy'=v.body->>'$.id'
WHERE x.kind='exit' ORDER BY x.n;

-- Public eligibility, office evidence and an issued sports page have distinct dates.
SELECT address,type,body->>'$.fact.audience' AS audience,body->>'$.fact.week' AS occurred,
       body->>'$.documents[0].channel' AS channel, body->>'$.documents[0].deliveredWeek' AS delivery
FROM evidence WHERE kind='claim' AND address LIKE 'injury/%'
 AND type IN ('injury_report','injured_in_match','match_dropped','retirement','title_vacated','title_change')
ORDER BY n,pos;

-- The two pending flags have precedence. Check for a second exit, a missing retirement,
-- an invented departure sample or an exit in the wrong simulated week. Expect no rows.
SELECT d.address FROM evidence d
JOIN evidence g ON g.n=d.n AND g.kind='gate' AND g.body->>'$.worker'=d.body->>'$.worker'
WHERE d.kind='drift' AND d.body->>'$.decision.pendingAfter'=1 AND
 (g.type<>'retirement' OR g.body->>'$.draw' IS NOT NULL OR
 (SELECT count(*) FROM evidence x WHERE x.n=d.n+1 AND x.kind='exit'
    AND x.body->>'$.worker'=d.body->>'$.worker')<>1 OR
 NOT EXISTS (SELECT 1 FROM evidence x WHERE x.n=d.n+1 AND x.kind='exit' AND x.type='retirement'
    AND x.body->>'$.trigger'=d.body->>'$.trigger' AND x.body->>'$.worker'=d.body->>'$.worker'));
