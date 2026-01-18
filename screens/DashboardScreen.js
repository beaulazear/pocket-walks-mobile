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
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, CalendarDays, TrendingUp, Edit2, Trash2, DollarSign, Receipt, Repeat, Dog } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { UserContext } from '../context/UserContext';
import { TabBar } from '../components/TabBar';
import { EmptyState } from '../components/EmptyState';
import { colors, spacing, typography, borderRadius, shadows } from '../styles/theme';
import { commonStyles } from '../styles/commonStyles';

export const DashboardScreen = ({ navigation }) => {
  const { user, refreshUser, deleteAppointment, deletePetSit } = useContext(UserContext);
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  const [selectedDate, setSelectedDate] = useState(getTodayString());
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [markedDates, setMarkedDates] = useState({});
  const [monthStats, setMonthStats] = useState({ totalWalks: 0, totalEarnings: 0 });
  const [yearStats, setYearStats] = useState({
    totalIncome: 0,
    weeklyRecurring: 0,
    yearlyRecurring: 0,
    monthlyAverage: 0,
    weeklyAverage: 0,
    estimatedYearlyTotal: 0,
  });

  useEffect(() => {
    if (user?.appointments) {
      calculateMarkedDates();
      calculateMonthStats();
      calculateYearStats();
    }
  }, [user?.appointments, user?.invoices, selectedDate, selectedYear]);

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

  // Get pet sits for a specific date
  const getPetSitsForDate = (dateString) => {
    if (!user?.pet_sits) return [];

    return user.pet_sits.filter(petSit => {
      // Skip canceled pet sits
      if (petSit.canceled) return false;

      // Check if date falls within the pet sit date range
      const sitStart = new Date(petSit.start_date).toISOString().split('T')[0];
      const sitEnd = new Date(petSit.end_date).toISOString().split('T')[0];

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
  const calculateYearStats = () => {
    if (!user?.invoices || !user?.appointments) {
      setYearStats({
        totalIncome: 0,
        weeklyRecurring: 0,
        yearlyRecurring: 0,
        monthlyAverage: 0,
        weeklyAverage: 0,
        estimatedYearlyTotal: 0,
      });
      return;
    }

    const currentYear = new Date().getFullYear();

    // Filter invoices for selected year
    const yearInvoices = user.invoices.filter(inv => {
      if (!inv.date_completed || inv.cancelled) return false;
      const invDate = new Date(inv.date_completed);
      return invDate.getFullYear() === selectedYear;
    });

    const totalIncome = yearInvoices.reduce((sum, inv) => sum + (inv.compensation || 0), 0);

    // Calculate daily average
    let dailyAverage;
    if (selectedYear < currentYear) {
      // For past years, divide by full year
      const isLeapYear = new Date(selectedYear, 1, 29).getMonth() === 1;
      const daysInYear = isLeapYear ? 366 : 365;
      dailyAverage = totalIncome / daysInYear;
    } else {
      // For current year, divide by days passed
      const startOfYear = new Date(selectedYear, 0, 1);
      const today = new Date();
      const daysPassed = Math.ceil((today - startOfYear) / (1000 * 60 * 60 * 24)) + 1;
      dailyAverage = daysPassed > 0 ? totalIncome / daysPassed : 0;
    }

    const weeklyAverage = Math.round(dailyAverage * 7);
    const monthlyAverage = Math.round(dailyAverage * 30.44);

    // Calculate estimated yearly total (based on actual performance)
    let estimatedYearlyTotal;
    if (selectedYear < currentYear) {
      // For past years, the total is final (not estimated)
      estimatedYearlyTotal = totalIncome;
    } else {
      // For current year, project based on daily average
      const isLeapYear = new Date(selectedYear, 1, 29).getMonth() === 1;
      const daysInYear = isLeapYear ? 366 : 365;
      estimatedYearlyTotal = Math.round(dailyAverage * daysInYear);
    }

    // Calculate recurring revenue - matching web app logic exactly
    let weeklyTotal = 0;
    const recurringAppointments = user.appointments.filter(apt =>
      apt.recurring && !apt.canceled
    );

    recurringAppointments.forEach(appointment => {
      // Calculate rate based on duration
      let rate = 0;
      const duration = appointment.duration;

      if (duration === 30) {
        rate = user.thirty || 0;
      } else if (duration === 45) {
        rate = user.fortyfive || 0;
      } else if (duration === 60) {
        rate = user.sixty || 0;
      }

      // Apply walk type upcharges (ADD to base rate, not replace)
      if (appointment.walk_type === 'solo') {
        rate += (user.solo_rate || 0);
      } else if (appointment.walk_type === 'training') {
        rate += (user.training_rate || 0);
      } else if (appointment.walk_type === 'sibling') {
        rate += (user.sibling_rate || 0);
      }
      // group walk type has no upcharge

      // Count days per week
      let daysPerWeek = 0;
      if (appointment.monday) daysPerWeek++;
      if (appointment.tuesday) daysPerWeek++;
      if (appointment.wednesday) daysPerWeek++;
      if (appointment.thursday) daysPerWeek++;
      if (appointment.friday) daysPerWeek++;
      if (appointment.saturday) daysPerWeek++;
      if (appointment.sunday) daysPerWeek++;

      // Add to weekly total
      weeklyTotal += rate * daysPerWeek;
    });

    const weeklyRecurring = Math.round(weeklyTotal);
    const yearlyRecurring = Math.round(weeklyTotal * 52);

    console.log('=== Financial Stats ===');
    console.log('Selected Year:', selectedYear);
    console.log('Total Invoices:', yearInvoices.length);
    console.log('Total Income:', totalIncome);
    console.log('Recurring Appointments:', recurringAppointments.length);
    console.log('Weekly Recurring:', weeklyRecurring);
    console.log('Yearly Recurring:', yearlyRecurring);
    console.log('Estimated Yearly Total:', estimatedYearlyTotal);

    setYearStats({
      totalIncome,
      weeklyRecurring,
      yearlyRecurring,
      monthlyAverage,
      weeklyAverage,
      estimatedYearlyTotal,
    });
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
    navigation.navigate('Today');
  };

  const handlePreviousYear = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedYear(prev => prev - 1);
  };

  const handleNextYear = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const currentYear = new Date().getFullYear();
    if (selectedYear < currentYear) {
      setSelectedYear(prev => prev + 1);
    }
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

  return (
    <SafeAreaView style={styles.container} edges={[]}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
        <Text style={styles.headerTitle}>Overview</Text>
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

        {/* Financial Overview */}
        <View style={commonStyles.card}>
          <Text style={styles.sectionTitle}>
            <TrendingUp size={20} color={colors.primary} /> Financial Overview
          </Text>

          {/* Year Selector */}
          <View style={styles.yearSelector}>
            <TouchableOpacity
              style={styles.yearButton}
              onPress={handlePreviousYear}
            >
              <ChevronLeft size={20} color={colors.text} />
            </TouchableOpacity>
            <Text style={styles.yearDisplay}>{selectedYear}</Text>
            <TouchableOpacity
              style={[
                styles.yearButton,
                selectedYear >= new Date().getFullYear() && styles.yearButtonDisabled
              ]}
              onPress={handleNextYear}
              disabled={selectedYear >= new Date().getFullYear()}
            >
              <ChevronRight size={20} color={selectedYear >= new Date().getFullYear() ? colors.border : colors.text} />
            </TouchableOpacity>
          </View>

          {/* Recurring Revenue */}
          <View style={styles.recurringGrid}>
            <View style={[styles.recurringCard, styles.recurringCardWeekly]}>
              <View style={styles.recurringHeader}>
                <View style={[styles.recurringIcon, styles.recurringIconWeekly]}>
                  <CalendarDays size={24} color={colors.surface} />
                </View>
                <Text style={styles.recurringLabel}>Weekly Recurring</Text>
              </View>
              <Text style={styles.recurringDetail}>From recurring walks</Text>
              <Text style={styles.recurringAmount}>${yearStats.weeklyRecurring.toLocaleString()}</Text>
            </View>

            <View style={[styles.recurringCard, styles.recurringCardYearly]}>
              <View style={styles.recurringHeader}>
                <View style={[styles.recurringIcon, styles.recurringIconYearly]}>
                  <TrendingUp size={24} color={colors.surface} />
                </View>
                <Text style={styles.recurringLabel}>Yearly Projection</Text>
              </View>
              <Text style={styles.recurringDetail}>52 weeks projected</Text>
              <Text style={styles.recurringAmount}>${yearStats.yearlyRecurring.toLocaleString()}</Text>
            </View>
          </View>

          {/* Stats Grid */}
          <View style={styles.financialStatsGrid}>
            <View style={styles.financialStatCard}>
              <View style={styles.financialStatIcon}>
                <DollarSign size={20} color={colors.surface} />
              </View>
              <View style={styles.financialStatContent}>
                <Text style={styles.financialStatLabel}>
                  {selectedYear < new Date().getFullYear()
                    ? `Total Income ${selectedYear}`
                    : 'Total Income This Year'}
                </Text>
                <Text style={styles.financialStatValue}>${yearStats.totalIncome.toLocaleString()}</Text>
              </View>
            </View>

            <View style={styles.financialStatCard}>
              <View style={styles.financialStatIcon}>
                <CalendarDays size={20} color={colors.surface} />
              </View>
              <View style={styles.financialStatContent}>
                <Text style={styles.financialStatLabel}>Monthly Average</Text>
                <Text style={styles.financialStatValue}>${yearStats.monthlyAverage.toLocaleString()}</Text>
              </View>
            </View>

            <View style={styles.financialStatCard}>
              <View style={styles.financialStatIcon}>
                <CalendarDays size={20} color={colors.surface} />
              </View>
              <View style={styles.financialStatContent}>
                <Text style={styles.financialStatLabel}>Weekly Average</Text>
                <Text style={styles.financialStatValue}>${yearStats.weeklyAverage.toLocaleString()}</Text>
              </View>
            </View>

            <View style={styles.financialStatCard}>
              <View style={styles.financialStatIcon}>
                <TrendingUp size={20} color={colors.surface} />
              </View>
              <View style={styles.financialStatContent}>
                <Text style={styles.financialStatLabel}>
                  {selectedYear < new Date().getFullYear()
                    ? `Total Yearly Income`
                    : 'Estimated Yearly Total'}
                </Text>
                <Text style={styles.financialStatValue}>${yearStats.estimatedYearlyTotal.toLocaleString()}</Text>
              </View>
            </View>
          </View>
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
  // Financial Overview Styles
  yearSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    marginBottom: spacing.lg,
    paddingVertical: spacing.sm,
    backgroundColor: colors.background,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  yearButton: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  yearButtonDisabled: {
    opacity: 0.3,
  },
  yearDisplay: {
    fontSize: 28,
    fontFamily: typography.families.bold,
    color: colors.text,
    minWidth: 100,
    textAlign: 'center',
  },
  recurringGrid: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  recurringCard: {
    flex: 1,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    flexDirection: 'column',
  },
  recurringCardWeekly: {
    backgroundColor: '#10b98120',
    borderWidth: 1,
    borderColor: '#10b98140',
  },
  recurringCardYearly: {
    backgroundColor: '#8b5cf620',
    borderWidth: 1,
    borderColor: '#8b5cf640',
  },
  recurringHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: spacing.xs,
  },
  recurringIcon: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recurringIconWeekly: {
    backgroundColor: '#10b981',
  },
  recurringIconYearly: {
    backgroundColor: '#8b5cf6',
  },
  recurringLabel: {
    fontSize: typography.sizes.sm,
    fontFamily: typography.families.semibold,
    color: colors.text,
    flex: 1,
  },
  recurringDetail: {
    fontSize: typography.sizes.xs,
    fontFamily: typography.families.regular,
    color: colors.textSecondary,
    fontStyle: 'italic',
    marginBottom: spacing.sm,
  },
  recurringAmount: {
    fontSize: 24,
    fontFamily: typography.families.bold,
    color: colors.text,
    textAlign: 'left',
  },
  financialStatsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  financialStatCard: {
    width: '48.5%',
    backgroundColor: colors.background,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  financialStatIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  financialStatContent: {
    flex: 1,
  },
  financialStatLabel: {
    fontSize: typography.sizes.xs,
    fontFamily: typography.families.medium,
    color: colors.textSecondary,
    marginBottom: 2,
  },
  financialStatValue: {
    fontSize: typography.sizes.md,
    fontFamily: typography.families.bold,
    color: colors.text,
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
