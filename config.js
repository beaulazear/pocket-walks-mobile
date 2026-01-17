import { API_URL as ENV_API_URL, APP_ENV as APP_ENV_VALUE } from '@env';

// API Configuration
export const API_URL = ENV_API_URL || 'http://localhost:3000';

// Environment Detection
export const IS_PRODUCTION = APP_ENV_VALUE === 'production';
export const IS_DEVELOPMENT = APP_ENV_VALUE === 'development';

// API Timeouts (in milliseconds)
export const DEFAULT_TIMEOUT = 10000; // 10 seconds
export const LONG_TIMEOUT = 30000; // 30 seconds

// App Configuration
export const APP_NAME = 'WalkPocket';
export const APP_SCHEME = 'walkpocket';

// Feature Flags (toggle features on/off)
export const FEATURES = {
  PUSH_NOTIFICATIONS: true,
  ANALYTICS: true,
  DEBUG_MODE: IS_DEVELOPMENT,
};

// Log configuration based on environment
export const LOG_LEVEL = IS_PRODUCTION ? 'error' : 'debug';
