const { logPolicyStep } = require('../../services/logger.service');

class KYCService {
  async verifyKYC(kycData) {
    const { proposalId, aadhaar, pan, address } = kycData;
    
    logPolicyStep(
      'Step 2: KYC Verification',
      'Starting KYC verification process',
      { 
        transactionId: proposalId,
        proposalId,
        triggeredBy: 'CUSTOMER'
      }
    );

    try {
      // Simulate Aadhaar verification
      logPolicyStep(
        'Step 2: KYC Verification',
        'Verifying Aadhaar details',
        { 
          transactionId: proposalId,
          proposalId, 
          aadhaarMasked: `XXXX-XXXX-${aadhaar?.slice(-4)}`,
          verificationType: 'AADHAAR'
        }
      );
      await this.simulateDelay(800);

      // Simulate PAN verification
      logPolicyStep(
        'Step 2: KYC Verification',
        'Verifying PAN details',
        { 
          transactionId: proposalId,
          proposalId, 
          panMasked: pan?.substring(0, 3) + 'XXXXXX',
          verificationType: 'PAN'
        }
      );
      await this.simulateDelay(600);

      // Simulate Address validation
      logPolicyStep(
        'Step 2: KYC Verification',
        'Validating address',
        { 
          transactionId: proposalId,
          proposalId, 
          addressType: address?.type,
          city: address?.city,
          state: address?.state,
          pincode: address?.pincode
        }
      );
      await this.simulateDelay(400);

      // Check for simulated failure
      const retryCount = kycData.retryCount || 0;
      const retryReason = kycData.retryReason;
      const simulateFailure = kycData.simulateFailure;

      // If simulated failure is requested, trigger manual review
      const requiresManualReview = simulateFailure ? true : false;

      const kycResult = {
        proposalId,
        kycStatus: 'VERIFIED',
        aadhaarVerified: true,
        panVerified: true,
        addressVerified: true,
        verifiedAt: new Date().toISOString(),
        requiresManualReview,
        retryCount,
        retryReason,
        successAfterRetry: retryCount > 0
      };

      // Handle simulated failure scenarios
      if (simulateFailure === 'TECHNICAL_DECLINE' || simulateFailure === 'BUSINESS_DECLINE') {
        kycResult.kycStatus = 'REJECTED';
        kycResult.rejectionReason = simulateFailure;
        
        // Generate realistic technical decline details
        if (simulateFailure === 'TECHNICAL_DECLINE') {
          const technicalErrors = [
            {
              errorCode: 'KYC_SRV_TIMEOUT',
              errorMessage: 'UIDAI Aadhaar verification service timeout after 30 seconds',
              stackTrace: 'at AadhaarVerificationService.verify (kyc-verification-service.js:145)\n  at async KYCService.verifyKYC (kyc.service.js:28)',
              affectedService: 'UIDAI_AADHAAR_API',
              httpStatusCode: 504
            },
            {
              errorCode: 'PAN_DB_CONNECTION_FAILED',
              errorMessage: 'Database connection to PAN verification DB failed: Connection timeout',
              stackTrace: 'Database Error: ECONNREFUSED\n  at PANDatabaseClient.connect (pan-db-client.js:89)\n  at async KYCService.verifyPAN (kyc.service.js:45)',
              affectedService: 'INCOME_TAX_PAN_DB',
              httpStatusCode: 500
            },
            {
              errorCode: 'ADDRESS_VALIDATION_API_DOWN',
              errorMessage: 'Address validation microservice is unavailable (Circuit breaker OPEN)',
              stackTrace: 'ServiceUnavailableError: Circuit breaker OPEN for AddressValidationService\n  at CircuitBreaker.execute (circuit-breaker.js:112)\n  at KYCService.validateAddress (kyc.service.js:67)',
              affectedService: 'ADDRESS_VALIDATION_SERVICE',
              httpStatusCode: 503
            },
            {
              errorCode: 'KYC_DATA_CORRUPTION',
              errorMessage: 'Invalid characters detected in Aadhaar number during sanitization',
              stackTrace: 'ValidationError: Aadhaar format validation failed\n  at AadhaarValidator.sanitize (aadhaar-validator.js:34)\n  at KYCService.verifyKYC (kyc.service.js:22)',
              affectedService: 'KYC_VALIDATION_SERVICE',
              httpStatusCode: 422
            }
          ];
          const selectedError = technicalErrors[Math.floor(Math.random() * technicalErrors.length)];
          kycResult.technicalError = selectedError;
          kycResult.rejectionDetails = `${selectedError.errorCode}: ${selectedError.errorMessage}`;
        }
        
        // Enhanced business decline reasons
        if (simulateFailure === 'BUSINESS_DECLINE') {
          const businessReasons = [
            'Customer is on regulatory watchlist for suspected money laundering activities',
            'Address provided does not match Aadhaar records - discrepancy exceeds acceptable threshold',
            'PAN card is marked as DEACTIVATED in Income Tax database',
            'Multiple active policies detected for same Aadhaar - exceeds underwriting limits',
            'Age derived from DOB does not match acceptable range for this policy type',
            'Customer has history of premium defaults in previous policies',
            'Occupation listed is in high-risk category requiring additional documentation'
          ];
          kycResult.rejectionDetails = businessReasons[Math.floor(Math.random() * businessReasons.length)];
        }
        
        logPolicyStep(
          'Step 2: KYC Verification',
          `KYC simulation failed - ${simulateFailure}`,
          {
            transactionId: proposalId,
            proposalId,
            rejectionReason: simulateFailure,
            rejectionDetails: kycResult.rejectionDetails,
            retryCount,
            attemptedRetriesBeforeRejection: retryCount,
            technicalError: kycResult.technicalError || null,
            errorCode: kycResult.technicalError?.errorCode || null,
            affectedService: kycResult.technicalError?.affectedService || null,
            httpStatusCode: kycResult.technicalError?.httpStatusCode || null,
            triggeredBy: 'SYSTEM',
            businessMetric: retryCount > 0 ? 'REJECTION_AFTER_RETRIES' : 'REJECTION_FIRST_ATTEMPT',
            simulationMode: true
          },
          simulateFailure === 'TECHNICAL_DECLINE' ? 'error' : 'warn'
        );
        
        return {
          success: true,
          data: kycResult,
          message: `KYC ${simulateFailure.toLowerCase().replace('_', ' ')} (simulated)`
        };
      }

      // Handle rejection with reasons
      if (kycData.action === 'reject') {
        const rejectionReason = kycData.rejectionReason || 'BUSINESS_DECLINE';
        kycResult.kycStatus = 'REJECTED';
        kycResult.rejectionReason = rejectionReason;
        kycResult.rejectionDetails = kycData.rejectionDetails || 'KYC verification declined';
        kycResult.retryCount = retryCount;
        
        // Generate realistic technical decline details
        if (rejectionReason === 'TECHNICAL_DECLINE') {
          const technicalErrors = [
            {
              errorCode: 'KYC_SRV_TIMEOUT',
              errorMessage: 'UIDAI Aadhaar verification service timeout after 30 seconds',
              stackTrace: 'at AadhaarVerificationService.verify (kyc-verification-service.js:145)\n  at async KYCService.verifyKYC (kyc.service.js:28)',
              affectedService: 'UIDAI_AADHAAR_API',
              httpStatusCode: 504
            },
            {
              errorCode: 'PAN_DB_CONNECTION_FAILED',
              errorMessage: 'Database connection to PAN verification DB failed: Connection timeout',
              stackTrace: 'Database Error: ECONNREFUSED\n  at PANDatabaseClient.connect (pan-db-client.js:89)\n  at async KYCService.verifyPAN (kyc.service.js:45)',
              affectedService: 'INCOME_TAX_PAN_DB',
              httpStatusCode: 500
            },
            {
              errorCode: 'ADDRESS_VALIDATION_API_DOWN',
              errorMessage: 'Address validation microservice is unavailable (Circuit breaker OPEN)',
              stackTrace: 'ServiceUnavailableError: Circuit breaker OPEN for AddressValidationService\n  at CircuitBreaker.execute (circuit-breaker.js:112)\n  at KYCService.validateAddress (kyc.service.js:67)',
              affectedService: 'ADDRESS_VALIDATION_SERVICE',
              httpStatusCode: 503
            },
            {
              errorCode: 'KYC_DATA_CORRUPTION',
              errorMessage: 'Invalid characters detected in Aadhaar number during sanitization',
              stackTrace: 'ValidationError: Aadhaar format validation failed\n  at AadhaarValidator.sanitize (aadhaar-validator.js:34)\n  at KYCService.verifyKYC (kyc.service.js:22)',
              affectedService: 'KYC_VALIDATION_SERVICE',
              httpStatusCode: 422
            }
          ];
          const selectedError = technicalErrors[Math.floor(Math.random() * technicalErrors.length)];
          kycResult.technicalError = selectedError;
          kycResult.rejectionDetails = `${selectedError.errorCode}: ${selectedError.errorMessage}`;
        }
        
        // Enhanced business decline reasons
        if (rejectionReason === 'BUSINESS_DECLINE') {
          const businessReasons = [
            'Customer is on regulatory watchlist for suspected money laundering activities',
            'Address provided does not match Aadhaar records - discrepancy exceeds acceptable threshold',
            'PAN card is marked as DEACTIVATED in Income Tax database',
            'Multiple active policies detected for same Aadhaar - exceeds underwriting limits',
            'Age derived from DOB does not match acceptable range for this policy type',
            'Customer has history of premium defaults in previous policies',
            'Occupation listed is in high-risk category requiring additional documentation'
          ];
          if (!kycData.rejectionDetails || kycData.rejectionDetails === 'KYC verification declined') {
            kycResult.rejectionDetails = businessReasons[Math.floor(Math.random() * businessReasons.length)];
          }
        }
        
        logPolicyStep(
          'Step 2: KYC Verification',
          `KYC rejected - ${rejectionReason}`,
          {
            transactionId: proposalId,
            proposalId,
            rejectionReason,
            rejectionDetails: kycResult.rejectionDetails,
            retryCount,
            attemptedRetriesBeforeRejection: retryCount,
            technicalError: kycResult.technicalError || null,
            errorCode: kycResult.technicalError?.errorCode || null,
            affectedService: kycResult.technicalError?.affectedService || null,
            httpStatusCode: kycResult.technicalError?.httpStatusCode || null,
            triggeredBy: 'ADMIN',
            businessMetric: 'REJECTION_AFTER_RETRIES'
          },
          rejectionReason === 'TECHNICAL_DECLINE' ? 'error' : 'warn'
        );
        
        return {
          success: true,
          data: kycResult,
          message: `KYC ${rejectionReason.toLowerCase().replace('_', ' ')}`
        };
      }

      // Log success with retry metrics if applicable
      logPolicyStep(
        'Step 2: KYC Verification',
        retryCount > 0 ? `KYC verification successful after ${retryCount} retry attempts` : 'KYC verification completed successfully',
        { 
          transactionId: proposalId,
          proposalId, 
          kycStatus: kycResult.kycStatus,
          aadhaarVerified: kycResult.aadhaarVerified,
          panVerified: kycResult.panVerified,
          addressVerified: kycResult.addressVerified,
          verifiedAt: kycResult.verifiedAt,
          retryCount,
          successAfterRetry: retryCount > 0,
          totalTimeForVerificationSeconds: retryCount > 0 && previousAttemptTimestamp 
            ? (Date.now() - new Date(kycData.firstAttemptTimestamp || previousAttemptTimestamp).getTime()) / 1000 
            : null,
          businessMetric: retryCount > 0 ? 'SUCCESS_AFTER_RETRY' : 'SUCCESS_FIRST_ATTEMPT',
          triggeredBy: 'CUSTOMER'
        },
        'info'
      );

      return {
        success: true,
        data: kycResult,
        message: 'KYC verification completed'
      };
    } catch (error) {
      logPolicyStep(
        'Step 2: KYC Verification',
        'Error during KYC verification',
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

module.exports = new KYCService();
