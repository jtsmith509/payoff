-- Private study. Use SQLite read-only with snapshot.sqlite.
SELECT kind,count(*) AS records,count(release) AS published
FROM evidence GROUP BY kind ORDER BY kind;

-- One penalty, two alternative costs. No assertion that a rematch was actually booked.
SELECT address,body->>'$.settled.week' AS settled, body->>'$.reopened' AS reason,
       body->>'$.cost' AS cost
FROM evidence WHERE address IN ('turn/9/pair/C0007|C0018','still/9/pair/C0007|C0018') ORDER BY n;

SELECT address,body->>'$.alignment' AS side,round(body->>'$.share',4) AS share,
       body->>'$.next' AS next_turn
FROM evidence WHERE kind='side' AND type='C0007' AND address LIKE 'turn/%' ORDER BY n;

-- One night per call. The fighter could save it by order or by routine.
SELECT address,body->>'$.source' AS method,body->>'$.tried' AS tried,
       body->>'$.hit' AS hit,round(body->>'$.prior',5) AS prior,round(body->>'$.next',5) AS later
FROM evidence WHERE kind='call' AND type='C0004'
AND (address LIKE 'try/%' OR address LIKE 'save/%' OR address LIKE 'routine/%') ORDER BY n,pos;

SELECT address,body->>'$.from' AS prior_stint,body->>'$.to' AS new_stint,
       body->>'$.after.id' AS move,body->>'$.after.reliability' AS reliability,
       body->>'$.after.towns' AS recognition
FROM evidence WHERE kind='switch' ORDER BY n,pos;

SELECT b.body->>'$.week' AS week,count(*) AS dates,sum(c.body->>'$.tried') AS tries,
       sum(c.body->>'$.hit') AS hits,sum(c.body->>'$.deciding') AS wins,
       count(c.body->>'$.cross') AS signals
FROM evidence c JOIN evidence b ON b.address=c.body->>'$.key'
WHERE c.kind='call' AND c.type='C0004' AND c.address LIKE 'switch/%'
GROUP BY c.n ORDER BY c.n;

-- Compare the scheduled date, the original offer, the actual verdict and the open reign.
SELECT b.address,b.body->>'$.crowning' AS appointed,b.body->>'$.offered' AS offered,
       b.body->>'$.chosen' AS booked,t.type AS outcome,b.body->>'$.reign' AS reign,
       b.body->>'$.holder' AS holder,round(t.body->>'$.after.prestige',3) AS prestige
FROM evidence b LEFT JOIN evidence t ON t.n=b.n AND t.kind='title'
WHERE b.kind='belt' AND (t.n IS NOT NULL OR b.address='skip/21/belt') ORDER BY b.n;

SELECT b.address,b.body->>'$.division' AS division,json_array_length(b.body,'$.eligible') AS eligible,
       c.body->>'$.content' AS announcement FROM evidence b JOIN evidence c ON c.n=b.n
WHERE b.address IN ('men/1/belt','open/1/belt') AND c.kind='claim' AND c.type='title_commissioned' ORDER BY b.n;

SELECT address,type,body->>'$.audience' AS audience,body->>'$.basis' AS basis,
       body->>'$.subjects' AS subjects,body->>'$.content' AS content
FROM evidence WHERE kind='claim' AND address LIKE 'combined/17/%' ORDER BY pos;

SELECT address,body->>'$.call' AS attempt,body->>'$.attempt.owner.commission' AS provisional
FROM evidence WHERE kind='preview';
