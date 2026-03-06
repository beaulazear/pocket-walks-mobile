import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Calendar, X, Trash2, Check } from 'lucide-react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as Haptics from 'expo-haptics';
import { theme } from '../styles/theme';

export const CancellationModal = ({ visible, appointment, onClose, onUpdate }) => {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState(null);

  if (!appointment) return null;

  const handleDateChange = (event, date) => {
    if (Platform.OS === 'android') {
      setShowDatePicker(false);
      if (date) {
        setSelectedDate(date);
      }
    } else {
      // On iOS, just update the temp date, don't close picker yet
      if (date) {
        setSelectedDate(date);
      }
    }
  };

  const handleConfirmDate = () => {
    setShowDatePicker(false);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handleCancelDatePicker = () => {
    setShowDatePicker(false);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const formatDateForAPI = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const formatDateForDisplay = (dateString) => {
    const date = new Date(dateString + 'T00:00:00');
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const handleAddCancellation = async () => {
    const dateString = formatDateForAPI(selectedDate);
    const today = formatDateForAPI(new Date());

    // Validate date is today or in the future
    if (dateString < today) {
      Alert.alert('Invalid Date', 'Cannot cancel dates in the past');
      return;
    }

    // Check if cancellation already exists
    const exists = appointment.cancellations?.some(c => {
      const cancelDate = c.date.split('T')[0];
      return cancelDate === dateString;
    });

    if (exists) {
      Alert.alert('Already Cancelled', 'This date is already cancelled');
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setCreating(true);

    try {
      const response = await fetch('https://walkpocket-11302c4cda44.herokuapp.com/cancellations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          appointment_id: appointment.id,
          date: dateString,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        Alert.alert('Success', 'Cancellation added');

        // Update the appointment with new cancellation
        const updatedAppointment = {
          ...appointment,
          cancellations: [...(appointment.cancellations || []), data],
        };
        onUpdate(updatedAppointment);
      } else {
        throw new Error(data.error || 'Failed to add cancellation');
      }
    } catch (error) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert('Error', error.message);
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteCancellation = async (cancellationId) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    Alert.alert(
      'Remove Cancellation',
      'Are you sure you want to remove this cancellation?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            setDeleting(cancellationId);

            try {
              const response = await fetch(`https://walkpocket-11302c4cda44.herokuapp.com/cancellations/${cancellationId}`, {
                method: 'DELETE',
              });

              if (response.ok) {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                Alert.alert('Success', 'Cancellation removed');

                // Update the appointment by removing the cancellation
                const updatedAppointment = {
                  ...appointment,
                  cancellations: appointment.cancellations.filter(c => c.id !== cancellationId),
                };
                onUpdate(updatedAppointment);
              } else {
                const data = await response.json();
                throw new Error(data.error || 'Failed to remove cancellation');
              }
            } catch (error) {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
              Alert.alert('Error', error.message);
            } finally {
              setDeleting(null);
            }
          },
        },
      ]
    );
  };

  const groupConsecutiveDates = () => {
    if (!appointment.cancellations || appointment.cancellations.length === 0) {
      return [];
    }

    const sorted = [...appointment.cancellations].sort((a, b) => {
      const dateA = a.date.split('T')[0];
      const dateB = b.date.split('T')[0];
      return dateA.localeCompare(dateB);
    });

    const groups = [];
    let currentGroup = [sorted[0]];

    for (let i = 1; i < sorted.length; i++) {
      const prevDate = new Date(currentGroup[currentGroup.length - 1].date.split('T')[0] + 'T00:00:00');
      const currDate = new Date(sorted[i].date.split('T')[0] + 'T00:00:00');
      const diffDays = (currDate - prevDate) / (1000 * 60 * 60 * 24);

      if (diffDays === 1) {
        currentGroup.push(sorted[i]);
      } else {
        groups.push(currentGroup);
        currentGroup = [sorted[i]];
      }
    }
    groups.push(currentGroup);

    return groups;
  };

  const groupedCancellations = groupConsecutiveDates();

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.container}>
        <View style={styles.modalContent}>
          <View style={styles.header}>
            <Text style={styles.title}>Manage Cancellations</Text>
            <TouchableOpacity
              onPress={onClose}
              hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
            >
              <X size={24} color={theme.colors.text} pointerEvents="none" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content}>
          <View style={styles.appointmentInfo}>
            <Text style={styles.petName}>{appointment.pet?.name || appointment.pet_name}</Text>
            {appointment.recurring ? (
              <Text style={styles.appointmentType}>Recurring Appointment</Text>
            ) : (
              <Text style={styles.appointmentType}>
                {formatDateForDisplay(appointment.appointment_date.split('T')[0])}
              </Text>
            )}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Add Cancellation</Text>
            <Text style={styles.sectionDescription}>
              Select a date to cancel this appointment
            </Text>

            <TouchableOpacity
              style={styles.dateButton}
              onPress={() => setShowDatePicker(true)}
            >
              <Calendar size={20} color={theme.colors.primary} />
              <Text style={styles.dateButtonText}>
                {formatDateForDisplay(formatDateForAPI(selectedDate))}
              </Text>
            </TouchableOpacity>

            {showDatePicker && Platform.OS === 'android' && (
              <DateTimePicker
                value={selectedDate}
                mode="date"
                display="default"
                onChange={handleDateChange}
                minimumDate={new Date()}
              />
            )}

            <TouchableOpacity
              style={[styles.addButton, creating && styles.addButtonDisabled]}
              onPress={handleAddCancellation}
              disabled={creating}
            >
              {creating ? (
                <ActivityIndicator color={theme.colors.surface} />
              ) : (
                <Text style={styles.addButtonText}>Add Cancellation</Text>
              )}
            </TouchableOpacity>
          </View>

          {groupedCancellations.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>
                Cancelled Dates ({appointment.cancellations?.length || 0})
              </Text>

              {groupedCancellations.map((group, index) => (
                <View key={index} style={styles.cancellationGroup}>
                  {group.length >= 3 ? (
                    // Show as range for 3+ consecutive dates
                    <View style={styles.cancellationRange}>
                      <Text style={styles.cancellationRangeText}>
                        {formatDateForDisplay(group[0].date.split('T')[0])} - {formatDateForDisplay(group[group.length - 1].date.split('T')[0])}
                      </Text>
                      {group.map((cancellation) => (
                        <TouchableOpacity
                          key={cancellation.id}
                          style={styles.deleteButton}
                          onPress={() => handleDeleteCancellation(cancellation.id)}
                          disabled={deleting === cancellation.id}
                          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        >
                          {deleting === cancellation.id ? (
                            <ActivityIndicator size="small" color={theme.colors.error} />
                          ) : (
                            <Trash2 size={16} color={theme.colors.error} pointerEvents="none" />
                          )}
                        </TouchableOpacity>
                      ))}
                    </View>
                  ) : (
                    // Show individual dates for less than 3
                    group.map((cancellation) => (
                      <View key={cancellation.id} style={styles.cancellationItem}>
                        <Text style={styles.cancellationDate}>
                          {formatDateForDisplay(cancellation.date.split('T')[0])}
                        </Text>
                        <TouchableOpacity
                          style={styles.deleteButton}
                          onPress={() => handleDeleteCancellation(cancellation.id)}
                          disabled={deleting === cancellation.id}
                          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        >
                          {deleting === cancellation.id ? (
                            <ActivityIndicator size="small" color={theme.colors.error} />
                          ) : (
                            <Trash2 size={16} color={theme.colors.error} pointerEvents="none" />
                          )}
                        </TouchableOpacity>
                      </View>
                    ))
                  )}
                </View>
              ))}
            </View>
          )}
        </ScrollView>
        </View>
      </SafeAreaView>

      {/* iOS Date Picker Modal */}
      {Platform.OS === 'ios' && showDatePicker && (
        <Modal
          transparent={true}
          animationType="slide"
          visible={showDatePicker}
          onRequestClose={handleCancelDatePicker}
        >
          <View style={styles.datePickerOverlay}>
            <TouchableOpacity
              style={styles.datePickerBackdrop}
              activeOpacity={1}
              onPress={handleCancelDatePicker}
            />
            <View style={styles.datePickerContainer}>
              <View style={styles.datePickerHeader}>
                <TouchableOpacity onPress={handleCancelDatePicker}>
                  <Text style={styles.datePickerButton}>Cancel</Text>
                </TouchableOpacity>
                <Text style={styles.datePickerTitle}>Select Date</Text>
                <TouchableOpacity onPress={handleConfirmDate}>
                  <Text style={[styles.datePickerButton, styles.datePickerConfirm]}>Done</Text>
                </TouchableOpacity>
              </View>
              <DateTimePicker
                value={selectedDate}
                mode="date"
                display="spinner"
                onChange={handleDateChange}
                minimumDate={new Date()}
                textColor={theme.colors.text}
              />
            </View>
          </View>
        </Modal>
      )}
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    flex: 1,
    backgroundColor: theme.colors.background,
    marginTop: 60,
    borderTopLeftRadius: theme.borderRadius.xl,
    borderTopRightRadius: theme.borderRadius.xl,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  title: {
    fontSize: 24,
    fontFamily: 'DMSans_800ExtraBold',
    color: theme.colors.green,
    letterSpacing: -0.5,
  },
  content: {
    flex: 1,
    padding: theme.spacing.lg,
  },
  appointmentInfo: {
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    marginBottom: theme.spacing.lg,
    borderLeftWidth: 4,
    borderLeftColor: theme.colors.primary,
  },
  petName: {
    fontSize: 18,
    fontFamily: 'DMSans_700Bold',
    color: theme.colors.text,
    marginBottom: 4,
  },
  appointmentType: {
    fontSize: 14,
    fontFamily: 'DMSans_400Regular',
    color: theme.colors.textSecondary,
  },
  section: {
    marginBottom: theme.spacing.xl,
  },
  sectionTitle: {
    fontSize: 16,
    fontFamily: 'DMSans_700Bold',
    color: theme.colors.text,
    marginBottom: 4,
  },
  sectionDescription: {
    fontSize: 13,
    fontFamily: 'DMSans_400Regular',
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.md,
  },
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.md,
  },
  dateButtonText: {
    fontSize: 15,
    fontFamily: 'DMSans_500Medium',
    color: theme.colors.text,
  },
  addButton: {
    backgroundColor: theme.colors.green,
    paddingVertical: 14,
    paddingHorizontal: theme.spacing.lg,
    borderRadius: theme.borderRadius.md,
    alignItems: 'center',
    shadowColor: theme.colors.green,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  addButtonDisabled: {
    opacity: 0.6,
  },
  addButtonText: {
    fontSize: 15,
    fontFamily: 'DMSans_600SemiBold',
    color: theme.colors.surface,
  },
  cancellationGroup: {
    marginBottom: theme.spacing.sm,
  },
  cancellationItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.xs,
  },
  cancellationDate: {
    fontSize: 14,
    fontFamily: 'DMSans_500Medium',
    color: theme.colors.text,
  },
  cancellationRange: {
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.xs,
  },
  cancellationRangeText: {
    fontSize: 14,
    fontFamily: 'DMSans_600SemiBold',
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  deleteButton: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    backgroundColor: theme.colors.error + '15',
  },
  // iOS Date Picker Modal Styles
  datePickerOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  datePickerBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  datePickerContainer: {
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: theme.borderRadius.xl,
    borderTopRightRadius: theme.borderRadius.xl,
  },
  datePickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  datePickerTitle: {
    fontSize: 16,
    fontFamily: 'DMSans_700Bold',
    color: theme.colors.text,
  },
  datePickerButton: {
    fontSize: 16,
    fontFamily: 'DMSans_500Medium',
    color: theme.colors.textSecondary,
  },
  datePickerConfirm: {
    color: theme.colors.primary,
    fontFamily: 'DMSans_600SemiBold',
  },
});
