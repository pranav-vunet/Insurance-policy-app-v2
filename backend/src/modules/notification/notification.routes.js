const express = require('express');
const router = express.Router();
const notificationController = require('./notification.controller');

// POST /api/notification/send
router.post('/send', (req, res) => notificationController.sendNotifications(req, res));

module.exports = router;
