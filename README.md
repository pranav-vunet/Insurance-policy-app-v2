# Insurance Policy Issuance Application

A full-stack insurance application demonstrating a complete **7-step Policy Issuance Journey** with structured logging, retry mechanisms, and ClickHouse-based observability for VuNet VSMAPS demos.

## 🎯 Features

### Business Journey
7-step Policy Issuance Process:
1. **Proposal Submission** - Customer details and policy requirements
2. **KYC Verification** - Aadhaar, PAN, and address validation
3. **Risk Assessment** - Underwriting and risk evaluation
4. **Premium Calculation** - Dynamic premium computation
5. **Payment Authorization** - Secure payment processing
6. **Policy Issuance** - Policy document generation
7. **Customer Notification** - Email/SMS delivery

### Key Capabilities
- ✅ **Manual Approval Workflows** - Admin intervention at critical steps
- 🔄 **Retry Mechanism** - KYC and Payment retry with same transaction ID
- 📊 **Business Metrics Tracking** - RETRY_ATTEMPT, SUCCESS_AFTER_RETRY, REJECTION_AFTER_RETRIES
- 🔍 **Journey Observability** - Transaction ID stitching across all steps
- 📝 **Comprehensive Logging** - Winston-based logging with 7 step-specific folders
- 🧪 **Simulation Controls** - Toggle success/technical decline/business decline scenarios

### Demo Simulation
Interactive radio buttons at KYC and Payment steps:
- **✓ Success (Default)** - All operations proceed smoothly
- **⚠️ Technical Decline** - Simulates realistic technical errors (timeouts, connection failures, SSL errors, etc.)
- **🚫 Business Decline** - Simulates business policy violations (watchlist, limits exceeded, fraud detection, etc.)

## 🛠️ Tech Stack

**Backend:**
- Node.js with Express.js v4.18.2
- Winston v3.11.0 for structured logging
- UUID for transaction tracking
- CORS, Body-Parser

**Frontend:**
- React 18.2.0
- Vite 5.0.8 for fast development
- Axios for API calls
- CSS for styling

## 📋 Prerequisites

- Node.js v16+ and npm
- Git
- Port 5000 (Backend) and 3000 (Frontend) available

## 🚀 Quick Start

### 1. Clone the Repository

```bash
git clone https://github.com/<your-username>/InsuranceApp.git
cd InsuranceApp
```

### 2. Install Dependencies

**Backend:**
```bash
cd backend
npm install
```

**Frontend:**
```bash
cd ../frontend
npm install
```

### 3. Start the Application

**Option A: Using separate terminals**

Terminal 1 (Backend):
```bash
cd backend
node src/server.js
```

Terminal 2 (Frontend):
```bash
cd frontend
npm run dev
```

**Option B: Using PowerShell (Windows)**

```powershell
# Start Backend (background)
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd 'backend'; node src/server.js"

# Start Frontend (background)
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd 'frontend'; npm run dev"
```

### 4. Access the Application

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:5000
- **Logs**: `backend/logs/` directory

## 📁 Project Structure

```
InsuranceApp/
├── backend/
│   ├── src/
│   │   ├── modules/
│   │   │   ├── proposal/
│   │   │   ├── kyc/
│   │   │   ├── risk-assessment/
│   │   │   ├── premium/
│   │   │   ├── payment/
│   │   │   ├── policy/
│   │   │   └── notification/
│   │   ├── services/
│   │   │   └── logger.service.js
│   │   ├── app.js
│   │   └── server.js
│   ├── logs/
│   │   ├── step1-proposal/
│   │   ├── step2-kyc/
│   │   ├── step3-risk-assessment/
│   │   ├── step4-premium-calculation/
│   │   ├── step5-payment/
│   │   ├── step6-policy-issuance/
│   │   └── step7-notification/
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── ProposalForm.jsx
│   │   │   ├── KYCVerification.jsx
│   │   │   ├── RiskAssessment.jsx
│   │   │   ├── PremiumCalculation.jsx
│   │   │   ├── PaymentAuthorization.jsx
│   │   │   ├── PolicyIssuance.jsx
│   │   │   ├── NotificationConfirmation.jsx
│   │   │   └── RejectionSection.jsx
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
│
├── configs/
│   └── clickhouse-insurance-fix.sql   # ClickHouse DDL + Kafka MV schema
├── docs/
│   └── CLICKHOUSE_QUERIES.md          # Observability queries for VuNet
├── .gitignore
└── README.md
```

## 🔧 Configuration

### Backend Configuration
The backend runs on port 5000 by default. To change:

Edit `backend/src/server.js`:
```javascript
const PORT = process.env.PORT || 5000;
```

### Frontend Configuration
The frontend expects the API at `http://localhost:5000`. Update proxy in `frontend/vite.config.js` if needed:

```javascript
export default defineConfig({
  server: {
    port: 3000,
    proxy: {
      '/api': 'http://localhost:5000'
    }
  }
})
```

## 📊 Journey Observability

### Log Structure
Each step writes to its dedicated log folder with:
- **Transaction ID**: Consistent `proposalId` across all 7 steps
- **Business Metrics**: Tagged with metric types for aggregation
- **Retry Tracking**: `retryCount`, timestamps, time between attempts
- **Technical Errors**: Full error codes, stack traces, affected services, HTTP status codes
- **Business Declines**: Detailed business rule violation reasons

### Sample Log Query (for Vunet)
```
Query by proposalId: "83cca915-80fd-4d6b-96f6-8aec435db3b3"
- Trace entire customer journey across 7 steps
- Analyze retry patterns and success rates
- Identify bottlenecks with time metrics
- Root cause analysis for technical failures
```

### Business Metrics
- `SUCCESS_FIRST_ATTEMPT` - Successful on first try
- `RETRY_ATTEMPT` - Customer initiated retry
- `SUCCESS_AFTER_RETRY` - Successful after N retries
- `REJECTION_AFTER_RETRIES` - Failed after multiple attempts

## 🧪 Testing Scenarios

### Successful Flow
1. Keep all simulation toggles on **"✓ Success"** (default)
2. Complete all 7 steps without failures
3. Verify journey in logs by searching for `proposalId`

### Technical Failures
1. At KYC or Payment step, select **"⚠️ Technical Decline"**
2. Submit the form
3. Observe realistic technical error with:
   - Error codes (e.g., `KYC_SRV_TIMEOUT`, `PG_GATEWAY_TIMEOUT`)
   - Stack traces
   - Affected service names
   - HTTP status codes
4. Click **"🔄 Retry"** button
5. Verify logs show retry metrics and same `proposalId`

### Business Declines
1. At KYC or Payment step, select **"🚫 Business Decline"**
2. Submit the form
3. Observe business policy violation reasons:
   - Watchlist matches
   - Limit exceeded
   - Document mismatches
   - Fraud detection alerts
4. Use retry button to attempt again

## 🐛 Troubleshooting

### Port Already in Use
```bash
# Windows
netstat -ano | findstr :5000
taskkill /PID <PID> /F

# Linux/Mac
lsof -ti:5000 | xargs kill -9
```

### Module Not Found Errors
```bash
# Clear node_modules and reinstall
rm -rf node_modules package-lock.json
npm install
```

### CORS Errors
Ensure backend CORS is configured in `backend/src/server.js`:
```javascript
app.use(cors({
  origin: 'http://localhost:3000',
  credentials: true
}));
```

## 📦 Deployment

### Backend Deployment (Node.js hosting)

**Heroku:**
```bash
cd backend
heroku create your-insurance-app-api
git subtree push --prefix backend heroku main
```

**PM2 (Production):**
```bash
npm install -g pm2
cd backend
pm2 start src/server.js --name insurance-backend
pm2 save
pm2 startup
```

### Frontend Deployment

**Vercel:**
```bash
cd frontend
npm install -g vercel
vercel
```

**Netlify:**
```bash
cd frontend
npm run build
# Upload dist/ folder to Netlify
```

**Update API URL in production:**
Edit `frontend/vite.config.js` or use environment variables:
```javascript
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
```

## 🎥 Demo for Vunet

This application is designed to demonstrate **business journey observability**:

1. **Journey Stitching**: Track customer from proposal to notification using `proposalId`
2. **Retry Analysis**: Visualize retry patterns, conversion funnels
3. **Technical Monitoring**: Map service dependencies, error propagation
4. **Business Metrics**: Success rates, decline reasons, bottleneck identification
5. **Time Analytics**: Step duration, time between retries, SLA monitoring

### Demo Script
1. Complete a successful journey (all steps)
2. Show logs stitched by `proposalId` in log aggregation tool
3. Simulate technical failure at KYC with retry
4. Show retry metrics: `retryCount`, time calculations, `SUCCESS_AFTER_RETRY`
5. Simulate business decline at Payment
6. Show different error handling: technical vs business
7. Query logs for specific error codes or business metrics
8. Build dashboard showing conversion funnel with retry stages

## 👥 Contributing

This is a demonstration application. For improvements:
1. Fork the repository
2. Create a feature branch
3. Make changes
4. Submit a pull request

## 📄 License

MIT License - Feel free to use for demos and learning.

## 🙋 Support

For issues or questions:
- Check logs in `backend/logs/combined.log`
- Review browser console for frontend errors
- Verify both servers are running on ports 5000 and 3000

---

**Built for demonstrating business journey observability with Vunet** 🚀
