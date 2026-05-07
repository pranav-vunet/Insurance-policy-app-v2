import { useState } from 'react'
import axios from 'axios'

function PolicyIssuance({ onComplete, onBack, journeyData, addLog, canGoBack }) {
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [needsApproval, setNeedsApproval] = useState(false)

  const handleIssuePolicy = async () => {
    setLoading(true)
    addLog('Step 6: Initiating policy issuance...', 'info')

    try {
      const response = await axios.post('/api/policy/issue', {
        proposalId: journeyData.proposalId,
        customerName: journeyData.customerName,
        sumAssured: journeyData.sumAssured,
        term: journeyData.term,
        premium: journeyData.totalPremium,
        riskCategory: journeyData.riskCategory
      })
      setResult(response.data.data)
      addLog(`Step 6: Policy issued - ${response.data.data.policyNumber}`, 'success')
      
      // For high-value policies, require final approval before activation
      if (parseInt(journeyData.sumAssured) > 50000000) {
        setNeedsApproval(true)
        addLog('Step 6: Ultra high-value policy - CEO approval required for activation', 'warning')
      } else {
        setNeedsApproval(false)
      }
    } catch (error) {
      addLog(`Step 6 Error: ${error.message}`, 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleApprove = () => {
    addLog('Step 6: Policy ACTIVATED by authorized officer', 'success')
    onComplete({ 
      ...result,
      status: 'ACTIVE',
      policyApprovalStatus: 'APPROVED',
      approvedBy: 'Chief Underwriter',
      approvedAt: new Date().toISOString()
    })
  }

  const handleReject = () => {
    addLog('Step 6: Policy issuance REJECTED - Cancelling policy', 'error')
    setResult(null)
    setNeedsApproval(false)
  }

  const handleProceed = () => {
    if (!needsApproval) {
      addLog('Step 6: Policy active - Proceeding to notifications', 'success')
      onComplete({ 
        ...result, 
        policyApprovalStatus: 'AUTO_ACTIVATED'
      })
    }
  }

  return (
    <div>
      <h2>Step 6: Policy Issuance</h2>
      <p style={{ color: '#666', marginBottom: '20px' }}>
        Generate policy number and document. Ultra high-value policies need final approval.
      </p>

      {!result ? (
        <div>
          <div className="result-card" style={{ marginBottom: '20px' }}>
            <h3>Ready to Issue Policy</h3>
            <div className="result-item">
              <span className="result-label">Customer:</span>
              <span className="result-value">{journeyData.customerName}</span>
            </div>
            <div className="result-item">
              <span className="result-label">Sum Assured:</span>
              <span className="result-value">₹ {parseInt(journeyData.sumAssured || 0).toLocaleString()}</span>
            </div>
            <div className="result-item">
              <span className="result-label">Term:</span>
              <span className="result-value">{journeyData.term} years</span>
            </div>
            <div className="result-item">
              <span className="result-label">Premium:</span>
              <span className="result-value">₹ {journeyData.totalPremium?.toLocaleString()}</span>
            </div>
            <div className="result-item">
              <span className="result-label">Payment Status:</span>
              <span className="result-value" style={{ color: '#4caf50' }}>
                ✓ {journeyData.paymentStatus}
              </span>
            </div>
          </div>

          <div className="info-message">
            All previous steps completed successfully. Ready to issue policy.
          </div>

          <div className="button-group">
            {canGoBack && (
              <button type="button" onClick={onBack} className="secondary">
                ← Back
              </button>
            )}
            <button onClick={handleIssuePolicy} className="primary" disabled={loading}>
              {loading ? 'Issuing...' : 'Issue Policy Now'}
            </button>
          </div>
        </div>
      ) : (
        <div>
          <div className="success-message">
            ✓ Policy issued successfully!
          </div>

          <div className="result-card">
            <h3>Policy Details</h3>
            <div className="result-item" style={{ borderBottom: '2px solid #667eea', paddingBottom: '12px' }}>
              <span className="result-label" style={{ fontSize: '1.1rem', color: '#667eea' }}>
                Policy Number:
              </span>
              <span className="result-value" style={{ fontSize: '1.3rem', color: '#667eea', fontWeight: 'bold' }}>
                {result.policyNumber}
              </span>
            </div>
            <div className="result-item">
              <span className="result-label">Customer Name:</span>
              <span className="result-value">{result.customerName}</span>
            </div>
            <div className="result-item">
              <span className="result-label">Sum Assured:</span>
              <span className="result-value">₹ {parseInt(result.sumAssured).toLocaleString()}</span>
            </div>
            <div className="result-item">
              <span className="result-label">Term:</span>
              <span className="result-value">{result.term} years</span>
            </div>
            <div className="result-item">
              <span className="result-label">Status:</span>
              <span className="result-value" style={{ 
                color: result.status === 'ACTIVE' ? '#4caf50' : '#ff9800' 
              }}>
                {result.status}
              </span>
            </div>
            <div className="result-item">
              <span className="result-label">Issued At:</span>
              <span className="result-value">
                {new Date(result.issuedAt).toLocaleString()}
              </span>
            </div>
            <div className="result-item">
              <span className="result-label">Expiry Date:</span>
              <span className="result-value">
                {new Date(result.expiryDate).toLocaleDateString()}
              </span>
            </div>
          </div>

          <div className="result-card">
            <h3>Policy Document</h3>
            <div className="result-item">
              <span className="result-label">Document ID:</span>
              <span className="result-value">{result.document.documentId}</span>
            </div>
            <div className="result-item">
              <span className="result-label">Type:</span>
              <span className="result-value">{result.document.type}</span>
            </div>
            <div className="result-item">
              <span className="result-label">Format:</span>
              <span className="result-value">{result.document.format}</span>
            </div>
            <div className="result-item">
              <span className="result-label">Pages:</span>
              <span className="result-value">{result.document.pages}</span>
            </div>
          </div>

          {needsApproval ? (
            <div>
              <div className="info-message">
                ⚠️ Ultra High-Value Policy - Chief Underwriter Approval Required for Activation
              </div>
              <div className="button-group">
                <button onClick={handleApprove} className="primary">
                  ✓ Activate Policy
                </button>
                <button onClick={handleReject} className="secondary">
                  ✗ Cancel Policy
                </button>
              </div>
            </div>
          ) : (
            <div className="button-group">
              <button onClick={onBack} className="secondary">
                ← Back
              </button>
              <button onClick={handleProceed} className="primary">
                Proceed to Notifications →
              </button>
            </div>
          )}
        </div>
      )}

      {loading && (
        <div className="loading">
          <div className="spinner"></div>
          <p>Generating policy document...</p>
        </div>
      )}
    </div>
  )
}

export default PolicyIssuance
