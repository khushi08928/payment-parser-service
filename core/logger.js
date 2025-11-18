/**
 * Simplified logger implementation
 */

class AppLogger {
  info(data, key) {
    console.log(`[INFO] [${key}]`, JSON.stringify(data, null, 2));
  }
  
  warn(data, key) {
    console.warn(`[WARN] [${key}]`, JSON.stringify(data, null, 2));
  }
  
  error(data, key) {
    console.error(`[ERROR] [${key}]`, JSON.stringify(data, null, 2));
  }
  
  errorX(error, key) {
    console.error(`[ERROR-X] [${key}]`, error.stack || error.message || error);
  }
}

const appLogger = new AppLogger();

module.exports = {
  appLogger,
};