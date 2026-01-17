import logger from './logger';

/**
 * Converts API errors into user-friendly messages
 * @param {Error|Object} error - The error object from API call
 * @returns {string} User-friendly error message
 */
export const handleApiError = (error) => {
  logger.error('API Error:', error);

  // Network errors
  if (error.message === 'Network request failed' || error.message === 'Failed to fetch') {
    return 'Unable to connect to the server. Please check your internet connection and try again.';
  }

  // Timeout errors
  if (error.message === 'Request timeout') {
    return 'The request took too long to complete. Please try again.';
  }

  // Rate limiting
  if (error.status === 429) {
    return 'Too many requests. Please wait a moment and try again.';
  }

  // Authentication errors
  if (error.status === 401) {
    return 'Your session has expired. Please log in again.';
  }

  if (error.status === 403) {
    return 'You do not have permission to perform this action.';
  }

  // Not found
  if (error.status === 404) {
    return 'The requested resource was not found.';
  }

  // Validation errors
  if (error.status === 422) {
    // If backend sends specific error messages
    if (error.data?.error) {
      return error.data.error;
    }
    if (error.data?.errors) {
      // Handle multiple validation errors
      const errorMessages = Object.values(error.data.errors).flat();
      return errorMessages.join(', ');
    }
    return 'Invalid data provided. Please check your input and try again.';
  }

  // Server errors
  if (error.status >= 500) {
    return 'A server error occurred. Our team has been notified. Please try again later.';
  }

  // Generic error with custom message
  if (error.data?.message) {
    return error.data.message;
  }

  if (error.message) {
    return error.message;
  }

  // Fallback
  return 'An unexpected error occurred. Please try again.';
};

/**
 * Checks if an error is recoverable (user can retry)
 * @param {Error|Object} error - The error object
 * @returns {boolean}
 */
export const isRecoverableError = (error) => {
  const recoverableCodes = [408, 429, 500, 502, 503, 504];
  return (
    error.message === 'Network request failed' ||
    error.message === 'Request timeout' ||
    recoverableCodes.includes(error.status)
  );
};

/**
 * Determines if error requires logout (session invalid)
 * @param {Error|Object} error - The error object
 * @returns {boolean}
 */
export const requiresLogout = (error) => {
  return error.status === 401;
};
