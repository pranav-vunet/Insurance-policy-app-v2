# Log Structure and Transaction Tracing Guide

## Overview
This document explains the logging structure and how to trace transactions through the Policy Issuance journey.

## Log Directory Structure

```
logs/
├── step1-proposal/
│   ├── proposal.log           # All Step 1 logs
│   └── proposal-errors.log    # Step 1 errors only
├── step2-kyc/
│   ├── kyc.log                # All Step 2 logs
│   └── kyc-errors.log         # Step 2 errors only
├── step3-risk-assessment/
│   ├── risk.log               # All Step 3 logs
│   └── risk-errors.log        # Step 3 errors only
├── step4-premium-calculation/
│   ├── premium.log            # All Step 4 logs
│   └── premium-errors.log     # Step 4 errors only
├── step5-payment/
│   ├── payment.log            # All Step 5 logs
│   └── payment-errors.log     # Step 5 errors only
├── step6-policy-issuance/
│   ├── policy.log             # All Step 6 logs
│   └── policy-errors.log      # Step 6 errors only
├── step7-notification/
│   ├── notification.log       # All Step 7 logs
│   └── notification-errors.log # Step 7 errors only
├── combined.log               # All logs from all steps
└── error.log                  # All errors from all steps
```

## Log Entry Format

### Standard Format
```
[TIMESTAMP] [LEVEL] [SERVICE] [Step: STEP_NAME] [User: USER_TYPE] Message {JSON_DATA}
```

### Components
- **TIMESTAMP**: `YYYY-MM-DD HH:mm:ss`
- **LEVEL**: `INFO`, `WARN`, `ERROR`, `DEBUG`
- **SERVICE**: Usually `Policy-Issuance`
- **Step**: Step identifier (e.g., "Step 1: Proposal Submission")
- **User**: `CUSTOMER`, `ADMIN`, or `SYSTEM`
- **Message**: Human-readable action description
- **JSON_DATA**: Structured data including transactionId

## Transaction IDs

### Primary IDs for Tracing

1. **proposalId** (UUID)
   - Generated in Step 1
   - Present in ALL subsequent steps
   - **Use this to trace the entire journey**

2. **transactionId** (UUID)
   - Same as proposalId for most steps
   - In Step 5 (Payment), has separate paymentTransactionId
   - Consistently logged in all entries

3. **policyNumber** (String)
   - Generated in Step 6
   - Format: `POL{YEAR}{6-digit-random}`
   - Used in Steps 6 and 7

## Step-by-Step Log Details

### Step 1: Proposal Submission
**Log File**: `logs/step1-proposal/proposal.log`

**Key Fields**:
- `transactionId` / `proposalId`
- `customerName`
- `sumAssured`
- `term`
- `occupation`
- `channel`
- `status`
- `triggeredBy: "CUSTOMER"`

**Sample Entry**:
```json
[2026-03-05 10:15:30] [INFO] [Policy-Issuance] [Step: Step 1: Proposal Submission] [User: CUSTOMER] Proposal submitted successfully {
  "transactionId": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  "proposalId": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  "customerName": "Rajesh Kumar",
  "sumAssured": 5000000,
  "term": 20,
  "occupation": "Software Engineer",
  "channel": "PORTAL",
  "status": "SUBMITTED"
}
```

### Step 2: KYC Verification
**Log File**: `logs/step2-kyc/kyc.log`

**Key Fields**:
- `transactionId` / `proposalId`
- `aadhaarMasked`
- `panMasked`
- `verificationType`
- `city`, `state`, `pincode`
- `kycStatus`
- `triggeredBy: "CUSTOMER"`

**Sample Entry**:
```json
[2026-03-05 10:16:45] [INFO] [Policy-Issuance] [Step: Step 2: KYC Verification] [User: CUSTOMER] KYC verification completed successfully {
  "transactionId": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  "proposalId": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  "kycStatus": "VERIFIED",
  "aadhaarVerified": true,
  "panVerified": true,
  "addressVerified": true,
  "verifiedAt": "2026-03-05T10:16:45.123Z"
}
```

### Step 3: Risk Assessment
**Log File**: `logs/step3-risk-assessment/risk.log`

**Key Fields**:
- `transactionId` / `proposalId`
- `age`
- `occupation`
- `sumAssured`
- `riskScore`
- `riskCategory`
- `decision`
- `medicalCheckRequired`
- `triggeredBy: "SYSTEM"`

**Sample Entry**:
```json
[2026-03-05 10:17:50] [INFO] [Policy-Issuance] [Step: Step 3: Risk Assessment] [User: SYSTEM] Risk assessment completed {
  "transactionId": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  "proposalId": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  "riskScore": 45,
  "riskCategory": "MEDIUM",
  "decision": "APPROVED",
  "medicalCheckRequired": false,
  "assessedAt": "2026-03-05T10:17:50.456Z"
}
```

### Step 4: Premium Calculation
**Log File**: `logs/step4-premium-calculation/premium.log`

**Key Fields**:
- `transactionId` / `proposalId`
- `basePremium`
- `ridersPremium`
- `discount`
- `gst`
- `totalPremium`
- `frequency`
- `triggeredBy: "SYSTEM"`

**Sample Entry**:
```json
[2026-03-05 10:18:25] [INFO] [Policy-Issuance] [Step: Step 4: Premium Calculation] [User: SYSTEM] Premium calculation completed {
  "transactionId": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  "proposalId": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  "basePremium": 28500,
  "ridersPremium": 2500,
  "discount": 0,
  "gst": 5580,
  "totalPremium": 36580,
  "frequency": "ANNUAL",
  "calculatedAt": "2026-03-05T10:18:25.789Z"
}
```

### Step 5: Payment Authorization
**Log File**: `logs/step5-payment/payment.log`

**Key Fields**:
- `transactionId` (same as proposalId)
- `proposalId`
- `paymentTransactionId` (separate payment transaction ID)
- `amount`
- `paymentMethod`
- `paymentStatus`
- `referenceNumber`
- `triggeredBy: "CUSTOMER"`

**Sample Entry**:
```json
[2026-03-05 10:20:10] [INFO] [Policy-Issuance] [Step: Step 5: Payment Authorization] [User: CUSTOMER] Payment authorized successfully {
  "transactionId": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  "proposalId": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  "paymentTransactionId": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "referenceNumber": "REF1709631610123",
  "amount": 36580,
  "paymentMethod": "CREDIT_CARD",
  "authorizedAt": "2026-03-05T10:20:10.012Z"
}
```

### Step 6: Policy Issuance
**Log File**: `logs/step6-policy-issuance/policy.log`

**Key Fields**:
- `transactionId` / `proposalId`
- `policyNumber` ⭐ (NEW - generated here)
- `customerName`
- `sumAssured`
- `term`
- `status`
- `documentId`
- `triggeredBy: "SYSTEM"`

**Sample Entry**:
```json
[2026-03-05 10:21:30] [INFO] [Policy-Issuance] [Step: Step 6: Policy Issuance] [User: SYSTEM] Policy issued successfully {
  "transactionId": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  "proposalId": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  "policyNumber": "POL2026345678",
  "customerName": "Rajesh Kumar",
  "sumAssured": 5000000,
  "term": 20,
  "status": "ACTIVE",
  "issuedAt": "2026-03-05T10:21:30.345Z",
  "expiryDate": "2046-03-05T10:21:30.345Z",
  "documentId": "doc-uuid-here"
}
```

### Step 7: Customer Notification
**Log File**: `logs/step7-notification/notification.log`

**Key Fields**:
- `transactionId` / `proposalId`
- `policyNumber`
- `customerName`
- `notificationType`
- `recipient`
- `messageId`
- `notifications` (array)
- `triggeredBy: "SYSTEM"`

**Sample Entry**:
```json
[2026-03-05 10:22:00] [INFO] [Policy-Issuance] [Step: Step 7: Customer Notification] [User: SYSTEM] All notifications sent successfully {
  "transactionId": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  "proposalId": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  "policyNumber": "POL2026345678",
  "customerName": "Rajesh Kumar",
  "notificationCount": 3,
  "notifications": [
    {"type": "EMAIL", "status": "SENT", "messageId": "EMAIL-1709631720123"},
    {"type": "SMS", "status": "DELIVERED", "messageId": "SMS-1709631720456"},
    {"type": "DOCUMENT_DELIVERY", "status": "SCHEDULED", "messageId": "DOC-1709631720789"}
  ]
}
```

## How to Trace a Transaction

### Method 1: Search by proposalId (Recommended)

**PowerShell (Windows)**:
```powershell
# Search all logs
Get-ChildItem -Path ".\logs" -Recurse -Filter "*.log" | Select-String -Pattern "f47ac10b-58cc-4372-a567-0e02b2c3d479"

# Search specific step
Get-Content ".\logs\step1-proposal\proposal.log" | Select-String -Pattern "f47ac10b-58cc-4372-a567-0e02b2c3d479"
```

**Bash (Linux/Mac)**:
```bash
# Search all logs
grep -r "f47ac10b-58cc-4372-a567-0e02b2c3d479" logs/

# Search specific step
grep "f47ac10b-58cc-4372-a567-0e02b2c3d479" logs/step1-proposal/proposal.log
```

### Method 2: Search by policyNumber

**PowerShell**:
```powershell
Get-ChildItem -Path ".\logs" -Recurse -Filter "*.log" | Select-String -Pattern "POL2026345678"
```

**Bash**:
```bash
grep -r "POL2026345678" logs/
```

### Method 3: Search by customerName

**PowerShell**:
```powershell
Get-ChildItem -Path ".\logs" -Recurse -Filter "*.log" | Select-String -Pattern "Rajesh Kumar"
```

**Bash**:
```bash
grep -r "Rajesh Kumar" logs/
```

## Common Troubleshooting Scenarios

### Scenario 1: Find why a policy was not issued

1. Get proposalId from customer or Step 1 log
2. Search across all steps:
   ```powershell
   Get-ChildItem -Path ".\logs" -Recurse -Filter "*errors.log" | Select-String -Pattern "<proposalId>"
   ```
3. Check which step failed
4. Review detailed logs in that step's folder

### Scenario 2: Trace payment issues

1. Search Step 5 logs for proposalId
2. Look for `paymentStatus: "FAILED"`
3. Check `failureReason` in logs
4. Verify `paymentTransactionId` with payment gateway

### Scenario 3: Verify complete journey status

Search combined.log for proposalId and look for these key messages:
- ✅ "Proposal submitted successfully"
- ✅ "KYC verification completed successfully"
- ✅ "Risk assessment completed"
- ✅ "Premium calculation completed"
- ✅ "Payment authorized successfully"
- ✅ "Policy issued successfully"
- ✅ "All notifications sent successfully"

### Scenario 4: Find all high-value policies

```powershell
Get-Content ".\logs\step1-proposal\proposal.log" | Select-String -Pattern '"sumAssured":\s*([5-9]\d{7,}|[1-9]\d{8,})'
```

### Scenario 5: Find all manual approvals

```powershell
Get-ChildItem -Path ".\logs" -Recurse -Filter "*.log" | Select-String -Pattern "MANUALLY_APPROVED|approval"
```

## Log Retention and Management

### Recommendations:
- Keep step-specific logs for **90 days** for troubleshooting
- Archive combined.log monthly
- Keep error logs for **1 year**
- Rotate logs when they exceed 100MB

### Log Rotation (add to backend):
```javascript
// In winston transport configuration
new winston.transports.File({
  filename: 'logs/step1-proposal/proposal.log',
  maxsize: 104857600, // 100MB
  maxFiles: 10,
  tailable: true
})
```

## Best Practices

1. ✅ **Always include proposalId** in every log entry
2. ✅ **Use structured JSON** for searchability
3. ✅ **Log before and after critical operations**
4. ✅ **Include timestamps** for chronological tracing
5. ✅ **Separate ERROR logs** for quick issue identification
6. ✅ **Mask sensitive data** (PAN, Aadhaar, card numbers)
7. ✅ **Include user context** (CUSTOMER/ADMIN/SYSTEM)
8. ✅ **Log approval/rejection decisions** with reasons

## Integration with Monitoring Tools

For production, integrate with:
- **ELK Stack** (Elasticsearch, Logstash, Kibana)
- **Splunk**
- **DataDog**
- **New Relic**

These tools can automatically correlate logs by transactionId/proposalId and provide visual dashboards.
