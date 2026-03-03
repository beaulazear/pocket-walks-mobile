/**
 * ScoopHomeScreen - Block Scooping Dashboard
 * Shows assigned blocks, earnings, and daily schedule
 */

import React, { useContext, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { UserContext } from '../../context/UserContext';
import { ScoopContext } from '../../context/ScoopContext';
import { LoadingIndicator } from '../../components/LoadingIndicator';
import { BlockCard } from '../../components/scoop/BlockCard';
import { StatBox } from '../../components/scoop/StatBox';
import { colors, typography, layout } from '../../styles/theme';

export function ScoopHomeScreen({ navigation }) {
  const { user } = useContext(UserContext);
  const { assignedBlocks, scoopEarnings, loading, refreshing, refreshScoopData } = useContext(ScoopContext);

  useEffect(() => {
    refreshScoopData();
  }, []);

  if (loading && !refreshing) {
    return <LoadingIndicator message="Loading your assignments..." />;
  }

  // Mock data fallback when backend doesn't exist yet
  const mockBlocks = assignedBlocks.length === 0 ? [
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
  ] : assignedBlocks;

  const mockEarnings = scoopEarnings || {
    today: 0,
    week: 42,
    total: 387,
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refreshScoopData}
            tintColor={colors.green}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Header with Logo and Today's Earnings */}
        <View style={styles.header}>
          <Text style={styles.logo}>SCOOPERS</Text>
          <View style={styles.earningsChip}>
            <Text style={styles.earningsAmount}>${mockEarnings.today}</Text>
            <Text style={styles.earningsLabel}>today</Text>
          </View>
        </View>

        {/* Welcome Message */}
        <View style={styles.welcomeSection}>
          <Text style={styles.welcomeText}>
            Good morning, {user?.name || 'Walker'} 👋
          </Text>
          <Text style={styles.subtitle}>
            {mockBlocks.length} block{mockBlocks.length !== 1 ? 's' : ''} to sweep today
          </Text>
        </View>

        {/* Assigned Blocks */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>YOUR BLOCKS</Text>
          {mockBlocks.map((block) => (
            <BlockCard
              key={block.id}
              block={block}
              onStartSweep={() => navigation.navigate('SweepFlow', { blockId: block.id, block })}
            />
          ))}
        </View>

        {/* Earnings Stats */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>EARNINGS</Text>
          <View style={styles.statsRow}>
            <StatBox label="Today" value={`$${mockEarnings.today}`} />
            <StatBox label="This week" value={`$${mockEarnings.week}`} />
            <StatBox label="All time" value={`$${mockEarnings.total}`} />
          </View>
        </View>

        {/* Quick Tips */}
        <View style={styles.section}>
          <View style={styles.tipCard}>
            <Text style={styles.tipEmoji}>💡</Text>
            <View style={styles.tipContent}>
              <Text style={styles.tipTitle}>Tip: Take great photos</Text>
              <Text style={styles.tipText}>
                Clear before/after photos help subscribers see the value and earn better ratings.
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.pageBg,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: layout.screenPadding,
    paddingBottom: 100,
  },

  // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  logo: {
    ...typography.styles.logo,
    color: colors.green,
  },
  earningsChip: {
    backgroundColor: colors.greenLight,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  earningsAmount: {
    fontSize: 18,
    fontFamily: typography.families.extrabold,
    color: colors.green,
  },
  earningsLabel: {
    fontSize: 12,
    fontFamily: typography.families.medium,
    color: colors.green,
  },

  // Welcome Section
  welcomeSection: {
    marginBottom: 24,
  },
  welcomeText: {
    fontSize: 20,
    fontFamily: typography.families.bold,
    color: colors.dark,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    fontFamily: typography.families.regular,
    color: colors.gray,
  },

  // Sections
  section: {
    marginBottom: 24,
  },
  sectionLabel: {
    ...typography.styles.sectionLabel,
    color: colors.grayLight,
    marginBottom: 12,
  },

  // Stats
  statsRow: {
    flexDirection: 'row',
    gap: 8,
  },

  // Tip Card
  tipCard: {
    backgroundColor: colors.white,
    borderRadius: 14,
    padding: 16,
    flexDirection: 'row',
    gap: 12,
    borderWidth: 1,
    borderColor: '#F0F0F0',
  },
  tipEmoji: {
    fontSize: 24,
  },
  tipContent: {
    flex: 1,
  },
  tipTitle: {
    fontSize: 14,
    fontFamily: typography.families.bold,
    color: colors.dark,
    marginBottom: 4,
  },
  tipText: {
    fontSize: 13,
    fontFamily: typography.families.regular,
    color: colors.gray,
    lineHeight: 18,
  },
});
