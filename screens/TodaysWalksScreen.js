import React, { useContext, useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  RefreshControl,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Calendar } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { UserContext } from '../context/UserContext';
import { WalkCard } from '../components/WalkCard';
import { EmptyState } from '../components/EmptyState';
import { TabBar } from '../components/TabBar';
import { theme } from '../styles/theme';

export const TodaysWalksScreen = ({ navigation }) => {
  const { user, refreshUser, completeWalk, cancelWalk, fetchEarnings, earnings } = useContext(UserContext);
  const insets = useSafeAreaInsets();
  const [walks, setWalks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [todayEarnings, setTodayEarnings] = useState(0);

  useEffect(() => {
    filterTodaysWalks();
    loadEarnings();
  }, [user?.appointments]);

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

    const today = new Date().toISOString().split('T')[0];
    console.log('=== Filtering walks for date:', today);
    console.log('Total appointments:', user.appointments.length);
    console.log('Current user ID:', user.id);

    const todaysWalks = user.appointments.filter(appointment => {
      if (appointment.canceled) return false;

      const hasCancellation = appointment.cancellations?.some(cancellation => {
        const cancelDate = new Date(cancellation.date).toISOString().split('T')[0];
        return cancelDate === today;
      });
      if (hasCancellation) return false;

      if (appointment.recurring) {
        return isRecurringOnDate(appointment, today);
      }
      const aptDate = new Date(appointment.appointment_date).toISOString().split('T')[0];
      return aptDate === today;
    });

    console.log('=== Filtered to', todaysWalks.length, 'walks for today');
    console.log('Walk details:');
    todaysWalks.forEach(apt => {
      console.log(`  - ${apt.pet?.name} (apt_id: ${apt.id}, pet_id: ${apt.pet_id}, recurring: ${apt.recurring})`);
    });

    // Sort by start time (same logic as web app)
    todaysWalks.sort((a, b) => {
      const timeA = new Date(`2000-01-01T${a.start_time}`);
      const timeB = new Date(`2000-01-01T${b.start_time}`);
      return timeA - timeB;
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
            const today = new Date().toISOString().split('T')[0];
            const result = await completeWalk(appointment.id, today);

            if (result.success) {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              Alert.alert('Success', 'Walk marked as complete!');
              await handleRefresh();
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

    Alert.alert(
      'Cancel Walk',
      `Cancel walk for ${appointment.pet_name || 'pet'}?`,
      [
        {
          text: 'No',
          style: 'cancel',
        },
        {
          text: 'Yes, Cancel',
          style: 'destructive',
          onPress: async () => {
            const today = new Date().toISOString().split('T')[0];
            const result = await cancelWalk(appointment.id, today);

            if (result.success) {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              Alert.alert('Cancelled', 'Walk has been cancelled');
              await handleRefresh();
            } else {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
              Alert.alert('Error', result.error || 'Failed to cancel walk');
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
    navigation.navigate(screenName);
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
            <Text style={styles.earningsLabel}>Walks Today</Text>
            <Text style={styles.earningsValue}>{walks.length}</Text>
          </View>
        </View>
      </View>

      {walks.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="No walks scheduled today"
          message="Enjoy your day off! Your scheduled walks will appear here."
        />
      ) : (
        <FlatList
          data={walks}
          keyExtractor={(item) => item.id.toString()}
          renderItem={({ item }) => (
            <WalkCard
              appointment={item}
              userInvoices={user?.invoices}
              onComplete={() => handleCompleteWalk(item)}
              onCancel={() => handleCancelWalk(item)}
              onPress={() => {
                // Could navigate to walk details screen if needed
              }}
            />
          )}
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
});
