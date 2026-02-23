import React, { useContext, useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  TextInput,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { CommonActions } from '@react-navigation/native';
import {
  User as UserIcon,
  Mail,
  Calendar,
  DollarSign,
  CalendarCheck,
  Award,
  Clock,
  Briefcase,
  Edit2,
  Check,
  X,
  LogOut,
  Users,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { UserContext } from '../context/UserContext';
import { TabBar } from '../components/TabBar';
import { colors, spacing, typography, borderRadius, shadows } from '../styles/theme';
import { commonStyles } from '../styles/commonStyles';

const API_URL = 'https://dog-walking-app.onrender.com';

export const ProfileScreen = ({ navigation }) => {
  const { user, refreshUser, logout } = useContext(UserContext);
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  const [isEditingRates, setIsEditingRates] = useState(false);
  const [isSavingRates, setIsSavingRates] = useState(false);
  const [monthStats, setMonthStats] = useState({
    totalWalks: 0,
    totalEarnings: 0,
    trainingHours: 0,
  });
  const [totalTrainingHours, setTotalTrainingHours] = useState(0);
  const [rates, setRates] = useState({
    thirty: '',
    fortyfive: '',
    sixty: '',
    solo_rate: '',
    training_rate: '',
    sibling_rate: '',
    pet_sitting_rate: '',
  });

  useEffect(() => {
    if (user) {
      setRates({
        thirty: user.thirty?.toString() || '',
        fortyfive: user.fortyfive?.toString() || '',
        sixty: user.sixty?.toString() || '',
        solo_rate: user.solo_rate?.toString() || '',
        training_rate: user.training_rate?.toString() || '',
        sibling_rate: user.sibling_rate?.toString() || '',
        pet_sitting_rate: user.pet_sitting_rate?.toString() || '',
      });
    }
  }, [user]);

  useEffect(() => {
    calculateMonthStats();
    calculateTotalTrainingHours();
  }, [user?.appointments, user?.invoices, user?.training_sessions]);

  const calculateTotalTrainingHours = () => {
    if (!user?.training_sessions) {
      setTotalTrainingHours(0);
      return;
    }

    const totalHours = user.training_sessions.reduce((sum, session) => {
      return sum + ((session.duration_minutes || 0) / 60);
    }, 0);

    setTotalTrainingHours(totalHours);
  };

  const handleNavigate = (screenName) => {
    if (screenName === 'Profile') {
      return;
    }
    navigation.dispatch(
      CommonActions.reset({
        index: 0,
        routes: [{ name: screenName }],
      })
    );
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshUser();
    setRefreshing(false);
  };

  const handleEditRates = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsEditingRates(true);
  };

  const handleCancelEditRates = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    // Reset to original user values
    setRates({
      thirty: user.thirty?.toString() || '',
      fortyfive: user.fortyfive?.toString() || '',
      sixty: user.sixty?.toString() || '',
      solo_rate: user.solo_rate?.toString() || '',
      training_rate: user.training_rate?.toString() || '',
      sibling_rate: user.sibling_rate?.toString() || '',
      pet_sitting_rate: user.pet_sitting_rate?.toString() || '',
    });
    setIsEditingRates(false);
  };

  const handleSaveRates = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsSavingRates(true);

    try {
      const token = user.token;
      const response = await fetch(`${API_URL}/change_rates`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          thirty: parseFloat(rates.thirty) || 0,
          fortyfive: parseFloat(rates.fortyfive) || 0,
          sixty: parseFloat(rates.sixty) || 0,
          solo_rate: parseFloat(rates.solo_rate) || 0,
          training_rate: parseFloat(rates.training_rate) || 0,
          sibling_rate: parseFloat(rates.sibling_rate) || 0,
          pet_sitting_rate: parseFloat(rates.pet_sitting_rate) || 0,
        }),
      });

      if (response.ok) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        Alert.alert('Success', 'Rates updated successfully!');
        await refreshUser();
        setIsEditingRates(false);
      } else {
        throw new Error('Failed to update rates');
      }
    } catch (error) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert('Error', 'Failed to update rates. Please try again.');
      console.error('Error updating rates:', error);
    } finally {
      setIsSavingRates(false);
    }
  };

  const handleRateChange = (field, value) => {
    setRates(prev => ({ ...prev, [field]: value }));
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
          if (!session.session_date) return false;
          const sessionDate = new Date(session.session_date);
          return sessionDate.getMonth() === currentMonth &&
                 sessionDate.getFullYear() === currentYear;
        })
        .reduce((sum, session) => sum + ((session.duration_minutes || 0) / 60), 0);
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

        {/* Training Progress */}
        <View style={commonStyles.card}>
          <Text style={styles.sectionTitle}>Training Progress</Text>
          <View style={styles.trainingProgressContainer}>
            <View style={styles.trainingMainStat}>
              <View style={[styles.trainingIconLarge, { backgroundColor: `${colors.warning}15` }]}>
                <Award size={40} color={colors.warning} />
              </View>
              <View style={styles.trainingMainInfo}>
                <Text style={styles.trainingTotalHours}>{totalTrainingHours.toFixed(1)}</Text>
                <Text style={styles.trainingTotalLabel}>Total Training Hours</Text>
              </View>
            </View>
            <View style={styles.trainingSubStats}>
              <View style={styles.trainingSubStat}>
                <Text style={styles.trainingSubValue}>{monthStats.trainingHours.toFixed(1)}</Text>
                <Text style={styles.trainingSubLabel}>This Month</Text>
              </View>
              <View style={styles.trainingSubStat}>
                <Text style={styles.trainingSubValue}>{user?.training_sessions?.length || 0}</Text>
                <Text style={styles.trainingSubLabel}>Total Sessions</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Pricing Rates */}
        <View style={commonStyles.card}>
          <View style={styles.sectionTitleRow}>
            <Text style={styles.sectionTitle}>My Rates</Text>
            {!isEditingRates ? (
              <TouchableOpacity
                style={styles.editButton}
                onPress={handleEditRates}
              >
                <Edit2 size={18} color={colors.primary} />
                <Text style={styles.editButtonText}>Edit</Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.editActions}>
                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={handleCancelEditRates}
                  disabled={isSavingRates}
                >
                  <X size={18} color={colors.textSecondary} />
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.saveButton}
                  onPress={handleSaveRates}
                  disabled={isSavingRates}
                >
                  {isSavingRates ? (
                    <ActivityIndicator size="small" color={colors.surface} />
                  ) : (
                    <Check size={18} color={colors.surface} />
                  )}
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* Walk Duration Rates */}
          <View style={styles.ratesSection}>
            <View style={styles.rateHeader}>
              <Clock size={16} color={colors.textSecondary} />
              <Text style={styles.rateHeaderText}>Walk Duration</Text>
            </View>
            <View style={styles.rateRow}>
              <Text style={styles.rateLabel}>30 minutes</Text>
              {isEditingRates ? (
                <View style={styles.inputContainer}>
                  <Text style={styles.currencyPrefix}>$</Text>
                  <TextInput
                    style={styles.rateInput}
                    value={rates.thirty}
                    onChangeText={(value) => handleRateChange('thirty', value)}
                    keyboardType="decimal-pad"
                    placeholder="0.00"
                  />
                </View>
              ) : (
                <Text style={styles.rateValue}>{formatCurrency(user?.thirty || 0)}</Text>
              )}
            </View>
            <View style={styles.rateRow}>
              <Text style={styles.rateLabel}>45 minutes</Text>
              {isEditingRates ? (
                <View style={styles.inputContainer}>
                  <Text style={styles.currencyPrefix}>$</Text>
                  <TextInput
                    style={styles.rateInput}
                    value={rates.fortyfive}
                    onChangeText={(value) => handleRateChange('fortyfive', value)}
                    keyboardType="decimal-pad"
                    placeholder="0.00"
                  />
                </View>
              ) : (
                <Text style={styles.rateValue}>{formatCurrency(user?.fortyfive || 0)}</Text>
              )}
            </View>
            <View style={styles.rateRow}>
              <Text style={styles.rateLabel}>60 minutes</Text>
              {isEditingRates ? (
                <View style={styles.inputContainer}>
                  <Text style={styles.currencyPrefix}>$</Text>
                  <TextInput
                    style={styles.rateInput}
                    value={rates.sixty}
                    onChangeText={(value) => handleRateChange('sixty', value)}
                    keyboardType="decimal-pad"
                    placeholder="0.00"
                  />
                </View>
              ) : (
                <Text style={styles.rateValue}>{formatCurrency(user?.sixty || 0)}</Text>
              )}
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
              {isEditingRates ? (
                <View style={styles.inputContainer}>
                  <Text style={styles.currencyPrefix}>+$</Text>
                  <TextInput
                    style={styles.rateInput}
                    value={rates.solo_rate}
                    onChangeText={(value) => handleRateChange('solo_rate', value)}
                    keyboardType="decimal-pad"
                    placeholder="0.00"
                  />
                </View>
              ) : (
                <Text style={styles.rateValue}>+{formatCurrency(user?.solo_rate || 0)}</Text>
              )}
            </View>
            <View style={styles.rateRow}>
              <Text style={styles.rateLabel}>Training walk</Text>
              {isEditingRates ? (
                <View style={styles.inputContainer}>
                  <Text style={styles.currencyPrefix}>+$</Text>
                  <TextInput
                    style={styles.rateInput}
                    value={rates.training_rate}
                    onChangeText={(value) => handleRateChange('training_rate', value)}
                    keyboardType="decimal-pad"
                    placeholder="0.00"
                  />
                </View>
              ) : (
                <Text style={styles.rateValue}>+{formatCurrency(user?.training_rate || 0)}</Text>
              )}
            </View>
            <View style={styles.rateRow}>
              <Text style={styles.rateLabel}>Sibling walk</Text>
              {isEditingRates ? (
                <View style={styles.inputContainer}>
                  <Text style={styles.currencyPrefix}>+$</Text>
                  <TextInput
                    style={styles.rateInput}
                    value={rates.sibling_rate}
                    onChangeText={(value) => handleRateChange('sibling_rate', value)}
                    keyboardType="decimal-pad"
                    placeholder="0.00"
                  />
                </View>
              ) : (
                <Text style={styles.rateValue}>+{formatCurrency(user?.sibling_rate || 0)}</Text>
              )}
            </View>
            <View style={[styles.rateRow, { borderBottomWidth: 0 }]}>
              <Text style={styles.rateLabel}>Pet sitting (per day)</Text>
              {isEditingRates ? (
                <View style={styles.inputContainer}>
                  <Text style={styles.currencyPrefix}>$</Text>
                  <TextInput
                    style={styles.rateInput}
                    value={rates.pet_sitting_rate}
                    onChangeText={(value) => handleRateChange('pet_sitting_rate', value)}
                    keyboardType="decimal-pad"
                    placeholder="0.00"
                  />
                </View>
              ) : (
                <Text style={styles.rateValue}>{formatCurrency(user?.pet_sitting_rate || 0)}</Text>
              )}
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
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              handleNavigate('Earnings');
            }}
          >
            <DollarSign size={20} color={colors.surface} style={{ marginRight: spacing.xs }} />
            <Text style={styles.actionButtonText}>View Earnings</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, { marginTop: spacing.sm }]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              handleNavigate('Clients');
            }}
          >
            <Users size={20} color={colors.surface} style={{ marginRight: spacing.xs }} />
            <Text style={styles.actionButtonText}>Manage Clients</Text>
          </TouchableOpacity>
        </View>

        {/* Scoopers Promo */}
        <View style={styles.scoopersCard}>
          <View style={styles.scoopersHeader}>
            <Text style={styles.scoopersTitle}>SCOOPERS</Text>
            <View style={styles.scoopersComingSoon}>
              <Text style={styles.scoopersComingSoonText}>COMING SOON</Text>
            </View>
          </View>
          <Text style={styles.scoopersTagline}>
            Get paid to pick up sh*t
          </Text>
          <Text style={styles.scoopersDescription}>
            Connect your WalkPocket account and earn money on every walk by cleaning up your neighborhood.
          </Text>
        </View>

        <View style={commonStyles.card}>
          <Text style={styles.sectionTitle}>Settings</Text>
          <TouchableOpacity
            style={[styles.actionButton, styles.logoutButton]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              Alert.alert(
                'Confirm Logout',
                'Are you sure you want to sign out?',
                [
                  {
                    text: 'Cancel',
                    style: 'cancel',
                  },
                  {
                    text: 'Sign Out',
                    style: 'destructive',
                    onPress: async () => {
                      await logout();
                      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                    },
                  },
                ]
              );
            }}
          >
            <LogOut size={20} color={colors.error} style={{ marginRight: spacing.xs }} />
            <Text style={[styles.actionButtonText, styles.logoutButtonText]}>Sign Out</Text>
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
  logoutButton: {
    backgroundColor: `${colors.error}15`,
    borderWidth: 1,
    borderColor: colors.error,
  },
  logoutButtonText: {
    color: colors.error,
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
  sectionTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
    backgroundColor: `${colors.primary}15`,
  },
  editButtonText: {
    fontSize: typography.sizes.sm,
    fontFamily: typography.families.semibold,
    color: colors.primary,
  },
  editActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  cancelButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  saveButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderRadius: borderRadius.sm,
    paddingHorizontal: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  currencyPrefix: {
    fontSize: typography.sizes.md,
    fontFamily: typography.families.semibold,
    color: colors.textSecondary,
    marginRight: spacing.xs,
  },
  rateInput: {
    fontSize: typography.sizes.md,
    fontFamily: typography.families.semibold,
    color: colors.text,
    paddingVertical: spacing.xs,
    minWidth: 60,
  },
  trainingProgressContainer: {
    gap: spacing.lg,
  },
  trainingMainStat: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: `${colors.warning}10`,
    padding: spacing.lg,
    borderRadius: borderRadius.lg,
    gap: spacing.md,
  },
  trainingIconLarge: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  trainingMainInfo: {
    flex: 1,
  },
  trainingTotalHours: {
    fontSize: typography.sizes.xxl,
    fontFamily: typography.families.bold,
    color: colors.warning,
    marginBottom: spacing.xs,
  },
  trainingTotalLabel: {
    fontSize: typography.sizes.md,
    fontFamily: typography.families.semibold,
    color: colors.text,
  },
  trainingSubStats: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  trainingSubStat: {
    flex: 1,
    backgroundColor: colors.background,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    alignItems: 'center',
  },
  trainingSubValue: {
    fontSize: typography.sizes.xl,
    fontFamily: typography.families.bold,
    color: colors.primary,
    marginBottom: spacing.xs,
  },
  trainingSubLabel: {
    fontSize: typography.sizes.sm,
    fontFamily: typography.families.regular,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  // Scoopers Promo Card
  scoopersCard: {
    backgroundColor: '#00D084', // Scoopers green
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
    ...shadows.lg,
  },
  scoopersHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  scoopersTitle: {
    fontSize: 32,
    fontFamily: typography.families.black,
    color: '#1A1A1A', // Scoopers dark
    letterSpacing: 0.5,
  },
  scoopersComingSoon: {
    backgroundColor: '#FF6B35', // Scoopers orange
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: borderRadius.sm,
  },
  scoopersComingSoonText: {
    fontSize: 10,
    fontFamily: typography.families.bold,
    color: '#1A1A1A',
    letterSpacing: 0.5,
  },
  scoopersTagline: {
    fontSize: typography.sizes.lg,
    fontFamily: typography.families.bold,
    color: '#1A1A1A',
    marginBottom: spacing.sm,
  },
  scoopersDescription: {
    fontSize: typography.sizes.md,
    fontFamily: typography.families.regular,
    color: '#1A1A1A',
    lineHeight: 22,
    opacity: 0.9,
  },
});
