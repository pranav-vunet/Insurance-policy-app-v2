import { useState } from 'react'
import axios from 'axios'

function NotificationConfirmation({ journeyData, addLog, isLastStep }) {
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [sent, setSent] = useState(false)

  const handleSendNotifications = async () => {
    setLoading(true)
    addLog('Step 7: Sending notifications...', 'info')

    try {
      const response = await axios.post('/api/notification/send', {
        proposalId: journeyData.proposalId,
        policyNumber: journeyData.policyNumber,
        customerName: journeyData.customerName,
        customerEmail: journeyData.email,
        customerPhone: journeyData.phone
      })
      setResult(response.data.data)
      setSent(true)
      addLog('Step 7: All notifications sent successfully', 'success')
      addLog('=== POLICY ISSUANCE JOURNEY COMPLETED ===', 'success')
    } catch (error) {
      addLog(`Step 7 Error: ${error.message}`, 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleComplete = () => {
    addLog('Journey completed successfully! Ready for new application.', 'info')
    window.location.reload()
  }

  return (
    <div>
      <h2>Step 7: Customer Notification</h2>
      <p style={{ color: '#666', marginBottom: '20px' }}>
        Send email, SMS confirmation and policy document to customer.
      </p>

      {!sent ? (
        <div>
          <div className="result-card" style={{ marginBottom: '20px' }}>
            <h3>Policy Issued - Ready to Notify</h3>
            <div className="result-item">
              <span className="result-label">Policy Number:</span>
              <span className="result-value" style={{ color: '#667eea', fontWeight: 'bold' }}>
                {journeyData.policyNumber}
              </span>
            </div>
            <div className="result-item">
              <span className="result-label">Customer:</span>
              <span className="result-value">{journeyData.customerName}</span>
            </div>
            <div className="result-item">
              <span className="result-label">Email:</span>
              <span className="result-value">{journeyData.email}</span>
            </div>
            <div className="result-item">
              <span className="result-label">Phone:</span>
              <span className="result-value">{journeyData.phone}</span>
            </div>
          </div>

          <div className="info-message">
            Click below to send email, SMS notifications and deliver policy document.
          </div>

          <div className="button-group">
            <button onClick={handleSendNotifications} className="primary" disabled={loading}>
              {loading ? 'Sending...' : '📧 Send Notifications'}
            </button>
          </div>
        </div>
      ) : (
        <div>
          <div className="success-message">
            ✓ All notifications sent successfully! Journey completed.
          </div>

          <div className="result-card">
            <h3>Notification Summary</h3>
            <div className="result-item">
              <span className="result-label">Total Notifications:</span>
              <span className="result-value">{result.notifications?.length || 0}</span>
            </div>
            <div className="result-item">
              <span className="result-label">Completed At:</span>
              <span className="result-value">
                {new Date(result.completedAt).toLocaleString()}
              </span>
            </div>
          </div>

          {result.notifications?.map((notification, index) => (
            <div key={index} className="result-card">
              <h3>{notification.type}</h3>
              <div className="result-item">
                <span className="result-label">Recipient:</span>
                <span className="result-value">{notification.recipient}</span>
              </div>
              <div className="result-item">
                <span className="result-label">Status:</span>
                <span className="result-value" style={{ color: '#4caf50' }}>
                  ✓ {notification.status}
                </span>
              </div>
              {notification.messageId && (
                <div className="result-item">
                  <span className="result-label">Message ID:</span>
                  <span className="result-value">{notification.messageId}</span>
                </div>
              )}
              {notification.trackingId && (
                <div className="result-item">
                  <span className="result-label">Tracking ID:</span>
                  <span className="result-value">{notification.trackingId}</span>
                </div>
              )}
              <div className="result-item">
                <span className="result-label">Sent/Scheduled:</span>
                <span className="result-value">
                  {new Date(notification.sentAt || notification.scheduledFor).toLocaleString()}
                </span>
              </div>
            </div>
          ))}

          <div style={{ 
            padding: '30px', 
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            borderRadius: '10px',
            color: 'white',
            textAlign: 'center',
            margin: '30px 0'
          }}>
            <h2>🎉 Policy Issuance Journey Completed!</h2>
            <p style={{ fontSize: '1.2rem', marginTop: '10px' }}>
              Policy Number: <strong>{journeyData.policyNumber}</strong>
            </p>
            <p style={{ marginTop: '10px' }}>
              All 7 steps completed successfully with appropriate approvals.
            </p>
          </div>

          <div className="button-group">
            <button onClick={handleComplete} className="primary">
              🔄 Start New Application
            </button>
          </div>
        </div>
      )}

      {loading && (
        <div className="loading">
          <div className="spinner"></div>
          <p>Sending notifications via email and SMS...</p>
        </div>
      )}
    </div>
  )
}

export default NotificationConfirmation
