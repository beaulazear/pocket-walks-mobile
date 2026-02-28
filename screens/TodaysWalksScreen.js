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
import { Calendar, Plus } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { UserContext } from '../context/UserContext';
import { WalkCard } from '../components/WalkCard';
import { EmptyState } from '../components/EmptyState';
import { TabBar } from '../components/TabBar';
import { theme } from '../styles/theme';
import { getTodayLocalString } from '../utils/dateHelpers';

export const TodaysWalksScreen = ({ navigation }) => {
  const { user, refreshUser, completeWalk, cancelWalk, deleteAppointment, deletePetSit, fetchEarnings, earnings } = useContext(UserContext);
  const insets = useSafeAreaInsets();
  const [walks, setWalks] = useState([]);
  const [petSits, setPetSits] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [todayEarnings, setTodayEarnings] = useState(0);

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

    console.log('=== Filtering walks for date:', today, `(${dayNames[dayOfWeek]})`);
    console.log('Total appointments:', user.appointments.length);
    console.log('Current user ID:', user.id);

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
        if (matches) {
          console.log(`  ✅ ${appointment.pet?.name} - recurring matches today's day-of-week`);
        }
        return matches;
      }

      // appointment_date from backend includes time, extract just the date part
      const aptDateOnly = appointment.appointment_date.split('T')[0];
      const matches = aptDateOnly === today;
      if (matches) {
        console.log(`  ✅ ${appointment.pet?.name} - one-time appointment date matches: ${aptDateOnly} === ${today}`);
      } else if (appointment.appointment_date && appointment.pet?.name === 'Chloe') {
        console.log(`  ❌ Chloe - date mismatch: ${appointment.appointment_date} (${aptDateOnly}) !== ${today}`);
      }
      return matches;
    });

    console.log('=== Filtered to', todaysWalks.length, 'walks for today');
    console.log('Walk details:');
    todaysWalks.forEach(apt => {
      const dayInfo = apt.recurring ? `recurring (${getTodayDayName()})` : `one-time (${apt.appointment_date})`;
      const completedStatus = apt.completed ? '✅ completed' : '⏳ pending';
      console.log(`  - ${apt.pet?.name} (apt_id: ${apt.id}, ${dayInfo}, ${completedStatus})`);
    });

    // Sort by start time, then by end time (earlier end times first for same start times)
    todaysWalks.sort((a, b) => {
      const startTimeA = new Date(`2000-01-01T${a.start_time}`);
      const startTimeB = new Date(`2000-01-01T${b.start_time}`);

      // Primary sort: start time
      if (startTimeA.getTime() !== startTimeB.getTime()) {
        return startTimeA - startTimeB;
      }

      // Secondary sort: end time (when start times are the same)
      const endTimeA = new Date(`2000-01-01T${a.end_time}`);
      const endTimeB = new Date(`2000-01-01T${b.end_time}`);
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

    console.log('Total earnings from invoices:', totalEarnings);
    console.log('Invoices for today:', user.invoices?.filter(inv => {
      if (!inv.date_completed) return false;
      return inv.date_completed.slice(0, 10) === today;
    }).length || 0);

    setTodayEarnings(totalEarnings);
  };

  // Filter pet sits active today
  const filterTodaysPetSits = () => {
    if (!user?.pet_sits) {
      setPetSits([]);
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

    Alert.alert(
      'Complete Walk',
      `Mark walk for ${appointment.pet_name || 'pet'} as complete?`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Complete',
          style: 'default',
          onPress: async () => {
            const today = getTodayLocalString();
            console.log('=== COMPLETING WALK for appointment:', appointment.id);
            const result = await completeWalk(appointment.id, today);

            if (result.success) {
              console.log('=== Walk completion successful, refreshing...');
              await handleRefresh();

              console.log('=== After handleRefresh, checking user.invoices:');
              console.log('=== Total invoices in user:', user?.invoices?.length);
              console.log('=== Invoices for appointment', appointment.id, ':',
                user?.invoices?.filter(inv => inv.appointment_id === appointment.id).length);

              const todayInvoices = user?.invoices?.filter(inv => {
                if (!inv.date_completed) return false;
                const invDate = inv.date_completed.slice(0, 10);
                return invDate === today;
              });
              console.log('=== Invoices for today:', todayInvoices?.length);
              if (todayInvoices && todayInvoices.length > 0) {
                todayInvoices.forEach(inv => {
                  console.log(`  - Invoice ${inv.id}: apt_id=${inv.appointment_id}, date=${inv.date_completed?.slice(0, 10)}`);
                });
              }

              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              Alert.alert('Success', 'Walk marked as complete!');
            } else {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
              Alert.alert('Error', result.error || 'Failed to complete walk');
            }
          },
        },
      ]
    );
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

  return (
    <SafeAreaView style={styles.container} edges={[]}>
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <Text style={styles.title}>Today's Walks</Text>
        <Text style={styles.date}>{getTodayDate()}</Text>
      </View>

      {/* Earnings Summary */}
      <View style={styles.earningsCard}>
        <View style={styles.earningsRow}>
          <View style={styles.earningsItem}>
            <Text style={styles.earningsLabel}>Today's Earnings</Text>
            <Text style={styles.earningsValue}>{formatCurrency(todayEarnings)}</Text>
          </View>
          <View style={styles.earningsItem}>
            <Text style={styles.earningsLabel}>Walks</Text>
            <Text style={styles.earningsValue}>{walks.length}</Text>
          </View>
          <View style={styles.earningsItem}>
            <Text style={styles.earningsLabel}>Pet Sits</Text>
            <Text style={styles.earningsValue}>{petSits.length}</Text>
          </View>
        </View>
      </View>

      {walks.length === 0 && petSits.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="No appointments scheduled today"
          message="Enjoy your day off! Your scheduled walks and pet sits will appear here."
        />
      ) : (
        <FlatList
          data={[
            ...petSits.map(sit => ({ type: 'petSit', data: sit })),
            ...walks.map(walk => ({ type: 'walk', data: walk }))
          ]}
          keyExtractor={(item, index) => `${item.type}-${item.data.id}-${index}`}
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
                onPress={() => {
                  // Could navigate to walk details screen if needed
                }}
              />
            );
          }}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={theme.colors.primary}
            />
          }
        />
      )}

      {/* Floating Action Button */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          navigation.navigate('AppointmentForm', {});
        }}
      >
        <Plus size={28} color={theme.colors.surface} />
      </TouchableOpacity>

      <TabBar currentRoute="Today" onNavigate={handleNavigate} />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: theme.spacing.md,
    fontSize: 14,
    fontFamily: 'Montserrat-Regular',
    color: theme.colors.textSecondary,
  },
  header: {
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: theme.spacing.md,
  },
  title: {
    fontSize: 28,
    fontFamily: 'Montserrat-Bold',
    color: theme.colors.text,
    marginBottom: theme.spacing.xs,
  },
  date: {
    fontSize: 14,
    fontFamily: 'Montserrat-Regular',
    color: theme.colors.textSecondary,
  },
  earningsCard: {
    backgroundColor: theme.colors.surface,
    marginHorizontal: theme.spacing.lg,
    marginBottom: theme.spacing.md,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    ...theme.shadows.sm,
  },
  earningsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  earningsItem: {
    alignItems: 'center',
  },
  earningsLabel: {
    fontSize: 12,
    fontFamily: 'Montserrat-Regular',
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.xs,
  },
  earningsValue: {
    fontSize: 24,
    fontFamily: 'Montserrat-Bold',
    color: theme.colors.primary,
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
  fab: {
    position: 'absolute',
    bottom: 100, // Above the tab bar
    right: 20,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: theme.colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
    shadowColor: theme.colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    zIndex: 999,
  },
});
