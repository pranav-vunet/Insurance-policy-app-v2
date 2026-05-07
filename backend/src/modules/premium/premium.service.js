const { logPolicyStep } = require('../../services/logger.service');

class PremiumService {
  async calculatePremium(premiumData) {
    const { proposalId, sumAssured, term, riskCategory, riders } = premiumData;
    
    logPolicyStep(
      'Step 4: Premium Calculation',
      'Starting premium calculation',
      { 
        transactionId: proposalId,
        proposalId, 
        sumAssured, 
        term,
        riskCategory,
        triggeredBy: 'SYSTEM'
      }
    );

    try {
      // Simulate rating engine calculation
      logPolicyStep(
        'Step 4: Premium Calculation',
        'Running rating engine',
        { 
          transactionId: proposalId,
          proposalId, 
          riskCategory,
          sumAssured,
          term,
          frequency: premiumData.frequency || 'ANNUAL'
        }
      );
      await this.simulateDelay(700);

      // Calculate base premium
      const basePremium = this.calculateBasePremium(sumAssured, term, riskCategory);
      
      logPolicyStep(
        'Step 4: Premium Calculation',
        'Base premium calculated',
        { 
          transactionId: proposalId,
          proposalId, 
          basePremium,
          sumAssured,
          term,
          riskCategory
        }
      );

      // Calculate riders and add-ons
      let ridersPremium = 0;
      if (riders && riders.length > 0) {
        ridersPremium = this.calculateRidersPremium(riders, sumAssured);
        logPolicyStep(
          'Step 4: Premium Calculation',
          'Riders premium calculated',
          { 
            transactionId: proposalId,
            proposalId, 
            ridersCount: riders.length, 
            ridersPremium,
            riderTypes: riders.map(r => r.type)
          }
        );
      }

      // Apply discounts (if any)
      const discount = this.calculateDiscount(premiumData);
      if (discount > 0) {
        logPolicyStep(
          'Step 4: Premium Calculation',
          'Discount applied',
          { 
            transactionId: proposalId,
            proposalId, 
            discount,
            channel: premiumData.channel
          }
        );
      }
      
      // Calculate taxes
      const gst = (basePremium + ridersPremium) * 0.18;
      
      const totalPremium = basePremium + ridersPremium - discount + gst;

      const premiumResult = {
        proposalId,
        basePremium,
        ridersPremium,
        discount,
        gst,
        totalPremium: Math.round(totalPremium * 100) / 100,
        frequency: premiumData.frequency || 'ANNUAL',
        calculatedAt: new Date().toISOString()
      };

      // Handle rejection with reasons
      if (premiumData.action === 'reject') {
        const rejectionReason = premiumData.rejectionReason || 'BUSINESS_DECLINE';
        premiumResult.status = 'REJECTED';
        premiumResult.rejectionReason = rejectionReason;
        premiumResult.rejectionDetails = premiumData.rejectionDetails || 'Premium calculation declined';
        
        logPolicyStep(
          'Step 4: Premium Calculation',
          `Premium calculation rejected - ${rejectionReason}`,
          {
            transactionId: proposalId,
            proposalId,
            rejectionReason,
            rejectionDetails: premiumResult.rejectionDetails,
            triggeredBy: 'ADMIN'
          },
          'warn'
        );
        
        return {
          success: true,
          data: premiumResult,
          message: `Premium ${rejectionReason.toLowerCase().replace('_', ' ')}`
        };
      }

      logPolicyStep(
        'Step 4: Premium Calculation',
        'Premium calculation completed',
        { 
          transactionId: proposalId,
          proposalId, 
          basePremium: premiumResult.basePremium,
          ridersPremium: premiumResult.ridersPremium,
          discount: premiumResult.discount,
          gst: premiumResult.gst,
          totalPremium: premiumResult.totalPremium,
          frequency: premiumResult.frequency,
          calculatedAt: premiumResult.calculatedAt
        },
        'info'
      );

      return {
        success: true,
        data: premiumResult,
        message: 'Premium calculated successfully'
      };
    } catch (error) {
      logPolicyStep(
        'Step 4: Premium Calculation',
        'Error during premium calculation',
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

  calculateBasePremium(sumAssured, term, riskCategory) {
    const baseRate = 0.002; // 0.2% of sum assured
    let multiplier = 1;
    
    if (riskCategory === 'MEDIUM') multiplier = 1.3;
    else if (riskCategory === 'HIGH') multiplier = 1.8;
    
    const termFactor = Math.sqrt(term) / 5;
    
    return sumAssured * baseRate * multiplier * termFactor;
  }

  calculateRidersPremium(riders, sumAssured) {
    let total = 0;
    riders.forEach(rider => {
      switch(rider.type) {
        case 'ACCIDENTAL_DEATH':
          total += sumAssured * 0.0005;
          break;
        case 'CRITICAL_ILLNESS':
          total += sumAssured * 0.001;
          break;
        case 'WAIVER_OF_PREMIUM':
          total += sumAssured * 0.0003;
          break;
        default:
          total += sumAssured * 0.0002;
      }
    });
    return total;
  }

  calculateDiscount(premiumData) {
    // Example: 5% discount for online submission
    if (premiumData.channel === 'ONLINE') {
      return premiumData.basePremium * 0.05;
    }
    return 0;
  }

  simulateDelay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

module.exports = new PremiumService();
