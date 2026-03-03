import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Circle, ChevronRight } from 'lucide-react-native';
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

  // Get client name if available
  const getClientName = () => {
    if (!pet.client) return null;
    return pet.client.full_name || `${pet.client.first_name} ${pet.client.last_name}`;
  };

  const clientName = getClientName();

  return (
    <TouchableOpacity
      style={[styles.card, !isActive && styles.inactiveCard]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <Circle
        size={10}
        fill={isActive ? theme.colors.success : theme.colors.textSecondary}
        color={isActive ? theme.colors.success : theme.colors.textSecondary}
        style={styles.statusDot}
      />

      <View style={styles.info}>
        <Text style={[styles.name, !isActive && styles.inactiveName]} numberOfLines={1}>
          {pet.name}
        </Text>

        <View style={styles.details}>
          <Text style={styles.detailText} numberOfLines={1}>
            {calculateAge(pet.birthdate)}
          </Text>
          {pet.sex && (
            <>
              <Text style={styles.separator}>•</Text>
              <Text style={styles.detailText}>
                {pet.sex === 'male' ? 'M' : 'F'}
              </Text>
            </>
          )}
          {clientName && (
            <>
              <Text style={styles.separator}>•</Text>
              <Text style={styles.clientText} numberOfLines={1}>
                {clientName}
              </Text>
            </>
          )}
        </View>
      </View>

      <ChevronRight size={22} color={theme.colors.textSecondary} />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    paddingVertical: 18,
    paddingHorizontal: theme.spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    gap: theme.spacing.md,
    minHeight: 70,
  },
  inactiveCard: {
    opacity: 0.6,
  },
  statusDot: {
    flexShrink: 0,
  },
  info: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    minWidth: 0, // Allow flex to shrink
  },
  name: {
    fontSize: 18,
    fontFamily: 'DMSans_600SemiBold',
    color: theme.colors.text,
    flexShrink: 0,
  },
  inactiveName: {
    color: theme.colors.textSecondary,
  },
  details: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    minWidth: 0, // Allow flex to shrink
  },
  detailText: {
    fontSize: 14,
    fontFamily: 'DMSans_400Regular',
    color: theme.colors.textSecondary,
    flexShrink: 1,
  },
  separator: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    marginHorizontal: 6,
  },
  clientText: {
    fontSize: 14,
    fontFamily: 'DMSans_500Medium',
    color: theme.colors.primary,
    flexShrink: 1,
  },
});
