/**
 * ScoopContext - Manages block scooping state
 * Handles assigned blocks, sweeps, and scoop earnings
 */

import React, { createContext, useState, useContext, useEffect } from 'react';
import { API_URL } from '../config';
import { UserContext } from './UserContext';
import logger from '../utils/logger';

export const ScoopContext = createContext();

export const ScoopProvider = ({ children }) => {
  const { user } = useContext(UserContext);

  const [assignedBlocks, setAssignedBlocks] = useState([]);
  const [scoopEarnings, setScoopEarnings] = useState(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Load assigned blocks when user logs in
  useEffect(() => {
    if (user?.token) {
      loadAssignedBlocks();
      loadScoopEarnings();
    } else {
      setAssignedBlocks([]);
      setScoopEarnings(null);
    }
  }, [user?.id]);

  /**
   * Load walker's assigned blocks
   */
  const loadAssignedBlocks = async () => {
    if (!user?.token) return;

    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/api/v5/sweeps/assigned`, {
        headers: {
          'Authorization': `Bearer ${user.token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        setAssignedBlocks(data.assigned_blocks || []);
        logger.info('Assigned blocks loaded:', data.assigned_blocks?.length || 0);
      } else if (response.status === 404) {
        // Endpoint doesn't exist yet - use mock data
        logger.info('Assigned blocks endpoint not available yet (expected in MVP)');
        setAssignedBlocks([
          {
            id: 1,
            address: '4th St between 5th & 6th Ave',
            next_sweep_time: 'Today 9:00 AM',
            status: 'ready',
            subscriber_count: 12,
          },
          {
            id: 2,
            address: '5th St between 5th & 6th Ave',
            next_sweep_time: 'Tomorrow 9:00 AM',
            status: 'scheduled',
            subscriber_count: 8,
          },
        ]);
      }
    } catch (error) {
      logger.error('Failed to load assigned blocks:', error);
      // Use mock data on error
      setAssignedBlocks([
        {
          id: 1,
          address: '4th St between 5th & 6th Ave',
          next_sweep_time: 'Today 9:00 AM',
          status: 'ready',
          subscriber_count: 12,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Load scoop earnings data
   */
  const loadScoopEarnings = async () => {
    if (!user?.token) return;

    try {
      const response = await fetch(`${API_URL}/api/v5/sweeps/earnings`, {
        headers: {
          'Authorization': `Bearer ${user.token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        setScoopEarnings(data.earnings || null);
        logger.info('Scoop earnings loaded');
      } else if (response.status === 404) {
        // Endpoint doesn't exist yet - use mock data
        logger.info('Scoop earnings endpoint not available yet (expected in MVP)');
        setScoopEarnings({
          today: 0,
          week: 42,
          total: 387,
        });
      }
    } catch (error) {
      logger.error('Failed to load scoop earnings:', error);
      // Use mock data on error
      setScoopEarnings({
        today: 0,
        week: 42,
        total: 387,
      });
    }
  };

  /**
   * Refresh assigned blocks and earnings (pull-to-refresh)
   */
  const refreshScoopData = async () => {
    setRefreshing(true);
    await Promise.all([loadAssignedBlocks(), loadScoopEarnings()]);
    setRefreshing(false);
  };

  /**
   * Create a sweep record (assessment or regular)
   */
  const createSweep = async (blockId, sweepType, pickupCount, latitude, longitude, notes = '') => {
    if (!user?.token) {
      return { success: false, error: 'Not authenticated' };
    }

    try {
      const response = await fetch(`${API_URL}/api/v5/sweeps`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${user.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          block_id: blockId,
          sweep_type: sweepType,
          pickup_count: pickupCount,
          latitude,
          longitude,
          notes,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        logger.info('Sweep created:', data.sweep?.id);

        // Refresh assigned blocks
        await loadAssignedBlocks();

        return { success: true, sweep: data.sweep };
      } else {
        const error = await response.text();
        logger.error('Failed to create sweep:', error);
        return {
          success: false,
          error: 'Failed to create sweep. Please try again.',
        };
      }
    } catch (error) {
      logger.error('Failed to create sweep:', error);
      return {
        success: false,
        error: error.message || 'Network error. Please try again.',
      };
    }
  };

  const value = {
    assignedBlocks,
    scoopEarnings,
    loading,
    refreshing,
    loadAssignedBlocks,
    loadScoopEarnings,
    refreshScoopData,
    createSweep,
  };

  return (
    <ScoopContext.Provider value={value}>
      {children}
    </ScoopContext.Provider>
  );
};
