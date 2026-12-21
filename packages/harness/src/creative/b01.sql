-- SQLite 3.38+. Use a read-only copy of snapshot.sqlite.
-- The resolver witness in sources.json is checked separately by verify.py.
SELECT (SELECT count(*) FROM ops) AS operations,
       (SELECT count(*) FROM points) AS checkpoints,
       count(*) AS private_rows, count(release) AS published_rows
FROM evidence;

-- Local disagreement screen. A coherent false pair can pass this query.
WITH traces AS (
  SELECT n, j.value->>'$.event' AS event_id, j.value->'$.m' AS m
  FROM evidence, json_each(body,'$.matches') AS j WHERE kind='trace'
), results AS (
  SELECT n, j.value->>'$.id' AS event_id, j.value->'$.payload.booked' AS plan
  FROM evidence, json_each(body,'$.events') AS j
  WHERE kind='result' AND j.value->>'$.type'='match_result'
)
SELECT count(*) AS held,
       sum((m->>'$.plannedWinner') IS NOT (plan->>'$.winner')
           OR (m->>'$.finish') IS NOT (plan->>'$.finish')
           OR (m->>'$.minutes') IS NOT (plan->>'$.minutes')) AS contradictions
FROM traces JOIN results USING (n,event_id);

-- Submitted choice, after refusals, on the night, then actual finish.
WITH occurrences AS (
  SELECT n, substr(address,1,length(address)-7) AS path,
         j.value->>'$.day' AS day, j.value->>'$.id' AS event_id, j.value->'$.payload' AS p
  FROM evidence, json_each(body,'$.events') AS j
  WHERE kind='result' AND j.value->>'$.type'='match_result'
), examples AS (
  SELECT *, CASE p->>'$.cardKind' WHEN 'loop' THEN 'loop' ELSE 'big' END AS slot
  FROM occurrences WHERE (path='feud/17' AND event_id='E1129')
    OR (path='replacement/14' AND p->>'$.matchId'='C14-L-2')
    OR (path='vacant/23' AND p->>'$.matchId'='C23-L-6')
    OR (path='incident/21' AND event_id='E1291')
)
SELECT x.path, day, event_id, p->>'$.matchId' AS bout,
       a.value->>'$.plannedWinner' AS submitted, a.value->>'$.finish' AS requested,
       b.value->>'$.plannedWinner' AS locked, b.value->>'$.finish' AS locked_finish,
       p->>'$.booked.winner' AS nightly, p->>'$.booked.finish' AS nightly_finish,
       p->>'$.winnerId' AS actual, p->>'$.finish' AS result
FROM examples x
JOIN evidence s ON s.n=x.n AND s.kind='session'
JOIN evidence r ON r.n=x.n AND r.kind='result'
JOIN json_each(s.body,'$.answers.cards.'||slot||'.matches') a ON a.value->>'$.id'=p->>'$.matchId'
JOIN json_each(r.body,'$.summary.cards.'||slot||'.matches') b ON b.value->>'$.id'=p->>'$.matchId'
ORDER BY x.n, CAST(substr(event_id,2) AS INTEGER);
