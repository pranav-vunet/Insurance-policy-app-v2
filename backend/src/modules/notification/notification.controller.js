const notificationService = require('./notification.service');
const { logger } = require('../../services/logger.service');

class NotificationController {
  async sendNotifications(req, res) {
    try {
      const notificationData = req.body;
      
      logger.info('Notification request received', {
        service: 'Notification-Controller',
        proposalId: notificationData.proposalId,
        policyNumber: notificationData.policyNumber
      });

      const result = await notificationService.sendNotifications(notificationData);
      
      res.status(200).json(result);
    } catch (error) {
      logger.error('Error in notification controller', {
        service: 'Notification-Controller',
        error: error.message
      });
      res.status(500).json({
        success: false,
        message: 'Failed to send notifications',
        error: error.message
      });
    }
  }
}

module.exports = new NotificationController();
