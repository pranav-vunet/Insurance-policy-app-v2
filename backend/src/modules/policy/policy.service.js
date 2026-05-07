const { v4: uuidv4 } = require('uuid');
const { logPolicyStep } = require('../../services/logger.service');

class PolicyService {
  async issuePolicy(policyData) {
    const { proposalId, customerName, sumAssured, term } = policyData;
    const policyNumber = this.generatePolicyNumber();
    
    logPolicyStep(
      'Step 6: Policy Issuance',
      'Starting policy issuance process',
      { 
        transactionId: proposalId,
        proposalId, 
        policyNumber,
        triggeredBy: 'SYSTEM'
      }
    );

    try {
      // Generate policy number
      logPolicyStep(
        'Step 6: Policy Issuance',
        'Policy number generated',
        { 
          transactionId: proposalId,
          proposalId, 
          policyNumber,
          customerName
        }
      );
      await this.simulateDelay(500);

      // Create policy document
      logPolicyStep(
        'Step 6: Policy Issuance',
        'Creating policy document',
        { 
          transactionId: proposalId,
          proposalId, 
          policyNumber, 
          customerName,
          sumAssured,
          term
        }
      );
      await this.simulateDelay(1000);

      const policyDocument = this.createPolicyDocument(policyNumber, policyData);
      
      logPolicyStep(
        'Step 6: Policy Issuance',
        'Policy document created',
        { 
          transactionId: proposalId,
          proposalId, 
          policyNumber,
          documentId: policyDocument.documentId,
          documentType: policyDocument.type,
          pages: policyDocument.pages
        }
      );

      // Finalize policy
      const policy = {
        policyNumber,
        proposalId,
        customerName,
        sumAssured,
        term,
        status: 'ACTIVE',
        issuedAt: new Date().toISOString(),
        expiryDate: this.calculateExpiryDate(term),
        document: policyDocument
      };

      // Handle rejection with reasons
      if (policyData.action === 'reject') {
        const rejectionReason = policyData.rejectionReason || 'BUSINESS_DECLINE';
        policy.status = 'REJECTED';
        policy.rejectionReason = rejectionReason;
        policy.rejectionDetails = policyData.rejectionDetails || 'Policy issuance declined';
        
        logPolicyStep(
          'Step 6: Policy Issuance',
          `Policy issuance rejected - ${rejectionReason}`,
          {
            transactionId: proposalId,
            proposalId,
            policyNumber,
            rejectionReason,
            rejectionDetails: policy.rejectionDetails,
            triggeredBy: 'ADMIN'
          },
          'warn'
        );
        
        return {
          success: false,
          data: policy,
          message: `Policy ${rejectionReason.toLowerCase().replace('_', ' ')}`
        };
      }

      logPolicyStep(
        'Step 6: Policy Issuance',
        'Policy issued successfully',
        { 
          transactionId: proposalId,
          proposalId, 
          policyNumber,
          customerName,
          sumAssured,
          term,
          status: policy.status,
          issuedAt: policy.issuedAt,
          expiryDate: policy.expiryDate,
          documentId: policyDocument.documentId
        },
        'info'
      );

      return {
        success: true,
        data: policy,
        message: 'Policy issued successfully'
      };
    } catch (error) {
      logPolicyStep(
        'Step 6: Policy Issuance',
        'Error during policy issuance',
        { 
          transactionId: proposalId,
          proposalId, 
          policyNumber, 
          error: error.message,
          stack: error.stack
        },
        'error'
      );
      throw error;
    }
  }

  generatePolicyNumber() {
    const prefix = 'POL';
    const year = new Date().getFullYear();
    const random = Math.floor(Math.random() * 1000000).toString().padStart(6, '0');
    return `${prefix}${year}${random}`;
  }

  createPolicyDocument(policyNumber, policyData) {
    return {
      documentId: uuidv4(),
      policyNumber,
      type: 'POLICY_SCHEDULE',
      format: 'PDF',
      pages: 12,
      generatedAt: new Date().toISOString(),
      downloadUrl: `/documents/${policyNumber}.pdf`
    };
  }

  calculateExpiryDate(termYears) {
    const expiryDate = new Date();
    expiryDate.setFullYear(expiryDate.getFullYear() + parseInt(termYears));
    return expiryDate.toISOString();
  }

  simulateDelay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

module.exports = new PolicyService();
