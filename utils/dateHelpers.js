/**
 * Date Helper Utilities
 *
 * IMPORTANT: Never use new Date().toISOString() for getting "today's date"!
 * It converts to UTC timezone which can shift the date by ±1 day.
 *
 * Always use these helpers for consistent LOCAL timezone handling.
 */

/**
 * Get today's date in YYYY-MM-DD format using LOCAL timezone
 *
 * @returns {string} Date string like "2026-02-22"
 *
 * @example
 * const today = getTodayLocalString();
 * // Returns "2026-02-22" even if UTC is already Feb 23
 */
export const getTodayLocalString = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * Convert a Date object to YYYY-MM-DD string in LOCAL timezone
 *
 * @param {Date} date - Date object to format
 * @returns {string} Date string like "2026-02-22"
 *
 * @example
 * const date = new Date();
 * const formatted = formatDateLocalString(date);
 */
export const formatDateLocalString = (date) => {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * Create an ISO datetime string for a given YYYY-MM-DD date
 * Sets time to midnight UTC for consistent backend storage
 *
 * @param {string} dateString - Date in YYYY-MM-DD format
 * @returns {string} ISO datetime like "2026-02-22T00:00:00.000Z"
 *
 * @example
 * const isoDate = createISODatetime("2026-02-22");
 * // Returns "2026-02-22T00:00:00.000Z"
 */
export const createISODatetime = (dateString) => {
  return `${dateString}T00:00:00.000Z`;
};

/**
 * Extract date part from ISO datetime or date string
 * Handles both "2026-02-22" and "2026-02-22T12:00:00.000Z" formats
 *
 * @param {string} dateTimeString - Date or datetime string
 * @returns {string} Date part like "2026-02-22"
 *
 * @example
 * extractDatePart("2026-02-22T12:00:00.000Z");  // "2026-02-22"
 * extractDatePart("2026-02-22");                // "2026-02-22"
 */
export const extractDatePart = (dateTimeString) => {
  if (!dateTimeString) return '';
  return dateTimeString.split('T')[0];
};
