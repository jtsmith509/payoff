-- WH01 private study. Open snapshot.sqlite read-only. All amounts are integer cents.
SELECT generation, request, draft, json_extract(body, '$.official') AS qualified
FROM progress JOIN receipts USING (generation) JOIN reports ON name = 'coverage';

-- Every applicable operation has an inventory for each declared family.
SELECT study, count(DISTINCT n) AS operations, count(*) AS groups_checked,
       sum(size = 0) AS explicit_empty, sum(size) AS records
FROM inventories GROUP BY study ORDER BY study;

-- No results expected. See verify.py for checks on missing groups, order and exact content.
SELECT study, n, family FROM inventories i
WHERE size <> json_array_length(addresses) OR size <> (
  SELECT count(*) FROM evidence e
  WHERE (e.study,e.n,e.kind) = (i.study,i.n,i.family)
);

SELECT stage, count(*) AS rejected FROM (
  SELECT json_extract(j.value,'$.stage') AS stage
  FROM reports, json_each(body) j WHERE name = 'failures'
) GROUP BY stage ORDER BY stage;

SELECT k.value AS category, count(*) AS mapped,
       sum(json_extract(j.value,'$.hits') > 0) AS observed,
       sum(json_extract(j.value,'$.hits')) AS occurrences,
       group_concat(CASE WHEN json_extract(j.value,'$.hits') = 0
                         THEN json_extract(j.value,'$.name') END, ', ') AS untested
FROM reports, json_each('["events","accounts"]') k, json_each(body,'$.' || k.value) j
WHERE name = 'coverage' GROUP BY k.value ORDER BY category;

-- A private stake and a reliable account coexist.
SELECT json_extract(c.body,'$.name') AS caller, json_extract(c.body,'$.stake') AS motive,
       json_extract(c.body,'$.report.account') AS account, json_extract(d.body,'$.truth') AS draw
FROM evidence c JOIN evidence d USING (study,n)
WHERE c.study='shadow' AND c.address='w21/source/call' AND d.address='w21/source/callDraw';

-- Independent queue observation, charge reference and receipt must agree for both debits.
SELECT json_extract(p.body,'$.line.seq') AS seq, json_extract(p.body,'$.line.amount') AS cents,
       json_extract(t.value,'$.origin') AS origin, json_extract(p.body,'$.charge') AS charge,
       json_extract(r.body,'$.posting') AS receipt
FROM reports, json_each(reports.body,'$.both.payments') t
JOIN evidence p ON p.study='cash' AND p.address='both/books/' || json_extract(t.value,'$.seq')
JOIN evidence r ON r.study='cash' AND r.address=json_extract(p.body,'$.charge') || '/receipt'
WHERE reports.name='witnesses' ORDER BY seq;

SELECT j.key AS trial, json_array_length(j.value,'$.checks') AS checks,
       json_array_length(j.value,'$.calls') AS calls, json_array_length(j.value,'$.payments') AS causes
FROM reports, json_each(body) j WHERE name='witnesses' ORDER BY trial;

SELECT body AS optional_notice FROM reports WHERE name='notice';
