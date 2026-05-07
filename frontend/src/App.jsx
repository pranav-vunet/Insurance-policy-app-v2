import { useState } from 'react'
import ProposalForm from './components/ProposalForm'
import KYCVerification from './components/KYCVerification'
import RiskAssessment from './components/RiskAssessment'
import PremiumCalculation from './components/PremiumCalculation'
import PaymentAuthorization from './components/PaymentAuthorization'
import PolicyIssuance from './components/PolicyIssuance'
import NotificationConfirmation from './components/NotificationConfirmation'

const STEPS = [
  { id: 1, name: 'Proposal', component: ProposalForm },
  { id: 2, name: 'KYC', component: KYCVerification },
  { id: 3, name: 'Risk', component: RiskAssessment },
  { id: 4, name: 'Premium', component: PremiumCalculation },
  { id: 5, name: 'Payment', component: PaymentAuthorization },
  { id: 6, name: 'Policy', component: PolicyIssuance },
  { id: 7, name: 'Notification', component: NotificationConfirmation }
]

function App() {
  const [currentStep, setCurrentStep] = useState(1)
  const [journeyData, setJourneyData] = useState({})
  const [logs, setLogs] = useState([])
  const [journeyKey, setJourneyKey] = useState(0)

  const addLog = (message, type = 'info') => {
    const timestamp = new Date().toLocaleTimeString()
    setLogs(prev => [...prev, { message, type, timestamp }])
  }

  const handleStepComplete = (stepData) => {
    setJourneyData(prev => ({ ...prev, ...stepData }))
    addLog(`Step ${currentStep} completed: ${STEPS[currentStep - 1].name}`, 'success')
    
    if (currentStep < STEPS.length) {
      setCurrentStep(prev => prev + 1)
    }
  }

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(prev => prev - 1)
    }
  }

  const handleReset = () => {
    setJourneyKey(prev => prev + 1)
    setCurrentStep(1)
    setJourneyData({})
    setLogs([{ 
      message: 'Journey reset to Step 1 - New Application started', 
      type: 'warning', 
      timestamp: new Date().toLocaleTimeString() 
    }])
  }

  const CurrentStepComponent = STEPS[currentStep - 1].component
  const progressPercentage = ((currentStep - 1) / (STEPS.length - 1)) * 100

  return (
    <div className="app">
      <header className="header">
        <h1>Insurance Application</h1>
        <p>Policy Issuance Journey - Complete all 7 steps</p>
      </header>

      <div className="progress-tracker">
        <h3>Progress Tracker</h3>
        <div className="progress-steps">
          <div className="progress-line">
            <div 
              className="progress-line-fill" 
              style={{ width: `${progressPercentage}%` }}
            />
          </div>
          {STEPS.map((step) => (
            <div key={step.id} className="progress-step">
              <div 
                className={`step-circle ${
                  step.id < currentStep ? 'completed' : 
                  step.id === currentStep ? 'active' : ''
                }`}
              >
                {step.id < currentStep ? '✓' : step.id}
              </div>
              <span 
                className={`step-label ${step.id === currentStep ? 'active' : ''}`}
              >
                {step.name}
              </span>
            </div>
          ))}
        </div>
      </div>

      <main className="main-content">
        <div className="step-component">
          <CurrentStepComponent
            key={`${currentStep}-${journeyKey}`}
            onComplete={handleStepComplete}
            onBack={handleBack}
            onReset={handleReset}
            journeyData={journeyData}
            addLog={addLog}
            canGoBack={currentStep > 1}
            isLastStep={currentStep === STEPS.length}
          />
        </div>

        <div className="logs-section">
          <h3>Journey Logs</h3>
          {logs.length === 0 ? (
            <p style={{ color: '#999' }}>No logs yet. Start the journey to see logs...</p>
          ) : (
            logs.map((log, index) => (
              <div key={index} className={`log-entry ${log.type}`}>
                <strong>[{log.timestamp}]</strong> {log.message}
              </div>
            ))
          )}
        </div>
      </main>
    </div>
  )
}

export default App
