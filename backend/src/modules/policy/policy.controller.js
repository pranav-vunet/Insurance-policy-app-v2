const policyService = require('./policy.service');
const { logger } = require('../../services/logger.service');

class PolicyController {
  async issuePolicy(req, res) {
    try {
      const policyData = req.body;
      
      logger.info('Policy issuance request received', {
        service: 'Policy-Controller',
        proposalId: policyData.proposalId
      });

      const result = await policyService.issuePolicy(policyData);
      
      res.status(200).json(result);
    } catch (error) {
      logger.error('Error in policy controller', {
        service: 'Policy-Controller',
        error: error.message
      });
      res.status(500).json({
        success: false,
        message: 'Failed to issue policy',
        error: error.message
      });
    }
  }
}

module.exports = new PolicyController();
