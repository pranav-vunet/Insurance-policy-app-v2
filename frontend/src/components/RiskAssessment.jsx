import { useState } from 'react'
import axios from 'axios'

function RiskAssessment({ onComplete, onBack, onReset, journeyData, addLog, canGoBack }) {
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    medicalConditions: [],
    smoker: false,
    familyHistory: false
  })
  const [result, setResult] = useState(null)
  const [needsApproval, setNeedsApproval] = useState(false)

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target
    setFormData({ 
      ...formData, 
      [name]: type === 'checkbox' ? checked : value 
    })
  }

  const handleConditionChange = (condition) => {
    const conditions = formData.medicalConditions.includes(condition)
      ? formData.medicalConditions.filter(c => c !== condition)
      : [...formData.medicalConditions, condition]
    setFormData({ ...formData, medicalConditions: conditions })
  }

  const calculateAge = (dob) => {
    const birthDate = new Date(dob)
    const today = new Date()
    let age = today.getFullYear() - birthDate.getFullYear()
    const monthDiff = today.getMonth() - birthDate.getMonth()
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--
    }
    return age
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    addLog('Step 3: Assessing risk profile...', 'info')

    try {
      const age = calculateAge(journeyData.dateOfBirth || '1990-01-01')
      
      const response = await axios.post('/api/risk-assessment/assess', {
        proposalId: journeyData.proposalId,
        age,
        occupation: journeyData.occupation,
        sumAssured: journeyData.sumAssured,
        medicalHistory: {
          conditions: formData.medicalConditions,
          smoker: formData.smoker,
          familyHistory: formData.familyHistory
        }
      })
      setResult(response.data.data)
      addLog(`Step 3: Risk assessment completed - ${response.data.data.riskCategory} risk`, 'success')
      
      // Check if manual underwriting approval is needed
      if (response.data.data.riskCategory === 'HIGH' || 
          response.data.data.underwritingDecision === 'REFERRED' ||
          response.data.data.medicalCheckRequired) {
        setNeedsApproval(true)
        addLog('Step 3: High risk detected - Underwriter approval required', 'warning')
      } else {
        setNeedsApproval(false)
      }
    } catch (error) {
      addLog(`Step 3 Error: ${error.message}`, 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleApprove = () => {
    addLog('Step 3: Risk assessment APPROVED by senior underwriter', 'success')
    onComplete({ 
      ...result, 
      riskApprovalStatus: 'APPROVED',
      approvedBy: 'Senior Underwriter',
      approvedAt: new Date().toISOString()
    })
  }

  const handleReject = () => {
    addLog('Step 3: Application REJECTED - Unacceptable risk', 'error')
    
    // Set result to rejected so UI can show the status before reset
    setResult(prev => ({ ...prev, rejected: true, underwritingDecision: 'REJECTED' }))
    
    // Rejected state is set, user must click the reset button manually
    
    setNeedsApproval(false)
  }

  const handleAutofill = () => {
    // Randomly select some medical conditions
    const allConditions = ['Diabetes', 'Hypertension', 'Heart Disease', 'Cancer History']
    const numConditions = Math.floor(Math.random() * 3) // 0-2 conditions
    const selectedConditions = []
    for (let i = 0; i < numConditions; i++) {
      const condition = allConditions[Math.floor(Math.random() * allConditions.length)]
      if (!selectedConditions.includes(condition)) {
        selectedConditions.push(condition)
      }
    }
    
    setFormData({
      medicalConditions: selectedConditions,
      smoker: Math.random() > 0.7, // 30% chance of being smoker
      familyHistory: Math.random() > 0.6 // 40% chance of family history
    })
    console.log('Risk assessment form autofilled with sample data')
  }

  const handleProceed = () => {
    if (!needsApproval) {
      addLog('Step 3: Risk accepted - Proceeding to premium calculation', 'success')
      onComplete({ 
        ...result, 
        riskApprovalStatus: 'AUTO_APPROVED'
      })
    }
  }

  return (
    <div>
      <h2>Step 3: Risk Assessment</h2>
      <p style={{ color: '#666', marginBottom: '20px' }}>
        Underwriting evaluation. High-risk cases require senior underwriter approval.
      </p>

      {!result ? (
        <form onSubmit={handleSubmit}>
          <div className="result-card" style={{ marginBottom: '20px' }}>
            <h3>Application Details</h3>
            <div className="result-item">
              <span className="result-label">Proposal ID:</span>
              <span className="result-value">{journeyData.proposalId}</span>
            </div>
            <div className="result-item">
              <span className="result-label">Occupation:</span>
              <span className="result-value">{journeyData.occupation}</span>
            </div>
            <div className="result-item">
              <span className="result-label">Sum Assured:</span>
              <span className="result-value">₹ {parseInt(journeyData.sumAssured || 0).toLocaleString()}</span>
            </div>
          </div>

          <div className="form-group">
            <label>Medical Conditions (if any)</label>
            <div style={{ marginTop: '10px' }}>
              {['Diabetes', 'Hypertension', 'Heart Disease', 'Cancer History'].map(condition => (
                <div key={condition} className="checkbox-group">
                  <input
                    type="checkbox"
                    id={condition}
                    checked={formData.medicalConditions.includes(condition)}
                    onChange={() => handleConditionChange(condition)}
                  />
                  <label htmlFor={condition} style={{ marginBottom: 0 }}>{condition}</label>
                </div>
              ))}
            </div>
          </div>

          <div className="form-group">
            <div className="checkbox-group">
              <input
                type="checkbox"
                id="smoker"
                name="smoker"
                checked={formData.smoker}
                onChange={handleChange}
              />
              <label htmlFor="smoker" style={{ marginBottom: 0 }}>Smoker / Tobacco User</label>
            </div>
          </div>

          <div className="form-group">
            <div className="checkbox-group">
              <input
                type="checkbox"
                id="familyHistory"
                name="familyHistory"
                checked={formData.familyHistory}
                onChange={handleChange}
              />
              <label htmlFor="familyHistory" style={{ marginBottom: 0 }}>Family History of Critical Illness</label>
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
              {loading ? 'Assessing...' : 'Assess Risk'}
            </button>
          </div>
        </form>
      ) : (
        <div>
          {result.rejected ? (
            <div className="error-message">
              ✗ Risk Assessment Rejected!
            </div>
          ) : (
            <div className="success-message">
              ✓ Risk assessment completed!
            </div>
          )}

          <div className="result-card">
            <h3>Risk Assessment Results</h3>
            <div className="result-item">
              <span className="result-label">Risk Score:</span>
              <span className="result-value">{result.riskScore}/100</span>
            </div>
            <div className="result-item">
              <span className="result-label">Risk Category:</span>
              <span className="result-value" style={{ 
                color: result.riskCategory === 'HIGH' ? '#f44336' : 
                       result.riskCategory === 'MEDIUM' ? '#ff9800' : '#4caf50' 
              }}>
                {result.riskCategory}
              </span>
            </div>
            <div className="result-item">
              <span className="result-label">Medical Check:</span>
              <span className="result-value">
                {result.medicalCheckRequired ? '⚠️ Required' : '✓ Not Required'}
              </span>
            </div>
            <div className="result-item">
              <span className="result-label">Decision:</span>
              <span className="result-value">{result.underwritingDecision}</span>
            </div>
          </div>

          {needsApproval ? (
            <div>
              <div className="info-message">
                ⚠️ Underwriter Approval Required - High Risk or Special Conditions
              </div>
              <div className="button-group">
                <button onClick={handleApprove} className="primary">
                  ✓ Approve Application
                </button>
                <button onClick={handleReject} className="secondary">
                  ✗ Reject Application
                </button>
              </div>
            </div>
          ) : (
              <div className="button-group">
                {result.rejected ? (
                  <button onClick={onReset} className="primary" style={{backgroundColor: '#e53e3e'}}>
                    🔄 Risk Rejected - Start New Application
                  </button>
                ) : (
                  <>
                    <button onClick={onBack} className="secondary">
                      ← Back
                    </button>
                    <button onClick={handleProceed} className="primary">
                      Proceed to Premium Calculation →
                    </button>
                  </>
                )}
              </div>
          )}
        </div>
      )}

      {loading && (
        <div className="loading">
          <div className="spinner"></div>
          <p>Running underwriting rules engine...</p>
        </div>
      )}
    </div>
  )
}

export default RiskAssessment
