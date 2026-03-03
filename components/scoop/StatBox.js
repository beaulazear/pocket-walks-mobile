/**
 * StatBox - v5 Design
 * Individual stat card with large number
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, typography } from '../../styles/theme';

export function StatBox({ label, value, sub }) {
  return (
    <View style={styles.container}>
      <Text style={styles.value}>{value}</Text>
      <Text style={styles.label}>{label}</Text>
      {sub && <Text style={styles.subLabel}>{sub}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.white,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#F0F0F0',
  },
  value: {
    fontSize: 26,
    fontFamily: typography.families.extrabold,
    color: colors.green,
    lineHeight: 26,
  },
  label: {
    fontSize: 10,
    fontFamily: typography.families.semibold,
    color: colors.gray,
    marginTop: 4,
  },
  subLabel: {
    fontSize: 9,
    fontFamily: typography.families.regular,
    color: colors.grayLight,
    marginTop: 2,
  },
});
