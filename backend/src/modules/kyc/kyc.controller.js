const kycService = require('./kyc.service');
const { logger } = require('../../services/logger.service');

class KYCController {
  async verifyKYC(req, res) {
    try {
      const kycData = req.body;
      
      logger.info('KYC verification request received', {
        service: 'KYC-Controller',
        proposalId: kycData.proposalId
      });

      const result = await kycService.verifyKYC(kycData);
      
      res.status(200).json(result);
    } catch (error) {
      logger.error('Error in KYC controller', {
        service: 'KYC-Controller',
        error: error.message
      });
      res.status(500).json({
        success: false,
        message: 'Failed to verify KYC',
        error: error.message
      });
    }
  }
}

module.exports = new KYCController();
