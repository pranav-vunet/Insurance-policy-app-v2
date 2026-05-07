const premiumService = require('./premium.service');
const { logger } = require('../../services/logger.service');

class PremiumController {
  async calculatePremium(req, res) {
    try {
      const premiumData = req.body;
      
      logger.info('Premium calculation request received', {
        service: 'Premium-Controller',
        proposalId: premiumData.proposalId
      });

      const result = await premiumService.calculatePremium(premiumData);
      
      res.status(200).json(result);
    } catch (error) {
      logger.error('Error in premium controller', {
        service: 'Premium-Controller',
        error: error.message
      });
      res.status(500).json({
        success: false,
        message: 'Failed to calculate premium',
        error: error.message
      });
    }
  }
}

module.exports = new PremiumController();
