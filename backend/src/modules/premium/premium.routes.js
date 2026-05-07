const express = require('express');
const router = express.Router();
const premiumController = require('./premium.controller');

// POST /api/premium/calculate
router.post('/calculate', (req, res) => premiumController.calculatePremium(req, res));

module.exports = router;
