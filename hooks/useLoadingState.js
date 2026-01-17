import { useState } from 'react';

/**
 * Custom hook for managing loading states
 * @param {boolean} initialState - Initial loading state (default: false)
 * @returns {Object} { loading, startLoading, stopLoading, setLoading }
 */
export const useLoadingState = (initialState = false) => {
  const [loading, setLoading] = useState(initialState);

  const startLoading = () => setLoading(true);
  const stopLoading = () => setLoading(false);

  return {
    loading,
    startLoading,
    stopLoading,
    setLoading,
  };
};
