const { v4: uuidv4 } = require('uuid');
const { logPolicyStep } = require('../../services/logger.service');

class PaymentService {
  async authorizePayment(paymentData) {
    const { proposalId, amount, paymentMethod, bankDetails, transactionId } = paymentData;
    const paymentTransactionId = paymentData.paymentTransactionId || uuidv4();
    
    logPolicyStep(
      'Step 5: Payment Authorization',
      'Starting payment authorization process',
      { 
        transactionId,
        proposalId, 
        paymentTransactionId,
        amount,
        paymentMethod,
        triggeredBy: 'CUSTOMER'
      }
    );

    try {
      // Simulate payment gateway interaction
      logPolicyStep(
        'Step 5: Payment Authorization',
        'Connecting to payment gateway',
        { 
          transactionId,
          proposalId, 
          paymentTransactionId,
          paymentMethod,
          amount
        }
      );
      await this.simulateDelay(1200);

      // Simulate bank authorization
      logPolicyStep(
        'Step 5: Payment Authorization',
        'Requesting bank authorization',
        { 
          transactionId,
          proposalId, 
          paymentTransactionId,
          bankName: bankDetails?.bankName,
          accountNumber: bankDetails?.accountNumber ? 'XXXX' + bankDetails.accountNumber.slice(-4) : 'N/A'
        }
      );
      await this.simulateDelay(800);

      // Check for simulated failure
      const retryCount = paymentData.retryCount || 0;
      const retryReason = paymentData.retryReason;
      const simulateFailure = paymentData.simulateFailure;

      // Only fail if explicitly simulated, otherwise always succeed
      const paymentStatus = simulateFailure ? 'FAILED' : 'SUCCESS';
      const requiresManualApproval = simulateFailure ? true : false;
      
      const paymentResult = {
        proposalId,
        transactionId,
        paymentTransactionId,
        amount,
        paymentMethod,
        paymentStatus,
        authorizedAt: new Date().toISOString(),
        referenceNumber: paymentStatus === 'SUCCESS' ? `REF${Date.now()}` : null,
        requiresManualApproval,
        retryCount,
        retryReason,
        successAfterRetry: retryCount > 0
      };

      // Handle simulated failure scenarios
      if (simulateFailure === 'TECHNICAL_DECLINE' || simulateFailure === 'BUSINESS_DECLINE') {
        paymentResult.paymentStatus = 'REJECTED';
        paymentResult.rejectionReason = simulateFailure;
        
        // Generate realistic technical decline details
        if (simulateFailure === 'TECHNICAL_DECLINE') {
          const technicalErrors = [
            {
              errorCode: 'PG_GATEWAY_TIMEOUT',
              errorMessage: 'Payment gateway did not respond within 60 seconds timeout window',
              stackTrace: 'TimeoutError: Gateway timeout\n  at PaymentGatewayClient.makeRequest (payment-gateway-client.js:234)\n  at async PaymentService.authorizePayment (payment.service.js:52)',
              affectedService: 'RAZORPAY_PAYMENT_GATEWAY',
              httpStatusCode: 504,
              gatewayTransactionId: `TXN_TIMEOUT_${Date.now()}`
            },
            {
              errorCode: 'BANK_API_CONNECTION_REFUSED',
              errorMessage: 'Unable to establish connection to bank authorization server (ECONNREFUSED)',
              stackTrace: 'Error: connect ECONNREFUSED 10.20.30.40:443\n  at TCPConnectWrap.afterConnect [as oncomplete] (net.js:1148:16)\n  at BankAPIClient.authorize (bank-api-client.js:89)',
              affectedService: 'ICICI_BANK_API',
              httpStatusCode: 500,
              bankErrorCode: 'NET_ERR_CONNECTION_REFUSED'
            },
            {
              errorCode: 'PAYMENT_PROCESSOR_SSL_ERROR',
              errorMessage: 'SSL certificate verification failed for payment processor endpoint',
              stackTrace: 'Error: unable to verify the first certificate\n  at TLSSocket.onConnectSecure (_tls_wrap.js:1501:34)\n  at PaymentProcessor.connect (payment-processor.js:156)',
              affectedService: 'PAYMENT_PROCESSOR_API',
              httpStatusCode: 526,
              sslError: 'UNABLE_TO_VERIFY_LEAF_SIGNATURE'
            },
            {
              errorCode: 'INSUFFICIENT_BALANCE_CHECK_FAILED',
              errorMessage: 'Real-time balance validation service unavailable - unable to verify sufficient funds',
              stackTrace: 'ServiceError: Balance check service circuit breaker OPEN\n  at CircuitBreaker.call (circuit-breaker.js:89)\n  at PaymentService.checkBalance (payment.service.js:145)',
              affectedService: 'ACCOUNT_BALANCE_SERVICE',
              httpStatusCode: 503
            },
            {
              errorCode: 'PAYMENT_ENCRYPTION_FAILURE',
              errorMessage: 'Failed to encrypt payment data using HSM (Hardware Security Module)',
              stackTrace: 'CryptoError: HSM encryption operation failed\n  at HSMClient.encrypt (hsm-client.js:67)\n  at PaymentService.encryptCardData (payment.service.js:178)',
              affectedService: 'HSM_ENCRYPTION_SERVICE',
              httpStatusCode: 500,
              hsmErrorCode: 'HSM_CRYPTO_FAILURE'
            }
          ];
          const selectedError = technicalErrors[Math.floor(Math.random() * technicalErrors.length)];
          paymentResult.technicalError = selectedError;
          paymentResult.rejectionDetails = `${selectedError.errorCode}: ${selectedError.errorMessage}`;
        }
        
        // Enhanced business decline reasons
        if (simulateFailure === 'BUSINESS_DECLINE') {
          const businessReasons = [
            'Payment amount exceeds daily transaction limit for this account',
            'Card is expired or blocked by issuing bank',
            'Suspicious transaction pattern detected - flagged by fraud detection system',
            'Insufficient funds in the account to complete transaction',
            'Customer has exceeded maximum retry attempts - account temporarily locked for 24 hours',
            'Payment method is not whitelisted for insurance premium payments',
            'Transaction declined by bank due to risk assessment parameters',
            'Customer account is under regulatory hold pending KYC update'
          ];
          paymentResult.rejectionDetails = businessReasons[Math.floor(Math.random() * businessReasons.length)];
        }
        
        logPolicyStep(
          'Step 5: Payment Authorization',
          `Payment simulation failed - ${simulateFailure}`,
          {
            transactionId,
            proposalId,
            paymentTransactionId,
            rejectionReason: simulateFailure,
            rejectionDetails: paymentResult.rejectionDetails,
            amount,
            paymentMethod,
            retryCount,
            attemptedRetriesBeforeRejection: retryCount,
            technicalError: paymentResult.technicalError || null,
            errorCode: paymentResult.technicalError?.errorCode || null,
            affectedService: paymentResult.technicalError?.affectedService || null,
            httpStatusCode: paymentResult.technicalError?.httpStatusCode || null,
            gatewayTransactionId: paymentResult.technicalError?.gatewayTransactionId || null,
            triggeredBy: 'SYSTEM',
            businessMetric: retryCount > 0 ? 'REJECTION_AFTER_RETRIES' : 'REJECTION_FIRST_ATTEMPT',
            simulationMode: true
          },
          simulateFailure === 'TECHNICAL_DECLINE' ? 'error' : 'warn'
        );
        
        return {
          success: true,
          data: paymentResult,
          message: `Payment ${simulateFailure.toLowerCase().replace('_', ' ')} (simulated)`
        };
      }

      // Handle rejection with reasons
      if (paymentData.action === 'reject') {
        const rejectionReason = paymentData.rejectionReason || 'BUSINESS_DECLINE';
        paymentResult.paymentStatus = 'REJECTED';
        paymentResult.rejectionReason = rejectionReason;
        paymentResult.rejectionDetails = paymentData.rejectionDetails || 'Payment declined';
        paymentResult.retryCount = retryCount;
        
        // Generate realistic technical decline details
        if (rejectionReason === 'TECHNICAL_DECLINE') {
          const technicalErrors = [
            {
              errorCode: 'PG_GATEWAY_TIMEOUT',
              errorMessage: 'Payment gateway did not respond within 60 seconds timeout window',
              stackTrace: 'TimeoutError: Gateway timeout\n  at PaymentGatewayClient.makeRequest (payment-gateway-client.js:234)\n  at async PaymentService.authorizePayment (payment.service.js:52)',
              affectedService: 'RAZORPAY_PAYMENT_GATEWAY',
              httpStatusCode: 504,
              gatewayTransactionId: `TXN_TIMEOUT_${Date.now()}`
            },
            {
              errorCode: 'BANK_API_CONNECTION_REFUSED',
              errorMessage: 'Unable to establish connection to bank authorization server (ECONNREFUSED)',
              stackTrace: 'Error: connect ECONNREFUSED 10.20.30.40:443\n  at TCPConnectWrap.afterConnect [as oncomplete] (net.js:1148:16)\n  at BankAPIClient.authorize (bank-api-client.js:89)',
              affectedService: 'ICICI_BANK_API',
              httpStatusCode: 500,
              bankErrorCode: 'NET_ERR_CONNECTION_REFUSED'
            },
            {
              errorCode: 'PAYMENT_PROCESSOR_SSL_ERROR',
              errorMessage: 'SSL certificate verification failed for payment processor endpoint',
              stackTrace: 'Error: unable to verify the first certificate\n  at TLSSocket.onConnectSecure (_tls_wrap.js:1501:34)\n  at PaymentProcessor.connect (payment-processor.js:156)',
              affectedService: 'PAYMENT_PROCESSOR_API',
              httpStatusCode: 526,
              sslError: 'UNABLE_TO_VERIFY_LEAF_SIGNATURE'
            },
            {
              errorCode: 'INSUFFICIENT_BALANCE_CHECK_FAILED',
              errorMessage: 'Real-time balance validation service unavailable - unable to verify sufficient funds',
              stackTrace: 'ServiceError: Balance check service circuit breaker OPEN\n  at CircuitBreaker.call (circuit-breaker.js:89)\n  at PaymentService.checkBalance (payment.service.js:145)',
              affectedService: 'ACCOUNT_BALANCE_SERVICE',
              httpStatusCode: 503
            },
            {
              errorCode: 'PAYMENT_ENCRYPTION_FAILURE',
              errorMessage: 'Failed to encrypt payment data using HSM (Hardware Security Module)',
              stackTrace: 'CryptoError: HSM encryption operation failed\n  at HSMClient.encrypt (hsm-client.js:67)\n  at PaymentService.encryptCardData (payment.service.js:178)',
              affectedService: 'HSM_ENCRYPTION_SERVICE',
              httpStatusCode: 500,
              hsmErrorCode: 'HSM_CRYPTO_FAILURE'
            }
          ];
          const selectedError = technicalErrors[Math.floor(Math.random() * technicalErrors.length)];
          paymentResult.technicalError = selectedError;
          paymentResult.rejectionDetails = `${selectedError.errorCode}: ${selectedError.errorMessage}`;
        }
        
        // Enhanced business decline reasons
        if (rejectionReason === 'BUSINESS_DECLINE') {
          const businessReasons = [
            'Payment amount exceeds daily transaction limit for this account',
            'Card is expired or blocked by issuing bank',
            'Suspicious transaction pattern detected - flagged by fraud detection system',
            'Insufficient funds in the account to complete transaction',
            'Customer has exceeded maximum retry attempts - account temporarily locked for 24 hours',
            'Payment method is not whitelisted for insurance premium payments',
            'Transaction declined by bank due to risk assessment parameters',
            'Customer account is under regulatory hold pending KYC update'
          ];
          if (!paymentData.rejectionDetails || paymentData.rejectionDetails === 'Payment declined') {
            paymentResult.rejectionDetails = businessReasons[Math.floor(Math.random() * businessReasons.length)];
          }
        }
        
        logPolicyStep(
          'Step 5: Payment Authorization',
          `Payment rejected - ${rejectionReason}`,
          {
            transactionId,
            proposalId,
            paymentTransactionId,
            rejectionReason,
            rejectionDetails: paymentResult.rejectionDetails,
            retryCount,
            attemptedRetriesBeforeRejection: retryCount,
            amount,
            paymentMethod,
            technicalError: paymentResult.technicalError || null,
            errorCode: paymentResult.technicalError?.errorCode || null,
            affectedService: paymentResult.technicalError?.affectedService || null,
            gatewayTransactionId: paymentResult.technicalError?.gatewayTransactionId || null,
            httpStatusCode: paymentResult.technicalError?.httpStatusCode || null,
            triggeredBy: 'ADMIN',
            businessMetric: retryCount > 0 ? 'REJECTION_AFTER_RETRIES' : 'REJECTION_FIRST_ATTEMPT'
          },
          rejectionReason === 'TECHNICAL_DECLINE' ? 'error' : 'warn'
        );
        
        return {
          success: false,
          data: paymentResult,
          message: `Payment ${rejectionReason.toLowerCase().replace('_', ' ')}`
        };
      }

      if (paymentStatus === 'SUCCESS') {
        logPolicyStep(
          'Step 5: Payment Authorization',
          retryCount > 0 ? `Payment authorized successfully after ${retryCount} retry attempts` : 'Payment authorized successfully',
          { 
            transactionId,
            proposalId, 
            paymentTransactionId,
            referenceNumber: paymentResult.referenceNumber,
            amount: paymentResult.amount,
            paymentMethod: paymentResult.paymentMethod,
            authorizedAt: paymentResult.authorizedAt,
            retryCount,
            successAfterRetry: retryCount > 0,
            totalTimeForPaymentSeconds: retryCount > 0 && previousAttemptTimestamp 
              ? (Date.now() - new Date(paymentData.firstAttemptTimestamp || previousAttemptTimestamp).getTime()) / 1000 
              : null,
            businessMetric: retryCount > 0 ? 'SUCCESS_AFTER_RETRY' : 'SUCCESS_FIRST_ATTEMPT',
            triggeredBy: 'CUSTOMER'
          },
          'info'
        );
      } else {
        logPolicyStep(
          'Step 5: Payment Authorization',
          'Payment authorization failed',
          { 
            transactionId,
            proposalId, 
            paymentTransactionId,
            amount,
            paymentMethod,
            failureReason: 'Bank declined transaction'
          },
          'warn'
        );
      }

      return {
        success: paymentStatus === 'SUCCESS',
        data: paymentResult,
        message: paymentStatus === 'SUCCESS' 
          ? 'Payment authorized successfully' 
          : 'Payment authorization failed'
      };
    } catch (error) {
      logPolicyStep(
        'Step 5: Payment Authorization',
        'Error during payment authorization',
        { 
          transactionId,
          proposalId, 
          paymentTransactionId,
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

module.exports = new PaymentService();
