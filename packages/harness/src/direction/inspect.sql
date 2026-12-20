-- WH14 developer queries, SQLite 3.38+ in read-only mode.
-- 1. Join directions by permanent key. Engine order and stored order differ.
WITH person AS (
 SELECT e.type, v.value->>'key' AS id,v.value->>'name' AS name
 FROM evidence e,json_each(e.body) v WHERE e.kind='registry'
)
SELECT p.body->>'week' AS week,a.name AS holder,b.name AS target,
       v.value->>'affinity' AS affinity,v.value->>'cooperation' AS cooperation,
       v.value->>'holder'=p.body->>'first' AS first_in_storage
FROM evidence p JOIN json_each(p.body,'$.values') v
JOIN person a ON a.type=p.type AND a.id=v.value->>'holder'
JOIN person b ON b.type=p.type AND b.id=v.value->>'target'
WHERE p.kind='pair' AND p.type='league' AND p.body->>'engineKey'='W01|W08'
 AND p.body->>'week' IN (22,23,32,33,36,43) ORDER BY p.n,v.key;

-- 2. Worked weeks, paused weeks and elapsed time have different meanings.
SELECT p.address AS run,p.body->>'previous' AS prior_run,p.body->>'members' AS declared_sides,
 p.body->>'start' AS opened,z.body->>'week' AS closed,z.body->>'reason' AS ending,
 z.body->>'workedWeeks' AS worked_weeks,sum(b.body->>'type'='bout') AS bouts,
 sum(b.body->>'type'='paused') AS paused_weeks
FROM evidence p JOIN evidence b ON b.kind='beat' AND b.body->>'run'=p.address
LEFT JOIN evidence z ON z.kind='program_end' AND z.body->>'run'=p.address
WHERE p.kind='program' GROUP BY p.address ORDER BY p.n;

-- 3. A title_defense event can describe a belt with no champion.
SELECT t.body->>'week' AS week,t.body->>'label' AS native_event,t.body->>'kind' AS verdict,
 a.body->>'billed' AS prior_holder,b.body->>'billed' AS resulting_holder,
 t.body->>'defense' AS defense,t.body->>'bout' AS bout,t.body->>'cause' AS cause
FROM evidence t
LEFT JOIN evidence a ON a.kind='reign' AND a.address=t.body->>'previous'
LEFT JOIN evidence b ON b.kind='reign' AND b.address=t.body->>'resulting'
WHERE t.kind='title' ORDER BY t.n,t.pos;

-- 4. The standalone counter has no original incident or individual end.
SELECT r.address AS restriction,r.body->>'origin' AS origin,r.body->>'weeks' AS term,
 r.body->>'nominal' AS nominal,r.body->>'projected' AS combined_projection,
 c.body->>'week' AS verified_end,c.body->>'basis' AS basis,
 json_array_length(c.body,'$.proof') AS weeks_checked
FROM evidence r LEFT JOIN evidence c ON c.kind='clearance' AND c.body->>'restriction'=r.address
WHERE r.kind='restriction' ORDER BY r.type,r.n,r.pos;

-- 5. Each impediment is assessed separately. Appearances require matches.
SELECT a.type AS trial,a.body->>'week' AS week,a.body->>'left' AS counter,
 a.body->>'eligible' AS bookable,a.body->>'projected' AS projected,
 a.body->>'$.reasons[0].status' AS first_reason,a.body->>'$.reasons[1].status' AS second_reason,
 a.body->>'aggregateEvent' AS aggregate_release,json_array_length(a.body,'$.appearances') AS bouts
FROM evidence a WHERE a.kind='availability' AND a.body->>'week'<=32 ORDER BY a.type,a.n;

-- 6. Two incidents can share the same booking and projected return.
SELECT r.type AS trial,c.body->>'incident' AS alias,c.body->>'trigger' AS original_bout,
 r.body->>'imposed' AS source,e.body->>'$.payload.returnWeek' AS projected,
 e.body->>'$.payload.doBusiness' AS willingness_delta,e.body->>'$.payload.promoterLoyalty' AS loyalty_delta
FROM evidence r JOIN evidence e ON e.kind='event' AND e.address=r.body->>'imposed'
JOIN evidence c ON c.kind='case' AND c.address=r.body->>'incident'
WHERE r.kind='restriction' ORDER BY r.type,r.n,r.pos;

-- 7. Broken proof links. Expect zero rows.
SELECT DISTINCT c.address AS unsupported
FROM evidence c LEFT JOIN evidence r ON r.kind='restriction' AND r.address=c.body->>'restriction'
LEFT JOIN json_each(c.body,'$.proof') p ON TRUE
LEFT JOIN evidence k ON k.kind='coverage' AND k.address=p.value
WHERE c.kind='clearance' AND (r.body->>'origin' IS NOT 'imposed'
 OR c.body->>'week' IS NOT r.body->>'nominal' OR c.body->>'basis' IS NOT 'rule_proved'
 OR k.type IS NOT r.type OR k.type IS NOT c.type OR k.body->>'person' IS NOT r.body->>'person'
 OR k.body->>'scope' IS NOT r.body->>'scope' OR k.body->>'members' IS NOT 1
 OR json_array_length(c.body,'$.proof') IS NOT 1+(r.body->>'weeks')
 OR k.body->>'week' IS NOT p.key+(r.body->>'from')
 OR k.body->>'overrides' IS NOT '[]' OR k.n>c.n);
