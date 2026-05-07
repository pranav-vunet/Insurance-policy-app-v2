import { useState } from 'react'
import axios from 'axios'

function ProposalForm({ onComplete, onReset, addLog, canGoBack }) {
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    customerName: '',
    email: '',
    phone: '',
    dateOfBirth: '',
    occupation: '',
    sumAssured: '',
    term: '',
    channel: 'PORTAL'
  })
  const [result, setResult] = useState(null)
  const [needsApproval, setNeedsApproval] = useState(false)

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })
  }

  const handleAutofill = () => {
    const names = ['Mithun Gangadharaiah', 'Rajesh Kumar', 'Priya Sharma', 'Amit Patel', 'Sneha Reddy']
    const occupations = ['Engineer', 'Doctor', 'Teacher', 'Banker', 'Consultant', 'PA']
    const randomName = names[Math.floor(Math.random() * names.length)]
    const randomOccupation = occupations[Math.floor(Math.random() * occupations.length)]
    const randomAge = 25 + Math.floor(Math.random() * 30) // 25-54 years
    const birthYear = new Date().getFullYear() - randomAge
    const birthMonth = String(Math.floor(Math.random() * 12) + 1).padStart(2, '0')
    const birthDay = String(Math.floor(Math.random() * 28) + 1).padStart(2, '0')
    const sumOptions = [100000, 500000, 1000000, 2500000, 5000000, 10000000]
    const termOptions = [5, 10, 15, 20, 25, 30]
    
    setFormData({
      customerName: randomName,
      email: `${randomName.toLowerCase().replace(/\s+/g, '')}@vunetsystems.com`,
      phone: `0${Math.floor(Math.random() * 9000000000) + 1000000000}`,
      dateOfBirth: `${birthYear}-${birthMonth}-${birthDay}`,
      occupation: randomOccupation,
      sumAssured: sumOptions[Math.floor(Math.random() * sumOptions.length)],
      term: termOptions[Math.floor(Math.random() * termOptions.length)],
      channel: formData.channel
    })
    addLog('Form autofilled with sample data', 'info')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    addLog('Step 1: Submitting proposal...', 'info')

    try {
      const response = await axios.post('/api/proposal/submit', formData)
      setResult(response.data.data)
      addLog('Step 1: Proposal submitted successfully', 'success')
      
      // Check if manual approval is needed
      const sumAssured = parseInt(formData.sumAssured)
      if (sumAssured > 10000000) {
        setNeedsApproval(true)
        addLog('Step 1: High sum assured - Manual approval required', 'warning')
      } else {
        setNeedsApproval(false)
      }
    } catch (error) {
      addLog(`Step 1 Error: ${error.message}`, 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleApprove = () => {
    addLog('Step 1: Proposal APPROVED by underwriter', 'success')
    onComplete({ 
      ...result, 
      approvalStatus: 'APPROVED',
      approvedBy: 'Underwriter',
      approvedAt: new Date().toISOString()
    })
  }

  const handleReject = async (rejectionReason, rejectionDetails) => {
    setLoading(true)
    addLog(`Step 1: Rejecting proposal - ${rejectionReason}`, 'warning')

    try {
      const response = await axios.post('/api/proposal/submit', {
        ...formData,
        action: 'reject',
        rejectionReason,
        rejectionDetails
      })
      
      addLog(`Step 1: Proposal ${rejectionReason.replace('_', ' ')} - ${rejectionDetails}`, 'error')
      setResult({ ...response.data.data, rejected: true })
      setNeedsApproval(false)
      
      // Rejected state is set, user must click the reset button manually
    } catch (error) {
      addLog(`Step 1 Error: ${error.message}`, 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleProceed = () => {
    if (!needsApproval) {
      addLog('Step 1: Auto-approved - Proceeding to next step', 'success')
      onComplete({ 
        ...result, 
        approvalStatus: 'AUTO_APPROVED'
      })
    }
  }

  return (
    <div>
      <h2>Step 1: Customer / Agent Proposal Submission</h2>
      <p style={{ color: '#666', marginBottom: '20px' }}>
        Fill in the proposal details below. High-value proposals (&gt; ₹10 Cr) require manual approval.
      </p>

      {!result ? (
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Customer Name *</label>
            <input
              type="text"
              name="customerName"
              value={formData.customerName}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label>Email *</label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label>Phone *</label>
            <input
              type="tel"
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label>Date of Birth *</label>
            <input
              type="date"
              name="dateOfBirth"
              value={formData.dateOfBirth}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label>Occupation *</label>
            <input
              type="text"
              name="occupation"
              value={formData.occupation}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label>Sum Assured (₹) *</label>
            <input
              type="number"
              name="sumAssured"
              value={formData.sumAssured}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label>Term (Years) *</label>
            <input
              type="number"
              name="term"
              value={formData.term}
              onChange={handleChange}
              min="5"
              max="40"
              required
            />
          </div>

          <div className="form-group">
            <label>Channel *</label>
            <select name="channel" value={formData.channel} onChange={handleChange}>
              <option value="PORTAL">Online Portal</option>
              <option value="AGENT">Agent</option>
              <option value="BANCASSURANCE">Bancassurance</option>
            </select>
          </div>

          <div className="button-group">
            <button type="button" onClick={handleAutofill} className="secondary" style={{ marginRight: '10px' }}>
              🎲 Autofill Sample Data
            </button>
            <button type="submit" className="primary" disabled={loading}>
              {loading ? 'Submitting...' : 'Submit Proposal'}
            </button>
          </div>
        </form>
      ) : (
        <div>
          {result.rejected ? (
            <div className="error-message">
              ✗ Proposal Rejected!
            </div>
          ) : (
            <div className="success-message">
              ✓ Proposal submitted successfully!
            </div>
          )}

          <div className="result-card">
            <h3>Proposal Details</h3>
            <div className="result-item">
              <span className="result-label">Proposal ID:</span>
              <span className="result-value">{result.proposalId}</span>
            </div>
            <div className="result-item">
              <span className="result-label">Customer:</span>
              <span className="result-value">{result.customerName}</span>
            </div>
            <div className="result-item">
              <span className="result-label">Sum Assured:</span>
              <span className="result-value">₹ {parseInt(formData.sumAssured).toLocaleString()}</span>
            </div>
            <div className="result-item">
              <span className="result-label">Status:</span>
              <span className="result-value">{result.status}</span>
            </div>
          </div>

          {needsApproval ? (
            <div>
              <div className="info-message">
                ⚠️ Manual Approval Required - High Sum Assured (&gt; ₹1 Crore)
              </div>
              
              <div className="button-group">
                <button onClick={handleApprove} className="primary">
                  ✓ Approve Proposal
                </button>
                <button 
                  onClick={() => handleReject('BUSINESS_DECLINE', 'Underwriter business decline')} 
                  className="reject"
                  disabled={loading}
                >
                  ✗ Reject Proposal
                </button>
              </div>
            </div>
          ) : (
            <div className="button-group">
              {result.rejected ? (
                <button onClick={onReset} className="primary" style={{backgroundColor: '#e53e3e'}}>
                  🔄 Proposal Rejected - Start New Application
                </button>
              ) : (
                <button onClick={handleProceed} className="primary">
                  Proceed to KYC →
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {loading && (
        <div className="loading">
          <div className="spinner"></div>
          <p>Processing proposal...</p>
        </div>
      )}
    </div>
  )
}

export default ProposalForm
