const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const { logger, requestContext } = require('./services/logger.service');
const { v4: uuidv4 } = require('uuid');

// Import route modules
const proposalRoutes = require('./modules/proposal/proposal.routes');
const kycRoutes = require('./modules/kyc/kyc.routes');
const riskRoutes = require('./modules/risk-assessment/risk.routes');
const premiumRoutes = require('./modules/premium/premium.routes');
const paymentRoutes = require('./modules/payment/payment.routes');
const policyRoutes = require('./modules/policy/policy.routes');
const notificationRoutes = require('./modules/notification/notification.routes');

const app = express();

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Request context and logging middleware
app.use((req, res, next) => {
  // Extract transactionId from various sources
  let transactionId = req.get('x-transaction-id') || 
                      req.body.transactionId || 
                      req.body.proposalId;

  // For proposal submission, generate one if not present
  if (!transactionId && req.path === '/api/proposal/submit' && req.method === 'POST') {
    transactionId = uuidv4();
  }

  // Run the request in the AsyncLocalStorage context
  const apiEndpoint = `${req.method} ${req.path}`;
  requestContext.run({ transactionId, apiEndpoint }, () => {
    logger.info('Incoming Request', {
      service: 'API',
      ip: req.ip,
      userAgent: req.get('user-agent'),
      // Explicitly include it for the initial API log if we want to be sure
      transactionId 
    });
    
    // Add to response header for traceability
    if (transactionId) {
      res.setHeader('X-Transaction-ID', transactionId);
    }
    
    next();
  });
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// API Routes
app.use('/api/proposal', proposalRoutes);
app.use('/api/kyc', kycRoutes);
app.use('/api/risk-assessment', riskRoutes);
app.use('/api/premium', premiumRoutes);
app.use('/api/payment', paymentRoutes);
app.use('/api/policy', policyRoutes);
app.use('/api/notification', notificationRoutes);

// Error handling middleware
app.use((err, req, res, next) => {
  logger.error('Unhandled error', {
    service: 'API',
    error: err.message,
    stack: err.stack
  });
  res.status(500).json({
    error: 'Internal Server Error',
    message: err.message
  });
});

module.exports = app;
