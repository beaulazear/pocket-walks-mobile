import React, { useContext, useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  RefreshControl,
  StyleSheet,
  ActivityIndicator,
  Alert,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { CommonActions } from '@react-navigation/native';
import { Calendar, Home } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { UserContext } from '../context/UserContext';
import { WalkCard } from '../components/WalkCard';
import { EmptyState } from '../components/EmptyState';
import { TabBar } from '../components/TabBar';
import { CompletionModal } from '../components/CompletionModal';
import { theme } from '../styles/theme';
import { getTodayLocalString } from '../utils/dateHelpers';

export const TodaysWalksScreen = ({ navigation, hideHeader = false, headerComponent = null }) => {
  const { user, refreshUser, completeWalk, cancelWalk, deleteAppointment, deletePetSit, fetchEarnings, earnings } = useContext(UserContext);
  const insets = useSafeAreaInsets();
  const [walks, setWalks] = useState([]);
  const [petSits, setPetSits] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [todayEarnings, setTodayEarnings] = useState(0);
  const [completedCount, setCompletedCount] = useState(0);
  const [showCompletionModal, setShowCompletionModal] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [nextPetSit, setNextPetSit] = useState(null);

  useEffect(() => {
    filterTodaysWalks();
    filterTodaysPetSits();
    loadEarnings();
  }, [user?.appointments, user?.pet_sits]);

  // Get today's day name for logging
  const getTodayDayName = () => {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return days[new Date().getDay()];
  };

  // Check if recurring appointment occurs on specific day
  const isRecurringOnDate = (appointment, date) => {
    // Parse date in local timezone to avoid UTC offset issues
    const [year, month, day] = date.split('-');
    const dayOfWeek = new Date(year, month - 1, day).getDay(); // 0 = Sunday, 6 = Saturday
    const recurringDays = {
      0: appointment.sunday,
      1: appointment.monday,
      2: appointment.tuesday,
      3: appointment.wednesday,
      4: appointment.thursday,
      5: appointment.friday,
      6: appointment.saturday
    };
    return recurringDays[dayOfWeek];
  };

  // Filter appointments for today (same logic as web app)
  const filterTodaysWalks = () => {
    if (!user?.appointments) {
      setWalks([]);
      setTodayEarnings(0);
      return;
    }

    // Get today's date in LOCAL timezone (not UTC)
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const today = `${year}-${month}-${day}`;

    const dayOfWeek = now.getDay(); // 0 = Sunday, 6 = Saturday
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

    const todaysWalks = user.appointments.filter(appointment => {
      if (appointment.canceled) return false;

      const hasCancellation = appointment.cancellations?.some(cancellation => {
        // Date from backend is already YYYY-MM-DD format, no need to parse
        const cancelDate = cancellation.date.split('T')[0];
        return cancelDate === today;
      });
      if (hasCancellation) return false;

      if (appointment.recurring) {
        const matches = isRecurringOnDate(appointment, today);
        return matches;
      }

      // appointment_date from backend includes time, extract just the date part
      const aptDateOnly = appointment.appointment_date.split('T')[0];
      const matches = aptDateOnly === today;
      return matches;
    });

    // Sort by start time, then by end time (earlier end times first for same start times)
    todaysWalks.sort((a, b) => {
      // Extract just the time portion if it's a full datetime
      const getTimeString = (timeStr) => {
        if (!timeStr) return '00:00:00';
        // If it's a full datetime, extract just the time part
        if (timeStr.includes('T')) {
          return timeStr.split('T')[1].split('.')[0]; // Get HH:MM:SS
        }
        return timeStr;
      };

      const startTimeA = new Date(`2000-01-01T${getTimeString(a.start_time)}`);
      const startTimeB = new Date(`2000-01-01T${getTimeString(b.start_time)}`);

      // Primary sort: start time
      if (startTimeA.getTime() !== startTimeB.getTime()) {
        return startTimeA - startTimeB;
      }

      // Secondary sort: end time (when start times are the same)
      const endTimeA = new Date(`2000-01-01T${getTimeString(a.end_time)}`);
      const endTimeB = new Date(`2000-01-01T${getTimeString(b.end_time)}`);
      return endTimeA - endTimeB;
    });

    setWalks(todaysWalks);

    // Calculate earnings from invoices (not appointments!)
    // Same logic as web app - check for invoices completed today
    const totalEarnings = user.invoices
      ?.filter(invoice => {
        if (!invoice.date_completed) return false;
        const invoiceDate = invoice.date_completed.slice(0, 10);
        return invoiceDate === today && !invoice.cancelled;
      })
      ?.reduce((total, invoice) => total + (invoice.compensation || 0), 0) || 0;

    setTodayEarnings(totalEarnings);

    // Calculate completed count (completed + cancelled for today)
    const appointmentsCompletedToday = user.invoices
      ?.filter(invoice => {
        if (!invoice.date_completed) return false;
        const invoiceDate = invoice.date_completed.slice(0, 10);
        return invoiceDate === today && !invoice.cancelled;
      })
      ?.length || 0;

    const appointmentsCancelledToday = user.appointments
      .filter(appointment => {
        return appointment.cancellations?.some(cancellation => {
          const cancelDate = cancellation.date.split('T')[0];
          return cancelDate === today;
        });
      })
      .length || 0;

    setCompletedCount(appointmentsCompletedToday + appointmentsCancelledToday);
  };

  // Filter pet sits active today
  const filterTodaysPetSits = () => {
    if (!user?.pet_sits) {
      setPetSits([]);
      setNextPetSit(null);
      return;
    }

    // Get today's date in LOCAL timezone (not UTC)
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const today = `${year}-${month}-${day}`;

    const todaysPetSits = user.pet_sits.filter(petSit => {
      // Skip canceled pet sits
      if (petSit.canceled) return false;

      // Check if today falls within the pet sit date range
      const startDate = petSit.start_date;
      const endDate = petSit.end_date;

      return today >= startDate && today <= endDate;
    });

    setPetSits(todaysPetSits);

    // If no pet sits today, find the next upcoming pet sit
    if (todaysPetSits.length === 0) {
      const futurePetSits = user.pet_sits
        .filter(petSit => !petSit.canceled && petSit.start_date > today)
        .sort((a, b) => a.start_date.localeCompare(b.start_date));

      setNextPetSit(futurePetSits.length > 0 ? futurePetSits[0] : null);
    } else {
      setNextPetSit(null);
    }
  };

  const loadEarnings = async () => {
    const today = new Date();
    await fetchEarnings({
      month: today.getMonth() + 1,
      year: today.getFullYear(),
    });
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshUser(); // This reloads user data including appointments
    await loadEarnings();
    setRefreshing(false);
  };

  const handleCompleteWalk = async (appointment) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setSelectedAppointment(appointment);
    setShowCompletionModal(true);
  };

  const performCompleteWalk = async (offset, duration) => {
    const today = getTodayLocalString();
    const result = await completeWalk(selectedAppointment.id, today, offset, duration);

    if (result.success) {
      setShowCompletionModal(false);
      await handleRefresh();

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert('Success', 'Walk marked as complete!');
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert('Error', result.error || 'Failed to complete walk');
    }
  };

  const handleCancelWalk = async (appointment) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    // First alert: Confirm cancellation and ask about fee
    Alert.alert(
      'Cancel Walk',
      `Cancel walk for ${appointment.pet_name || 'pet'}?\n\nYou can optionally add a cancellation fee.`,
      [
        {
          text: 'Back',
          style: 'cancel',
        },
        {
          text: 'No Fee ($0)',
          style: 'default',
          onPress: async () => {
            await performCancellation(appointment, 0);
          },
        },
        {
          text: 'Add Fee',
          style: 'default',
          onPress: () => {
            // Second alert: Prompt for fee amount
            Alert.prompt(
              'Cancellation Fee',
              'Enter the cancellation fee amount:',
              [
                {
                  text: 'Cancel',
                  style: 'cancel',
                },
                {
                  text: 'Confirm',
                  style: 'destructive',
                  onPress: async (feeText) => {
                    const fee = parseFloat(feeText) || 0;
                    await performCancellation(appointment, fee);
                  },
                },
              ],
              'plain-text',
              '',
              'numeric'
            );
          },
        },
      ]
    );
  };

  const performCancellation = async (appointment, cancellationFee) => {
    const today = getTodayLocalString();
    const result = await cancelWalk(appointment.id, today, cancellationFee);

    if (result.success) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      const feeMsg = cancellationFee > 0 ? ` with $${cancellationFee.toFixed(2)} fee` : '';
      Alert.alert('Cancelled', `Walk has been cancelled${feeMsg}`);
      await handleRefresh();
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert('Error', result.error || 'Failed to cancel walk');
    }
  };

  const handleEditAppointment = (appointment) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    navigation.navigate('AppointmentForm', {
      appointment,
      petId: appointment.pet_id,
      mode: 'edit'
    });
  };

  const handleDeleteAppointment = async (appointment) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    Alert.alert(
      'Delete Appointment',
      `Are you sure you want to delete this appointment for ${appointment.pet?.name || 'this pet'}? This action cannot be undone.`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const result = await deleteAppointment(appointment.id);

            if (result.success) {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              Alert.alert('Deleted', 'Appointment has been deleted');
              await handleRefresh();
            } else {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
              Alert.alert('Error', result.error || 'Failed to delete appointment');
            }
          },
        },
      ]
    );
  };

  const formatCurrency = (amount) => {
    if (!amount) return '$0.00';
    return `$${amount.toFixed(2)}`;
  };

  const getTodayDate = () => {
    const today = new Date();
    return today.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    });
  };

  if (loading && walks.length === 0) {
    return (
      <SafeAreaView style={styles.container} edges={[]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={styles.loadingText}>Loading today's walks...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const handleNavigate = (screenName) => {
    if (screenName === 'Today') {
      return;
    }
    navigation.dispatch(
      CommonActions.reset({
        index: 0,
        routes: [{ name: screenName }],
      })
    );
  };

  const content = (
    <>
      <FlatList
      data={[
        ...petSits.map(sit => ({ type: 'petSit', data: sit })),
        ...walks.map(walk => ({ type: 'walk', data: walk }))
      ]}
      keyExtractor={(item, index) => `${item.type}-${item.data.id}-${index}`}
      contentContainerStyle={styles.listContainer}
      ListHeaderComponent={(
        <>
          <View style={styles.headerContent}>
            {/* Custom Header Component (e.g., from ScheduleScreen) */}
            {headerComponent}

            {/* Header */}
            {!hideHeader && !headerComponent && (
              <View style={styles.screenHeader}>
                <Text style={styles.logo}>TODAY</Text>
                <View style={styles.earningsChip}>
                  <Text style={styles.earningsAmount}>${todayEarnings.toFixed(2)}</Text>
                  <Text style={styles.earningsLabel}>earned</Text>
                </View>
              </View>
            )}

            {/* Earnings chip when using headerComponent */}
            {headerComponent && (
              <View style={styles.earningsChipStandalone}>
                <Text style={styles.earningsAmount}>${todayEarnings.toFixed(2)}</Text>
                <Text style={styles.earningsLabel}>earned today</Text>
              </View>
            )}

            {/* Quick Stats */}
            <View style={[styles.statsRow, headerComponent && { marginTop: 0 }]}>
              <View style={styles.statBox}>
                <Text style={styles.statValue}>{walks.length}</Text>
                <Text style={styles.statLabel}>Walks</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statValue}>{completedCount}</Text>
                <Text style={styles.statLabel}>Completed</Text>
              </View>
              <View style={styles.statBox}>
                {petSits.length > 0 ? (
                  <>
                    <Text style={styles.statValue}>{petSits.length}</Text>
                    <Text style={styles.statLabel}>Pet Sits</Text>
                  </>
                ) : nextPetSit ? (
                  <View style={styles.nextPetSitContainer}>
                    <Text style={styles.nextPetSitLabel}>Next pet sit</Text>
                    <View style={styles.nextPetSitIconRow}>
                      <Home size={14} color={theme.colors.warning} strokeWidth={2.5} />
                      <Text style={styles.nextPetSitPetName} numberOfLines={1}>{nextPetSit.pet_name || nextPetSit.pet?.name || 'Pet'}</Text>
                    </View>
                    <Text style={styles.nextPetSitDate}>{new Date(nextPetSit.start_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</Text>
                  </View>
                ) : (
                  <View style={styles.noPetSitsContainer}>
                    <Home size={20} color={theme.colors.textSecondary} strokeWidth={2} style={styles.noPetSitsIcon} />
                    <Text style={styles.noPetSitsText}>No scheduled{'\n'}pet sits</Text>
                  </View>
                )}
              </View>
            </View>
          </View>
          </>
        )}
        ListEmptyComponent={
          <EmptyState
            icon={Calendar}
            title="No appointments scheduled today"
            message="Enjoy your day off! Your scheduled walks and pet sits will appear here."
          />
        }
        renderItem={({ item }) => {
          if (item.type === 'petSit') {
            const petSit = item.data;
            return (
              <View style={styles.petSitCard}>
                <View style={styles.petSitHeader}>
                  <View>
                    <Text style={styles.petSitTitle}>{petSit.pet_name || petSit.pet?.name || 'Unknown Pet'}</Text>
                    <Text style={styles.petSitSubtitle}>Pet Sit Day</Text>
                    <Text style={styles.petSitDateRange}>
                      {petSit.start_date} to {petSit.end_date}
                    </Text>
                    {petSit.description && (
                      <Text style={styles.petSitDescription}>{petSit.description}</Text>
                    )}
                  </View>
                  <View style={styles.petSitRate}>
                    <Text style={styles.petSitRateLabel}>Daily Rate</Text>
                    <Text style={styles.petSitRateValue}>${petSit.daily_rate}</Text>
                  </View>
                </View>
              </View>
            );
          }

          // Regular walk
          return (
            <WalkCard
              appointment={item.data}
              userInvoices={user?.invoices}
              onComplete={() => handleCompleteWalk(item.data)}
              onCancel={() => handleCancelWalk(item.data)}
              onEdit={() => handleEditAppointment(item.data)}
              onDelete={() => handleDeleteAppointment(item.data)}
            />
          );
        }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={theme.colors.primary}
          />
        }
      />

      {/* Completion Modal */}
      <CompletionModal
        visible={showCompletionModal}
        appointment={selectedAppointment}
        user={user}
        onComplete={performCompleteWalk}
        onClose={() => setShowCompletionModal(false)}
      />
    </>
  );

  if (hideHeader) {
    return (
      <View style={{ flex: 1 }}>
        {content}
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {content}
      <TabBar currentRoute="Today" onNavigate={handleNavigate} />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  listContainer: {
    paddingBottom: 100,
  },
  headerContent: {
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.lg,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: theme.spacing.md,
    fontSize: 14,
    fontFamily: 'DMSans_400Regular',
    color: theme.colors.textSecondary,
  },
  screenHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.lg,
  },
  logo: {
    fontFamily: 'DMSans_800ExtraBold',
    fontSize: 24,
    color: theme.colors.green,
    letterSpacing: -0.5,
  },
  earningsChip: {
    backgroundColor: theme.colors.greenLight,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  earningsChipStandalone: {
    backgroundColor: theme.colors.greenLight,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    marginBottom: theme.spacing.sm,
  },
  earningsAmount: {
    fontSize: 18,
    fontFamily: 'DMSans_800ExtraBold',
    color: theme.colors.green,
  },
  earningsLabel: {
    fontSize: 12,
    fontFamily: 'DMSans_500Medium',
    color: theme.colors.green,
  },
  statsRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.lg,
  },
  statBox: {
    flex: 1,
    backgroundColor: theme.colors.white,
    padding: 8,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border,
    minHeight: 72,
  },
  statValue: {
    fontSize: 20,
    fontFamily: 'DMSans_800ExtraBold',
    color: theme.colors.green,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 11,
    fontFamily: 'DMSans_500Medium',
    color: theme.colors.textSecondary,
  },
  nextPetSitContainer: {
    alignItems: 'center',
    width: '100%',
    gap: 3,
  },
  nextPetSitLabel: {
    fontSize: 9,
    fontFamily: 'DMSans_600SemiBold',
    color: theme.colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  nextPetSitIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    justifyContent: 'center',
  },
  nextPetSitPetName: {
    fontSize: 13,
    fontFamily: 'DMSans_800ExtraBold',
    color: theme.colors.text,
    textAlign: 'center',
    maxWidth: '80%',
  },
  nextPetSitDate: {
    fontSize: 10,
    fontFamily: 'DMSans_700Bold',
    color: theme.colors.warning,
    backgroundColor: `${theme.colors.warning}15`,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: `${theme.colors.warning}30`,
    overflow: 'hidden',
  },
  noPetSitsContainer: {
    alignItems: 'center',
    gap: 4,
    opacity: 0.6,
  },
  noPetSitsIcon: {
    opacity: 0.5,
  },
  noPetSitsText: {
    fontSize: 10,
    fontFamily: 'DMSans_600SemiBold',
    color: theme.colors.textSecondary,
    textAlign: 'center',
    lineHeight: 14,
  },
  list: {
    padding: theme.spacing.lg,
    paddingTop: 0,
  },
  petSitCard: {
    backgroundColor: `${theme.colors.warning}15`,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
    borderLeftWidth: 4,
    borderLeftColor: theme.colors.warning,
    ...theme.shadows.sm,
  },
  petSitHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  petSitTitle: {
    fontSize: 18,
    fontFamily: 'Montserrat-SemiBold',
    color: theme.colors.text,
    marginBottom: theme.spacing.xs,
  },
  petSitSubtitle: {
    fontSize: 14,
    fontFamily: 'Montserrat-Medium',
    color: theme.colors.warning,
    marginBottom: theme.spacing.xs,
  },
  petSitDateRange: {
    fontSize: 12,
    fontFamily: 'Montserrat-Regular',
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.xs,
  },
  petSitDescription: {
    fontSize: 12,
    fontFamily: 'Montserrat-Regular',
    color: theme.colors.textSecondary,
    fontStyle: 'italic',
    marginTop: theme.spacing.xs,
  },
  petSitRate: {
    alignItems: 'flex-end',
  },
  petSitRateLabel: {
    fontSize: 12,
    fontFamily: 'Montserrat-Regular',
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.xs,
  },
  petSitRateValue: {
    fontSize: 20,
    fontFamily: 'Montserrat-Bold',
    color: theme.colors.warning,
  },
});
