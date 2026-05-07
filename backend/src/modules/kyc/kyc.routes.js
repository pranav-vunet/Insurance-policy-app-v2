const express = require('express');
const router = express.Router();
const kycController = require('./kyc.controller');

// POST /api/kyc/verify
router.post('/verify', (req, res) => kycController.verifyKYC(req, res));

module.exports = router;
