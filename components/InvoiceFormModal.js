import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Modal,
  ScrollView,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { Picker } from '@react-native-picker/picker';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Calendar, X, Plus, Minus, DollarSign, FileText } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { theme } from '../styles/theme';

export const InvoiceFormModal = ({ visible, pet, user, appointments, onCreateInvoice, onClose }) => {
  const [selectedAppointmentId, setSelectedAppointmentId] = useState(null);
  const [serviceDate, setServiceDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [duration, setDuration] = useState(30);
  const [walkType, setWalkType] = useState('group');
  const [offset, setOffset] = useState(0);
  const [offsetType, setOffsetType] = useState('upcharge'); // 'upcharge' or 'discount'
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!pet || !user) return null;

  // Filter appointments for this pet that aren't cancelled
  const availableAppointments = (appointments || []).filter(
    apt => apt.pet_id === pet.id && !apt.canceled
  );

  // Calculate base compensation based on duration
  const baseCompensation = duration === 30 ? (user.thirty || 0)
    : duration === 45 ? (user.fortyfive || 0)
    : duration === 60 ? (user.sixty || 0)
    : 0;

  // Get walk type upcharge
  const walkTypeDisplay = walkType === 'solo' ? 'Solo'
    : walkType === 'training' ? 'Training'
    : walkType === 'sibling' ? 'Sibling'
    : 'Group';

  const walkUpcharge = walkType === 'solo' ? (user.solo_rate || 0)
    : walkType === 'training' ? (user.training_rate || 0)
    : walkType === 'sibling' ? (user.sibling_rate || 0)
    : 0;

  // Calculate total
  const finalOffset = offsetType === 'upcharge' ? offset : -offset;
  const totalAmount = baseCompensation + walkUpcharge + finalOffset;

  // Auto-generate title
  const title = `${duration} min ${walkType} walk`;

  const handleDurationChange = (newDuration) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setDuration(newDuration);
  };

  const handleWalkTypeChange = (type) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setWalkType(type);
  };

  const handleOffsetTypeChange = (type) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setOffsetType(type);
  };

  const handleDateChange = (event, selectedDate) => {
    setShowDatePicker(Platform.OS === 'ios');
    if (selectedDate) {
      setServiceDate(selectedDate);
    }
  };

  const formatDateDisplay = (date) => {
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const formatAppointmentDisplay = (apt) => {
    if (apt.recurring) {
      const days = [];
      if (apt.monday) days.push('Mon');
      if (apt.tuesday) days.push('Tue');
      if (apt.wednesday) days.push('Wed');
      if (apt.thursday) days.push('Thu');
      if (apt.friday) days.push('Fri');
      if (apt.saturday) days.push('Sat');
      if (apt.sunday) days.push('Sun');
      return `Recurring - ${apt.duration} min (${days.join(', ')})`;
    }

    const date = new Date(apt.appointment_date);
    const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    return `${dateStr} - ${apt.duration} min`;
  };

  const handleSubmit = async () => {
    if (!selectedAppointmentId) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      alert('Please select an appointment');
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsSubmitting(true);

    // Create invoice data
    const invoiceData = {
      appointment_id: selectedAppointmentId,
      pet_id: pet.id,
      title: title,
      compensation: totalAmount,
      date_completed: serviceDate.toISOString(),
      paid: false,
    };

    await onCreateInvoice(invoiceData);

    setIsSubmitting(false);
  };

  const handleClose = () => {
    if (!isSubmitting) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      // Reset form
      setSelectedAppointmentId(null);
      setServiceDate(new Date());
      setDuration(30);
      setWalkType('group');
      setOffset(0);
      setOffsetType('upcharge');
      onClose();
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={handleClose}
    >
      <View style={styles.overlay}>
        <View style={styles.modalContainer}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.dragHandle} />
            <View style={styles.headerTop}>
              <Text style={styles.title}>Create Invoice</Text>
              <TouchableOpacity
                onPress={handleClose}
                disabled={isSubmitting}
                style={styles.closeButton}
                hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
              >
                <X size={24} color={theme.colors.text} pointerEvents="none" />
              </TouchableOpacity>
            </View>
            <View style={styles.petBanner}>
              <Text style={styles.petName}>{pet.name}</Text>
              <FileText size={20} color={theme.colors.primary} />
            </View>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {/* Appointment Selector */}
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>Appointment *</Text>
              <View style={styles.pickerWrapper}>
                <Picker
                  selectedValue={selectedAppointmentId}
                  onValueChange={(value) => {
                    Haptics.selectionAsync();
                    setSelectedAppointmentId(value);
                  }}
                  style={styles.picker}
                  enabled={!isSubmitting}
                >
                  <Picker.Item label="Select an appointment" value={null} />
                  {availableAppointments.map((apt) => (
                    <Picker.Item
                      key={apt.id}
                      label={formatAppointmentDisplay(apt)}
                      value={apt.id}
                    />
                  ))}
                </Picker>
              </View>
            </View>

            {/* Service Date */}
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>Service Date *</Text>
              <TouchableOpacity
                style={styles.dateButton}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setShowDatePicker(true);
                }}
                disabled={isSubmitting}
              >
                <Calendar size={20} color={theme.colors.primary} />
                <Text style={styles.dateButtonText}>
                  {formatDateDisplay(serviceDate)}
                </Text>
              </TouchableOpacity>
            </View>

            {showDatePicker && (
              <DateTimePicker
                value={serviceDate}
                mode="date"
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                onChange={handleDateChange}
                maximumDate={new Date()}
              />
            )}

            {/* Duration Selector */}
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>Duration</Text>
              <View style={styles.durationSelector}>
                <TouchableOpacity
                  style={[styles.durationOption, duration === 30 && styles.durationOptionActive]}
                  onPress={() => handleDurationChange(30)}
                  disabled={isSubmitting}
                >
                  <Text style={[styles.durationTime, duration === 30 && styles.durationTimeActive]}>30</Text>
                  <Text style={[styles.durationUnit, duration === 30 && styles.durationUnitActive]}>min</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.durationOption, duration === 45 && styles.durationOptionActive]}
                  onPress={() => handleDurationChange(45)}
                  disabled={isSubmitting}
                >
                  <Text style={[styles.durationTime, duration === 45 && styles.durationTimeActive]}>45</Text>
                  <Text style={[styles.durationUnit, duration === 45 && styles.durationUnitActive]}>min</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.durationOption, duration === 60 && styles.durationOptionActive]}
                  onPress={() => handleDurationChange(60)}
                  disabled={isSubmitting}
                >
                  <Text style={[styles.durationTime, duration === 60 && styles.durationTimeActive]}>60</Text>
                  <Text style={[styles.durationUnit, duration === 60 && styles.durationUnitActive]}>min</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Walk Type Selector */}
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>Walk Type</Text>
              <View style={styles.walkTypeGrid}>
                {['group', 'solo', 'training', 'sibling'].map((type) => (
                  <TouchableOpacity
                    key={type}
                    style={[styles.walkTypeOption, walkType === type && styles.walkTypeOptionActive]}
                    onPress={() => handleWalkTypeChange(type)}
                    disabled={isSubmitting}
                  >
                    <Text style={[styles.walkTypeText, walkType === type && styles.walkTypeTextActive]}>
                      {type.charAt(0).toUpperCase() + type.slice(1)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Adjustment Section */}
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>Adjustment (Optional)</Text>

              {/* Add/Subtract Toggle */}
              <View style={styles.adjustmentToggle}>
                <TouchableOpacity
                  style={[styles.toggleButton, offsetType === 'upcharge' && styles.toggleButtonActive]}
                  onPress={() => handleOffsetTypeChange('upcharge')}
                  disabled={isSubmitting}
                >
                  <Plus size={16} color={offsetType === 'upcharge' ? theme.colors.surface : theme.colors.text} pointerEvents="none" />
                  <Text style={[styles.toggleButtonText, offsetType === 'upcharge' && styles.toggleButtonTextActive]} pointerEvents="none">
                    Add
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.toggleButton, offsetType === 'discount' && styles.toggleButtonActive]}
                  onPress={() => handleOffsetTypeChange('discount')}
                  disabled={isSubmitting}
                >
                  <Minus size={16} color={offsetType === 'discount' ? theme.colors.surface : theme.colors.text} pointerEvents="none" />
                  <Text style={[styles.toggleButtonText, offsetType === 'discount' && styles.toggleButtonTextActive]} pointerEvents="none">
                    Subtract
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Amount Input */}
              <View style={styles.amountInput}>
                <DollarSign size={20} color={theme.colors.textSecondary} />
                <TextInput
                  style={styles.input}
                  value={offset === 0 ? '' : offset.toString()}
                  onChangeText={(text) => setOffset(parseFloat(text) || 0)}
                  placeholder="0.00"
                  placeholderTextColor={theme.colors.textSecondary}
                  keyboardType="decimal-pad"
                  editable={!isSubmitting}
                />
              </View>
            </View>

            {/* Total Card */}
            <View style={[styles.totalCard, totalAmount >= 0 && styles.totalCardPositive]}>
              <Text style={styles.totalLabel}>Total Compensation</Text>
              <Text style={styles.totalAmount}>${totalAmount.toFixed(2)}</Text>
            </View>

            {/* Action Buttons */}
            <View style={styles.actions}>
              <TouchableOpacity
                style={[styles.confirmButton, isSubmitting && styles.buttonDisabled]}
                onPress={handleSubmit}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <ActivityIndicator size="small" color={theme.colors.surface} />
                ) : (
                  <>
                    <FileText size={20} color={theme.colors.surface} />
                    <Text style={styles.confirmButtonText}>Create Invoice</Text>
                  </>
                )}
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.cancelButton, isSubmitting && styles.buttonDisabled]}
                onPress={handleClose}
                disabled={isSubmitting}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: theme.colors.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
  },
  header: {
    padding: theme.spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  dragHandle: {
    width: 40,
    height: 4,
    backgroundColor: theme.colors.border,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: theme.spacing.md,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  title: {
    fontSize: 22,
    fontFamily: 'Montserrat-Bold',
    color: theme.colors.text,
  },
  closeButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  petBanner: {
    marginTop: theme.spacing.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  petName: {
    fontSize: 20,
    fontFamily: 'Montserrat-SemiBold',
    color: theme.colors.text,
    flex: 1,
    marginRight: theme.spacing.sm,
  },
  content: {
    padding: theme.spacing.lg,
  },
  section: {
    marginBottom: theme.spacing.lg,
  },
  sectionLabel: {
    fontSize: 14,
    fontFamily: 'Montserrat-SemiBold',
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  pickerWrapper: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    overflow: 'hidden',
  },
  picker: {
    height: Platform.OS === 'ios' ? 180 : 50,
  },
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  dateButtonText: {
    fontSize: 16,
    fontFamily: 'Montserrat-Regular',
    color: theme.colors.text,
    marginLeft: theme.spacing.sm,
  },
  durationSelector: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  durationOption: {
    flex: 1,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: theme.colors.border,
  },
  durationOptionActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  durationTime: {
    fontSize: 24,
    fontFamily: 'Montserrat-Bold',
    color: theme.colors.text,
  },
  durationTimeActive: {
    color: theme.colors.surface,
  },
  durationUnit: {
    fontSize: 12,
    fontFamily: 'Montserrat-Regular',
    color: theme.colors.textSecondary,
    marginTop: 2,
  },
  durationUnitActive: {
    color: theme.colors.surface,
  },
  walkTypeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  walkTypeOption: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.sm,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  walkTypeOptionActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  walkTypeText: {
    fontSize: 14,
    fontFamily: 'Montserrat-SemiBold',
    color: theme.colors.text,
  },
  walkTypeTextActive: {
    color: theme.colors.surface,
  },
  adjustmentToggle: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
  },
  toggleButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.xs,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  toggleButtonActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  toggleButtonText: {
    fontSize: 14,
    fontFamily: 'Montserrat-SemiBold',
    color: theme.colors.text,
  },
  toggleButtonTextActive: {
    color: theme.colors.surface,
  },
  amountInput: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  input: {
    flex: 1,
    marginLeft: theme.spacing.sm,
    fontSize: 16,
    fontFamily: 'Montserrat-Regular',
    color: theme.colors.text,
  },
  totalCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    alignItems: 'center',
    marginBottom: theme.spacing.lg,
    borderWidth: 2,
    borderColor: theme.colors.border,
  },
  totalCardPositive: {
    borderColor: theme.colors.success,
    backgroundColor: `${theme.colors.success}10`,
  },
  totalLabel: {
    fontSize: 14,
    fontFamily: 'Montserrat-SemiBold',
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.xs,
  },
  totalAmount: {
    fontSize: 32,
    fontFamily: 'Montserrat-Bold',
    color: theme.colors.success,
  },
  actions: {
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.xl,
  },
  confirmButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
  },
  confirmButtonText: {
    fontSize: 16,
    fontFamily: 'Montserrat-Bold',
    color: theme.colors.surface,
  },
  cancelButton: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  cancelButtonText: {
    fontSize: 16,
    fontFamily: 'Montserrat-SemiBold',
    color: theme.colors.text,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
});
