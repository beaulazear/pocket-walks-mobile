/**
 * BlockCard - v5 Component
 * Shows an assigned block with address, next sweep time, and action button
 */

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { colors, typography, borderRadius } from '../../styles/theme';

export function BlockCard({ block, onStartSweep }) {
  const { address, next_sweep_time, status, subscriber_count } = block || {};

  // Format next sweep time
  const formatNextSweep = (time) => {
    if (!time) return 'Not scheduled';
    // Simple formatting - can enhance later with date-fns
    return time;
  };

  return (
    <View style={styles.card}>
      {/* Block Info */}
      <View style={styles.infoSection}>
        <View style={styles.header}>
          <View>
            <Text style={styles.address}>{address || 'Loading...'}</Text>
            <View style={styles.metaRow}>
              <Text style={styles.metaText}>
                🏠 {subscriber_count || 0} subscriber{subscriber_count !== 1 ? 's' : ''}
              </Text>
              <Text style={styles.dot}>•</Text>
              <Text style={styles.metaText}>
                📅 {formatNextSweep(next_sweep_time)}
              </Text>
            </View>
          </View>
          {status === 'ready' && (
            <View style={styles.readyBadge}>
              <Text style={styles.readyText}>Ready</Text>
            </View>
          )}
        </View>
      </View>

      {/* Action Button */}
      <TouchableOpacity
        style={styles.startButton}
        onPress={onStartSweep}
        activeOpacity={0.7}
      >
        <Text style={styles.startButtonText}>Start Sweep</Text>
        <Text style={styles.arrow}>→</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: 14,
    marginBottom: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#F0F0F0',
  },
  infoSection: {
    padding: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  address: {
    fontSize: 15,
    fontFamily: typography.families.bold,
    color: colors.dark,
    marginBottom: 6,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    fontSize: 12,
    fontFamily: typography.families.regular,
    color: colors.gray,
  },
  dot: {
    fontSize: 12,
    color: colors.grayLight,
  },
  readyBadge: {
    backgroundColor: colors.greenLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  readyText: {
    fontSize: 11,
    fontFamily: typography.families.bold,
    color: colors.green,
  },
  startButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.green,
    paddingVertical: 14,
    gap: 8,
  },
  startButtonText: {
    fontSize: 15,
    fontFamily: typography.families.bold,
    color: colors.white,
  },
  arrow: {
    fontSize: 18,
    color: colors.white,
  },
});
