const express = require('express');
const router = express.Router();
const policyController = require('./policy.controller');

// POST /api/policy/issue
router.post('/issue', (req, res) => policyController.issuePolicy(req, res));

module.exports = router;
