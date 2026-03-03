/**
 * PickupCounter - v5 Component
 * Large tap counter for recording pickup count during sweeps
 */

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { colors, typography } from '../../styles/theme';

export function PickupCounter({ count, onIncrement, onDecrement }) {
  return (
    <View style={styles.container}>
      {/* Emoji Display */}
      <Text style={styles.emoji}>💩</Text>

      {/* Count Display */}
      <View style={styles.counterSection}>
        <Text style={styles.count}>{count}</Text>
        <Text style={styles.label}>pickups</Text>
      </View>

      {/* Control Buttons */}
      <View style={styles.controls}>
        <TouchableOpacity
          style={[styles.button, styles.decrementButton]}
          onPress={onDecrement}
          disabled={count === 0}
          activeOpacity={0.7}
        >
          <Text style={[styles.buttonText, count === 0 && styles.buttonTextDisabled]}>−</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.incrementButton]}
          onPress={onIncrement}
          activeOpacity={0.7}
        >
          <Text style={styles.buttonTextIncrement}>+</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  emoji: {
    fontSize: 64,
    marginBottom: 16,
  },
  counterSection: {
    alignItems: 'center',
    marginBottom: 24,
  },
  count: {
    fontSize: 56,
    fontFamily: typography.families.extrabold,
    color: colors.green,
    lineHeight: 56,
  },
  label: {
    fontSize: 14,
    fontFamily: typography.families.medium,
    color: colors.gray,
    marginTop: 4,
  },
  controls: {
    flexDirection: 'row',
    gap: 12,
  },
  button: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  decrementButton: {
    backgroundColor: colors.grayBg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  incrementButton: {
    backgroundColor: colors.green,
  },
  buttonText: {
    fontSize: 32,
    fontFamily: typography.families.bold,
    color: colors.dark,
  },
  buttonTextDisabled: {
    color: colors.grayLight,
  },
  buttonTextIncrement: {
    fontSize: 32,
    fontFamily: typography.families.bold,
    color: colors.white,
  },
});
