-- ============================================================================
-- INSURANCE SCHEMA FIX - DROP AND RECREATE
-- Run this script to fix the column mismatch issue
-- ============================================================================

-- ============================================================================
-- STEP 1: DROP ALL EXISTING INSURANCE OBJECTS (in correct order)
-- Run these DROP statements first
-- ============================================================================

-- Drop Materialized Views FIRST (they depend on other tables)
DROP VIEW IF EXISTS vusmart.vlogs_insurance_logs_kafkaenginemv ON CLUSTER '{cluster}' SYNC;
DROP VIEW IF EXISTS vusmart.vtrans_insurance_trans_mv ON CLUSTER '{cluster}' SYNC;
DROP VIEW IF EXISTS vusmart.step3_risk_analytics_mv ON CLUSTER '{cluster}' SYNC;
DROP VIEW IF EXISTS vusmart.daily_risk_aggregates_mv ON CLUSTER '{cluster}' SYNC;

-- Drop legacy broken MVs (use old column names like transactionId, amount)
DROP VIEW IF EXISTS vusmart.mv_payment_analytics ON CLUSTER '{cluster}' SYNC;
DROP VIEW IF EXISTS vusmart.mv_daily_journey_metrics ON CLUSTER '{cluster}' SYNC;
DROP VIEW IF EXISTS vusmart.mv_hourly_performance ON CLUSTER '{cluster}' SYNC;

-- Drop Regular Views
DROP VIEW IF EXISTS vusmart.vtrans_insurance_api_transactions_view ON CLUSTER '{cluster}';
DROP VIEW IF EXISTS vusmart.vtrans_insurance_cob_log_view ON CLUSTER '{cluster}';
DROP VIEW IF EXISTS vusmart.vtrans_insurance_cob_transactions_view ON CLUSTER '{cluster}';
DROP VIEW IF EXISTS vusmart.vtrans_insurance_uw_log_view ON CLUSTER '{cluster}';
DROP VIEW IF EXISTS vusmart.vtrans_insurance_uw_transactions_view ON CLUSTER '{cluster}';
DROP VIEW IF EXISTS vusmart.vtrans_insurance_pay_log_view ON CLUSTER '{cluster}';
DROP VIEW IF EXISTS vusmart.vtrans_insurance_pay_transactions_view ON CLUSTER '{cluster}';
DROP VIEW IF EXISTS vusmart.vtrans_insurance_pol_log_view ON CLUSTER '{cluster}';
DROP VIEW IF EXISTS vusmart.vtrans_insurance_pol_transactions_view ON CLUSTER '{cluster}';
DROP VIEW IF EXISTS vusmart.vtrans_insurance_summary_view ON CLUSTER '{cluster}';
DROP VIEW IF EXISTS vusmart.vtrans_insurance_summary_transactions_view ON CLUSTER '{cluster}';
DROP VIEW IF EXISTS vusmart.vtrans_insurance_daily_metrics ON CLUSTER '{cluster}';
DROP VIEW IF EXISTS vusmart.vtrans_insurance_funnel_view ON CLUSTER '{cluster}';
DROP VIEW IF EXISTS vusmart.vtrans_insurance_payment_analytics ON CLUSTER '{cluster}';

-- Drop Kafka Engine table (this stops consumption)
DROP TABLE IF EXISTS vusmart.vlogs_insurance_logs_kafkaengine ON CLUSTER '{cluster}' SYNC;

-- Drop Distributed tables
DROP TABLE IF EXISTS vusmart.vlogs_insurance_logs ON CLUSTER '{cluster}' SYNC;
DROP TABLE IF EXISTS vusmart.vtrans_insurance_trans ON CLUSTER '{cluster}' SYNC;

-- Drop Physical Data tables LAST
DROP TABLE IF EXISTS vusmart.vlogs_insurance_logs_data ON CLUSTER '{cluster}' SYNC;
DROP TABLE IF EXISTS vusmart.vtrans_insurance_trans_data ON CLUSTER '{cluster}' SYNC;
DROP TABLE IF EXISTS vusmart.step3_risk_analytics ON CLUSTER '{cluster}' SYNC;
DROP TABLE IF EXISTS vusmart.daily_risk_aggregates ON CLUSTER '{cluster}' SYNC;


-- ============================================================================
-- STEP 2: RECREATE TABLES WITH CORRECT SCHEMA
-- ============================================================================

-- ============================================================================
-- RAW LOGS TABLE (includes log_type and action columns)
-- ============================================================================

CREATE TABLE vusmart.vlogs_insurance_logs_data ON CLUSTER '{cluster}'
(
    `timestamp` DateTime64(3),
    `txn_ref_id` String COMMENT 'Journey tracking ID (same across all stages)',
    `proposal_id` String COMMENT 'Insurance proposal/application ID',
    
    -- Log Classification (from Grok parsing block)
    `log_type` LowCardinality(String) COMMENT 'step1_proposal, step2_kyc, step3_risk, step4_premium, step5_payment, step6_policy, step7_notification',
    `action` LowCardinality(String) COMMENT 'start, validation, completed, failed, retry, etc.',
    `ins_stage` LowCardinality(String) COMMENT 'ProposalSubmission, KYCVerification, RiskAssessment, PremiumCalculation, PaymentAuthorization, PolicyIssuance, Notification',
    `touchpoint` LowCardinality(String) COMMENT 'Business layer: COB, UW, PAY, POL',
    `leg_type` LowCardinality(String) COMMENT 'API leg: START, END, VALIDATION, etc.',
    
    -- API Tracking
    `api_name` LowCardinality(String) COMMENT 'API/Service name called',
    `response_time_ms` Int64 DEFAULT 0,
    `status` LowCardinality(String) COMMENT 'SUCCESS, FAILURE, PENDING',
    `txn_channel` LowCardinality(String) COMMENT 'PORTAL, MOBILE, AGENT, API',
    `https_status_code` LowCardinality(String),
    `message` String,
    `response_code` String,
    `response_desc` String,
    `response_category` LowCardinality(String),
    `failed_at` String,
    
    -- Customer Information
    `customer_name` String,
    `email_id` String,
    `mobile_no` String,
    `date_of_birth` String,
    `person_age` UInt32 DEFAULT 0,
    `occupation` LowCardinality(String),
    
    -- KYC Fields
    `aadhaar` String COMMENT 'Masked Aadhaar',
    `pan` String COMMENT 'Masked PAN',
    `aadhaar_status` LowCardinality(String),
    `pan_status` LowCardinality(String),
    `kyc_status` LowCardinality(String),
    `city` String,
    `state` String,
    `pincode` String,
    
    -- Insurance Specific
    `sum_assured` Float64 DEFAULT 0,
    `term_years` UInt32 DEFAULT 0,
    `risk_score` Int32 DEFAULT 0,
    `risk_category` LowCardinality(String) COMMENT 'LOW, MEDIUM, HIGH, CRITICAL',
    `underwriting_decision` LowCardinality(String) COMMENT 'APPROVED, REJECTED, REFER',
    `medical_required` LowCardinality(String) DEFAULT '' COMMENT 'true or false as string',
    
    -- Premium Fields
    `base_premium` Float64 DEFAULT 0,
    `riders_premium` Float64 DEFAULT 0,
    `discount` Float64 DEFAULT 0,
    `gst` Float64 DEFAULT 0,
    `total_premium` Float64 DEFAULT 0,
    `payment_frequency` LowCardinality(String) COMMENT 'MONTHLY, QUARTERLY, SEMI_ANNUAL, ANNUAL',
    
    -- Payment Fields
    `payment_txn_id` String COMMENT 'Unique per payment attempt',
    `payment_amount` Float64 DEFAULT 0,
    `payment_method` LowCardinality(String) COMMENT 'UPI, CARD, NETBANKING, NACH',
    `bank_name` String,
    `account_number` String COMMENT 'Masked',
    `payment_reference` String,
    `retry_count` UInt32 DEFAULT 0,
    `retry_attempt` UInt32 DEFAULT 0,
    `payment_failure_reason` String,
    
    -- Policy Fields
    `policy_number` String,
    `policy_status` LowCardinality(String) COMMENT 'ACTIVE, PENDING, CANCELLED',
    `document_id` String,
    `document_type` String,
    `issued_at` DateTime64(3) NULL,
    `expiry_date` DateTime64(3) NULL,
    
    -- Notification Fields
    `notification_type` LowCardinality(String) COMMENT 'EMAIL, SMS, PUSH',
    `message_id` String,
    `recipient` String,
    `delivery_method` String,
    `notification_count` UInt32 DEFAULT 0,
    
    -- Rejection/Failure
    `rejection_reason` String,
    
    -- Metadata
    `insert_date` DateTime64(3) DEFAULT now(),
    `is_real` Bool DEFAULT false
)
ENGINE = ReplicatedMergeTree('/clickhouse/tables/{uuid}/{shard}', '{replica}')
PARTITION BY toYYYYMMDD(timestamp)
PRIMARY KEY (timestamp, txn_ref_id)
ORDER BY (timestamp, txn_ref_id, ins_stage)
SETTINGS index_granularity = 8192;


-- Distributed query table
CREATE TABLE vusmart.vlogs_insurance_logs ON CLUSTER '{cluster}'
(
    `timestamp` DateTime64(3),
    `txn_ref_id` String,
    `proposal_id` String,
    `log_type` LowCardinality(String),
    `action` LowCardinality(String),
    `ins_stage` LowCardinality(String),
    `touchpoint` LowCardinality(String),
    `leg_type` LowCardinality(String),
    `api_name` LowCardinality(String),
    `response_time_ms` Int64,
    `status` LowCardinality(String),
    `txn_channel` LowCardinality(String),
    `https_status_code` LowCardinality(String),
    `message` String,
    `response_code` String,
    `response_desc` String,
    `response_category` LowCardinality(String),
    `failed_at` String,
    `customer_name` String,
    `email_id` String,
    `mobile_no` String,
    `date_of_birth` String,
    `person_age` UInt32,
    `occupation` LowCardinality(String),
    `aadhaar` String,
    `pan` String,
    `aadhaar_status` LowCardinality(String),
    `pan_status` LowCardinality(String),
    `kyc_status` LowCardinality(String),
    `city` String,
    `state` String,
    `pincode` String,
    `sum_assured` Float64,
    `term_years` UInt32,
    `risk_score` Int32,
    `risk_category` LowCardinality(String),
    `underwriting_decision` LowCardinality(String),
    `medical_required` LowCardinality(String),
    `base_premium` Float64,
    `riders_premium` Float64,
    `discount` Float64,
    `gst` Float64,
    `total_premium` Float64,
    `payment_frequency` LowCardinality(String),
    `payment_txn_id` String,
    `payment_amount` Float64,
    `payment_method` LowCardinality(String),
    `bank_name` String,
    `account_number` String,
    `payment_reference` String,
    `retry_count` UInt32,
    `retry_attempt` UInt32,
    `payment_failure_reason` String,
    `policy_number` String,
    `policy_status` LowCardinality(String),
    `document_id` String,
    `document_type` String,
    `issued_at` DateTime64(3),
    `expiry_date` DateTime64(3),
    `notification_type` LowCardinality(String),
    `message_id` String,
    `recipient` String,
    `delivery_method` String,
    `notification_count` UInt32,
    `rejection_reason` String,
    `insert_date` DateTime64(3),
    `is_real` Bool
)
ENGINE = Distributed('{cluster}', 'vusmart', 'vlogs_insurance_logs_data', rand());


-- ============================================================================
-- KAFKA ENGINE TABLE
-- Column names MUST match the JSON field names from Grok output exactly
-- ============================================================================

CREATE TABLE vusmart.vlogs_insurance_logs_kafkaengine ON CLUSTER '{cluster}'
(
    `timestamp` DateTime64(3),
    `txn_ref_id` String,
    `proposal_id` String,
    `log_type` String,
    `action` String,
    `ins_stage` String,
    `touchpoint` String,
    `leg_type` String,
    `api_name` String,
    `response_time_ms` Int64,
    `status` String,
    `txn_channel` String,
    `https_status_code` String,
    `message` String,
    `response_code` String,
    `response_desc` String,
    `response_category` String,
    `failed_at` String,
    `customer_name` String,
    `email_id` String,
    `mobile_no` String,
    `date_of_birth` String,
    `person_age` UInt32,
    `occupation` String,
    `aadhaar` String,
    `pan` String,
    `aadhaar_status` String,
    `pan_status` String,
    `kyc_status` String,
    `city` String,
    `state` String,
    `pincode` String,
    `sum_assured` Float64,
    `term_years` UInt32,
    `risk_score` Int32,
    `risk_category` String,
    `underwriting_decision` String,
    `medical_required` String,
    `base_premium` Float64,
    `riders_premium` Float64,
    `discount` Float64,
    `gst` Float64,
    `total_premium` Float64,
    `payment_frequency` String,
    `payment_txn_id` String,
    `payment_amount` Float64,
    `payment_method` String,
    `bank_name` String,
    `account_number` String,
    `payment_reference` String,
    `retry_count` UInt32,
    `retry_attempt` UInt32,
    `payment_failure_reason` String,
    `policy_number` String,
    `policy_status` String,
    `document_id` String,
    `document_type` String,
    `issued_at` Nullable(DateTime64(3)),
    `expiry_date` Nullable(DateTime64(3)),
    `notification_type` String,
    `message_id` String,
    `recipient` String,
    `delivery_method` String,
    `notification_count` UInt32,
    `rejection_reason` String
)
ENGINE = Kafka('broker:9092', 'policyissuance-output', 'policyissuance-output-01', 'JSONEachRow')
SETTINGS 
    kafka_thread_per_consumer = 1, 
    kafka_num_consumers = 4,
    kafka_handle_error_mode = 'stream';


-- Materialized View for Kafka Ingestion
-- NOTE: coalesce() fallbacks extract fields from raw message when VuNet Grok
--       stage-level blocks (1-7) fail to parse them. Block 0 always runs and
--       populates ins_stage/log_type/touchpoint correctly; field extraction
--       into txn_ref_id, proposal_id etc. is done here as a safety net.
CREATE MATERIALIZED VIEW vusmart.vlogs_insurance_logs_kafkaenginemv ON CLUSTER '{cluster}' TO vusmart.vlogs_insurance_logs_data
AS SELECT
    timestamp,
    coalesce(nullIf(txn_ref_id,''), extract(message, '"transactionId":"([^"]+)"'))  AS txn_ref_id,
    coalesce(nullIf(proposal_id,''), extract(message, '"proposalId":"([^"]+)"'))     AS proposal_id,
    log_type,
    action,
    ins_stage,
    touchpoint,
    leg_type,
    api_name,
    response_time_ms,
    -- Derive status from action and message content (Grok never populates this column directly)
    multiIf(
        action = 'completed', 'SUCCESS',
        extract(message, '"rejectionReason":"([^"]+)"') != '', 'REJECTED',
        status
    ) AS status,
    txn_channel,
    https_status_code,
    message,
    response_code,
    response_desc,
    response_category,
    failed_at,
    coalesce(nullIf(customer_name,''), extract(message, '"customerName":"([^"]+)"')) AS customer_name,
    email_id,
    mobile_no,
    date_of_birth,
    person_age,
    occupation,
    aadhaar,
    pan,
    aadhaar_status,
    pan_status,
    kyc_status,
    city,
    state,
    pincode,
    sum_assured,
    term_years,
    risk_score,
    risk_category,
    underwriting_decision,
    medical_required,
    base_premium,
    riders_premium,
    discount,
    gst,
    total_premium,
    payment_frequency,
    payment_txn_id,
    payment_amount,
    payment_method,
    bank_name,
    account_number,
    payment_reference,
    -- Extract retryCount from JSON in message as fallback when Grok doesn't parse it
    GREATEST(retry_count, toUInt32OrZero(extract(message, '"retryCount":([0-9]+)'))) AS retry_count,
    retry_attempt,
    payment_failure_reason,
    coalesce(nullIf(policy_number,''), extract(message, '"policyNumber":"([^"]+)"')) AS policy_number,
    policy_status,
    document_id,
    document_type,
    issued_at,
    expiry_date,
    notification_type,
    message_id,
    recipient,
    delivery_method,
    notification_count,
    coalesce(nullIf(rejection_reason,''), extract(message, '"rejectionReason":"([^"]+)"')) AS rejection_reason
FROM vusmart.vlogs_insurance_logs_kafkaengine;


-- ============================================================================
-- AGGREGATED TRANSACTION TABLES
-- ============================================================================

CREATE TABLE vusmart.vtrans_insurance_trans_data ON CLUSTER '{cluster}'
(
    `txn_ref_id` String,
    `ins_stage` String,
    `touchpoint` SimpleAggregateFunction(anyLast, LowCardinality(String)),
    `txn_start_time` SimpleAggregateFunction(min, DateTime64(3)),
    `txn_end_time` SimpleAggregateFunction(max, DateTime64(3)),
    `response_time_ms` SimpleAggregateFunction(max, Int64),
    
    -- Customer
    `customer_name` SimpleAggregateFunction(any, Nullable(String)),
    `email_id` SimpleAggregateFunction(any, String),
    `mobile_no` SimpleAggregateFunction(any, String),
    `person_age` SimpleAggregateFunction(max, UInt32),
    `occupation` SimpleAggregateFunction(any, LowCardinality(String)),
    `txn_channel` SimpleAggregateFunction(anyLast, LowCardinality(String)),
    
    -- KYC
    `aadhaar` SimpleAggregateFunction(any, String),
    `pan` SimpleAggregateFunction(any, String),
    -- max() used (not anyLast) so non-empty values always win over '' across parallel Kafka consumer batches
    `aadhaar_status` SimpleAggregateFunction(max, LowCardinality(String)),
    `pan_status` SimpleAggregateFunction(max, LowCardinality(String)),
    `kyc_status` SimpleAggregateFunction(max, LowCardinality(String)),
    
    -- Insurance
    `sum_assured` SimpleAggregateFunction(max, Float64),
    `term_years` SimpleAggregateFunction(max, UInt32),
    `risk_score` SimpleAggregateFunction(max, Int32),
    `risk_category` SimpleAggregateFunction(max, LowCardinality(String)),
    `underwriting_decision` SimpleAggregateFunction(max, LowCardinality(String)),
    
    -- Premium
    `base_premium` SimpleAggregateFunction(max, Float64),
    `riders_premium` SimpleAggregateFunction(max, Float64),
    `total_premium` SimpleAggregateFunction(max, Float64),
    `payment_frequency` SimpleAggregateFunction(max, LowCardinality(String)),
    
    -- Payment
    `payment_method` SimpleAggregateFunction(max, LowCardinality(String)),
    `retry_count` SimpleAggregateFunction(max, UInt32),
    
    -- Policy
    `policy_number` SimpleAggregateFunction(any, Nullable(String)),
    `policy_status` SimpleAggregateFunction(max, LowCardinality(String)),
    `policy_issued_time` SimpleAggregateFunction(max, DateTime64(3)),
    
    -- Stage tracking
    `legs` AggregateFunction(groupArray, Tuple(String, DateTime64(3))),
    `failed_at` SimpleAggregateFunction(max, String),
    `api_name` SimpleAggregateFunction(max, String),
    `status` SimpleAggregateFunction(max, LowCardinality(String)),
    `response_code` SimpleAggregateFunction(max, String),
    `response_desc` SimpleAggregateFunction(max, String),
    `response_category` SimpleAggregateFunction(max, LowCardinality(String)),
    `rejection_reason` SimpleAggregateFunction(max, String),
    
    `insert_date` DateTime64(3) DEFAULT now(),
    
    PROJECTION projection_time
    (
        SELECT 
            txn_ref_id,
            ins_stage,
            touchpoint,
            txn_start_time,
            txn_end_time,
            customer_name,
            sum_assured,
            total_premium,
            policy_number,
            status,
            legs
        ORDER BY txn_end_time
    )
)
ENGINE = ReplicatedAggregatingMergeTree('/clickhouse/tables/{uuid}/{shard}', '{replica}')
PARTITION BY toYYYYMMDD(txn_end_time)
PRIMARY KEY (txn_ref_id, ins_stage)
ORDER BY (txn_ref_id, ins_stage)
SETTINGS index_granularity = 8192, deduplicate_merge_projection_mode = 'rebuild';


-- Distributed aggregated table
CREATE TABLE vusmart.vtrans_insurance_trans ON CLUSTER '{cluster}'
(
    `txn_ref_id` String,
    `ins_stage` String,
    `touchpoint` SimpleAggregateFunction(anyLast, LowCardinality(String)),
    `txn_start_time` SimpleAggregateFunction(min, DateTime64(3)),
    `txn_end_time` SimpleAggregateFunction(max, DateTime64(3)),
    `response_time_ms` SimpleAggregateFunction(max, Int64),
    `customer_name` SimpleAggregateFunction(any, Nullable(String)),
    `email_id` SimpleAggregateFunction(any, String),
    `mobile_no` SimpleAggregateFunction(any, String),
    `person_age` SimpleAggregateFunction(max, UInt32),
    `occupation` SimpleAggregateFunction(any, LowCardinality(String)),
    `txn_channel` SimpleAggregateFunction(anyLast, LowCardinality(String)),
    `aadhaar` SimpleAggregateFunction(any, String),
    `pan` SimpleAggregateFunction(any, String),
    `aadhaar_status` SimpleAggregateFunction(max, LowCardinality(String)),
    `pan_status` SimpleAggregateFunction(max, LowCardinality(String)),
    `kyc_status` SimpleAggregateFunction(max, LowCardinality(String)),
    `sum_assured` SimpleAggregateFunction(max, Float64),
    `term_years` SimpleAggregateFunction(max, UInt32),
    `risk_score` SimpleAggregateFunction(max, Int32),
    `risk_category` SimpleAggregateFunction(max, LowCardinality(String)),
    `underwriting_decision` SimpleAggregateFunction(max, LowCardinality(String)),
    `base_premium` SimpleAggregateFunction(max, Float64),
    `riders_premium` SimpleAggregateFunction(max, Float64),
    `total_premium` SimpleAggregateFunction(max, Float64),
    `payment_frequency` SimpleAggregateFunction(max, LowCardinality(String)),
    `payment_method` SimpleAggregateFunction(max, LowCardinality(String)),
    `retry_count` SimpleAggregateFunction(max, UInt32),
    `policy_number` SimpleAggregateFunction(any, Nullable(String)),
    `policy_status` SimpleAggregateFunction(max, LowCardinality(String)),
    `policy_issued_time` SimpleAggregateFunction(max, DateTime64(3)),
    `legs` AggregateFunction(groupArray, Tuple(String, DateTime64(3))),
    `failed_at` SimpleAggregateFunction(max, String),
    `api_name` SimpleAggregateFunction(max, String),
    `status` SimpleAggregateFunction(max, LowCardinality(String)),
    `response_code` SimpleAggregateFunction(max, String),
    `response_desc` SimpleAggregateFunction(max, String),
    `response_category` SimpleAggregateFunction(max, LowCardinality(String)),
    `rejection_reason` SimpleAggregateFunction(max, String),
    `insert_date` DateTime64(3) DEFAULT now()
)
ENGINE = Distributed('{cluster}', 'vusmart', 'vtrans_insurance_trans_data', rand());


-- Materialized View for Transaction Aggregation
CREATE MATERIALIZED VIEW vusmart.vtrans_insurance_trans_mv ON CLUSTER '{cluster}' TO vusmart.vtrans_insurance_trans_data
AS SELECT
    txn_ref_id,
    ins_stage,
    any(touchpoint) AS touchpoint,
    min(timestamp) AS txn_start_time,
    max(timestamp) AS txn_end_time,
    max(response_time_ms) AS response_time_ms,
    any(customer_name) AS customer_name,
    any(email_id) AS email_id,
    any(mobile_no) AS mobile_no,
    max(person_age) AS person_age,
    any(occupation) AS occupation,
    any(txn_channel) AS txn_channel,
    first_valueIf(aadhaar, aadhaar != '') AS aadhaar,
    first_valueIf(pan, pan != '') AS pan,
    -- maxIf used so non-empty values always win, regardless of Kafka consumer batch order
    maxIf(aadhaar_status, aadhaar_status != '') AS aadhaar_status,
    maxIf(pan_status, pan_status != '') AS pan_status,
    maxIf(kyc_status, kyc_status != '') AS kyc_status,
    max(sum_assured) AS sum_assured,
    max(term_years) AS term_years,
    max(risk_score) AS risk_score,
    maxIf(risk_category, risk_category != '') AS risk_category,
    maxIf(underwriting_decision, underwriting_decision != '') AS underwriting_decision,
    max(base_premium) AS base_premium,
    max(riders_premium) AS riders_premium,
    max(total_premium) AS total_premium,
    maxIf(payment_frequency, payment_frequency != '') AS payment_frequency,
    maxIf(payment_method, payment_method != '') AS payment_method,
    max(retry_count) AS retry_count,
    anyIf(policy_number, policy_number != '') AS policy_number,
    maxIf(policy_status, policy_status != '') AS policy_status,
    maxIf(timestamp, ins_stage = 'PolicyIssuance' AND leg_type = 'END') AS policy_issued_time,
    groupArrayState((leg_type, timestamp)) AS legs,
    maxIf(failed_at, failed_at != '') AS failed_at,
    maxIf(api_name, api_name != '') AS api_name,
    maxIf(status, status != '') AS status,
    maxIf(response_code, response_code != '') AS response_code,
    maxIf(response_desc, response_desc != '') AS response_desc,
    maxIf(response_category, response_category != '') AS response_category,
    maxIf(rejection_reason, rejection_reason != '') AS rejection_reason
FROM vusmart.vlogs_insurance_logs_data
GROUP BY txn_ref_id, ins_stage
ORDER BY txn_end_time ASC;


-- ============================================================================
-- BASIC VIEWS (no parameterized queries - comment out if not supported)
-- ============================================================================

-- Daily Journey Metrics (parameterized - may need adjustment for your ClickHouse version)
-- CREATE VIEW vusmart.vtrans_insurance_daily_metrics ON CLUSTER '{cluster}'
-- AS SELECT
--     toDate(txn_end_time) AS date,
--     touchpoint,
--     ins_stage,
--     count() AS total_transactions,
--     countIf(status = 'SUCCESS') AS successful,
--     countIf(status = 'FAILURE') AS failed,
--     round(countIf(status = 'SUCCESS') * 100.0 / count(), 2) AS success_rate,
--     avg(response_time_ms) AS avg_response_ms,
--     quantile(0.95)(response_time_ms) AS p95_response_ms
-- FROM vusmart.vtrans_insurance_trans
-- WHERE txn_end_time >= {from:DateTime} AND txn_end_time <= {to:DateTime}
-- GROUP BY date, touchpoint, ins_stage
-- ORDER BY date, touchpoint, ins_stage;


-- ============================================================================
-- VERIFICATION QUERIES
-- Run these after deployment to verify the schema is working
-- ============================================================================

-- Check tables exist
-- SELECT name, engine FROM system.tables WHERE database = 'vusmart' AND name LIKE '%insurance%';

-- Check Kafka consumer status
-- SELECT database, table, consumer_id, assignments.topic, num_messages_read, exceptions.text
-- FROM system.kafka_consumers WHERE database = 'vusmart' AND table LIKE '%insurance%';

-- Check for data (wait a few minutes after deployment)
-- SELECT count() FROM vusmart.vlogs_insurance_logs_data;
-- SELECT * FROM vusmart.vlogs_insurance_logs_data LIMIT 5 FORMAT Vertical;
