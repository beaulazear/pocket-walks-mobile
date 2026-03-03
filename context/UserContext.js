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
  const signup = async (username, email, password, passwordConfirmation, name) => {
    try {
      const data = await safeApiCall(`${API_URL}/users`, {
        method: 'POST',
        body: JSON.stringify({
          username,
          email_address: email,
          password,
          password_confirmation: passwordConfirmation,
          name,
          uses_pocket_walks: true,
          registered_from_app: 'pocket_walks'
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
   * Create a new pet
   * @param {object} petData - Pet details (name, birthdate, sex, etc.)
   * @returns {Promise<{success: boolean, data?: object, error?: string}>}
   */
  const createPet = async (petData) => {
    if (!user?.token) {
      return { success: false, error: 'Not authenticated' };
    }

    try {
      const response = await fetch(`${API_URL}/pets`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user.token}`
        },
        body: JSON.stringify({ pet: petData })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.errors?.join(', ') || 'Failed to create pet');
      }

      const newPet = await response.json();

      // Update user pets array
      setUser(prevUser => ({
        ...prevUser,
        pets: [...(prevUser.pets || []), newPet]
      }));

      // Update pets state
      setPets(prevPets => [...prevPets, newPet]);

      logger.info('Pet created successfully:', newPet.id);
      return { success: true, data: newPet };
    } catch (error) {
      logger.error('Failed to create pet:', error);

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
   * Update an existing pet
   * @param {number} petId - ID of the pet to update
   * @param {object} updates - Fields to update
   * @returns {Promise<{success: boolean, data?: object, error?: string}>}
   */
  const updatePet = async (petId, updates) => {
    if (!user?.token) {
      return { success: false, error: 'Not authenticated' };
    }

    try {
      const response = await fetch(`${API_URL}/pets/${petId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user.token}`
        },
        body: JSON.stringify(updates)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.errors?.join(', ') || 'Failed to update pet');
      }

      const updatedPet = await response.json();

      // Update user pets array
      setUser(prevUser => ({
        ...prevUser,
        pets: (prevUser.pets || []).map(pet =>
          pet.id === petId ? updatedPet : pet
        )
      }));

      // Update pets state
      setPets(prevPets =>
        prevPets.map(pet => pet.id === petId ? updatedPet : pet)
      );

      logger.info('Pet updated successfully:', petId);
      return { success: true, data: updatedPet };
    } catch (error) {
      logger.error('Failed to update pet:', error);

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
   * Complete a walk for a specific date by creating an invoice
   * @param {number} appointmentId - ID of the appointment
   * @param {string} date - Date string (YYYY-MM-DD)
   * @param {number} offset - Additional charge or discount (can be negative)
   * @param {number} duration - Actual walk duration (30, 45, or 60 minutes)
   */
  const completeWalk = async (appointmentId, date, offset = 0, duration = null) => {
    if (!user?.token) {
      return { success: false, error: 'Not authenticated' };
    }

    try {
      // Find the appointment to get details
      const appointment = user.appointments?.find(apt => apt.id === appointmentId);

      if (!appointment) {
        return { success: false, error: 'Appointment not found' };
      }

      // Use provided duration or fall back to appointment duration
      const actualDuration = duration || appointment.duration;

      // Calculate base compensation based on duration
      let compensation = 0;
      if (actualDuration === 30) {
        compensation = user.thirty || 0;
      } else if (actualDuration === 45) {
        compensation = user.fortyfive || 0;
      } else if (actualDuration === 60) {
        compensation = user.sixty || 0;
      }

      // Add upcharge based on walk type
      const walkType = appointment.walk_type || (appointment.solo ? 'solo' : 'group');
      if (walkType === 'solo') {
        compensation += user.solo_rate || 0;
      } else if (walkType === 'training') {
        compensation += user.training_rate || 0;
      } else if (walkType === 'sibling') {
        compensation += user.sibling_rate || 0;
      }

      // Add offset (additional charges or discounts)
      compensation += offset;

      // Create invoice data
      const invoiceData = {
        pet_id: appointment.pet_id,
        appointment_id: appointmentId,
        date_completed: new Date().toISOString(),  // Current timestamp (matches web app)
        paid: false,
        compensation,
        title: `${actualDuration} min ${walkType} walk`
      };

      // Create the invoice (this marks the walk as complete)
      console.log('=== Creating invoice with data:', JSON.stringify(invoiceData, null, 2));
      const data = await safeAuthApiCall(
        `${API_URL}/invoices`,
        user.token,
        {
          method: 'POST',
          body: JSON.stringify({ invoice: invoiceData }),
        }
      );

      console.log('=== Invoice created successfully');
      console.log('=== Response invoice ID:', data?.id);
      console.log('=== Response appointment_id:', data?.appointment_id);
      console.log('=== Response date_completed:', data?.date_completed);
      console.log('=== Response compensation:', data?.compensation);

      // Refresh user data to get updated invoices and appointments
      await refreshUser();

      logger.info('Walk completed successfully - invoice created');
      return { success: true, data };
    } catch (error) {
      console.error('=== Failed to complete walk:', error);
      console.error('=== Error status:', error.status);
      console.error('=== Error data:', error.data);
      logger.error('Failed to complete walk:', error);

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
   * Cancel a walk for a specific date by creating a cancelled invoice
   * Same as web app - creates invoice with cancelled: true and optional cancellation fee
   */
  const cancelWalk = async (appointmentId, date, cancellationFee = 0) => {
    if (!user?.token) {
      return { success: false, error: 'Not authenticated' };
    }

    try {
      // Find the appointment to get details
      const appointment = user.appointments?.find(apt => apt.id === appointmentId);

      if (!appointment) {
        return { success: false, error: 'Appointment not found' };
      }

      // Get walk type for the title
      const walkType = appointment.walk_type || (appointment.solo ? 'solo' : 'group');

      // Create cancelled invoice data (matches web app logic)
      const invoiceData = {
        pet_id: appointment.pet_id,
        appointment_id: appointmentId,
        date_completed: new Date().toISOString(),  // Current timestamp (matches web app)
        paid: false,
        compensation: parseFloat(cancellationFee) || 0,
        title: `Canceled ${appointment.duration} min ${walkType} walk`,
        cancelled: true
      };

      console.log('=== Creating cancelled invoice with data:', JSON.stringify(invoiceData, null, 2));

      // Create the cancelled invoice
      const data = await safeAuthApiCall(
        `${API_URL}/invoices`,
        user.token,
        {
          method: 'POST',
          body: JSON.stringify({ invoice: invoiceData }),
        }
      );

      console.log('=== Cancelled invoice created:', data?.id);

      // Refresh user data to get updated invoices and appointments
      await refreshUser();

      logger.info('Walk cancelled successfully - cancelled invoice created');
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

      console.log('=== Marking invoices as paid:', idArray);

      const updatedInvoices = await safeAuthApiCall(
        `${API_URL}/invoices/paid`,
        user.token,
        {
          method: 'PATCH',
          body: JSON.stringify({ id_array: idArray }),
        }
      );

      console.log('=== Received updated invoices from API:', updatedInvoices.length);

      // Update local invoices state using API response
      setInvoices(prev =>
        prev.map(inv =>
          updatedInvoices.find(ui => ui.id === inv.id) || inv
        )
      );

      // Also update user.invoices using API response
      setUser(prev => ({
        ...prev,
        invoices: prev.invoices?.map(inv =>
          updatedInvoices.find(ui => ui.id === inv.id) || inv
        ) || []
      }));

      logger.info('Invoice(s) marked as paid successfully:', idArray.length);
      return { success: true, data: updatedInvoices };
    } catch (error) {
      console.error('=== Failed to mark invoice(s) as paid:', error);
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
   * Create a new invoice manually
   * @param {object} invoiceData - Invoice details (appointment_id, pet_id, title, compensation, date_completed, paid)
   * @returns {Promise<{success: boolean, data?: object, error?: string}>}
   */
  const createInvoice = async (invoiceData) => {
    if (!user?.token) {
      return { success: false, error: 'Not authenticated' };
    }

    try {
      console.log('=== Creating invoice:', invoiceData);

      const data = await safeAuthApiCall(
        `${API_URL}/invoices`,
        user.token,
        {
          method: 'POST',
          body: JSON.stringify({ invoice: invoiceData }),
        }
      );

      console.log('=== Invoice created successfully:', data.id);

      // Refresh user data to get updated invoices
      await refreshUser();

      logger.info('Invoice created successfully');
      return { success: true, data };
    } catch (error) {
      console.error('=== Failed to create invoice:', error);
      logger.error('Failed to create invoice:', error);

      if (requiresLogout(error)) {
        await logout();
      }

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
   * Delete an invoice
   * @param {number} invoiceId - ID of the invoice to delete
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  const deleteInvoice = async (invoiceId) => {
    if (!user?.token) {
      return { success: false, error: 'Not authenticated' };
    }

    try {
      console.log('=== Deleting invoice:', invoiceId);

      await safeAuthApiCall(
        `${API_URL}/invoices/${invoiceId}`,
        user.token,
        {
          method: 'DELETE',
        }
      );

      console.log('=== Invoice deleted successfully');

      // Refresh user data to get updated invoices
      await refreshUser();

      logger.info('Invoice deleted successfully');
      return { success: true };
    } catch (error) {
      console.error('=== Failed to delete invoice:', error);
      logger.error('Failed to delete invoice:', error);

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
      console.log('=== Creating appointment with data:', appointmentData);

      // Rails API expects pet_id at top level AND nested under "appointment" key
      const payload = {
        pet_id: appointmentData.pet_id,  // Top level for controller lookup
        appointment: appointmentData      // Nested for strong params
      };

      console.log('=== Sending payload:', payload);

      const data = await safeAuthApiCall(
        `${API_URL}/appointments`,
        user.token,
        {
          method: 'POST',
          body: JSON.stringify(payload),
        }
      );

      console.log('=== Appointment created successfully:', data);

      // Refresh user data to get updated appointments
      await refreshUser();

      logger.info('Appointment created successfully');
      return { success: true, data };
    } catch (error) {
      console.error('=== Failed to create appointment:', error);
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

  /**
   * Fetch all clients managed by this walker
   */
  const fetchClients = async () => {
    if (!user?.token) {
      return { success: false, error: 'Not authenticated' };
    }

    try {
      const data = await safeAuthApiCall(`${API_URL}/walker/clients`, user.token);
      logger.info('Clients fetched successfully:', data.length);
      return { success: true, data };
    } catch (error) {
      logger.error('Failed to fetch clients:', error);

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
   * Get a specific client by ID
   */
  const getClient = async (clientId) => {
    if (!user?.token) {
      return { success: false, error: 'Not authenticated' };
    }

    try {
      const data = await safeAuthApiCall(`${API_URL}/walker/clients/${clientId}`, user.token);
      logger.info('Client fetched successfully:', clientId);
      return { success: true, data };
    } catch (error) {
      logger.error('Failed to fetch client:', error);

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
   * Create a new client
   */
  const createClient = async (clientData) => {
    if (!user?.token) {
      return { success: false, error: 'Not authenticated' };
    }

    try {
      const data = await safeAuthApiCall(
        `${API_URL}/walker/clients`,
        user.token,
        {
          method: 'POST',
          body: JSON.stringify({ client: clientData }),
        }
      );

      logger.info('Client created successfully:', data.client.id);
      return { success: true, data };
    } catch (error) {
      logger.error('Failed to create client:', error);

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
   * Update a client's information
   */
  const updateClient = async (clientId, updates) => {
    if (!user?.token) {
      return { success: false, error: 'Not authenticated' };
    }

    try {
      const data = await safeAuthApiCall(
        `${API_URL}/walker/clients/${clientId}`,
        user.token,
        {
          method: 'PATCH',
          body: JSON.stringify({ client: updates }),
        }
      );

      logger.info('Client updated successfully:', clientId);
      return { success: true, data };
    } catch (error) {
      logger.error('Failed to update client:', error);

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
   * Delete a client (sets client_id to null on pets)
   */
  const deleteClient = async (clientId) => {
    if (!user?.token) {
      return { success: false, error: 'Not authenticated' };
    }

    try {
      const data = await safeAuthApiCall(
        `${API_URL}/walker/clients/${clientId}`,
        user.token,
        {
          method: 'DELETE',
        }
      );

      // Refresh user data to update pets with null client_id
      await refreshUser();

      logger.info('Client deleted successfully:', clientId);
      return { success: true, data };
    } catch (error) {
      logger.error('Failed to delete client:', error);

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
   * Update appointment in local state without API call
   * Used when the API call is made elsewhere (e.g., CancellationModal)
   * @param {object} updatedAppointment - The updated appointment object
   */
  const updateAppointmentInState = (updatedAppointment) => {
    if (!user) return;

    setUser(prevUser => {
      const updatedAppointments = prevUser.appointments.map(apt =>
        apt.id === updatedAppointment.id ? updatedAppointment : apt
      );

      return {
        ...prevUser,
        appointments: updatedAppointments
      };
    });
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
    createPet,
    updatePet,
    fetchAppointments,
    createAppointment,
    updateAppointment,
    updateAppointmentInState,
    deleteAppointment,
    completeWalk,
    cancelWalk,
    fetchInvoices,
    markInvoicesPaid,
    createInvoice,
    deleteInvoice,
    fetchEarnings,
    createPetSit,
    updatePetSit,
    deletePetSit,
    completePetSitDay,
    // Client management methods
    fetchClients,
    getClient,
    createClient,
    updateClient,
    deleteClient,
  };

  return (
    <UserContext.Provider value={value}>
      {children}
    </UserContext.Provider>
  );
};
