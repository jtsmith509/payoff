-- Open snapshot.sqlite read-only using SQLite 3.38+ with JSON.
-- The path is part of every identity. Weeks overlap across alternatives.
SELECT (SELECT count(*) FROM ops) AS operations,
       count(*) AS records,count(release) AS published FROM evidence;

-- Each promo's one weekly effect. NULL and a measured zero differ.
SELECT address, json_extract(body,'$.slot') AS booking,
       json_extract(body,'$.raw.nights') AS ran,
       json_extract(body,'$.count') AS qualifying_dates,
       round(json_extract(body,'$.raw.opened'),6) AS mean_stars,
       json_extract(body,'$.raw.feud') AS feud,
       round(json_extract(body,'$.raw.starPower'),6) AS speaker_change,
       json_array_length(body,'$.towns') AS towns
FROM evidence WHERE kind='effect' ORDER BY n,pos;

-- One row per actual first bout, even when more than one promo earns credit.
SELECT address, json_extract(body,'$.first') AS first_bout,
       json_array_length(body,'$.sources') AS sources,
       json_extract(body,'$.heat') AS before_factor,
       json_extract(body,'$.opener') AS opening_factor,
       round(json_extract(body,'$.base'),5) AS without_bonus,
       round(json_extract(body,'$.stars'),5) AS raw_stars,
       json_extract(body,'$.display') AS shown,
       json_extract(body,'$.carriedFrom') AS previous_closer,
       json_extract(body,'$.attendance') AS attendance
FROM evidence WHERE kind='show' AND
 (address LIKE 'booker/11/%' OR address LIKE 'duet/%' OR address LIKE 'drop/23/%'
 OR address LIKE 'cap/21/%') ORDER BY n,pos;

-- Retain the intended target, participants and claim separately.
SELECT address, json_extract(body,'$.day') AS day,
       json_extract(body,'$.plannedTarget') AS intended,
       json_extract(body,'$.target') AS present,
       json_extract(body,'$.anchor') AS anchor,
       json_extract(body,'$.ran') AS ran, json_extract(body,'$.placed') AS placed,
       json_extract(body,'$.claim.content.targetId') AS stated,
       json_extract(body,'$.claim.subjects') AS public_subjects,
       json_extract(body,'$.changes') AS preceding_changes
FROM evidence WHERE kind='segment' AND
 (address LIKE 'target/%' OR address LIKE 'absent/7/%' OR address LIKE 'drop/23/%')
ORDER BY n,pos;

-- Both directions of the protected aggregate link. No failures expected.
WITH measured AS (
 SELECT json_extract(body,'$.slot') AS slot,
        sum(json_extract(body,'$.ran')) AS nights,
        count(json_extract(body,'$.credit.added')) AS lifts,
        avg(json_extract(body,'$.credit.added')) AS gain
 FROM evidence WHERE kind='segment' GROUP BY 1
), reported AS (
 SELECT json_extract(body,'$.slot') AS slot,
        json_extract(body,'$.raw.nights') AS nights,
        json_extract(body,'$.count') AS lifts,
        json_extract(body,'$.raw.opened') AS gain,
        json_type(body,'$.raw.opened') AS presence
 FROM evidence WHERE kind='effect'
)
SELECT m.slot AS mismatch FROM measured m LEFT JOIN reported r USING(slot)
WHERE r.slot IS NULL OR m.nights<>r.nights OR m.lifts<>r.lifts
   OR (r.presence IS NULL)<>(m.lifts=0) OR (r.gain IS NULL)<>(m.gain IS NULL)
   OR abs(m.gain-r.gain)>1e-12
UNION ALL
SELECT r.slot FROM reported r LEFT JOIN measured m USING(slot) WHERE m.slot IS NULL;

-- Reconcile the planned winner to the emitted booking on each show.
SELECT b.address AS contradiction FROM evidence b JOIN evidence r USING(n)
WHERE b.kind='bout' AND r.kind='result' AND 1<>(
 SELECT count(*) FROM json_each(r.body,'$.events') e
 WHERE json_extract(e.value,'$.type')='match_result'
   AND json_extract(e.value,'$.showId')=json_extract(b.body,'$.show')
   AND json_extract(e.value,'$.payload.matchId')=json_extract(b.body,'$.match')
   AND json_extract(e.value,'$.payload.booked.winner') IS json_extract(b.body,'$.winner'));
