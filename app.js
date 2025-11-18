// Register path aliases FIRST
require('./register-path');
require('dotenv').config();

const { startServer } = require('@app-core/server');

const ENDPOINT_CONFIGS = [
  { path: './endpoints/payment-instructions/' },
];

startServer(ENDPOINT_CONFIGS);