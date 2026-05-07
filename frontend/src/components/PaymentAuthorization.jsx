import { useState } from 'react'
import axios from 'axios'

function PaymentAuthorization({ onComplete, onBack, onReset, journeyData, addLog, canGoBack }) {
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    paymentMethod: 'CREDIT_CARD',
    bankName: '',
    accountNumber: '',
    cardNumber: '',
    cvv: ''
  })
  const [result, setResult] = useState(null)
  const [needsApproval, setNeedsApproval] = useState(false)
  const [retryCount, setRetryCount] = useState(0)
  const [firstAttemptTimestamp, setFirstAttemptTimestamp] = useState(null)
  const [lastAttemptTimestamp, setLastAttemptTimestamp] = useState(null)
  const [paymentTransactionId, setPaymentTransactionId] = useState(null)
  const [simulateFailure, setSimulateFailure] = useState('')
  const [pendingRetry, setPendingRetry] = useState(false)

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })
  }

  const handleAutofill = () => {
    const banks = ['hdfc', 'icici', 'sbi', 'axis', 'kotak']
    const randomBank = banks[Math.floor(Math.random() * banks.length)]
    const randomAccountNumber = Math.floor(Math.random() * 900000000000) + 100000000000
    const randomCardNumber = Math.floor(Math.random() * 9000000000000000) + 1000000000000000
    const randomCVV = Math.floor(Math.random() * 900) + 100
    
    setFormData({
      paymentMethod: ['CREDIT_CARD', 'DEBIT_CARD', 'NET_BANKING', 'UPI'][Math.floor(Math.random() * 4)],
      bankName: randomBank,
      accountNumber: randomAccountNumber.toString().slice(-12),
      cardNumber: randomCardNumber.toString(),
      cvv: randomCVV.toString()
    })
    addLog('Payment form autofilled with sample data', 'info')
  }

  const handleSubmit = async (e, isRetry = false) => {
    e.preventDefault()
    setLoading(true)

    const currentTimestamp = new Date().toISOString()
    const effectiveRetry = isRetry || pendingRetry
    const currentRetryCount = effectiveRetry ? retryCount + 1 : 0
    setPendingRetry(false)

    if (!effectiveRetry) {
      setFirstAttemptTimestamp(currentTimestamp)
      setRetryCount(0)
      addLog('Step 5: Processing payment authorization...', 'info')
    } else {
      setRetryCount(currentRetryCount)
      addLog(`Step 5: Retry attempt #${currentRetryCount} - Re-attempting payment authorization...`, 'info')
    }

    try {
      const response = await axios.post('/api/payment/authorize', {
        transactionId: journeyData.transactionId || journeyData.proposalId,
        proposalId: journeyData.proposalId,
        amount: journeyData.totalPremium,
        paymentMethod: formData.paymentMethod,
        bankDetails: {
          bankName: formData.bankName,
          accountNumber: formData.accountNumber
        },
        paymentTransactionId: paymentTransactionId || journeyData.transactionId || journeyData.proposalId,
        retryCount: currentRetryCount,
        retryReason: isRetry ? 'Payment failed - customer retry' : null,
        firstAttemptTimestamp: firstAttemptTimestamp || currentTimestamp,
        previousAttemptTimestamp: lastAttemptTimestamp,
        simulateFailure: simulateFailure || null
      })
      
      setLastAttemptTimestamp(currentTimestamp)
      setResult(response.data.data)
      
      if (!paymentTransactionId) {
        setPaymentTransactionId(response.data.data.transactionId)
      }
      
      // Check if the result is rejected (simulated failure)
      if (response.data.data.paymentStatus === 'REJECTED' || response.data.data.rejectionReason) {
        setResult({ ...response.data.data, rejected: true })
        addLog(`Step 5: Payment ${response.data.data.rejectionReason?.replace('_', ' ')} (simulated)`, 'error')
        setNeedsApproval(false)
        return
      }
      
      if (response.data.data.paymentStatus === 'SUCCESS') {
        if (isRetry) {
          addLog(`Step 5: Payment authorized successfully after ${currentRetryCount} retry attempts`, 'success')
        } else {
          addLog('Step 5: Payment authorized successfully', 'success')
        }
        setNeedsApproval(false)
      } else {
        addLog('Step 5: Payment failed - Manual intervention required', 'error')
        setNeedsApproval(true)
      }
    } catch (error) {
      addLog(`Step 5 Error: ${error.message}`, 'error')
      setLastAttemptTimestamp(currentTimestamp)
      setNeedsApproval(true)
    } finally {
      setLoading(false)
    }
  }

  const handleManualApprove = () => {
    addLog('Step 5: Payment MANUALLY APPROVED by finance team', 'success')
    onComplete({ 
      ...result,
      paymentStatus: 'SUCCESS',
      paymentApprovalStatus: 'MANUALLY_APPROVED',
      approvedBy: 'Finance Manager',
      approvedAt: new Date().toISOString()
    })
  }

  const handleReject = async (rejectionReason, rejectionDetails) => {
    setLoading(true)
    addLog(`Step 5: Rejecting payment - ${rejectionReason}`, 'warning')

    try {
      const response = await axios.post('/api/payment/authorize', {
        proposalId: journeyData.proposalId,
        amount: journeyData.totalPremium,
        paymentMethod: formData.paymentMethod,
        bankDetails: {
          bankName: formData.bankName,
          accountNumber: formData.accountNumber
        },
        transactionId: paymentTransactionId,
        action: 'reject',
        rejectionReason,
        rejectionDetails,
        retryCount
      })
      
      addLog(`Step 5: Payment ${rejectionReason.replace('_', ' ')} - ${rejectionDetails}`, 'error')
      setResult({ ...response.data.data, rejected: true })
      setNeedsApproval(false)
      
      // Rejected state is set, user must click the reset button manually
    } catch (error) {
      addLog(`Step 5 Error: ${error.message}`, 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleRetry = (e) => {
    e.preventDefault()
    addLog(`Step 5: Initiating payment retry with same Transaction ID: ${paymentTransactionId}`, 'info')
    setResult(null)
    setNeedsApproval(false)
    setPendingRetry(true)
    // Form data is preserved for retry
  }

  const handleProceed = () => {
    if (!needsApproval) {
      addLog('Step 5: Payment confirmed - Proceeding to policy issuance', 'success')
      onComplete({ 
        ...result, 
        paymentApprovalStatus: 'AUTO_APPROVED'
      })
    }
  }

  return (
    <div>
      <h2>Step 5: Payment Authorization</h2>
      <p style={{ color: '#666', marginBottom: '20px' }}>
        Process payment through gateway. Failed payments can be manually approved.
      </p>

      {!result ? (
        <form onSubmit={handleSubmit}>
          <div className="result-card" style={{ marginBottom: '20px' }}>
            <h3>Payment Summary</h3>
            <div className="result-item">
              <span className="result-label">Proposal ID:</span>
              <span className="result-value">{journeyData.proposalId}</span>
            </div>
            <div className="result-item">
              <span className="result-label">Premium Amount:</span>
              <span className="result-value" style={{ fontSize: '1.3rem', color: '#667eea' }}>
                ₹ {journeyData.totalPremium?.toLocaleString()}
              </span>
            </div>
          </div>

          <div className="form-group">
            <label>Payment Method *</label>
            <select 
              name="paymentMethod" 
              value={formData.paymentMethod} 
              onChange={handleChange}
            >
              <option value="CREDIT_CARD">Credit Card</option>
              <option value="DEBIT_CARD">Debit Card</option>
              <option value="NET_BANKING">Net Banking</option>
              <option value="UPI">UPI</option>
            </select>
          </div>

          {(formData.paymentMethod === 'CREDIT_CARD' || formData.paymentMethod === 'DEBIT_CARD') && (
            <>
              <div className="form-group">
                <label>Card Number *</label>
                <input
                  type="text"
                  name="cardNumber"
                  value={formData.cardNumber}
                  onChange={handleChange}
                  placeholder="XXXX-XXXX-XXXX-XXXX"
                  maxLength="16"
                  required
                />
              </div>
              <div className="form-group">
                <label>CVV *</label>
                <input
                  type="password"
                  name="cvv"
                  value={formData.cvv}
                  onChange={handleChange}
                  placeholder="XXX"
                  maxLength="3"
                  required
                />
              </div>
            </>
          )}

          <div className="form-group">
            <label>Bank Name *</label>
            <input
              type="text"
              name="bankName"
              value={formData.bankName}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label>Account Number *</label>
            <input
              type="text"
              name="accountNumber"
              value={formData.accountNumber}
              onChange={handleChange}
              required
            />
          </div>

          <div className="simulation-controls" style={{background: '#fff3cd', border: '1px solid #ffc107', padding: '15px', borderRadius: '6px', marginTop: '20px'}}>
            <h4 style={{margin: '0 0 10px 0', color: '#856404', fontSize: '14px'}}>🧪 Test Scenario Simulation (Demo Only)</h4>
            <p style={{margin: '0 0 10px 0', color: '#856404', fontSize: '12px'}}>Toggle to simulate failures for journey observability demonstration</p>
            <div style={{display: 'flex', gap: '15px', flexWrap: 'wrap'}}>
              <label style={{display: 'flex', alignItems: 'center', cursor: 'pointer'}}>
                <input
                  type="radio"
                  name="simulateFailure"
                  value=""
                  checked={simulateFailure === ''}
                  onChange={(e) => setSimulateFailure(e.target.value)}
                  style={{marginRight: '5px'}}
                />
                <span style={{color: '#28a745', fontWeight: 'bold'}}>✓ Success (Default)</span>
              </label>
              <label style={{display: 'flex', alignItems: 'center', cursor: 'pointer'}}>
                <input
                  type="radio"
                  name="simulateFailure"
                  value="TECHNICAL_DECLINE"
                  checked={simulateFailure === 'TECHNICAL_DECLINE'}
                  onChange={(e) => setSimulateFailure(e.target.value)}
                  style={{marginRight: '5px'}}
                />
                <span style={{color: '#dc3545'}}>⚠️ Technical Decline</span>
              </label>
              <label style={{display: 'flex', alignItems: 'center', cursor: 'pointer'}}>
                <input
                  type="radio"
                  name="simulateFailure"
                  value="BUSINESS_DECLINE"
                  checked={simulateFailure === 'BUSINESS_DECLINE'}
                  onChange={(e) => setSimulateFailure(e.target.value)}
                  style={{marginRight: '5px'}}
                />
                <span style={{color: '#dc3545'}}>⚠️ Business Decline</span>
              </label>
            </div>
          </div>

          <div className="button-group">
            {canGoBack && (
              <button type="button" onClick={onBack} className="secondary">
                ← Back
              </button>
            )}
            <button 
              type="button" 
              onClick={handleAutofill} 
              className="secondary"
              style={{marginLeft: 'auto', marginRight: '8px'}}
            >
              🎲 Autofill Sample Data
            </button>
            <button type="submit" className="primary" disabled={loading}>
              {loading ? 'Authorizing...' : 'Authorize Payment'}
            </button>
          </div>
        </form>
      ) : (
        <div>
          {result.rejected ? (
            <div className="error-message">
              ✗ Payment Declined - {result.rejectionReason === 'TECHNICAL_DECLINE' ? '⚠️ Technical Failure' : '🚫 Business Decline'}
            </div>
          ) : result.paymentStatus === 'SUCCESS' ? (
            <div className="success-message">
              ✓ Payment authorized successfully!
            </div>
          ) : (
            <div className="error-message">
              ✗ Payment authorization failed!
            </div>
          )}

          <div className="result-card">
            <h3>Payment Details</h3>
            <div className="result-item">
              <span className="result-label">Transaction ID:</span>
              <span className="result-value">{result.transactionId}</span>
            </div>
            <div className="result-item">
              <span className="result-label">Amount:</span>
              <span className="result-value">₹ {journeyData.totalPremium?.toLocaleString()}</span>
            </div>
            <div className="result-item">
              <span className="result-label">Payment Status:</span>
              <span className="result-value">{result.paymentStatus}</span>
            </div>
            {result.referenceNumber && (
              <div className="result-item">
                <span className="result-label">Reference Number:</span>
                <span className="result-value">{result.referenceNumber}</span>
              </div>
            )}
            {retryCount > 0 && (
              <>
                <div className="result-item">
                  <span className="result-label">Retry Attempts:</span>
                  <span className="result-value">{retryCount}</span>
                </div>
                <div className="result-item">
                  <span className="result-label">Success After Retry:</span>
                  <span className="result-value" style={{color: '#10b981'}}>✓ Yes</span>
                </div>
              </>
            )}
          </div>

          {result.paymentStatus === 'SUCCESS' && retryCount > 0 && (
            <div className="demo-notice">
              <p><strong>💡 Business Metric Tracking:</strong> Payment retry attempts are tracked for conversion rate analysis and journey observability.</p>
            </div>
          )}

          {needsApproval ? (
            <div>
              <div className="info-message">
                ⚠️ Payment Failed - Manual Approval Available (e.g., offline payment received)
              </div>
              
              <div className="button-group">
                <button onClick={handleManualApprove} className="primary">
                  ✓ Manually Approve Payment
                </button>
                <button 
                  onClick={() => handleReject('BUSINESS_DECLINE', 'Finance business decline')} 
                  className="reject"
                  disabled={loading}
                >
                  ✗ Reject & Decline
                </button>
                <button onClick={handleRetry} className="secondary">
                  🔄 Retry Payment
                </button>
              </div>
            </div>
          ) : result.rejected ? (
            <div>
              <div className="error-message">
                ✗ Payment Declined - {result.rejectionReason === 'TECHNICAL_DECLINE' ? '⚠️ Technical Failure' : '🚫 Business Decline'}
              </div>
              <div className="result-card" style={{backgroundColor: '#fff5f5', borderColor: '#fc8181'}}>
                {result.rejectionReason === 'TECHNICAL_DECLINE' ? (
                  <div>
                    <h4 style={{color: '#dc3545', marginBottom: '10px'}}>🔧 Technical Error Details</h4>
                    <p style={{marginBottom: '10px', fontStyle: 'italic'}}>Payment gateway encountered a technical issue</p>
                    {result.technicalError && (
                      <div style={{marginTop: '12px', fontSize: '13px', fontFamily: 'monospace', background: '#2d3748', color: '#e2e8f0', padding: '12px', borderRadius: '4px', overflowX: 'auto'}}>
                        <div><strong style={{color: '#fc8181'}}>Error Code:</strong> {result.technicalError.errorCode}</div>
                        <div><strong style={{color: '#fc8181'}}>Service:</strong> {result.technicalError.affectedService}</div>
                        <div><strong style={{color: '#fc8181'}}>HTTP Status:</strong> {result.technicalError.httpStatusCode}</div>
                        {result.technicalError.gatewayTransactionId && (
                          <div><strong style={{color: '#fc8181'}}>Gateway TXN ID:</strong> {result.technicalError.gatewayTransactionId}</div>
                        )}
                        <div style={{marginTop: '8px'}}><strong style={{color: '#fc8181'}}>Stack Trace:</strong></div>
                        <pre style={{margin: '4px 0 0 0', whiteSpace: 'pre-wrap', wordBreak: 'break-word'}}>{result.technicalError.stackTrace}</pre>
                      </div>
                    )}
                    <p style={{marginTop: '10px', fontSize: '13px', color: '#666'}}><strong>Error Message:</strong> {result.rejectionDetails}</p>
                  </div>
                ) : (
                  <div>
                    <h4 style={{color: '#dc3545', marginBottom: '10px'}}>📋 Business Decline Reason</h4>
                    <p style={{marginBottom: '10px', fontStyle: 'italic'}}>Payment declined due to business policy or bank restriction</p>
                    <div style={{background: '#fff3cd', border: '1px solid #ffc107', padding: '12px', borderRadius: '4px', marginTop: '10px'}}>
                      <p style={{margin: 0, color: '#856404'}}><strong>Reason:</strong> {result.rejectionDetails}</p>
                    </div>
                  </div>
                )}
              </div>
              <div className="button-group">
                {result.rejectionReason === 'BUSINESS_DECLINE' ? (
                  <button onClick={onReset} className="primary" style={{backgroundColor: '#e53e3e'}}>
                    🔄 Declined and Start New Application
                  </button>
                ) : (
                  <button onClick={handleRetry} className="primary">
                    🔄 Retry Payment (Same Transaction ID)
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="button-group">
              <button onClick={onBack} className="secondary">
                ← Back
              </button>
              <button onClick={handleProceed} className="primary">
                Proceed to Policy Issuance →
              </button>
            </div>
          )}
        </div>
      )}

      {loading && (
        <div className="loading">
          <div className="spinner"></div>
          <p>Connecting to payment gateway...</p>
        </div>
      )}
    </div>
  )
}

export default PaymentAuthorization
