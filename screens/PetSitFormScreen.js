import React, { useState, useEffect, useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { UserContext } from '../context/UserContext';
import { theme } from '../styles/theme';
import * as Haptics from 'expo-haptics';
import { Calendar, DollarSign, FileText } from 'lucide-react-native';
import { getTodayLocalString } from '../utils/dateHelpers';

export const PetSitFormScreen = ({ route, navigation }) => {
  const { user, createPetSit, updatePetSit } = useContext(UserContext);
  const { petSit, petId, mode = 'create' } = route.params || {};

  const isEditMode = mode === 'edit' && petSit;
  const isPetPreselected = !!petId; // Pet was passed from navigation

  // Form state
  const [formData, setFormData] = useState({
    pet_id: petId || petSit?.pet_id || null,
    start_date: petSit?.start_date || getTodayLocalString(),
    end_date: petSit?.end_date || getTodayLocalString(),
    daily_rate: petSit?.daily_rate?.toString() || user?.pet_sitting_rate?.toString() || '0',
    additional_charge: petSit?.additional_charge?.toString() || '0',
    description: petSit?.description || '',
  });

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleFieldChange = (field, value) => {
    Haptics.selectionAsync();
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const validateForm = () => {
    if (!formData.pet_id) {
      Alert.alert('Error', 'Please select a pet');
      return false;
    }

    if (!formData.start_date) {
      Alert.alert('Error', 'Please enter a start date');
      return false;
    }

    if (!formData.end_date) {
      Alert.alert('Error', 'Please enter an end date');
      return false;
    }

    // Validate end date is after or equal to start date
    const startDate = new Date(formData.start_date);
    const endDate = new Date(formData.end_date);
    if (endDate < startDate) {
      Alert.alert('Error', 'End date must be after or equal to start date');
      return false;
    }

    if (!formData.daily_rate || parseFloat(formData.daily_rate) <= 0) {
      Alert.alert('Error', 'Please enter a valid daily rate');
      return false;
    }

    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsSubmitting(true);

    try {
      const petSitData = {
        pet_id: formData.pet_id,
        start_date: formData.start_date,
        end_date: formData.end_date,
        daily_rate: parseFloat(formData.daily_rate),
        additional_charge: parseFloat(formData.additional_charge) || 0,
        description: formData.description || '',
      };

      let result;
      if (isEditMode) {
        result = await updatePetSit(petSit.id, petSitData);
      } else {
        result = await createPetSit(petSitData);
      }

      if (result.success) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        Alert.alert(
          'Success',
          `Pet sit ${isEditMode ? 'updated' : 'created'} successfully!`,
          [
            {
              text: 'OK',
              onPress: () => navigation.goBack(),
            },
          ]
        );
      } else {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        Alert.alert('Error', result.error || 'Failed to save pet sit');
      }
    } catch (error) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert('Error', 'An unexpected error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  const calculateDays = () => {
    if (!formData.start_date || !formData.end_date) return 0;
    const start = new Date(formData.start_date);
    const end = new Date(formData.end_date);
    const diffTime = Math.abs(end - start);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1; // +1 to include both start and end day
    return diffDays;
  };

  const calculateTotalCost = () => {
    const days = calculateDays();
    const dailyRate = parseFloat(formData.daily_rate) || 0;
    const additionalCharge = parseFloat(formData.additional_charge) || 0;
    return (days * dailyRate) + additionalCharge;
  };

  const pets = user?.pets || [];
  const selectedPet = pets.find(p => p.id === formData.pet_id);

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Pet Information</Text>

          {/* Pet Selector */}
          <Text style={styles.label}>Select Pet *</Text>
          {isPetPreselected && selectedPet ? (
            // Show selected pet when preselected
            <View style={styles.preselectedPetContainer}>
              <Text style={styles.preselectedPetName}>{selectedPet.name}</Text>
              <Text style={styles.preselectedPetAddress}>{selectedPet.address}</Text>
            </View>
          ) : (
            // Show selector when creating from overview
            <>
              <View style={styles.petSelector}>
                {pets.filter(pet => pet.active !== false).map(pet => (
                  <TouchableOpacity
                    key={pet.id}
                    style={[
                      styles.petOption,
                      formData.pet_id === pet.id && styles.petOptionSelected,
                    ]}
                    onPress={() => handleFieldChange('pet_id', pet.id)}
                    disabled={isEditMode} // Can't change pet in edit mode
                  >
                    <Text
                      style={[
                        styles.petOptionText,
                        formData.pet_id === pet.id && styles.petOptionTextSelected,
                      ]}
                    >
                      {pet.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              {selectedPet && (
                <Text style={styles.petAddress}>{selectedPet.address}</Text>
              )}
            </>
          )}
        </View>

        {/* Date Selection */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Booking Dates</Text>

          <View style={styles.row}>
            <View style={styles.column}>
              <Text style={styles.label}>Start Date *</Text>
              <View style={styles.inputWithIcon}>
                <Calendar size={20} color={theme.colors.textSecondary} />
                <TextInput
                  style={styles.input}
                  value={formData.start_date}
                  onChangeText={(value) => handleFieldChange('start_date', value)}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={theme.colors.textSecondary}
                />
              </View>
            </View>

            <View style={styles.column}>
              <Text style={styles.label}>End Date *</Text>
              <View style={styles.inputWithIcon}>
                <Calendar size={20} color={theme.colors.textSecondary} />
                <TextInput
                  style={styles.input}
                  value={formData.end_date}
                  onChangeText={(value) => handleFieldChange('end_date', value)}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={theme.colors.textSecondary}
                />
              </View>
            </View>
          </View>

          <View style={styles.dateInfo}>
            <Text style={styles.dateInfoText}>
              Total Days: {calculateDays()}
            </Text>
          </View>
        </View>

        {/* Pricing */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Pricing</Text>

          <Text style={styles.label}>Daily Rate *</Text>
          <View style={styles.inputWithIcon}>
            <DollarSign size={20} color={theme.colors.textSecondary} />
            <TextInput
              style={styles.input}
              value={formData.daily_rate}
              onChangeText={(value) => handleFieldChange('daily_rate', value)}
              keyboardType="decimal-pad"
              placeholder="0.00"
              placeholderTextColor={theme.colors.textSecondary}
            />
          </View>

          <Text style={styles.label}>Additional Charge (Optional)</Text>
          <View style={styles.inputWithIcon}>
            <DollarSign size={20} color={theme.colors.textSecondary} />
            <TextInput
              style={styles.input}
              value={formData.additional_charge}
              onChangeText={(value) => handleFieldChange('additional_charge', value)}
              keyboardType="decimal-pad"
              placeholder="0.00"
              placeholderTextColor={theme.colors.textSecondary}
            />
          </View>
          <Text style={styles.helperText}>
            One-time fee added to total (e.g., key pickup, supplies)
          </Text>

          <View style={styles.totalCost}>
            <Text style={styles.totalCostLabel}>Total Cost</Text>
            <Text style={styles.totalCostValue}>
              ${calculateTotalCost().toFixed(2)}
            </Text>
          </View>
        </View>

        {/* Description */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Notes</Text>

          <View style={styles.inputWithIcon}>
            <FileText size={20} color={theme.colors.textSecondary} />
            <TextInput
              style={[styles.input, styles.textArea]}
              value={formData.description}
              onChangeText={(value) => handleFieldChange('description', value)}
              placeholder="Special instructions, feeding schedule, etc."
              placeholderTextColor={theme.colors.textSecondary}
              multiline
              numberOfLines={4}
            />
          </View>
        </View>

        {/* Submit Button */}
        <TouchableOpacity
          style={[styles.submitButton, isSubmitting && styles.submitButtonDisabled]}
          onPress={handleSubmit}
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <ActivityIndicator color={theme.colors.surface} />
          ) : (
            <Text style={styles.submitButtonText}>
              {isEditMode ? 'Update Pet Sit' : 'Create Pet Sit'}
            </Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  content: {
    padding: theme.spacing.md,
  },
  section: {
    marginBottom: theme.spacing.lg,
  },
  sectionTitle: {
    fontSize: theme.typography.sizes.lg,
    fontFamily: theme.typography.families.semibold,
    color: theme.colors.text,
    marginBottom: theme.spacing.md,
  },
  label: {
    fontSize: theme.typography.sizes.sm,
    fontFamily: theme.typography.families.medium,
    color: theme.colors.text,
    marginBottom: theme.spacing.xs,
  },
  petSelector: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.xs,
  },
  petOption: {
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  petOptionSelected: {
    borderColor: theme.colors.primary,
    backgroundColor: `${theme.colors.primary}15`,
  },
  petOptionText: {
    fontSize: theme.typography.sizes.md,
    fontFamily: theme.typography.families.medium,
    color: theme.colors.text,
  },
  petOptionTextSelected: {
    color: theme.colors.primary,
    fontFamily: theme.typography.families.semibold,
  },
  petAddress: {
    fontSize: theme.typography.sizes.sm,
    fontFamily: theme.typography.families.regular,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.xs,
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
    fontFamily: theme.typography.families.semibold,
    color: theme.colors.primary,
    marginBottom: theme.spacing.xs,
  },
  preselectedPetAddress: {
    fontSize: theme.typography.sizes.sm,
    fontFamily: theme.typography.families.regular,
    color: theme.colors.textSecondary,
  },
  row: {
    flexDirection: 'row',
    gap: theme.spacing.md,
  },
  column: {
    flex: 1,
  },
  inputWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
  },
  input: {
    flex: 1,
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.sm,
    fontSize: theme.typography.sizes.md,
    fontFamily: theme.typography.families.regular,
    color: theme.colors.text,
  },
  textArea: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  helperText: {
    fontSize: theme.typography.sizes.xs,
    fontFamily: theme.typography.families.regular,
    color: theme.colors.textSecondary,
    marginTop: -theme.spacing.xs,
    marginBottom: theme.spacing.sm,
  },
  dateInfo: {
    backgroundColor: `${theme.colors.primary}15`,
    padding: theme.spacing.sm,
    borderRadius: theme.borderRadius.sm,
    alignItems: 'center',
  },
  dateInfoText: {
    fontSize: theme.typography.sizes.md,
    fontFamily: theme.typography.families.semibold,
    color: theme.colors.primary,
  },
  totalCost: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    borderWidth: 2,
    borderColor: theme.colors.primary,
    marginTop: theme.spacing.sm,
  },
  totalCostLabel: {
    fontSize: theme.typography.sizes.lg,
    fontFamily: theme.typography.families.semibold,
    color: theme.colors.text,
  },
  totalCostValue: {
    fontSize: theme.typography.sizes.xl,
    fontFamily: theme.typography.families.bold,
    color: theme.colors.primary,
  },
  submitButton: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.md,
    paddingVertical: theme.spacing.md,
    alignItems: 'center',
    marginTop: theme.spacing.md,
    ...theme.shadows.sm,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: theme.colors.surface,
    fontSize: theme.typography.sizes.md,
    fontFamily: theme.typography.families.semibold,
  },
});
