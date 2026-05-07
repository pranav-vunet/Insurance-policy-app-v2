const { logPolicyStep } = require('../../services/logger.service');

class RiskAssessmentService {
  async assessRisk(riskData) {
    const { proposalId, age, occupation, medicalHistory, sumAssured } = riskData;
    
    logPolicyStep(
      'Step 3: Risk Assessment',
      'Starting risk assessment process',
      { 
        transactionId: proposalId,
        proposalId,
        triggeredBy: 'SYSTEM'
      }
    );

    try {
      // Simulate underwriting rules engine
      logPolicyStep(
        'Step 3: Risk Assessment',
        'Running underwriting rules engine',
        { 
          transactionId: proposalId,
          proposalId, 
          age, 
          occupation,
          sumAssured,
          medicalConditionsCount: medicalHistory?.conditions?.length || 0
        }
      );
      await this.simulateDelay(1000);

      // Calculate risk score
      let riskScore = this.calculateRiskScore(age, occupation, medicalHistory, sumAssured);
      
      logPolicyStep(
        'Step 3: Risk Assessment',
        'Risk score calculated',
        { 
          transactionId: proposalId,
          proposalId, 
          riskScore,
          age,
          occupation,
          sumAssured
        }
      );

      // Determine if medical check is required
      const medicalCheckRequired = riskScore > 60 || sumAssured > 5000000;
      
      if (medicalCheckRequired) {
        logPolicyStep(
          'Step 3: Risk Assessment',
          'Medical check required',
          { 
            transactionId: proposalId,
            proposalId, 
            reason: 'High risk score or high sum assured',
            riskScore,
            sumAssured
          }
        );
      }

      const riskCategory = this.getRiskCategory(riskScore);

      const riskResult = {
        proposalId,
        riskScore,
        riskCategory,
        medicalCheckRequired,
        underwritingDecision: riskScore < 70 ? 'APPROVED' : 'REFERRED',
        assessedAt: new Date().toISOString()
      };

      // Handle rejection with reasons
      if (riskData.action === 'reject') {
        const rejectionReason = riskData.rejectionReason || 'BUSINESS_DECLINE';
        riskResult.underwritingDecision = 'REJECTED';
        riskResult.rejectionReason = rejectionReason;
        riskResult.rejectionDetails = riskData.rejectionDetails || 'Risk assessment declined';
        
        logPolicyStep(
          'Step 3: Risk Assessment',
          `Risk assessment rejected - ${rejectionReason}`,
          {
            transactionId: proposalId,
            proposalId,
            riskScore,
            rejectionReason,
            rejectionDetails: riskResult.rejectionDetails,
            triggeredBy: 'ADMIN'
          },
          'warn'
        );
        
        return {
          success: true,
          data: riskResult,
          message: `Risk assessment ${rejectionReason.toLowerCase().replace('_', ' ')}`
        };
      }

      logPolicyStep(
        'Step 3: Risk Assessment',
        'Risk assessment completed',
        { 
          transactionId: proposalId,
          proposalId, 
          riskScore: riskResult.riskScore,
          riskCategory: riskResult.riskCategory,
          decision: riskResult.underwritingDecision,
          medicalCheckRequired: riskResult.medicalCheckRequired,
          assessedAt: riskResult.assessedAt
        },
        'info'
      );

      return {
        success: true,
        data: riskResult,
        message: 'Risk assessment completed'
      };
    } catch (error) {
      logPolicyStep(
        'Step 3: Risk Assessment',
        'Error during risk assessment',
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

  calculateRiskScore(age, occupation, medicalHistory, sumAssured) {
    let score = 30; // Base score
    
    // Age factor
    if (age > 50) score += 20;
    else if (age > 40) score += 10;
    
    // Occupation factor
    const highRiskOccupations = ['mining', 'construction', 'aviation'];
    if (highRiskOccupations.includes(occupation?.toLowerCase())) score += 15;
    
    // Medical history factor
    if (medicalHistory?.conditions?.length > 0) score += 15;
    
    // Sum assured factor
    if (sumAssured > 10000000) score += 10;
    
    return Math.min(score, 100);
  }

  getRiskCategory(score) {
    if (score < 40) return 'LOW';
    if (score < 70) return 'MEDIUM';
    return 'HIGH';
  }

  simulateDelay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

module.exports = new RiskAssessmentService();
