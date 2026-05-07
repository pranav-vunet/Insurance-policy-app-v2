const paymentService = require('./payment.service');
const { logger } = require('../../services/logger.service');

class PaymentController {
  async authorizePayment(req, res) {
    try {
      const paymentData = req.body;
      
      logger.info('Payment authorization request received', {
        service: 'Payment-Controller',
        proposalId: paymentData.proposalId
      });

      const result = await paymentService.authorizePayment(paymentData);
      
      res.status(200).json(result);
    } catch (error) {
      logger.error('Error in payment controller', {
        service: 'Payment-Controller',
        error: error.message
      });
      res.status(500).json({
        success: false,
        message: 'Failed to authorize payment',
        error: error.message
      });
    }
  }
}

module.exports = new PaymentController();
