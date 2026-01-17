import React, { useContext, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Calendar } from 'react-native-calendars';
import { ChevronLeft, ChevronRight, CalendarDays, TrendingUp } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { UserContext } from '../context/UserContext';
import { TabBar } from '../components/TabBar';
import { EmptyState } from '../components/EmptyState';
import { colors, spacing, typography, borderRadius, shadows } from '../styles/theme';
import { commonStyles } from '../styles/commonStyles';

export const DashboardScreen = ({ navigation }) => {
  const { user, refreshUser } = useContext(UserContext);
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  const [selectedDate, setSelectedDate] = useState(getTodayString());
  const [markedDates, setMarkedDates] = useState({});
  const [upcomingWalks, setUpcomingWalks] = useState([]);
  const [monthStats, setMonthStats] = useState({ totalWalks: 0, totalEarnings: 0 });

  useEffect(() => {
    if (user?.appointments) {
      calculateMarkedDates();
      calculateUpcomingWalks();
      calculateMonthStats();
    }
  }, [user?.appointments, user?.invoices, selectedDate]);

  // Get today's date string in YYYY-MM-DD format
  function getTodayString() {
    const today = new Date();
    return today.toISOString().split('T')[0];
  }

  // Parse date in local timezone to avoid UTC offset issues
  function parseLocalDate(dateString) {
    const [year, month, day] = dateString.split('-');
    return new Date(year, month - 1, day);
  }

  // Check if recurring appointment occurs on specific date
  const isRecurringOnDate = (appointment, dateString) => {
    const date = parseLocalDate(dateString);
    const dayOfWeek = date.getDay(); // 0 = Sunday, 6 = Saturday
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

  // Get appointments for a specific date
  const getAppointmentsForDate = (dateString) => {
    if (!user?.appointments) return [];

    return user.appointments.filter(appointment => {
      // Skip permanently canceled appointments
      if (appointment.canceled) return false;

      // Check for date-specific cancellation
      const hasCancellation = appointment.cancellations?.some(cancellation => {
        const cancelDate = new Date(cancellation.date).toISOString().split('T')[0];
        return cancelDate === dateString;
      });
      if (hasCancellation) return false;

      // Check if appointment matches this date
      if (appointment.recurring) {
        return isRecurringOnDate(appointment, dateString);
      }

      // One-time appointment
      const aptDate = new Date(appointment.appointment_date).toISOString().split('T')[0];
      return aptDate === dateString;
    });
  };

  // Check if date has completed invoices
  const hasCompletedInvoices = (dateString) => {
    if (!user?.invoices) return false;
    return user.invoices.some(invoice => {
      if (!invoice.date_completed) return false;
      const invoiceDate = invoice.date_completed.slice(0, 10);
      return invoiceDate === dateString;
    });
  };

  // Calculate marked dates for calendar
  const calculateMarkedDates = () => {
    if (!user?.appointments) return;

    const today = getTodayString();
    const marked = {};

    // Get current month from selectedDate
    const [year, month] = selectedDate.split('-');
    const firstDay = new Date(year, month - 1, 1);
    const lastDay = new Date(year, month, 0);

    // Check each day in the current month
    for (let day = 1; day <= lastDay.getDate(); day++) {
      const dateString = `${year}-${month.padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
      const appointments = getAppointmentsForDate(dateString);

      if (appointments.length > 0) {
        const completed = hasCompletedInvoices(dateString);

        marked[dateString] = {
          marked: true,
          dotColor: completed ? colors.success : colors.primary,
          customStyles: {
            container: {
              backgroundColor: dateString === selectedDate ? colors.primary : 'transparent',
            },
            text: {
              color: dateString === selectedDate ? colors.surface : colors.text,
              fontWeight: dateString === today ? 'bold' : 'normal',
            },
          },
        };
      }
    }

    // Always mark today
    if (!marked[today]) {
      marked[today] = {
        customStyles: {
          container: {
            backgroundColor: today === selectedDate ? colors.primary : 'transparent',
          },
          text: {
            color: today === selectedDate ? colors.surface : colors.text,
            fontWeight: 'bold',
          },
        },
      };
    }

    // Mark selected date
    if (selectedDate !== today && !marked[selectedDate]) {
      marked[selectedDate] = {
        customStyles: {
          container: {
            backgroundColor: colors.primary,
          },
          text: {
            color: colors.surface,
          },
        },
      };
    }

    setMarkedDates(marked);
  };

  // Calculate upcoming walks (next 7 days)
  const calculateUpcomingWalks = () => {
    if (!user?.appointments) return;

    const upcoming = [];
    const today = new Date();

    for (let i = 0; i < 7; i++) {
      const date = new Date(today);
      date.setDate(today.getDate() + i);
      const dateString = date.toISOString().split('T')[0];

      const appointments = getAppointmentsForDate(dateString);

      appointments.forEach(apt => {
        upcoming.push({
          ...apt,
          dateString,
          date: date,
        });
      });
    }

    // Sort by date and time
    upcoming.sort((a, b) => {
      const dateCompare = a.date - b.date;
      if (dateCompare !== 0) return dateCompare;

      const timeA = new Date(`2000-01-01T${a.start_time}`);
      const timeB = new Date(`2000-01-01T${b.start_time}`);
      return timeA - timeB;
    });

    setUpcomingWalks(upcoming.slice(0, 5)); // Show max 5
  };

  // Calculate current month stats
  const calculateMonthStats = () => {
    if (!user?.appointments || !user?.invoices) return;

    const [year, month] = selectedDate.split('-');
    const firstDay = new Date(year, month - 1, 1);
    const lastDay = new Date(year, month, 0);

    let totalWalks = 0;
    let totalEarnings = 0;

    // Count walks in this month
    for (let day = 1; day <= lastDay.getDate(); day++) {
      const dateString = `${year}-${month.padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
      const appointments = getAppointmentsForDate(dateString);
      totalWalks += appointments.length;
    }

    // Calculate earnings for this month
    totalEarnings = user.invoices
      .filter(invoice => {
        if (!invoice.date_completed) return false;
        const invoiceDate = new Date(invoice.date_completed);
        return invoiceDate.getMonth() === parseInt(month) - 1 &&
               invoiceDate.getFullYear() === parseInt(year);
      })
      .reduce((sum, invoice) => sum + (invoice.compensation || 0), 0);

    setMonthStats({ totalWalks, totalEarnings });
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshUser();
    setRefreshing(false);
  };

  const handleDateSelect = (day) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedDate(day.dateString);
  };

  const handleTodayPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const today = getTodayString();
    setSelectedDate(today);
  };

  const handleNavigate = (screenName) => {
    navigation.navigate(screenName);
  };

  const formatTime = (timeString) => {
    if (!timeString) return '';
    try {
      const date = new Date(`2000-01-01T${timeString}`);
      return date.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      });
    } catch {
      return timeString;
    }
  };

  const formatDate = (dateString) => {
    const date = parseLocalDate(dateString);
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    if (date.toDateString() === today.toDateString()) {
      return 'Today';
    } else if (date.toDateString() === tomorrow.toDateString()) {
      return 'Tomorrow';
    }

    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
  };

  const formatCurrency = (amount) => {
    if (!amount) return '$0.00';
    return `$${amount.toFixed(2)}`;
  };

  const getWalkTypeDisplay = (walkType) => {
    const types = {
      solo: 'Solo',
      group: 'Group',
      training: 'Training',
      sibling: 'Sibling',
    };
    return types[walkType] || walkType;
  };

  return (
    <SafeAreaView style={styles.container} edges={[]}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
        <Text style={styles.headerTitle}>Calendar</Text>
        <TouchableOpacity
          style={styles.todayButton}
          onPress={handleTodayPress}
        >
          <CalendarDays size={20} color={colors.primary} />
          <Text style={styles.todayButtonText}>Today</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
      >
        {/* Month Stats */}
        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <CalendarDays size={24} color={colors.primary} />
            <Text style={styles.statValue}>{monthStats.totalWalks}</Text>
            <Text style={styles.statLabel}>Walks This Month</Text>
          </View>
          <View style={styles.statCard}>
            <TrendingUp size={24} color={colors.success} />
            <Text style={styles.statValue}>{formatCurrency(monthStats.totalEarnings)}</Text>
            <Text style={styles.statLabel}>Earned This Month</Text>
          </View>
        </View>

        {/* Calendar */}
        <View style={commonStyles.card}>
          <Calendar
            current={selectedDate}
            onDayPress={handleDateSelect}
            markedDates={markedDates}
            markingType="custom"
            theme={{
              backgroundColor: colors.surface,
              calendarBackground: colors.surface,
              textSectionTitleColor: colors.textSecondary,
              selectedDayBackgroundColor: colors.primary,
              selectedDayTextColor: colors.surface,
              todayTextColor: colors.primary,
              dayTextColor: colors.text,
              textDisabledColor: colors.textSecondary + '40',
              monthTextColor: colors.text,
              textMonthFontFamily: typography.families.bold,
              textDayFontFamily: typography.families.regular,
              textMonthFontSize: typography.sizes.lg,
              textDayHeaderFontSize: typography.sizes.sm,
              textDayFontSize: typography.sizes.md,
            }}
            style={styles.calendar}
          />

          {/* Legend */}
          <View style={styles.legend}>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: colors.primary }]} />
              <Text style={styles.legendText}>Scheduled</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: colors.success }]} />
              <Text style={styles.legendText}>Completed</Text>
            </View>
          </View>
        </View>

        {/* Selected Date Info */}
        {selectedDate && (
          <View style={commonStyles.card}>
            <Text style={styles.sectionTitle}>
              {formatDate(selectedDate)}
            </Text>
            {(() => {
              const appointments = getAppointmentsForDate(selectedDate);
              if (appointments.length === 0) {
                return (
                  <Text style={styles.noWalksText}>No walks scheduled</Text>
                );
              }

              return (
                <View>
                  {appointments.map((apt, index) => (
                    <TouchableOpacity
                      key={`${apt.id}-${index}`}
                      style={styles.miniWalkCard}
                      onPress={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        // Navigate to pet detail
                        if (apt.pet_id) {
                          navigation.navigate('PetDetail', { petId: apt.pet_id });
                        }
                      }}
                    >
                      <View style={styles.miniWalkInfo}>
                        <Text style={styles.miniWalkPet}>{apt.pet_name || apt.pet?.name || 'Unknown Pet'}</Text>
                        <Text style={styles.miniWalkTime}>
                          {formatTime(apt.start_time)} • {apt.duration} min • {getWalkTypeDisplay(apt.walk_type)}
                        </Text>
                      </View>
                      {hasCompletedInvoices(selectedDate) && (
                        <View style={styles.completedBadge}>
                          <Text style={styles.completedBadgeText}>✓</Text>
                        </View>
                      )}
                    </TouchableOpacity>
                  ))}
                </View>
              );
            })()}
          </View>
        )}

        {/* Upcoming Walks */}
        <View style={commonStyles.card}>
          <Text style={styles.sectionTitle}>Upcoming Walks (Next 7 Days)</Text>
          {upcomingWalks.length === 0 ? (
            <EmptyState
              icon={CalendarDays}
              title="No Upcoming Walks"
              message="You don't have any walks scheduled in the next 7 days."
            />
          ) : (
            upcomingWalks.map((walk, index) => (
              <TouchableOpacity
                key={`upcoming-${walk.id}-${walk.dateString}-${index}`}
                style={styles.upcomingWalkCard}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  if (walk.pet_id) {
                    navigation.navigate('PetDetail', { petId: walk.pet_id });
                  }
                }}
              >
                <View style={styles.upcomingWalkDate}>
                  <Text style={styles.upcomingWalkDateText}>
                    {formatDate(walk.dateString)}
                  </Text>
                </View>
                <View style={styles.upcomingWalkInfo}>
                  <Text style={styles.upcomingWalkPet}>
                    {walk.pet_name || walk.pet?.name || 'Unknown Pet'}
                  </Text>
                  <Text style={styles.upcomingWalkDetails}>
                    {formatTime(walk.start_time)} • {walk.duration} min • {getWalkTypeDisplay(walk.walk_type)}
                  </Text>
                  {walk.address && (
                    <Text style={styles.upcomingWalkAddress} numberOfLines={1}>
                      {walk.address}
                    </Text>
                  )}
                </View>
              </TouchableOpacity>
            ))
          )}
        </View>
      </ScrollView>

      <TabBar currentRoute="Dashboard" onNavigate={handleNavigate} />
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: typography.sizes.xl,
    fontFamily: typography.families.bold,
    color: colors.text,
  },
  todayButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.md,
    backgroundColor: colors.background,
  },
  todayButtonText: {
    marginLeft: spacing.xs,
    fontSize: typography.sizes.sm,
    fontFamily: typography.families.semibold,
    color: colors.primary,
  },
  content: {
    padding: spacing.md,
  },
  statsContainer: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    alignItems: 'center',
    ...shadows.sm,
  },
  statValue: {
    fontSize: typography.sizes.xl,
    fontFamily: typography.families.bold,
    color: colors.text,
    marginTop: spacing.xs,
  },
  statLabel: {
    fontSize: typography.sizes.sm,
    fontFamily: typography.families.regular,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
  calendar: {
    borderRadius: borderRadius.md,
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.lg,
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendText: {
    fontSize: typography.sizes.sm,
    fontFamily: typography.families.regular,
    color: colors.textSecondary,
  },
  sectionTitle: {
    fontSize: typography.sizes.lg,
    fontFamily: typography.families.bold,
    color: colors.text,
    marginBottom: spacing.md,
  },
  noWalksText: {
    fontSize: typography.sizes.md,
    fontFamily: typography.families.regular,
    color: colors.textSecondary,
    textAlign: 'center',
    paddingVertical: spacing.lg,
  },
  miniWalkCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  miniWalkInfo: {
    flex: 1,
  },
  miniWalkPet: {
    fontSize: typography.sizes.md,
    fontFamily: typography.families.semibold,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  miniWalkTime: {
    fontSize: typography.sizes.sm,
    fontFamily: typography.families.regular,
    color: colors.textSecondary,
  },
  completedBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.success,
    justifyContent: 'center',
    alignItems: 'center',
  },
  completedBadgeText: {
    color: colors.surface,
    fontSize: typography.sizes.sm,
    fontFamily: typography.families.bold,
  },
  upcomingWalkCard: {
    flexDirection: 'row',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  upcomingWalkDate: {
    width: 80,
    marginRight: spacing.md,
  },
  upcomingWalkDateText: {
    fontSize: typography.sizes.sm,
    fontFamily: typography.families.semibold,
    color: colors.primary,
  },
  upcomingWalkInfo: {
    flex: 1,
  },
  upcomingWalkPet: {
    fontSize: typography.sizes.md,
    fontFamily: typography.families.semibold,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  upcomingWalkDetails: {
    fontSize: typography.sizes.sm,
    fontFamily: typography.families.regular,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  upcomingWalkAddress: {
    fontSize: typography.sizes.sm,
    fontFamily: typography.families.regular,
    color: colors.textSecondary,
  },
});
