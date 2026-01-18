import React, { createContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert } from 'react-native';
import { API_URL } from '../config';
import { safeApiCall, safeAuthApiCall } from '../utils/safeApiCall';
import { handleApiError, requiresLogout } from '../utils/handleApiError';
import logger from '../utils/logger';

export const UserContext = createContext();

export const UserProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [pets, setPets] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [earnings, setEarnings] = useState(null);

  // Load user on app startup
  useEffect(() => {
    loadUser();
  }, []);

  /**
   * Load user from AsyncStorage and validate token
   */
  const loadUser = async () => {
    try {
      const token = await AsyncStorage.getItem('jwt');

      if (!token) {
        logger.info('No token found, user not logged in');
        setLoading(false);
        return;
      }

      logger.info('Token found, validating...');

      // Validate token by fetching user data
      const userData = await safeAuthApiCall(`${API_URL}/me`, token);

      setUser({ ...userData, token });
      logger.info('User loaded successfully:', userData.id);
    } catch (error) {
      logger.error('Failed to load user:', error);

      // If token is invalid, clear it
      if (requiresLogout(error)) {
        await AsyncStorage.removeItem('jwt');
        setUser(null);
      }
    } finally {
      setLoading(false);
    }
  };

  /**
   * Log in user with username and password
   */
  const login = async (username, password) => {
    try {
      const data = await safeApiCall(`${API_URL}/login`, {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      });

      if (data.token) {
        await AsyncStorage.setItem('jwt', data.token);
        setUser({ ...data.user, token: data.token });
        logger.info('Login successful');
        return { success: true };
      }

      throw new Error('No token received from server');
    } catch (error) {
      logger.error('Login failed:', error);

      // Provide specific error message for login failures
      let errorMessage = 'An error occurred during login. Please try again.';

      if (error.status === 401) {
        errorMessage = 'Invalid username or password. Please check your credentials and try again.';
      } else if (error.data?.error) {
        errorMessage = error.data.error;
      } else if (error.message && error.message !== 'HTTP 401') {
        errorMessage = handleApiError(error);
      }

      return {
        success: false,
        error: errorMessage
      };
    }
  };

  /**
   * Sign up new user
   */
  const signup = async (username, password, name) => {
    try {
      const data = await safeApiCall(`${API_URL}/signup`, {
        method: 'POST',
        body: JSON.stringify({
          username,
          password,
          name
        }),
      });

      if (data.token) {
        await AsyncStorage.setItem('jwt', data.token);
        setUser({ ...data.user, token: data.token });
        logger.info('Signup successful');
        return { success: true };
      }

      throw new Error('No token received from server');
    } catch (error) {
      logger.error('Signup failed:', error);

      // Provide specific error messages for signup failures
      let errorMessage = 'An error occurred during signup. Please try again.';

      if (error.status === 422) {
        if (error.data?.errors) {
          // Handle validation errors from backend
          const errors = error.data.errors;
          if (Array.isArray(errors)) {
            errorMessage = errors.join(', ');
          } else if (typeof errors === 'object') {
            errorMessage = Object.values(errors).flat().join(', ');
          } else {
            errorMessage = errors;
          }
        } else if (error.data?.error) {
          errorMessage = error.data.error;
        }
      } else if (error.data?.error) {
        errorMessage = error.data.error;
      } else {
        errorMessage = handleApiError(error);
      }

      return {
        success: false,
        error: errorMessage
      };
    }
  };

  /**
   * Log out user
   */
  const logout = async () => {
    try {
      // Optional: Call logout endpoint on backend
      if (user?.token) {
        await safeAuthApiCall(`${API_URL}/logout`, user.token, {
          method: 'POST',
        }).catch(() => {
          // Ignore logout endpoint errors
          logger.warn('Logout endpoint failed, continuing with local logout');
        });
      }
    } catch (error) {
      logger.error('Logout error:', error);
    } finally {
      // Always clear local data
      await AsyncStorage.removeItem('jwt');
      setUser(null);
      logger.info('User logged out');
    }
  };

  /**
   * Update user data
   */
  const updateUser = async (updates) => {
    if (!user?.token) {
      return { success: false, error: 'Not authenticated' };
    }

    try {
      const data = await safeAuthApiCall(
        `${API_URL}/users/${user.id}`,
        user.token,
        {
          method: 'PATCH',
          body: JSON.stringify(updates),
        }
      );

      setUser({ ...data, token: user.token });
      logger.info('User updated successfully');
      return { success: true, data };
    } catch (error) {
      logger.error('Update user failed:', error);

      if (requiresLogout(error)) {
        await logout();
      }

      return {
        success: false,
        error: handleApiError(error)
      };
    }
  };

  /**
   * Refresh user data from server
   */
  const refreshUser = async () => {
    if (!user?.token) return;

    try {
      const userData = await safeAuthApiCall(`${API_URL}/me`, user.token);
      setUser({ ...userData, token: user.token });
      logger.info('User refreshed successfully');
    } catch (error) {
      logger.error('Failed to refresh user:', error);

      if (requiresLogout(error)) {
        await logout();
      }
    }
  };

  /**
   * Fetch all pets for the current user
   */
  const fetchPets = async () => {
    if (!user?.token) {
      return { success: false, error: 'Not authenticated' };
    }

    try {
      const data = await safeAuthApiCall(`${API_URL}/pets`, user.token);
      setPets(data);
      logger.info('Pets fetched successfully:', data.length);
      return { success: true, data };
    } catch (error) {
      logger.error('Failed to fetch pets:', error);

      if (requiresLogout(error)) {
        await logout();
      }

      return {
        success: false,
        error: handleApiError(error)
      };
    }
  };

  /**
   * Fetch appointments for a specific date or date range
   */
  const fetchAppointments = async (params = {}) => {
    if (!user?.token) {
      return { success: false, error: 'Not authenticated' };
    }

    try {
      const queryParams = new URLSearchParams(params).toString();
      const url = `${API_URL}/appointments${queryParams ? `?${queryParams}` : ''}`;
      const data = await safeAuthApiCall(url, user.token);

      // Handle different response formats - could be array or object with appointments property
      const appointmentsArray = Array.isArray(data) ? data : (data.appointments || []);

      setAppointments(appointmentsArray);
      logger.info('Appointments fetched successfully:', appointmentsArray.length);
      return { success: true, data: appointmentsArray };
    } catch (error) {
      logger.error('Failed to fetch appointments:', error);

      if (requiresLogout(error)) {
        await logout();
      }

      return {
        success: false,
        error: handleApiError(error)
      };
    }
  };

  /**
   * Complete a walk for a specific date
   */
  const completeWalk = async (appointmentId, date) => {
    if (!user?.token) {
      return { success: false, error: 'Not authenticated' };
    }

    try {
      const data = await safeAuthApiCall(
        `${API_URL}/appointments/${appointmentId}/complete_day`,
        user.token,
        {
          method: 'POST',
          body: JSON.stringify({ date }),
        }
      );

      // Update local appointments state
      setAppointments(prev =>
        prev.map(apt =>
          apt.id === appointmentId ? { ...apt, ...data } : apt
        )
      );

      logger.info('Walk completed successfully');
      return { success: true, data };
    } catch (error) {
      logger.error('Failed to complete walk:', error);

      if (requiresLogout(error)) {
        await logout();
      }

      return {
        success: false,
        error: handleApiError(error)
      };
    }
  };

  /**
   * Cancel a walk for a specific date
   */
  const cancelWalk = async (appointmentId, date, note = '') => {
    if (!user?.token) {
      return { success: false, error: 'Not authenticated' };
    }

    try {
      const data = await safeAuthApiCall(
        `${API_URL}/cancellations`,
        user.token,
        {
          method: 'POST',
          body: JSON.stringify({
            appointment_id: appointmentId,
            date,
            note
          }),
        }
      );

      logger.info('Walk cancelled successfully');
      return { success: true, data };
    } catch (error) {
      logger.error('Failed to cancel walk:', error);

      if (requiresLogout(error)) {
        await logout();
      }

      return {
        success: false,
        error: handleApiError(error)
      };
    }
  };

  /**
   * Fetch invoices for a specific month/year
   */
  const fetchInvoices = async (params = {}) => {
    if (!user?.token) {
      return { success: false, error: 'Not authenticated' };
    }

    try {
      const queryParams = new URLSearchParams(params).toString();
      const url = `${API_URL}/invoices${queryParams ? `?${queryParams}` : ''}`;
      const data = await safeAuthApiCall(url, user.token);
      setInvoices(data);
      logger.info('Invoices fetched successfully:', data.length);
      return { success: true, data };
    } catch (error) {
      logger.error('Failed to fetch invoices:', error);

      if (requiresLogout(error)) {
        await logout();
      }

      return {
        success: false,
        error: handleApiError(error)
      };
    }
  };

  /**
   * Mark one or more invoices as paid
   * @param {number|number[]} invoiceIds - Single invoice ID or array of IDs
   */
  const markInvoicesPaid = async (invoiceIds) => {
    if (!user?.token) {
      return { success: false, error: 'Not authenticated' };
    }

    try {
      // Convert single ID to array for consistency
      const idArray = Array.isArray(invoiceIds) ? invoiceIds : [invoiceIds];

      const data = await safeAuthApiCall(
        `${API_URL}/invoices/paid`,
        user.token,
        {
          method: 'PATCH',
          body: JSON.stringify({ id_array: idArray }),
        }
      );

      // Update local invoices state
      setInvoices(prev =>
        prev.map(inv =>
          idArray.includes(inv.id) ? { ...inv, paid: true } : inv
        )
      );

      // Also update user.invoices to keep in sync
      setUser(prev => ({
        ...prev,
        invoices: prev.invoices?.map(inv =>
          idArray.includes(inv.id) ? { ...inv, paid: true } : inv
        ) || []
      }));

      logger.info('Invoice(s) marked as paid:', idArray.length);
      return { success: true, data };
    } catch (error) {
      logger.error('Failed to mark invoice(s) as paid:', error);

      if (requiresLogout(error)) {
        await logout();
      }

      return {
        success: false,
        error: handleApiError(error)
      };
    }
  };

  /**
   * Fetch earnings summary
   */
  const fetchEarnings = async (params = {}) => {
    if (!user?.token) {
      return { success: false, error: 'Not authenticated' };
    }

    try {
      const queryParams = new URLSearchParams(params).toString();
      const url = `${API_URL}/appointments/my_earnings${queryParams ? `?${queryParams}` : ''}`;
      const data = await safeAuthApiCall(url, user.token);
      setEarnings(data);
      logger.info('Earnings fetched successfully');
      return { success: true, data };
    } catch (error) {
      logger.error('Failed to fetch earnings:', error);

      if (requiresLogout(error)) {
        await logout();
      }

      return {
        success: false,
        error: handleApiError(error)
      };
    }
  };

  /**
   * Create a new appointment
   * @param {object} appointmentData - Appointment details
   * @returns {Promise<{success: boolean, data?: object, error?: string}>}
   */
  const createAppointment = async (appointmentData) => {
    if (!user?.token) {
      return { success: false, error: 'Not authenticated' };
    }

    try {
      const data = await safeAuthApiCall(
        `${API_URL}/appointments`,
        user.token,
        {
          method: 'POST',
          body: JSON.stringify(appointmentData),
        }
      );

      // Refresh user data to get updated appointments
      await refreshUser();

      logger.info('Appointment created successfully');
      return { success: true, data };
    } catch (error) {
      logger.error('Failed to create appointment:', error);

      if (requiresLogout(error)) {
        await logout();
      }

      // Extract error messages from response
      let errorMessage = handleApiError(error);
      if (error.data?.errors && Array.isArray(error.data.errors)) {
        errorMessage = error.data.errors.join(', ');
      }

      return {
        success: false,
        error: errorMessage
      };
    }
  };

  /**
   * Update an existing appointment
   * @param {number} appointmentId - ID of the appointment to update
   * @param {object} updates - Fields to update
   * @returns {Promise<{success: boolean, data?: object, error?: string}>}
   */
  const updateAppointment = async (appointmentId, updates) => {
    if (!user?.token) {
      return { success: false, error: 'Not authenticated' };
    }

    try {
      const data = await safeAuthApiCall(
        `${API_URL}/appointments/${appointmentId}`,
        user.token,
        {
          method: 'PATCH',
          body: JSON.stringify({ appointment: updates }),
        }
      );

      // Refresh user data to get updated appointments
      await refreshUser();

      logger.info('Appointment updated successfully');
      return { success: true, data };
    } catch (error) {
      logger.error('Failed to update appointment:', error);

      if (requiresLogout(error)) {
        await logout();
      }

      // Extract error messages from response
      let errorMessage = handleApiError(error);
      if (error.data?.errors && Array.isArray(error.data.errors)) {
        errorMessage = error.data.errors.join(', ');
      }

      return {
        success: false,
        error: errorMessage
      };
    }
  };

  /**
   * Delete an appointment
   * @param {number} appointmentId - ID of the appointment to delete
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  const deleteAppointment = async (appointmentId) => {
    if (!user?.token) {
      return { success: false, error: 'Not authenticated' };
    }

    try {
      await safeAuthApiCall(
        `${API_URL}/appointments/${appointmentId}`,
        user.token,
        {
          method: 'DELETE',
        }
      );

      // Refresh user data to get updated appointments
      await refreshUser();

      logger.info('Appointment deleted successfully');
      return { success: true };
    } catch (error) {
      logger.error('Failed to delete appointment:', error);

      if (requiresLogout(error)) {
        await logout();
      }

      return {
        success: false,
        error: handleApiError(error)
      };
    }
  };

  /**
   * Create a new pet sit
   * @param {object} petSitData - Pet sit details (pet_id, start_date, end_date, daily_rate, etc.)
   * @returns {Promise<{success: boolean, data?: object, error?: string}>}
   */
  const createPetSit = async (petSitData) => {
    if (!user?.token) {
      return { success: false, error: 'Not authenticated' };
    }

    try {
      const data = await safeAuthApiCall(
        `${API_URL}/pet_sits`,
        user.token,
        {
          method: 'POST',
          body: JSON.stringify(petSitData),
        }
      );

      // Refresh user data to get updated pet sits
      await refreshUser();

      logger.info('Pet sit created successfully');
      return { success: true, data };
    } catch (error) {
      logger.error('Failed to create pet sit:', error);

      if (requiresLogout(error)) {
        await logout();
      }

      // Extract error messages from response
      let errorMessage = handleApiError(error);
      if (error.data?.errors && Array.isArray(error.data.errors)) {
        errorMessage = error.data.errors.join(', ');
      }

      return {
        success: false,
        error: errorMessage
      };
    }
  };

  /**
   * Update an existing pet sit
   * @param {number} petSitId - ID of the pet sit to update
   * @param {object} updates - Fields to update
   * @returns {Promise<{success: boolean, data?: object, error?: string}>}
   */
  const updatePetSit = async (petSitId, updates) => {
    if (!user?.token) {
      return { success: false, error: 'Not authenticated' };
    }

    try {
      const data = await safeAuthApiCall(
        `${API_URL}/pet_sits/${petSitId}`,
        user.token,
        {
          method: 'PATCH',
          body: JSON.stringify({ pet_sit: updates }),
        }
      );

      // Refresh user data to get updated pet sits
      await refreshUser();

      logger.info('Pet sit updated successfully');
      return { success: true, data };
    } catch (error) {
      logger.error('Failed to update pet sit:', error);

      if (requiresLogout(error)) {
        await logout();
      }

      // Extract error messages from response
      let errorMessage = handleApiError(error);
      if (error.data?.errors && Array.isArray(error.data.errors)) {
        errorMessage = error.data.errors.join(', ');
      }

      return {
        success: false,
        error: errorMessage
      };
    }
  };

  /**
   * Delete a pet sit
   * @param {number} petSitId - ID of the pet sit to delete
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  const deletePetSit = async (petSitId) => {
    if (!user?.token) {
      return { success: false, error: 'Not authenticated' };
    }

    try {
      await safeAuthApiCall(
        `${API_URL}/pet_sits/${petSitId}`,
        user.token,
        {
          method: 'DELETE',
        }
      );

      // Refresh user data to get updated pet sits
      await refreshUser();

      logger.info('Pet sit deleted successfully');
      return { success: true };
    } catch (error) {
      logger.error('Failed to delete pet sit:', error);

      if (requiresLogout(error)) {
        await logout();
      }

      return {
        success: false,
        error: handleApiError(error)
      };
    }
  };

  /**
   * Complete a specific day of a pet sit
   * @param {number} petSitId - ID of the pet sit
   * @param {string} date - Date to complete (YYYY-MM-DD)
   * @returns {Promise<{success: boolean, data?: object, error?: string}>}
   */
  const completePetSitDay = async (petSitId, date) => {
    if (!user?.token) {
      return { success: false, error: 'Not authenticated' };
    }

    try {
      const data = await safeAuthApiCall(
        `${API_URL}/pet_sits/${petSitId}/complete_day`,
        user.token,
        {
          method: 'POST',
          body: JSON.stringify({ date }),
        }
      );

      // Refresh user data to get updated pet sits and invoices
      await refreshUser();

      logger.info('Pet sit day completed successfully');
      return { success: true, data };
    } catch (error) {
      logger.error('Failed to complete pet sit day:', error);

      if (requiresLogout(error)) {
        await logout();
      }

      return {
        success: false,
        error: handleApiError(error)
      };
    }
  };

  const value = {
    user,
    loading,
    pets,
    appointments,
    invoices,
    earnings,
    login,
    signup,
    logout,
    updateUser,
    refreshUser,
    fetchPets,
    fetchAppointments,
    createAppointment,
    updateAppointment,
    deleteAppointment,
    completeWalk,
    cancelWalk,
    fetchInvoices,
    markInvoicesPaid,
    fetchEarnings,
    createPetSit,
    updatePetSit,
    deletePetSit,
    completePetSitDay,
  };

  return (
    <UserContext.Provider value={value}>
      {children}
    </UserContext.Provider>
  );
};
