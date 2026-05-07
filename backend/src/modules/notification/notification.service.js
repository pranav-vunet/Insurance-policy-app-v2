const { logPolicyStep } = require('../../services/logger.service');

class NotificationService {
  async sendNotifications(notificationData) {
    const { proposalId, policyNumber, customerEmail, customerPhone, customerName } = notificationData;
    
    logPolicyStep(
      'Step 7: Customer Notification',
      'Starting notification process',
      { 
        transactionId: proposalId,
        proposalId, 
        policyNumber,
        triggeredBy: 'SYSTEM'
      }
    );

    try {
      const notifications = [];

      // Send Email notification
      if (customerEmail) {
        logPolicyStep(
          'Step 7: Customer Notification',
          'Sending email confirmation',
          { 
            transactionId: proposalId,
            proposalId, 
            policyNumber, 
            email: customerEmail,
            customerName,
            notificationType: 'EMAIL'
          }
        );
        await this.simulateDelay(600);
        
        const emailResult = await this.sendEmail(customerEmail, policyNumber, customerName);
        notifications.push(emailResult);
        
        logPolicyStep(
          'Step 7: Customer Notification',
          'Email sent successfully',
          { 
            transactionId: proposalId,
            proposalId, 
            policyNumber, 
            messageId: emailResult.messageId,
            recipient: customerEmail,
            sentAt: emailResult.sentAt
          }
        );
      }

      // Send SMS notification
      if (customerPhone) {
        logPolicyStep(
          'Step 7: Customer Notification',
          'Sending SMS confirmation',
          { 
            transactionId: proposalId,
            proposalId, 
            policyNumber, 
            phone: customerPhone,
            notificationType: 'SMS'
          }
        );
        await this.simulateDelay(400);
        
        const smsResult = await this.sendSMS(customerPhone, policyNumber);
        notifications.push(smsResult);
        
        logPolicyStep(
          'Step 7: Customer Notification',
          'SMS sent successfully',
          { 
            transactionId: proposalId,
            proposalId, 
            policyNumber, 
            messageId: smsResult.messageId,
            recipient: customerPhone,
            sentAt: smsResult.sentAt
          }
        );
      }

      // Policy document delivery
      logPolicyStep(
        'Step 7: Customer Notification',
        'Preparing policy document for delivery',
        { 
          transactionId: proposalId,
          proposalId, 
          policyNumber,
          deliveryMethod: 'EMAIL_ATTACHMENT',
          recipient: customerEmail
        }
      );
      await this.simulateDelay(300);

      const deliveryResult = await this.scheduleDocumentDelivery(policyNumber, customerEmail);
      notifications.push(deliveryResult);

      logPolicyStep(
        'Step 7: Customer Notification',
        'All notifications sent successfully',
        { 
          transactionId: proposalId,
          proposalId, 
          policyNumber,
          customerName,
          notificationCount: notifications.length,
          notifications: notifications.map(n => ({ type: n.type, status: n.status, messageId: n.messageId }))
        },
        'info'
      );

      return {
        success: true,
        data: {
          proposalId,
          policyNumber,
          notifications,
          completedAt: new Date().toISOString()
        },
        message: 'Notifications sent successfully'
      };
    } catch (error) {
      logPolicyStep(
        'Step 7: Customer Notification',
        'Error sending notifications',
        { 
          transactionId: proposalId,
          proposalId, 
          policyNumber, 
          error: error.message,
          stack: error.stack
        },
        'error'
      );
      throw error;
    }
  }

  async sendEmail(email, policyNumber, customerName) {
    // Simulate email sending
    await this.simulateDelay(500);
    
    return {
      type: 'EMAIL',
      recipient: email,
      subject: `Policy Issued - ${policyNumber}`,
      status: 'SENT',
      messageId: `EMAIL-${Date.now()}`,
      sentAt: new Date().toISOString()
    };
  }

  async sendSMS(phone, policyNumber) {
    // Simulate SMS sending
    await this.simulateDelay(300);
    
    return {
      type: 'SMS',
      recipient: phone,
      message: `Your policy ${policyNumber} has been issued successfully. Thank you for choosing us!`,
      status: 'DELIVERED',
      messageId: `SMS-${Date.now()}`,
      sentAt: new Date().toISOString()
    };
  }

  async scheduleDocumentDelivery(policyNumber, email) {
    // Simulate document delivery scheduling
    await this.simulateDelay(200);
    
    return {
      type: 'DOCUMENT_DELIVERY',
      recipient: email,
      deliveryMethod: 'EMAIL_ATTACHMENT',
      documentType: 'POLICY_SCHEDULE',
      status: 'SCHEDULED',
      scheduledFor: new Date(Date.now() + 300000).toISOString(), // 5 minutes from now
      trackingId: `DOC-${Date.now()}`
    };
  }

  simulateDelay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

module.exports = new NotificationService();
