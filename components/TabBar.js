import React from 'react';
import { View, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Calendar, Clock, Dog, User, Settings } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { colors, spacing, typography, layout, shadows } from '../styles/theme';

export const TabBar = ({ currentRoute, onNavigate }) => {
  const insets = useSafeAreaInsets();

  const tabs = [
    { name: 'Dashboard', icon: Calendar, label: 'Calendar' },
    { name: 'Today', icon: Clock, label: 'Today' },
    { name: 'Pets', icon: Dog, label: 'Pets' },
    { name: 'Profile', icon: User, label: 'Profile' },
    { name: 'Settings', icon: Settings, label: 'Settings' },
  ];

  const handlePress = (tabName) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onNavigate(tabName);
  };

  return (
    <View style={[styles.container, { paddingBottom: insets.bottom }]}>
      <View style={styles.tabsRow}>
        {tabs.map((tab) => {
          const isActive = currentRoute === tab.name;
          const Icon = tab.icon;

          return (
            <TouchableOpacity
              key={tab.name}
              style={styles.tab}
              onPress={() => handlePress(tab.name)}
            >
              <Icon
                size={24}
                color={isActive ? colors.primary : colors.textSecondary}
                strokeWidth={isActive ? 2.5 : 2}
              />
              <Text
                style={[
                  styles.label,
                  isActive && styles.labelActive,
                ]}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    ...shadows.md,
  },
  tabsRow: {
    flexDirection: 'row',
    height: layout.tabBarHeight,
  },
  tab: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  label: {
    fontSize: typography.sizes.xs,
    fontFamily: typography.families.regular,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  labelActive: {
    color: colors.primary,
    fontFamily: typography.families.semibold,
  },
});
