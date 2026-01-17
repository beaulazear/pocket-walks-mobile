import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Dog, Circle } from 'lucide-react-native';
import { theme } from '../styles/theme';

export const PetCard = ({ pet, onPress }) => {
  // Calculate age from birthdate
  const calculateAge = (birthdate) => {
    if (!birthdate) return 'Age unknown';

    const birth = new Date(birthdate);
    const today = new Date();
    const years = today.getFullYear() - birth.getFullYear();
    const months = today.getMonth() - birth.getMonth();

    if (years === 0) {
      return months === 1 ? '1 month old' : `${months} months old`;
    } else if (years === 1) {
      return '1 year old';
    } else {
      return `${years} years old`;
    }
  };

  const isActive = pet.active !== false; // Default to true if not specified

  return (
    <TouchableOpacity
      style={[styles.card, !isActive && styles.inactiveCard]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.iconContainer}>
        <Dog size={32} color={isActive ? theme.colors.primary : theme.colors.textSecondary} />
      </View>

      <View style={styles.info}>
        <View style={styles.header}>
          <Text style={[styles.name, !isActive && styles.inactiveName]}>
            {pet.name}
          </Text>
          <Circle
            size={8}
            fill={isActive ? theme.colors.success : theme.colors.textSecondary}
            color={isActive ? theme.colors.success : theme.colors.textSecondary}
          />
        </View>

        <View style={styles.details}>
          <Text style={styles.detailText}>
            {calculateAge(pet.birthdate)}
          </Text>
          {pet.sex && (
            <>
              <Text style={styles.separator}>•</Text>
              <Text style={styles.detailText}>
                {pet.sex === 'male' ? 'Male' : 'Female'}
              </Text>
            </>
          )}
        </View>

        {!isActive && (
          <Text style={styles.inactiveLabel}>Inactive</Text>
        )}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm,
    ...theme.shadows.sm,
  },
  inactiveCard: {
    opacity: 0.6,
  },
  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: theme.borderRadius.md,
    backgroundColor: theme.colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: theme.spacing.md,
  },
  info: {
    flex: 1,
    justifyContent: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.xs,
  },
  name: {
    fontSize: 16,
    fontFamily: 'Montserrat-SemiBold',
    color: theme.colors.text,
    marginRight: theme.spacing.sm,
  },
  inactiveName: {
    color: theme.colors.textSecondary,
  },
  details: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailText: {
    fontSize: 14,
    fontFamily: 'Montserrat-Regular',
    color: theme.colors.textSecondary,
  },
  separator: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    marginHorizontal: theme.spacing.xs,
  },
  inactiveLabel: {
    fontSize: 12,
    fontFamily: 'Montserrat-Medium',
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.xs,
  },
});
