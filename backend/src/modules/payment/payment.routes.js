const express = require('express');
const router = express.Router();
const paymentController = require('./payment.controller');

// POST /api/payment/authorize
router.post('/authorize', (req, res) => paymentController.authorizePayment(req, res));

module.exports = router;
