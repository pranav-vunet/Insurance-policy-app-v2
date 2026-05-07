const express = require('express');
const router = express.Router();
const proposalController = require('./proposal.controller');

// POST /api/proposal/submit
router.post('/submit', (req, res) => proposalController.submitProposal(req, res));

module.exports = router;
