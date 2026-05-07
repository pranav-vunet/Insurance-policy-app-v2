# ClickHouse Insurance — Query Reference

**Database:** `vusmart`  
**Primary tables to query:**
- `vlogs_insurance_logs_data` — raw logs (all events, use for debugging)
- `vtrans_insurance_trans_data FINAL` — aggregated per txn+stage (use for dashboards)

---

## 1. Transaction List — All Transactions with Full Status

The go-to query. Shows every transaction collapsed into a single row with all key fields.

```sql
SELECT
    txn_ref_id,
    anyIf(customer_name,    customer_name    != '')  AS customer_name,
    min(txn_start_time)                              AS journey_start,
    max(txn_end_time)                                AS journey_end,
    dateDiff('second', min(txn_start_time), max(txn_end_time)) AS total_seconds,
    -- Stages sorted in correct journey order
    arraySort(
        x -> multiIf(
            x = 'ProposalSubmission',   1,
            x = 'KYCVerification',      2,
            x = 'RiskAssessment',       3,
            x = 'PremiumCalculation',   4,
            x = 'PaymentAuthorization', 5,
            x = 'PolicyIssuance',       6,
            x = 'Notification',         7, 8),
        groupArray(ins_stage)
    )                                                AS stages_completed,
    anyIf(policy_number,    policy_number    != '')  AS policy_number,
    anyIf(kyc_status,       kyc_status       != '')  AS kyc_status,
    anyIf(risk_category,    risk_category    != '')  AS risk_category,
    max(risk_score)                                  AS risk_score,
    max(sum_assured)                                 AS sum_assured,
    max(total_premium)                               AS total_premium,
    anyIf(payment_method,   payment_method   != '')  AS payment_method,
    anyIf(policy_status,    policy_status    != '')  AS policy_status,
    anyIf(rejection_reason, rejection_reason != '')  AS rejection_reason
FROM vusmart.vtrans_insurance_trans_data FINAL
WHERE txn_ref_id != ''
GROUP BY txn_ref_id
ORDER BY journey_end DESC;
```

---

## 2. Transaction List — Last 24 Hours

```sql
SELECT
    txn_ref_id,
    anyIf(customer_name,  customer_name  != '')  AS customer_name,
    min(txn_start_time)                          AS journey_start,
    max(txn_end_time)                            AS journey_end,
    dateDiff('second', min(txn_start_time), max(txn_end_time)) AS total_seconds,
    anyIf(policy_number,  policy_number  != '')  AS policy_number,
    anyIf(kyc_status,     kyc_status     != '')  AS kyc_status,
    anyIf(risk_category,  risk_category  != '')  AS risk_category,
    max(risk_score)                              AS risk_score,
    max(total_premium)                           AS total_premium,
    anyIf(payment_method, payment_method != '')  AS payment_method,
    count()                                      AS stage_count
FROM vusmart.vtrans_insurance_trans_data FINAL
WHERE txn_ref_id != ''
  AND txn_end_time >= now() - INTERVAL 24 HOUR
GROUP BY txn_ref_id
ORDER BY journey_end DESC;
```

---

## 3. Single Transaction — Stage-by-Stage Detail

Replace `'<txn_ref_id>'` with the actual ID.

```sql
SELECT
    ins_stage,
    touchpoint,
    txn_start_time,
    txn_end_time,
    dateDiff('millisecond', txn_start_time, txn_end_time)  AS duration_ms,
    anyIf(status,         status         != '')  AS status,
    anyIf(customer_name,  customer_name  != '')  AS customer_name,
    anyIf(policy_number,  policy_number  != '')  AS policy_number,
    anyIf(kyc_status,     kyc_status     != '')  AS kyc_status,
    anyIf(risk_category,  risk_category  != '')  AS risk_category,
    max(risk_score)                              AS risk_score,
    max(sum_assured)                             AS sum_assured,
    max(total_premium)                           AS total_premium,
    anyIf(payment_method, payment_method != '')  AS payment_method,
    anyIf(rejection_reason, rejection_reason != '') AS rejection_reason
FROM vusmart.vtrans_insurance_trans_data FINAL
WHERE txn_ref_id = '<txn_ref_id>'
GROUP BY ins_stage, touchpoint, txn_start_time, txn_end_time
ORDER BY txn_start_time ASC;
```

---

## 4. Single Transaction — Raw Event Log (All Actions)

Shows every individual log event for a transaction in chronological order.

```sql
SELECT
    timestamp,
    ins_stage,
    touchpoint,
    action,
    status,
    customer_name,
    policy_number,
    kyc_status,
    risk_category,
    risk_score,
    total_premium,
    payment_method,
    message
FROM vusmart.vlogs_insurance_logs_data
WHERE txn_ref_id = '<txn_ref_id>'
ORDER BY timestamp ASC;
```

---

## 5. Transactions by Stage — Count and Status Breakdown

```sql
SELECT
    ins_stage,
    touchpoint,
    count()                              AS total_records,
    uniqExact(txn_ref_id)                AS unique_transactions,
    countIf(status = 'SUCCESS')          AS success_count,
    countIf(status = 'FAILURE')          AS failure_count,
    round(countIf(status = 'SUCCESS') * 100.0 / countIf(status != ''), 1) AS success_pct
FROM vusmart.vlogs_insurance_logs_data
WHERE txn_ref_id != ''
  AND timestamp >= now() - INTERVAL 24 HOUR
GROUP BY ins_stage, touchpoint
ORDER BY multiIf(
    ins_stage = 'ProposalSubmission',   1,
    ins_stage = 'KYCVerification',      2,
    ins_stage = 'RiskAssessment',       3,
    ins_stage = 'PremiumCalculation',   4,
    ins_stage = 'PaymentAuthorization', 5,
    ins_stage = 'PolicyIssuance',       6,
    ins_stage = 'Notification',         7, 8);
```

---

## 6. Transactions by Touchpoint

```sql
SELECT
    touchpoint,
    count()               AS total_records,
    uniqExact(txn_ref_id) AS unique_transactions
FROM vusmart.vlogs_insurance_logs_data
WHERE txn_ref_id != ''
GROUP BY touchpoint
ORDER BY total_records DESC;
```

---

## 7. Daily Transaction Volume

```sql
SELECT
    toDate(txn_end_time)              AS date,
    count()                           AS total_stage_rows,
    uniqExact(txn_ref_id)             AS unique_transactions
FROM vusmart.vtrans_insurance_trans_data FINAL
WHERE txn_ref_id != ''
GROUP BY date
ORDER BY date DESC;
```

---

## 8. Failed Transactions

```sql
SELECT
    txn_ref_id,
    anyIf(customer_name,      customer_name      != '')  AS customer_name,
    anyIf(ins_stage,          status = 'FAILURE')        AS failed_at_stage,
    anyIf(rejection_reason,   rejection_reason   != '')  AS rejection_reason,
    anyIf(response_desc,      response_desc      != '')  AS error_desc,
    min(txn_start_time)                                  AS journey_start,
    max(txn_end_time)                                    AS journey_end
FROM vusmart.vtrans_insurance_trans_data FINAL
WHERE txn_ref_id != ''
  AND status = 'FAILURE'
GROUP BY txn_ref_id
ORDER BY journey_end DESC;
```

---

## 9. Incomplete Transactions (Started but not Notified)

Transactions that began but never reached the Notification stage.

```sql
SELECT
    txn_ref_id,
    anyIf(customer_name, customer_name != '')   AS customer_name,
    min(txn_start_time)                         AS journey_start,
    max(txn_end_time)                           AS last_seen,
    groupArray(ins_stage)                       AS stages_reached,
    count()                                     AS stages_count
FROM vusmart.vtrans_insurance_trans_data FINAL
WHERE txn_ref_id != ''
GROUP BY txn_ref_id
HAVING NOT has(groupArray(ins_stage), 'Notification')
ORDER BY last_seen DESC;
```

---

## 10. Payment Retry Analysis

> With `FINAL`, `SimpleAggregateFunction` columns (`retry_count`, `payment_method`, etc.) are already merged plain values — read them directly. No aggregate wrappers, and no aggregate functions in `WHERE`.

```sql
SELECT
    txn_ref_id,
    customer_name,
    retry_count,
    payment_method,
    policy_number,
    txn_start_time,
    txn_end_time
FROM vusmart.vtrans_insurance_trans_data FINAL
WHERE txn_ref_id != ''
  AND ins_stage = 'PaymentAuthorization'
  AND retry_count > 0
ORDER BY retry_count DESC, txn_end_time DESC;
```

---

## 11. Premium & Risk Summary

> Use `maxIf` instead of `anyIf` — `anyIf` is an internal combinator not always exposed as a standalone function. `maxIf` is explicitly supported and gives the same result for non-empty string selection.

```sql
SELECT
    risk_category,
    count()                  AS transaction_count,
    avg(max_risk_score)      AS avg_risk_score,
    avg(max_total_premium)   AS avg_total_premium,
    min(max_total_premium)   AS min_premium,
    max(max_total_premium)   AS max_premium
FROM (
    SELECT
        txn_ref_id,
        maxIf(risk_category, risk_category != '') AS risk_category,
        max(risk_score)                           AS max_risk_score,
        max(total_premium)                        AS max_total_premium
    FROM vusmart.vtrans_insurance_trans_data FINAL
    WHERE txn_ref_id != ''
    GROUP BY txn_ref_id
)
GROUP BY risk_category
ORDER BY avg_risk_score DESC;
```

---

## 12. Policy Issuance Rate (Funnel)

How many transactions successfully progressed through each stage.

```sql
SELECT
    stage,
    txn_count,
    round(txn_count * 100.0 / max(txn_count) OVER(), 1) AS funnel_pct
FROM (
    SELECT
        multiIf(
            ins_stage = 'ProposalSubmission',   '1. ProposalSubmission',
            ins_stage = 'KYCVerification',      '2. KYCVerification',
            ins_stage = 'RiskAssessment',        '3. RiskAssessment',
            ins_stage = 'PremiumCalculation',   '4. PremiumCalculation',
            ins_stage = 'PaymentAuthorization', '5. PaymentAuthorization',
            ins_stage = 'PolicyIssuance',        '6. PolicyIssuance',
            ins_stage = 'Notification',          '7. Notification',
            ins_stage
        ) AS stage,
        uniqExact(txn_ref_id) AS txn_count
    FROM vusmart.vtrans_insurance_trans_data FINAL
    WHERE txn_ref_id != ''
    GROUP BY ins_stage
)
ORDER BY stage;
```

---

## 13. Kafka Consumer Health

```sql
SELECT
    consumer_id,
    assignments.topic,
    assignments.partition_id,
    is_currently_used,
    last_poll_time,
    num_messages_read,
    last_commit_time,
    num_commits,
    exception,
    last_exception_time
FROM system.kafka_consumers
WHERE database = 'vusmart'
  AND table = 'vlogs_insurance_logs_kafkaengine'
ORDER BY consumer_id;
```

---

## 14. Raw Data Health Check

```sql
-- Row counts
SELECT 'vlogs_raw'   AS tbl, count() AS rows FROM vusmart.vlogs_insurance_logs_data
UNION ALL
SELECT 'vtrans_agg'  AS tbl, count() AS rows FROM vusmart.vtrans_insurance_trans_data;

-- Check txn_ref_id fill rate
SELECT
    countIf(txn_ref_id != '')  AS populated_txn_ref,
    countIf(txn_ref_id  = '')  AS empty_txn_ref,
    count()                    AS total
FROM vusmart.vlogs_insurance_logs_data;

-- Latest 5 records
SELECT timestamp, txn_ref_id, ins_stage, action, customer_name, policy_number
FROM vusmart.vlogs_insurance_logs_data
ORDER BY timestamp DESC
LIMIT 5;
```

---

## 15. Verify Tables Exist

```sql
SELECT
    name,
    engine,
    total_rows,
    formatReadableSize(total_bytes) AS size
FROM system.tables
WHERE database = 'vusmart'
  AND name LIKE '%insurance%'
ORDER BY name;
```

---

## Quick Reference — Which Table to Use

| Use Case | Table |
|---|---|
| All transactions list / dashboard | `vtrans_insurance_trans_data FINAL` |
| Single transaction full detail | `vtrans_insurance_trans_data FINAL` |
| Raw event-by-event audit trail | `vlogs_insurance_logs_data` |
| Multi-shard cluster queries | `vtrans_insurance_trans` (Distributed) |
| Debug a specific log message | `vlogs_insurance_logs_data` |
| Kafka consumer health | `system.kafka_consumers` |
| **Status + retry analysis (existing data)** | **`vlogs_insurance_logs_data` with `extract()`** |

> **Note:** Always use `FINAL` when querying `vtrans_insurance_trans_data` directly to force part merging on `AggregatingMergeTree`. Without it, status fields like `kyc_status` may appear empty from unmerged parts.

> **Important:** `status`, `rejection_reason`, and `retry_count` were empty/zero in `vtrans_insurance_trans_data` for data ingested before the `kafkaenginemv` MV fix (March 17, 2026). For all transactions — old and new — use the corrected queries below (Q16–Q19) which derive these values directly from `vlogs_insurance_logs_data` using `extract()` regex on the `message` field. `JSONExtractString()` does NOT work here because Winston logs are formatted as `[timestamp] [LEVEL] ... {json}`, not pure JSON.

---

## 16. All Transactions — Status + Retry Count (Corrected, Works on All Data)

Derives `journey_status` and `retry_count` from the raw message content. Use this instead of Q1 for accurate results.

```sql
SELECT
    txn_ref_id,
    anyIf(customer_name,  customer_name  != '') AS customer_name,
    anyIf(policy_number,  policy_number  != '') AS policy_number,
    anyIf(kyc_status,     kyc_status     != '') AS kyc_status,
    anyIf(risk_category,  risk_category  != '') AS risk_category,
    anyIf(payment_method, payment_method != '') AS payment_method,
    anyIf(policy_status,  policy_status  != '') AS policy_status,
    multiIf(
        countIf(ins_stage = 'Notification') > 0,                                'SUCCESS',
        countIf(extract(message, '"rejectionReason":"([^"]+)"') != '') > 0,      'REJECTED',
        'IN_PROGRESS'
    ) AS journey_status,
    anyIf(
        extract(message, '"rejectionReason":"([^"]+)"'),
        extract(message, '"rejectionReason":"([^"]+)"') != ''
    ) AS rejection_reason,
    max(toUInt32OrZero(extract(message, '"retryCount":([0-9]+)'))) AS max_retry_count,
    uniqExact(ins_stage)  AS stages_reached,
    min(timestamp)        AS journey_start,
    max(timestamp)        AS journey_end
FROM vusmart.vlogs_insurance_logs_data
WHERE txn_ref_id != ''
GROUP BY txn_ref_id
ORDER BY journey_end DESC;
```

---

## 17. Payment/KYC Retry Breakdown — Attempts + Outcomes (Corrected)

Counts actual start events per stage per transaction. Replaces Q10.

```sql
SELECT
    txn_ref_id,
    ins_stage,
    anyIf(customer_name, customer_name != '')                              AS customer_name,
    countIf(action = 'start')                                              AS total_attempts,
    countIf(action = 'start') - 1                                         AS retry_count,
    countIf(action = 'completed')                                          AS success_events,
    countIf(extract(message, '"rejectionReason":"([^"]+)"') != '')        AS rejection_events,
    anyIf(payment_method, payment_method != '')                            AS payment_method,
    anyIf(
        extract(message, '"rejectionReason":"([^"]+)"'),
        extract(message, '"rejectionReason":"([^"]+)"') != ''
    )                                                                      AS reject_reason,
    min(timestamp)                                                         AS first_attempt,
    max(timestamp)                                                         AS last_attempt,
    dateDiff('second', min(timestamp), max(timestamp))                    AS retry_span_seconds
FROM vusmart.vlogs_insurance_logs_data
WHERE txn_ref_id != ''
  AND ins_stage IN ('PaymentAuthorization', 'KYCVerification')
GROUP BY txn_ref_id, ins_stage
HAVING countIf(action = 'start') > 1
ORDER BY retry_count DESC, last_attempt DESC;
```

---

## 18. Single Transaction — Retry Timeline with Business Metric

Replace `'<txn_ref_id>'` with the actual ID. Shows each event with business metric and rejection detail extracted from the raw message.

```sql
SELECT
    timestamp,
    ins_stage,
    action,
    extract(message, '"rejectionReason":"([^"]+)"')                        AS rejection_reason,
    extract(message, '"rejectionDetails":"([^"]+)"')                       AS rejection_detail,
    toUInt32OrZero(extract(message, '"retryCount":([0-9]+)'))              AS retry_count,
    extract(message, '"businessMetric":"([^"]+)"')                         AS business_metric,
    extract(message, '"paymentMethod":"([^"]+)"')                          AS payment_method,
    extract(message, '"amount":([0-9.]+)')                                 AS amount
FROM vusmart.vlogs_insurance_logs_data
WHERE txn_ref_id = '<txn_ref_id>'
  AND ins_stage IN ('PaymentAuthorization', 'KYCVerification')
ORDER BY timestamp ASC;
```

---

## 19. Business Metric Breakdown — All Transactions

Shows distribution of `SUCCESS_FIRST_ATTEMPT`, `SUCCESS_AFTER_RETRY`, `REJECTION_FIRST_ATTEMPT`, `REJECTION_AFTER_RETRIES` across stages.

```sql
SELECT
    extract(message, '"businessMetric":"([^"]+)"') AS business_metric,
    ins_stage,
    count()               AS occurrences,
    uniqExact(txn_ref_id) AS unique_transactions
FROM vusmart.vlogs_insurance_logs_data
WHERE txn_ref_id != ''
  AND extract(message, '"businessMetric":"([^"]+)"') != ''
GROUP BY business_metric, ins_stage
ORDER BY ins_stage, occurrences DESC;
```


---
20.
SELECT
    timestamp,
    ins_stage,
    action,
    extract(message, '"rejectionReason":"([^"]+)"')                AS rejection_reason,
    toUInt32OrZero(extract(message, '"retryCount":([0-9]+)'))      AS retry_count,
    extract(message, '"businessMetric":"([^"]+)"')                 AS business_metric,
    extract(message, '"paymentMethod":"([^"]+)"')                  AS payment_method,
    extract(message, '"amount":([0-9.]+)')                         AS amount,
    customer_name,
    policy_number
FROM vusmart.vlogs_insurance_logs_data
WHERE txn_ref_id = 'e61a62b7-16c6-49b7-97dd-7212be539c55'
ORDER BY timestamp ASC;


Example:
SELECT
    timestamp,
    ins_stage,
    action,
    extract(message, '"rejectionReason":"([^"]+)"') AS rejection_reason,
    toUInt32OrZero(extract(message, '"retryCount":([0-9]+)')) AS retry_count,
    extract(message, '"businessMetric":"([^"]+)"') AS business_metric,
    extract(message, '"paymentMethod":"([^"]+)"') AS payment_method,
    extract(message, '"amount":([0-9.]+)') AS amount,
    customer_name,
    policy_number
FROM vusmart.vlogs_insurance_logs_data
WHERE txn_ref_id = 'e61a62b7-16c6-49b7-97dd-7212be539c55'
ORDER BY timestamp ASC

Query id: 6d460d9c-e090-4073-833e-458f487f94a5

    ┌───────────────timestamp─┬─ins_stage────────────┬─action────────────────────────┬─rejection_reason──┬─retry_count─┬─business_metric─────────┬─payment_method─┬─amount─┬─customer_name─┬─policy_number─┐
 1. │ 2026-03-17 07:05:44.848 │ ProposalSubmission   │ start                         │                   │           0 │                         │                │        │ Sneha Reddy   │               │
 2. │ 2026-03-17 07:05:44.848 │ ProposalSubmission   │ validation                    │                   │           0 │                         │                │        │ Sneha Reddy   │               │
 3. │ 2026-03-17 07:05:44.848 │ ProposalSubmission   │ completed                     │                   │           0 │                         │                │        │ Sneha Reddy   │               │
 4. │ 2026-03-17 07:06:04.944 │ KYCVerification      │ start                         │                   │           0 │                         │                │        │               │               │
 5. │ 2026-03-17 07:06:04.945 │ KYCVerification      │ aadhaar_verification          │                   │           0 │                         │                │        │               │               │
 6. │ 2026-03-17 07:06:04.945 │ KYCVerification      │ pan_verification              │                   │           0 │                         │                │        │               │               │
 7. │ 2026-03-17 07:06:04.945 │ KYCVerification      │ address_validation            │                   │           0 │                         │                │        │               │               │
 8. │ 2026-03-17 07:06:04.946 │ KYCVerification      │                               │ TECHNICAL_DECLINE │           0 │ REJECTION_FIRST_ATTEMPT │                │        │               │               │
 9. │ 2026-03-17 07:06:10.179 │ KYCVerification      │                               │ TECHNICAL_DECLINE │           0 │ REJECTION_FIRST_ATTEMPT │                │        │               │               │
10. │ 2026-03-17 07:06:15.001 │ RiskAssessment       │ start                         │                   │           0 │                         │                │        │               │               │
11. │ 2026-03-17 07:06:15.001 │ RiskAssessment       │ rules_engine                  │                   │           0 │                         │                │        │               │               │
12. │ 2026-03-17 07:06:15.001 │ RiskAssessment       │ score_calculated              │                   │           0 │                         │                │        │               │               │
13. │ 2026-03-17 07:06:15.002 │ RiskAssessment       │ completed                     │                   │           0 │                         │                │        │               │               │
14. │ 2026-03-17 07:06:24.990 │ PremiumCalculation   │ start                         │                   │           0 │                         │                │        │               │               │
15. │ 2026-03-17 07:06:24.990 │ PremiumCalculation   │ rating_engine                 │                   │           0 │                         │                │        │               │               │
16. │ 2026-03-17 07:06:24.990 │ PremiumCalculation   │ base_premium_calculated       │                   │           0 │                         │                │        │               │               │
17. │ 2026-03-17 07:06:24.990 │ PremiumCalculation   │                               │                   │           0 │                         │                │        │               │               │
18. │ 2026-03-17 07:06:24.990 │ PremiumCalculation   │ completed                     │                   │           0 │                         │                │        │               │               │
19. │ 2026-03-17 07:06:25.060 │ PaymentAuthorization │ start                         │                   │           0 │                         │ CREDIT_CARD    │ 1513.3 │               │               │
20. │ 2026-03-17 07:06:25.060 │ PaymentAuthorization │ gateway_connect               │                   │           0 │                         │ CREDIT_CARD    │ 1513.3 │               │               │
21. │ 2026-03-17 07:06:25.060 │ PaymentAuthorization │ bank_authorization            │                   │           0 │                         │                │        │               │               │
22. │ 2026-03-17 07:06:26.061 │ PaymentAuthorization │                               │ BUSINESS_DECLINE  │           0 │ REJECTION_FIRST_ATTEMPT │ CREDIT_CARD    │ 1513.3 │               │               │
23. │ 2026-03-17 07:06:41.064 │ PaymentAuthorization │ start                         │                   │           0 │                         │ CREDIT_CARD    │ 1513.3 │               │               │
24. │ 2026-03-17 07:06:41.064 │ PaymentAuthorization │ gateway_connect               │                   │           0 │                         │ CREDIT_CARD    │ 1513.3 │               │               │
25. │ 2026-03-17 07:06:41.064 │ PaymentAuthorization │ bank_authorization            │                   │           0 │                         │                │        │               │               │
26. │ 2026-03-17 07:06:41.064 │ PaymentAuthorization │ completed                     │                   │           0 │ SUCCESS_FIRST_ATTEMPT   │ CREDIT_CARD    │ 1513.3 │               │               │
27. │ 2026-03-17 07:06:45.043 │ PolicyIssuance       │ start                         │                   │           0 │                         │                │        │               │ POL2026677875 │
28. │ 2026-03-17 07:06:45.043 │ PolicyIssuance       │ policy_number_generated       │                   │           0 │                         │                │        │ Sneha Reddy   │ POL2026677875 │
29. │ 2026-03-17 07:06:45.044 │ PolicyIssuance       │ document_creation             │                   │           0 │                         │                │        │ Sneha Reddy   │ POL2026677875 │
30. │ 2026-03-17 07:06:45.044 │ PolicyIssuance       │ document_created              │                   │           0 │                         │                │        │               │ POL2026677875 │
31. │ 2026-03-17 07:06:45.044 │ PolicyIssuance       │ completed                     │                   │           0 │                         │                │        │ Sneha Reddy   │ POL2026677875 │
32. │ 2026-03-17 07:06:45.100 │ Notification         │ start                         │                   │           0 │                         │                │        │               │ POL2026677875 │
33. │ 2026-03-17 07:06:45.100 │ Notification         │ email_sending                 │                   │           0 │                         │                │        │ Sneha Reddy   │ POL2026677875 │
34. │ 2026-03-17 07:06:45.100 │ Notification         │ email_sent                    │                   │           0 │                         │                │        │               │ POL2026677875 │
35. │ 2026-03-17 07:06:45.101 │ Notification         │ sms_sending                   │                   │           0 │                         │                │        │               │ POL2026677875 │
36. │ 2026-03-17 07:06:45.101 │ Notification         │ sms_sent                      │                   │           0 │                         │                │        │               │ POL2026677875 │
37. │ 2026-03-17 07:06:45.101 │ Notification         │ document_delivery_preparation │                   │           0 │                         │                │        │               │ POL2026677875 │
38. │ 2026-03-17 07:06:46.101 │ Notification         │ completed                     │                   │           0 │                         │                │        │ Sneha Reddy   │ POL2026677875 │
    └─────────────────────────┴──────────────────────┴───────────────────────────────┴───────────────────┴─────────────┴─────────────────────────┴────────────────┴────────┴───────────────┴───────────────┘
