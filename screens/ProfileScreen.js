import React, { useContext, useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  User as UserIcon,
  Mail,
  Calendar,
  DollarSign,
  CalendarCheck,
  Award,
  Clock,
  Briefcase
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { UserContext } from '../context/UserContext';
import { TabBar } from '../components/TabBar';
import { colors, spacing, typography, borderRadius, shadows } from '../styles/theme';
import { commonStyles } from '../styles/commonStyles';

export const ProfileScreen = ({ navigation }) => {
  const { user, refreshUser } = useContext(UserContext);
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  const [monthStats, setMonthStats] = useState({
    totalWalks: 0,
    totalEarnings: 0,
    trainingHours: 0,
  });

  useEffect(() => {
    calculateMonthStats();
  }, [user?.appointments, user?.invoices, user?.training_sessions]);

  const handleNavigate = (screenName) => {
    navigation.navigate(screenName);
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshUser();
    setRefreshing(false);
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const formatCurrency = (amount) => {
    if (!amount) return '$0.00';
    return `$${amount.toFixed(2)}`;
  };

  // Calculate current month statistics
  const calculateMonthStats = () => {
    if (!user?.appointments || !user?.invoices) return;

    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    // Count completed walks this month (from invoices)
    const walksThisMonth = user.invoices.filter(invoice => {
      if (!invoice.date_completed) return false;
      const invoiceDate = new Date(invoice.date_completed);
      return invoiceDate.getMonth() === currentMonth &&
             invoiceDate.getFullYear() === currentYear;
    }).length;

    // Calculate earnings this month
    const earningsThisMonth = user.invoices
      .filter(invoice => {
        if (!invoice.date_completed) return false;
        const invoiceDate = new Date(invoice.date_completed);
        return invoiceDate.getMonth() === currentMonth &&
               invoiceDate.getFullYear() === currentYear;
      })
      .reduce((sum, invoice) => sum + (invoice.compensation || 0), 0);

    // Calculate training hours this month
    let trainingHoursThisMonth = 0;
    if (user.training_sessions) {
      trainingHoursThisMonth = user.training_sessions
        .filter(session => {
          if (!session.date) return false;
          const sessionDate = new Date(session.date);
          return sessionDate.getMonth() === currentMonth &&
                 sessionDate.getFullYear() === currentYear;
        })
        .reduce((sum, session) => sum + (session.duration_hours || 0), 0);
    }

    setMonthStats({
      totalWalks: walksThisMonth,
      totalEarnings: earningsThisMonth,
      trainingHours: trainingHoursThisMonth,
    });
  };

  return (
    <SafeAreaView style={styles.container} edges={[]}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
        <Text style={styles.headerTitle}>Profile</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
      >
        <View style={styles.profileHeader}>
          <View style={styles.avatarContainer}>
            <UserIcon size={48} color={colors.surface} strokeWidth={2} />
          </View>
          <Text style={styles.name}>{user?.name || 'User Name'}</Text>
          <Text style={styles.email}>{user?.email_address || user?.email || 'user@example.com'}</Text>
        </View>

        {/* Quick Stats */}
        <View style={commonStyles.card}>
          <Text style={styles.sectionTitle}>This Month</Text>
          <View style={styles.statsGrid}>
            <View style={styles.statItem}>
              <View style={[styles.statIconContainer, { backgroundColor: `${colors.primary}15` }]}>
                <CalendarCheck size={24} color={colors.primary} />
              </View>
              <Text style={styles.statValue}>{monthStats.totalWalks}</Text>
              <Text style={styles.statLabel}>Walks</Text>
            </View>
            <View style={styles.statItem}>
              <View style={[styles.statIconContainer, { backgroundColor: `${colors.success}15` }]}>
                <DollarSign size={24} color={colors.success} />
              </View>
              <Text style={styles.statValue}>{formatCurrency(monthStats.totalEarnings)}</Text>
              <Text style={styles.statLabel}>Earned</Text>
            </View>
            <View style={styles.statItem}>
              <View style={[styles.statIconContainer, { backgroundColor: `${colors.warning}15` }]}>
                <Award size={24} color={colors.warning} />
              </View>
              <Text style={styles.statValue}>{monthStats.trainingHours.toFixed(1)}</Text>
              <Text style={styles.statLabel}>Training Hrs</Text>
            </View>
          </View>
        </View>

        {/* Pricing Rates */}
        <View style={commonStyles.card}>
          <Text style={styles.sectionTitle}>My Rates</Text>

          {/* Walk Duration Rates */}
          <View style={styles.ratesSection}>
            <View style={styles.rateHeader}>
              <Clock size={16} color={colors.textSecondary} />
              <Text style={styles.rateHeaderText}>Walk Duration</Text>
            </View>
            <View style={styles.rateRow}>
              <Text style={styles.rateLabel}>30 minutes</Text>
              <Text style={styles.rateValue}>{formatCurrency(user?.thirty || 0)}</Text>
            </View>
            <View style={styles.rateRow}>
              <Text style={styles.rateLabel}>45 minutes</Text>
              <Text style={styles.rateValue}>{formatCurrency(user?.fortyfive || 0)}</Text>
            </View>
            <View style={styles.rateRow}>
              <Text style={styles.rateLabel}>60 minutes</Text>
              <Text style={styles.rateValue}>{formatCurrency(user?.sixty || 0)}</Text>
            </View>
          </View>

          {/* Walk Type Premiums */}
          <View style={styles.ratesSection}>
            <View style={styles.rateHeader}>
              <Briefcase size={16} color={colors.textSecondary} />
              <Text style={styles.rateHeaderText}>Walk Type Premiums</Text>
            </View>
            <View style={styles.rateRow}>
              <Text style={styles.rateLabel}>Solo walk</Text>
              <Text style={styles.rateValue}>+{formatCurrency(user?.solo_rate || 0)}</Text>
            </View>
            <View style={styles.rateRow}>
              <Text style={styles.rateLabel}>Training walk</Text>
              <Text style={styles.rateValue}>+{formatCurrency(user?.training_rate || 0)}</Text>
            </View>
            <View style={styles.rateRow}>
              <Text style={styles.rateLabel}>Sibling walk</Text>
              <Text style={styles.rateValue}>+{formatCurrency(user?.sibling_rate || 0)}</Text>
            </View>
            <View style={[styles.rateRow, { borderBottomWidth: 0 }]}>
              <Text style={styles.rateLabel}>Pet sitting (per day)</Text>
              <Text style={styles.rateValue}>{formatCurrency(user?.pet_sitting_rate || 0)}</Text>
            </View>
          </View>
        </View>

        <View style={commonStyles.card}>
          <Text style={styles.sectionTitle}>Account Information</Text>

          <View style={styles.infoRow}>
            <View style={styles.infoIcon}>
              <Mail size={20} color={colors.primary} />
            </View>
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>Email</Text>
              <Text style={styles.infoValue}>{user?.email || 'N/A'}</Text>
            </View>
          </View>

          <View style={[styles.infoRow, { borderBottomWidth: 0 }]}>
            <View style={styles.infoIcon}>
              <Calendar size={20} color={colors.primary} />
            </View>
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>Member Since</Text>
              <Text style={styles.infoValue}>
                {formatDate(user?.created_at)}
              </Text>
            </View>
          </View>
        </View>

        <View style={commonStyles.card}>
          <Text style={styles.sectionTitle}>Actions</Text>
          <TouchableOpacity
            style={[styles.actionButton, { marginBottom: spacing.sm }]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              handleNavigate('Earnings');
            }}
          >
            <DollarSign size={20} color={colors.surface} style={{ marginRight: spacing.xs }} />
            <Text style={styles.actionButtonText}>View Earnings</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              // Add edit profile navigation here
            }}
          >
            <Text style={styles.actionButtonText}>Edit Profile</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      <TabBar currentRoute="Profile" onNavigate={handleNavigate} />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    backgroundColor: colors.surface,
    paddingBottom: spacing.md,
    paddingHorizontal: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTitle: {
    fontSize: typography.sizes.xl,
    fontFamily: typography.families.bold,
    color: colors.text,
  },
  content: {
    padding: spacing.md,
  },
  profileHeader: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.xl,
    marginBottom: spacing.md,
    alignItems: 'center',
    ...shadows.sm,
  },
  avatarContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  name: {
    fontSize: typography.sizes.xl,
    fontFamily: typography.families.bold,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  email: {
    fontSize: typography.sizes.md,
    fontFamily: typography.families.regular,
    color: colors.textSecondary,
  },
  sectionTitle: {
    fontSize: typography.sizes.lg,
    fontFamily: typography.families.semibold,
    color: colors.text,
    marginBottom: spacing.md,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  infoIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  infoContent: {
    flex: 1,
  },
  infoLabel: {
    fontSize: typography.sizes.sm,
    fontFamily: typography.families.regular,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  infoValue: {
    fontSize: typography.sizes.md,
    fontFamily: typography.families.medium,
    color: colors.text,
  },
  actionButton: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
  },
  actionButtonText: {
    color: colors.surface,
    fontSize: typography.sizes.md,
    fontFamily: typography.families.semibold,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  statValue: {
    fontSize: typography.sizes.lg,
    fontFamily: typography.families.bold,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  statLabel: {
    fontSize: typography.sizes.sm,
    fontFamily: typography.families.regular,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  ratesSection: {
    marginBottom: spacing.lg,
  },
  rateHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  rateHeaderText: {
    fontSize: typography.sizes.md,
    fontFamily: typography.families.semibold,
    color: colors.textSecondary,
  },
  rateRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rateLabel: {
    fontSize: typography.sizes.md,
    fontFamily: typography.families.regular,
    color: colors.text,
  },
  rateValue: {
    fontSize: typography.sizes.md,
    fontFamily: typography.families.semibold,
    color: colors.primary,
  },
});
