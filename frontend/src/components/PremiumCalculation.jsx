import { useState } from 'react'
import axios from 'axios'

function PremiumCalculation({ onComplete, onBack, onReset, journeyData, addLog, canGoBack }) {
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    frequency: 'ANNUAL',
    riders: []
  })
  const [result, setResult] = useState(null)
  const [needsApproval, setNeedsApproval] = useState(false)

  const availableRiders = [
    { type: 'ACCIDENTAL_DEATH', name: 'Accidental Death Benefit' },
    { type: 'CRITICAL_ILLNESS', name: 'Critical Illness Cover' },
    { type: 'WAIVER_OF_PREMIUM', name: 'Waiver of Premium' }
  ]

  const handleRiderChange = (riderType) => {
    const riders = formData.riders.find(r => r.type === riderType)
      ? formData.riders.filter(r => r.type !== riderType)
      : [...formData.riders, { type: riderType }]
    setFormData({ ...formData, riders })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    addLog('Step 4: Calculating premium...', 'info')

    try {
      const response = await axios.post('/api/premium/calculate', {
        proposalId: journeyData.proposalId,
        sumAssured: journeyData.sumAssured,
        term: journeyData.term,
        riskCategory: journeyData.riskCategory,
        frequency: formData.frequency,
        riders: formData.riders,
        channel: journeyData.channel
      })
      setResult(response.data.data)
      addLog(`Step 4: Premium calculated - ₹${response.data.data.totalPremium.toLocaleString()}`, 'success')
      
      // Check if special rate approval is needed
      if (journeyData.riskCategory === 'HIGH' || response.data.data.discount > 0) {
        setNeedsApproval(true)
        addLog('Step 4: Special rate applied - Manager approval required', 'warning')
      } else {
        setNeedsApproval(false)
      }
    } catch (error) {
      addLog(`Step 4 Error: ${error.message}`, 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleApprove = () => {
    addLog('Step 4: Premium rate APPROVED by pricing manager', 'success')
    onComplete({ 
      ...result, 
      premiumApprovalStatus: 'APPROVED',
      approvedBy: 'Pricing Manager',
      approvedAt: new Date().toISOString()
    })
  }

  const handleReject = () => {
    addLog('Step 4: Premium REJECTED - Business decline', 'error')
    setResult(prev => ({ 
      ...prev, 
      rejected: true, 
      rejectionReason: 'BUSINESS_DECLINE',
      rejectionDetails: 'Customer rejected the premium rate' 
    }))
    setNeedsApproval(false)
  }

  const handleAutofill = () => {
    const frequencies = ['ANNUAL', 'SEMI_ANNUAL', 'QUARTERLY', 'MONTHLY']
    const randomFrequency = frequencies[Math.floor(Math.random() * frequencies.length)]
    
    // Randomly select 0-2 riders
    const selectedRiders = []
    const numRiders = Math.floor(Math.random() * 3) // 0-2 riders
    const shuffledRiders = [...availableRiders].sort(() => Math.random() - 0.5)
    for (let i = 0; i < numRiders; i++) {
      selectedRiders.push({ type: shuffledRiders[i].type })
    }
    
    setFormData({
      frequency: randomFrequency,
      riders: selectedRiders
    })
    console.log('Premium calculation form autofilled with sample data')
  }

  const handleProceed = () => {
    if (!needsApproval) {
      addLog('Step 4: Standard rate approved - Proceeding to payment', 'success')
      onComplete({ 
        ...result, 
        premiumApprovalStatus: 'AUTO_APPROVED'
      })
    }
  }

  return (
    <div>
      <h2>Step 4: Premium Calculation</h2>
      <p style={{ color: '#666', marginBottom: '20px' }}>
        Calculate premium with riders. Special rates and discounts require manager approval.
      </p>

      {!result ? (
        <form onSubmit={handleSubmit}>
          <div className="result-card" style={{ marginBottom: '20px' }}>
            <h3>Policy Details</h3>
            <div className="result-item">
              <span className="result-label">Sum Assured:</span>
              <span className="result-value">₹ {parseInt(journeyData.sumAssured || 0).toLocaleString()}</span>
            </div>
            <div className="result-item">
              <span className="result-label">Term:</span>
              <span className="result-value">{journeyData.term} years</span>
            </div>
            <div className="result-item">
              <span className="result-label">Risk Category:</span>
              <span className="result-value">{journeyData.riskCategory}</span>
            </div>
          </div>

          <div className="form-group">
            <label>Payment Frequency *</label>
            <select 
              name="frequency" 
              value={formData.frequency} 
              onChange={(e) => setFormData({ ...formData, frequency: e.target.value })}
            >
              <option value="ANNUAL">Annual</option>
              <option value="SEMI_ANNUAL">Semi-Annual</option>
              <option value="QUARTERLY">Quarterly</option>
              <option value="MONTHLY">Monthly</option>
            </select>
          </div>

          <div className="form-group">
            <label>Select Riders (Optional)</label>
            <div style={{ marginTop: '10px' }}>
              {availableRiders.map(rider => (
                <div key={rider.type} className="checkbox-group">
                  <input
                    type="checkbox"
                    id={rider.type}
                    checked={formData.riders.some(r => r.type === rider.type)}
                    onChange={() => handleRiderChange(rider.type)}
                  />
                  <label htmlFor={rider.type} style={{ marginBottom: 0 }}>{rider.name}</label>
                </div>
              ))}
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
              {loading ? 'Calculating...' : 'Calculate Premium'}
            </button>
          </div>
        </form>
      ) : (
        <div>
          {result.rejected ? (
            <div className="error-message">
              ✗ Premium Calculation Rejected - 🚫 Business Decline
            </div>
          ) : (
            <div className="success-message">
              ✓ Premium calculated successfully!
            </div>
          )}
          <div className="result-card">
            <h3>Premium Breakdown</h3>
            <div className="result-item">
              <span className="result-label">Base Premium:</span>
              <span className="result-value">₹ {result.basePremium.toLocaleString()}</span>
            </div>
            {result.ridersPremium > 0 && (
              <div className="result-item">
                <span className="result-label">Riders Premium:</span>
                <span className="result-value">₹ {result.ridersPremium.toLocaleString()}</span>
              </div>
            )}
            {result.discount > 0 && (
              <div className="result-item">
                <span className="result-label">Discount:</span>
                <span className="result-value" style={{ color: '#4caf50' }}>
                  - ₹ {result.discount.toLocaleString()}
                </span>
              </div>
            )}
            <div className="result-item">
              <span className="result-label">GST (18%):</span>
              <span className="result-value">₹ {result.gst.toLocaleString()}</span>
            </div>
            <div className="result-item" style={{ borderTop: '2px solid #667eea', paddingTop: '12px', marginTop: '8px' }}>
              <span className="result-label" style={{ fontSize: '1.2rem', color: '#667eea' }}>
                Total Premium ({result.frequency}):
              </span>
              <span className="result-value" style={{ fontSize: '1.3rem', color: '#667eea' }}>
                ₹ {result.totalPremium.toLocaleString()}
              </span>
            </div>
          </div>

          {needsApproval ? (
            <div>
              <div className="info-message">
                ⚠️ Manager Approval Required - Special Rate or Discount Applied
              </div>
              <div className="button-group">
                <button onClick={handleApprove} className="primary">
                  ✓ Approve Premium
                </button>
                <button onClick={handleReject} className="reject">
                  ✗ Reject Premium
                </button>
              </div>
            </div>
          ) : result.rejected ? (
            <div>
              <div className="result-card" style={{backgroundColor: '#fff5f5', borderColor: '#fc8181'}}>
                <h4 style={{color: '#dc3545', marginBottom: '10px'}}>📋 Business Decline Reason</h4>
                <p style={{marginBottom: '10px', fontStyle: 'italic'}}>Customer declined the calculated premium rate</p>
                <div style={{background: '#fff3cd', border: '1px solid #ffc107', padding: '12px', borderRadius: '4px', marginTop: '10px'}}>
                  <p style={{margin: 0, color: '#856404'}}><strong>Reason:</strong> {result.rejectionDetails}</p>
                </div>
              </div>
              <div className="button-group">
                <button onClick={onReset} className="primary" style={{backgroundColor: '#e53e3e'}}>
                  🔄 Declined and Start New Application
                </button>
              </div>
            </div>
          ) : (
            <div className="button-group">
              <button 
                onClick={() => setResult(null)} 
                className="secondary"
              >
                ← Back to Edit
              </button>
              <button onClick={handleApprove} className="primary">
                ✓ Approve Premium
              </button>
              <button onClick={handleReject} className="reject">
                ✗ Reject Premium
              </button>
            </div>
          )}
        </div>
      )}

      {loading && (
        <div className="loading">
          <div className="spinner"></div>
          <p>Running rating engine...</p>
        </div>
      )}
    </div>
  )
}

export default PremiumCalculation
