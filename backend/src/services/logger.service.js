const winston = require('winston');
const path = require('path');
const fs = require('fs');
const { AsyncLocalStorage } = require('async_hooks');

const requestContext = new AsyncLocalStorage();

// Create logs directory structure for each step
const logsBaseDir = 'logs';
const stepFolders = [
  'step1-proposal',
  'step2-kyc',
  'step3-risk-assessment',
  'step4-premium-calculation',
  'step5-payment',
  'step6-policy-issuance',
  'step7-notification'
];

// Ensure all log directories exist
stepFolders.forEach(folder => {
  const folderPath = path.join(logsBaseDir, folder);
  if (!fs.existsSync(folderPath)) {
    fs.mkdirSync(folderPath, { recursive: true });
  }
});

// Define log format
const logFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss.SSS' }),
  winston.format.errors({ stack: true }),
  winston.format.printf(({ timestamp, level, message, service, step, ...meta }) => {
    const context = requestContext.getStore();
    const transactionId = context ? context.transactionId : null;
    const apiEndpoint = context ? context.apiEndpoint : null;

    // Inject fields to match generate_logs.py
    const baseFields = {
      agent_name: "filebeat",
      agent_type: "log-agent",
      agent_version: "1.0",
      host_name: `node-${Math.floor(Math.random() * 5) + 1}`,
      host_ip: `10.0.0.${Math.floor(Math.random() * 10) + 1}`,
      log_file_path: "/logs/combined.log",
      topic_name: "insurance-log-output",
      givenhost: "kafka-broker",
      log_group: "insurance"
    };

    const finalMeta = {
      ...baseFields,
      ...meta,
      transactionId: transactionId || meta.transactionId,
      proposalId: transactionId || meta.proposalId || meta.transactionId,
      api_endpoint: apiEndpoint || meta.api_endpoint
    };

    // Remove internal winston fields from JSON output if they exist
    delete finalMeta.timestamp;
    delete finalMeta.level;
    delete finalMeta.message;
    delete finalMeta.service;
    delete finalMeta.step;

    let log = `[${timestamp}] [${level.toUpperCase()}]`;
    if (service) log += ` [${service}]`;
    if (step) log += ` [Step: ${step}]`;
    log += ` Processing request ${JSON.stringify(finalMeta)}`;

    return log;
  })
);

// Create logger instance with combined logs
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: logFormat,
  transports: [
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        logFormat
      )
    }),
    new winston.transports.File({
      filename: path.join(logsBaseDir, 'error.log'),
      level: 'error'
    }),
    new winston.transports.File({
      filename: path.join(logsBaseDir, 'combined.log')
    })
  ]
});

// Step-specific loggers
const stepLoggers = {
  'step1': winston.createLogger({
    level: 'info',
    format: logFormat,
    transports: [
      new winston.transports.File({
        filename: path.join(logsBaseDir, 'step1-proposal', 'proposal.log')
      }),
      new winston.transports.File({
        filename: path.join(logsBaseDir, 'step1-proposal', 'proposal-errors.log'),
        level: 'error'
      })
    ]
  }),
  'step2': winston.createLogger({
    level: 'info',
    format: logFormat,
    transports: [
      new winston.transports.File({
        filename: path.join(logsBaseDir, 'step2-kyc', 'kyc.log')
      }),
      new winston.transports.File({
        filename: path.join(logsBaseDir, 'step2-kyc', 'kyc-errors.log'),
        level: 'error'
      })
    ]
  }),
  'step3': winston.createLogger({
    level: 'info',
    format: logFormat,
    transports: [
      new winston.transports.File({
        filename: path.join(logsBaseDir, 'step3-risk-assessment', 'risk.log')
      }),
      new winston.transports.File({
        filename: path.join(logsBaseDir, 'step3-risk-assessment', 'risk-errors.log'),
        level: 'error'
      })
    ]
  }),
  'step4': winston.createLogger({
    level: 'info',
    format: logFormat,
    transports: [
      new winston.transports.File({
        filename: path.join(logsBaseDir, 'step4-premium-calculation', 'premium.log')
      }),
      new winston.transports.File({
        filename: path.join(logsBaseDir, 'step4-premium-calculation', 'premium-errors.log'),
        level: 'error'
      })
    ]
  }),
  'step5': winston.createLogger({
    level: 'info',
    format: logFormat,
    transports: [
      new winston.transports.File({
        filename: path.join(logsBaseDir, 'step5-payment', 'payment.log')
      }),
      new winston.transports.File({
        filename: path.join(logsBaseDir, 'step5-payment', 'payment-errors.log'),
        level: 'error'
      })
    ]
  }),
  'step6': winston.createLogger({
    level: 'info',
    format: logFormat,
    transports: [
      new winston.transports.File({
        filename: path.join(logsBaseDir, 'step6-policy-issuance', 'policy.log')
      }),
      new winston.transports.File({
        filename: path.join(logsBaseDir, 'step6-policy-issuance', 'policy-errors.log'),
        level: 'error'
      })
    ]
  }),
  'step7': winston.createLogger({
    level: 'info',
    format: logFormat,
    transports: [
      new winston.transports.File({
        filename: path.join(logsBaseDir, 'step7-notification', 'notification.log')
      }),
      new winston.transports.File({
        filename: path.join(logsBaseDir, 'step7-notification', 'notification-errors.log'),
        level: 'error'
      })
    ]
  })
};

// Helper function for logging policy journey steps with step-specific files
const logPolicyStep = (step, action, data, level = 'info') => {
  const logEntry = {
    level,
    message: action,
    step,
    service: 'Policy-Issuance',
    ...data
  };

  // Log to combined log
  logger.log(logEntry);

  // Log to step-specific log
  const stepNumber = step.split(':')[0].trim().toLowerCase().replace(' ', '');
  if (stepLoggers[stepNumber]) {
    stepLoggers[stepNumber].log(logEntry);
  }
};

module.exports = { logger, logPolicyStep, stepLoggers, requestContext };
