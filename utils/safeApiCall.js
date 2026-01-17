import { DEFAULT_TIMEOUT } from '../config';
import logger from './logger';

/**
 * Safe API call wrapper with timeout and error handling
 * @param {string} url - API endpoint URL
 * @param {Object} options - Fetch options (method, headers, body, etc.)
 * @param {number} timeout - Timeout in milliseconds (default: 10000)
 * @returns {Promise<Object>} Response data
 * @throws {Error} Normalized error object with status and message
 */
export const safeApiCall = async (url, options = {}, timeout = DEFAULT_TIMEOUT) => {
  const requestId = logger.generateRequestId();

  logger.debug(`${requestId} - API Call:`, {
    url,
    method: options.method || 'GET',
  });

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await Promise.race([
      fetch(url, {
        ...options,
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
      }),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Request timeout')), timeout)
      ),
    ]);

    clearTimeout(timeoutId);

    logger.debug(`${requestId} - Response status:`, response.status);

    // Handle non-JSON responses
    const contentType = response.headers.get('content-type');
    const isJson = contentType && contentType.includes('application/json');

    let data;
    if (isJson) {
      data = await response.json();
    } else {
      data = await response.text();
    }

    if (!response.ok) {
      const error = new Error(data?.message || `HTTP ${response.status}`);
      error.status = response.status;
      error.data = data;
      error.requestId = requestId;
      throw error;
    }

    logger.debug(`${requestId} - Success`);
    return data;
  } catch (error) {
    clearTimeout(timeoutId);

    // Handle abort errors
    if (error.name === 'AbortError') {
      const timeoutError = new Error('Request timeout');
      timeoutError.status = 408;
      timeoutError.requestId = requestId;
      throw timeoutError;
    }

    // Network errors
    if (error.message === 'Network request failed' || error.message === 'Failed to fetch') {
      const networkError = new Error('Network request failed');
      networkError.status = 0;
      networkError.requestId = requestId;
      throw networkError;
    }

    // Pass through existing error with request ID
    error.requestId = requestId;
    throw error;
  }
};

/**
 * Safe API call with authentication token
 * @param {string} url - API endpoint URL
 * @param {string} token - JWT token
 * @param {Object} options - Fetch options
 * @param {number} timeout - Timeout in milliseconds
 * @returns {Promise<Object>} Response data
 */
export const safeAuthApiCall = async (url, token, options = {}, timeout = DEFAULT_TIMEOUT) => {
  return safeApiCall(
    url,
    {
      ...options,
      headers: {
        Authorization: `Bearer ${token}`,
        ...options.headers,
      },
    },
    timeout
  );
};

/**
 * Safe API call with automatic retry logic
 * @param {string} url - API endpoint URL
 * @param {Object} options - Fetch options
 * @param {number} retries - Number of retry attempts (default: 3)
 * @param {number} backoff - Initial backoff delay in ms (default: 1000)
 * @returns {Promise<Object>} Response data
 */
export const safeApiCallWithRetry = async (
  url,
  options = {},
  retries = 3,
  backoff = 1000
) => {
  let lastError;

  for (let i = 0; i < retries; i++) {
    try {
      return await safeApiCall(url, options);
    } catch (error) {
      lastError = error;

      // Don't retry on client errors (4xx) except 429 (rate limit)
      if (error.status >= 400 && error.status < 500 && error.status !== 429) {
        throw error;
      }

      // Don't retry on last attempt
      if (i === retries - 1) {
        throw error;
      }

      // Exponential backoff
      const delay = backoff * Math.pow(2, i);
      logger.warn(`Retry ${i + 1}/${retries} after ${delay}ms for ${url}`);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }

  throw lastError;
};

/**
 * Helper for GET requests
 */
export const get = (url, options = {}) => {
  return safeApiCall(url, { ...options, method: 'GET' });
};

/**
 * Helper for POST requests
 */
export const post = (url, body, options = {}) => {
  return safeApiCall(url, {
    ...options,
    method: 'POST',
    body: JSON.stringify(body),
  });
};

/**
 * Helper for PUT requests
 */
export const put = (url, body, options = {}) => {
  return safeApiCall(url, {
    ...options,
    method: 'PUT',
    body: JSON.stringify(body),
  });
};

/**
 * Helper for PATCH requests
 */
export const patch = (url, body, options = {}) => {
  return safeApiCall(url, {
    ...options,
    method: 'PATCH',
    body: JSON.stringify(body),
  });
};

/**
 * Helper for DELETE requests
 */
export const del = (url, options = {}) => {
  return safeApiCall(url, { ...options, method: 'DELETE' });
};
