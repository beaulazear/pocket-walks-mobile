import { IS_PRODUCTION, LOG_LEVEL } from '../config';

const LOG_LEVELS = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
};

const currentLevel = LOG_LEVELS[LOG_LEVEL] || LOG_LEVELS.debug;

class Logger {
  constructor() {
    this.requestCounter = 0;
  }

  generateRequestId() {
    this.requestCounter += 1;
    return `REQ-${Date.now()}-${this.requestCounter}`;
  }

  debug(...args) {
    if (currentLevel <= LOG_LEVELS.debug) {
      console.log('[DEBUG]', ...args);
    }
  }

  info(...args) {
    if (currentLevel <= LOG_LEVELS.info) {
      console.log('[INFO]', ...args);
    }
  }

  warn(...args) {
    if (currentLevel <= LOG_LEVELS.warn) {
      console.warn('[WARN]', ...args);
    }
  }

  error(...args) {
    if (currentLevel <= LOG_LEVELS.error) {
      console.error('[ERROR]', ...args);
    }
  }

  /**
   * Disable console methods in production to prevent sensitive data leakage
   */
  disableConsoleInProduction() {
    if (IS_PRODUCTION) {
      const originalError = console.error;
      console.log = () => {};
      console.info = () => {};
      console.warn = () => {};
      console.debug = () => {};
      // Keep error logging for critical issues
      console.error = originalError;
    }
  }
}

export default new Logger();
