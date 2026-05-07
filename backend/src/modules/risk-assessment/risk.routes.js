const express = require('express');
const router = express.Router();
const riskController = require('./risk.controller');

// POST /api/risk-assessment/assess
router.post('/assess', (req, res) => riskController.assessRisk(req, res));

module.exports = router;
