/**
 * LandingScreen - Entry point for unauthenticated users
 * Scoopers-inspired design with walker login
 */

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Dog, DollarSign, Calendar, TrendingUp, ChevronRight } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { colors, spacing, typography, borderRadius } from '../styles/theme';

export const LandingScreen = ({ navigation }) => {
  const handleLogin = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    navigation.navigate('Login');
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero Section */}
        <View style={styles.hero}>
          <Text style={styles.logo}>SCOOPERS</Text>
          <Text style={styles.tagline}>
            Your all-in-one dog walking business manager
          </Text>
          <Text style={styles.subtitle}>
            Track walks, manage clients, and grow your income—all in one app
          </Text>
        </View>

        {/* Features Grid */}
        <View style={styles.featuresSection}>
          <Text style={styles.sectionLabel}>BUILT FOR WALKERS</Text>
          <View style={styles.featuresGrid}>
            <View style={styles.featureCard}>
              <View style={[styles.featureIcon, { backgroundColor: `${colors.green}15` }]}>
                <Calendar size={28} color={colors.green} strokeWidth={2.5} />
              </View>
              <Text style={styles.featureTitle}>Smart Scheduling</Text>
              <Text style={styles.featureText}>
                Manage recurring walks and one-time appointments with ease
              </Text>
            </View>

            <View style={styles.featureCard}>
              <View style={[styles.featureIcon, { backgroundColor: `${colors.green}15` }]}>
                <DollarSign size={28} color={colors.green} strokeWidth={2.5} />
              </View>
              <Text style={styles.featureTitle}>Track Earnings</Text>
              <Text style={styles.featureText}>
                See your income in real-time with detailed financial insights
              </Text>
            </View>

            <View style={styles.featureCard}>
              <View style={[styles.featureIcon, { backgroundColor: `${colors.green}15` }]}>
                <Dog size={28} color={colors.green} strokeWidth={2.5} />
              </View>
              <Text style={styles.featureTitle}>Pet Profiles</Text>
              <Text style={styles.featureText}>
                Keep detailed records for every furry friend you care for
              </Text>
            </View>

            <View style={styles.featureCard}>
              <View style={[styles.featureIcon, { backgroundColor: `${colors.green}15` }]}>
                <TrendingUp size={28} color={colors.green} strokeWidth={2.5} />
              </View>
              <Text style={styles.featureTitle}>Grow Your Business</Text>
              <Text style={styles.featureText}>
                Analytics and insights to help you scale your dog walking service
              </Text>
            </View>
          </View>
        </View>

        {/* Stats Section */}
        <View style={styles.statsSection}>
          <View style={styles.statBox}>
            <Text style={styles.statValue}>10K+</Text>
            <Text style={styles.statLabel}>Walks Completed</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statValue}>500+</Text>
            <Text style={styles.statLabel}>Happy Walkers</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statValue}>$2M+</Text>
            <Text style={styles.statLabel}>Earnings Tracked</Text>
          </View>
        </View>

        {/* CTA Section */}
        <View style={styles.ctaSection}>
          <Text style={styles.ctaTitle}>Ready to get started?</Text>
          <Text style={styles.ctaText}>
            Join hundreds of professional dog walkers managing their business with Scoopers
          </Text>
          <TouchableOpacity
            style={styles.loginButton}
            onPress={handleLogin}
            activeOpacity={0.8}
          >
            <Text style={styles.loginButtonText}>Walker Login</Text>
            <ChevronRight size={20} color={colors.white} strokeWidth={3} />
          </TouchableOpacity>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            © 2026 Scoopers. Made with 💚 for dog walkers.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.pageBg,
  },
  scrollContent: {
    padding: spacing.lg,
    paddingBottom: spacing.xl * 2,
  },

  // Hero Section
  hero: {
    alignItems: 'center',
    paddingVertical: spacing.xl * 2,
    marginBottom: spacing.xl,
  },
  logo: {
    fontFamily: 'DMSans_800ExtraBold',
    fontSize: 36,
    color: colors.green,
    letterSpacing: -0.5,
    marginBottom: spacing.md,
  },
  tagline: {
    fontSize: 20,
    fontFamily: 'DMSans_700Bold',
    color: colors.dark,
    textAlign: 'center',
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  subtitle: {
    fontSize: 15,
    fontFamily: 'DMSans_400Regular',
    color: colors.gray,
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: spacing.xl,
  },

  // Features Section
  featuresSection: {
    marginBottom: spacing.xl,
  },
  sectionLabel: {
    fontFamily: 'DMSans_700Bold',
    fontSize: 11,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    color: colors.grayLight,
    marginBottom: spacing.md,
    textAlign: 'center',
  },
  featuresGrid: {
    gap: spacing.md,
  },
  featureCard: {
    backgroundColor: colors.white,
    borderRadius: 14,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  featureIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  featureTitle: {
    fontSize: 16,
    fontFamily: 'DMSans_700Bold',
    color: colors.dark,
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  featureText: {
    fontSize: 14,
    fontFamily: 'DMSans_400Regular',
    color: colors.gray,
    textAlign: 'center',
    lineHeight: 20,
  },

  // Stats Section
  statsSection: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.xl,
  },
  statBox: {
    flex: 1,
    backgroundColor: colors.greenLight,
    padding: spacing.md,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.greenBorder,
  },
  statValue: {
    fontSize: 24,
    fontFamily: 'DMSans_800ExtraBold',
    color: colors.green,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 11,
    fontFamily: 'DMSans_500Medium',
    color: colors.green,
    textAlign: 'center',
  },

  // CTA Section
  ctaSection: {
    backgroundColor: colors.white,
    borderRadius: 14,
    padding: spacing.xl,
    marginBottom: spacing.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  ctaTitle: {
    fontSize: 22,
    fontFamily: 'DMSans_700Bold',
    color: colors.dark,
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  ctaText: {
    fontSize: 14,
    fontFamily: 'DMSans_400Regular',
    color: colors.gray,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: spacing.lg,
    paddingHorizontal: spacing.md,
  },
  loginButton: {
    backgroundColor: colors.green,
    paddingVertical: 16,
    paddingHorizontal: spacing.xl,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minWidth: 200,
    justifyContent: 'center',
  },
  loginButtonText: {
    fontSize: 16,
    fontFamily: 'DMSans_700Bold',
    color: colors.white,
  },

  // Footer
  footer: {
    alignItems: 'center',
    paddingVertical: spacing.lg,
  },
  footerText: {
    fontSize: 12,
    fontFamily: 'DMSans_400Regular',
    color: colors.grayLight,
    textAlign: 'center',
  },
});
