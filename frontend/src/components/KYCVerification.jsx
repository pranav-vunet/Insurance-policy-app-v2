import { useState } from 'react'
import axios from 'axios'

function KYCVerification({ onComplete, onBack, onReset, journeyData, addLog, canGoBack }) {
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    aadhaar: '',
    pan: '',
    addressType: 'PERMANENT',
    addressLine1: '',
    city: '',
    state: '',
    pincode: ''
  })
  const [result, setResult] = useState(null)
  const [needsApproval, setNeedsApproval] = useState(false)
  const [retryCount, setRetryCount] = useState(0)
  const [firstAttemptTimestamp, setFirstAttemptTimestamp] = useState(null)
  const [lastAttemptTimestamp, setLastAttemptTimestamp] = useState(null)
  const [simulateFailure, setSimulateFailure] = useState('')
  const [pendingRetry, setPendingRetry] = useState(false)

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })
  }

  const handleAutofill = () => {
    const cities = ['bangalore', 'mumbai', 'delhi', 'chennai', 'hyderabad', 'pune']
    const states = ['karnataka', 'maharashtra', 'delhi', 'tamil nadu', 'telangana', 'maharashtra']
    const cityIndex = Math.floor(Math.random() * cities.length)
    
    setFormData({
      aadhaar: `${Math.floor(Math.random() * 900000000000) + 100000000000}`,
      pan: 'abcdef1234',
      addressType: Math.random() > 0.5 ? 'PERMANENT' : 'COMMUNICATION',
      addressLine1: `${Math.floor(Math.random() * 999) + 1}, ${['MG Road', 'Brigade Road', 'Indiranagar', 'Koramangala', 'Whitefield'][Math.floor(Math.random() * 5)]}`,
      city: cities[cityIndex],
      state: states[cityIndex],
      pincode: `${Math.floor(Math.random() * 900000) + 100000}`
    })
    addLog('KYC form autofilled with sample data', 'info')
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
    } else {
      setRetryCount(currentRetryCount)
      addLog(`Step 2: Retry attempt #${currentRetryCount} - Re-verifying KYC details...`, 'info')
    }

    if (!effectiveRetry) {
      addLog('Step 2: Verifying KYC details...', 'info')
    }

    try {
      const response = await axios.post('/api/kyc/verify', {
        proposalId: journeyData.proposalId,
        aadhaar: formData.aadhaar,
        pan: formData.pan,
        address: {
          type: formData.addressType,
          line1: formData.addressLine1,
          city: formData.city,
          state: formData.state,
          pincode: formData.pincode
        },
        retryCount: currentRetryCount,
        retryReason: isRetry ? 'KYC verification failed - customer retry' : null,
        firstAttemptTimestamp: firstAttemptTimestamp || currentTimestamp,
        previousAttemptTimestamp: lastAttemptTimestamp,
        simulateFailure: simulateFailure || null
      })
      
      setLastAttemptTimestamp(currentTimestamp)
      setResult(response.data.data)
      
      // Check if the result is rejected (simulated failure)
      if (response.data.data.kycStatus === 'REJECTED' || response.data.data.rejectionReason) {
        setResult({ ...response.data.data, rejected: true })
        addLog(`Step 2: KYC ${response.data.data.rejectionReason?.replace('_', ' ')} (simulated)`, 'error')
        setNeedsApproval(false)
        return
      }
      
      if (isRetry) {
        addLog(`Step 2: KYC verification successful after ${currentRetryCount} retry attempts`, 'success')
      } else {
        addLog('Step 2: KYC verification completed', 'success')
      }
      
      if (response.data.data.requiresManualReview) {
        setNeedsApproval(true)
        addLog('Step 2: KYC discrepancy - Manual verification required', 'warning')
      } else {
        setNeedsApproval(false)
      }
    } catch (error) {
      addLog(`Step 2 Error: ${error.message}`, 'error')
      setLastAttemptTimestamp(currentTimestamp)
    } finally {
      setLoading(false)
    }
  }

  const handleRetry = (e) => {
    e.preventDefault()
    addLog(`Step 2: Initiating retry with same Proposal ID: ${journeyData.proposalId}`, 'info')
    setResult(null)
    setNeedsApproval(false)
    setShowRejection(false)
    setPendingRetry(true)
    // Form data is preserved for retry
  }

  const handleReject = async (rejectionReason, rejectionDetails) => {
    setLoading(true)
    addLog(`Step 2: Rejecting KYC - ${rejectionReason}`, 'warning')

    try {
      const response = await axios.post('/api/kyc/verify', {
        proposalId: journeyData.proposalId,
        aadhaar: formData.aadhaar,
        pan: formData.pan,
        address: {
          type: formData.addressType,
          line1: formData.addressLine1,
          city: formData.city,
          state: formData.state,
          pincode: formData.pincode
        },
        action: 'reject',
        rejectionReason,
        rejectionDetails,
        retryCount
      })
      
      addLog(`Step 2: KYC ${rejectionReason.replace('_', ' ')} - ${rejectionDetails}`, 'error')
      setResult({ ...response.data.data, rejected: true })
      setNeedsApproval(false)
      
      // Rejected state is set, user must click the reset button manually
    } catch (error) {
      addLog(`Step 2 Error: ${error.message}`, 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleApprove = () => {
    addLog('Step 2: KYC APPROVED by compliance officer', 'success')
    onComplete({ 
      ...result, 
      kycApprovalStatus: 'MANUALLY_APPROVED',
      approvedBy: 'Compliance Officer',
      approvedAt: new Date().toISOString()
    })
  }

  const handleProceed = () => {
    if (!needsApproval) {
      addLog('Step 2: KYC auto-verified - Proceeding to risk assessment', 'success')
      onComplete({ 
        ...result, 
        kycApprovalStatus: 'AUTO_VERIFIED'
      })
    }
  }

  return (
    <div>
      <h2>Step 2: KYC & Identity Verification</h2>
      <p style={{ color: '#666', marginBottom: '20px' }}>
        Verify Aadhaar, PAN, and address details. Failed verifications require manual approval.
      </p>

      {!result ? (
        <form onSubmit={handleSubmit}>
          <div className="result-card" style={{ marginBottom: '20px' }}>
            <h3>Proposal Reference</h3>
            <div className="result-item">
              <span className="result-label">Proposal ID:</span>
              <span className="result-value">{journeyData.proposalId}</span>
            </div>
            <div className="result-item">
              <span className="result-label">Customer:</span>
              <span className="result-value">{journeyData.customerName}</span>
            </div>
          </div>

          <div className="form-group">
            <label>Aadhaar Number *</label>
            <input
              type="text"
              name="aadhaar"
              value={formData.aadhaar}
              onChange={handleChange}
              placeholder="XXXX-XXXX-XXXX"
              maxLength="12"
              required
            />
          </div>

          <div className="form-group">
            <label>PAN Number *</label>
            <input
              type="text"
              name="pan"
              value={formData.pan}
              onChange={handleChange}
              placeholder="ABCDE1234F"
              maxLength="10"
              required
            />
          </div>

          <div className="form-group">
            <label>Address Type *</label>
            <select name="addressType" value={formData.addressType} onChange={handleChange}>
              <option value="PERMANENT">Permanent</option>
              <option value="CURRENT">Current</option>
            </select>
          </div>

          <div className="form-group">
            <label>Address Line 1 *</label>
            <input
              type="text"
              name="addressLine1"
              value={formData.addressLine1}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label>City *</label>
            <input
              type="text"
              name="city"
              value={formData.city}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label>State *</label>
            <input
              type="text"
              name="state"
              value={formData.state}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label>Pincode *</label>
            <input
              type="text"
              name="pincode"
              value={formData.pincode}
              onChange={handleChange}
              maxLength="6"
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
            <button type="button" onClick={handleAutofill} className="secondary" style={{ marginRight: '10px' }}>
              🎲 Autofill Sample Data
            </button>
            <button type="submit" className="primary" disabled={loading}>
              {loading ? 'Verifying...' : 'Verify KYC'}
            </button>
          </div>
        </form>
      ) : (
        <div>
          {result.rejected ? (
            <div className="error-message">
              ✗ KYC Verification Declined - {result.rejectionReason === 'TECHNICAL_DECLINE' ? '⚠️ Technical Failure' : '🚫 Business Decline'}
            </div>
          ) : (
            <div className="success-message">
              ✓ KYC verification completed!
            </div>
          )}

          <div className="result-card">
            <h3>Verification Results</h3>
            <div className="result-item">
              <span className="result-label">KYC Status:</span>
              <span className="result-value">{result.kycStatus}</span>
            </div>
            <div className="result-item">
              <span className="result-label">Aadhaar:</span>
              <span className="result-value">{result.aadhaarVerified ? '✓ Verified' : '✗ Failed'}</span>
            </div>
            <div className="result-item">
              <span className="result-label">PAN:</span>
              <span className="result-value">{result.panVerified ? '✓ Verified' : '✗ Failed'}</span>
            </div>
            <div className="result-item">
              <span className="result-label">Address:</span>
              <span className="result-value">{result.addressVerified ? '✓ Verified' : '✗ Failed'}</span>
            </div>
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

          <div className="demo-notice">
            <p><strong>💡 Business Metric Tracking:</strong> Retry attempts are tracked with the same Proposal ID for journey observability.</p>
          </div>

          {needsApproval ? (
            <div>
              <div className="info-message">
                ⚠️ Manual Verification Required - KYC Discrepancy Detected
              </div>
              
              <div className="button-group">
                <button onClick={handleApprove} className="primary">
                  ✓ Approve KYC
                </button>
                <button 
                  onClick={() => handleReject('BUSINESS_DECLINE', 'Compliance business decline')} 
                  className="reject"
                  disabled={loading}
                >
                  ✗ Reject & Decline
                </button>
                <button onClick={handleRetry} className="secondary">
                  🔄 Retry Verification
                </button>
              </div>
            </div>
          ) : result.rejected ? (
            <div>
              <div className="error-message">
                ✗ KYC Verification Declined - {result.rejectionReason === 'TECHNICAL_DECLINE' ? '⚠️ Technical Failure' : '🚫 Business Decline'}
              </div>
              <div className="result-card" style={{backgroundColor: '#fff5f5', borderColor: '#fc8181'}}>
                {result.rejectionReason === 'TECHNICAL_DECLINE' ? (
                  <div>
                    <h4 style={{color: '#dc3545', marginBottom: '10px'}}>🔧 Technical Error Details</h4>
                    <p style={{marginBottom: '10px', fontStyle: 'italic'}}>System encountered a technical issue during verification</p>
                    {result.technicalError && (
                      <div style={{marginTop: '12px', fontSize: '13px', fontFamily: 'monospace', background: '#2d3748', color: '#e2e8f0', padding: '12px', borderRadius: '4px', overflowX: 'auto'}}>
                        <div><strong style={{color: '#fc8181'}}>Error Code:</strong> {result.technicalError.errorCode}</div>
                        <div><strong style={{color: '#fc8181'}}>Service:</strong> {result.technicalError.affectedService}</div>
                        <div><strong style={{color: '#fc8181'}}>HTTP Status:</strong> {result.technicalError.httpStatusCode}</div>
                        <div style={{marginTop: '8px'}}><strong style={{color: '#fc8181'}}>Stack Trace:</strong></div>
                        <pre style={{margin: '4px 0 0 0', whiteSpace: 'pre-wrap', wordBreak: 'break-word'}}>{result.technicalError.stackTrace}</pre>
                      </div>
                    )}
                    <p style={{marginTop: '10px', fontSize: '13px', color: '#666'}}><strong>Error Message:</strong> {result.rejectionDetails}</p>
                  </div>
                ) : (
                  <div>
                    <h4 style={{color: '#dc3545', marginBottom: '10px'}}>📋 Business Decline Reason</h4>
                    <p style={{marginBottom: '10px', fontStyle: 'italic'}}>Verification declined due to business policy violation</p>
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
                    🔄 Retry KYC Verification (Same Proposal ID)
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="button-group">
              <button onClick={handleProceed} className="primary">
                Proceed to Risk Assessment →
              </button>
            </div>
          )}
        </div>
      )}

      {loading && (
        <div className="loading">
          <div className="spinner"></div>
          <p>Verifying KYC documents...</p>
        </div>
      )}
    </div>
  )
}

export default KYCVerification
