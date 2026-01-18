import React, { useState, useEffect, useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  TextInput,
  Alert,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { UserContext } from '../context/UserContext';
import { theme } from '../styles/theme';
import * as Haptics from 'expo-haptics';
import { Calendar, Clock, DollarSign, Repeat, Users } from 'lucide-react-native';

export const AppointmentFormScreen = ({ route, navigation }) => {
  const { user, createAppointment, updateAppointment } = useContext(UserContext);
  const { appointment, petId, mode = 'create' } = route.params || {};

  const isEditMode = mode === 'edit' && appointment;
  const isPetPreselected = !!petId; // Pet was passed from navigation

  // Form state
  const [formData, setFormData] = useState({
    pet_id: petId || appointment?.pet_id || null,
    appointment_date: appointment?.appointment_date || new Date().toISOString().split('T')[0],
    start_time: appointment?.start_time || '',
    end_time: appointment?.end_time || '',
    duration: appointment?.duration || 30,
    recurring: appointment?.recurring || false,
    walk_type: appointment?.walk_type || 'group',
    monday: appointment?.monday || false,
    tuesday: appointment?.tuesday || false,
    wednesday: appointment?.wednesday || false,
    thursday: appointment?.thursday || false,
    friday: appointment?.friday || false,
    saturday: appointment?.saturday || false,
    sunday: appointment?.sunday || false,
    price: appointment?.price || 0,
  });

  const [isSubmitting, setIsSubmitting] = useState(false);

  // Calculate default price when duration or walk_type changes
  useEffect(() => {
    if (!user) return;

    const { duration, walk_type } = formData;
    let basePrice = 0;

    // Get base price from duration
    if (duration === 30) basePrice = user.thirty || 0;
    else if (duration === 45) basePrice = user.fortyfive || 0;
    else if (duration === 60) basePrice = user.sixty || 0;

    // Apply walk type upcharges (ADD to base price, not replace)
    let finalPrice = basePrice;
    if (walk_type === 'solo') finalPrice += (user.solo_rate || 0);
    else if (walk_type === 'training') finalPrice += (user.training_rate || 0);
    else if (walk_type === 'sibling') finalPrice += (user.sibling_rate || 0);
    // group walk type has no upcharge, just uses base price

    // Convert dollars to cents (appointments store price in cents)
    setFormData(prev => ({ ...prev, price: Math.round(finalPrice * 100) }));
  }, [formData.duration, formData.walk_type, user]);

  // Parse time from appointment (comes as datetime string from API)
  const parseTime = (timeString) => {
    if (!timeString) return '';
    const date = new Date(timeString);
    const hours = date.getUTCHours().toString().padStart(2, '0');
    const minutes = date.getUTCMinutes().toString().padStart(2, '0');
    return `${hours}:${minutes}`;
  };

  // Initialize times if editing
  useEffect(() => {
    if (isEditMode && appointment) {
      setFormData(prev => ({
        ...prev,
        start_time: parseTime(appointment.start_time),
        end_time: parseTime(appointment.end_time),
      }));
    }
  }, [isEditMode, appointment]);

  const handleFieldChange = (field, value) => {
    Haptics.selectionAsync();
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleDayToggle = (day) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setFormData(prev => ({ ...prev, [day]: !prev[day] }));
  };

  const validateForm = () => {
    if (!formData.pet_id) {
      Alert.alert('Validation Error', 'Please select a pet');
      return false;
    }

    if (!formData.start_time || !formData.end_time) {
      Alert.alert('Validation Error', 'Please enter start and end times');
      return false;
    }

    if (formData.recurring) {
      const hasDay = formData.monday || formData.tuesday || formData.wednesday ||
                     formData.thursday || formData.friday || formData.saturday || formData.sunday;
      if (!hasDay) {
        Alert.alert('Validation Error', 'Please select at least one day for recurring appointment');
        return false;
      }
    } else {
      if (!formData.appointment_date) {
        Alert.alert('Validation Error', 'Please select an appointment date');
        return false;
      }
    }

    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setIsSubmitting(true);

    try {
      let result;

      if (isEditMode) {
        // Update existing appointment
        result = await updateAppointment(appointment.id, formData);
      } else {
        // Create new appointment
        result = await createAppointment(formData);
      }

      if (result.success) {
        Alert.alert(
          'Success',
          `Appointment ${isEditMode ? 'updated' : 'created'} successfully!`,
          [
            {
              text: 'OK',
              onPress: () => navigation.goBack()
            }
          ]
        );
      } else {
        Alert.alert('Error', result.error || 'Failed to save appointment');
      }
    } catch (error) {
      Alert.alert('Error', 'An unexpected error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getPetName = () => {
    if (!formData.pet_id || !user?.pets) return 'Select Pet';
    const pet = user.pets.find(p => p.id === formData.pet_id);
    return pet?.name || 'Unknown Pet';
  };

  const days = [
    { key: 'monday', label: 'Mon' },
    { key: 'tuesday', label: 'Tue' },
    { key: 'wednesday', label: 'Wed' },
    { key: 'thursday', label: 'Thu' },
    { key: 'friday', label: 'Fri' },
    { key: 'saturday', label: 'Sat' },
    { key: 'sunday', label: 'Sun' },
  ];

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.title}>
            {isEditMode ? 'Edit Appointment' : 'New Appointment'}
          </Text>
          <Text style={styles.subtitle}>
            {isEditMode ? `Update ${getPetName()}'s appointment` : `Schedule a walk for ${getPetName()}`}
          </Text>
        </View>

        {/* Pet Selection (only show if creating and no pet pre-selected) */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Pet</Text>
          {isPetPreselected ? (
            // Show selected pet when preselected
            (() => {
              const selectedPet = user?.pets?.find(p => p.id === formData.pet_id);
              return selectedPet ? (
                <View style={styles.preselectedPetContainer}>
                  <Text style={styles.preselectedPetName}>{selectedPet.name}</Text>
                  <Text style={styles.preselectedPetAddress}>{selectedPet.address}</Text>
                </View>
              ) : null;
            })()
          ) : (
            // Show selector when creating from overview or no pet selected
            <View style={styles.petSelector}>
              {user?.pets?.filter(pet => pet.active !== false).map((pet) => (
                <TouchableOpacity
                  key={pet.id}
                  style={[
                    styles.petOption,
                    formData.pet_id === pet.id && styles.petOptionSelected
                  ]}
                  onPress={() => handleFieldChange('pet_id', pet.id)}
                  disabled={isEditMode}
                >
                  <Text style={[
                    styles.petOptionText,
                    formData.pet_id === pet.id && styles.petOptionTextSelected
                  ]}>
                    {pet.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        {/* Appointment Type */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Repeat size={20} color={theme.colors.primary} />
            <Text style={styles.sectionTitle}>Appointment Type</Text>
          </View>
          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>
              {formData.recurring ? 'Recurring Schedule' : 'One-time Appointment'}
            </Text>
            <Switch
              value={formData.recurring}
              onValueChange={(value) => handleFieldChange('recurring', value)}
              trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
              thumbColor={theme.colors.surface}
            />
          </View>
        </View>

        {/* Date or Recurring Days */}
        {!formData.recurring ? (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Calendar size={20} color={theme.colors.primary} />
              <Text style={styles.sectionTitle}>Date</Text>
            </View>
            <TextInput
              style={styles.input}
              value={formData.appointment_date}
              onChangeText={(value) => handleFieldChange('appointment_date', value)}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={theme.colors.textSecondary}
            />
          </View>
        ) : (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Calendar size={20} color={theme.colors.primary} />
              <Text style={styles.sectionTitle}>Recurring Days</Text>
            </View>
            <View style={styles.daysContainer}>
              {days.map((day) => (
                <TouchableOpacity
                  key={day.key}
                  style={[
                    styles.dayButton,
                    formData[day.key] && styles.dayButtonActive
                  ]}
                  onPress={() => handleDayToggle(day.key)}
                >
                  <Text style={[
                    styles.dayButtonText,
                    formData[day.key] && styles.dayButtonTextActive
                  ]}>
                    {day.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* Times */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Clock size={20} color={theme.colors.primary} />
            <Text style={styles.sectionTitle}>Time</Text>
          </View>
          <View style={styles.timeRow}>
            <View style={styles.timeInput}>
              <Text style={styles.label}>Start Time</Text>
              <TextInput
                style={styles.input}
                value={formData.start_time}
                onChangeText={(value) => handleFieldChange('start_time', value)}
                placeholder="HH:MM"
                placeholderTextColor={theme.colors.textSecondary}
              />
            </View>
            <View style={styles.timeInput}>
              <Text style={styles.label}>End Time</Text>
              <TextInput
                style={styles.input}
                value={formData.end_time}
                onChangeText={(value) => handleFieldChange('end_time', value)}
                placeholder="HH:MM"
                placeholderTextColor={theme.colors.textSecondary}
              />
            </View>
          </View>
        </View>

        {/* Duration */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Clock size={20} color={theme.colors.primary} />
            <Text style={styles.sectionTitle}>Duration</Text>
          </View>
          <View style={styles.optionsRow}>
            {[30, 45, 60].map((minutes) => (
              <TouchableOpacity
                key={minutes}
                style={[
                  styles.optionButton,
                  formData.duration === minutes && styles.optionButtonActive
                ]}
                onPress={() => handleFieldChange('duration', minutes)}
              >
                <Text style={[
                  styles.optionButtonText,
                  formData.duration === minutes && styles.optionButtonTextActive
                ]}>
                  {minutes} min
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Walk Type */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Users size={20} color={theme.colors.primary} />
            <Text style={styles.sectionTitle}>Walk Type</Text>
          </View>
          <View style={styles.optionsRow}>
            {[
              { value: 'group', label: 'Group' },
              { value: 'solo', label: 'Solo' },
              { value: 'training', label: 'Training' },
              { value: 'sibling', label: 'Sibling' },
            ].map((type) => (
              <TouchableOpacity
                key={type.value}
                style={[
                  styles.optionButton,
                  formData.walk_type === type.value && styles.optionButtonActive
                ]}
                onPress={() => handleFieldChange('walk_type', type.value)}
              >
                <Text style={[
                  styles.optionButtonText,
                  formData.walk_type === type.value && styles.optionButtonTextActive
                ]}>
                  {type.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Price */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <DollarSign size={20} color={theme.colors.primary} />
            <Text style={styles.sectionTitle}>Price</Text>
          </View>
          <View style={styles.priceContainer}>
            <Text style={styles.pricePrefix}>$</Text>
            <TextInput
              style={styles.priceInput}
              value={(formData.price / 100).toFixed(2)}
              onChangeText={(value) => {
                const cents = Math.round(parseFloat(value || 0) * 100);
                handleFieldChange('price', cents);
              }}
              keyboardType="decimal-pad"
              placeholder="0.00"
              placeholderTextColor={theme.colors.textSecondary}
            />
          </View>
        </View>

        {/* Submit Buttons */}
        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={[styles.submitButton, isSubmitting && styles.submitButtonDisabled]}
            onPress={handleSubmit}
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <ActivityIndicator color={theme.colors.surface} />
            ) : (
              <Text style={styles.submitButtonText}>
                {isEditMode ? 'Update Appointment' : 'Create Appointment'}
              </Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.cancelButton}
            onPress={() => navigation.goBack()}
            disabled={isSubmitting}
          >
            <Text style={styles.cancelButtonText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: theme.spacing.md,
  },
  header: {
    marginBottom: theme.spacing.lg,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: theme.colors.text,
    marginBottom: theme.spacing.xs,
    fontFamily: theme.fonts.bold,
  },
  subtitle: {
    fontSize: 16,
    color: theme.colors.textSecondary,
    fontFamily: theme.fonts.regular,
  },
  section: {
    marginBottom: theme.spacing.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    marginBottom: theme.spacing.sm,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: theme.colors.text,
    fontFamily: theme.fonts.semibold,
  },
  petSelector: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  petOption: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.md,
    backgroundColor: theme.colors.surface,
    borderWidth: 2,
    borderColor: theme.colors.border,
  },
  petOptionSelected: {
    backgroundColor: theme.colors.primaryLight,
    borderColor: theme.colors.primary,
  },
  petOptionText: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.text,
    fontFamily: theme.fonts.semibold,
  },
  petOptionTextSelected: {
    color: theme.colors.primary,
  },
  preselectedPetContainer: {
    backgroundColor: `${theme.colors.primary}15`,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.primary,
    marginBottom: theme.spacing.sm,
  },
  preselectedPetName: {
    fontSize: theme.typography.sizes.lg,
    fontFamily: theme.fonts.semibold,
    color: theme.colors.primary,
    marginBottom: theme.spacing.xs,
  },
  preselectedPetAddress: {
    fontSize: theme.typography.sizes.sm,
    fontFamily: theme.fonts.regular,
    color: theme.colors.textSecondary,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
  },
  switchLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: theme.colors.text,
    fontFamily: theme.fonts.medium,
  },
  input: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    fontSize: 16,
    color: theme.colors.text,
    borderWidth: 1,
    borderColor: theme.colors.border,
    fontFamily: theme.fonts.regular,
  },
  daysContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  dayButton: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.md,
    backgroundColor: theme.colors.surface,
    borderWidth: 2,
    borderColor: theme.colors.border,
    minWidth: 50,
    alignItems: 'center',
  },
  dayButtonActive: {
    backgroundColor: theme.colors.primaryLight,
    borderColor: theme.colors.primary,
  },
  dayButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.text,
    fontFamily: theme.fonts.semibold,
  },
  dayButtonTextActive: {
    color: theme.colors.primary,
  },
  timeRow: {
    flexDirection: 'row',
    gap: theme.spacing.md,
  },
  timeInput: {
    flex: 1,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.xs,
    fontFamily: theme.fonts.medium,
  },
  optionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  optionButton: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.md,
    backgroundColor: theme.colors.surface,
    borderWidth: 2,
    borderColor: theme.colors.border,
    minWidth: 70,
    alignItems: 'center',
  },
  optionButtonActive: {
    backgroundColor: theme.colors.primaryLight,
    borderColor: theme.colors.primary,
  },
  optionButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.text,
    fontFamily: theme.fonts.semibold,
  },
  optionButtonTextActive: {
    color: theme.colors.primary,
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  pricePrefix: {
    fontSize: 18,
    fontWeight: '600',
    color: theme.colors.text,
    marginRight: theme.spacing.xs,
    fontFamily: theme.fonts.semibold,
  },
  priceInput: {
    flex: 1,
    fontSize: 18,
    color: theme.colors.text,
    fontFamily: theme.fonts.regular,
  },
  buttonContainer: {
    gap: theme.spacing.md,
    marginTop: theme.spacing.lg,
    marginBottom: theme.spacing.xl,
  },
  submitButton: {
    backgroundColor: theme.colors.success,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    alignItems: 'center',
    shadowColor: theme.colors.success,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.surface,
    fontFamily: theme.fonts.semibold,
  },
  cancelButton: {
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: theme.colors.border,
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.text,
    fontFamily: theme.fonts.semibold,
  },
});
