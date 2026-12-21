-- Open snapshot.sqlite read-only with SQLite 3.38+ and JSON functions.
-- The address starts with a scenario. Totals include repeated controls.
SELECT (SELECT count(*) FROM ops) AS operations,
       (SELECT count(*) FROM points) AS checkpoints,
       count(*) AS private_rows, count(release) AS published_rows
FROM evidence;

-- Each case is rooted in one show and one booking. Money is in cents.
SELECT address, json_extract(body,'$.deviation') AS broken,
       json_extract(body,'$.prior') AS deferred,
       json_extract(body,'$.recovery') AS resolved,
       json_extract(body,'$.reply.storyAngle') AS requested,
       json_extract(body,'$.imposed.storyAngle') AS imposed,
       json_extract(body,'$.assignment.prior') AS before_write,
       json_extract(body,'$.assignment.set') AS after_write,
       json_extract(body,'$.posting.seq') AS posting,
       json_extract(body,'$.posting.amount') AS expense,
       json_extract(body,'$.popularity') AS popularity
FROM evidence WHERE kind='ruling' ORDER BY n,pos;

-- Distinguish an accepted action, a surviving timer and a played match.
SELECT address, json_extract(body,'$.opening') AS start_weeks,
       json_extract(body,'$.closing') AS end_weeks,
       json_extract(body,'$.transition') AS transition_kind,
       json_extract(body,'$.status') AS worker_status,
       json_extract(body,'$.dates') AS dates,
       round(json_extract(body,'$.heatClose'),5) AS exponent,
       round(json_extract(body,'$.personalClose'),5) AS personal,
       round(json_extract(body,'$.rosterClose'),5) AS roster
FROM evidence WHERE kind='focus' AND
   (address LIKE 'story/%' OR address LIKE 'wait/%'
    OR json_extract(body,'$.transition') NOT IN ('none','running'))
ORDER BY n;

-- Shadow and Fenton on five dated loop shows per path.
SELECT address, json_extract(body,'$.show') AS show_id,
       json_extract(body,'$.match') AS booking, json_extract(body,'$.plannedWinner') AS intended,
       json_extract(body,'$.winner') AS actual, json_extract(body,'$.enabled') AS enabled,
       round(json_extract(body,'$.baseHype'),6) AS baseline,
       round(json_extract(body,'$.drawHype'),6) AS draw,
       round(json_extract(body,'$.matchHype'),6) AS performance,
       json_extract(body,'$.attendance') AS whole_show
FROM evidence WHERE kind='work' AND
    (address LIKE 'story/23/%' OR address LIKE 'town/23/%' OR address LIKE 'wait/31/%')
ORDER BY n,pos;

-- The actual booking packet can omit a field that a separate helper returns.
SELECT f.address, json_extract(f.body,'$.forecast') AS helper,
       json_extract(f.body,'$.offered') AS cards_field,
       json_extract(g.body,'$.storyAngle') AS growth_used,
       round(json_extract(g.body,'$.built'),5) AS before_reset,
       round(json_extract(g.body,'$.after'),5) AS final_exponent
FROM evidence f JOIN evidence g USING(n)
WHERE f.kind='focus' AND g.kind='growth' AND json_extract(g.body,'$.storyAngle')=1
ORDER BY f.n;

-- No rows expected. Validate dated winners against the actual emitted plan.
SELECT w.address AS invalid_plan_or_factor
FROM evidence w JOIN evidence r USING(n)
WHERE w.kind='work' AND r.kind='result' AND
   (json_extract(w.body,'$.drawHype') IS NOT json_extract(w.body,'$.matchHype') OR
    1 <> (SELECT count(*) FROM json_each(r.body,'$.events') e
          WHERE json_extract(e.value,'$.type')='match_result'
            AND json_extract(e.value,'$.showId')=json_extract(w.body,'$.show')
            AND json_extract(e.value,'$.payload.matchId')=json_extract(w.body,'$.match')
            AND json_extract(e.value,'$.payload.booked.winner') IS json_extract(w.body,'$.plannedWinner')));
