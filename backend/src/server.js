// Try to load dotenv if available
try {
  require('dotenv').config();
} catch (err) {
  console.log('Running without dotenv - using default configuration');
}

const app = require('./app');
const { logger } = require('./services/logger.service');

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  logger.info(`Insurance App Backend running on port ${PORT}`, {
    service: 'Server',
    environment: process.env.NODE_ENV
  });
});
