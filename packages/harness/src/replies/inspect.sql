-- WH06 private developer reports. Use SQLite 3.38 or newer, opened read-only.
-- 1. A display is real only if its own earlier issue has a matching render.
SELECT i.address AS copy, i.n AS issued, r.n AS rendered,
       s.address AS reply, h.address AS handoff, c.body->>'from' AS inherited, u.address AS used
FROM evidence i
LEFT JOIN evidence r ON r.kind='render' AND r.body->>'issue'=i.address
 AND r.body->>'version'=i.body->>'version' AND r.body->>'recipient'=i.body->>'recipient' AND r.n>i.n
LEFT JOIN evidence s ON s.kind='submission' AND s.body->>'inReplyTo'=r.body->>'issue'
LEFT JOIN evidence h ON h.kind='handoff' AND h.body->>'inReplyTo'=r.body->>'issue'
LEFT JOIN evidence c ON c.kind='carry' AND c.body->>'from'=s.address
LEFT JOIN evidence u ON u.kind='use' AND u.body->>'submission'=s.address
WHERE i.kind='issue' ORDER BY i.n,i.pos;

-- 2. Start with each offer, including pauses. Never decide authorship from a receipt.
SELECT o.body->>'id' AS trial, v.body->>'$.terms.reliability' AS band,
       v.body->>'$.context.proposal' AS original_policy,
       s.body->>'controller' AS chooser,s.body->>'response' AS reply,
       r.body->>'label' AS ready_label,p.body->>'visibility' AS refusal_copy,
       a.body->>'$.payload.outcome' AS outcome, stop.address AS paused
FROM evidence o JOIN evidence v ON v.address=(o.body->>'id')||'/v1'
LEFT JOIN evidence s ON s.kind='submission' AND s.body->>'version'=v.address
LEFT JOIN evidence u ON u.kind='use' AND u.body->>'submission'=s.address
LEFT JOIN evidence a ON a.kind='action' AND a.address=u.body->>'event'
LEFT JOIN evidence r ON r.kind='ready' AND r.address=(o.body->>'id')||'/ready'
LEFT JOIN evidence p ON p.kind='projection' AND p.address=(o.body->>'id')||'/summary'
LEFT JOIN evidence stop ON stop.kind='pause' AND stop.address=(o.body->>'id')||'/pause'
WHERE o.kind='opening' ORDER BY o.pos;

-- 3. A recommendation must have been displayed in the specific reply context.
SELECT v.address AS version, count(*) AS options,
       sum(opt.value->>'displayed') AS visible,
       sum(opt.value->>'recommended') AS recommended,
       group_concat(CASE WHEN opt.value->>'recommended'=1 THEN opt.value->>'choice' END) AS marked
FROM evidence v JOIN evidence p ON p.kind='projection'
 AND p.address=substr(v.address,1,length(v.address)-3)||'/summary'
JOIN json_each(p.body,'$.options') opt
WHERE v.kind='offer' GROUP BY v.address ORDER BY v.pos;

-- 4. A handoff has its own human input. It supplies no human refusal answer.
SELECT h.address, h.body->>'inReplyTo' AS handoff_copy,
       h.body->>'scope' AS scope, h.body->>'pause' AS pause,
       s.body->>'response' AS policy_answer, s.body->>'inReplyTo' AS human_refusal_copy,
       u.address AS accepted_use
FROM evidence h
LEFT JOIN evidence s ON s.kind='submission' AND s.body->>'authority'=h.address
LEFT JOIN evidence u ON u.kind='use' AND u.body->>'submission'=s.address AND u.body->>'authority'=h.address
WHERE h.kind='handoff' ORDER BY h.pos;

-- 5. The separate Shadow diagnostic is excluded from accepted uses.
SELECT body->>'$.before.key' AS old_key,body->>'$.after.key' AS changed_key,
       body->>'$.before.situation.opponentId' AS old_opponent,body->>'$.after.situation.opponentId' AS new_opponent,
       body->>'$.before.situation.finish' AS old_finish,body->>'$.after.situation.finish' AS new_finish,
       body->>'$.debit.amount' AS diagnostic_cents,body->>'disposition' AS study_decision
FROM evidence WHERE kind='diagnostic';

-- 6. Return broken settlement links. Separate evidence must support each use.
SELECT u.address AS invalid_use
FROM evidence u
LEFT JOIN evidence v ON v.address=u.body->>'version' AND v.kind='offer'
LEFT JOIN evidence s ON s.address=u.body->>'submission' AND s.kind='submission'
LEFT JOIN evidence a ON a.address=u.body->>'event' AND a.kind='action'
LEFT JOIN evidence t ON t.body->>'$.uses[0]'=u.address AND t.kind='settlement'
WHERE u.kind='use' AND
 (v.address IS NULL OR s.address IS NULL OR a.address IS NULL OR t.address IS NULL
 OR s.body->>'version' IS NOT v.address OR u.body->>'validated' IS NOT v.body->>'trusted'
 OR s.body->>'authority' IS NOT u.body->>'authority' OR s.body->>'controller' IS NOT u.body->>'controller'
 OR s.body->>'response' IS NOT a.body->>'$.payload.response' OR s.n>=u.n
 OR json_array_length(t.body,'$.uses')<>1);
