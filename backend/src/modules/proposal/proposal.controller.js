const proposalService = require('./proposal.service');
const { logger } = require('../../services/logger.service');

class ProposalController {
  async submitProposal(req, res) {
    try {
      const proposalData = req.body;
      
      logger.info('Proposal submission request received', {
        service: 'Proposal-Controller',
        customerName: proposalData.customerName
      });

      const result = await proposalService.submitProposal(proposalData);
      
      res.status(200).json(result);
    } catch (error) {
      logger.error('Error in proposal controller', {
        service: 'Proposal-Controller',
        error: error.message
      });
      res.status(500).json({
        success: false,
        message: 'Failed to submit proposal',
        error: error.message
      });
    }
  }
}

module.exports = new ProposalController();
