const riskService = require('./risk.service');
const { logger } = require('../../services/logger.service');

class RiskController {
  async assessRisk(req, res) {
    try {
      const riskData = req.body;
      
      logger.info('Risk assessment request received', {
        service: 'Risk-Controller',
        proposalId: riskData.proposalId
      });

      const result = await riskService.assessRisk(riskData);
      
      res.status(200).json(result);
    } catch (error) {
      logger.error('Error in risk assessment controller', {
        service: 'Risk-Controller',
        error: error.message
      });
      res.status(500).json({
        success: false,
        message: 'Failed to assess risk',
        error: error.message
      });
    }
  }
}

module.exports = new RiskController();
