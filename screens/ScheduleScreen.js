import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CommonActions } from '@react-navigation/native';
import { ChevronRight } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { TodaysWalksScreen } from './TodaysWalksScreen';
import { DashboardScreen } from './DashboardScreen';
import { TabBar } from '../components/TabBar';
import { colors, spacing, typography, borderRadius } from '../styles/theme';

export const ScheduleScreen = ({ navigation }) => {
  const [activeTab, setActiveTab] = useState('today');

  const handleTabPress = (tab) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setActiveTab(tab);
  };

  const handleNavigate = (screenName) => {
    if (screenName === 'Schedule') {
      return;
    }
    navigation.dispatch(
      CommonActions.reset({
        index: 0,
        routes: [{ name: screenName }],
      })
    );
  };

  const renderHeader = () => (
    <View style={styles.screenHeader}>
      <Text style={styles.logo}>SCHEDULE</Text>
      <TouchableOpacity
        style={styles.switchButton}
        onPress={() => handleTabPress(activeTab === 'today' ? 'overview' : 'today')}
      >
        <Text style={styles.switchButtonText}>
          {activeTab === 'today' ? 'Overview' : 'Today'}
        </Text>
        <ChevronRight size={16} color={colors.primary} strokeWidth={2.5} pointerEvents="none" />
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {activeTab === 'today' ? (
        <TodaysWalksScreen navigation={navigation} hideHeader headerComponent={renderHeader()} />
      ) : (
        <DashboardScreen navigation={navigation} hideHeader headerComponent={renderHeader()} />
      )}

      <TabBar currentRoute="Schedule" onNavigate={handleNavigate} />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  screenHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  logo: {
    fontFamily: 'DMSans_800ExtraBold',
    fontSize: 24,
    color: colors.green,
    letterSpacing: -0.5,
  },
  switchButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.md,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  switchButtonText: {
    fontSize: typography.sizes.sm,
    fontFamily: typography.families.semibold,
    color: colors.primary,
  },
});
