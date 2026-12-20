-- Private WH02 report, SQLite 3.38+. Run against snapshot.sqlite, opened read-only.
-- 1. The same label belongs to two hosts. Link money by recorded show, never by day.
SELECT s.body->>'host' AS host, s.body->>'alias' AS label, s.address AS held_show,
       s.body->>'event' AS native_event, p.body->>'$.origin.book' AS book,
       count(p.address) AS lines, sum(p.body->>'$.line.amount') AS net_cents
FROM evidence s LEFT JOIN evidence p
  ON p.kind='posting' AND p.body->>'$.origin.show'=s.address
WHERE s.kind='show' AND s.address LIKE 'main/%' AND s.body->>'alias'='W4-Sat'
GROUP BY s.address, book ORDER BY host;

-- 2. Start with the assignment. Even an empty canceled bill has a history.
WITH schedule AS (
  SELECT address, body->>'bill' AS bill, body->>'revision' AS rev,
         type AS action, body->>'status' AS status, body->'dates' AS dates
  FROM evidence WHERE kind='schedule'
)
SELECT s.bill, s.rev, s.action, s.status,
  (SELECT group_concat((value->>'day') || '@' || (value->>'townIndex'), ' ') FROM json_each(s.dates)) AS itinerary,
  (SELECT count(*) FROM evidence WHERE kind='card' AND body->>'schedule'=s.address) AS versions,
  (SELECT count(*) FROM evidence WHERE kind='check' AND body->>'schedule'=s.address) AS checks,
  (SELECT count(*) FROM evidence WHERE kind='show' AND body->>'schedule'=s.address) AS shows
FROM schedule s WHERE s.bill LIKE 'calendar/%' OR s.bill='edited/office-A/w4/big'
ORDER BY s.bill,s.rev;

-- 3. Follow the proposed opener's deletion, the temporary occupant and the new key.
SELECT e.type AS stage, e.body->>'id' AS version, i.value->>'key' AS opener,
       i.value->>'$.billing[0].name' AS first_name, e.body->>'$.closed[0]' AS retired,
       (SELECT count(*) FROM evidence WHERE kind='occurrence' AND body->>'booking'=i.value->>'key') AS eventual_uses
FROM evidence e JOIN json_each(e.body,'$.items') i
WHERE e.kind='card' AND e.body->>'bill'='remade/office-A/w4/big' AND i.value->>'alias'='C4-B-1'
ORDER BY e.n,e.pos;

-- 4. A replacement document starts new keys. Later edits carry those keys explicitly.
-- Only a lock has a recorded move draw. Earlier positions are not alternative draws.
SELECT e.type AS stage, e.body->>'schedule' AS revision, i.value->>'key' AS booking,
       i.value->>'alias' AS position, i.value->>'$.billing[1].name' AS opponent,
       m.value->>'minutes' AS minutes, d.body->>'input' AS actual_input, d.body->>'hit' AS hit
FROM evidence e JOIN json_each(e.body,'$.items') i
JOIN json_each(e.body,'$.card.matches') m ON m.value->>'id'=i.value->>'alias'
LEFT JOIN evidence d ON d.kind='draw' AND e.type='locked' AND d.body->>'person'='C0014'
  AND d.body->>'booking'=i.value->>'key'
WHERE e.kind='card' AND e.body->>'bill' IN ('main/office-A/w4/big','edited/office-A/w4/big')
  AND i.value->>'$.billing[0].person'='C0014'
ORDER BY e.n,e.pos;

-- 5. The tentpole fills big. Count the held matches via each show and booking.
SELECT a.body->>'slot' AS slot, a.body->>'kind' AS kind, c.body->>'$.card.id' AS card,
       count(DISTINCT s.address) AS shows, count(DISTINCT o.body->>'booking') AS bookings,
       count(o.address) AS performances
FROM evidence a LEFT JOIN evidence c ON c.kind='card' AND c.type='locked' AND c.body->>'schedule'=a.address
LEFT JOIN evidence s ON s.kind='show' AND s.body->>'lock'=c.address
LEFT JOIN evidence o ON o.kind='occurrence' AND o.type='match' AND o.body->>'show'=s.address
WHERE a.kind='schedule' AND a.body->>'week'=51
GROUP BY a.address ORDER BY slot;
