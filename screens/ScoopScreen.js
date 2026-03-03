/**
 * ScoopScreen - Entry point for block scooping features
 * Coming soon preview
 */

import React, { useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CommonActions } from '@react-navigation/native';
import { Map, DollarSign, MapPin, Camera, TrendingUp } from 'lucide-react-native';
import { UserContext } from '../context/UserContext';
import { TabBar } from '../components/TabBar';
import { colors, typography, layout, spacing, borderRadius } from '../styles/theme';

export const ScoopScreen = ({ navigation }) => {
  const { user } = useContext(UserContext);

  const handleNavigate = (screenName) => {
    if (screenName === 'Scoop') {
      return;
    }
    navigation.dispatch(
      CommonActions.reset({
        index: 0,
        routes: [{ name: screenName }],
      })
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.logo}>SCOOPERS</Text>
          <View style={styles.comingSoonBadge}>
            <Text style={styles.comingSoonText}>COMING SOON</Text>
          </View>
        </View>

        {/* Hero Section */}
        <View style={styles.heroSection}>
          <Text style={styles.heroEmoji}>💩</Text>
          <Text style={styles.heroTitle}>
            Block Scooping Feature
          </Text>
          <Text style={styles.heroSubtitle}>
            Earn extra income by cleaning neighborhood blocks during your regular dog walks
          </Text>
        </View>

        {/* Preview Features */}
        <View style={styles.featuresSection}>
          <Text style={styles.sectionLabel}>WHAT'S COMING</Text>

          <View style={styles.featureCard}>
            <View style={[styles.featureIcon, { backgroundColor: `${colors.green}15` }]}>
              <MapPin size={24} color={colors.green} strokeWidth={2.5} />
            </View>
            <View style={styles.featureContent}>
              <Text style={styles.featureTitle}>Assigned Blocks</Text>
              <Text style={styles.featureText}>
                Get assigned specific neighborhood blocks to clean during your walks
              </Text>
            </View>
          </View>

          <View style={styles.featureCard}>
            <View style={[styles.featureIcon, { backgroundColor: `${colors.green}15` }]}>
              <Camera size={24} color={colors.green} strokeWidth={2.5} />
            </View>
            <View style={styles.featureContent}>
              <Text style={styles.featureTitle}>Quick Verification</Text>
              <Text style={styles.featureText}>
                Take a photo and record pickup count to verify your work
              </Text>
            </View>
          </View>

          <View style={styles.featureCard}>
            <View style={[styles.featureIcon, { backgroundColor: `${colors.green}15` }]}>
              <DollarSign size={24} color={colors.green} strokeWidth={2.5} />
            </View>
            <View style={styles.featureContent}>
              <Text style={styles.featureTitle}>Extra Earnings</Text>
              <Text style={styles.featureText}>
                Earn money on top of your regular walking income
              </Text>
            </View>
          </View>

          <View style={styles.featureCard}>
            <View style={[styles.featureIcon, { backgroundColor: `${colors.green}15` }]}>
              <TrendingUp size={24} color={colors.green} strokeWidth={2.5} />
            </View>
            <View style={styles.featureContent}>
              <Text style={styles.featureTitle}>Track Progress</Text>
              <Text style={styles.featureText}>
                See your impact with daily, weekly, and monthly stats
              </Text>
            </View>
          </View>
        </View>

        {/* Info Card */}
        <View style={styles.infoCard}>
          <Text style={styles.infoEmoji}>💡</Text>
          <View style={styles.infoContent}>
            <Text style={styles.infoTitle}>How it will work</Text>
            <Text style={styles.infoText}>
              Pick up poop on your assigned blocks during your regular dog walks. Take a photo, record count, and earn extra income. Simple!
            </Text>
          </View>
        </View>
      </ScrollView>

      <TabBar currentRoute="Scoop" onNavigate={handleNavigate} />
    </SafeAreaView>
  );
};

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
    marginBottom: spacing.xl,
  },
  logo: {
    fontFamily: typography.families.extrabold,
    fontSize: 24,
    color: colors.green,
    letterSpacing: -0.5,
  },
  comingSoonBadge: {
    backgroundColor: colors.greenLight,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.greenBorder,
  },
  comingSoonText: {
    fontSize: 10,
    fontFamily: typography.families.bold,
    color: colors.green,
    letterSpacing: 1,
  },

  // Hero Section
  heroSection: {
    alignItems: 'center',
    marginBottom: spacing.xl,
    paddingVertical: spacing.lg,
  },
  heroEmoji: {
    fontSize: 64,
    marginBottom: spacing.md,
  },
  heroTitle: {
    fontSize: 24,
    fontFamily: typography.families.bold,
    color: colors.dark,
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  heroSubtitle: {
    fontSize: 15,
    fontFamily: typography.families.regular,
    color: colors.gray,
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: spacing.lg,
  },

  // Features Section
  featuresSection: {
    marginBottom: spacing.xl,
  },
  sectionLabel: {
    fontFamily: typography.families.bold,
    fontSize: 11,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    color: colors.grayLight,
    marginBottom: spacing.md,
  },
  featureCard: {
    backgroundColor: colors.white,
    borderRadius: 14,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    gap: spacing.md,
    alignItems: 'flex-start',
  },
  featureIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureContent: {
    flex: 1,
  },
  featureTitle: {
    fontSize: 16,
    fontFamily: typography.families.bold,
    color: colors.dark,
    marginBottom: 4,
  },
  featureText: {
    fontSize: 14,
    fontFamily: typography.families.regular,
    color: colors.gray,
    lineHeight: 20,
  },

  // Info Card
  infoCard: {
    backgroundColor: colors.greenLight,
    borderRadius: 14,
    padding: spacing.md,
    flexDirection: 'row',
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.greenBorder,
  },
  infoEmoji: {
    fontSize: 24,
  },
  infoContent: {
    flex: 1,
  },
  infoTitle: {
    fontSize: 14,
    fontFamily: typography.families.bold,
    color: colors.green,
    marginBottom: 4,
  },
  infoText: {
    fontSize: 13,
    fontFamily: typography.families.regular,
    color: colors.green,
    lineHeight: 18,
  },
});
