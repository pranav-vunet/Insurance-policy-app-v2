const { v4: uuidv4 } = require('uuid');
const { logPolicyStep, requestContext } = require('../../services/logger.service');

class ProposalService {
  async submitProposal(proposalData) {
    const context = requestContext.getStore();
    const proposalId = (context && context.transactionId) ? context.transactionId : uuidv4();
    
    logPolicyStep(
      'Step 1: Proposal Submission',
      'Starting proposal submission process',
      { 
        transactionId: proposalId,
        proposalId, 
        customerName: proposalData.customerName,
        channel: proposalData.channel || 'PORTAL',
        triggeredBy: 'CUSTOMER'
      }
    );

    try {
      // Simulate proposal validation
      logPolicyStep(
        'Step 1: Proposal Submission',
        'Validating proposal data',
        { 
          transactionId: proposalId,
          proposalId, 
          fields: Object.keys(proposalData),
          customerName: proposalData.customerName,
          email: proposalData.email,
          phone: proposalData.phone,
          dateOfBirth: proposalData.dateOfBirth,
          occupation: proposalData.occupation,
          sumAssured: proposalData.sumAssured,
          term: proposalData.term,
          channel: proposalData.channel || 'PORTAL'
        }
      );

      // Simulate saving proposal
      await this.simulateDelay(500);
      
      const proposal = {
        proposalId,
        ...proposalData,
        status: 'SUBMITTED',
        submittedAt: new Date().toISOString(),
        channel: proposalData.channel || 'PORTAL'
      };

      // Handle rejection with reasons
      if (proposalData.action === 'reject') {
        const rejectionReason = proposalData.rejectionReason || 'BUSINESS_DECLINE';
        proposal.status = 'REJECTED';
        proposal.rejectionReason = rejectionReason;
        proposal.rejectionDetails = proposalData.rejectionDetails || 'Proposal declined';
        
        logPolicyStep(
          'Step 1: Proposal Submission',
          `Proposal rejected - ${rejectionReason}`,
          {
            transactionId: proposalId,
            proposalId,
            rejectionReason,
            rejectionDetails: proposal.rejectionDetails,
            triggeredBy: 'ADMIN'
          },
          'warn'
        );
        
        return {
          success: true,
          data: proposal,
          message: `Proposal ${rejectionReason.toLowerCase().replace('_', ' ')}`
        };
      }

      // Check if approval is needed for high-value proposals
      if (proposalData.sumAssured > 100000000) {
        proposal.needsApproval = true;
        proposal.approvalReason = 'High sum assured (> 10 Cr) requires manual approval';
        proposal.status = 'PENDING_APPROVAL';
        
        logPolicyStep(
          'Step 1: Proposal Submission',
          'Proposal requires manual approval',
          {
            transactionId: proposalId,
            proposalId,
            sumAssured: proposalData.sumAssured,
            reason: proposal.approvalReason,
            triggeredBy: 'CUSTOMER'
          },
          'warn'
        );
      }

      logPolicyStep(
        'Step 1: Proposal Submission',
        'Proposal submitted successfully',
        { 
          transactionId: proposalId,
          proposalId, 
          status: proposal.status, 
          channel: proposal.channel,
          customerName: proposalData.customerName,
          email: proposalData.email,
          phone: proposalData.phone,
          dateOfBirth: proposalData.dateOfBirth,
          occupation: proposalData.occupation,
          sumAssured: proposalData.sumAssured,
          term: proposalData.term
        },
        'info'
      );

      return {
        success: true,
        data: proposal,
        message: proposal.needsApproval ? 'Proposal requires approval' : 'Proposal submitted successfully'
      };
    } catch (error) {
      logPolicyStep(
        'Step 1: Proposal Submission',
        'Error submitting proposal',
        { 
          transactionId: proposalId,
          proposalId, 
          error: error.message,
          stack: error.stack
        },
        'error'
      );
      throw error;
    }
  }

  simulateDelay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

module.exports = new ProposalService();
