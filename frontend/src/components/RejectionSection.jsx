// Common rejection handling component for all steps
import { useState } from 'react';

export function RejectionSection({ onReject, onCancel }) {
  const [rejectionReason, setRejectionReason] = useState('BUSINESS_DECLINE');
  const [rejectionDetails, setRejectionDetails] = useState('');

  const handleConfirmReject = () => {
    onReject(rejectionReason, 'Decline reason: ' + rejectionReason.replace('_', ' '));
  };

  return (
    <div className="rejection-section">
      <h4>Reject - Select Decline Reason</h4>
      
      <div className="form-group">
        <label>Decline Type *</label>
        <select 
          value={rejectionReason} 
          onChange={(e) => setRejectionReason(e.target.value)}
          className="decline-select"
        >
          <option value="BUSINESS_DECLINE">Business Decline</option>
          <option value="TECHNICAL_DECLINE">Technical Decline</option>
        </select>
        <small className="help-text">
          {rejectionReason === 'BUSINESS_DECLINE' 
            ? 'Business reasons: policy not profitable, high risk, regulatory concerns, etc.' 
            : 'Technical reasons: system errors, data anomalies, service failures, integration issues, etc.'}
        </small>
      </div>


      <div className="rejection-actions">
        <button onClick={handleConfirmReject} className="danger">
          Confirm Rejection
        </button>
        <button onClick={onCancel} className="secondary">
          Cancel
        </button>
      </div>
    </div>
  );
}

export default RejectionSection;
