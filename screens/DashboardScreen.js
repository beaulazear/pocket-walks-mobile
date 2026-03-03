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
import { CommonActions } from '@react-navigation/native';
import { Calendar } from 'react-native-calendars';
import { Calendar as CalendarIcon, CalendarDays, Edit2, Trash2, DollarSign, Receipt, Repeat, Dog } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { UserContext } from '../context/UserContext';
import { TabBar } from '../components/TabBar';
import { EmptyState } from '../components/EmptyState';
import { colors, spacing, typography, borderRadius, shadows } from '../styles/theme';
import { commonStyles } from '../styles/commonStyles';
import { getTodayLocalString, extractDatePart } from '../utils/dateHelpers';

export const DashboardScreen = ({ navigation, hideHeader = false, headerComponent = null }) => {
  const { user, refreshUser, deleteAppointment, deletePetSit } = useContext(UserContext);
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  const [selectedDate, setSelectedDate] = useState(getTodayString());
  const [markedDates, setMarkedDates] = useState({});

  useEffect(() => {
    if (user?.appointments) {
      calculateMarkedDates();
    }
  }, [user?.appointments, selectedDate]);

  // Get today's date string in YYYY-MM-DD format
  function getTodayString() {
    return getTodayLocalString();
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
        const cancelDate = extractDatePart(cancellation.date);
        return cancelDate === dateString;
      });
      if (hasCancellation) return false;

      // Check if appointment matches this date
      if (appointment.recurring) {
        return isRecurringOnDate(appointment, dateString);
      }

      // One-time appointment
      const aptDate = extractDatePart(appointment.appointment_date);
      return aptDate === dateString;
    });
  };

  // Get pet sits for a specific date
  const getPetSitsForDate = (dateString) => {
    if (!user?.pet_sits) return [];

    return user.pet_sits.filter(petSit => {
      // Skip canceled pet sits
      if (petSit.canceled) return false;

      // Check if date falls within the pet sit date range
      const sitStart = extractDatePart(petSit.start_date);
      const sitEnd = extractDatePart(petSit.end_date);

      return dateString >= sitStart && dateString <= sitEnd;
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
      const petSits = getPetSitsForDate(dateString);
      const hasActivity = appointments.length > 0 || petSits.length > 0;

      if (hasActivity) {
        const completed = hasCompletedInvoices(dateString);

        // Use different color for pet sits
        let dotColor = colors.primary;
        if (completed) {
          dotColor = colors.success;
        } else if (petSits.length > 0 && appointments.length === 0) {
          dotColor = colors.warning; // Orange/yellow for pet sits only
        }

        marked[dateString] = {
          marked: true,
          dotColor: dotColor,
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

  // Calculate yearly financial stats (matching web app logic)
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
    navigation.navigate('Today');
  };

  const handleNavigate = (screenName) => {
    if (screenName === 'Dashboard') {
      return;
    }
    navigation.dispatch(
      CommonActions.reset({
        index: 0,
        routes: [{ name: screenName }],
      })
    );
  };

  const formatTime = (timeString) => {
    if (!timeString) return '';
    try {
      let date;

      // Check if it's a full datetime string (contains 'T')
      if (timeString.includes('T')) {
        date = new Date(timeString);
      } else {
        // It's just a time string like "09:00:00"
        date = new Date(`2000-01-01T${timeString}`);
      }

      // Check if date is valid
      if (isNaN(date.getTime())) {
        return timeString;
      }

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
      `Are you sure you want to delete this appointment for ${appointment.pet?.name || appointment.pet_name || 'this pet'}? This action cannot be undone.`,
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

  const handleEditPetSit = (petSit) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    navigation.navigate('PetSitForm', {
      petSit,
      petId: petSit.pet_id,
      mode: 'edit',
    });
  };

  const handleDeletePetSit = (petSit) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    Alert.alert(
      'Delete Pet Sit',
      'Are you sure you want to delete this pet sit? This action cannot be undone.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const result = await deletePetSit(petSit.id);

            if (result.success) {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              Alert.alert('Deleted', 'Pet sit has been deleted');
              await handleRefresh();
            } else {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
              Alert.alert('Error', result.error || 'Failed to delete pet sit');
            }
          },
        },
      ]
    );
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

  const content = (
    <ScrollView
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
      }
    >
      {/* Custom Header Component (e.g., from ScheduleScreen) */}
      {headerComponent}

      {/* Header */}
      {!hideHeader && !headerComponent && (
        <View style={styles.screenHeader}>
          <Text style={styles.logo}>SCOOPERS</Text>
          <TouchableOpacity
            style={styles.todayButton}
            onPress={handleTodayPress}
          >
            <CalendarDays size={20} color={colors.primary} strokeWidth={2} />
            <Text style={styles.todayButtonText}>Today</Text>
          </TouchableOpacity>
        </View>
      )}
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
            <View style={styles.selectedDateHeader}>
              <Text style={styles.sectionTitle}>
                {formatDate(selectedDate)}
              </Text>
              {(() => {
                const appointments = getAppointmentsForDate(selectedDate);
                const petSits = getPetSitsForDate(selectedDate);
                const walkCount = appointments.length;
                const petSitCount = petSits.length;
                const totalCount = walkCount + petSitCount;

                if (totalCount === 0) {
                  return <Text style={styles.walkCount}>No activities</Text>;
                }

                const parts = [];
                if (walkCount > 0) parts.push(`${walkCount} ${walkCount === 1 ? 'walk' : 'walks'}`);
                if (petSitCount > 0) parts.push(`${petSitCount} pet ${petSitCount === 1 ? 'sit' : 'sits'}`);

                return (
                  <Text style={styles.walkCount}>
                    {parts.join(', ')}
                  </Text>
                );
              })()}
            </View>
            {(() => {
              const appointments = getAppointmentsForDate(selectedDate);
              const petSits = getPetSitsForDate(selectedDate);

              if (appointments.length === 0 && petSits.length === 0) {
                return (
                  <Text style={styles.noWalksText}>No activities scheduled</Text>
                );
              }

              // Sort appointments by start time
              const sortedAppointments = [...appointments].sort((a, b) => {
                const timeA = a.start_time || '';
                const timeB = b.start_time || '';
                return timeA.localeCompare(timeB);
              });

              return (
                <View>
                  {/* Display Pet Sits First */}
                  {petSits.map((petSit, index) => (
                    <View key={`petsit-${petSit.id}-${index}`} style={styles.miniWalkCard}>
                      <TouchableOpacity
                        style={styles.miniWalkMainArea}
                        onPress={() => {
                          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                          // Navigate to pet detail
                          if (petSit.pet_id) {
                            const pet = user?.pets?.find(p => p.id === petSit.pet_id);
                            if (pet) {
                              navigation.navigate('PetDetail', { pet });
                            }
                          }
                        }}
                      >
                        <View style={styles.miniWalkInfo}>
                          <View style={styles.miniWalkHeader}>
                            <Text style={styles.miniWalkPet}>{petSit.pet_name || petSit.pet?.name || 'Unknown Pet'}</Text>
                            <View style={[styles.recurringBadge, { backgroundColor: `${colors.warning}15` }]}>
                              <CalendarDays size={12} color={colors.warning} />
                              <Text style={[styles.recurringBadgeText, { color: colors.warning }]}>Pet Sit</Text>
                            </View>
                          </View>
                          <Text style={styles.miniWalkTime}>
                            ${petSit.daily_rate}/day • {petSit.start_date} to {petSit.end_date}
                          </Text>
                          {petSit.description && (
                            <Text style={styles.petSitDescription} numberOfLines={1}>
                              {petSit.description}
                            </Text>
                          )}
                        </View>
                      </TouchableOpacity>
                      <View style={styles.miniWalkActions}>
                        <TouchableOpacity
                          style={styles.miniActionButton}
                          onPress={() => handleEditPetSit(petSit)}
                        >
                          <Edit2 size={16} color={colors.warning} />
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={styles.miniActionButton}
                          onPress={() => handleDeletePetSit(petSit)}
                        >
                          <Trash2 size={16} color={colors.error} />
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))}

                  {/* Display Walks */}
                  {sortedAppointments.map((apt, index) => (
                    <View key={`${apt.id}-${index}`} style={styles.miniWalkCard}>
                      <TouchableOpacity
                        style={styles.miniWalkMainArea}
                        onPress={() => {
                          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                          // Navigate to pet detail - need to find the full pet object
                          if (apt.pet_id) {
                            const pet = user?.pets?.find(p => p.id === apt.pet_id);
                            if (pet) {
                              navigation.navigate('PetDetail', { pet });
                            }
                          }
                        }}
                      >
                        <View style={styles.miniWalkInfo}>
                          <View style={styles.miniWalkHeader}>
                            <Text style={styles.miniWalkPet}>{apt.pet_name || apt.pet?.name || 'Unknown Pet'}</Text>
                            {apt.recurring && (
                              <View style={styles.recurringBadge}>
                                <Repeat size={12} color={colors.primary} />
                                <Text style={styles.recurringBadgeText}>Recurring</Text>
                              </View>
                            )}
                          </View>
                          <Text style={styles.miniWalkTime}>
                            {formatTime(apt.start_time)} - {formatTime(apt.end_time)} • {getWalkTypeDisplay(apt.walk_type)}
                          </Text>
                        </View>
                        {hasCompletedInvoices(selectedDate) && (
                          <View style={styles.completedBadge}>
                            <Text style={styles.completedBadgeText}>✓</Text>
                          </View>
                        )}
                      </TouchableOpacity>
                      <View style={styles.miniWalkActions}>
                        <TouchableOpacity
                          style={styles.miniActionButton}
                          onPress={() => handleEditAppointment(apt)}
                        >
                          <Edit2 size={16} color={colors.primary} />
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={styles.miniActionButton}
                          onPress={() => handleDeleteAppointment(apt)}
                        >
                          <Trash2 size={16} color={colors.error} />
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))}
                </View>
              );
            })()}
          </View>
        )}

        {/* Quick Actions */}
        <View style={commonStyles.card}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.quickActionsRow}>
            <TouchableOpacity
              style={[styles.quickActionButton, styles.quickActionButtonPrimary]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                navigation.navigate('AppointmentForm', { mode: 'create' });
              }}
            >
              <CalendarIcon size={20} color={colors.surface} />
              <Text style={styles.quickActionButtonText}>New Walk</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.quickActionButton, styles.quickActionButtonWarning]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                navigation.navigate('PetSitForm', { mode: 'create' });
              }}
            >
              <Dog size={20} color={colors.surface} />
              <Text style={styles.quickActionButtonText}>New Pet Sit</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
  );

  if (hideHeader) {
    return <View style={{ flex: 1 }}>{content}</View>;
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {content}
      <TabBar currentRoute="Dashboard" onNavigate={handleNavigate} />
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
    fontFamily: typography.families.extrabold,
    fontSize: 24,
    color: colors.green,
    letterSpacing: -0.5,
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
    padding: spacing.lg,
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
  miniWalkMainArea: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  miniWalkInfo: {
    flex: 1,
  },
  miniWalkHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: spacing.xs,
  },
  miniWalkActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginLeft: spacing.sm,
  },
  miniActionButton: {
    padding: spacing.xs,
  },
  miniWalkPet: {
    fontSize: typography.sizes.md,
    fontFamily: typography.families.semibold,
    color: colors.text,
  },
  recurringBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primaryLight + '20',
    paddingHorizontal: spacing.xs,
    paddingVertical: 2,
    borderRadius: borderRadius.sm,
  },
  recurringBadgeText: {
    fontSize: 10,
    fontFamily: typography.families.semibold,
    color: colors.primary,
    textTransform: 'uppercase',
  },
  miniWalkTime: {
    fontSize: typography.sizes.sm,
    fontFamily: typography.families.regular,
    color: colors.textSecondary,
  },
  petSitDescription: {
    fontSize: typography.sizes.xs,
    fontFamily: typography.families.regular,
    color: colors.textSecondary,
    fontStyle: 'italic',
    marginTop: spacing.xs,
  },
  selectedDateHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  walkCount: {
    fontSize: typography.sizes.sm,
    fontFamily: typography.families.medium,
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
  quickActionsRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  quickActionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    borderRadius: borderRadius.md,
    ...shadows.sm,
  },
  quickActionButtonPrimary: {
    backgroundColor: colors.primary,
  },
  quickActionButtonWarning: {
    backgroundColor: colors.warning,
  },
  quickActionButtonText: {
    fontSize: typography.sizes.md,
    fontFamily: typography.families.semibold,
    color: colors.surface,
  },
});
