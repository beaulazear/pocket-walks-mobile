import React, { useContext } from 'react';
import { View, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Calendar, Clock, Dog, User, Users, Map } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { UserContext } from '../context/UserContext';
import { colors, spacing, typography, layout, shadows } from '../styles/theme';

export const TabBar = ({ currentRoute, onNavigate }) => {
  const insets = useSafeAreaInsets();
  const { user } = useContext(UserContext);

  const allTabs = [
    { name: 'Schedule', icon: Calendar, label: 'Schedule' },
    { name: 'Pets', icon: Dog, label: 'Pets' },
    { name: 'Clients', icon: Users, label: 'Clients' },
    { name: 'Scoop', icon: Map, label: 'Scoop' },
    { name: 'Profile', icon: User, label: 'Profile' },
  ];

  // Filter tabs based on user settings - only show Scoop if user has enabled it
  const tabs = allTabs.filter(tab => {
    if (tab.name === 'Scoop') {
      return user?.is_scooper === true;
    }
    return true;
  });

  const handlePress = (tabName) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onNavigate(tabName);
  };

  return (
    <View style={[styles.container, { paddingBottom: Math.max(insets.bottom - 20, 0) }]}>
      <View style={styles.tabsRow}>
        {tabs.map((tab) => {
          const isActive = currentRoute === tab.name;
          const Icon = tab.icon;

          return (
            <TouchableOpacity
              key={tab.name}
              style={styles.tab}
              onPress={() => handlePress(tab.name)}
              activeOpacity={0.6}
              hitSlop={{ top: 15, bottom: 10, left: 5, right: 5 }}
            >
              <View pointerEvents="none" style={styles.iconContainer}>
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
              </View>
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
    paddingTop: spacing.xs,
    paddingBottom: spacing.md,
    paddingHorizontal: spacing.xs,
  },
  iconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: typography.sizes.xs,
    fontFamily: typography.families.regular,
    color: colors.textSecondary,
    marginTop: 4,
  },
  labelActive: {
    color: colors.primary,
    fontFamily: typography.families.semibold,
  },
});
