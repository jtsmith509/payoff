-- WH05 private study, SQLite 3.38+. Open snapshot.sqlite read-only.
-- 1. Start with the accepted action so a quote, free remedy or decline survives.
-- Join by source identity, even when every visible amount is identical.
SELECT o.body->>'name' AS trial, a.body->>'match' AS match_id, a.type AS outcome,
       a.body->>'quoted' AS quote_cents, q.body->>'amount' AS assessed,
       p.body->>'$.line.amount' AS posted, p.body->>'$.line.seq' AS seq,
       q.body->>'party' AS payee, q.body->>'town' AS town, a.body->>'event' AS event
FROM evidence a
JOIN evidence o ON o.n=a.n AND o.kind='opening'
LEFT JOIN evidence q ON q.kind='charge' AND q.body->>'action'=a.address
LEFT JOIN evidence p ON p.kind='posting' AND p.body->>'charge'=q.address
WHERE a.kind='action'
ORDER BY a.n,a.pos;

-- 2. Same ledger and closing world, different assessment and discharge.
SELECT o.body->>'name' AS trial, q.body->>'incident' AS incident,
       q.body->>'$.inputs.crew' AS crew, q.body->>'$.inputs.rent' AS rent,
       q.body->>'$.inputs.travel' AS travel, q.body->>'$.inputs.production' AS production,
       d.body->>'seq' AS receipt, p.body->>'$.line.amount' AS debit,
       p.body->>'before' AS cash_before, p.body->>'after' AS cash_after
FROM evidence q
JOIN evidence o ON o.n=q.n AND o.kind='opening'
JOIN evidence d ON d.kind='discharge' AND d.body->>'charge'=q.address
JOIN evidence p ON p.kind='posting' AND p.address=d.body->>'posting'
WHERE q.kind='charge' AND o.body->>'name' IN ('both','reordered')
ORDER BY q.n,q.pos;

-- 3. Count cash once, using signed ledger movements only.
SELECT o.body->>'name' AS trial, o.body->>'$.opening.promotion.cash' AS opening,
       count(p.address) AS entries, count(p.body->>'direct') AS routine,
       count(p.body->>'charge') AS charged, sum(p.body->>'$.line.amount') AS net,
       c.body->>'$.world.promotion.cash' AS closing,
       (o.body->>'$.opening.promotion.cash')+sum(p.body->>'$.line.amount')-
         (c.body->>'$.world.promotion.cash') AS difference
FROM evidence o
JOIN evidence c ON c.n=o.n AND c.kind='outcome'
JOIN evidence p ON p.n=o.n AND p.kind='posting'
WHERE o.kind='opening' GROUP BY o.n ORDER BY o.n;

-- 4. Reconstruct all four control books at each recording cutoff.
-- The original field remains readable. Suppress a contested interpretation.
WITH cutoffs AS (SELECT n FROM ops WHERE n>=10),
frames AS (
  SELECT c.n AS cutoff, s.type AS route, s.body AS original,
    (SELECT x.body FROM evidence x WHERE x.kind='control_step'
      AND x.body->>'target'=s.address AND x.n<=c.n
      ORDER BY x.n DESC,x.pos DESC LIMIT 1) AS latest
  FROM cutoffs c CROSS JOIN evidence s WHERE s.kind='control'
), readings AS (
  SELECT *, coalesce(latest->'after',original->'state') AS state,
         coalesce(latest->>'kind','sealed') AS action FROM frames
)
SELECT cutoff,route,action,original->>'claim' AS recorded,
       CASE WHEN action='contain' THEN NULL ELSE coalesce(latest->>'to',original->>'claim') END AS effective,
       state->>'A' AS duty_A,state->>'B' AS duty_B,state->>'boundary' AS boundary,
       state->>'cash' AS cash, 1+(action='reverse') AS movements,
       (original->>'amount')+CASE WHEN action='reverse' THEN latest->>'amount' ELSE 0 END AS net
FROM readings ORDER BY cutoff,route;

-- 5. The reversal is a separate movement in a control book only.
SELECT s.address AS original, s.body->>'amount' AS signed_debit,
       x.body->>'posting' AS reversal, x.body->>'amount' AS signed_credit,
       x.body->>'reverses' AS reverses, c.body->>'actor' AS confirmed_by
FROM evidence x
JOIN evidence s ON s.address=x.body->>'reverses' AND s.kind='control'
JOIN evidence c ON c.address=x.body->>'confirmation' AND c.type='confirm' AND c.n<x.n
WHERE x.kind='control_step' AND x.type='reverse';

-- 6. Return any assessed payment lacking its exact authority, terms or receipt.
SELECT q.address AS invalid_charge FROM evidence q
LEFT JOIN evidence a ON a.kind='action' AND a.address=q.body->>'action' AND a.n=q.n
LEFT JOIN evidence u ON u.kind='use' AND u.address=q.body->>'use' AND u.n=q.n
LEFT JOIN evidence d ON d.kind='discharge' AND d.body->>'charge'=q.address AND d.n=q.n
LEFT JOIN evidence p ON p.kind='posting' AND p.body->>'charge'=q.address AND p.n=q.n
WHERE q.kind='charge' GROUP BY q.address
HAVING count(*)<>1 OR count(p.address)<>1 OR count(d.address)<>1 OR count(a.address)<>1 OR count(u.address)<>1
 OR a.body->>'use' IS NOT u.address OR u.body->>'action' IS NOT a.address
 OR d.body->>'action' IS NOT a.address OR d.body->>'use' IS NOT u.address
 OR d.body->>'posting' IS NOT p.address OR d.body->>'seq' IS NOT p.body->>'$.line.seq'
 OR a.body->>'incident' IS NOT q.body->>'incident' OR p.body->>'direct' IS NOT NULL
 OR p.body->>'$.line.amount' IS NOT q.body->>'amount' OR p.body->>'$.line.townId' IS NOT q.body->>'town'
 OR p.body->>'$.line.party' IS NOT q.body->>'party' OR p.body->>'$.line.account' IS NOT q.body->>'account'
 OR p.body->>'host' IS NOT q.body->>'issuer' OR p.body->>'currency' IS NOT q.body->>'currency';

-- 7. Check the version 255 queue order against the preserved producer links.
-- This is an independent check only. Never construct a missing link from order.
WITH uses AS (
 SELECT n,address,body->>'use' AS token,
   CASE WHEN type='restitution' THEN 'make_it_right' ELSE 'refusal_payoff' END AS account,
   row_number() OVER (PARTITION BY n,body->>'incident' IS NULL ORDER BY pos) AS ordinal
 FROM evidence WHERE kind='action' AND (type='restitution' OR body->>'answer'='pay')
), debits AS (
 SELECT n,address,body->>'charge' AS charge,type,
   row_number() OVER (PARTITION BY n,type ORDER BY body->>'$.line.seq') AS ordinal
 FROM evidence WHERE kind='posting' AND type IN ('make_it_right','refusal_payoff')
)
SELECT u.address AS origin, d.address AS actual_posting
FROM uses u LEFT JOIN debits d ON d.n=u.n AND d.type=u.account AND d.ordinal=u.ordinal
LEFT JOIN evidence q ON q.kind='charge' AND q.address=d.charge AND q.n=u.n
WHERE q.body->>'use' IS NOT u.token OR q.body->>'action' IS NOT u.address;
